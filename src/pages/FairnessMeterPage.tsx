import { useState } from 'react';
import { Scale, Sparkles } from 'lucide-react';
import { FairnessComparisonChart } from '../components/Charts.tsx';
import { api } from '../lib/api.ts';
import type { TripBundle } from '../shared/types.ts';

interface FairnessMeterPageProps {
  bundle: TripBundle;
  isDark: boolean;
  onBundleUpdated: (bundle: TripBundle) => void;
  onGoToDestinations: () => void;
}

export function FairnessMeterPage({
  bundle,
  isDark,
  onBundleUpdated,
  onGoToDestinations,
}: FairnessMeterPageProps) {
  const [balancing, setBalancing] = useState(false);

  const { fairness, preferenceA, preferenceB } = bundle;
  if (!fairness || !preferenceA || !preferenceB) {
    return (
      <div className="p-8 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Fairness Meter Awaits Your Itinerary
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Select a destination to generate your itinerary, then track preference balance here.
        </p>
        <button
          onClick={onGoToDestinations}
          className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-teal-600 text-white"
        >
          Choose Destination
        </button>
      </div>
    );
  }

  const handleAutoBalance = async () => {
    setBalancing(true);
    try {
      const updated = await api.autoBalance(bundle.trip.id);
      onBundleUpdated(updated);
    } finally {
      setBalancing(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Fairness Meter Dashboard
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Ensures neither {preferenceA.travellerName} nor {preferenceB.travellerName} dominates the trip schedule.
          </p>
        </div>

        <button
          onClick={handleAutoBalance}
          disabled={balancing || fairness.fairnessIndex >= 95}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white transition-colors whitespace-nowrap"
        >
          <Sparkles className="w-4 h-4" />
          <span>
            {balancing
              ? 'Rebalancing...'
              : fairness.fairnessIndex >= 95
              ? 'Itinerary Already Balanced'
              : 'Auto-Balance Itinerary'}
          </span>
        </button>
      </div>

      {/* Top KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Overall Fairness Index</div>
          <div className="font-mono text-3xl font-bold text-teal-600 dark:text-teal-400 mt-1 tabular-nums">
            {fairness.fairnessIndex}%
          </div>
          <div className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-1">
            Status: {fairness.status}
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {preferenceA.travellerName}'s Satisfaction
          </div>
          <div className="font-mono text-3xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            {fairness.satisfactionA}%
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {fairness.countA} solo picks ({fairness.shareA}%)
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {preferenceB.travellerName}'s Satisfaction
          </div>
          <div className="font-mono text-3xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            {fairness.satisfactionB}%
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {fairness.countB} solo picks ({fairness.shareB}%)
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Mutual Shared Picks</div>
          <div className="font-mono text-3xl font-bold text-indigo-500 dark:text-indigo-400 mt-1 tabular-nums">
            {fairness.countBoth}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {fairness.shareBoth}% of {fairness.totalActivities} total stops
          </div>
        </div>
      </div>

      {/* Comparison Chart + Suggestions */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-6 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Activity Attribution Distribution
          </h2>
          <FairnessComparisonChart
            fairness={fairness}
            nameA={preferenceA.travellerName}
            nameB={preferenceB.travellerName}
            isDark={isDark}
          />
        </div>

        <div className="lg:col-span-5 p-6 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-teal-500" />
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Balance Insights & Suggestions
            </h2>
          </div>
          <div className="space-y-3">
            {fairness.suggestions.map((sug) => (
              <div
                key={sug}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 leading-relaxed"
              >
                {sug}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Category Table */}
      <div className="p-6 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 overflow-x-auto">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white mb-4">
          Balance by Activity Category
        </h2>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-left text-xs text-slate-500">
              <th className="py-2.5 pr-4 font-medium">Mood / Category</th>
              <th className="py-2.5 px-4 font-medium text-right">{preferenceA.travellerName}</th>
              <th className="py-2.5 px-4 font-medium text-right">{preferenceB.travellerName}</th>
              <th className="py-2.5 pl-4 font-medium text-right">Shared</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {fairness.categoryBalance.map((row) => (
              <tr key={row.category}>
                <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white">{row.category}</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-teal-600 dark:text-teal-400">
                  {row.travellerA}
                </td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-sky-600 dark:text-sky-400">
                  {row.travellerB}
                </td>
                <td className="py-3 pl-4 text-right font-mono tabular-nums text-indigo-500">
                  {row.shared}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
