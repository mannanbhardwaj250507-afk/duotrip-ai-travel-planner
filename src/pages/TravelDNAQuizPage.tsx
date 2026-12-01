import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { api } from '../lib/api.ts';
import type {
  ClimatePreference,
  TerrainPreference,
  TravelPace,
  TripBundle,
} from '../shared/types.ts';

interface TravelDNAQuizPageProps {
  bundle: TripBundle;
  onBundleUpdated: (bundle: TripBundle) => void;
  onGoToResults: () => void;
}

const INTEREST_OPTIONS = [
  'Hiking',
  'Spa & Wellness',
  'Street Food',
  'Wine & Cafes',
  'Museums & Art',
  'History & Architecture',
  'Water Sports',
  'Wildlife & Parks',
  'Boutique Stays',
  'Cooking Class',
  'Local Markets',
  'Photography',
];

export function TravelDNAQuizPage({
  bundle,
  onBundleUpdated,
  onGoToResults,
}: TravelDNAQuizPageProps) {
  const [activeRole, setActiveRole] = useState<'A' | 'B'>(bundle.preferenceA && !bundle.preferenceB ? 'B' : 'A');

  const existing = activeRole === 'A' ? bundle.preferenceA : bundle.preferenceB;
  const defaultName =
    activeRole === 'A' ? bundle.trip.travellerAName : bundle.trip.travellerBName;

  const [travellerName, setTravellerName] = useState(existing?.travellerName || defaultName);
  const [climate, setClimate] = useState<ClimatePreference>(existing?.climate || 'temperate');
  const [terrain, setTerrain] = useState<TerrainPreference>(existing?.terrain || 'mixed');
  const [adventureVsRelax, setAdventureVsRelax] = useState(existing?.adventureVsRelax ?? 6);
  const [foodFocus, setFoodFocus] = useState(existing?.foodFocus ?? 7);
  const [sightseeing, setSightseeing] = useState(existing?.sightseeing ?? 6);
  const [culturalDepth, setCulturalDepth] = useState(existing?.culturalDepth ?? 6);
  const [travelPace, setTravelPace] = useState<TravelPace>(existing?.travelPace || 'balanced');
  const [budgetPerPerson, setBudgetPerPerson] = useState(existing?.budgetPerPerson ?? 1800);
  const [interests, setInterests] = useState<string[]>(existing?.interests || ['Hiking', 'Street Food']);
  const [dietaryNotes, setDietaryNotes] = useState(existing?.dietaryNotes || '');

  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const p = activeRole === 'A' ? bundle.preferenceA : bundle.preferenceB;
    const fallbackName = activeRole === 'A' ? bundle.trip.travellerAName : bundle.trip.travellerBName;
    setTravellerName(p?.travellerName || fallbackName);
    setClimate(p?.climate || (activeRole === 'A' ? 'alpine' : 'coastal'));
    setTerrain(p?.terrain || (activeRole === 'A' ? 'mountains' : 'beaches'));
    setAdventureVsRelax(p?.adventureVsRelax ?? (activeRole === 'A' ? 8 : 3));
    setFoodFocus(p?.foodFocus ?? 7);
    setSightseeing(p?.sightseeing ?? 6);
    setCulturalDepth(p?.culturalDepth ?? 6);
    setTravelPace(p?.travelPace || (activeRole === 'A' ? 'balanced' : 'slow'));
    setBudgetPerPerson(p?.budgetPerPerson ?? 1800);
    setInterests(
      p?.interests || (activeRole === 'A' ? ['Hiking', 'Wildlife & Parks'] : ['Spa & Wellness', 'Wine & Cafes'])
    );
    setDietaryNotes(p?.dietaryNotes || '');
    setSavedBanner(null);
    setError(null);
  }, [activeRole, bundle]);

  const toggleInterest = (tag: string) => {
    setInterests((prev) =>
      prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag].slice(0, 8)
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedBanner(null);

    if (travellerName.trim().length < 1) {
      setError('Please enter a name for this traveller.');
      return;
    }
    if (budgetPerPerson < 400) {
      setError('Minimum trip budget per person is $400.');
      return;
    }

    setSaving(true);
    try {
      const updated = await api.submitPreferences(bundle.trip.id, {
        role: activeRole,
        travellerName: travellerName.trim(),
        climate,
        terrain,
        adventureVsRelax,
        foodFocus,
        sightseeing,
        culturalDepth,
        travelPace,
        budgetPerPerson,
        interests,
        dietaryNotes: dietaryNotes.trim(),
      });
      onBundleUpdated(updated);
      if (activeRole === 'A' && !updated.preferenceB) {
        setSavedBanner(`Saved ${travellerName.trim()}'s Travel DNA. Switching to Traveller B next.`);
        setTimeout(() => setActiveRole('B'), 700);
      } else {
        setSavedBanner(`Saved ${travellerName.trim()}'s Travel DNA (${
          (activeRole === 'A' ? updated.preferenceA : updated.preferenceB)?.travelDna.archetype
        }).`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save preferences.');
    } finally {
      setSaving(false);
    }
  };

  const bothComplete = Boolean(bundle.preferenceA && bundle.preferenceB);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Travel DNA Questionnaire
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Capture preferences for both travellers to generate Travel DNA profiles and unlock destination matching.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/80 dark:bg-slate-800/80 shrink-0">
          <button
            type="button"
            onClick={() => setActiveRole('A')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              activeRole === 'A'
                ? 'bg-white dark:bg-[#0B1528] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Traveller A: {bundle.trip.travellerAName} {bundle.preferenceA ? '✓' : ''}
          </button>
          <button
            type="button"
            onClick={() => setActiveRole('B')}
            className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              activeRole === 'B'
                ? 'bg-white dark:bg-[#0B1528] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Traveller B: {bundle.trip.travellerBName} {bundle.preferenceB ? '✓' : ''}
          </button>
        </div>
      </div>

      {savedBanner && (
        <div className="p-4 rounded-xl bg-teal-50 dark:bg-teal-500/10 border border-teal-200 dark:border-teal-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm font-medium text-teal-800 dark:text-teal-200">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{savedBanner}</span>
          </div>
          {bothComplete && (
            <button
              onClick={onGoToResults}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-500 text-white whitespace-nowrap"
            >
              View Travel DNA Results →
            </button>
          )}
        </div>
      )}

      {error && (
        <div className="p-3 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-xs font-medium text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 space-y-8"
      >
        <div className="grid sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Traveller Name
            </label>
            <input
              type="text"
              required
              value={travellerName}
              onChange={(e) => setTravellerName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Target Total Budget Per Person (USD)
            </label>
            <input
              type="number"
              min={400}
              max={25000}
              step={50}
              required
              value={budgetPerPerson}
              onChange={(e) => setBudgetPerPerson(Number(e.target.value))}
              className="w-full px-4 py-2.5 rounded-lg text-sm font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
            />
          </div>
        </div>

        {/* Climate & Terrain */}
        <div className="grid sm:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              01. Preferred Climate
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['temperate', 'coastal', 'alpine', 'tropical', 'arid', 'any'] as ClimatePreference[]).map(
                (opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setClimate(opt)}
                    className={`py-2 px-2.5 rounded-lg text-xs font-medium capitalize border transition-colors ${
                      climate === opt
                        ? 'border-teal-500 bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {opt}
                  </button>
                )
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              02. Preferred Landscape
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(['mountains', 'beaches', 'forests', 'cities', 'mixed'] as TerrainPreference[]).map(
                (opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setTerrain(opt)}
                    className={`py-2 px-2.5 rounded-lg text-xs font-medium capitalize border transition-colors ${
                      terrain === opt
                        ? 'border-teal-500 bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {opt}
                  </button>
                )
              )}
            </div>
          </div>
        </div>

        {/* 4 Sliders */}
        <div className="grid sm:grid-cols-2 gap-6 pt-2">
          <div>
            <div className="flex justify-between text-xs font-medium mb-2">
              <span className="text-slate-700 dark:text-slate-300">03. Relaxation vs. Adventure</span>
              <span className="font-mono text-teal-600 dark:text-teal-400">{adventureVsRelax}/10</span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={adventureVsRelax}
              onChange={(e) => setAdventureVsRelax(Number(e.target.value))}
              className="w-full duotrip-range"
            />
            <div className="flex justify-between text-[11px] text-slate-400 mt-1">
              <span>1 · Pure Spa & Rest</span>
              <span>10 · High Adrenaline</span>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium mb-2">
              <span className="text-slate-700 dark:text-slate-300">04. Culinary & Food Focus</span>
              <span className="font-mono text-teal-600 dark:text-teal-400">{foodFocus}/10</span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={foodFocus}
              onChange={(e) => setFoodFocus(Number(e.target.value))}
              className="w-full duotrip-range"
            />
            <div className="flex justify-between text-[11px] text-slate-400 mt-1">
              <span>1 · Quick Fuel</span>
              <span>10 · Food-Led Journey</span>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium mb-2">
              <span className="text-slate-700 dark:text-slate-300">05. Sightseeing & Landmarks</span>
              <span className="font-mono text-teal-600 dark:text-teal-400">{sightseeing}/10</span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={sightseeing}
              onChange={(e) => setSightseeing(Number(e.target.value))}
              className="w-full duotrip-range"
            />
            <div className="flex justify-between text-[11px] text-slate-400 mt-1">
              <span>1 · Slow Wandering</span>
              <span>10 · Iconic Highlights</span>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-medium mb-2">
              <span className="text-slate-700 dark:text-slate-300">06. Cultural & Museum Depth</span>
              <span className="font-mono text-teal-600 dark:text-teal-400">{culturalDepth}/10</span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={culturalDepth}
              onChange={(e) => setCulturalDepth(Number(e.target.value))}
              className="w-full duotrip-range"
            />
            <div className="flex justify-between text-[11px] text-slate-400 mt-1">
              <span>1 · Scenic Only</span>
              <span>10 · Deep Heritage</span>
            </div>
          </div>
        </div>

        {/* Pace */}
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
            07. Preferred Daily Travel Pace
          </label>
          <div className="grid grid-cols-3 gap-3">
            {[
              { id: 'slow' as TravelPace, label: 'Slow & Unhurried', sub: '1–2 stops/day' },
              { id: 'balanced' as TravelPace, label: 'Balanced Rhythm', sub: '2–3 stops/day' },
              { id: 'fast' as TravelPace, label: 'Fast & Packed', sub: '3–4+ stops/day' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setTravelPace(p.id)}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  travelPace === p.id
                    ? 'border-teal-500 bg-teal-50 dark:bg-teal-500/15'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="text-xs font-semibold text-slate-900 dark:text-white">{p.label}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{p.sub}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Interests */}
        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
            08. Specific Interests (Select up to 8)
          </label>
          <div className="flex flex-wrap gap-2">
            {INTEREST_OPTIONS.map((tag) => {
              const selected = interests.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleInterest(tag)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    selected
                      ? 'border-teal-500 bg-teal-600 text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            Optional Dietary or Accessibility Notes
          </label>
          <input
            type="text"
            value={dietaryNotes}
            onChange={(e) => setDietaryNotes(e.target.value)}
            placeholder="e.g., Vegetarian-friendly dining, knee-friendly walks"
            className="w-full px-4 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-lg text-sm font-semibold bg-teal-600 hover:bg-teal-500 disabled:opacity-60 text-white transition-colors"
          >
            {saving ? 'Generating Travel DNA...' : `Save ${travellerName || 'Traveller'}'s Travel DNA`}
          </button>

          {bothComplete && (
            <button
              type="button"
              onClick={onGoToResults}
              className="text-sm font-semibold text-teal-600 dark:text-teal-400 hover:underline"
            >
              Skip to Travel DNA Results →
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
