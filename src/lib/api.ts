import type {
  BudgetOverrides,
  ClimatePreference,
  DayMood,
  Destination,
  Invitation,
  ItineraryDay,
  PublicUser,
  TerrainPreference,
  TravelPace,
  Trip,
  TripBundle,
} from '../shared/types.ts';

let memoryBearerToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryBearerToken = token;
}

export function getAuthToken(): string | null {
  return memoryBearerToken;
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('X-Requested-With', 'DuoTrip');
  if (memoryBearerToken) {
    headers.set('Authorization', `Bearer ${memoryBearerToken}`);
  }

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) message = data.error;
    } catch {
      // ignore
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}

export interface TripListSummary {
  trip: Trip;
  hasPrefA: boolean;
  hasPrefB: boolean;
  fairnessIndex?: number;
  destinationName?: string;
}

export const api = {
  health: () => apiFetch<{ ok: boolean; dbMode: 'mongodb' | 'local-file'; weatherMode: 'live' | 'demo' }>('/api/health'),

  // Auth
  register: async (payload: { name: string; email: string; password: string; homeCity?: string }) => {
    const res = await apiFetch<{ user: PublicUser; token: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(res.token);
    return res;
  },

  login: async (payload: { email: string; password: string }) => {
    const res = await apiFetch<{ user: PublicUser; token: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(res.token);
    return res;
  },

  logout: async () => {
    await apiFetch<{ ok: boolean }>('/api/auth/logout', { method: 'POST' });
    setAuthToken(null);
  },

  me: () => apiFetch<{ user: PublicUser }>('/api/auth/me'),

  updateProfile: (payload: { name?: string; homeCity?: string; preferredCurrency?: string }) =>
    apiFetch<{ user: PublicUser }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Destinations
  listDestinations: () => apiFetch<{ destinations: Destination[] }>('/api/destinations'),

  // Trips
  listTrips: () => apiFetch<{ trips: TripListSummary[] }>('/api/trips'),

  createTrip: (payload: {
    title: string;
    travellerAName: string;
    travellerBName: string;
    startDate: string;
    endDate: string;
  }) =>
    apiFetch<TripBundle>('/api/trips', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getTripBundle: (tripId: string) => apiFetch<TripBundle>(`/api/trips/${tripId}`),

  updateTrip: (
    tripId: string,
    payload: {
      title?: string;
      travellerAName?: string;
      travellerBName?: string;
      status?: Trip['status'];
      budgetOverrides?: BudgetOverrides;
    }
  ) =>
    apiFetch<TripBundle>(`/api/trips/${tripId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteTrip: (tripId: string) =>
    apiFetch<{ ok: boolean }>(`/api/trips/${tripId}`, { method: 'DELETE' }),

  // Quiz & Preferences
  submitPreferences: (
    tripId: string,
    payload: {
      role: 'A' | 'B';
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
  ) =>
    apiFetch<TripBundle>(`/api/trips/${tripId}/preferences`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Invitations
  createInvitation: (tripId: string, email?: string) =>
    apiFetch<{ invitation: Invitation }>(`/api/trips/${tripId}/invitations`, {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),

  getInvitation: (code: string) =>
    apiFetch<{
      invitation: Invitation;
      tripSummary: {
        id: string;
        title: string;
        travellerAName: string;
        travellerBName: string;
        startDate: string;
        endDate: string;
        daysCount: number;
      };
    }>(`/api/invitations/${code}`),

  acceptInvitation: (code: string) =>
    apiFetch<{ trip: Trip; message?: string }>(`/api/invitations/${code}/accept`, {
      method: 'POST',
    }),

  // Destination Selection & Itinerary
  selectDestination: (tripId: string, destinationSlug: string, regenerate = false) =>
    apiFetch<TripBundle>(`/api/trips/${tripId}/select-destination`, {
      method: 'POST',
      body: JSON.stringify({ destinationSlug, regenerate }),
    }),

  generateItinerary: (tripId: string, moods?: DayMood[]) =>
    apiFetch<TripBundle>(`/api/trips/${tripId}/itinerary/generate`, {
      method: 'POST',
      body: JSON.stringify({ moods }),
    }),

  saveItinerary: (tripId: string, days: ItineraryDay[]) =>
    apiFetch<TripBundle>(`/api/trips/${tripId}/itinerary`, {
      method: 'PUT',
      body: JSON.stringify({ days }),
    }),

  regenerateDay: (tripId: string, dayNumber: number, mood: DayMood) =>
    apiFetch<TripBundle>(`/api/trips/${tripId}/itinerary/regenerate-day`, {
      method: 'POST',
      body: JSON.stringify({ dayNumber, mood }),
    }),

  surpriseActivity: (tripId: string, dayNumber: number) =>
    apiFetch<TripBundle>(`/api/trips/${tripId}/itinerary/surprise`, {
      method: 'POST',
      body: JSON.stringify({ dayNumber }),
    }),

  autoBalance: (tripId: string) =>
    apiFetch<TripBundle>(`/api/trips/${tripId}/itinerary/auto-balance`, {
      method: 'POST',
    }),

  simulateWeather: (tripId: string, dayNumber: number, condition: ItineraryDay['weatherCondition']) =>
    apiFetch<TripBundle>(`/api/trips/${tripId}/itinerary/simulate-weather`, {
      method: 'POST',
      body: JSON.stringify({ dayNumber, condition }),
    }),

  downloadPdf: async (tripId: string, filenameBase: string) => {
    const headers = new Headers();
    headers.set('X-Requested-With', 'DuoTrip');
    if (memoryBearerToken) {
      headers.set('Authorization', `Bearer ${memoryBearerToken}`);
    }
    const res = await fetch(`/api/trips/${tripId}/pdf`, { headers, credentials: 'include' });
    if (!res.ok) {
      throw new Error('Could not export PDF itinerary.');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filenameBase.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'duotrip'}-itinerary.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};
