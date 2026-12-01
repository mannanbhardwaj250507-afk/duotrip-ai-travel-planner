export type ClimatePreference = 'tropical' | 'temperate' | 'alpine' | 'coastal' | 'arid' | 'any';
export type TerrainPreference = 'mountains' | 'beaches' | 'forests' | 'cities' | 'mixed';
export type TravelPace = 'slow' | 'balanced' | 'fast';
export type DayMood =
  | 'Adventure'
  | 'Relaxation'
  | 'Exploration'
  | 'Food and culture'
  | 'Nature'
  | 'Shopping';

export type ArchetypeName =
  | 'The Explorer'
  | 'The Relaxer'
  | 'The Foodie'
  | 'The Culture Seeker'
  | 'The Adventurer'
  | 'The Luxury Traveller';

export interface DNAScores {
  adventure: number;
  relaxation: number;
  food: number;
  culture: number;
  nature: number;
  luxury: number;
}

export interface TravelDNAProfile {
  archetype: ArchetypeName;
  secondaryArchetype: ArchetypeName;
  tagline: string;
  summary: string;
  strengths: string[];
  compromiseNote: string;
  scores: DNAScores;
}

export interface TravelPreference {
  id: string;
  tripId: string;
  userId?: string;
  role: 'A' | 'B';
  travellerName: string;
  climate: ClimatePreference;
  terrain: TerrainPreference;
  adventureVsRelax: number; // 1 (Pure Relaxation) to 10 (High Adrenaline Adventure)
  foodFocus: number; // 1 to 10
  sightseeing: number; // 1 to 10
  culturalDepth: number; // 1 to 10
  travelPace: TravelPace;
  budgetPerPerson: number; // USD total trip budget per person
  interests: string[];
  dietaryNotes?: string;
  travelDna: TravelDNAProfile;
  updatedAt: string;
}

export interface DestinationPlace {
  id: string;
  name: string;
  category: 'attraction' | 'accommodation' | 'restaurant' | 'activity';
  description: string;
  lat: number;
  lng: number;
  estimatedCostPerPerson: number;
  isOutdoor: boolean;
  tags: string[];
  indoorAlternative?: {
    title: string;
    description: string;
    locationName: string;
    estimatedCostPerPerson: number;
  };
}

export interface Destination {
  slug: string;
  name: string;
  country: string;
  region: string;
  tagline: string;
  description: string;
  lat: number;
  lng: number;
  imageKey: string;
  climate: ClimatePreference;
  terrains: TerrainPreference[];
  paceSupport: TravelPace[];
  costTier: 'budget' | 'moderate' | 'upscale' | 'luxury';
  dailyBudgetPerPerson: number;
  flightEstimatePerPerson: number;
  bestMonths: string;
  highlights: string[];
  featureScores: DNAScores;
  places: DestinationPlace[];
  surpriseIdeas: Array<{
    title: string;
    description: string;
    category: DayMood;
    locationName: string;
    lat: number;
    lng: number;
    estimatedCostPerPerson: number;
    isOutdoor: boolean;
    requiredTraits: Array<keyof DNAScores>;
    indoorAlternative: {
      title: string;
      description: string;
      locationName: string;
      estimatedCostPerPerson: number;
    };
  }>;
}

export interface DestinationMatch {
  destination: Destination;
  scoreA: number;
  scoreB: number;
  compromiseScore: number;
  balanceDelta: number;
  whyItMatches: string[];
  compromiseTradeoffs: string[];
  alternativeNote: string;
  estimatedTotalPerPerson: number;
  withinBothBudgets: boolean;
}

export interface PreferenceComparison {
  overallAlignment: number;
  commonGround: Array<{
    dimension: string;
    detail: string;
    strength: 'High' | 'Moderate';
  }>;
  conflicts: Array<{
    dimension: string;
    travellerAValue: string;
    travellerBValue: string;
    gapSeverity: 'Mild' | 'Notable' | 'High';
    strategy: string;
  }>;
  budgetGapUsd: number;
  recommendedDailyPace: string;
}

