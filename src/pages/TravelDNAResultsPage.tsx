import { ArrowRight, Check } from 'lucide-react';
import { TravelDNARadarChart } from '../components/Charts.tsx';
import type { TravelPreference, TripBundle } from '../shared/types.ts';

interface TravelDNAResultsPageProps {
  bundle: TripBundle;
  isDark: boolean;
  onGoToQuiz: () => void;
  onGoToCompare: () => void;
}

function DNACard({ pref, accent }: { pref: TravelPreference; accent: 'teal' | 'sky' }) {
  const dna = pref.travelDna;
  const accentText = accent === 'teal' ? 'text-teal-600 dark:text-teal-400' : 'text-sky-600 dark:text-sky-400';

  return (
    <div className="p-6 sm:p-7 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 space-y-5">
      <div>
        <div className={`text-xs font-mono font-semibold ${accentText}`}>
          {pref.travellerName} · {pref.travelPace} pace · ${pref.budgetPerPerson.toLocaleString()} budget
        </div>
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white mt-1">
          {dna.archetype}
        </h2>
        <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Secondary trait: {dna.secondaryArchetype}
        </div>
      </div>

      <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{dna.tagline}</p>
      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{dna.summary}</p>

      <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
        {Object.entries(dna.scores).map(([k, v]) => (
          <div key={k} className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60">
            <div className="text-[11px] capitalize text-slate-500 dark:text-slate-400">{k}</div>
            <div className="font-mono text-base font-bold text-slate-900 dark:text-white tabular-nums">
              {v}
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-2 pt-2">
        <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">Travel Strengths</div>
        {dna.strengths.map((s) => (
          <div key={s} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-400">
            <Check className="w-3.5 h-3.5 text-teal-500 shrink-0 mt-0.5" />
            <span>{s}</span>
          </div>
        ))}
      </div>

      <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
        <span className="font-semibold text-slate-900 dark:text-white">Compromise Tip: </span>
        {dna.compromiseNote}
      </div>
    </div>
  );
}

export function TravelDNAResultsPage({
  bundle,
  isDark,
  onGoToQuiz,
  onGoToCompare,
}: TravelDNAResultsPageProps) {
  const { preferenceA, preferenceB } = bundle;

  if (!preferenceA && !preferenceB) {
    return (
      <div className="p-8 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Travel DNA Profiles Pending
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
          Complete the Travel DNA questionnaire for Traveller A and Traveller B to reveal your personality cards and radar comparison.
        </p>
        <button
          onClick={onGoToQuiz}
          className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-teal-600 hover:bg-teal-500 text-white"
        >
          Open Questionnaire
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Travel DNA Results
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Six-axis personality blueprint calculated directly from submitted quiz answers.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onGoToQuiz}
            className="px-4 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            Edit Responses
          </button>
          {preferenceA && preferenceB && (
            <button
              onClick={onGoToCompare}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-500 text-white"
            >
              <span>Compare Preferences</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {preferenceA && (
        <div className="p-6 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800">
          <div className="text-sm font-semibold text-slate-900 dark:text-white mb-2">
            Six-Axis Travel DNA Overlay
          </div>
          <TravelDNARadarChart
            nameA={preferenceA.travellerName}
            scoresA={preferenceA.travelDna.scores}
            nameB={preferenceB?.travellerName}
            scoresB={preferenceB?.travelDna.scores}
            isDark={isDark}
          />
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {preferenceA && <DNACard pref={preferenceA} accent="teal" />}
        {preferenceB ? (
          <DNACard pref={preferenceB} accent="sky" />
        ) : (
          <div className="p-8 rounded-2xl bg-white dark:bg-[#0B1528] border border-dashed border-slate-300 dark:border-slate-700 flex flex-col items-center justify-center text-center space-y-3">
            <div className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Waiting for {bundle.trip.travellerBName}'s Quiz
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs">
              Complete Traveller B's questionnaire to unlock side-by-side comparison and destination matching.
            </p>
            <button
              onClick={onGoToQuiz}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-teal-600 text-white"
            >
              Fill Traveller B Quiz
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
