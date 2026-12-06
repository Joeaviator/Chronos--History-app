import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from './Layout';
import { cn } from '../lib/utils';
import { Clock, MessageSquare, Sparkles, Eye, Target, GitBranch, Star, GraduationCap, Compass } from 'lucide-react';

const PARADOX_FACTS = [
  'TIME PARADOX: Cleopatra lived closer in time to the iPhone than to the building of the Great Pyramid!',
  'SECRET: The Great Wall of China is not visible from low Earth orbit with the naked eye.',
  'MYTH: Vikings never wore horned helmets—that look was invented by 19th-century opera designers!',
  'ANOMALY: Oxford University began teaching centuries before the Aztec Empire was founded!',
];

export const Home: React.FC = () => {
  const { theme, setMode, starWallet, user } = useApp();
  const [eggFact, setEggFact] = useState<string | null>(null);
  const [pulseKey, setPulseKey] = useState(0);

  const triggerCorePulse = () => {
    setPulseKey((k) => k + 1);
    setEggFact(PARADOX_FACTS[Math.floor(Math.random() * PARADOX_FACTS.length)]);
  };

  return (
    <div className="min-h-full flex flex-col items-center py-16 md:py-20 px-6 text-center relative overflow-x-hidden">
      {/* 3D Astrolabe Temporal Gyroscope Centerpiece */}
      <motion.div
        initial={{ scale: 0.7, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        className="relative mb-10 flex items-center justify-center w-80 h-80 md:w-96 md:h-96"
      >
        {/* Outer Glowing Aura */}
        <motion.div
          animate={{ scale: [1, 1.12, 1], opacity: [0.3, 0.55, 0.3] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
          className={cn(
            'absolute inset-4 rounded-full blur-3xl pointer-events-none',
            theme === 'futuristic' ? 'bg-cyan-500/25' : 'bg-amber-600/25'
          )}
        />

        {/* Click Shockwave Ring */}
        <AnimatePresence>
          {pulseKey > 0 && (
            <motion.div
              key={pulseKey}
              initial={{ scale: 0.65, opacity: 0.9 }}
              animate={{ scale: 1.9, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
              className={cn(
                'absolute inset-6 rounded-full border-2 pointer-events-none',
                theme === 'futuristic' ? 'border-cyan-400' : 'border-amber-400'
              )}
            />
          )}
        </AnimatePresence>

        {/* Precision Counter-Rotating Astrolabe SVG */}
        <motion.svg
          viewBox="0 0 400 400"
          className={cn(
            'absolute inset-0 w-full h-full pointer-events-none',
            theme === 'futuristic' ? 'text-cyan-400' : 'text-amber-400'
          )}
          animate={{ rotate: 360 }}
          transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
        >
          <circle
            cx="200"
            cy="200"
            r="188"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeDasharray="4 10"
            opacity="0.45"
          />
          <circle
            cx="200"
            cy="200"
            r="168"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="42 18 10 18"
            opacity="0.65"
          />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const r1 = deg % 90 === 0 ? 156 : 162;
            const r2 = 176;
            return (
              <line
                key={deg}
                x1={200 + Math.cos(rad) * r1}
                y1={200 + Math.sin(rad) * r1}
                x2={200 + Math.cos(rad) * r2}
                y2={200 + Math.sin(rad) * r2}
                stroke="currentColor"
                strokeWidth={deg % 90 === 0 ? '2' : '1'}
                opacity="0.7"
              />
            );
          })}
        </motion.svg>

        {/* Inner Elliptical Gimbal Ring */}
        <motion.svg
          viewBox="0 0 400 400"
          className={cn(
            'absolute inset-0 w-full h-full pointer-events-none',
            theme === 'futuristic' ? 'text-purple-400' : 'text-amber-500'
          )}
          animate={{ rotate: -360 }}
          transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
        >
          <ellipse
            cx="200"
            cy="200"
            rx="150"
            ry="118"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeDasharray="8 6"
            opacity="0.55"
          />
          <circle cx="350" cy="200" r="5" fill="currentColor" />
          <circle cx="50" cy="200" r="4" fill="currentColor" opacity="0.7" />
        </motion.svg>

        {/* Orbiting Temporal Nodes */}
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            animate={{ rotate: i % 2 === 0 ? 360 : -360 }}
            transition={{ duration: 9 + i * 4, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-2 pointer-events-none"
          >
            <div
              className={cn(
                'w-3.5 h-3.5 rounded-full absolute shadow-lg',
                theme === 'futuristic'
                  ? 'bg-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.9)]'
                  : 'bg-amber-400 shadow-[0_0_16px_rgba(245,158,11,0.9)]'
              )}
              style={{
                top: i === 0 ? '4%' : i === 1 ? '50%' : '88%',
                left: i === 0 ? '50%' : i === 1 ? '2%' : '65%',
              }}
            />
          </motion.div>
        ))}

        {/* Interactive Core Iris */}
        <motion.button
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.94 }}
          onClick={triggerCorePulse}
          aria-label="Inspect temporal paradox fact"
          className={cn(
            'w-48 h-48 md:w-56 md:h-56 rounded-full flex items-center justify-center relative z-10 cursor-pointer transition-shadow duration-500 border-2',
            theme === 'futuristic'
              ? 'bg-black/75 backdrop-blur-xl border-cyan-400/60 shadow-[0_0_45px_rgba(6,182,212,0.3)] hover:shadow-[0_0_65px_rgba(6,182,212,0.55)]'
              : 'bg-[#1a140e]/85 backdrop-blur-xl border-amber-500/60 shadow-[0_0_45px_rgba(217,119,6,0.3)] hover:shadow-[0_0_65px_rgba(217,119,6,0.55)]'
          )}
        >
          <div
            className={cn(
              'absolute inset-3 rounded-full border border-dashed opacity-40',
              theme === 'futuristic' ? 'border-cyan-300' : 'border-amber-300'
            )}
          />
          <motion.div
            animate={{ scale: [1, 1.12, 1], rotate: [0, 8, -8, 0] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
          >
            <Sparkles
              size={58}
              className={theme === 'futuristic' ? 'text-cyan-300' : 'text-amber-400'}
            />
          </motion.div>
        </motion.button>
      </motion.div>

      <div className="relative z-10 w-full max-w-6xl mx-auto">
        <motion.h2
          initial={{ y: 24, opacity: 0, filter: 'blur(6px)' }}
          animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
          transition={{ duration: 0.7, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          className={cn(
            'text-5xl md:text-7xl font-black mb-5 tracking-tighter',
            theme === 'futuristic' ? 'text-white' : 'text-amber-100 font-serif italic'
          )}
        >
          {theme === 'futuristic' ? 'The Human Story, Reimagined.' : 'The Sands of Time Await...'}
        </motion.h2>

        <motion.p
          initial={{ y: 18, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.7, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className={cn(
            'max-w-2xl text-lg md:text-xl mb-12 mx-auto leading-relaxed',
            theme === 'futuristic' ? 'text-cyan-100/80' : 'text-amber-200/75 italic'
          )}
        >
          {theme === 'futuristic'
            ? 'Travel through time to meet the people who shaped our world. Walk their streets, hear their voices, and export study cards in seconds.'
            : 'Listen closely to the whispers of the ancients. The stone remembers what the wind has forgotten.'}
        </motion.p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 w-full mb-16">
          <ModeCard
            index={0}
            title="Timeline"
            desc="Walk pivotal eras from the Stone Age to the Space Age."
            onClick={() => setMode('history')}
            icon={<Clock size={28} />}
          />
          <ModeCard
            index={1}
            title="Visualizer"
            desc="Browse the free Time Atlas or generate custom historical scenes."
            onClick={() => setMode('visualizer')}
            icon={<Eye size={28} />}
          />
          <ModeCard
            index={2}
            title="Missions"
            desc="Make branching historical decisions and earn XP across eras."
            onClick={() => setMode('mission')}
            icon={<Target size={28} />}
          />
          <ModeCard
            index={3}
            title="Comm-Link"
            desc="Interview history's greatest minds or host a Pro Roundtable debate."
            onClick={() => setMode('talk')}
            onEasterEgg={() =>
              setEggFact(
                'HIDDEN ARCHIVE UNLOCKED: In 1923, archaeologists found a 3,000-year-old jar of honey in an Egyptian tomb—and it was still edible!'
              )
            }
            icon={<MessageSquare size={28} />}
          />
          <ModeCard
            index={4}
            title="What-If Lab"
            desc="Simulate alternate history branches & cause-effect timelines (Pro)."
            onClick={() => setMode('whatif')}
            icon={<GitBranch size={28} />}
          />
          <ModeCard
            index={5}
            title="ChronoLab 3D & Study"
            desc="Take 3D Virtual Tours & split open the Colosseum, Aqueduct & Taj Mahal, command Roman formations, plus AI decks (Pro)."
            onClick={() => setMode('scholar')}
            icon={<GraduationCap size={28} />}
          />
          <ModeCard
            index={6}
            title="World War II Archive"
            desc="Explore the 1939–1945 interactive world map, 29 battle monographs, 3D trenches & bunkers, 32 historical aircraft, ships & tanks."
            onClick={() => setMode('wwii')}
            icon={<Compass size={28} />}
          />
        </div>

        <motion.button
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.65 }}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.99 }}
          onClick={() => setMode('shop')}
          className={cn(
            'mx-auto px-6 py-4 rounded-2xl border flex flex-wrap items-center justify-center gap-4 text-left transition-colors',
            theme === 'futuristic'
              ? 'bg-amber-500/10 border-amber-400/35 hover:bg-amber-500/20 text-amber-100'
              : 'bg-amber-900/25 border-amber-600/40 hover:bg-amber-900/40 text-amber-100'
          )}
        >
          <Star size={20} className="fill-amber-400 text-amber-400 shrink-0" />
          <div className="text-sm">
            <span className="font-black uppercase tracking-wider text-amber-300">
              Chronos Star Shop
            </span>
            <span className="opacity-80 ml-2">
              {user
                ? `Spend your ${starWallet.stars.toLocaleString()} Stars on Pro Passes, Bonus Studio Renders & 2× XP Surges`
                : 'Sign in with Passport to spend shared StarVortexAI Stars on boosts & Pro Passes'}
            </span>
          </div>
        </motion.button>
      </div>

      <AnimatePresence>
        {eggFact && (
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.94 }}
            transition={{ type: 'spring', damping: 20, stiffness: 260 }}
            className={cn(
              'fixed bottom-8 right-8 z-50 max-w-sm p-5 rounded-2xl border backdrop-blur-xl shadow-2xl text-left flex flex-col gap-3',
              theme === 'futuristic'
                ? 'bg-black/90 border-cyan-500/40 text-cyan-100'
                : 'bg-[#1a140e]/95 border-amber-500/40 text-amber-100'
            )}
          >
            <p className="text-xs leading-relaxed font-medium">{eggFact}</p>
            <button
              onClick={() => setEggFact(null)}
              className="self-end text-[10px] font-bold uppercase tracking-widest opacity-70 hover:opacity-100"
            >
              Dismiss
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const ModeCard: React.FC<{
  index: number;
  title: string;
  desc: string;
  onClick: () => void;
  onEasterEgg?: () => void;
  icon: React.ReactNode;
}> = ({ index, title, desc, onClick, onEasterEgg, icon }) => {
  const { theme } = useApp();
  return (
    <motion.button
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.35 + index * 0.08, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ scale: 1.03, y: -6 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={cn(
        'p-7 text-left transition-colors duration-300 group relative overflow-hidden rounded-[28px] sheen-hover flex flex-col',
        theme === 'futuristic'
          ? 'hologram-panel hover:bg-cyan-500/10 hover:border-cyan-400/50'
          : 'temple-panel hover:bg-amber-900/20 hover:border-amber-500/50'
      )}
    >
      <div className="absolute -top-2 -right-2 p-4 opacity-10 group-hover:opacity-25 group-hover:rotate-6 transition-all duration-500 pointer-events-none">
        {React.cloneElement(icon as React.ReactElement<{ size?: number }>, { size: 100 })}
      </div>

      <div
        className={cn(
          'mb-5 p-3.5 rounded-2xl w-fit relative z-10 transition-transform duration-300 group-hover:scale-110',
          theme === 'futuristic'
            ? 'bg-cyan-500/20 text-cyan-300 neon-glow'
            : 'bg-amber-800/30 text-amber-400 torch-glow'
        )}
      >
        {icon}
      </div>

      <h3
        className={cn(
          'text-2xl font-black mb-2.5 relative z-10',
          theme === 'futuristic' ? 'text-white' : 'text-amber-100 font-serif'
        )}
      >
        {title}
      </h3>

      <p
        className={cn(
          'text-sm leading-relaxed relative z-10',
          theme === 'futuristic' ? 'text-cyan-100/70' : 'text-amber-200/75'
        )}
      >
        {desc}
      </p>

      {onEasterEgg && (
        <div
          className="absolute bottom-0 right-0 w-10 h-10 cursor-help opacity-0 group-hover:opacity-100"
          onClick={(e) => {
            e.stopPropagation();
            onEasterEgg();
          }}
        />
      )}
    </motion.button>
  );
};
