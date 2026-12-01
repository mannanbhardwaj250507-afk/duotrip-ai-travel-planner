import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Circle,
  Compass,
  Dna,
  GitCompareArrows,
  MapPin,
  PlusCircle,
  Scale,
  UserPlus,
  Wallet,
} from 'lucide-react';
import type { PublicUser, TripBundle } from '../shared/types.ts';
import type { TripListSummary } from '../lib/api.ts';
import type { RouteId } from '../components/WorkspaceLayout.tsx';

interface DashboardPageProps {
  user: PublicUser;
  trips: TripListSummary[];
  activeBundle: TripBundle | null;
  onSelectTrip: (tripId: string) => void;
  onNavigate: (route: RouteId) => void;
}

export function DashboardPage({
  user,
  trips,
  activeBundle,
  onSelectTrip,
  onNavigate,
}: DashboardPageProps) {
  if (!activeBundle) {
    return (
      <div className="space-y-8">
        <div className="p-8 sm:p-10 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-medium text-teal-600 dark:text-teal-400">
              Welcome, {user.name}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Start your first collaborative DuoTrip
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Create a shared trip, complete both Travel DNA quizzes (via invite link or together on one
              device), and let the Smart Compromise Engine find destinations built for both of you.
            </p>
          </div>
          <button
            onClick={() => onNavigate('create-trip')}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold bg-teal-600 hover:bg-teal-500 text-white transition-colors whitespace-nowrap shrink-0"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create New Trip</span>
          </button>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              title: '01. Travel DNA Profiling',
              desc: 'Discover whether each traveller is an Explorer, Relaxer, Foodie, Culture Seeker, Adventurer, or Luxury Traveller.',
            },
            {
              title: '02. Smart Compromise Engine',
              desc: 'Transparent compatibility percentages highlight shared ground and balance opposing preferences.',
            },
            {
              title: '03. Fairness Meter & Plan B',
              desc: 'Track activity ownership per traveller and automatically suggest indoor swaps if rain arrives.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="p-6 rounded-xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 space-y-2"
            >
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {item.title}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const { trip, preferenceA, preferenceB, selectedDestination, itinerary, fairness, budget, matches } =
    activeBundle;

  const topMatch = matches[0];

  const steps: Array<{ label: string; done: boolean; route: RouteId; cta: string }> = [
    {
      label: `${trip.travellerAName}'s Travel DNA Quiz`,
      done: Boolean(preferenceA),
      route: 'quiz',
      cta: preferenceA ? 'Edit Quiz' : 'Complete Quiz A',
    },
    {
      label: `${trip.travellerBName}'s Travel DNA Quiz`,
      done: Boolean(preferenceB),
      route: 'quiz',
      cta: preferenceB ? 'Edit Quiz' : 'Complete Quiz B',
    },
    {
      label: 'Compare Preferences & Pick Destination',
      done: Boolean(selectedDestination),
      route: 'destinations',
      cta: selectedDestination ? 'Change Destination' : 'View Matches',
    },
    {
      label: 'Build & Balance Mood Itinerary',
      done: Boolean(itinerary && itinerary.days.length > 0),
      route: 'itinerary',
      cta: itinerary ? 'Open Planner' : 'Generate Plan',
    },
  ];

  const nextPending = steps.find((s) => !s.done);

  return (
    <div className="space-y-8">
      {/* Header + Trip Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {trip.startDate} to {trip.endDate} · {trip.daysCount} days · Status: {trip.status}
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
            {trip.title}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          {trips.length > 1 && (
            <select
              value={trip.id}
              onChange={(e) => onSelectTrip(e.target.value)}
              aria-label="Switch active trip"
              className="px-3 py-2 rounded-lg text-sm bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
            >
              {trips.map((t) => (
                <option key={t.trip.id} value={t.trip.id}>
                  {t.trip.title}
                </option>
              ))}
            </select>
          )}
          <button
            onClick={() => onNavigate('create-trip')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-500 text-white transition-colors whitespace-nowrap"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>New Trip</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Destination Selected</div>
          <div className="font-display text-lg font-bold text-slate-900 dark:text-white mt-1 truncate">
            {selectedDestination ? `${selectedDestination.name}, ${selectedDestination.country}` : 'Not selected'}
          </div>
          <div className="text-xs text-teal-600 dark:text-teal-400 mt-1">
            {topMatch ? `Top Match: ${topMatch.destination.name} (${topMatch.compromiseScore}%)` : 'Finish quizzes'}
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Fairness Index</div>
          <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            {fairness ? `${fairness.fairnessIndex}%` : '—'}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {fairness ? `${fairness.status} (${fairness.countA}/${fairness.countB}/${fairness.countBoth})` : 'Pending itinerary'}
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Est. Cost / Person</div>
          <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            {budget ? `$${budget.perPersonEstimateUsd.toLocaleString()}` : '—'}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {budget ? `${budget.statusA} / ${budget.statusB}` : 'Select destination'}
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Travel DNA Pair</div>
          <div className="text-sm font-semibold text-slate-900 dark:text-white mt-1 truncate">
            {preferenceA ? preferenceA.travelDna.archetype : 'A: Pending'}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
            {preferenceB ? preferenceB.travelDna.archetype : 'B: Pending'}
          </div>
        </div>
      </div>

      {/* Checklist + Quick Jump */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-6 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Collaborative Planning Progress
            </h2>
            {nextPending && (
              <button
                onClick={() => onNavigate(nextPending.route)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-600 dark:text-teal-400 hover:underline"
              >
                <span>Next: {nextPending.cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {steps.map((step) => (
              <div key={step.label} className="py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  {step.done ? (
                    <CheckCircle2 className="w-5 h-5 text-teal-500 shrink-0" />
                  ) : (
                    <Circle className="w-5 h-5 text-slate-300 dark:text-slate-600 shrink-0" />
                  )}
                  <span
                    className={`text-sm font-medium ${
                      step.done ? 'text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
                <button
                  onClick={() => onNavigate(step.route)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  {step.cta}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 p-6 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Trip Workspace Shortcuts
          </h2>
          <div className="grid grid-cols-2 gap-3">
            {[
              { id: 'invite' as RouteId, label: 'Invite Partner', icon: UserPlus },
              { id: 'quiz' as RouteId, label: 'Travel DNA Quiz', icon: Compass },
              { id: 'dna' as RouteId, label: 'DNA Profiles', icon: Dna },
              { id: 'compare' as RouteId, label: 'Compare Tastes', icon: GitCompareArrows },
              { id: 'destinations' as RouteId, label: 'Destinations', icon: MapPin },
              { id: 'fairness' as RouteId, label: 'Fairness Meter', icon: Scale },
              { id: 'itinerary' as RouteId, label: 'Itinerary', icon: CalendarDays },
              { id: 'budget' as RouteId, label: 'Budget Check', icon: Wallet },
            ].map((btn) => {
              const Icon = btn.icon;
              return (
                <button
                  key={btn.id}
                  onClick={() => onNavigate(btn.id)}
                  className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-teal-500/50 hover:bg-teal-50/40 dark:hover:bg-teal-500/10 text-left text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <Icon className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                  <span className="truncate">{btn.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
