import { useState } from 'react';
import { Check, Filter } from 'lucide-react';
import { DestinationImage } from '../components/DestinationImage.tsx';
import { api } from '../lib/api.ts';
import type { TripBundle } from '../shared/types.ts';

interface DestinationsPageProps {
  bundle: TripBundle;
  onBundleUpdated: (bundle: TripBundle) => void;
  onDestinationSelected: () => void;
  onGoToQuiz: () => void;
}

export function DestinationsPage({
  bundle,
  onBundleUpdated,
  onDestinationSelected,
  onGoToQuiz,
}: DestinationsPageProps) {
  const [budgetFilter, setBudgetFilter] = useState<'all' | 'within'>('all');
  const [climateFilter, setClimateFilter] = useState<string>('all');
  const [selectingSlug, setSelectingSlug] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!bundle.preferenceA || !bundle.preferenceB) {
    return (
      <div className="p-8 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Smart Compromise Engine Ready
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Complete both travellers' Travel DNA quizzes to calculate transparent destination compatibility scores.
        </p>
        <button
          onClick={onGoToQuiz}
          className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-teal-600 text-white"
        >
          Go to Travel DNA Quiz
        </button>
      </div>
    );
  }

  const filteredMatches = bundle.matches.filter((m) => {
    if (budgetFilter === 'within' && !m.withinBothBudgets) return false;
    if (climateFilter !== 'all' && m.destination.climate !== climateFilter) return false;
    return true;
  });

  const handleSelect = async (slug: string) => {
    setError(null);
    setSelectingSlug(slug);
    try {
      const updated = await api.selectDestination(bundle.trip.id, slug);
      onBundleUpdated(updated);
      onDestinationSelected();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to select destination.');
    } finally {
      setSelectingSlug(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Smart Compromise Destination Matches
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Ranked by harmonic blend between {bundle.preferenceA.travellerName} and {bundle.preferenceB.travellerName} so neither traveller is left out.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800">
            <button
              onClick={() => setBudgetFilter('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                budgetFilter === 'all' ? 'bg-white dark:bg-[#0B1528] shadow-xs' : 'text-slate-500'
              }`}
            >
              All Budgets
            </button>
            <button
              onClick={() => setBudgetFilter('within')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                budgetFilter === 'within' ? 'bg-white dark:bg-[#0B1528] shadow-xs' : 'text-slate-500'
              }`}
            >
              Within Both Budgets
            </button>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-700 text-xs">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={climateFilter}
              onChange={(e) => setClimateFilter(e.target.value)}
              aria-label="Filter by climate"
              className="bg-transparent text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value="all">All Climates</option>
              <option value="temperate">Temperate</option>
              <option value="coastal">Coastal</option>
              <option value="alpine">Alpine</option>
              <option value="tropical">Tropical</option>
              <option value="arid">Arid</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {filteredMatches.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 text-center space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No destinations match the active filter combination.
          </p>
          <button
            onClick={() => {
              setBudgetFilter('all');
              setClimateFilter('all');
            }}
            className="px-4 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredMatches.map((match, idx) => {
            const isSelected = bundle.trip.selectedDestinationSlug === match.destination.slug;
            return (
              <article
                key={match.destination.slug}
                className={`rounded-2xl overflow-hidden bg-white dark:bg-[#0B1528] border transition-colors grid lg:grid-cols-12 ${
                  isSelected
                    ? 'border-teal-500 ring-1 ring-teal-500/30'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="lg:col-span-4 aspect-[4/3] lg:aspect-auto">
                  <DestinationImage
                    imageKey={match.destination.imageKey}
                    alt={`${match.destination.name}, ${match.destination.country}`}
                    className="w-full h-full"
                  />
                </div>

                <div className="lg:col-span-8 p-6 flex flex-col justify-between space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div>
                      <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                        Rank #{idx + 1} · {match.destination.region} · {match.destination.climate} · Est. ~$
                        {match.estimatedTotalPerPerson.toLocaleString()}/person
                      </div>
                      <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1">
                        {match.destination.name}, {match.destination.country}
                      </h2>
                      <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                        {match.destination.tagline}
                      </p>
                    </div>

                    <div className="text-left sm:text-right shrink-0">
                      <div className="text-xs text-slate-500 dark:text-slate-400">Compromise Match</div>
                      <div className="font-mono text-3xl font-bold text-teal-600 dark:text-teal-400 tabular-nums">
                        {match.compromiseScore}%
                      </div>
                      <div className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                        {bundle.preferenceA?.travellerName}: {match.scoreA}% · {bundle.preferenceB?.travellerName}:{' '}
                        {match.scoreB}%
                      </div>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs">
                    <div className="space-y-1.5">
                      <div className="font-semibold text-slate-900 dark:text-white">Why it matches both</div>
                      {match.whyItMatches.map((w) => (
                        <div key={w} className="text-slate-600 dark:text-slate-400 flex items-start gap-1.5">
                          <Check className="w-3.5 h-3.5 text-teal-500 shrink-0 mt-0.5" />
                          <span>{w}</span>
                        </div>
                      ))}
                    </div>
                    <div className="space-y-1.5">
                      <div className="font-semibold text-slate-900 dark:text-white">Compromise & Budget Note</div>
                      {match.compromiseTradeoffs.map((t) => (
                        <div key={t} className="text-slate-600 dark:text-slate-400">
                          • {t}
                        </div>
                      ))}
                      <div className="text-teal-700 dark:text-teal-300 pt-1">{match.alternativeNote}</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      Best season: {match.destination.bestMonths}
                    </span>
                    <button
                      onClick={() => handleSelect(match.destination.slug)}
                      disabled={selectingSlug === match.destination.slug}
                      className={`px-5 py-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                        isSelected
                          ? 'bg-slate-900 dark:bg-slate-800 text-white border border-teal-500'
                          : 'bg-teal-600 hover:bg-teal-500 text-white'
                      }`}
                    >
                      {selectingSlug === match.destination.slug
                        ? 'Building Itinerary...'
                        : isSelected
                        ? 'Selected — Open Itinerary'
                        : 'Select Destination & Generate Itinerary'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