export interface ItineraryActivity {
  id: string;
  timeSlot: 'Morning' | 'Midday' | 'Afternoon' | 'Evening';
  title: string;
  description: string;
  category: DayMood;
  owner: 'A' | 'B' | 'Both';
  estimatedCostPerPerson: number;
  locationName: string;
  lat: number;
  lng: number;
  isOutdoor: boolean;
  usingAlternative: boolean;
  isSurprise?: boolean;
  indoorAlternative: {
    title: string;
    description: string;
    locationName: string;
    estimatedCostPerPerson: number;
  };
}

export interface ItineraryDay {
  dayNumber: number;
  dateLabel: string;
  mood: DayMood;
  weatherMode: 'live' | 'demo';
  weatherCondition: 'Sunny' | 'Partly Cloudy' | 'Rain' | 'Storm' | 'Windy';
  weatherTempC: number;
  weatherSummary: string;
  isOutdoorRisk: boolean;
  activities: ItineraryActivity[];
}

export interface Itinerary {
  id: string;
  tripId: string;
  destinationSlug: string;
  days: ItineraryDay[];
  updatedAt: string;
}

export interface FairnessMetrics {
  fairnessIndex: number;
  totalActivities: number;
  countA: number;
  countB: number;
  countBoth: number;
  satisfactionA: number;
  satisfactionB: number;
  shareA: number;
  shareB: number;
  shareBoth: number;
  status: 'Balanced' | 'Slight Tilt' | 'Imbalanced';
  dominantTraveller: 'A' | 'B' | 'Neither';
  suggestions: string[];
  categoryBalance: Array<{
    category: string;
    travellerA: number;
    travellerB: number;
    shared: number;
  }>;
}

export interface BudgetCategoryBreakdown {
  key: 'transportation' | 'accommodation' | 'food' | 'activities' | 'shopping' | 'miscellaneous';
  label: string;
  estimatedTotalUsd: number;
  perPersonUsd: number;
  notes: string;
}

export interface BudgetRealityCheck {
  disclaimer: string;
  daysCount: number;
  totalTripEstimateUsd: number;
  perPersonEstimateUsd: number;
  travellerABudgetUsd: number;
  travellerBBudgetUsd: number;
  combinedBudgetUsd: number;
  statusA: 'Within Budget' | 'Near Limit' | 'Over Budget';
  statusB: 'Within Budget' | 'Near Limit' | 'Over Budget';
  categories: BudgetCategoryBreakdown[];
  cheaperAlternatives: Array<{
    id: string;
    title: string;
    category: BudgetCategoryBreakdown['key'];
    estimatedSavingsPerPersonUsd: number;
    description: string;
    applied: boolean;
  }>;
}

export interface BudgetOverrides {
  transportation?: number;
  accommodation?: number;
  food?: number;
  activities?: number;
  shopping?: number;
  miscellaneous?: number;
  appliedSavingsIds?: string[];
}

export interface Trip {
  id: string;
  title: string;
  createdBy: string;
  travellerAId: string;
  travellerBId?: string;
  travellerAName: string;
  travellerBName: string;
  startDate: string;
  endDate: string;
  daysCount: number;
  selectedDestinationSlug?: string;
  status: 'draft' | 'planning' | 'finalized';
  budgetOverrides?: BudgetOverrides;
  createdAt: string;
  updatedAt: string;
}

export interface Invitation {
  id: string;
  tripId: string;
  code: string;
  createdBy: string;
  invitedEmail?: string;
  status: 'pending' | 'accepted';
  acceptedBy?: string;
  createdAt: string;
  expiresAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  homeCity: string;
  preferredCurrency: string;
  createdAt: string;
}

export interface TripBundle {
  trip: Trip;
  preferenceA?: TravelPreference;
  preferenceB?: TravelPreference;
  comparison?: PreferenceComparison;
  matches: DestinationMatch[];
  selectedDestination?: Destination;
  itinerary?: Itinerary;
  fairness?: FairnessMetrics;
  budget?: BudgetRealityCheck;
  invitations: Invitation[];
}
