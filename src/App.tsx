import { useCallback, useEffect, useState } from 'react';
import { WorkspaceLayout, type RouteId } from './components/WorkspaceLayout.tsx';
import { api, type TripListSummary } from './lib/api.ts';
import { AuthPage } from './pages/AuthPage.tsx';
import { BudgetEstimatorPage } from './pages/BudgetEstimatorPage.tsx';
import { CreateTripPage } from './pages/CreateTripPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { DestinationsPage } from './pages/DestinationsPage.tsx';
import { FairnessMeterPage } from './pages/FairnessMeterPage.tsx';
import { InteractiveMapPage } from './pages/InteractiveMapPage.tsx';
import { InvitePage, JoinInviteView } from './pages/InvitePage.tsx';
import { ItineraryPlannerPage } from './pages/ItineraryPlannerPage.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { PreferenceComparisonPage } from './pages/PreferenceComparisonPage.tsx';
import { ProfileSettingsPage } from './pages/ProfileSettingsPage.tsx';
import { SavedTripsPage } from './pages/SavedTripsPage.tsx';
import { TravelDNAQuizPage } from './pages/TravelDNAQuizPage.tsx';
import { TravelDNAResultsPage } from './pages/TravelDNAResultsPage.tsx';
import type { Destination, PublicUser, TripBundle } from './shared/types.ts';

function parseLocation(): { route: RouteId; inviteCode: string | null } {
  const path = window.location.pathname;
  if (path.startsWith('/invite/')) {
    const code = path.slice('/invite/'.length).trim();
    if (code) return { route: 'join-invite', inviteCode: code };
  }
  const map: Record<string, RouteId> = {
    '/': 'landing',
    '/auth': 'auth',
    '/dashboard': 'dashboard',
    '/trips/new': 'create-trip',
    '/invite': 'invite',
    '/quiz': 'quiz',
    '/dna': 'dna',
    '/compare': 'compare',
    '/destinations': 'destinations',
    '/fairness': 'fairness',
    '/itinerary': 'itinerary',
    '/map': 'map',
    '/budget': 'budget',
    '/saved': 'saved',
    '/profile': 'profile',
  };
  return { route: map[path] || 'landing', inviteCode: null };
}

function routeToPath(route: RouteId, inviteCode?: string | null): string {
  if (route === 'join-invite' && inviteCode) return `/invite/${inviteCode}`;
  const map: Record<RouteId, string> = {
    landing: '/',
    auth: '/auth',
    dashboard: '/dashboard',
    'create-trip': '/trips/new',
    invite: '/invite',
    'join-invite': '/invite',
    quiz: '/quiz',
    dna: '/dna',
    compare: '/compare',
    destinations: '/destinations',
    fairness: '/fairness',
    itinerary: '/itinerary',
    map: '/map',
    budget: '/budget',
    saved: '/saved',
    profile: '/profile',
  };
  return map[route] || '/';
}

