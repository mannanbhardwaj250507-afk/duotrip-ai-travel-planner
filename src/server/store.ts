import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import type {
  Destination,
  Invitation,
  Itinerary,
  PublicUser,
  TravelPreference,
  Trip,
} from '../shared/types.ts';
import {
  DestinationModel,
  InvitationModel,
  ItineraryModel,
  TravelPreferenceModel,
  TripModel,
  UserModel,
} from './models.ts';
import { SEED_DESTINATIONS } from './seedDestinations.ts';

export interface StoredUser extends PublicUser {
  passwordHash: string;
}

interface FileDatabaseSchema {
  users: StoredUser[];
  destinations: Destination[];
  preferences: TravelPreference[];
  trips: Trip[];
  itineraries: Itinerary[];
  invitations: Invitation[];
}

const DATA_FILE_PATH = path.resolve(process.cwd(), '.duotrip-data.json');

let dbMode: 'mongodb' | 'local-file' = 'local-file';
let memoryFallback: FileDatabaseSchema = {
  users: [],
  destinations: [...SEED_DESTINATIONS],
  preferences: [],
  trips: [],
  itineraries: [],
  invitations: [],
};

function loadFileDb(): FileDatabaseSchema {
  try {
    if (fs.existsSync(DATA_FILE_PATH)) {
      const raw = fs.readFileSync(DATA_FILE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<FileDatabaseSchema>;
      return {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        destinations:
          Array.isArray(parsed.destinations) && parsed.destinations.length > 0
            ? parsed.destinations
            : [...SEED_DESTINATIONS],
        preferences: Array.isArray(parsed.preferences) ? parsed.preferences : [],
        trips: Array.isArray(parsed.trips) ? parsed.trips : [],
        itineraries: Array.isArray(parsed.itineraries) ? parsed.itineraries : [],
        invitations: Array.isArray(parsed.invitations) ? parsed.invitations : [],
      };
    }
  } catch (err) {
    console.warn('Could not read local store file, initializing fresh store:', err);
  }
  return {
    users: [],
    destinations: [...SEED_DESTINATIONS],
    preferences: [],
    trips: [],
    itineraries: [],
    invitations: [],
  };
}

function saveFileDb(data: FileDatabaseSchema): void {
  memoryFallback = data;
  try {
    fs.writeFileSync(DATA_FILE_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Failed writing local store file:', err);
  }
}

export async function initDatabase(): Promise<{ mode: 'mongodb' | 'local-file' }> {
  const mongoUri = process.env.MONGODB_URI?.trim();
  if (mongoUri) {
    try {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 4500 });
      dbMode = 'mongodb';
      // Seed destinations if empty
      const count = await DestinationModel.countDocuments();
      if (count === 0) {
        await DestinationModel.insertMany(SEED_DESTINATIONS);
      } else {
        // Keep seed destinations synced by slug
        for (const dest of SEED_DESTINATIONS) {
          await DestinationModel.updateOne({ slug: dest.slug }, { $set: dest }, { upsert: true });
        }
      }
      console.log('[DuoTrip DB] Connected to MongoDB.');
      return { mode: 'mongodb' };
    } catch (err) {
      console.warn('[DuoTrip DB] MongoDB connection unavailable, using persistent local store:', err);
    }
  }

  dbMode = 'local-file';
  memoryFallback = loadFileDb();
  // Ensure latest curated destinations are present
  const existingMap = new Map(memoryFallback.destinations.map((d) => [d.slug, d]));
  for (const seed of SEED_DESTINATIONS) {
    existingMap.set(seed.slug, seed);
  }
  memoryFallback.destinations = Array.from(existingMap.values());
  saveFileDb(memoryFallback);
  console.log('[DuoTrip DB] Running in persistent local store mode (set MONGODB_URI for external MongoDB).');
  return { mode: 'local-file' };
}

export function getDatabaseMode(): 'mongodb' | 'local-file' {
  return dbMode;
}

