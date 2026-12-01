import { useState } from 'react';
import { ArrowRight, Check, Moon, Sun } from 'lucide-react';
import type { Destination, PublicUser } from '../shared/types.ts';
import { DestinationImage } from '../components/DestinationImage.tsx';

interface LandingPageProps {
  user: PublicUser | null;
  destinations: Destination[];
  isDark: boolean;
  onToggleTheme: () => void;
  onGetStarted: () => void;
  onGoToWorkspace: () => void;
}

const PREVIEW_SCENARIOS = [
  {
    id: 'alpine-spa',
    label: 'Hiker + Wellness',
    personA: 'Maya (The Adventurer)',
    personB: 'Liam (The Relaxer)',
    destination: 'Queenstown, New Zealand',
    compatibility: 88,
    fairness: 94,
    picksA: 4,
    picksB: 4,
    shared: 4,
    note: 'Morning Ben Lomond ridge hike paired with afternoon Onsen cedar hot pools and shared Gibbston wine cave dining.',
  },
  {
    id: 'foodie-culture',
    label: 'Foodie + History',
    personA: 'Elena (The Foodie)',
    personB: 'Noah (The Culture Seeker)',
    destination: 'Kyoto, Japan',
    compatibility: 93,
    fairness: 96,
    picksA: 4,
    picksB: 4,
    shared: 4,
    note: 'Morning Fushimi Inari cedar trail followed by Nishiki market tasting and evening Pontocho riverside kaiseki.',
  },
  {
    id: 'beach-city',
    label: 'Beach + Explorer',
    personA: 'Aria (The Relaxer)',
    personB: 'Dev (The Explorer)',
    destination: 'Lisbon, Portugal',
    compatibility: 86,
    fairness: 92,
    picksA: 3,
    picksB: 4,
    shared: 5,
    note: 'Alfama ridge viewpoints and Sintra forest trails balanced with relaxed Atlantic coastal terraces and Tagus sunset sails.',
  },
];

