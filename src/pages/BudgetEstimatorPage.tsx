import { useState } from 'react';
import { Check, Info, RotateCcw } from 'lucide-react';
import { BudgetDoughnutChart } from '../components/Charts.tsx';
import { api } from '../lib/api.ts';
import type { BudgetCategoryBreakdown, BudgetOverrides, TripBundle } from '../shared/types.ts';

interface BudgetEstimatorPageProps {
  bundle: TripBundle;
  isDark: boolean;
  onBundleUpdated: (bundle: TripBundle) => void;
  onGoToDestinations: () => void;
}

export function BudgetEstimatorPage({
  bundle,
  isDark,
  onBundleUpdated,
  onGoToDestinations,
}: BudgetEstimatorPageProps) {
  const { budget, trip, preferenceA, preferenceB } = bundle;
  const [saving, setSaving] = useState(false);

  if (!budget || !preferenceA || !preferenceB) {
    return (
      <div className="p-8 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Budget Reality Check
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Complete both quizzes and pick a destination to generate a 6-category cost estimate.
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

  const updateOverride = async (nextOverrides: BudgetOverrides) => {
    setSaving(true);
    try {
      const updated = await api.updateTrip(trip.id, { budgetOverrides: nextOverrides });
      onBundleUpdated(updated);
    } finally {
      setSaving(false);
    }
  };

  const handleCategoryChange = (key: BudgetCategoryBreakdown['key'], perPersonVal: number) => {
    const current = trip.budgetOverrides || {};
    updateOverride({
      ...current,
      [key]: Math.max(0, perPersonVal),
    });
  };

  const toggleAlternative = (altId: string) => {
    const current = trip.budgetOverrides || {};
    const list = new Set(current.appliedSavingsIds || []);
    if (list.has(altId)) list.delete(altId);
    else list.add(altId);
    updateOverride({
      ...current,
      appliedSavingsIds: Array.from(list),
    });
  };

  const resetOverrides = () => {
    updateOverride({});
  };

  const statusTone = (status: string) =>
    status === 'Within Budget'
      ? 'text-emerald-600 dark:text-emerald-400'
      : status === 'Near Limit'
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-red-600 dark:text-red-400';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Budget Reality Check
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Compare estimated {budget.daysCount}-day expenses against both travellers' budget ceilings.
          </p>
        </div>

        <button
          onClick={resetOverrides}
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset to Baseline Estimates</span>
        </button>
      </div>

      {/* Planning Estimate Disclaimer */}
      <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300">
        <Info className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
        <span>{budget.disclaimer}</span>
      </div>

      {/* Top KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Total Estimated Trip</div>
          <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
            ${budget.totalTripEstimateUsd.toLocaleString()}
          </div>
          <div className="text-xs text-slate-500 mt-1">For 2 travellers · {budget.daysCount} days</div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">Estimated Per Person</div>
          <div className="font-mono text-2xl font-bold text-teal-600 dark:text-teal-400 mt-1 tabular-nums">
            ${budget.perPersonEstimateUsd.toLocaleString()}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Combined ceiling: ${budget.combinedBudgetUsd.toLocaleString()}
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {preferenceA.travellerName} (${budget.travellerABudgetUsd.toLocaleString()})
          </div>
          <div className={`text-lg font-bold mt-1 ${statusTone(budget.statusA)}`}>{budget.statusA}</div>
          <div className="text-xs font-mono text-slate-500 mt-1 tabular-nums">
            Delta: ${Math.abs(budget.travellerABudgetUsd - budget.perPersonEstimateUsd).toLocaleString()}
          </div>
        </div>

        <div className="p-5 rounded-xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {preferenceB.travellerName} (${budget.travellerBBudgetUsd.toLocaleString()})
          </div>
          <div className={`text-lg font-bold mt-1 ${statusTone(budget.statusB)}`}>{budget.statusB}</div>
          <div className="text-xs font-mono text-slate-500 mt-1 tabular-nums">
            Delta: ${Math.abs(budget.travellerBBudgetUsd - budget.perPersonEstimateUsd).toLocaleString()}
          </div>
        </div>
      </div>

      {/* Chart + Category Adjustments */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 p-6 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Per-Person Expense Distribution
          </h2>
          <BudgetDoughnutChart categories={budget.categories} isDark={isDark} />
        </div>

        <div className="lg:col-span-7 p-6 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Adjust Estimated Costs (Per Person USD)
          </h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {budget.categories.map((cat) => (
              <div key={cat.key} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">{cat.label}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{cat.notes}</div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-slate-400">$</span>
                    <input
                      type="number"
                      min={0}
                      step={10}
                      defaultValue={cat.perPersonUsd}
                      key={`${cat.key}-${cat.perPersonUsd}`}
                      onBlur={(e) => handleCategoryChange(cat.key, Number(e.target.value))}
                      className="w-24 px-2.5 py-1.5 rounded-lg text-sm font-mono tabular-nums bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-right"
                    />
                  </div>
                  <span className="text-xs font-mono text-slate-500 w-24 text-right tabular-nums">
                    ${cat.estimatedTotalUsd.toLocaleString()} total
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Cheaper Alternatives */}
      <div className="p-6 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 space-y-4">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
          Cheaper Alternative Suggestions
        </h2>
        <div className="grid md:grid-cols-3 gap-4">
          {budget.cheaperAlternatives.map((alt) => (
            <button
              key={alt.id}
              onClick={() => toggleAlternative(alt.id)}
              className={`p-4 rounded-xl border text-left transition-colors flex flex-col justify-between space-y-3 ${
                alt.applied
                  ? 'border-teal-500 bg-teal-50/50 dark:bg-teal-500/10'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-teal-600 dark:text-teal-400">
                    Save ~${alt.estimatedSavingsPerPersonUsd}/person
                  </span>
                  {alt.applied && <Check className="w-4 h-4 text-teal-500" />}
                </div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">{alt.title}</div>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {alt.description}
                </p>
              </div>
              <div className="text-xs font-semibold text-teal-600 dark:text-teal-400">
                {alt.applied ? 'Applied to Estimate (Click to Undo)' : 'Apply Savings'}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
