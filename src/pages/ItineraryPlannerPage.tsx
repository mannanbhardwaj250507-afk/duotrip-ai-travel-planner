import { useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CloudRain,
  Edit3,
  Plus,
  RefreshCw,
  Sparkles,
  Sun,
  Trash2,
  Umbrella,
} from 'lucide-react';
import { api } from '../lib/api.ts';
import type { DayMood, ItineraryActivity, ItineraryDay, TripBundle } from '../shared/types.ts';

interface ItineraryPlannerPageProps {
  bundle: TripBundle;
  onBundleUpdated: (bundle: TripBundle) => void;
  onGoToDestinations: () => void;
}

const MOOD_OPTIONS: DayMood[] = [
  'Adventure',
  'Relaxation',
  'Exploration',
  'Food and culture',
  'Nature',
  'Shopping',
];

export function ItineraryPlannerPage({
  bundle,
  onBundleUpdated,
  onGoToDestinations,
}: ItineraryPlannerPageProps) {
  const { itinerary, selectedDestination, trip, fairness } = bundle;
  const [busyDay, setBusyDay] = useState<number | null>(null);
  const [editing, setEditing] = useState<{ dayNumber: number; activity: ItineraryActivity } | null>(null);
  const [addingDay, setAddingDay] = useState<number | null>(null);
  const [customTitle, setCustomTitle] = useState('');
  const [customSlot, setCustomSlot] = useState<ItineraryActivity['timeSlot']>('Afternoon');
  const [customOwner, setCustomOwner] = useState<'A' | 'B' | 'Both'>('Both');
  const [customCost, setCustomCost] = useState(25);
  const [customLoc, setCustomLoc] = useState('');
  const [customDesc, setCustomDesc] = useState('');
  const [customOutdoor, setCustomOutdoor] = useState(false);

  if (!itinerary || !selectedDestination) {
    return (
      <div className="p-8 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Select a Destination First
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Pick one of your Smart Compromise Engine recommendations to generate a mood-based day-by-day schedule.
        </p>
        <button
          onClick={onGoToDestinations}
          className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-teal-600 text-white"
        >
          Browse Matched Destinations
        </button>
      </div>
    );
  }

  const persistDays = async (days: ItineraryDay[]) => {
    const updated = await api.saveItinerary(trip.id, days);
    onBundleUpdated(updated);
  };

  const handleRegenerateDay = async (dayNumber: number, mood: DayMood) => {
    setBusyDay(dayNumber);
    try {
      const updated = await api.regenerateDay(trip.id, dayNumber, mood);
      onBundleUpdated(updated);
    } finally {
      setBusyDay(null);
    }
  };

  const handleSurpriseMe = async (dayNumber: number) => {
    setBusyDay(dayNumber);
    try {
      const updated = await api.surpriseActivity(trip.id, dayNumber);
      onBundleUpdated(updated);
    } finally {
      setBusyDay(null);
    }
  };

  const handleSimulateWeather = async (day: ItineraryDay) => {
    setBusyDay(day.dayNumber);
    try {
      const nextCondition = day.isOutdoorRisk ? 'Sunny' : 'Rain';
      const updated = await api.simulateWeather(trip.id, day.dayNumber, nextCondition);
      onBundleUpdated(updated);
    } finally {
      setBusyDay(null);
    }
  };

  const togglePlanB = async (dayNumber: number, activityId: string) => {
    const newDays = itinerary.days.map((d) =>
      d.dayNumber === dayNumber
        ? {
            ...d,
            activities: d.activities.map((a) =>
              a.id === activityId ? { ...a, usingAlternative: !a.usingAlternative } : a
            ),
          }
        : d
    );
    await persistDays(newDays);
  };

  const moveActivity = async (dayNumber: number, index: number, dir: -1 | 1) => {
    const newDays = itinerary.days.map((d) => {
      if (d.dayNumber !== dayNumber) return d;
      const target = index + dir;
      if (target < 0 || target >= d.activities.length) return d;
      const copy = [...d.activities];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return { ...d, activities: copy };
    });
    await persistDays(newDays);
  };

  const deleteActivity = async (dayNumber: number, activityId: string) => {
    const newDays = itinerary.days.map((d) =>
      d.dayNumber === dayNumber
        ? { ...d, activities: d.activities.filter((a) => a.id !== activityId) }
        : d
    );
    await persistDays(newDays);
  };

  const saveEditedActivity = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const newDays = itinerary.days.map((d) =>
      d.dayNumber === editing.dayNumber
        ? {
            ...d,
            activities: d.activities.map((a) =>
              a.id === editing.activity.id ? editing.activity : a
            ),
          }
        : d
    );
    await persistDays(newDays);
    setEditing(null);
  };

  const submitCustomActivity = async (e: FormEvent) => {
    e.preventDefault();
    if (addingDay === null || customTitle.trim().length < 2) return;
    const newAct: ItineraryActivity = {
      id: crypto.randomUUID(),
      timeSlot: customSlot,
      title: customTitle.trim(),
      description: customDesc.trim() || `Custom activity in ${selectedDestination.name}`,
      category: itinerary.days.find((d) => d.dayNumber === addingDay)?.mood || 'Exploration',
      owner: customOwner,
      estimatedCostPerPerson: Math.max(0, Number(customCost) || 0),
      locationName: customLoc.trim() || selectedDestination.name,
      lat: selectedDestination.lat,
      lng: selectedDestination.lng,
      isOutdoor: customOutdoor,
      usingAlternative: false,
      indoorAlternative: {
        title: `${selectedDestination.name} Indoor Café & Gallery Backup`,
        description: 'Relaxed indoor shelter alternative if weather shifts.',
        locationName: `Central ${selectedDestination.name}`,
        estimatedCostPerPerson: 18,
      },
    };
    const newDays = itinerary.days.map((d) =>
      d.dayNumber === addingDay ? { ...d, activities: [...d.activities, newAct] } : d
    );
    await persistDays(newDays);
    setAddingDay(null);
    setCustomTitle('');
    setCustomDesc('');
    setCustomLoc('');
  };

  const ownerLabel = (owner: 'A' | 'B' | 'Both') =>
    owner === 'A' ? trip.travellerAName : owner === 'B' ? trip.travellerBName : 'Shared';

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-mono text-teal-600 dark:text-teal-400">
            {selectedDestination.name}, {selectedDestination.country} · {trip.daysCount} Days
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-1">
            Mood-Based Itinerary Planner
          </h1>
        </div>

        {fairness && (
          <div className="px-4 py-2.5 rounded-xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 flex items-center gap-4 text-xs">
            <span>
              Fairness Index:{' '}
              <strong className="font-mono text-teal-600 dark:text-teal-400 tabular-nums">
                {fairness.fairnessIndex}%
              </strong>
            </span>
            <span className="text-slate-400">|</span>
            <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
              {trip.travellerAName}: {fairness.countA} · {trip.travellerBName}: {fairness.countB} · Shared:{' '}
              {fairness.countBoth}
            </span>
          </div>
        )}
      </div>

      {/* Days */}
      <div className="space-y-6">
        {itinerary.days.map((day) => (
          <section
            key={day.dayNumber}
            className="rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 overflow-hidden"
          >
            {/* Day Header */}
            <div className="p-5 sm:p-6 border-b border-slate-200 dark:border-slate-800 flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-slate-50/70 dark:bg-slate-900/40">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    Day {day.dayNumber} · {day.dateLabel}
                  </h2>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    {day.weatherCondition} · {day.weatherTempC}°C ({day.weatherMode === 'live' ? 'Live Forecast' : 'Demo Weather'})
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{day.weatherSummary}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={day.mood}
                  disabled={busyDay === day.dayNumber}
                  onChange={(e) => handleRegenerateDay(day.dayNumber, e.target.value as DayMood)}
                  aria-label={`Select mood for Day ${day.dayNumber}`}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                >
                  {MOOD_OPTIONS.map((m) => (
                    <option key={m} value={m}>
                      Mood: {m}
                    </option>
                  ))}
                </select>

                <button
                  onClick={() => handleRegenerateDay(day.dayNumber, day.mood)}
                  disabled={busyDay === day.dayNumber}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Regenerate</span>
                </button>

                <button
                  onClick={() => handleSurpriseMe(day.dayNumber)}
                  disabled={busyDay === day.dayNumber}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-500 text-white"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Surprise Me</span>
                </button>

                <button
                  onClick={() => handleSimulateWeather(day)}
                  disabled={busyDay === day.dayNumber}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  title="Toggle weather condition to test indoor Plan B swaps"
                >
                  {day.isOutdoorRisk ? <Sun className="w-3.5 h-3.5 text-amber-500" /> : <CloudRain className="w-3.5 h-3.5 text-sky-500" />}
                  <span>{day.isOutdoorRisk ? 'Test Clear Sky' : 'Test Rain (Plan B)'}</span>
                </button>

                <button
                  onClick={() => setAddingDay(day.dayNumber)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Stop</span>
                </button>
              </div>
            </div>

            {/* Activities List */}
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {day.activities.map((act, idx) => {
                const activeTitle = act.usingAlternative ? act.indoorAlternative.title : act.title;
                const activeDesc = act.usingAlternative ? act.indoorAlternative.description : act.description;
                const activeLoc = act.usingAlternative ? act.indoorAlternative.locationName : act.locationName;
                const activeCost = act.usingAlternative
                  ? act.indoorAlternative.estimatedCostPerPerson
                  : act.estimatedCostPerPerson;

                return (
                  <div
                    key={act.id}
                    className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-mono font-semibold text-teal-600 dark:text-teal-400">
                          {act.timeSlot}
                        </span>
                        <span>·</span>
                        <span>Pick: {ownerLabel(act.owner)}</span>
                        <span>·</span>
                        <span>{act.isOutdoor && !act.usingAlternative ? 'Outdoor' : 'Indoor / Sheltered'}</span>
                        <span>·</span>
                        <span className="font-mono tabular-nums">${activeCost}/person</span>
                        {act.isSurprise && (
                          <>
                            <span>·</span>
                            <span className="text-teal-600 dark:text-teal-400 font-medium">Surprise Match</span>
                          </>
                        )}
                        {act.usingAlternative && (
                          <>
                            <span>·</span>
                            <span className="text-amber-600 dark:text-amber-400 font-medium">Plan B Active</span>
                          </>
                        )}
                      </div>

                      <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                        {activeTitle}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                        {activeDesc}
                      </p>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Location: {activeLoc}
                      </div>

                      {day.isOutdoorRisk && act.isOutdoor && !act.usingAlternative && (
                        <div className="mt-2 p-2.5 rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-800 dark:text-amber-200">
                          <span>
                            Weather alert ({day.weatherCondition}): Indoor Plan B available —{' '}
                            <strong>{act.indoorAlternative.title}</strong>
                          </span>
                          <button
                            onClick={() => togglePlanB(day.dayNumber, act.id)}
                            className="px-2.5 py-1 rounded-md bg-amber-600 text-white font-semibold hover:bg-amber-500"
                          >
                            Switch to Plan B
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {act.isOutdoor && (
                        <button
                          onClick={() => togglePlanB(day.dayNumber, act.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                            act.usingAlternative
                              ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}
                          title="Switch between original outdoor activity and indoor Plan B"
                        >
                          <Umbrella className="w-3.5 h-3.5" />
                          <span>{act.usingAlternative ? 'Restore Original' : 'Plan B'}</span>
                        </button>
                      )}

                      <button
                        onClick={() => moveActivity(day.dayNumber, idx, -1)}
                        disabled={idx === 0}
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-30 hover:bg-slate-50 dark:hover:bg-slate-800"
                        aria-label="Move activity up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => moveActivity(day.dayNumber, idx, 1)}
                        disabled={idx === day.activities.length - 1}
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 disabled:opacity-30 hover:bg-slate-50 dark:hover:bg-slate-800"
                        aria-label="Move activity down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setEditing({ dayNumber: day.dayNumber, activity: { ...act } })}
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                        aria-label="Edit activity"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteActivity(day.dayNumber, act.id)}
                        className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
                        aria-label="Remove activity"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {/* Edit Activity Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={saveEditedActivity}
            className="max-w-md w-full p-6 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 space-y-4"
          >
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Edit Activity (Day {editing.dayNumber})
            </h3>

            <div>
              <label className="block text-xs font-medium mb-1">Title</label>
              <input
                type="text"
                required
                value={editing.activity.title}
                onChange={(e) =>
                  setEditing({ ...editing, activity: { ...editing.activity, title: e.target.value } })
                }
                className="w-full px-3 py-2 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Time Slot</label>
                <select
                  value={editing.activity.timeSlot}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      activity: {
                        ...editing.activity,
                        timeSlot: e.target.value as ItineraryActivity['timeSlot'],
                      },
                    })
                  }
                  className="w-full px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  <option value="Morning">Morning</option>
                  <option value="Midday">Midday</option>
                  <option value="Afternoon">Afternoon</option>
                  <option value="Evening">Evening</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Pick Owner</label>
                <select
                  value={editing.activity.owner}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      activity: { ...editing.activity, owner: e.target.value as 'A' | 'B' | 'Both' },
                    })
                  }
                  className="w-full px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  <option value="A">{trip.travellerAName}</option>
                  <option value="B">{trip.travellerBName}</option>
                  <option value="Both">Both (Shared)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Est. $/Person</label>
                <input
                  type="number"
                  min={0}
                  value={editing.activity.estimatedCostPerPerson}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      activity: {
                        ...editing.activity,
                        estimatedCostPerPerson: Number(e.target.value) || 0,
                      },
                    })
                  }
                  className="w-full px-2.5 py-2 rounded-lg text-xs font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Notes / Description</label>
              <textarea
                rows={3}
                value={editing.activity.description}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    activity: { ...editing.activity, description: e.target.value },
                  })
                }
                className="w-full px-3 py-2 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-teal-600 text-white"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Custom Activity Modal */}
      {addingDay !== null && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={submitCustomActivity}
            className="max-w-md w-full p-6 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 space-y-4"
          >
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Add Custom Activity (Day {addingDay})
            </h3>

            <div>
              <label className="block text-xs font-medium mb-1">Activity Title</label>
              <input
                type="text"
                required
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g., Sunset Rooftop Espresso"
                className="w-full px-3 py-2 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Slot</label>
                <select
                  value={customSlot}
                  onChange={(e) => setCustomSlot(e.target.value as ItineraryActivity['timeSlot'])}
                  className="w-full px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  <option value="Morning">Morning</option>
                  <option value="Midday">Midday</option>
                  <option value="Afternoon">Afternoon</option>
                  <option value="Evening">Evening</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">For</label>
                <select
                  value={customOwner}
                  onChange={(e) => setCustomOwner(e.target.value as 'A' | 'B' | 'Both')}
                  className="w-full px-2.5 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  <option value="A">{trip.travellerAName}</option>
                  <option value="B">{trip.travellerBName}</option>
                  <option value="Both">Both</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Est. $/Person</label>
                <input
                  type="number"
                  min={0}
                  value={customCost}
                  onChange={(e) => setCustomCost(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-lg text-xs font-mono bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Location</label>
              <input
                type="text"
                value={customLoc}
                onChange={(e) => setCustomLoc(e.target.value)}
                placeholder={selectedDestination.name}
                className="w-full px-3 py-2 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">Description</label>
              <textarea
                rows={2}
                value={customDesc}
                onChange={(e) => setCustomDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
              <input
                type="checkbox"
                checked={customOutdoor}
                onChange={(e) => setCustomOutdoor(e.target.checked)}
              />
              <span>Outdoor activity (enable weather Plan B alerts)</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAddingDay(null)}
                className="px-4 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-teal-600 text-white"
              >
                Add to Day {addingDay}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
