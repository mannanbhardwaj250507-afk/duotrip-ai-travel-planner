import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Moon, Sun } from 'lucide-react';
import { api } from '../lib/api.ts';
import type { PublicUser } from '../shared/types.ts';

interface ProfileSettingsPageProps {
  user: PublicUser;
  isDark: boolean;
  onToggleTheme: () => void;
  onUserUpdated: (user: PublicUser) => void;
}

export function ProfileSettingsPage({
  user,
  isDark,
  onToggleTheme,
  onUserUpdated,
}: ProfileSettingsPageProps) {
  const [name, setName] = useState(user.name);
  const [homeCity, setHomeCity] = useState(user.homeCity);
  const [preferredCurrency, setPreferredCurrency] = useState(user.preferredCurrency || 'USD');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sysInfo, setSysInfo] = useState<{ dbMode: string; weatherMode: string } | null>(null);

  useEffect(() => {
    api
      .health()
      .then((h) => setSysInfo({ dbMode: h.dbMode, weatherMode: h.weatherMode }))
      .catch(() => {});
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaved(false);
    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      const res = await api.updateProfile({
        name: name.trim(),
        homeCity: homeCity.trim(),
        preferredCurrency,
      });
      onUserUpdated(res.user);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
          User Profile & Settings
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Manage your account details, theme appearance, and trip defaults.
        </p>
      </div>

      <div className="p-6 sm:p-8 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 space-y-6">
        {saved && (
          <div className="p-3 rounded-lg bg-teal-50 dark:bg-teal-500/10 border border-teal-200 dark:border-teal-500/30 flex items-center gap-2 text-xs font-medium text-teal-700 dark:text-teal-300">
            <CheckCircle2 className="w-4 h-4" />
            <span>Profile settings saved.</span>
          </div>
        )}
        {error && (
          <div className="p-3 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 text-xs text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              disabled
              value={user.email}
              className="w-full px-4 py-2.5 rounded-lg text-sm bg-slate-100 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 text-slate-500 cursor-not-allowed"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Home Departure City
              </label>
              <input
                type="text"
                value={homeCity}
                onChange={(e) => setHomeCity(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Display Currency
              </label>
              <select
                value={preferredCurrency}
                onChange={(e) => setPreferredCurrency(e.target.value)}
                className="w-full px-4 py-2.5 rounded-lg text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="CAD">CAD ($)</option>
                <option value="AUD">AUD ($)</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-lg text-sm font-semibold bg-teal-600 hover:bg-teal-500 text-white transition-colors"
          >
            {saving ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      </div>

      {/* Appearance & Integration Modes */}
      <div className="p-6 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">Theme Mode</div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Switch between Dark Navy and Crisp Light mode.
            </div>
          </div>
          <button
            onClick={onToggleTheme}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            <span>{isDark ? 'Switch to Light' : 'Switch to Dark'}</span>
          </button>
        </div>

        {sysInfo && (
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1">
            <div>
              Persistence Backend:{' '}
              <span className="font-mono text-slate-700 dark:text-slate-300">
                {sysInfo.dbMode === 'mongodb' ? 'MongoDB (Mongoose Connected)' : 'Persistent Local Store (Set MONGODB_URI for Atlas)'}
              </span>
            </div>
            <div>
              Weather Forecast Mode:{' '}
              <span className="font-mono text-slate-700 dark:text-slate-300">
                {sysInfo.weatherMode === 'live' ? 'Live OpenWeatherMap API' : 'Demo Weather Mode (Set OPENWEATHER_API_KEY for live forecasts)'}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
