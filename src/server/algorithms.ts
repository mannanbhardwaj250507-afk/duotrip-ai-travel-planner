import crypto from 'node:crypto';
import type {
  ArchetypeName,
  BudgetOverrides,
  BudgetRealityCheck,
  ClimatePreference,
  DayMood,
  Destination,
  DestinationMatch,
  DNAScores,
  FairnessMetrics,
  Itinerary,
  ItineraryActivity,
  ItineraryDay,
  PreferenceComparison,
  TerrainPreference,
  TravelDNAProfile,
  TravelPace,
  TravelPreference,
} from '../shared/types.ts';

function clamp(n: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

export interface QuizSubmissionInput {
  travellerName: string;
  climate: ClimatePreference;
  terrain: TerrainPreference;
  adventureVsRelax: number;
  foodFocus: number;
  sightseeing: number;
  culturalDepth: number;
  travelPace: TravelPace;
  budgetPerPerson: number;
  interests: string[];
  dietaryNotes?: string;
}

const ARCHETYPE_DESCRIPTIONS: Record<
  ArchetypeName,
  { tagline: string; summary: string; strengths: string[]; compromiseNote: string }
> = {
  'The Adventurer': {
    tagline: 'Chasing ridge lines, kinetic days, and untamed horizons.',
    summary:
      'You recharge through physical momentum—mountain trails, water sports, and sweeping natural panoramas. Slow resort days feel restless without a summit or excursion on the calendar.',
    strengths: ['High energy for full-day excursions', 'Embraces spontaneous detours', 'Drawn to dramatic landscapes'],
    compromiseNote: 'Pair morning expeditions with unhurried evenings so a slower-paced partner never feels burned out.',
  },
  'The Relaxer': {
    tagline: 'Unrushed mornings, restorative sanctuaries, and scenic stillness.',
    summary:
      'Travel for you is restoration, not a checklist. You treasure slow breakfasts, thermal baths, quiet coastal terraces, and breathing room between highlights.',
    strengths: ['Keeps the trip grounded and stress-free', 'Spots serene stays and wellness gems', 'Prevents itinerary fatigue'],
    compromiseNote: 'Carve out dedicated anchor experiences each day so an active partner still gets their thrill.',
  },
  'The Foodie': {
    tagline: 'Mapping every destination through markets, kitchens, and local tables.',
    summary:
      'Your sharpest travel memories start with regional ingredients—street-market tastings, neighbourhood bistros, vineyards, and hands-on cooking traditions.',
    strengths: ['Uncovers authentic local neighbourhoods', 'Turns meals into cultural highlights', 'Unites both travellers at the table'],
    compromiseNote: 'Balance long tasting dinners with daytime outdoor walks or scenic viewpoints.',
  },
  'The Culture Seeker': {
    tagline: 'Architecture, living history, craftsmanship, and local stories.',
    summary:
      'You travel to understand how places think and feel—historic quarters, artisan workshops, museums, and heritage trails give every stop deeper meaning.',
    strengths: ['Brings rich context to every landmark', 'Finds meaningful indoor backups on rainy days', 'Appreciates local artistry'],
    compromiseNote: 'Blend museum blocks with open-air promenades or café breaks to keep energy light.',
  },
  'The Explorer': {
    tagline: 'Curious wanderer blending urban neighbourhoods with wild edges.',
    summary:
      'You thrive on discovery—scenic transit routes, multi-stop sightseeing loops, hidden viewpoints, and diverse terrains within a single trip.',
    strengths: ['Adapts smoothly across terrains', 'Great at linking logistics and routes', 'Energized by variety'],
    compromiseNote: 'Keep at least one free afternoon unscheduled so the trip still leaves space to linger.',
  },
  'The Luxury Traveller': {
    tagline: 'Elevated comfort, curated stays, and seamless, high-touch experiences.',
    summary:
      'You prioritize thoughtful design, boutique accommodations, private transfers, and memorable dining over roughing it—making every travel hour effortless.',
    strengths: ['Elevates accommodation and comfort quality', 'Prefers stress-free logistics', 'Values memorable signature nights'],
    compromiseNote: 'Use high-value destinations where upscale stays remain accessible within your partner’s budget.',
  },
};

export function computeTravelDNA(input: QuizSubmissionInput): TravelDNAProfile {
  const paceBoost = input.travelPace === 'fast' ? 14 : input.travelPace === 'balanced' ? 6 : -8;
  const interestSet = new Set(input.interests.map((i) => i.toLowerCase()));

  const adventure = clamp(
    input.adventureVsRelax * 8.5 +
      paceBoost +
      (input.terrain === 'mountains' ? 10 : 0) +
      (interestSet.has('hiking') || interestSet.has('water sports') ? 10 : 0)
  );

  const relaxation = clamp(
    (11 - input.adventureVsRelax) * 8.2 +
      (input.travelPace === 'slow' ? 14 : input.travelPace === 'balanced' ? 4 : -10) +
      (input.terrain === 'beaches' ? 10 : 0) +
      (interestSet.has('spa & wellness') ? 12 : 0)
  );

  const food = clamp(
    input.foodFocus * 9.0 +
      (interestSet.has('street food') || interestSet.has('wine & cafes') || interestSet.has('cooking class') ? 10 : 0)
  );

  const culture = clamp(
    input.culturalDepth * 5.8 +
      input.sightseeing * 3.4 +
      (input.terrain === 'cities' ? 8 : 0) +
      (interestSet.has('museums & art') || interestSet.has('history & architecture') ? 10 : 0)
  );

  const nature = clamp(
    (input.terrain === 'mountains' || input.terrain === 'forests' ? 32 : input.terrain === 'beaches' ? 24 : 12) +
      input.adventureVsRelax * 4.2 +
      (11 - input.sightseeing) * 1.5 +
      (interestSet.has('wildlife & parks') || interestSet.has('hiking') ? 16 : 0)
  );

  const budgetNorm = Math.min(100, Math.max(15, ((input.budgetPerPerson - 700) / 3800) * 85 + 15));
  const luxury = clamp(
    budgetNorm * 0.72 +
      (input.travelPace === 'slow' ? 12 : 4) +
      (interestSet.has('boutique stays') || interestSet.has('spa & wellness') ? 14 : 0)
  );

  const scores: DNAScores = { adventure, relaxation, food, culture, nature, luxury };

  const ranked: Array<{ archetype: ArchetypeName; score: number }> = [
    { archetype: 'The Adventurer', score: adventure * 0.65 + nature * 0.35 },
    { archetype: 'The Relaxer', score: relaxation * 0.75 + luxury * 0.25 },
    { archetype: 'The Foodie', score: food * 0.8 + culture * 0.2 },
    { archetype: 'The Culture Seeker', score: culture * 0.8 + input.sightseeing * 10 * 0.2 },
    { archetype: 'The Explorer', score: input.sightseeing * 10 * 0.55 + adventure * 0.25 + culture * 0.2 },
    { archetype: 'The Luxury Traveller', score: luxury * 0.78 + relaxation * 0.22 },
  ];
  ranked.sort((a, b) => b.score - a.score);

  const primary = ranked[0].archetype;
  const secondary = ranked[1].archetype;
  const meta = ARCHETYPE_DESCRIPTIONS[primary];

  return {
    archetype: primary,
    secondaryArchetype: secondary,
    tagline: meta.tagline,
    summary: meta.summary,
    strengths: meta.strengths,
    compromiseNote: meta.compromiseNote,
    scores,
  };
}

export function computePreferenceComparison(
  prefA: TravelPreference,
  prefB: TravelPreference
): PreferenceComparison {
  const commonGround: PreferenceComparison['commonGround'] = [];
  const conflicts: PreferenceComparison['conflicts'] = [];

  if (prefA.climate === prefB.climate || prefA.climate === 'any' || prefB.climate === 'any') {
    commonGround.push({
      dimension: 'Climate',
      detail:
        prefA.climate === prefB.climate
          ? `Both travellers prefer ${prefA.climate} conditions.`
          : `Flexible climate overlap (${prefA.climate} & ${prefB.climate}).`,
      strength: prefA.climate === prefB.climate ? 'High' : 'Moderate',
    });
  } else {
    conflicts.push({
      dimension: 'Climate',
      travellerAValue: prefA.climate,
      travellerBValue: prefB.climate,
      gapSeverity: 'Notable',
      strategy: 'Target temperate coastal or shoulder-season mountain valleys that avoid temperature extremes.',
    });
  }

  if (prefA.terrain === prefB.terrain || prefA.terrain === 'mixed' || prefB.terrain === 'mixed') {
    commonGround.push({
      dimension: 'Landscape & Terrain',
      detail: `Shared enthusiasm for ${prefA.terrain === 'mixed' ? prefB.terrain : prefA.terrain} settings.`,
      strength: 'High',
    });
  } else {
    conflicts.push({
      dimension: 'Landscape & Terrain',
      travellerAValue: prefA.terrain,
      travellerBValue: prefB.terrain,
      gapSeverity: 'Notable',
      strategy: 'Select multi-terrain hubs (coastal mountains or historic cities beside nature reserves).',
    });
  }

  const advDiff = Math.abs(prefA.adventureVsRelax - prefB.adventureVsRelax);
  if (advDiff <= 2) {
    commonGround.push({
      dimension: 'Energy & Activity Balance',
      detail: `Similar adventure-to-relaxation ratio (${prefA.adventureVsRelax}/10 vs ${prefB.adventureVsRelax}/10).`,
      strength: advDiff <= 1 ? 'High' : 'Moderate',
    });
  } else {
    conflicts.push({
      dimension: 'Adventure vs. Relaxation',
      travellerAValue: `${prefA.adventureVsRelax}/10 intensity`,
      travellerBValue: `${prefB.adventureVsRelax}/10 intensity`,
      gapSeverity: advDiff >= 5 ? 'High' : 'Notable',
      strategy: 'Schedule active outdoor excursions in the morning and restorative wellness or terrace time in the afternoon.',
    });
  }

  const foodDiff = Math.abs(prefA.foodFocus - prefB.foodFocus);
  if (foodDiff <= 2 && (prefA.foodFocus >= 6 || prefB.foodFocus >= 6)) {
    commonGround.push({
      dimension: 'Culinary Priority',
      detail: 'Both value memorable local food experiences as a core trip pillar.',
      strength: 'High',
    });
  } else if (foodDiff >= 4) {
    conflicts.push({
      dimension: 'Culinary Focus',
      travellerAValue: `${prefA.foodFocus}/10`,
      travellerBValue: `${prefB.foodFocus}/10`,
      gapSeverity: 'Mild',
      strategy: 'Use bustling food halls where gourmet tastings sit beside quick casual stops.',
    });
  }

  const cultureDiff = Math.abs(prefA.culturalDepth - prefB.culturalDepth);
  if (cultureDiff <= 2) {
    commonGround.push({
      dimension: 'Cultural Immersion',
      detail: 'Well aligned on museum, heritage, and local neighbourhood depth.',
      strength: cultureDiff <= 1 ? 'High' : 'Moderate',
    });
  } else {
    conflicts.push({
      dimension: 'Cultural Depth',
      travellerAValue: `${prefA.culturalDepth}/10`,
      travellerBValue: `${prefB.culturalDepth}/10`,
      gapSeverity: cultureDiff >= 5 ? 'High' : 'Mild',
      strategy: 'Combine architectural districts with outdoor cafés or scenic walks rather than long indoor-only days.',
    });
  }

  if (prefA.travelPace === prefB.travelPace) {
    commonGround.push({
      dimension: 'Daily Travel Pace',
      detail: `Matched ${prefA.travelPace} daily rhythm.`,
      strength: 'High',
    });
  } else {
    conflicts.push({
      dimension: 'Travel Pace',
      travellerAValue: `${prefA.travelPace} pace`,
      travellerBValue: `${prefB.travelPace} pace`,
      gapSeverity:
        (prefA.travelPace === 'slow' && prefB.travelPace === 'fast') ||
        (prefA.travelPace === 'fast' && prefB.travelPace === 'slow')
          ? 'High'
          : 'Mild',
      strategy: 'Anchor two core experiences per day and keep one flexible afternoon block optional.',
    });
  }

  const budgetGapUsd = Math.abs(prefA.budgetPerPerson - prefB.budgetPerPerson);
  if (budgetGapUsd <= 400) {
    commonGround.push({
      dimension: 'Budget Comfort Zone',
      detail: `Budgets align closely ($${prefA.budgetPerPerson.toLocaleString()} vs $${prefB.budgetPerPerson.toLocaleString()}).`,
      strength: 'High',
    });
  } else {
    conflicts.push({
      dimension: 'Budget Range',
      travellerAValue: `$${prefA.budgetPerPerson.toLocaleString()}`,
      travellerBValue: `$${prefB.budgetPerPerson.toLocaleString()}`,
      gapSeverity: budgetGapUsd > 1200 ? 'High' : 'Notable',
      strategy: 'Prioritize destinations with strong boutique value so comfort stays within the lower target budget.',
    });
  }

  const sharedInterests = prefA.interests.filter((i) =>
    prefB.interests.map((x) => x.toLowerCase()).includes(i.toLowerCase())
  );
  if (sharedInterests.length > 0) {
    commonGround.push({
      dimension: 'Shared Interests',
      detail: `Both selected: ${sharedInterests.join(', ')}.`,
      strength: sharedInterests.length >= 2 ? 'High' : 'Moderate',
    });
  }

  // Transparent overall alignment calculation
  const dimScores = [
    100 - advDiff * 9,
    100 - foodDiff * 8,
    100 - cultureDiff * 8,
    100 - Math.abs(prefA.sightseeing - prefB.sightseeing) * 8,
    prefA.climate === prefB.climate || prefA.climate === 'any' || prefB.climate === 'any' ? 92 : 58,
    prefA.terrain === prefB.terrain || prefA.terrain === 'mixed' || prefB.terrain === 'mixed' ? 94 : 60,
    prefA.travelPace === prefB.travelPace ? 95 : 70,
    Math.max(40, 100 - (budgetGapUsd / 2500) * 60),
  ];

  const overallAlignment = clamp(dimScores.reduce((acc, s) => acc + s, 0) / dimScores.length, 25, 99);

  const recommendedDailyPace =
    prefA.travelPace === prefB.travelPace
      ? `Follow a ${prefA.travelPace} schedule (${prefA.travelPace === 'slow' ? '2 anchors/day' : prefA.travelPace === 'fast' ? '4 stops/day' : '3 balanced blocks/day'}).`
      : 'Use a balanced 3-block cadence: shared morning anchor, split or flexible afternoon, shared evening meal.';

  return {
    overallAlignment,
    commonGround,
    conflicts,
    budgetGapUsd,
    recommendedDailyPace,
  };
}

function scoreTravellerFitForDestination(
  pref: TravelPreference,
  dest: Destination,
  daysCount: number
): { score: number; reasons: string[]; friction: string | null } {
  const reasons: string[] = [];
  let friction: string | null = null;

  // 1. DNA vector alignment (cosine-like weighted proximity across 6 dimensions)
  const keys: Array<keyof DNAScores> = ['adventure', 'relaxation', 'food', 'culture', 'nature', 'luxury'];
  let weightedFitSum = 0;
  let weightTotal = 0;
  for (const k of keys) {
    const userVal = pref.travelDna.scores[k];
    const destVal = dest.featureScores[k];
    const weight = 0.5 + userVal / 100; // Prioritize dimensions the traveller actually cares about
    const diff = Math.abs(userVal - destVal);
    const dimFit = Math.max(0, 100 - diff * 1.15);
    weightedFitSum += dimFit * weight;
    weightTotal += weight;
  }
  const dnaFit = weightedFitSum / weightTotal;

  // 2. Climate fit
  let climateFit = 75;
  if (pref.climate === 'any' || pref.climate === dest.climate) {
    climateFit = 100;
    if (pref.climate !== 'any') reasons.push(`Matches ${pref.travellerName}'s ${pref.climate} climate preference`);
  } else if (
    (pref.climate === 'temperate' && (dest.climate === 'coastal' || dest.climate === 'alpine')) ||
    (pref.climate === 'coastal' && dest.climate === 'tropical')
  ) {
    climateFit = 72;
  } else {
    climateFit = 44;
    friction = `${dest.name}'s ${dest.climate} climate differs from ${pref.travellerName}'s ${pref.climate} ideal`;
  }

  // 3. Terrain fit
  let terrainFit = 60;
  if (pref.terrain === 'mixed' || dest.terrains.includes(pref.terrain)) {
    terrainFit = 100;
    if (pref.terrain !== 'mixed') reasons.push(`Offers ${pref.terrain} landscapes for ${pref.travellerName}`);
  } else if (dest.terrains.length >= 3) {
    terrainFit = 78;
  }

  // 4. Pace fit
  const paceFit = dest.paceSupport.includes(pref.travelPace) ? 100 : 68;

  // 5. Budget fit
  const estTotal = dest.flightEstimatePerPerson + dest.dailyBudgetPerPerson * daysCount;
  let budgetFit = 100;
  if (estTotal > pref.budgetPerPerson) {
    const overRatio = (estTotal - pref.budgetPerPerson) / Math.max(300, pref.budgetPerPerson);
    budgetFit = Math.max(25, 100 - overRatio * 120);
    if (overRatio > 0.15 && !friction) {
      friction = `Estimated ~$${estTotal.toLocaleString()} exceeds ${pref.travellerName}'s $${pref.budgetPerPerson.toLocaleString()} budget`;
    }
  } else {
    reasons.push(`Fits within ${pref.travellerName}'s $${pref.budgetPerPerson.toLocaleString()} budget`);
  }

  const finalScore = clamp(
    dnaFit * 0.46 + climateFit * 0.15 + terrainFit * 0.16 + paceFit * 0.08 + budgetFit * 0.15,
    30,
    99
  );

  return { score: finalScore, reasons, friction };
}

export function computeDestinationMatches(
  prefA: TravelPreference,
  prefB: TravelPreference,
  destinations: Destination[],
  daysCount = 5
): DestinationMatch[] {
  const results = destinations.map((dest) => {
    const fitA = scoreTravellerFitForDestination(prefA, dest, daysCount);
    const fitB = scoreTravellerFitForDestination(prefB, dest, daysCount);

    // Harmonic blend + balance penalty ensures lopsided destinations rank lower than true compromises
    const balanceDelta = Math.abs(fitA.score - fitB.score);
    const harmonic = (2 * fitA.score * fitB.score) / Math.max(1, fitA.score + fitB.score);
    const compromiseScore = clamp(harmonic - balanceDelta * 0.18, 25, 99);

    const whyItMatches: string[] = [];
    // Explain shared strengths
    if (dest.featureScores.food >= 85 && (prefA.foodFocus >= 6 || prefB.foodFocus >= 6)) {
      whyItMatches.push('Standout local culinary scene satisfies food-focused priorities.');
    }
    if (dest.featureScores.adventure >= 70 && dest.featureScores.relaxation >= 76) {
      whyItMatches.push('Rare dual-identity destination: high-energy excursions sit minutes from restorative spas & lounges.');
    }
    if (dest.terrains.length >= 2) {
      whyItMatches.push(`Combines ${dest.terrains.join(' & ')} terrains in one compact itinerary.`);
    }
    for (const r of [...fitA.reasons, ...fitB.reasons]) {
      if (whyItMatches.length < 4 && !whyItMatches.includes(r)) {
        whyItMatches.push(r);
      }
    }

    const compromiseTradeoffs: string[] = [];
    if (fitA.friction) compromiseTradeoffs.push(fitA.friction);
    if (fitB.friction) compromiseTradeoffs.push(fitB.friction);
    if (compromiseTradeoffs.length === 0) {
      compromiseTradeoffs.push('Balanced daily pacing keeps both travellers comfortable without major sacrifices.');
    }

    const estimatedTotalPerPerson = dest.flightEstimatePerPerson + dest.dailyBudgetPerPerson * daysCount;
    const withinBothBudgets =
      estimatedTotalPerPerson <= prefA.budgetPerPerson && estimatedTotalPerPerson <= prefB.budgetPerPerson;

    const alternativeNote = withinBothBudgets
      ? `Great value balance at ~$${estimatedTotalPerPerson.toLocaleString()}/person.`
      : `Consider shifting 1 day from upscale dining to markets or shortening by 1 night to save ~$${dest.dailyBudgetPerPerson}/person.`;

    return {
      destination: dest,
      scoreA: fitA.score,
      scoreB: fitB.score,
      compromiseScore,
      balanceDelta,
      whyItMatches,
      compromiseTradeoffs,
      alternativeNote,
      estimatedTotalPerPerson,
      withinBothBudgets,
    };
  });

  return results.sort((a, b) => b.compromiseScore - a.compromiseScore);
}

function getMoodDefaults(dayIndex: number, prefA: TravelPreference, prefB: TravelPreference): DayMood {
  const avgAdv = (prefA.adventureVsRelax + prefB.adventureVsRelax) / 2;
  const avgFood = (prefA.foodFocus + prefB.foodFocus) / 2;
  const cycle: DayMood[] =
    avgAdv >= 6.5
      ? ['Exploration', 'Adventure', 'Food and culture', 'Nature', 'Relaxation', 'Shopping']
      : avgFood >= 7
      ? ['Food and culture', 'Exploration', 'Relaxation', 'Nature', 'Adventure', 'Shopping']
      : ['Relaxation', 'Food and culture', 'Nature', 'Exploration', 'Shopping', 'Adventure'];
  return cycle[dayIndex % cycle.length];
}

function buildDayActivitiesForMood(
  destination: Destination,
  mood: DayMood,
  dayNumber: number,
  prefA: TravelPreference,
  prefB: TravelPreference
): ItineraryActivity[] {
  const nonAccomPlaces = destination.places.filter((p) => p.category !== 'accommodation');
  const moodPlaces = nonAccomPlaces.filter((p) => p.tags.includes(mood));
  const pool = moodPlaces.length >= 2 ? moodPlaces : nonAccomPlaces;

  const restaurants = destination.places.filter((p) => p.category === 'restaurant');
  const eveningSpot = restaurants[dayNumber % Math.max(1, restaurants.length)] || pool[0];

  const morningPlace = pool[(dayNumber - 1) % pool.length];
  const afternoonPlace = pool[dayNumber % pool.length];

  // Alternate ownership fairly across days
  const morningOwner: 'A' | 'B' | 'Both' = dayNumber % 2 === 1 ? 'A' : 'B';
  const afternoonOwner: 'A' | 'B' | 'Both' = dayNumber % 2 === 1 ? 'B' : 'A';

  const makeFallbackIndoor = (place: typeof morningPlace) =>
    place.indoorAlternative || {
      title: `${destination.name} Covered Artisan & Café Walk`,
      description: `Sheltered cultural market, specialty coffee tasting, and local gallery loop in ${destination.name}.`,
      locationName: `Central ${destination.name}`,
      estimatedCostPerPerson: Math.max(15, Math.round(place.estimatedCostPerPerson * 0.8)),
    };

  const act1: ItineraryActivity = {
    id: crypto.randomUUID(),
    timeSlot: 'Morning',
    title: morningPlace.name,
    description: morningPlace.description,
    category: mood,
    owner: morningOwner,
    estimatedCostPerPerson: morningPlace.estimatedCostPerPerson,
    locationName: `${morningPlace.name}, ${destination.name}`,
    lat: morningPlace.lat,
    lng: morningPlace.lng,
    isOutdoor: morningPlace.isOutdoor,
    usingAlternative: false,
    indoorAlternative: makeFallbackIndoor(morningPlace),
  };

  const act2: ItineraryActivity = {
    id: crypto.randomUUID(),
    timeSlot: 'Afternoon',
    title:
      afternoonPlace.id === morningPlace.id
        ? `${destination.name} ${mood} Discovery Session`
        : afternoonPlace.name,
    description:
      afternoonPlace.id === morningPlace.id
        ? `Curated afternoon ${mood.toLowerCase()} pace tailored to ${
            afternoonOwner === 'A' ? prefA.travellerName : prefB.travellerName
          }.`
        : afternoonPlace.description,
    category: mood,
    owner: afternoonOwner,
    estimatedCostPerPerson: afternoonPlace.estimatedCostPerPerson,
    locationName: `${afternoonPlace.name}, ${destination.name}`,
    lat: afternoonPlace.lat,
    lng: afternoonPlace.lng,
    isOutdoor: afternoonPlace.isOutdoor,
    usingAlternative: false,
    indoorAlternative: makeFallbackIndoor(afternoonPlace),
  };

  const act3: ItineraryActivity = {
    id: crypto.randomUUID(),
    timeSlot: 'Evening',
    title: eveningSpot ? `${eveningSpot.name} Dinner & Stroll` : `Local Evening Dining in ${destination.name}`,
    description: eveningSpot
      ? eveningSpot.description
      : `Shared evening meal celebrating regional flavors in ${destination.name}.`,
    category: 'Food and culture',
    owner: 'Both',
    estimatedCostPerPerson: eveningSpot ? eveningSpot.estimatedCostPerPerson : 38,
    locationName: eveningSpot ? `${eveningSpot.name}, ${destination.name}` : destination.name,
    lat: eveningSpot ? eveningSpot.lat : destination.lat,
    lng: eveningSpot ? eveningSpot.lng : destination.lng,
    isOutdoor: false,
    usingAlternative: false,
    indoorAlternative: {
      title: `Covered Evening Bistro in ${destination.name}`,
      description: 'Warm indoor neighborhood kitchen with regional tasting plates.',
      locationName: `Old Quarter, ${destination.name}`,
      estimatedCostPerPerson: 36,
    },
  };

  return [act1, act2, act3];
}

export function generateMoodItinerary(
  tripId: string,
  destination: Destination,
  startDateStr: string,
  daysCount: number,
  prefA: TravelPreference,
  prefB: TravelPreference,
  customMoods?: DayMood[],
  weatherDays?: Array<{
    mode: 'live' | 'demo';
    condition: ItineraryDay['weatherCondition'];
    tempC: number;
    summary: string;
    isOutdoorRisk: boolean;
  }>
): Omit<Itinerary, 'id' | 'updatedAt'> {
  const start = new Date(startDateStr || Date.now());
  const clampedDays = Math.max(1, Math.min(10, daysCount));
  const days: ItineraryDay[] = [];

  for (let i = 0; i < clampedDays; i++) {
    const d = new Date(start.getTime() + i * 86400000);
    const dateLabel = Number.isNaN(d.getTime())
      ? `Day ${i + 1}`
      : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', weekday: 'short' });

    const mood = customMoods?.[i] || getMoodDefaults(i, prefA, prefB);
    const w = weatherDays?.[i] || {
      mode: 'demo' as const,
      condition: i % 4 === 2 ? ('Rain' as const) : i % 3 === 1 ? ('Partly Cloudy' as const) : ('Sunny' as const),
      tempC: destination.climate === 'tropical' ? 28 : destination.climate === 'alpine' ? 14 : 21,
      summary:
        i % 4 === 2
          ? 'Simulated light afternoon showers (Demo Weather Mode)'
          : 'Clear skies and pleasant breeze (Demo Weather Mode)',
      isOutdoorRisk: i % 4 === 2,
    };

    days.push({
      dayNumber: i + 1,
      dateLabel,
      mood,
      weatherMode: w.mode,
      weatherCondition: w.condition,
      weatherTempC: w.tempC,
      weatherSummary: w.summary,
      isOutdoorRisk: w.isOutdoorRisk,
      activities: buildDayActivitiesForMood(destination, mood, i + 1, prefA, prefB),
    });
  }

  return {
    tripId,
    destinationSlug: destination.slug,
    days,
  };
}

export function regenerateSingleDay(
  day: ItineraryDay,
  destination: Destination,
  newMood: DayMood,
  prefA: TravelPreference,
  prefB: TravelPreference
): ItineraryDay {
  return {
    ...day,
    mood: newMood,
    activities: buildDayActivitiesForMood(destination, newMood, day.dayNumber, prefA, prefB),
  };
}

export function computeFairnessMetrics(
  itinerary: Itinerary,
  prefA: TravelPreference,
  prefB: TravelPreference
): FairnessMetrics {
  let countA = 0;
  let countB = 0;
  let countBoth = 0;

  const categoryMap = new Map<string, { travellerA: number; travellerB: number; shared: number }>();

  const allActivities = itinerary.days.flatMap((d) => d.activities);
  for (const act of allActivities) {
    if (!categoryMap.has(act.category)) {
      categoryMap.set(act.category, { travellerA: 0, travellerB: 0, shared: 0 });
    }
    const entry = categoryMap.get(act.category)!;

    if (act.owner === 'A') {
      countA++;
      entry.travellerA++;
    } else if (act.owner === 'B') {
      countB++;
      entry.travellerB++;
    } else {
      countBoth++;
      entry.shared++;
    }
  }

  const totalActivities = allActivities.length;
  if (totalActivities === 0) {
    return {
      fairnessIndex: 100,
      totalActivities: 0,
      countA: 0,
      countB: 0,
      countBoth: 0,
      satisfactionA: 0,
      satisfactionB: 0,
      shareA: 0,
      shareB: 0,
      shareBoth: 0,
      status: 'Balanced',
      dominantTraveller: 'Neither',
      suggestions: ['Generate or add itinerary activities to measure preference fairness.'],
      categoryBalance: [],
    };
  }

  const shareA = Math.round((countA / totalActivities) * 100);
  const shareB = Math.round((countB / totalActivities) * 100);
  const shareBoth = Math.max(0, 100 - shareA - shareB);

  // Satisfaction weights solo picks + shared picks + category alignment with each traveller's DNA
  const satisfactionA = clamp(((countA + countBoth * 0.72) / totalActivities) * 115, 25, 99);
  const satisfactionB = clamp(((countB + countBoth * 0.72) / totalActivities) * 115, 25, 99);

  const imbalanceGap = Math.abs(countA - countB);
  const gapRatio = imbalanceGap / totalActivities;
  const fairnessIndex = clamp(100 - gapRatio * 125, 20, 100);

  const dominantTraveller: 'A' | 'B' | 'Neither' =
    countA - countB >= 2 ? 'A' : countB - countA >= 2 ? 'B' : 'Neither';

  const status: FairnessMetrics['status'] =
    fairnessIndex >= 85 ? 'Balanced' : fairnessIndex >= 68 ? 'Slight Tilt' : 'Imbalanced';

  const suggestions: string[] = [];
  if (dominantTraveller === 'A') {
    suggestions.push(
      `${prefA.travellerName} currently leads solo picks (${countA} vs ${countB}). Reassign 1–2 slots to ${prefB.travellerName} or mark an evening activity as Shared.`
    );
    suggestions.push(
      `Add a ${prefB.travelDna.archetype.replace('The ', '')}-inspired afternoon block (${prefB.travelPace} pace) for ${prefB.travellerName}.`
    );
  } else if (dominantTraveller === 'B') {
    suggestions.push(
      `${prefB.travellerName} currently leads solo picks (${countB} vs ${countA}). Reassign 1–2 slots to ${prefA.travellerName} or add a Shared compromise stop.`
    );
    suggestions.push(
      `Include a ${prefA.travelDna.archetype.replace('The ', '')}-inspired highlight for ${prefA.travellerName}.`
    );
  } else {
    suggestions.push(
      `Excellent equilibrium between ${prefA.travellerName} and ${prefB.travellerName}. Both travellers have equal voice in this journey.`
    );
  }

  return {
    fairnessIndex,
    totalActivities,
    countA,
    countB,
    countBoth,
    satisfactionA,
    satisfactionB,
    shareA,
    shareB,
    shareBoth,
    status,
    dominantTraveller,
    suggestions,
    categoryBalance: Array.from(categoryMap.entries()).map(([category, vals]) => ({
      category,
      ...vals,
    })),
  };
}

export function autoBalanceItinerary(
  itinerary: Itinerary,
  prefA: TravelPreference,
  prefB: TravelPreference
): Itinerary {
  const clonedDays: ItineraryDay[] = itinerary.days.map((d) => ({
    ...d,
    activities: d.activities.map((a) => ({ ...a })),
  }));

  const countOwners = () => {
    let a = 0;
    let b = 0;
    for (const d of clonedDays) {
      for (const act of d.activities) {
        if (act.owner === 'A') a++;
        if (act.owner === 'B') b++;
      }
    }
    return { a, b };
  };

  let { a, b } = countOwners();
  let guard = 0;
  while (Math.abs(a - b) > 1 && guard < 20) {
    guard++;
    const over: 'A' | 'B' = a > b ? 'A' : 'B';
    const under: 'A' | 'B' = a > b ? 'B' : 'A';
    const underName = under === 'A' ? prefA.travellerName : prefB.travellerName;

    let swapped = false;
    for (const d of clonedDays) {
      for (const act of d.activities) {
        if (act.owner === over) {
          act.owner = under;
          act.description = `${act.description} (Balanced for ${underName})`;
          swapped = true;
          break;
        }
      }
      if (swapped) break;
    }
    if (!swapped) break;
    ({ a, b } = countOwners());
  }

  return {
    ...itinerary,
    days: clonedDays,
  };
}

export function pickSurpriseActivity(
  destination: Destination,
  dayMood: DayMood,
  prefA: TravelPreference,
  prefB: TravelPreference,
  existingTitles: string[]
): ItineraryActivity {
  const existingSet = new Set(existingTitles.map((t) => t.toLowerCase()));

  // Rank destination surprise ideas by overlap with BOTH travellers' DNA traits
  const scored = destination.surpriseIdeas.map((idea) => {
    let overlapScore = 0;
    for (const trait of idea.requiredTraits) {
      const minBoth = Math.min(prefA.travelDna.scores[trait], prefB.travelDna.scores[trait]);
      const avgBoth = (prefA.travelDna.scores[trait] + prefB.travelDna.scores[trait]) / 2;
      overlapScore += minBoth * 0.6 + avgBoth * 0.4;
    }
    if (idea.category === dayMood) overlapScore += 25;
    if (existingSet.has(idea.title.toLowerCase())) overlapScore -= 200;
    return { idea, overlapScore };
  });

  scored.sort((x, y) => y.overlapScore - x.overlapScore);
  const best = scored[0]?.idea;

  if (best && !existingSet.has(best.title.toLowerCase())) {
    return {
      id: crypto.randomUUID(),
      timeSlot: 'Afternoon',
      title: best.title,
      description: `${best.description} (Selected for shared ${best.requiredTraits.join(' & ')} appeal)`,
      category: best.category,
      owner: 'Both',
      estimatedCostPerPerson: best.estimatedCostPerPerson,
      locationName: `${best.locationName}, ${destination.name}`,
      lat: best.lat,
      lng: best.lng,
      isOutdoor: best.isOutdoor,
      usingAlternative: false,
      isSurprise: true,
      indoorAlternative: best.indoorAlternative,
    };
  }

  // Fallback to unused place from destination aligned with shared taste
  const unusedPlace =
    destination.places.find((p) => p.category !== 'accommodation' && !existingSet.has(p.name.toLowerCase())) ||
    destination.places[0];

  return {
    id: crypto.randomUUID(),
    timeSlot: 'Afternoon',
    title: `Hidden Gem: ${unusedPlace.name}`,
    description: `${unusedPlace.description} (Matched to your shared overlap)`,
    category: dayMood,
    owner: 'Both',
    estimatedCostPerPerson: unusedPlace.estimatedCostPerPerson,
    locationName: `${unusedPlace.name}, ${destination.name}`,
    lat: unusedPlace.lat,
    lng: unusedPlace.lng,
    isOutdoor: unusedPlace.isOutdoor,
    usingAlternative: false,
    isSurprise: true,
    indoorAlternative: unusedPlace.indoorAlternative || {
      title: `${destination.name} Artisanal Tasting Lounge`,
      description: 'Cozy indoor regional tasting curated for two.',
      locationName: `Central ${destination.name}`,
      estimatedCostPerPerson: 35,
    },
  };
}

export function computeBudgetRealityCheck(
  destination: Destination,
  daysCount: number,
  prefA: TravelPreference,
  prefB: TravelPreference,
  itinerary?: Itinerary | null,
  overrides?: BudgetOverrides
): BudgetRealityCheck {
  const nights = Math.max(1, daysCount - 1);
  const accomPlace = destination.places.find((p) => p.category === 'accommodation');
  const nightlyPerRoom = accomPlace ? accomPlace.estimatedCostPerPerson * 1.45 : destination.dailyBudgetPerPerson * 0.7;

  // Base per-person calculations
  let transportPerPerson = destination.flightEstimatePerPerson + daysCount * 18;
  let accomPerPerson = Math.round((nightlyPerRoom * nights) / 2);
  let foodPerPerson = Math.round(daysCount * (destination.costTier === 'budget' ? 38 : destination.costTier === 'luxury' ? 88 : 58));

  let activitiesPerPerson = 0;
  if (itinerary && itinerary.days.length > 0) {
    activitiesPerPerson = itinerary.days
      .flatMap((d) => d.activities)
      .reduce((sum, a) => {
        const price = a.usingAlternative ? a.indoorAlternative.estimatedCostPerPerson : a.estimatedCostPerPerson;
        return sum + price;
      }, 0);
  } else {
    activitiesPerPerson = daysCount * 42;
  }

  let shoppingPerPerson = Math.round(daysCount * 22);
  let miscPerPerson = Math.round(daysCount * 16);

  if (typeof overrides?.transportation === 'number') transportPerPerson = overrides.transportation;
  if (typeof overrides?.accommodation === 'number') accomPerPerson = overrides.accommodation;
  if (typeof overrides?.food === 'number') foodPerPerson = overrides.food;
  if (typeof overrides?.activities === 'number') activitiesPerPerson = overrides.activities;
  if (typeof overrides?.shopping === 'number') shoppingPerPerson = overrides.shopping;
  if (typeof overrides?.miscellaneous === 'number') miscPerPerson = overrides.miscellaneous;

  const appliedSet = new Set(overrides?.appliedSavingsIds || []);

  const alternatives: BudgetRealityCheck['cheaperAlternatives'] = [
    {
      id: 'alt-stay',
      title: 'Switch to Boutique Guesthouse / Aparthotel',
      category: 'accommodation',
      estimatedSavingsPerPersonUsd: Math.round(accomPerPerson * 0.24),
      description: 'Save ~24% on lodging by staying one neighbourhood outward with quick transit access.',
      applied: appliedSet.has('alt-stay'),
    },
    {
      id: 'alt-food',
      title: 'Mix Local Market Lunches with Sit-Down Dinners',
      category: 'food',
      estimatedSavingsPerPersonUsd: Math.round(foodPerPerson * 0.22),
      description: 'Keep signature evening dinners while swapping midday cafés for authentic street markets.',
      applied: appliedSet.has('alt-food'),
    },
    {
      id: 'alt-transit',
      title: 'Use Multi-Day Transit Pass & Shoulder-Date Flights',
      category: 'transportation',
      estimatedSavingsPerPersonUsd: Math.round(transportPerPerson * 0.14),
      description: 'Mid-week departures and city transit passes trim transfer overhead.',
      applied: appliedSet.has('alt-transit'),
    },
  ];

  for (const alt of alternatives) {
    if (alt.applied) {
      if (alt.category === 'accommodation') accomPerPerson = Math.max(40, accomPerPerson - alt.estimatedSavingsPerPersonUsd);
      if (alt.category === 'food') foodPerPerson = Math.max(30, foodPerPerson - alt.estimatedSavingsPerPersonUsd);
      if (alt.category === 'transportation') transportPerPerson = Math.max(40, transportPerPerson - alt.estimatedSavingsPerPersonUsd);
    }
  }

  const categories: BudgetRealityCheck['categories'] = [
    {
      key: 'transportation',
      label: 'Transportation & Flights',
      perPersonUsd: Math.round(transportPerPerson),
      estimatedTotalUsd: Math.round(transportPerPerson * 2),
      notes: 'Estimated round-trip airfare plus local transit passes.',
    },
    {
      key: 'accommodation',
      label: 'Accommodation (Shared)',
      perPersonUsd: Math.round(accomPerPerson),
      estimatedTotalUsd: Math.round(accomPerPerson * 2),
      notes: `Estimated ${nights} nights shared double occupancy.`,
    },
    {
      key: 'food',
      label: 'Food & Dining',
      perPersonUsd: Math.round(foodPerPerson),
      estimatedTotalUsd: Math.round(foodPerPerson * 2),
      notes: 'Daily breakfast, markets, and evening sit-down meals.',
    },
    {
      key: 'activities',
      label: 'Activities & Entry Tickets',
      perPersonUsd: Math.round(activitiesPerPerson),
      estimatedTotalUsd: Math.round(activitiesPerPerson * 2),
      notes: 'Synced dynamically with your planned itinerary stops.',
    },
    {
      key: 'shopping',
      label: 'Shopping & Souvenirs',
      perPersonUsd: Math.round(shoppingPerPerson),
      estimatedTotalUsd: Math.round(shoppingPerPerson * 2),
      notes: 'Crafts, local goods, and keepsakes.',
    },
    {
      key: 'miscellaneous',
      label: 'Miscellaneous & Buffer',
      perPersonUsd: Math.round(miscPerPerson),
      estimatedTotalUsd: Math.round(miscPerPerson * 2),
      notes: 'SIM/data, tips, locker fees, and weather contingencies.',
    },
  ];

  const perPersonEstimateUsd = categories.reduce((s, c) => s + c.perPersonUsd, 0);
  const totalTripEstimateUsd = perPersonEstimateUsd * 2;

  const getStatus = (budget: number): 'Within Budget' | 'Near Limit' | 'Over Budget' => {
    if (perPersonEstimateUsd <= budget * 0.92) return 'Within Budget';
    if (perPersonEstimateUsd <= budget * 1.05) return 'Near Limit';
    return 'Over Budget';
  };

  return {
    disclaimer: 'Estimated costs for collaborative trip planning only — not confirmed live booking prices.',
    daysCount,
    totalTripEstimateUsd,
    perPersonEstimateUsd,
    travellerABudgetUsd: prefA.budgetPerPerson,
    travellerBBudgetUsd: prefB.budgetPerPerson,
    combinedBudgetUsd: prefA.budgetPerPerson + prefB.budgetPerPerson,
    statusA: getStatus(prefA.budgetPerPerson),
    statusB: getStatus(prefB.budgetPerPerson),
    categories,
    cheaperAlternatives: alternatives,
  };
}
