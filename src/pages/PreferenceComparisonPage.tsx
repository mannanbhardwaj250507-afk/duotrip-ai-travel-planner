import { AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react';
import type { TripBundle } from '../shared/types.ts';

interface PreferenceComparisonPageProps {
  bundle: TripBundle;
  onGoToQuiz: () => void;
  onGoToDestinations: () => void;
}

export function PreferenceComparisonPage({
  bundle,
  onGoToQuiz,
  onGoToDestinations,
}: PreferenceComparisonPageProps) {
  const { comparison, preferenceA, preferenceB } = bundle;

  if (!comparison || !preferenceA || !preferenceB) {
    return (
      <div className="p-8 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Both Quizzes Needed for Comparison
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Submit preferences for both {bundle.trip.travellerAName} and {bundle.trip.travellerBName} first.
        </p>
        <button
          onClick={onGoToQuiz}
          className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-teal-600 text-white"
        >
          Complete Travel DNA Quizzes
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Preference Comparison
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Where {preferenceA.travellerName} and {preferenceB.travellerName} naturally align vs. where Smart Compromise bridges differences.
          </p>
        </div>

        <button
          onClick={onGoToDestinations}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-teal-600 hover:bg-teal-500 text-white whitespace-nowrap"
        >
          <span>See Destination Matches</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Alignment Summary Strip */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="p-6 rounded-xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Overall Preference Alignment</div>
          <div className="font-mono text-3xl font-bold text-teal-600 dark:text-teal-400 mt-1 tabular-nums">
            {comparison.overallAlignment}%
          </div>
        </div>
        <div className="p-6 rounded-xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Budget Spread</div>
          <div className="font-mono text-3xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            ${comparison.budgetGapUsd.toLocaleString()}
          </div>
        </div>
        <div className="p-6 rounded-xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Recommended Cadence</div>
          <div className="text-sm font-medium text-slate-800 dark:text-slate-200 mt-1.5 leading-snug">
            {comparison.recommendedDailyPace}
          </div>
        </div>
      </div>

      {/* Common Ground vs Conflicts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-teal-500" />
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Common Ground ({comparison.commonGround.length})
            </h2>
          </div>

          {comparison.commonGround.length === 0 ? (
            <p className="text-sm text-slate-500">
              Opposites attract! Your preferences diverge strongly—let our Compromise Engine bridge them.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {comparison.commonGround.map((item) => (
                <div key={item.dimension} className="py-3.5 space-y-1">
                  <div className="flex items-center justify-between text-sm font-semibold text-slate-900 dark:text-white">
                    <span>{item.dimension}</span>
                    <span className="text-xs font-mono text-teal-600 dark:text-teal-400">
                      {item.strength} match
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{item.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-6 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-500" />
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Conflicting Preferences ({comparison.conflicts.length})
            </h2>
          </div>

          {comparison.conflicts.length === 0 ? (
            <p className="text-sm text-slate-500">
              No major preference conflicts detected between your profiles.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {comparison.conflicts.map((c) => (
                <div key={c.dimension} className="py-3.5 space-y-1.5">
                  <div className="flex items-center justify-between text-sm font-semibold text-slate-900 dark:text-white">
                    <span>{c.dimension}</span>
                    <span className="text-xs font-mono text-amber-600 dark:text-amber-400">
                      {c.gapSeverity} gap
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {preferenceA.travellerName}: {c.travellerAValue} · {preferenceB.travellerName}: {c.travellerBValue}
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300">
                    <span className="font-semibold">Compromise Strategy: </span>
                    {c.strategy}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
