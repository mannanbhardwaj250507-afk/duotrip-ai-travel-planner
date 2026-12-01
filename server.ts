import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import type {
  BudgetOverrides,
  ClimatePreference,
  DayMood,
  Itinerary,
  ItineraryDay,
  TerrainPreference,
  TravelPace,
  Trip,
  TripBundle,
} from './src/shared/types.ts';
import {
  autoBalanceItinerary,
  computeBudgetRealityCheck,
  computeDestinationMatches,
  computeFairnessMetrics,
  computePreferenceComparison,
  computeTravelDNA,
  generateMoodItinerary,
  pickSurpriseActivity,
  regenerateSingleDay,
} from './src/server/algorithms.ts';
import {
  type AuthenticatedRequest,
  clearSessionCookie,
  createSessionToken,
  hashPassword,
  isValidEmail,
  requireAuth,
  sanitizeString,
  setSessionCookie,
  verifyPassword,
} from './src/server/auth.ts';
import { buildTripPdfBuffer } from './src/server/pdfExport.ts';
import { db, getDatabaseMode, initDatabase } from './src/server/store.ts';
import { fetchDestinationWeather } from './src/server/weather.ts';

dotenv.config();

const PORT = 3000;

function hasTripAccess(trip: Trip, userId: string): boolean {
  return trip.createdBy === userId || trip.travellerAId === userId || trip.travellerBId === userId;
}

async function assembleTripBundle(trip: Trip): Promise<TripBundle> {
  const [prefs, destinations, itinerary, invitations] = await Promise.all([
    db.getPreferencesForTrip(trip.id),
    db.listDestinations(),
    db.getItineraryByTripId(trip.id),
    db.listInvitationsForTrip(trip.id),
  ]);

  const preferenceA = prefs.find((p) => p.role === 'A');
  const preferenceB = prefs.find((p) => p.role === 'B');

  const comparison =
    preferenceA && preferenceB ? computePreferenceComparison(preferenceA, preferenceB) : undefined;

  const matches =
    preferenceA && preferenceB
      ? computeDestinationMatches(preferenceA, preferenceB, destinations, trip.daysCount)
      : [];

  const selectedDestination = trip.selectedDestinationSlug
    ? destinations.find((d) => d.slug === trip.selectedDestinationSlug)
    : undefined;

  const fairness =
    itinerary && preferenceA && preferenceB
      ? computeFairnessMetrics(itinerary, preferenceA, preferenceB)
      : undefined;

  const budget =
    selectedDestination && preferenceA && preferenceB
      ? computeBudgetRealityCheck(
          selectedDestination,
          trip.daysCount,
          preferenceA,
          preferenceB,
          itinerary,
          trip.budgetOverrides
        )
      : undefined;

  return {
    trip,
    preferenceA,
    preferenceB,
    comparison,
    matches,
    selectedDestination,
    itinerary: itinerary || undefined,
    fairness,
    budget,
    invitations,
  };
}

