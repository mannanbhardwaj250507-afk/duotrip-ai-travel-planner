import { useState } from 'react';
import { Download, FolderOpen, PlusCircle, Search, Trash2 } from 'lucide-react';
import { api, type TripListSummary } from '../lib/api.ts';

interface SavedTripsPageProps {
  trips: TripListSummary[];
  activeTripId?: string;
  onOpenTrip: (tripId: string) => void;
  onTripDeleted: (tripId: string) => void;
  onCreateNew: () => void;
}

export function SavedTripsPage({
  trips,
  activeTripId,
  onOpenTrip,
  onTripDeleted,
  onCreateNew,
}: SavedTripsPageProps) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'draft' | 'planning' | 'finalized'>('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = trips.filter((item) => {
    if (statusFilter !== 'all' && item.trip.status !== statusFilter) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      const hit =
        item.trip.title.toLowerCase().includes(q) ||
        item.trip.travellerAName.toLowerCase().includes(q) ||
        item.trip.travellerBName.toLowerCase().includes(q) ||
        (item.destinationName || '').toLowerCase().includes(q);
      if (!hit) return false;
    }
    return true;
  });

  const handleDelete = async (tripId: string) => {
    setBusyId(tripId);
    try {
      await api.deleteTrip(tripId);
      onTripDeleted(tripId);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Saved Trips
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            All trips, preferences, and itineraries are persisted to your DuoTrip database.
          </p>
        </div>

        <button
          onClick={onCreateNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-500 text-white whitespace-nowrap"
        >
          <PlusCircle className="w-4 h-4" />
          <span>New Trip</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, traveller, or destination..."
            className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800"
          />
        </div>

        <div className="inline-flex p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800 self-start">
          {(['all', 'draft', 'planning', 'finalized'] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize ${
                statusFilter === st ? 'bg-white dark:bg-[#0B1528] shadow-xs' : 'text-slate-500'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-10 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 text-center space-y-3">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {trips.length === 0 ? 'No trips saved yet.' : 'No saved trips match your search.'}
          </p>
          <button
            onClick={onCreateNew}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-teal-600 text-white"
          >
            Create Your First Trip
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {filtered.map((item) => {
            const isCurrent = item.trip.id === activeTripId;
            return (
              <div
                key={item.trip.id}
                className={`p-6 rounded-2xl bg-white dark:bg-[#0B1528] border flex flex-col justify-between space-y-4 ${
                  isCurrent ? 'border-teal-500' : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    {item.trip.startDate} → {item.trip.endDate} · {item.trip.daysCount} days ·{' '}
                    {item.trip.status}
                  </div>
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    {item.trip.title}
                  </h2>
                  <div className="text-sm text-slate-600 dark:text-slate-300">
                    {item.trip.travellerAName} & {item.trip.travellerBName}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                    {item.destinationName || 'Destination not selected yet'}
                    {typeof item.fairnessIndex === 'number'
                      ? ` · Fairness ${item.fairnessIndex}%`
                      : ''}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    onClick={() => onOpenTrip(item.trip.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-500 text-white"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>{isCurrent ? 'Currently Open' : 'Open Trip'}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => api.downloadPdf(item.trip.id, item.trip.title)}
                      className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
                      title="Export PDF"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(item.trip.id)}
                      disabled={busyId === item.trip.id}
                      className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"
                      title="Delete trip"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
