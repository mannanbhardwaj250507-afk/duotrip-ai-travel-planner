import { useState, type ReactNode } from 'react';
import {
  BookmarkCheck,
  CalendarDays,
  Compass,
  Dna,
  Download,
  GitCompareArrows,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Moon,
  PlusCircle,
  Scale,
  Settings,
  Sun,
  UserPlus,
  Wallet,
  X,
} from 'lucide-react';
import type { PublicUser, TripBundle } from '../shared/types.ts';

export type RouteId =
  | 'landing'
  | 'auth'
  | 'dashboard'
  | 'create-trip'
  | 'invite'
  | 'join-invite'
  | 'quiz'
  | 'dna'
  | 'compare'
  | 'destinations'
  | 'fairness'
  | 'itinerary'
  | 'map'
  | 'budget'
  | 'saved'
  | 'profile';

interface WorkspaceLayoutProps {
  user: PublicUser;
  activeRoute: RouteId;
  activeBundle: TripBundle | null;
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigate: (route: RouteId) => void;
  onLogout: () => void;
  onDownloadPdf?: () => void;
  children: ReactNode;
}

export function WorkspaceLayout({
  user,
  activeRoute,
  activeBundle,
  isDark,
  onToggleTheme,
  onNavigate,
  onLogout,
  onDownloadPdf,
  children,
}: WorkspaceLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const hasTrip = Boolean(activeBundle?.trip);

  const navSections: Array<{
    title: string;
    items: Array<{ id: RouteId; label: string; icon: typeof LayoutDashboard; requiresTrip?: boolean }>;
  }> = [
    {
      title: 'Workspace',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'create-trip', label: 'Create New Trip', icon: PlusCircle },
        { id: 'saved', label: 'Saved Trips', icon: BookmarkCheck },
      ],
    },
    {
      title: 'Collaborative Blend',
      items: [
        { id: 'invite', label: 'Invite Partner', icon: UserPlus, requiresTrip: true },
        { id: 'quiz', label: 'Travel DNA Quiz', icon: Compass, requiresTrip: true },
        { id: 'dna', label: 'Travel DNA Results', icon: Dna, requiresTrip: true },
        { id: 'compare', label: 'Preference Comparison', icon: GitCompareArrows, requiresTrip: true },
        { id: 'destinations', label: 'Destinations', icon: MapPin, requiresTrip: true },
      ],
    },
    {
      title: 'Trip Execution',
      items: [
        { id: 'fairness', label: 'Fairness Meter', icon: Scale, requiresTrip: true },
        { id: 'itinerary', label: 'Itinerary Planner', icon: CalendarDays, requiresTrip: true },
        { id: 'map', label: 'Interactive Map', icon: MapPin, requiresTrip: true },
        { id: 'budget', label: 'Budget Estimator', icon: Wallet, requiresTrip: true },
      ],
    },
    {
      title: 'Account',
      items: [{ id: 'profile', label: 'Profile & Settings', icon: Settings }],
    },
  ];

  const handleNav = (id: RouteId, disabled: boolean) => {
    if (disabled) return;
    setMobileOpen(false);
    onNavigate(id);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#0B1528] border-r border-slate-200 dark:border-slate-800/80">
      <div className="px-5 py-5 border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
        <button
          onClick={() => onNavigate('landing')}
          className="text-left font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white hover:text-teal-600 dark:hover:text-teal-400 transition-colors whitespace-nowrap"
        >
          DuoTrip
        </button>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {activeBundle && (
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800/80 bg-slate-50/80 dark:bg-slate-900/40">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Active Trip</div>
          <div className="text-sm font-semibold text-slate-900 dark:text-white truncate mt-0.5">
            {activeBundle.trip.title}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
            {activeBundle.trip.travellerAName} & {activeBundle.trip.travellerBName}
          </div>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {navSections.map((sec) => (
          <div key={sec.title}>
            <div className="px-3 mb-2 text-xs font-medium text-slate-400 dark:text-slate-500">
              {sec.title}
            </div>
            <div className="space-y-1">
              {sec.items.map((item) => {
                const Icon = item.icon;
                const disabled = Boolean(item.requiresTrip && !hasTrip);
                const active = activeRoute === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNav(item.id, disabled)}
                    disabled={disabled}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-teal-50 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300'
                        : disabled
                        ? 'text-slate-300 dark:text-slate-600 cursor-not-allowed'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-200 dark:border-slate-800/80 space-y-2">
        <div className="px-3 py-2">
          <div className="text-sm font-medium text-slate-900 dark:text-white truncate">{user.name}</div>
          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</div>
        </div>
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  const routeLabelMap: Record<RouteId, string> = {
    landing: 'Home',
    auth: 'Sign In',
    dashboard: 'Dashboard',
    'create-trip': 'Create New Trip',
    invite: 'Invite Second Traveller',
    'join-invite': 'Join Shared Trip',
    quiz: 'Travel DNA Questionnaire',
    dna: 'Travel DNA Results',
    compare: 'Preference Comparison',
    destinations: 'Destination Recommendations',
    fairness: 'Fairness Meter Dashboard',
    itinerary: 'Mood-Based Itinerary Planner',
    map: 'Interactive Destination Map',
    budget: 'Budget Reality Check',
    saved: 'Saved Trips',
    profile: 'Profile & Settings',
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#060D1A] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 border-b border-slate-200 dark:border-slate-800/80 bg-white/90 dark:bg-[#060D1A]/90 backdrop-blur-md flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 dark:text-slate-500 hidden sm:inline whitespace-nowrap">
                DuoTrip
              </span>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">/</span>
              <span className="font-display font-semibold text-slate-900 dark:text-white truncate">
                {routeLabelMap[activeRoute]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={onToggleTheme}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {activeBundle && onDownloadPdf && (
              <button
                onClick={onDownloadPdf}
                className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-500 text-white transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Export PDF</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