async function startServer() {
  await initDatabase();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // Health & config status
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      dbMode: getDatabaseMode(),
      weatherMode: process.env.OPENWEATHER_API_KEY?.trim() ? 'live' : 'demo',
    });
  });

  // Public Destination Catalog (for Landing Page & Exploration)
  app.get('/api/destinations', async (_req, res, next) => {
    try {
      const destinations = await db.listDestinations();
      res.json({ destinations });
    } catch (err) {
      next(err);
    }
  });

  // AUTH ROUTES
  app.post('/api/auth/register', async (req, res, next) => {
    try {
      const name = sanitizeString(req.body?.name, 80);
      const email = req.body?.email;
      const password = req.body?.password;
      const homeCity = sanitizeString(req.body?.homeCity, 80) || 'San Francisco';

      if (name.length < 2) {
        res.status(400).json({ error: 'Name must be at least 2 characters.' });
        return;
      }
      if (!isValidEmail(email)) {
        res.status(400).json({ error: 'Please provide a valid email address.' });
        return;
      }
      if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
        res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
        return;
      }

      const existing = await db.findUserByEmail(email);
      if (existing) {
        res.status(409).json({ error: 'An account with this email already exists.' });
        return;
      }

      const passwordHash = hashPassword(password);
      const user = await db.createUser({
        name,
        email,
        passwordHash,
        homeCity,
        preferredCurrency: 'USD',
      });

      const token = createSessionToken(user.id);
      setSessionCookie(res, token);
      res.status(201).json({ user, token });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/auth/login', async (req, res, next) => {
    try {
      const email = req.body?.email;
      const password = req.body?.password;

      if (!isValidEmail(email) || typeof password !== 'string' || !password) {
        res.status(400).json({ error: 'Email and password are required.' });
        return;
      }

      const userRecord = await db.findUserByEmail(email);
      if (!userRecord || !verifyPassword(password, userRecord.passwordHash)) {
        res.status(401).json({ error: 'Invalid email or password.' });
        return;
      }

      const user = {
        id: userRecord.id,
        name: userRecord.name,
        email: userRecord.email,
        homeCity: userRecord.homeCity,
        preferredCurrency: userRecord.preferredCurrency,
        createdAt: userRecord.createdAt,
      };
      const token = createSessionToken(user.id);
      setSessionCookie(res, token);
      res.json({ user, token });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/auth/logout', (_req, res) => {
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({ user: req.user });
  });

  app.patch('/api/auth/profile', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const name = sanitizeString(req.body?.name, 80);
      const homeCity = sanitizeString(req.body?.homeCity, 80);
      const preferredCurrency = sanitizeString(req.body?.preferredCurrency, 10);

      if (name && name.length < 2) {
        res.status(400).json({ error: 'Name must be at least 2 characters.' });
        return;
      }

      const updated = await db.updateUser(req.user!.id, {
        ...(name ? { name } : {}),
        ...(homeCity ? { homeCity } : {}),
        ...(preferredCurrency ? { preferredCurrency } : {}),
      });
      res.json({ user: updated });
    } catch (err) {
      next(err);
    }
  });

  // INVITATION LOOKUP (Public metadata so invitees see trip details before signing in)
  app.get('/api/invitations/:code', async (req, res, next) => {
    try {
      const code = sanitizeString(req.params.code, 64);
      const inv = await db.getInvitationByCode(code);
      if (!inv) {
        res.status(404).json({ error: 'Invitation link not found or expired.' });
        return;
      }
      const trip = await db.getTripById(inv.tripId);
      if (!trip) {
        res.status(404).json({ error: 'Associated trip no longer exists.' });
        return;
      }
      res.json({
        invitation: inv,
        tripSummary: {
          id: trip.id,
          title: trip.title,
          travellerAName: trip.travellerAName,
          travellerBName: trip.travellerBName,
          startDate: trip.startDate,
          endDate: trip.endDate,
          daysCount: trip.daysCount,
        },
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/invitations/:code/accept', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const code = sanitizeString(req.params.code, 64);
      const inv = await db.getInvitationByCode(code);
      if (!inv) {
        res.status(404).json({ error: 'Invitation not found.' });
        return;
      }
      const trip = await db.getTripById(inv.tripId);
      if (!trip) {
        res.status(404).json({ error: 'Trip not found.' });
        return;
      }

      if (trip.travellerAId === req.user!.id) {
        res.json({ trip, message: 'You are already Traveller A on this trip.' });
        return;
      }

      const updatedTrip = await db.updateTrip(trip.id, {
        travellerBId: req.user!.id,
        travellerBName: req.user!.name,
        status: trip.status === 'draft' ? 'planning' : trip.status,
      });
      await db.markInvitationAccepted(code, req.user!.id);

      res.json({ trip: updatedTrip });
    } catch (err) {
      next(err);
    }
  });

  // TRIP ROUTES
  app.get('/api/trips', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const trips = await db.listTripsForUser(req.user!.id);
      const enriched = await Promise.all(
        trips.map(async (trip) => {
          const prefs = await db.getPreferencesForTrip(trip.id);
          const prefA = prefs.find((p) => p.role === 'A');
          const prefB = prefs.find((p) => p.role === 'B');
          const itinerary = await db.getItineraryByTripId(trip.id);
          const fairness =
            itinerary && prefA && prefB ? computeFairnessMetrics(itinerary, prefA, prefB) : undefined;
          const destination = trip.selectedDestinationSlug
            ? await db.getDestinationBySlug(trip.selectedDestinationSlug)
            : undefined;
          return {
            trip,
            hasPrefA: Boolean(prefA),
            hasPrefB: Boolean(prefB),
            fairnessIndex: fairness?.fairnessIndex,
            destinationName: destination ? `${destination.name}, ${destination.country}` : undefined,
          };
        })
      );
      res.json({ trips: enriched });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/trips', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const title = sanitizeString(req.body?.title, 100);
      const travellerAName = sanitizeString(req.body?.travellerAName, 60) || req.user!.name;
      const travellerBName = sanitizeString(req.body?.travellerBName, 60) || 'Partner';
      const startDate = sanitizeString(req.body?.startDate, 20);
      const endDate = sanitizeString(req.body?.endDate, 20);

      if (title.length < 2) {
        res.status(400).json({ error: 'Trip title must be at least 2 characters.' });
        return;
      }
      if (!startDate || !endDate) {
        res.status(400).json({ error: 'Start and end dates are required.' });
        return;
      }

      const startMs = Date.parse(startDate);
      const endMs = Date.parse(endDate);
      if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs < startMs) {
        res.status(400).json({ error: 'End date must be on or after start date.' });
        return;
      }

      const daysCount = Math.max(1, Math.min(14, Math.round((endMs - startMs) / 86400000) + 1));

      const trip = await db.createTrip({
        title,
        createdBy: req.user!.id,
        travellerAId: req.user!.id,
        travellerAName,
        travellerBName,
        startDate,
        endDate,
        daysCount,
        status: 'draft',
      });

      const bundle = await assembleTripBundle(trip);
      res.status(201).json(bundle);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/trips/:id', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const trip = await db.getTripById(req.params.id);
      if (!trip) {
        res.status(404).json({ error: 'Trip not found.' });
        return;
      }
      if (!hasTripAccess(trip, req.user!.id)) {
        res.status(403).json({ error: 'You do not have access to this trip.' });
        return;
      }
      const bundle = await assembleTripBundle(trip);
      res.json(bundle);
    } catch (err) {
      next(err);
    }
  });

  app.patch('/api/trips/:id', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const trip = await db.getTripById(req.params.id);
      if (!trip) {
        res.status(404).json({ error: 'Trip not found.' });
        return;
      }
      if (!hasTripAccess(trip, req.user!.id)) {
        res.status(403).json({ error: 'Access denied.' });
        return;
      }

      const updates: Partial<Trip> = {};
      if (typeof req.body?.title === 'string' && req.body.title.trim().length >= 2) {
        updates.title = sanitizeString(req.body.title, 100);
      }
      if (typeof req.body?.travellerAName === 'string' && req.body.travellerAName.trim()) {
        updates.travellerAName = sanitizeString(req.body.travellerAName, 60);
      }
      if (typeof req.body?.travellerBName === 'string' && req.body.travellerBName.trim()) {
        updates.travellerBName = sanitizeString(req.body.travellerBName, 60);
      }
      if (['draft', 'planning', 'finalized'].includes(req.body?.status)) {
        updates.status = req.body.status;
      }
      if (req.body?.budgetOverrides && typeof req.body.budgetOverrides === 'object') {
        updates.budgetOverrides = req.body.budgetOverrides as BudgetOverrides;
      }

      const updated = await db.updateTrip(trip.id, updates);
      const bundle = await assembleTripBundle(updated!);
      res.json(bundle);
    } catch (err) {
      next(err);
    }
  });

  app.delete('/api/trips/:id', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const trip = await db.getTripById(req.params.id);
      if (!trip) {
        res.status(404).json({ error: 'Trip not found.' });
        return;
      }
      if (trip.createdBy !== req.user!.id) {
        res.status(403).json({ error: 'Only the trip creator can delete this trip.' });
        return;
      }
      await db.deleteTrip(trip.id);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  // PREFERENCES & TRAVEL DNA
  app.post('/api/trips/:id/preferences', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const trip = await db.getTripById(req.params.id);
      if (!trip) {
        res.status(404).json({ error: 'Trip not found.' });
        return;
      }
      if (!hasTripAccess(trip, req.user!.id)) {
        res.status(403).json({ error: 'Access denied.' });
        return;
      }

      const role = req.body?.role === 'B' ? 'B' : 'A';
      const travellerName =
        sanitizeString(req.body?.travellerName, 60) ||
        (role === 'A' ? trip.travellerAName : trip.travellerBName);

      const climate = (['tropical', 'temperate', 'alpine', 'coastal', 'arid', 'any'].includes(
        req.body?.climate
      )
        ? req.body.climate
        : 'temperate') as ClimatePreference;

      const terrain = (['mountains', 'beaches', 'forests', 'cities', 'mixed'].includes(req.body?.terrain)
        ? req.body.terrain
        : 'mixed') as TerrainPreference;

      const travelPace = (['slow', 'balanced', 'fast'].includes(req.body?.travelPace)
        ? req.body.travelPace
        : 'balanced') as TravelPace;

      const clampScale = (v: unknown, def = 5) => {
        const n = Number(v);
        if (Number.isNaN(n)) return def;
        return Math.max(1, Math.min(10, Math.round(n)));
      };

      const adventureVsRelax = clampScale(req.body?.adventureVsRelax, 5);
      const foodFocus = clampScale(req.body?.foodFocus, 6);
      const sightseeing = clampScale(req.body?.sightseeing, 6);
      const culturalDepth = clampScale(req.body?.culturalDepth, 6);
      const budgetPerPerson = Math.max(400, Math.min(25000, Number(req.body?.budgetPerPerson) || 1800));
      const interests = Array.isArray(req.body?.interests)
        ? req.body.interests.filter((x: unknown): x is string => typeof x === 'string').slice(0, 12)
        : [];
      const dietaryNotes = sanitizeString(req.body?.dietaryNotes, 140);

      const travelDna = computeTravelDNA({
        travellerName,
        climate,
        terrain,
        adventureVsRelax,
        foodFocus,
        sightseeing,
        culturalDepth,
        travelPace,
        budgetPerPerson,
        interests,
        dietaryNotes,
      });

      await db.upsertPreference({
        tripId: trip.id,
        userId: req.user!.id,
        role,
        travellerName,
        climate,
        terrain,
        adventureVsRelax,
        foodFocus,
        sightseeing,
        culturalDepth,
        travelPace,
        budgetPerPerson,
        interests,
        dietaryNotes,
        travelDna,
      });

      const tripNameUpdates: Partial<Trip> =
        role === 'A'
          ? { travellerAName: travellerName, status: 'planning' }
          : { travellerBName: travellerName, status: 'planning' };

      const updatedTrip = await db.updateTrip(trip.id, tripNameUpdates);
      const bundle = await assembleTripBundle(updatedTrip!);
      res.json(bundle);
    } catch (err) {
      next(err);
    }
  });

  // CREATE INVITATION
  app.post('/api/trips/:id/invitations', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const trip = await db.getTripById(req.params.id);
      if (!trip) {
        res.status(404).json({ error: 'Trip not found.' });
        return;
      }
      if (!hasTripAccess(trip, req.user!.id)) {
        res.status(403).json({ error: 'Access denied.' });
        return;
      }

      const invitedEmail = isValidEmail(req.body?.email) ? req.body.email.trim().toLowerCase() : undefined;
      const code = crypto.randomBytes(6).toString('hex');
      const expiresAt = new Date(Date.now() + 14 * 86400000).toISOString();

      const invitation = await db.createInvitation({
        tripId: trip.id,
        code,
        createdBy: req.user!.id,
        invitedEmail,
        status: 'pending',
        expiresAt,
      });

      res.status(201).json({ invitation });
    } catch (err) {
      next(err);
    }
  });

  // SELECT DESTINATION & INITIALIZE ITINERARY
  app.post(
    '/api/trips/:id/select-destination',
    requireAuth,
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const trip = await db.getTripById(req.params.id);
        if (!trip) {
          res.status(404).json({ error: 'Trip not found.' });
          return;
        }
        if (!hasTripAccess(trip, req.user!.id)) {
          res.status(403).json({ error: 'Access denied.' });
          return;
        }

        const slug = sanitizeString(req.body?.destinationSlug, 80);
        const dest = await db.getDestinationBySlug(slug);
        if (!dest) {
          res.status(404).json({ error: 'Destination not found.' });
          return;
        }

        const prefs = await db.getPreferencesForTrip(trip.id);
        const prefA = prefs.find((p) => p.role === 'A');
        const prefB = prefs.find((p) => p.role === 'B');
        if (!prefA || !prefB) {
          res.status(400).json({ error: 'Complete both Traveller A and B quizzes before selecting a destination.' });
          return;
        }

        const updatedTrip = await db.updateTrip(trip.id, {
          selectedDestinationSlug: dest.slug,
          status: 'planning',
        });

        const existingItin = await db.getItineraryByTripId(trip.id);
        if (!existingItin || existingItin.destinationSlug !== dest.slug || req.body?.regenerate) {
          const weatherDays = await fetchDestinationWeather(dest, trip.daysCount);
          const generated = generateMoodItinerary(
            trip.id,
            dest,
            trip.startDate,
            trip.daysCount,
            prefA,
            prefB,
            undefined,
            weatherDays
          );
          await db.upsertItinerary(generated);
        }

        const bundle = await assembleTripBundle(updatedTrip!);
        res.json(bundle);
      } catch (err) {
        next(err);
      }
    }
  );

  // GENERATE FULL ITINERARY WITH MOODS
  app.post(
    '/api/trips/:id/itinerary/generate',
    requireAuth,
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const trip = await db.getTripById(req.params.id);
        if (!trip || !hasTripAccess(trip, req.user!.id)) {
          res.status(404).json({ error: 'Trip not found or access denied.' });
          return;
        }
        if (!trip.selectedDestinationSlug) {
          res.status(400).json({ error: 'Please select a destination first.' });
          return;
        }
        const dest = await db.getDestinationBySlug(trip.selectedDestinationSlug);
        const prefs = await db.getPreferencesForTrip(trip.id);
        const prefA = prefs.find((p) => p.role === 'A');
        const prefB = prefs.find((p) => p.role === 'B');
        if (!dest || !prefA || !prefB) {
          res.status(400).json({ error: 'Preferences and destination are required.' });
          return;
        }

        const moods = Array.isArray(req.body?.moods) ? (req.body.moods as DayMood[]) : undefined;
        const weatherDays = await fetchDestinationWeather(dest, trip.daysCount);
        const generated = generateMoodItinerary(
          trip.id,
          dest,
          trip.startDate,
          trip.daysCount,
          prefA,
          prefB,
          moods,
          weatherDays
        );
        await db.upsertItinerary(generated);

        const bundle = await assembleTripBundle(trip);
        res.json(bundle);
      } catch (err) {
        next(err);
      }
    }
  );

  // UPDATE ITINERARY (Edits, Swaps, Custom Activities, Plan B switches)
  app.put('/api/trips/:id/itinerary', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const trip = await db.getTripById(req.params.id);
      if (!trip || !hasTripAccess(trip, req.user!.id)) {
        res.status(404).json({ error: 'Trip not found or access denied.' });
        return;
      }
      const existing = await db.getItineraryByTripId(trip.id);
      if (!existing) {
        res.status(404).json({ error: 'Itinerary not generated yet.' });
        return;
      }
      const days = req.body?.days as ItineraryDay[];
      if (!Array.isArray(days) || days.length === 0) {
        res.status(400).json({ error: 'Valid itinerary days are required.' });
        return;
      }

      await db.upsertItinerary({
        tripId: trip.id,
        destinationSlug: existing.destinationSlug,
        days,
      });

      const bundle = await assembleTripBundle(trip);
      res.json(bundle);
    } catch (err) {
      next(err);
    }
  });

  // REGENERATE SINGLE DAY
  app.post(
    '/api/trips/:id/itinerary/regenerate-day',
    requireAuth,
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const trip = await db.getTripById(req.params.id);
        if (!trip || !hasTripAccess(trip, req.user!.id)) {
          res.status(404).json({ error: 'Trip not found or access denied.' });
          return;
        }
        const existing = await db.getItineraryByTripId(trip.id);
        const dest = trip.selectedDestinationSlug
          ? await db.getDestinationBySlug(trip.selectedDestinationSlug)
          : null;
        const prefs = await db.getPreferencesForTrip(trip.id);
        const prefA = prefs.find((p) => p.role === 'A');
        const prefB = prefs.find((p) => p.role === 'B');

        if (!existing || !dest || !prefA || !prefB) {
          res.status(400).json({ error: 'Itinerary, destination, and preferences are required.' });
          return;
        }

        const dayNumber = Number(req.body?.dayNumber);
        const mood = req.body?.mood as DayMood;
        const newDays = existing.days.map((d) =>
          d.dayNumber === dayNumber ? regenerateSingleDay(d, dest, mood || d.mood, prefA, prefB) : d
        );

        await db.upsertItinerary({
          tripId: trip.id,
          destinationSlug: existing.destinationSlug,
          days: newDays,
        });

        const bundle = await assembleTripBundle(trip);
        res.json(bundle);
      } catch (err) {
        next(err);
      }
    }
  );

  // SURPRISE ME MODE
  app.post(
    '/api/trips/:id/itinerary/surprise',
    requireAuth,
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const trip = await db.getTripById(req.params.id);
        if (!trip || !hasTripAccess(trip, req.user!.id)) {
          res.status(404).json({ error: 'Trip not found or access denied.' });
          return;
        }
        const existing = await db.getItineraryByTripId(trip.id);
        const dest = trip.selectedDestinationSlug
          ? await db.getDestinationBySlug(trip.selectedDestinationSlug)
          : null;
        const prefs = await db.getPreferencesForTrip(trip.id);
        const prefA = prefs.find((p) => p.role === 'A');
        const prefB = prefs.find((p) => p.role === 'B');

        if (!existing || !dest || !prefA || !prefB) {
          res.status(400).json({ error: 'Itinerary, destination, and preferences are required.' });
          return;
        }

        const dayNumber = Number(req.body?.dayNumber) || 1;
        const existingTitles = existing.days.flatMap((d) => d.activities.map((a) => a.title));

        const updatedDays = existing.days.map((d) => {
          if (d.dayNumber !== dayNumber) return d;
          const surpriseAct = pickSurpriseActivity(dest, d.mood, prefA, prefB, existingTitles);
          return {
            ...d,
            activities: [...d.activities, surpriseAct],
          };
        });

        await db.upsertItinerary({
          tripId: trip.id,
          destinationSlug: existing.destinationSlug,
          days: updatedDays,
        });

        const bundle = await assembleTripBundle(trip);
        res.json(bundle);
      } catch (err) {
        next(err);
      }
    }
  );

  // AUTO-BALANCE FAIRNESS
  app.post(
    '/api/trips/:id/itinerary/auto-balance',
    requireAuth,
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const trip = await db.getTripById(req.params.id);
        if (!trip || !hasTripAccess(trip, req.user!.id)) {
          res.status(404).json({ error: 'Trip not found or access denied.' });
          return;
        }
        const existing = await db.getItineraryByTripId(trip.id);
        const prefs = await db.getPreferencesForTrip(trip.id);
        const prefA = prefs.find((p) => p.role === 'A');
        const prefB = prefs.find((p) => p.role === 'B');

        if (!existing || !prefA || !prefB) {
          res.status(400).json({ error: 'Itinerary and preferences required.' });
          return;
        }

        const balanced: Itinerary = autoBalanceItinerary(existing, prefA, prefB);
        await db.upsertItinerary({
          tripId: trip.id,
          destinationSlug: balanced.destinationSlug,
          days: balanced.days,
        });

        const bundle = await assembleTripBundle(trip);
        res.json(bundle);
      } catch (err) {
        next(err);
      }
    }
  );

  // DEMO WEATHER SIMULATOR (for testing Plan B when live weather is clear or in demo mode)
  app.post(
    '/api/trips/:id/itinerary/simulate-weather',
    requireAuth,
    async (req: AuthenticatedRequest, res, next) => {
      try {
        const trip = await db.getTripById(req.params.id);
        if (!trip || !hasTripAccess(trip, req.user!.id)) {
          res.status(404).json({ error: 'Trip not found or access denied.' });
          return;
        }
        const existing = await db.getItineraryByTripId(trip.id);
        if (!existing) {
          res.status(400).json({ error: 'No itinerary found.' });
          return;
        }

        const dayNumber = Number(req.body?.dayNumber);
        const condition = (['Sunny', 'Partly Cloudy', 'Rain', 'Storm', 'Windy'].includes(req.body?.condition)
          ? req.body.condition
          : 'Rain') as ItineraryDay['weatherCondition'];
        const isRisk = condition === 'Rain' || condition === 'Storm' || condition === 'Windy';

        const updatedDays = existing.days.map((d) =>
          d.dayNumber === dayNumber
            ? {
                ...d,
                weatherMode: 'demo' as const,
                weatherCondition: condition,
                isOutdoorRisk: isRisk,
                weatherSummary: isRisk
                  ? `Demo Weather Mode: ${condition} expected — Plan B indoor swaps recommended.`
                  : `Demo Weather Mode: ${condition} conditions — outdoor plans look clear.`,
              }
            : d
        );

        await db.upsertItinerary({
          tripId: trip.id,
          destinationSlug: existing.destinationSlug,
          days: updatedDays,
        });

        const bundle = await assembleTripBundle(trip);
        res.json(bundle);
      } catch (err) {
        next(err);
      }
    }
  );

  // PDF EXPORT
  app.get('/api/trips/:id/pdf', requireAuth, async (req: AuthenticatedRequest, res, next) => {
    try {
      const trip = await db.getTripById(req.params.id);
      if (!trip) {
        res.status(404).json({ error: 'Trip not found.' });
        return;
      }
      if (!hasTripAccess(trip, req.user!.id)) {
        res.status(403).json({ error: 'Access denied.' });
        return;
      }

      const bundle = await assembleTripBundle(trip);
      const pdfBytes = buildTripPdfBuffer({
        trip: bundle.trip,
        destination: bundle.selectedDestination,
        prefA: bundle.preferenceA,
        prefB: bundle.preferenceB,
        itinerary: bundle.itinerary,
        fairness: bundle.fairness,
        budget: bundle.budget,
      });

      const safeFilename = trip.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48) || 'duotrip';
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}-itinerary.pdf"`);
      res.send(Buffer.from(pdfBytes));
    } catch (err) {
      next(err);
    }
  });

  // Global API error handler
  app.use('/api', (err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[DuoTrip API Error]', err);
    res.status(500).json({ error: 'Internal server error. Please try again.' });
  });

  // Vite Dev Middleware or Production Static Files
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DuoTrip server listening on http://localhost:${PORT}`);
  });
}

startServer();
