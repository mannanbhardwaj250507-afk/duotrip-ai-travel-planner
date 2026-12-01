import mongoose, { Schema } from 'mongoose';

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    homeCity: { type: String, default: 'San Francisco' },
    preferredCurrency: { type: String, default: 'USD' },
  },
  { timestamps: true }
);

const DestinationSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true },
    name: { type: String, required: true },
    country: { type: String, required: true },
    region: { type: String, required: true },
    tagline: { type: String, required: true },
    description: { type: String, required: true },
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
    imageKey: { type: String, required: true },
    climate: { type: String, required: true },
    terrains: [{ type: String }],
    paceSupport: [{ type: String }],
    costTier: { type: String, required: true },
    dailyBudgetPerPerson: { type: Number, required: true },
    flightEstimatePerPerson: { type: Number, required: true },
    bestMonths: { type: String, required: true },
    highlights: [{ type: String }],
    featureScores: { type: Schema.Types.Mixed, required: true },
    places: [{ type: Schema.Types.Mixed }],
    surpriseIdeas: [{ type: Schema.Types.Mixed }],
  },
  { timestamps: true }
);

const TravelPreferenceSchema = new Schema(
  {
    tripId: { type: String, required: true, index: true },
    userId: { type: String },
    role: { type: String, enum: ['A', 'B'], required: true },
    travellerName: { type: String, required: true },
    climate: { type: String, required: true },
    terrain: { type: String, required: true },
    adventureVsRelax: { type: Number, required: true },
    foodFocus: { type: Number, required: true },
    sightseeing: { type: Number, required: true },
    culturalDepth: { type: Number, required: true },
    travelPace: { type: String, required: true },
    budgetPerPerson: { type: Number, required: true },
    interests: [{ type: String }],
    dietaryNotes: { type: String, default: '' },
    travelDna: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

const TripSchema = new Schema(
  {
    title: { type: String, required: true },
    createdBy: { type: String, required: true, index: true },
    travellerAId: { type: String, required: true },
    travellerBId: { type: String },
    travellerAName: { type: String, required: true },
    travellerBName: { type: String, required: true },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    daysCount: { type: Number, required: true },
    selectedDestinationSlug: { type: String },
    status: { type: String, enum: ['draft', 'planning', 'finalized'], default: 'draft' },
    budgetOverrides: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

const ItinerarySchema = new Schema(
  {
    tripId: { type: String, required: true, unique: true },
    destinationSlug: { type: String, required: true },
    days: [{ type: Schema.Types.Mixed }],
  },
  { timestamps: true }
);

const InvitationSchema = new Schema(
  {
    tripId: { type: String, required: true, index: true },
    code: { type: String, required: true, unique: true },
    createdBy: { type: String, required: true },
    invitedEmail: { type: String },
    status: { type: String, enum: ['pending', 'accepted'], default: 'pending' },
    acceptedBy: { type: String },
    expiresAt: { type: String, required: true },
  },
  { timestamps: true }
);

export const UserModel = mongoose.models.User || mongoose.model('User', UserSchema);
export const DestinationModel = mongoose.models.Destination || mongoose.model('Destination', DestinationSchema);
export const TravelPreferenceModel =
  mongoose.models.TravelPreference || mongoose.model('TravelPreference', TravelPreferenceSchema);
export const TripModel = mongoose.models.Trip || mongoose.model('Trip', TripSchema);
export const ItineraryModel = mongoose.models.Itinerary || mongoose.model('Itinerary', ItinerarySchema);
export const InvitationModel = mongoose.models.Invitation || mongoose.model('Invitation', InvitationSchema);
