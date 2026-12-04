import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  Clock,
  MessageSquare,
  Shield,
  ChevronRight,
  History,
  Zap,
  ExternalLink,
  Eye,
  Target,
  Info,
  CheckCircle2,
} from 'lucide-react';
import { cn } from '../lib/utils';
import { useApp } from './Layout';
import { STARVORTEX_MAINFRAME_URL } from '../services/ecosystemService';
import { CURATED_ATLAS_SCENES } from '../services/atlasService';
import { OptimizedImage } from './OptimizedImage';
import { TemporalBackdrop } from './TemporalBackdrop';

export const LandingPage: React.FC = () => {
  const { user, setMode, login, enterGuestMode, theme, authError, setAuthError, isLoggingIn } = useApp();
  const [previewIdx, setPreviewIdx] = useState(1); // Default to Roman Colosseum
  const [activeSpotId, setActiveSpotId] = useState<string | null>(
    CURATED_ATLAS_SCENES[1]?.hotspots[0]?.id || null
  );

  const openRoute = (targetMode: 'home' | 'history' | 'visualizer' | 'mission' | 'talk' | 'shop') => {
    if (user) {
      setMode(targetMode);
    } else if (targetMode === 'shop') {
      login();
    } else {
      enterGuestMode(targetMode);
    }
  };

  const previewScene = CURATED_ATLAS_SCENES[previewIdx] || CURATED_ATLAS_SCENES[0];
  const activeSpot = previewScene.hotspots.find((h) => h.id === activeSpotId) || previewScene.hotspots[0];

  const selectPreviewScene = (idx: number) => {
    setPreviewIdx(idx);
    setActiveSpotId(CURATED_ATLAS_SCENES[idx]?.hotspots[0]?.id || null);
  };

  return (
    <div
      className={cn(
        'min-h-screen relative overflow-hidden selection:bg-cyan-500/30',
        theme === 'futuristic' ? 'text-white' : 'text-amber-100'
      )}
    >
      {/* 60fps Starfield, Aurora & Astrolabe Observatory Backdrop */}
      <TemporalBackdrop theme={theme} intensity="hero" />

      {/* Navigation */}
      <nav className="relative z-50 flex items-center justify-between px-8 py-6 max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              'p-2 rounded-lg',
              theme === 'futuristic' ? 'hologram-panel text-cyan-400' : 'temple-panel text-amber-500'
            )}
          >
            <History size={24} />
          </div>
          <span
            className={cn(
              'text-xl font-black tracking-tighter whitespace-nowrap',
              theme === 'futuristic' ? 'text-white' : 'text-amber-100 font-serif italic'
            )}
          >
            CHRONOS
          </span>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          <a
            href={STARVORTEX_MAINFRAME_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              'hidden sm:flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all border whitespace-nowrap shrink-0',
              theme === 'futuristic'
                ? 'border-white/10 text-white/70 hover:text-cyan-400 hover:border-cyan-500/40'
                : 'border-amber-900/30 text-amber-200/70 hover:text-amber-300 hover:border-amber-600/40'
            )}
          >
            <span>StarVortexAI</span>
            <ExternalLink size={12} />
          </a>

          {user ? (
            <button
              onClick={() => openRoute('home')}
              className={cn(
                'px-5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap shrink-0',
                theme === 'futuristic'
                  ? 'bg-cyan-500 text-black hover:bg-cyan-400'
                  : 'bg-amber-600 text-white hover:bg-amber-500'
              )}
            >
              Open Dashboard
            </button>
          ) : (
            <>
              <button
                onClick={() => openRoute('visualizer')}
                className={cn(
                  'px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all border whitespace-nowrap shrink-0',
                  theme === 'futuristic'
                    ? 'border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/10'
                    : 'border-amber-700/40 text-amber-300 hover:bg-amber-900/30'
                )}
              >
                Try Free Preview
              </button>

              <button
                onClick={login}
                disabled={isLoggingIn}
                className={cn(
                  'px-5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all whitespace-nowrap shrink-0',
                  theme === 'futuristic'
                    ? 'bg-cyan-500 text-black hover:bg-cyan-400'
                    : 'bg-amber-600 text-white hover:bg-amber-500',
                  isLoggingIn && 'opacity-50 cursor-wait'
                )}
              >
                {isLoggingIn ? 'Redirecting...' : 'Login using Passport'}
              </button>
            </>
          )}
        </div>
      </nav>

      {/* Auth Error Banner */}
      <AnimatePresence>
        {authError && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="relative z-40 max-w-2xl mx-auto px-6 mb-4"
          >
            <div
              className={cn(
                'p-4 rounded-xl text-xs font-semibold flex items-center gap-3 border',
                theme === 'futuristic'
                  ? 'bg-red-500/10 text-red-300 border-red-500/30'
                  : 'bg-red-900/30 text-red-200 border-red-700/40'
              )}
            >
              <Shield size={16} className="shrink-0" />
              <span className="flex-1">{authError}</span>
              <button
                onClick={() => setAuthError(null)}
                className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-[10px] uppercase tracking-wider"
              >
                Dismiss
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero Section */}
      <section className="relative z-10 flex flex-col items-center justify-center pt-12 pb-20 text-center px-6">
        <motion.div
          initial="hidden"
          animate="visible"
          variants={{
            hidden: {},
            visible: { transition: { staggerChildren: 0.1 } },
          }}
          className="max-w-5xl"
        >
          <motion.p
            variants={{
              hidden: { opacity: 0, y: 12 },
              visible: { opacity: 0.85, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } },
            }}
            className={cn(
              'text-xs font-bold uppercase tracking-[0.4em] mb-5',
              theme === 'futuristic' ? 'text-cyan-400' : 'text-amber-500'
            )}
          >
            Interactive Time-Travel Study Studio
          </motion.p>
          <motion.h1
            variants={{
              hidden: { opacity: 0, y: 24, filter: 'blur(6px)' },
              visible: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.75, ease: [0.16, 1, 0.3, 1] } },
            }}
            className={cn(
              'text-5xl md:text-8xl font-black tracking-tight leading-[0.95] mb-6',
              theme === 'futuristic' ? 'text-white' : 'text-amber-100 font-serif italic'
            )}
          >
            The Human Story,{' '}
            <span
              className={cn(
                'text-transparent bg-clip-text',
                theme === 'futuristic'
                  ? 'bg-gradient-to-r from-cyan-300 via-sky-400 to-violet-400'
                  : 'bg-gradient-to-r from-amber-300 via-orange-400 to-red-500'
              )}
            >
              Reimagined.
            </span>
          </motion.h1>
          <motion.p
            variants={{
              hidden: { opacity: 0, y: 18 },
              visible: { opacity: 0.8, y: 0, transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] } },
            }}
            className="text-lg md:text-2xl max-w-2xl mx-auto mb-10 leading-relaxed"
          >
            Explore annotated historical scenes, interview figures from the past, and turn any era into downloadable study slides in seconds.
          </motion.p>

          <motion.div
            variants={{
              hidden: { opacity: 0, y: 16 },
              visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } },
            }}
            className="flex flex-wrap items-center justify-center gap-4"
          >
            <motion.button
              whileHover={{ scale: 1.04, y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => openRoute('visualizer')}
              className={cn(
                'px-8 py-4 rounded-xl font-black text-base uppercase tracking-wider flex items-center gap-2 transition-colors sheen-hover relative overflow-hidden',
                theme === 'futuristic'
                  ? 'bg-cyan-500 text-black neon-glow hover:bg-cyan-400'
                  : 'bg-amber-600 text-white hover:bg-amber-500'
              )}
            >
              <span>Try Live Preview Free</span>
              <ChevronRight size={20} />
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.04, y: -2 }}
              whileTap={{ scale: 0.97 }}
              onClick={login}
              disabled={isLoggingIn}
              className={cn(
                'px-8 py-4 rounded-xl font-bold text-base uppercase tracking-wider border backdrop-blur-md transition-colors',
                theme === 'futuristic'
                  ? 'border-cyan-500/40 text-cyan-200 hover:bg-cyan-500/15'
                  : 'border-amber-700/50 text-amber-100 hover:bg-amber-900/35',
                isLoggingIn && 'opacity-60 cursor-wait'
              )}
            >
              {isLoggingIn ? 'Redirecting to Passport...' : 'Login using Passport'}
            </motion.button>
          </motion.div>
          <motion.p
            variants={{
              hidden: { opacity: 0 },
              visible: { opacity: 0.55, transition: { duration: 0.6 } },
            }}
            className="mt-4 text-xs"
          >
            No account needed to browse the Time Atlas, inspect hotspots, or try 3 Comm-Link questions.
          </motion.p>
        </motion.div>
      </section>

      {/* Interactive Live Time-Window Preview (Replaces Locked/Encrypted Gate) */}
      <section className="relative z-10 py-16 px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5 space-y-6">
            <h2
              className={cn(
                'text-3xl md:text-5xl font-black tracking-tight',
                theme === 'futuristic' ? 'text-white' : 'text-amber-100 font-serif'
              )}
            >
              See history up close before you sign in.
            </h2>
            <p className="text-base md:text-lg opacity-75 leading-relaxed">
              Click any marker inside the live Time-Window below to inspect historical engineering, daily life, and primary context—or switch eras instantly.
            </p>

            {/* Scene Selector Tabs */}
            <div className="flex flex-wrap gap-2">
              {CURATED_ATLAS_SCENES.slice(0, 3).map((item, idx) => (
                <button
                  key={item.id}
                  onClick={() => selectPreviewScene(idx)}
                  className={cn(
                    'px-3.5 py-2 rounded-lg text-xs font-bold transition-all border',
                    previewIdx === idx
                      ? theme === 'futuristic'
                        ? 'bg-cyan-500 text-black border-cyan-400'
                        : 'bg-amber-600 text-white border-amber-500'
                      : theme === 'futuristic'
                        ? 'bg-white/5 border-white/10 text-white/70 hover:bg-white/10'
                        : 'bg-amber-900/20 border-amber-900/40 text-amber-200/80'
                  )}
                >
                  {item.era}
                </button>
              ))}
            </div>

            <AnimatePresence mode="wait">
              {activeSpot && (
                <motion.div
                  key={activeSpot.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                  className={cn(
                    'p-5 rounded-2xl border backdrop-blur-md',
                    theme === 'futuristic'
                      ? 'bg-black/55 border-cyan-500/35'
                      : 'bg-[#241b14]/85 border-amber-800/45'
                  )}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <Info size={16} className={theme === 'futuristic' ? 'text-cyan-400' : 'text-amber-400'} />
                    <span className="text-sm font-bold">{activeSpot.label}</span>
                  </div>
                  <p className="text-sm opacity-85 leading-relaxed">{activeSpot.info}</p>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex items-center gap-6 pt-2 text-xs opacity-70 tabular-nums">
              <span>10 Historical Eras</span>
              <span aria-hidden="true">·</span>
              <span>Free Shared Time Atlas</span>
              <span aria-hidden="true">·</span>
              <span>1-Click Study Exports</span>
            </div>
          </div>

          {/* Live Interactive Scene Preview */}
          <div className="lg:col-span-7">
            <motion.div
              whileHover={{ y: -4 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className={cn(
                'rounded-3xl overflow-hidden border relative shadow-2xl sheen-hover',
                theme === 'futuristic' ? 'border-cyan-500/35 bg-black/60 shadow-[0_24px_80px_rgba(6,182,212,0.16)]' : 'border-amber-800/40 bg-[#1a140e]'
              )}
            >
              <div className="relative aspect-video">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={previewScene.id}
                    initial={{ opacity: 0, scale: 1.04 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                    className="w-full h-full"
                  >
                    <OptimizedImage
                      src={previewScene.imageUrl}
                      alt={previewScene.title}
                      className="w-full h-full object-cover"
                    />
                  </motion.div>
                </AnimatePresence>
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent pointer-events-none" />

                {previewScene.hotspots.map((spot, i) => (
                  <button
                    key={spot.id}
                    onClick={() => setActiveSpotId(spot.id)}
                    style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                    className={cn(
                      'absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-full font-black text-xs flex items-center justify-center border-2 transition-transform',
                      activeSpot?.id === spot.id
                        ? 'scale-125 bg-cyan-400 text-black border-white'
                        : 'bg-black/80 text-white border-cyan-400 hover:scale-110'
                    )}
                    title={spot.label}
                  >
                    <span className="absolute inset-0 rounded-full border border-cyan-400 hotspot-ripple pointer-events-none" />
                    <span className="relative z-10">{i + 1}</span>
                  </button>
                ))}

                <div className="absolute bottom-0 left-0 right-0 p-6 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-cyan-300 mb-1">
                      {previewScene.era} · {previewScene.location}
                    </p>
                    <h3 className="text-xl md:text-2xl font-black text-white">{previewScene.title}</h3>
                  </div>
                  <button
                    onClick={() => openRoute('visualizer')}
                    className="px-4 py-2 rounded-lg bg-white text-black font-bold text-xs uppercase tracking-wider hover:bg-cyan-300 transition-colors"
                  >
                    Open Full Atlas
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Interactive Launch Cards */}
      <section className="relative z-10 py-20 bg-black/25">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <TeaserCard
              icon={<Eye size={28} />}
              title="Time Atlas & Studio"
              desc="Browse cached scenes free or generate custom eras with annotated hotspots & study posters."
              cta="Open Visualizer"
              onClick={() => openRoute('visualizer')}
              theme={theme}
            />
            <TeaserCard
              icon={<MessageSquare size={28} />}
              title="Comm-Link Interviews"
              desc="Interview Cleopatra, Caesar, Da Vinci, or Einstein—then export a Markdown study sheet."
              cta="Try 3 Free Questions"
              onClick={() => openRoute('talk')}
              theme={theme}
            />
            <TeaserCard
              icon={<Clock size={28} />}
              title="Interactive Timeline"
              desc="Walk from the Stone Age to the Space Age with curated galleries and fast facts."
              cta="Explore Timeline"
              onClick={() => openRoute('history')}
              theme={theme}
            />
            <TeaserCard
              icon={<Target size={28} />}
              title="Branching Missions"
              desc="Test tactical decisions in Roman, Viking, and Stone Age operations to earn XP."
              cta="Play First Mission"
              onClick={() => openRoute('mission')}
              theme={theme}
            />
          </div>
        </div>
      </section>

      {/* Simple Plan Overview */}
      <section className="relative z-10 py-20 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-5xl font-black tracking-tight mb-3">
              Free to Explore. Spend Stars for Custom Worlds.
            </h2>
            <p className="opacity-70 max-w-2xl mx-auto">
              Every scene shared in the Time Atlas is free to inspect and export. Use your shared StarVortexAI Stars in the Star Shop to unlock passes, bonus renders, and XP boosts.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <PlanCard
              name="Free Explorer"
              price="0 Stars"
              features={[
                'Unlimited Shared Time Atlas browsing',
                '5 custom Visualizer credits / month',
                'Interactive Timeline & Missions',
                '1-click Study Poster & Notes exports',
              ]}
              cta="Start Free Preview"
              onClick={() => openRoute('visualizer')}
              theme={theme}
            />
            <PlanCard
              name="Chronos Plus"
              price="120 Stars"
              highlighted
              features={[
                '100 custom Studio renders / month',
                'Interactive 3D Monuments & Roman Tactics Sandbox',
                'Roundtable Debates & Voice Read-Aloud Narration',
                'What-If Simulator + AI Flashcard & Quiz Studio',
              ]}
              cta={user ? 'Unlock in Star Shop' : 'Sign In with Passport'}
              onClick={() => openRoute('shop')}
              theme={theme}
            />
            <PlanCard
              name="Classroom Pass"
              price="300 Stars"
              features={[
                '500 Studio renders / month',
                'Full 3D ChronoLab, Tactics Sim & Source Analyzer',
                'Roundtable Debates & What-If Lab unlocked',
                'Assignment interview, quiz & poster exports',
              ]}
              cta={user ? 'Unlock in Star Shop' : 'Sign In with Passport'}
              onClick={() => openRoute('shop')}
              theme={theme}
            />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 py-10 px-8 border-t border-white/5 text-center space-y-2">
        <p className="text-[11px] uppercase tracking-[0.35em] opacity-40 font-bold">
          © 2026 Chronos · StarVortexAI Temporal Node
        </p>
        <a
          href={STARVORTEX_MAINFRAME_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[11px] uppercase tracking-[0.25em] opacity-50 hover:opacity-90 transition-opacity"
        >
          <span>Return to StarVortexAI Mainframe</span>
          <ExternalLink size={11} />
        </a>
      </footer>
    </div>
  );
};

const TeaserCard: React.FC<{
  icon: React.ReactNode;
  title: string;
  desc: string;
  cta: string;
  onClick: () => void;
  theme: string;
}> = ({ icon, title, desc, cta, onClick, theme }) => (
  <motion.button
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.2 }}
    whileHover={{ y: -6, scale: 1.02 }}
    whileTap={{ scale: 0.98 }}
    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
    onClick={onClick}
    className={cn(
      'p-7 rounded-2xl border text-left transition-colors flex flex-col gap-4 group relative overflow-hidden sheen-hover backdrop-blur-md',
      theme === 'futuristic'
        ? 'bg-black/50 border-white/10 hover:border-cyan-500/45'
        : 'bg-[#2a2018]/60 border-amber-900/30 hover:border-amber-500/45'
    )}
  >
    <div
      className={cn(
        'p-3 rounded-xl w-fit transition-transform duration-300 group-hover:scale-110',
        theme === 'futuristic' ? 'bg-cyan-500/15 text-cyan-400' : 'bg-amber-900/40 text-amber-500'
      )}
    >
      {icon}
    </div>
    <h3
      className={cn(
        'text-xl font-black leading-tight',
        theme === 'futuristic' ? 'text-white' : 'text-amber-100 font-serif'
      )}
    >
      {title}
    </h3>
    <p className="text-sm opacity-75 leading-relaxed flex-1">{desc}</p>
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider',
        theme === 'futuristic' ? 'text-cyan-400' : 'text-amber-400'
      )}
    >
      {cta} <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" />
    </span>
  </motion.button>
);

const PlanCard: React.FC<{
  name: string;
  price: string;
  features: string[];
  cta: string;
  onClick: () => void;
  highlighted?: boolean;
  theme: string;
}> = ({ name, price, features, cta, onClick, highlighted, theme }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.2 }}
    whileHover={{ y: -4 }}
    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
    className={cn(
      'p-7 rounded-2xl border flex flex-col gap-5 relative overflow-hidden sheen-hover backdrop-blur-md',
      highlighted
        ? theme === 'futuristic'
          ? 'bg-cyan-500/12 border-cyan-400/60 shadow-[0_12px_45px_rgba(6,182,212,0.16)]'
          : 'bg-amber-900/35 border-amber-500/60'
        : 'bg-black/45 border-white/10'
    )}
  >
    <div>
      <p className="text-xs font-bold uppercase tracking-widest opacity-60">{name}</p>
      <p className="text-3xl font-black mt-1 tabular-nums">{price}</p>
    </div>
    <ul className="space-y-2.5 text-sm opacity-85 flex-1">
      {features.map((f) => (
        <li key={f} className="flex items-start gap-2">
          <CheckCircle2
            size={16}
            className={cn('shrink-0 mt-0.5', theme === 'futuristic' ? 'text-cyan-400' : 'text-amber-400')}
          />
          <span>{f}</span>
        </li>
      ))}
    </ul>
    <button
      onClick={onClick}
      className={cn(
        'w-full py-3 rounded-xl text-xs font-black uppercase tracking-wider transition-colors',
        highlighted
          ? theme === 'futuristic'
            ? 'bg-cyan-500 text-black hover:bg-cyan-400'
            : 'bg-amber-600 text-white hover:bg-amber-500'
          : 'bg-white/10 text-white hover:bg-white/20'
      )}
    >
      {cta}
    </button>
  </motion.div>
);
