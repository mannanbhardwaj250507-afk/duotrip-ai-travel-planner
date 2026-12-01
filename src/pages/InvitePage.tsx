import { useEffect, useState, type FormEvent } from 'react';
import { Check, Copy, Link2, Mail, UserPlus } from 'lucide-react';
import { api } from '../lib/api.ts';
import type { Invitation, PublicUser, TripBundle } from '../shared/types.ts';

interface InvitePageProps {
  bundle: TripBundle;
  onBundleUpdated: (bundle: TripBundle) => void;
}

export function InvitePage({ bundle, onBundleUpdated }: InvitePageProps) {
  const [email, setEmail] = useState('');
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      await api.createInvitation(bundle.trip.id, email.trim() || undefined);
      const refreshed = await api.getTripBundle(bundle.trip.id);
      onBundleUpdated(refreshed);
      setEmail('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create invitation.');
    } finally {
      setCreating(false);
    }
  };

  const buildInviteUrl = (code: string) => `${window.location.origin}/invite/${code}`;

  const copyLink = async (inv: Invitation) => {
    try {
      await navigator.clipboard.writeText(buildInviteUrl(inv.code));
      setCopiedId(inv.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          Invite Second Traveller
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Share a unique invitation link for <span className="font-medium text-slate-900 dark:text-white">{bundle.trip.title}</span> so {bundle.trip.travellerBName} can join, submit their Travel DNA, and co-edit the itinerary.
        </p>
      </div>

      <div className="p-6 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Generate Unique Invitation Link
        </h2>
        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}
        <form onSubmit={handleGenerate} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Optional: partner email (for your record)"
              className="w-full pl-10 pr-4 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>
          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-teal-600 hover:bg-teal-500 text-white transition-colors whitespace-nowrap"
          >
            <Link2 className="w-4 h-4" />
            <span>{creating ? 'Generating...' : 'Create Invite Link'}</span>
          </button>
        </form>
      </div>

      <div className="p-6 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 space-y-4">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
          Active Invitations ({bundle.invitations.length})
        </h2>

        {bundle.invitations.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No invitation links generated yet. Create one above to invite your travel companion.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {bundle.invitations.map((inv) => (
              <div key={inv.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    Code: {inv.code} · Status: {inv.status === 'accepted' ? 'Accepted' : 'Pending'}
                    {inv.invitedEmail ? ` · ${inv.invitedEmail}` : ''}
                  </div>
                  <div className="text-sm font-mono text-teal-600 dark:text-teal-400 truncate mt-1">
                    {buildInviteUrl(inv.code)}
                  </div>
                </div>

                <button
                  onClick={() => copyLink(inv)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  {copiedId === inv.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-teal-500" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface JoinInviteViewProps {
  code: string;
  user: PublicUser | null;
  onRequireAuth: () => void;
  onJoined: (tripId: string) => void;
  onBackHome: () => void;
}

export function JoinInviteView({ code, user, onRequireAuth, onJoined, onBackHome }: JoinInviteViewProps) {
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<{
    id: string;
    title: string;
    travellerAName: string;
    travellerBName: string;
    startDate: string;
    endDate: string;
    daysCount: number;
  } | null>(null);

  useEffect(() => {
    let active = true;
    api
      .getInvitation(code)
      .then((res) => {
        if (active) setSummary(res.tripSummary);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Invitation not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [code]);

  const handleAccept = async () => {
    if (!user) {
      onRequireAuth();
      return;
    }
    setJoining(true);
    setError(null);
    try {
      const res = await api.acceptInvitation(code);
      onJoined(res.trip.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join trip.');
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#060D1A] text-slate-900 dark:text-slate-100 flex items-center justify-center p-6">
      <div className="max-w-lg w-full p-8 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 space-y-6">
        <div className="font-display text-xl font-bold text-teal-600 dark:text-teal-400">DuoTrip Invitation</div>

        {loading ? (
          <p className="text-sm text-slate-500">Loading trip invitation...</p>
        ) : error ? (
          <div className="space-y-4">
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            <button
              onClick={onBackHome}
              className="px-4 py-2 rounded-lg text-sm font-semibold border border-slate-200 dark:border-slate-700"
            >
              Return Home
            </button>
          </div>
        ) : summary ? (
          <div className="space-y-5">
            <div>
              <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                {summary.title}
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                {summary.travellerAName} invited you to co-plan this {summary.daysCount}-day journey ({summary.startDate} to {summary.endDate}).
              </p>
            </div>

            <button
              onClick={handleAccept}
              disabled={joining}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg text-sm font-semibold bg-teal-600 hover:bg-teal-500 text-white transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span>
                {joining
                  ? 'Joining Trip...'
                  : user
                  ? `Join as ${user.name} & Open Travel DNA Quiz`
                  : 'Sign In / Create Account to Join Trip'}
              </span>
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
