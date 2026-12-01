import { useState, type FormEvent } from 'react';
import { Calendar, Users } from 'lucide-react';
import { api } from '../lib/api.ts';
import type { PublicUser, TripBundle } from '../shared/types.ts';

interface CreateTripPageProps {
  user: PublicUser;
  onTripCreated: (bundle: TripBundle, nextStep: 'quiz' | 'invite') => void;
}

export function CreateTripPage({ user, onTripCreated }: CreateTripPageProps) {
  const today = new Date();
  const defaultStart = new Date(today.getTime() + 14 * 86400000).toISOString().slice(0, 10);
  const defaultEnd = new Date(today.getTime() + 18 * 86400000).toISOString().slice(0, 10);

  const [title, setTitle] = useState('');
  const [travellerAName, setTravellerAName] = useState(user.name);
  const [travellerBName, setTravellerBName] = useState('');
  const [startDate, setStartDate] = useState(defaultStart);
  const [endDate, setEndDate] = useState(defaultEnd);
  const [afterAction, setAfterAction] = useState<'quiz' | 'invite'>('quiz');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (title.trim().length < 2) {
      setError('Please enter a trip title (at least 2 characters).');
      return;
    }
    if (!travellerAName.trim() || !travellerBName.trim()) {
      setError('Please enter names for both Traveller A and Traveller B.');
      return;
    }
    if (Date.parse(endDate) < Date.parse(startDate)) {
      setError('End date must be on or after start date.');
      return;
    }

    setSubmitting(true);
    try {
      const bundle = await api.createTrip({
        title: title.trim(),
        travellerAName: travellerAName.trim(),
        travellerBName: travellerBName.trim(),
        startDate,
        endDate,
      });
      onTripCreated(bundle, afterAction);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create trip.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          Create a New Shared Trip
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Set your trip title, travel dates, and both travellers. You can fill both quizzes together or invite your partner via link.
        </p>
      </div>

      <div className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800">
        {error && (
          <div className="mb-5 p-3 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-xs font-medium text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Trip Title
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Autumn Escape 2027"
              className="w-full px-4 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Traveller A Name (You)
              </label>
              <div className="relative">
                <Users className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={travellerAName}
                  onChange={(e) => setTravellerAName(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Traveller B Name (Partner / Friend)
              </label>
              <div className="relative">
                <Users className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  required
                  value={travellerBName}
                  onChange={(e) => setTravellerBName(e.target.value)}
                  placeholder="e.g., Jordan"
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Start Date
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                End Date
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="date"
                  required
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              Next Step After Creation
            </label>
            <div className="grid sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setAfterAction('quiz')}
                className={`p-3.5 rounded-xl border text-left transition-colors ${
                  afterAction === 'quiz'
                    ? 'border-teal-500 bg-teal-50/50 dark:bg-teal-500/10'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Start Travel DNA Quiz Now
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Fill Traveller A & B preferences immediately.
                </div>
              </button>

              <button
                type="button"
                onClick={() => setAfterAction('invite')}
                className={`p-3.5 rounded-xl border text-left transition-colors ${
                  afterAction === 'invite'
                    ? 'border-teal-500 bg-teal-50/50 dark:bg-teal-500/10'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  Generate Partner Invite Link
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Send a unique link so Traveller B joins remotely.
                </div>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-4 rounded-lg text-sm font-semibold bg-teal-600 hover:bg-teal-500 disabled:opacity-60 text-white transition-colors"
          >
            {submitting ? 'Creating Trip...' : 'Create Trip & Continue'}
          </button>
        </form>
      </div>
    </div>
  );
}