export function LandingPage({
  user,
  destinations,
  isDark,
  onToggleTheme,
  onGetStarted,
  onGoToWorkspace,
}: LandingPageProps) {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const scenario = PREVIEW_SCENARIOS[scenarioIdx];
  const featured = destinations.slice(0, 5);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#060D1A] text-slate-900 dark:text-slate-100">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-[#060D1A]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            DuoTrip
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#how-it-works" className="hover:text-teal-600 dark:hover:text-teal-400 transition-colors whitespace-nowrap shrink-0">
              How It Works
            </a>
            <a href="#compromise-engine" className="hover:text-teal-600 dark:hover:text-teal-400 transition-colors whitespace-nowrap shrink-0">
              Travel DNA
            </a>
            <a href="#fairness-preview" className="hover:text-teal-600 dark:hover:text-teal-400 transition-colors whitespace-nowrap shrink-0">
              Fairness Meter
            </a>
            <a href="#destinations" className="hover:text-teal-600 dark:hover:text-teal-400 transition-colors whitespace-nowrap shrink-0">
              Destinations
            </a>
          </nav>

          <div className="shrink-0">
            <button
              onClick={user ? onGoToWorkspace : onGetStarted}
              className="px-4 py-2 rounded-lg text-sm font-semibold bg-teal-600 hover:bg-teal-500 text-white transition-colors whitespace-nowrap shrink-0"
            >
              {user ? 'Open Workspace' : 'Get Started'}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section id="top" className="relative overflow-hidden border-b border-slate-200 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-6 py-14 lg:py-20 grid lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between space-y-8">
            <div className="space-y-5">
              <p className="text-sm font-medium text-teal-600 dark:text-teal-400">
                Collaborative Preference Blending for Two Travellers
              </p>
              <h1
                className="font-display font-bold tracking-tight text-slate-900 dark:text-white text-balance leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.75rem)' }}
              >
                Two Minds. Different Dreams. One Journey.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
                One traveller wants dawn mountain ridges; the other craves unhurried coastal cafés.
                DuoTrip maps both Travel DNA profiles, finds high-compatibility compromise destinations,
                and balances every day with a real-time Fairness Meter.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              <button
                onClick={user ? onGoToWorkspace : onGetStarted}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-semibold bg-teal-600 hover:bg-teal-500 text-white transition-colors whitespace-nowrap"
              >
                <span>{user ? 'Continue Planning' : 'Get Started'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href="#fairness-preview"
                className="inline-flex items-center px-5 py-3 rounded-lg text-sm font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors whitespace-nowrap"
              >
                Explore Fairness Meter
              </a>
              <button
                onClick={onToggleTheme}
                className="inline-flex items-center gap-2 px-3.5 py-3 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap"
                aria-label="Toggle color theme"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                <span>{isDark ? 'Light' : 'Dark'}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 min-h-[320px] lg:min-h-[430px]">
            <DestinationImage
              imageKey="hero"
              alt="Twilight coastal mountain peninsula with turquoise bay"
              className="w-full h-full lg:h-full"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#060D1A]/85 via-[#060D1A]/25 to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8 text-white">
              <div className="text-xs font-mono text-teal-300">
                Sample Blend · Amalfi Coast, Italy · 91% Compromise Fit
              </div>
              <div className="font-display text-lg sm:text-xl font-semibold mt-1">
                High coastal ridge trails by morning, cliffside lemon terraces by dusk.
              </div>
            </div>
          </div>
        </div>

        {/* Quantitative Metrics Strip */}
        <div className="max-w-7xl mx-auto px-6 pb-12">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pt-8 border-t border-slate-200 dark:border-slate-800/80">
            <div>
              <div className="font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
                6 Axes
              </div>
              <div className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Deterministic Travel DNA profiling per traveller
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-teal-600 dark:text-teal-400 tabular-nums">
                12 Hubs
              </div>
              <div className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Curated destinations with indoor Plan B backups
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
                0–100%
              </div>
              <div className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Harmonic Compromise Engine prevents lopsided picks
              </div>
            </div>
            <div>
              <div className="font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
                1-Click
              </div>
              <div className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Fairness Auto-Balance, Map Explorer & PDF Export
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-6 py-20 border-b border-slate-200 dark:border-slate-800/80">
        <div className="max-w-2xl mb-12">
          <p className="text-sm font-medium text-teal-600 dark:text-teal-400">How DuoTrip Works</p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-2 text-balance">
            From competing wishlists to a fair, shared itinerary in four steps.
          </h2>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          {[
            {
              num: '01.',
              title: 'Create & Invite Partner',
              desc: 'Start a trip with your dates and generate a unique invitation link so Traveller B can join from any device—or plan together on one screen.',
            },
            {
              num: '02.',
              title: 'Decode Both Travel DNAs',
              desc: 'Each traveller completes an 8-dimension questionnaire covering climate, terrain, pace, food, culture, and budget to reveal their archetype.',
            },
            {
              num: '03.',
              title: 'Run Smart Compromise',
              desc: 'Our harmonic scoring algorithm weighs both profiles equally, surfaces common ground, flags friction points, and ranks destinations transparently.',
            },
            {
              num: '04.',
              title: 'Balance, Map & Export',
              desc: 'Generate mood-based schedules, verify equity on the Fairness Meter, swap outdoor plans for indoor Plan Bs, check budgets, and download a PDF.',
            },
          ].map((step) => (
            <div
              key={step.num}
              className="p-6 rounded-xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800/90 space-y-3"
            >
              <div className="font-mono text-sm font-semibold text-teal-600 dark:text-teal-400">
                {step.num}
              </div>
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                {step.title}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Travel DNA & Smart Compromise Engine */}
      <section id="compromise-engine" className="max-w-7xl mx-auto px-6 py-20 border-b border-slate-200 dark:border-slate-800/80">
        <div className="grid lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-7 p-8 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <p className="text-sm font-medium text-teal-600 dark:text-teal-400">
                Travel DNA & Smart Compromise Engine
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                Transparent math, not mystery averages.
              </h2>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                Standard arithmetic averages fail couples: a 98% match for one person and a 42% match for the
                other averages to 70%—leaving someone miserable. DuoTrip uses a harmonic blend with a balance
                delta penalty so destinations must satisfy both travellers simultaneously.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">Six Distinct Archetypes</div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  The Explorer · The Relaxer · The Foodie · The Culture Seeker · The Adventurer · The Luxury Traveller
                </p>
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900 dark:text-white">Conflict Strategy Notes</div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  Explicitly identifies budget gaps, pace mismatches, and climate conflicts with concrete compromises.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 p-8 rounded-2xl bg-slate-900 dark:bg-[#0F1D36] text-white border border-slate-800 flex flex-col justify-between space-y-6">
            <div>
              <div className="text-xs font-mono text-teal-300">Built-In Safeguards</div>
              <h3 className="font-display text-xl font-semibold mt-2">
                Plan B Weather Guard & Budget Reality Check
              </h3>
            </div>
            <ul className="space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                <span>Every outdoor attraction includes a curated indoor Plan B alternative for rainy days.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                <span>Surprise Me Mode picks activities strictly from your overlapping DNA interests.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
                <span>Six-category cost estimator checks affordability against both individual budgets.</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* Interactive Fairness Meter Preview */}
      <section id="fairness-preview" className="max-w-7xl mx-auto px-6 py-20 border-b border-slate-200 dark:border-slate-800/80">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <p className="text-sm font-medium text-teal-600 dark:text-teal-400">Fairness Meter</p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-2 text-balance">
              Measure who owns the itinerary—before you book a single ticket.
            </h2>
          </div>

          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80">
            {PREVIEW_SCENARIOS.map((sc, idx) => (
              <button
                key={sc.id}
                onClick={() => setScenarioIdx(idx)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  scenarioIdx === idx
                    ? 'bg-white dark:bg-[#0B1528] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-8 rounded-2xl bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-4">
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
              {scenario.personA} + {scenario.personB}
            </div>
            <div className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              {scenario.destination}
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{scenario.note}</p>
            <div className="flex items-center gap-6 pt-2">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Compromise Match</div>
                <div className="font-mono text-2xl font-bold text-teal-600 dark:text-teal-400 tabular-nums">
                  {scenario.compatibility}%
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Fairness Index</div>
                <div className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {scenario.fairness}%
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <div>
              <div className="flex justify-between text-xs font-medium mb-1.5">
                <span className="text-slate-700 dark:text-slate-300">{scenario.personA}</span>
                <span className="font-mono tabular-nums text-teal-600 dark:text-teal-400">
                  {scenario.picksA} activities
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-teal-500 rounded-full transition-all duration-300"
                  style={{ width: `${(scenario.picksA / 12) * 100}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium mb-1.5">
                <span className="text-slate-700 dark:text-slate-300">{scenario.personB}</span>
                <span className="font-mono tabular-nums text-sky-600 dark:text-sky-400">
                  {scenario.picksB} activities
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-sky-500 rounded-full transition-all duration-300"
                  style={{ width: `${(scenario.picksB / 12) * 100}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium mb-1.5">
                <span className="text-slate-700 dark:text-slate-300">Shared Mutual Favorites</span>
                <span className="font-mono tabular-nums text-indigo-500 dark:text-indigo-400">
                  {scenario.shared} activities
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-indigo-500 rounded-full transition-all duration-300"
                  style={{ width: `${(scenario.shared / 12) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Destinations */}
      <section id="destinations" className="max-w-7xl mx-auto px-6 py-20 border-b border-slate-200 dark:border-slate-800/80">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-sm font-medium text-teal-600 dark:text-teal-400">Featured Destinations</p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white mt-2">
              Dual-appeal places built for compromise.
            </h2>
          </div>
          <button
            onClick={user ? onGoToWorkspace : onGetStarted}
            className="text-sm font-semibold text-teal-600 dark:text-teal-400 hover:underline whitespace-nowrap"
          >
            Match your profiles across all 12 destinations →
          </button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featured.map((dest) => (
            <article
              key={dest.slug}
              className="rounded-2xl overflow-hidden bg-white dark:bg-[#0B1528] border border-slate-200 dark:border-slate-800 flex flex-col"
            >
              <div className="aspect-[4/3] w-full overflow-hidden">
                <DestinationImage
                  imageKey={dest.imageKey}
                  alt={`${dest.name}, ${dest.country}`}
                  className="w-full h-full hover:scale-[1.03] transition-transform duration-300"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {dest.region} · {dest.climate} · ~${dest.dailyBudgetPerPerson}/day
                  </div>
                  <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    {dest.name}, {dest.country}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {dest.tagline}
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs font-mono text-slate-500 dark:text-slate-400 flex justify-between">
                  <span>Adventure {dest.featureScores.adventure}</span>
                  <span>Relax {dest.featureScores.relaxation}</span>
                  <span>Food {dest.featureScores.food}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Benefits & CTA */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <div className="p-10 sm:p-14 rounded-2xl bg-slate-900 dark:bg-[#0B1528] border border-slate-800 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-8">
          <div className="max-w-xl space-y-3">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-balance">
              Ready to plan a trip where both travellers feel heard?
            </h2>
            <p className="text-sm sm:text-base text-slate-300">
              Create your shared workspace, invite your partner, and discover where your Travel DNAs intersect.
            </p>
          </div>
          <button
            onClick={user ? onGoToWorkspace : onGetStarted}
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg text-sm font-semibold bg-teal-500 hover:bg-teal-400 text-slate-950 transition-colors whitespace-nowrap shrink-0"
          >
            <span>{user ? 'Go to Dashboard' : 'Start Planning Free'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800/80 py-10 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="font-display font-semibold text-slate-900 dark:text-white">
            DuoTrip — Two Minds. Different Dreams. One Journey.
          </div>
          <div className="flex items-center gap-6">
            <a href="#how-it-works" className="hover:text-slate-900 dark:hover:text-white">
              How It Works
            </a>
            <a href="#destinations" className="hover:text-slate-900 dark:hover:text-white">
              Destinations
            </a>
            <button onClick={onToggleTheme} className="hover:text-slate-900 dark:hover:text-white">
              {isDark ? 'Light Theme' : 'Dark Theme'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