function toPublicUser(u: StoredUser): PublicUser {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    homeCity: u.homeCity,
    preferredCurrency: u.preferredCurrency,
    createdAt: u.createdAt,
  };
}

function mapMongoDoc<T>(doc: unknown): T {
  const obj = (doc as { toObject?: () => Record<string, unknown> }).toObject
    ? (doc as { toObject: () => Record<string, unknown> }).toObject()
    : (doc as Record<string, unknown>);
  const id = obj._id ? String(obj._id) : String(obj.id || '');
  const { _id, __v, ...rest } = obj;
  return { ...rest, id } as T;
}

export const db = {
  // USERS
  async findUserByEmail(email: string): Promise<StoredUser | null> {
    const normalized = email.trim().toLowerCase();
    if (dbMode === 'mongodb') {
      const doc = await UserModel.findOne({ email: normalized });
      return doc ? mapMongoDoc<StoredUser>(doc) : null;
    }
    return memoryFallback.users.find((u) => u.email.toLowerCase() === normalized) || null;
  },

  async findUserById(id: string): Promise<PublicUser | null> {
    if (dbMode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await UserModel.findById(id);
      return doc ? toPublicUser(mapMongoDoc<StoredUser>(doc)) : null;
    }
    const found = memoryFallback.users.find((u) => u.id === id);
    return found ? toPublicUser(found) : null;
  },

  async createUser(input: {
    name: string;
    email: string;
    passwordHash: string;
    homeCity?: string;
    preferredCurrency?: string;
  }): Promise<PublicUser> {
    const now = new Date().toISOString();
    if (dbMode === 'mongodb') {
      const created = await UserModel.create({
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        passwordHash: input.passwordHash,
        homeCity: input.homeCity || 'San Francisco',
        preferredCurrency: input.preferredCurrency || 'USD',
      });
      return toPublicUser(mapMongoDoc<StoredUser>(created));
    }
    const user: StoredUser = {
      id: crypto.randomUUID(),
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      passwordHash: input.passwordHash,
      homeCity: input.homeCity || 'San Francisco',
      preferredCurrency: input.preferredCurrency || 'USD',
      createdAt: now,
    };
    memoryFallback.users.push(user);
    saveFileDb(memoryFallback);
    return toPublicUser(user);
  },

  async updateUser(
    id: string,
    updates: { name?: string; homeCity?: string; preferredCurrency?: string }
  ): Promise<PublicUser | null> {
    if (dbMode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(id)) return null;
      const doc = await UserModel.findByIdAndUpdate(id, { $set: updates }, { new: true });
      return doc ? toPublicUser(mapMongoDoc<StoredUser>(doc)) : null;
    }
    const idx = memoryFallback.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    memoryFallback.users[idx] = {
      ...memoryFallback.users[idx],
      ...(updates.name ? { name: updates.name.trim() } : {}),
      ...(updates.homeCity ? { homeCity: updates.homeCity.trim() } : {}),
      ...(updates.preferredCurrency ? { preferredCurrency: updates.preferredCurrency.trim() } : {}),
    };
    saveFileDb(memoryFallback);
    return toPublicUser(memoryFallback.users[idx]);
  },

  // DESTINATIONS
  async listDestinations(): Promise<Destination[]> {
    if (dbMode === 'mongodb') {
      const docs = await DestinationModel.find({}).lean();
      return docs.map((d) => {
        const { _id, __v, ...rest } = d as Record<string, unknown>;
        return rest as unknown as Destination;
      });
    }
    return memoryFallback.destinations;
  },

  async getDestinationBySlug(slug: string): Promise<Destination | null> {
    if (dbMode === 'mongodb') {
      const doc = await DestinationModel.findOne({ slug }).lean();
      if (!doc) return null;
      const { _id, __v, ...rest } = doc as Record<string, unknown>;
      return rest as unknown as Destination;
    }
    return memoryFallback.destinations.find((d) => d.slug === slug) || null;
  },

  // TRIPS
  async listTripsForUser(userId: string): Promise<Trip[]> {
    if (dbMode === 'mongodb') {
      const docs = await TripModel.find({
        $or: [{ createdBy: userId }, { travellerAId: userId }, { travellerBId: userId }],
      }).sort({ updatedAt: -1 });
      return docs.map((d) => mapMongoDoc<Trip>(d));
    }
    return memoryFallback.trips
      .filter((t) => t.createdBy === userId || t.travellerAId === userId || t.travellerBId === userId)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  },

  async getTripById(tripId: string): Promise<Trip | null> {
    if (dbMode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(tripId)) return null;
      const doc = await TripModel.findById(tripId);
      return doc ? mapMongoDoc<Trip>(doc) : null;
    }
    return memoryFallback.trips.find((t) => t.id === tripId) || null;
  },

  async createTrip(input: Omit<Trip, 'id' | 'createdAt' | 'updatedAt'>): Promise<Trip> {
    const now = new Date().toISOString();
    if (dbMode === 'mongodb') {
      const doc = await TripModel.create(input);
      return mapMongoDoc<Trip>(doc);
    }
    const trip: Trip = {
      ...input,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    };
    memoryFallback.trips.push(trip);
    saveFileDb(memoryFallback);
    return trip;
  },

  async updateTrip(tripId: string, updates: Partial<Trip>): Promise<Trip | null> {
    const now = new Date().toISOString();
    if (dbMode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(tripId)) return null;
      const doc = await TripModel.findByIdAndUpdate(
        tripId,
        { $set: { ...updates, updatedAt: now } },
        { new: true }
      );
      return doc ? mapMongoDoc<Trip>(doc) : null;
    }
    const idx = memoryFallback.trips.findIndex((t) => t.id === tripId);
    if (idx === -1) return null;
    memoryFallback.trips[idx] = {
      ...memoryFallback.trips[idx],
      ...updates,
      id: tripId,
      updatedAt: now,
    };
    saveFileDb(memoryFallback);
    return memoryFallback.trips[idx];
  },

  async deleteTrip(tripId: string): Promise<boolean> {
    if (dbMode === 'mongodb') {
      if (!mongoose.Types.ObjectId.isValid(tripId)) return false;
      const res = await TripModel.findByIdAndDelete(tripId);
      if (!res) return false;
      await TravelPreferenceModel.deleteMany({ tripId });
      await ItineraryModel.deleteMany({ tripId });
      await InvitationModel.deleteMany({ tripId });
      return true;
    }
    const before = memoryFallback.trips.length;
    memoryFallback.trips = memoryFallback.trips.filter((t) => t.id !== tripId);
    if (memoryFallback.trips.length === before) return false;
    memoryFallback.preferences = memoryFallback.preferences.filter((p) => p.tripId !== tripId);
    memoryFallback.itineraries = memoryFallback.itineraries.filter((i) => i.tripId !== tripId);
    memoryFallback.invitations = memoryFallback.invitations.filter((inv) => inv.tripId !== tripId);
    saveFileDb(memoryFallback);
    return true;
  },

  // PREFERENCES
  async getPreferencesForTrip(tripId: string): Promise<TravelPreference[]> {
    if (dbMode === 'mongodb') {
      const docs = await TravelPreferenceModel.find({ tripId });
      return docs.map((d) => mapMongoDoc<TravelPreference>(d));
    }
    return memoryFallback.preferences.filter((p) => p.tripId === tripId);
  },

  async upsertPreference(
    pref: Omit<TravelPreference, 'id' | 'updatedAt'>
  ): Promise<TravelPreference> {
    const now = new Date().toISOString();
    if (dbMode === 'mongodb') {
      const doc = await TravelPreferenceModel.findOneAndUpdate(
        { tripId: pref.tripId, role: pref.role },
        { $set: { ...pref } },
        { upsert: true, new: true }
      );
      return mapMongoDoc<TravelPreference>(doc);
    }
    const idx = memoryFallback.preferences.findIndex(
      (p) => p.tripId === pref.tripId && p.role === pref.role
    );
    const saved: TravelPreference = {
      ...pref,
      id: idx >= 0 ? memoryFallback.preferences[idx].id : crypto.randomUUID(),
      updatedAt: now,
    };
    if (idx >= 0) {
      memoryFallback.preferences[idx] = saved;
    } else {
      memoryFallback.preferences.push(saved);
    }
    saveFileDb(memoryFallback);
    return saved;
  },

  // ITINERARIES
  async getItineraryByTripId(tripId: string): Promise<Itinerary | null> {
    if (dbMode === 'mongodb') {
      const doc = await ItineraryModel.findOne({ tripId });
      return doc ? mapMongoDoc<Itinerary>(doc) : null;
    }
    return memoryFallback.itineraries.find((i) => i.tripId === tripId) || null;
  },

  async upsertItinerary(input: {
    tripId: string;
    destinationSlug: string;
    days: Itinerary['days'];
  }): Promise<Itinerary> {
    const now = new Date().toISOString();
    if (dbMode === 'mongodb') {
      const doc = await ItineraryModel.findOneAndUpdate(
        { tripId: input.tripId },
        { $set: { destinationSlug: input.destinationSlug, days: input.days } },
        { upsert: true, new: true }
      );
      return mapMongoDoc<Itinerary>(doc);
    }
    const idx = memoryFallback.itineraries.findIndex((i) => i.tripId === input.tripId);
    const saved: Itinerary = {
      id: idx >= 0 ? memoryFallback.itineraries[idx].id : crypto.randomUUID(),
      tripId: input.tripId,
      destinationSlug: input.destinationSlug,
      days: input.days,
      updatedAt: now,
    };
    if (idx >= 0) {
      memoryFallback.itineraries[idx] = saved;
    } else {
      memoryFallback.itineraries.push(saved);
    }
    saveFileDb(memoryFallback);
    return saved;
  },

  // INVITATIONS
  async listInvitationsForTrip(tripId: string): Promise<Invitation[]> {
    if (dbMode === 'mongodb') {
      const docs = await InvitationModel.find({ tripId }).sort({ createdAt: -1 });
      return docs.map((d) => mapMongoDoc<Invitation>(d));
    }
    return memoryFallback.invitations
      .filter((i) => i.tripId === tripId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async getInvitationByCode(code: string): Promise<Invitation | null> {
    if (dbMode === 'mongodb') {
      const doc = await InvitationModel.findOne({ code: code.trim() });
      return doc ? mapMongoDoc<Invitation>(doc) : null;
    }
    return memoryFallback.invitations.find((i) => i.code === code.trim()) || null;
  },

  async createInvitation(input: Omit<Invitation, 'id' | 'createdAt'>): Promise<Invitation> {
    const now = new Date().toISOString();
    if (dbMode === 'mongodb') {
      const doc = await InvitationModel.create(input);
      return mapMongoDoc<Invitation>(doc);
    }
    const inv: Invitation = {
      ...input,
      id: crypto.randomUUID(),
      createdAt: now,
    };
    memoryFallback.invitations.push(inv);
    saveFileDb(memoryFallback);
    return inv;
  },

  async markInvitationAccepted(code: string, userId: string): Promise<Invitation | null> {
    if (dbMode === 'mongodb') {
      const doc = await InvitationModel.findOneAndUpdate(
        { code: code.trim() },
        { $set: { status: 'accepted', acceptedBy: userId } },
        { new: true }
      );
      return doc ? mapMongoDoc<Invitation>(doc) : null;
    }
    const idx = memoryFallback.invitations.findIndex((i) => i.code === code.trim());
    if (idx === -1) return null;
    memoryFallback.invitations[idx] = {
      ...memoryFallback.invitations[idx],
      status: 'accepted',
      acceptedBy: userId,
    };
    saveFileDb(memoryFallback);
    return memoryFallback.invitations[idx];
  },
};