export default function App() {
  const initial = parseLocation();
  const [route, setRoute] = useState<RouteId>(initial.route);
  const [inviteCode, setInviteCode] = useState<string | null>(initial.inviteCode);
  const [pendingInviteCode, setPendingInviteCode] = useState<string | null>(initial.inviteCode);

  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = typeof window !== 'undefined' ? window.localStorage.getItem('duotrip_theme') : null;
    return saved ? saved === 'dark' : true;
  });

  const [user, setUser] = useState<PublicUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [trips, setTrips] = useState<TripListSummary[]>([]);
  const [activeBundle, setActiveBundle] = useState<TripBundle | null>(null);

  // Sync HTML class for Tailwind dark mode
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      window.localStorage.setItem('duotrip_theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  const navigate = useCallback((nextRoute: RouteId, nextInviteCode?: string | null) => {
    const targetPath = routeToPath(nextRoute, nextInviteCode);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    setRoute(nextRoute);
    if (nextInviteCode !== undefined) setInviteCode(nextInviteCode);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPop = () => {
      const parsed = parseLocation();
      setRoute(parsed.route);
      setInviteCode(parsed.inviteCode);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const loadTripsAndSelect = useCallback(async (preferredTripId?: string) => {
    const listRes = await api.listTrips();
    setTrips(listRes.trips);
    const targetId = preferredTripId || listRes.trips[0]?.trip.id;
    if (targetId) {
      const bundle = await api.getTripBundle(targetId);
      setActiveBundle(bundle);
    } else {
      setActiveBundle(null);
    }
  }, []);

  // Bootstrap public destinations & check existing session
  useEffect(() => {
    api
      .listDestinations()
      .then((res) => setDestinations(res.destinations))
      .catch(() => {});

    api
      .me()
      .then(async (res) => {
        setUser(res.user);
        await loadTripsAndSelect();
      })
      .catch(() => {
        setUser(null);
      })
      .finally(() => setAuthChecked(true));
  }, [loadTripsAndSelect]);

  // Protect workspace routes when unauthenticated
  useEffect(() => {
    if (!authChecked) return;
    const publicRoutes: RouteId[] = ['landing', 'auth', 'join-invite'];
    if (!user && !publicRoutes.includes(route)) {
      navigate('auth');
    }
  }, [authChecked, user, route, navigate]);

  const handleAuthenticated = async (authedUser: PublicUser) => {
    setUser(authedUser);
    if (pendingInviteCode) {
      try {
        const joined = await api.acceptInvitation(pendingInviteCode);
        setPendingInviteCode(null);
        await loadTripsAndSelect(joined.trip.id);
        navigate('quiz');
        return;
      } catch {
        // Fallback to dashboard if invite expired
      }
    }
    await loadTripsAndSelect();
    navigate('dashboard');
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    setUser(null);
    setTrips([]);
    setActiveBundle(null);
    navigate('landing');
  };

  const handleSelectTrip = async (tripId: string) => {
    const bundle = await api.getTripBundle(tripId);
    setActiveBundle(bundle);
    // Refresh summaries silently
    api
      .listTrips()
      .then((r) => setTrips(r.trips))
      .catch(() => {});
  };

  const handleBundleUpdated = (bundle: TripBundle) => {
    setActiveBundle(bundle);
    api
      .listTrips()
      .then((r) => setTrips(r.trips))
      .catch(() => {});
  };

  const toggleTheme = () => setIsDark((d) => !d);

  if (route === 'landing') {
    return (
      <LandingPage
        user={user}
        destinations={destinations}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        onGetStarted={() => navigate('auth')}
        onGoToWorkspace={() => navigate('dashboard')}
      />
    );
  }

  if (route === 'join-invite' && inviteCode) {
    return (
      <JoinInviteView
        code={inviteCode}
        user={user}
        onRequireAuth={() => {
          setPendingInviteCode(inviteCode);
          navigate('auth');
        }}
        onJoined={async (tripId) => {
          setPendingInviteCode(null);
          await loadTripsAndSelect(tripId);
          navigate('quiz');
        }}
        onBackHome={() => navigate('landing')}
      />
    );
  }

  if (!authChecked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#060D1A] text-sm text-slate-500 dark:text-slate-400">
        Loading DuoTrip...
      </div>
    );
  }

  if (!user || route === 'auth') {
    return (
      <AuthPage
        pendingInviteCode={pendingInviteCode}
        onAuthenticated={handleAuthenticated}
        onBackHome={() => navigate('landing')}
      />
    );
  }

  const renderNoTripNotice = () => (
    <div className="p-8 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 text-center space-y-4">
      <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
        No Active Trip Selected
      </h1>
      <p className="text-sm text-slate-600 dark:text-slate-400">
        Create a new shared trip or open one from Saved Trips to use this tool.
      </p>
      <div className="flex justify-center gap-3">
        <button
          onClick={() => navigate('create-trip')}
          className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-teal-600 text-white"
        >
          Create New Trip
        </button>
        <button
          onClick={() => navigate('saved')}
          className="px-5 py-2.5 rounded-lg text-sm font-semibold border border-slate-200 dark:border-slate-700"
        >
          Saved Trips
        </button>
      </div>
    </div>
  );

  return (
    <WorkspaceLayout
      user={user}
      activeRoute={route}
      activeBundle={activeBundle}
      isDark={isDark}
      onToggleTheme={toggleTheme}
      onNavigate={(r) => navigate(r)}
      onLogout={handleLogout}
      onDownloadPdf={
        activeBundle
          ? () => api.downloadPdf(activeBundle.trip.id, activeBundle.trip.title)
          : undefined
      }
    >
      {route === 'dashboard' && (
        <DashboardPage
          user={user}
          trips={trips}
          activeBundle={activeBundle}
          onSelectTrip={handleSelectTrip}
          onNavigate={(r) => navigate(r)}
        />
      )}

      {route === 'create-trip' && (
        <CreateTripPage
          user={user}
          onTripCreated={async (bundle, nextStep) => {
            setActiveBundle(bundle);
            const listRes = await api.listTrips();
            setTrips(listRes.trips);
            navigate(nextStep);
          }}
        />
      )}

      {route === 'invite' &&
        (activeBundle ? (
          <InvitePage bundle={activeBundle} onBundleUpdated={handleBundleUpdated} />
        ) : (
          renderNoTripNotice()
        ))}

      {route === 'quiz' &&
        (activeBundle ? (
          <TravelDNAQuizPage
            bundle={activeBundle}
            onBundleUpdated={handleBundleUpdated}
            onGoToResults={() => navigate('dna')}
          />
        ) : (
          renderNoTripNotice()
        ))}

      {route === 'dna' &&
        (activeBundle ? (
          <TravelDNAResultsPage
            bundle={activeBundle}
            isDark={isDark}
            onGoToQuiz={() => navigate('quiz')}
            onGoToCompare={() => navigate('compare')}
          />
        ) : (
          renderNoTripNotice()
        ))}

      {route === 'compare' &&
        (activeBundle ? (
          <PreferenceComparisonPage
            bundle={activeBundle}
            onGoToQuiz={() => navigate('quiz')}
            onGoToDestinations={() => navigate('destinations')}
          />
        ) : (
          renderNoTripNotice()
        ))}

      {route === 'destinations' &&
        (activeBundle ? (
          <DestinationsPage
            bundle={activeBundle}
            onBundleUpdated={handleBundleUpdated}
            onDestinationSelected={() => navigate('itinerary')}
            onGoToQuiz={() => navigate('quiz')}
          />
        ) : (
          renderNoTripNotice()
        ))}

      {route === 'fairness' &&
        (activeBundle ? (
          <FairnessMeterPage
            bundle={activeBundle}
            isDark={isDark}
            onBundleUpdated={handleBundleUpdated}
            onGoToDestinations={() => navigate('destinations')}
          />
        ) : (
          renderNoTripNotice()
        ))}

      {route === 'itinerary' &&
        (activeBundle ? (
          <ItineraryPlannerPage
            bundle={activeBundle}
            onBundleUpdated={handleBundleUpdated}
            onGoToDestinations={() => navigate('destinations')}
          />
        ) : (
          renderNoTripNotice()
        ))}

      {route === 'map' &&
        (activeBundle ? (
          <InteractiveMapPage
            bundle={activeBundle}
            destinations={destinations}
            onGoToDestinations={() => navigate('destinations')}
          />
        ) : (
          renderNoTripNotice()
        ))}

      {route === 'budget' &&
        (activeBundle ? (
          <BudgetEstimatorPage
            bundle={activeBundle}
            isDark={isDark}
            onBundleUpdated={handleBundleUpdated}
            onGoToDestinations={() => navigate('destinations')}
          />
        ) : (
          renderNoTripNotice()
        ))}

      {route === 'saved' && (
        <SavedTripsPage
          trips={trips}
          activeTripId={activeBundle?.trip.id}
          onOpenTrip={async (tripId) => {
            await handleSelectTrip(tripId);
            navigate('dashboard');
          }}
          onTripDeleted={async (deletedId) => {
            const nextTrips = trips.filter((t) => t.trip.id !== deletedId);
            setTrips(nextTrips);
            if (activeBundle?.trip.id === deletedId) {
              if (nextTrips[0]) {
                const b = await api.getTripBundle(nextTrips[0].trip.id);
                setActiveBundle(b);
              } else {
                setActiveBundle(null);
              }
            }
          }}
          onCreateNew={() => navigate('create-trip')}
        />
      )}

      {route === 'profile' && (
        <ProfileSettingsPage
          user={user}
          isDark={isDark}
          onToggleTheme={toggleTheme}
          onUserUpdated={setUser}
        />
      )}
    </WorkspaceLayout>
  );
}
