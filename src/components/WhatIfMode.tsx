import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  GitBranch,
  Sparkles,
  Lock,
  LogIn,
  Crown,
  BookOpen,
  Compass,
  Clock,
  ArrowRight,
  Copy,
  Check,
  Download,
  RotateCcw,
  Loader2,
  AlertTriangle,
  History,
} from 'lucide-react';
import { useApp } from './Layout';
import { cn } from '../lib/utils';
import { PLAN_LIMITS } from '../services/atlasService';
import { grantGrindOSXp } from '../services/ecosystemService';
import { generateWhatIfSimulation } from '../services/gemini';
import { buildWhatIfMarkdown, downloadWhatIfMarkdown } from '../lib/exportStudyCard';
import { WhatIfScenario } from '../types';

const ERA_OPTIONS = [
  'World History',
  'Ancient Civilizations',
  'Classical Era',
  'Medieval Era',
  'Renaissance',
  'Industrial Revolution',
  'Modern & Space Age',
];

const CURATED_PREMISES = [
  {
    era: 'Ancient Civilizations',
    premise: 'What if the Library of Alexandria never burned and stayed open for another 500 years?',
  },
  {
    era: 'Classical Era',
    premise: 'What if Hannibal marched directly on Rome right after winning the Battle of Cannae in 216 BCE?',
  },
  {
    era: 'Medieval Era',
    premise: 'What if movable-type printing spread across Europe 300 years before Gutenberg?',
  },
  {
    era: 'Renaissance',
    premise: "What if Ming admiral Zheng He's treasure fleets crossed the Pacific in the 1420s?",
  },
  {
    era: 'Industrial Revolution',
    premise: 'What if Ada Lovelace and Charles Babbage completed a working Analytical Engine in 1848?',
  },
  {
    era: 'Modern & Space Age',
    premise: 'What if the Underground Railroad network helped shape federal reconstruction policy in 1865?',
  },
];

export const WhatIfMode: React.FC = () => {
  const { theme, user, login, hasProAccess, activePlan, isTester, setMode } = useApp();

  const [selectedEra, setSelectedEra] = useState<string>('World History');
  const [premiseInput, setPremiseInput] = useState('');
  const [branchHistory, setBranchHistory] = useState<WhatIfScenario[]>([]);
  const [isSimulating, setIsSimulating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const currentScenario = branchHistory.length > 0 ? branchHistory[branchHistory.length - 1] : null;

  const runSimulation = async (
    premiseText: string,
    eraOverride?: string,
    asFollowUp = false
  ) => {
    const clean = premiseText.trim();
    if (!clean || isSimulating || !hasProAccess) return;

    const targetEra = eraOverride || selectedEra;
    if (eraOverride) setSelectedEra(eraOverride);

    setIsSimulating(true);
    setErrorMsg(null);

    try {
      const scenario = await generateWhatIfSimulation({
        era: targetEra,
        premise: clean,
        previousScenario:
          asFollowUp && currentScenario
            ? {
                title: currentScenario.title,
                era: currentScenario.era,
                alternateOutcomeSummary: currentScenario.alternateOutcomeSummary,
              }
            : null,
        followUpDecision: asFollowUp ? clean : '',
      });

      setBranchHistory((prev) => (asFollowUp ? [...prev, scenario] : [scenario]));
      if (!asFollowUp) {
        setPremiseInput(clean);
      }
      grantGrindOSXp({
        category: 'knowledge',
        baseXp: 35,
        label: `What-If Forecast: ${scenario.title}`,
      }).catch(() => {});
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to simulate this alternate timeline right now.');
    } finally {
      setIsSimulating(false);
    }
  };

  const handleCopyMarkdown = async () => {
    if (!currentScenario) return;
    const md = buildWhatIfMarkdown(currentScenario);
    try {
      await navigator.clipboard.writeText(md);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      downloadWhatIfMarkdown(currentScenario);
    }
  };

  if (!hasProAccess) {
    return (
      <div className="max-w-5xl mx-auto p-6 md:p-10 pb-28">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className={cn(
            'rounded-[36px] border p-8 md:p-12 relative overflow-hidden shadow-2xl',
            theme === 'futuristic'
              ? 'bg-black/65 border-cyan-500/30 backdrop-blur-xl'
              : 'bg-[#1a140e]/90 border-amber-700/40 backdrop-blur-xl'
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  'p-3 rounded-2xl',
                  theme === 'futuristic' ? 'bg-cyan-500/15 text-cyan-400' : 'bg-amber-600/20 text-amber-400'
                )}
              >
                <GitBranch size={28} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-2xl md:text-4xl font-black tracking-tight">
                    What-If Alternate History Simulator
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[10px] font-black uppercase tracking-widest">
                    PRO
                  </span>
                </div>
                <p className="text-sm opacity-70 mt-1">
                  Change one historical turning point and watch cause-and-effect ripple across centuries.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            {[
              {
                title: 'Real vs. Alternate Split',
                desc: 'Side-by-side comparison showing what actually happened vs. the simulated timeline branch.',
              },
              {
                title: '3-Stage Ripple Chronicle',
                desc: 'Trace immediate fallout, +50 year cultural shifts, and modern-day consequences.',
              },
              {
                title: 'Branch & Study Exports',
                desc: 'Click interactive follow-up decisions and download clean Markdown notes for reports.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="p-5 rounded-2xl border border-white/10 bg-white/5 space-y-2"
              >
                <p className="text-xs font-black uppercase tracking-wider text-amber-300">{item.title}</p>
                <p className="text-xs opacity-75 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <div
            className={cn(
              'p-6 rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-5',
              theme === 'futuristic'
                ? 'bg-cyan-500/10 border-cyan-500/30'
                : 'bg-amber-900/25 border-amber-600/40'
            )}
          >
            <div className="flex items-start gap-3">
              <Lock size={22} className="text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-black text-sm uppercase tracking-wider">
                  {user
                    ? `Current Plan: ${PLAN_LIMITS[activePlan].label} (${PLAN_LIMITS[activePlan].priceLabel})`
                    : `Chronos Plus (${PLAN_LIMITS.plus.priceLabel}) or Classroom Pass (${PLAN_LIMITS.classroom.priceLabel}) Feature`}
                </p>
                <p className="text-xs opacity-80 leading-relaxed">
                  {isTester
                    ? 'Tester Pass detected! Switch to "Plus" or "Class" in the Tester Pass bar at the top-right to unlock and test What-If Simulator.'
                    : user
                      ? `Spend your shared StarVortexAI Stars in the Star Shop to unlock Chronos Plus (${PLAN_LIMITS.plus.priceLabel}) or Classroom Pass (${PLAN_LIMITS.classroom.priceLabel}).`
                      : `Sign in with StarVortex Passport and spend shared StarVortexAI Stars (${PLAN_LIMITS.plus.priceLabel} / ${PLAN_LIMITS.classroom.priceLabel}) to unlock the What-If Simulator.`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {!user ? (
                <button
                  onClick={login}
                  className={cn(
                    'px-5 py-3 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2',
                    theme === 'futuristic' ? 'bg-cyan-500 text-black' : 'bg-amber-600 text-white'
                  )}
                >
                  <LogIn size={15} />
                  <span>Login with Passport</span>
                </button>
              ) : (
                <>
                  <button
                    onClick={() => setMode('shop')}
                    className={cn(
                      'px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-colors',
                      theme === 'futuristic'
                        ? 'bg-cyan-500 text-black hover:bg-cyan-400'
                        : 'bg-amber-600 text-white hover:bg-amber-500'
                    )}
                  >
                    <Sparkles size={14} />
                    <span>Open Star Shop</span>
                  </button>
                  <button
                    onClick={() => setMode('visualizer')}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-white/10 hover:bg-white/15"
                  >
                    Explore Free Time Atlas
                  </button>
                </>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6 md:p-8 flex flex-col gap-6 pb-28">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div
            className={cn(
              'p-3 rounded-2xl',
              theme === 'futuristic' ? 'bg-cyan-500/15 text-cyan-400' : 'bg-amber-600/20 text-amber-400'
            )}
          >
            <GitBranch size={26} />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h2
                className={cn(
                  'text-2xl md:text-3xl font-black tracking-tight uppercase',
                  theme === 'ancient' ? 'text-amber-100 font-serif' : 'text-white'
                )}
              >
                What-If Simulator
              </h2>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[10px] font-black uppercase tracking-widest flex items-center gap-1">
                <Crown size={11} />
                PRO UNLOCKED
              </span>
            </div>
            <p className="text-xs md:text-sm opacity-70">
              Test historical turning points and trace logical cause-and-effect branches.
            </p>
          </div>
        </div>

        {currentScenario && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleCopyMarkdown}
              className="px-3.5 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-bold flex items-center gap-1.5"
            >
              {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
              <span>{copied ? 'Copied' : 'Copy Notes'}</span>
            </button>
            <button
              onClick={() => downloadWhatIfMarkdown(currentScenario)}
              className={cn(
                'px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5',
                theme === 'futuristic'
                  ? 'bg-cyan-500 text-black hover:bg-cyan-400'
                  : 'bg-amber-600 text-white hover:bg-amber-500'
              )}
            >
              <Download size={14} />
              <span>Export .MD</span>
            </button>
            <button
              onClick={() => setBranchHistory([])}
              className="px-3.5 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-bold flex items-center gap-1.5"
            >
              <RotateCcw size={14} />
              <span>Reset</span>
            </button>
          </div>
        )}
      </div>

      {/* Control Deck */}
      <div
        className={cn(
          'p-6 rounded-3xl border flex flex-col gap-5',
          theme === 'futuristic'
            ? 'bg-black/50 border-cyan-500/20 backdrop-blur-xl'
            : 'bg-[#1a140e]/80 border-amber-900/40 backdrop-blur-xl'
        )}
      >
        <div className="flex flex-wrap gap-2">
          {ERA_OPTIONS.map((era) => (
            <button
              key={era}
              onClick={() => setSelectedEra(era)}
              className={cn(
                'px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all',
                selectedEra === era
                  ? theme === 'futuristic'
                    ? 'bg-cyan-500 text-black shadow'
                    : 'bg-amber-600 text-white shadow'
                  : 'bg-white/5 text-white/70 hover:bg-white/10 hover:text-white'
              )}
            >
              {era}
            </button>
          ))}
        </div>

        <div className="flex flex-col md:flex-row gap-3">
          <input
            type="text"
            value={premiseInput}
            onChange={(e) => setPremiseInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && runSimulation(premiseInput)}
            placeholder="What if... (e.g., What if the Library of Alexandria never burned?)"
            className={cn(
              'flex-1 px-5 py-4 rounded-2xl border text-sm md:text-base outline-none transition-all',
              theme === 'futuristic'
                ? 'bg-black/70 border-cyan-500/30 text-white focus:border-cyan-400'
                : 'bg-black/40 border-amber-800/40 text-amber-50 focus:border-amber-500'
            )}
          />
          <button
            onClick={() => runSimulation(premiseInput)}
            disabled={isSimulating || !premiseInput.trim()}
            className={cn(
              'px-6 py-4 rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all shrink-0',
              theme === 'futuristic'
                ? 'bg-cyan-500 text-black hover:bg-cyan-400'
                : 'bg-amber-600 text-white hover:bg-amber-500',
              (isSimulating || !premiseInput.trim()) && 'opacity-50 cursor-not-allowed'
            )}
          >
            {isSimulating ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
            <span>{isSimulating ? 'Simulating...' : 'Simulate Branch'}</span>
          </button>
        </div>

        {/* Curated Student Presets */}
        <div className="space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-widest opacity-55">
            Student Turn-Point Starters
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {CURATED_PREMISES.map((item, idx) => (
              <button
                key={idx}
                disabled={isSimulating}
                onClick={() => runSimulation(item.premise, item.era, false)}
                className={cn(
                  'p-3 rounded-xl border text-left transition-all flex flex-col gap-1',
                  theme === 'futuristic'
                    ? 'bg-white/5 border-white/10 hover:border-cyan-400/50 hover:bg-cyan-500/10'
                    : 'bg-black/30 border-amber-900/30 hover:border-amber-600/50 hover:bg-amber-900/20'
                )}
              >
                <span className="text-[10px] font-bold uppercase tracking-wider opacity-55">{item.era}</span>
                <span className="text-xs font-medium leading-snug">{item.premise}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl border border-red-500/40 bg-red-950/60 text-red-200 text-sm flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AlertTriangle size={18} className="text-red-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button onClick={() => setErrorMsg(null)} className="text-xs font-bold uppercase opacity-75 hover:opacity-100">
            Dismiss
          </button>
        </div>
      )}

      {/* Simulation Output */}
      <AnimatePresence mode="wait">
        {isSimulating && (
          <motion.div
            key="sim-loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="min-h-[320px] rounded-3xl border border-white/10 bg-black/50 flex flex-col items-center justify-center gap-4 p-10 text-center"
          >
            <Loader2 size={42} className="animate-spin text-cyan-400" />
            <h3 className="text-xl font-black uppercase tracking-tight">Computing Historical Ripples...</h3>
            <p className="text-sm opacity-70 max-w-md">
              Weighing alliances, technology shifts, and long-term cultural outcomes against real records.
            </p>
          </motion.div>
        )}

        {!isSimulating && currentScenario && (
          <motion.div
            key={`${currentScenario.title}-${branchHistory.length}`}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col gap-6"
          >
            {/* Branch Breadcrumbs */}
            {branchHistory.length > 1 && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="opacity-55 font-bold uppercase tracking-wider">Timeline Depth:</span>
                {branchHistory.map((b, i) => (
                  <button
                    key={i}
                    onClick={() => setBranchHistory(branchHistory.slice(0, i + 1))}
                    className={cn(
                      'px-3 py-1 rounded-lg border font-bold transition-all',
                      i === branchHistory.length - 1
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                        : 'bg-white/5 border-white/10 opacity-70 hover:opacity-100'
                    )}
                  >
                    #{i + 1}: {b.title.slice(0, 28)}
                    {b.title.length > 28 ? '...' : ''}
                  </button>
                ))}
              </div>
            )}

            {/* Divergence Hero Card */}
            <div
              className={cn(
                'p-7 rounded-3xl border shadow-2xl space-y-3',
                theme === 'futuristic'
                  ? 'bg-gradient-to-br from-cyan-500/12 via-black/70 to-purple-500/10 border-cyan-500/35'
                  : 'bg-gradient-to-br from-amber-800/25 via-[#1a140e]/90 to-amber-950/70 border-amber-600/40'
              )}
            >
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-widest">
                <span className="px-2.5 py-1 rounded-lg bg-white/10">{currentScenario.era}</span>
                <span className="px-2.5 py-1 rounded-lg bg-amber-400/15 text-amber-300">
                  Divergence Depth #{branchHistory.length}
                </span>
              </div>
              <h3 className="text-2xl md:text-4xl font-black tracking-tight">{currentScenario.title}</h3>
              <div className="p-4 rounded-2xl bg-black/45 border border-white/10 flex items-start gap-3">
                <Compass size={18} className="text-cyan-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-widest opacity-60 mb-1">
                    Point of Divergence
                  </p>
                  <p className="text-sm leading-relaxed">{currentScenario.pointOfDivergence}</p>
                </div>
              </div>
            </div>

            {/* Real vs Alternate Comparison */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 rounded-3xl border border-white/15 bg-black/45 space-y-3">
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-emerald-300">
                  <History size={16} />
                  <span>Real History (Baseline)</span>
                </div>
                <p className="text-sm leading-relaxed opacity-90">{currentScenario.realHistorySummary}</p>
              </div>

              <div
                className={cn(
                  'p-6 rounded-3xl border space-y-3',
                  theme === 'futuristic'
                    ? 'bg-cyan-500/10 border-cyan-500/35'
                    : 'bg-amber-600/15 border-amber-500/40'
                )}
              >
                <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-cyan-300">
                  <GitBranch size={16} />
                  <span>Alternate Branch (Simulated)</span>
                </div>
                <p className="text-sm leading-relaxed opacity-95">{currentScenario.alternateOutcomeSummary}</p>
              </div>
            </div>

            {/* 3-Stage Ripple Timeline */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {currentScenario.timelineStages.map((stage, idx) => (
                <div
                  key={idx}
                  className="p-6 rounded-3xl border border-white/10 bg-black/50 flex flex-col gap-3 relative"
                >
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-lg bg-white/10 text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5">
                      <Clock size={12} />
                      {stage.timeframe}
                    </span>
                    <span className="text-xs font-black opacity-35">0{idx + 1}</span>
                  </div>
                  <h4 className="text-lg font-black leading-tight">{stage.headline}</h4>
                  <p className="text-xs md:text-sm opacity-80 leading-relaxed">{stage.detail}</p>
                </div>
              ))}
            </div>

            {/* Verified Study Fact */}
            <div className="p-5 rounded-2xl border border-emerald-500/30 bg-emerald-950/30 flex items-start gap-3">
              <BookOpen size={18} className="text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-emerald-300 mb-1">
                  Verified Real-History Study Takeaway
                </p>
                <p className="text-sm opacity-90 leading-relaxed">{currentScenario.keyHistoricalFact}</p>
              </div>
            </div>

            {/* Follow-up Interactive Ripples */}
            {currentScenario.nextWhatIfPrompts.length > 0 && (
              <div className="p-6 rounded-3xl border border-white/10 bg-black/40 space-y-3">
                <p className="text-xs font-black uppercase tracking-widest opacity-70">
                  Push This Timeline Deeper (Click Next Ripple)
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {currentScenario.nextWhatIfPrompts.map((promptText, idx) => (
                    <button
                      key={idx}
                      disabled={isSimulating}
                      onClick={() => runSimulation(promptText, currentScenario.era, true)}
                      className={cn(
                        'p-4 rounded-2xl border text-left text-xs font-bold transition-all flex items-start justify-between gap-2 group',
                        theme === 'futuristic'
                          ? 'bg-cyan-500/10 border-cyan-500/30 hover:bg-cyan-500/20 text-cyan-100'
                          : 'bg-amber-900/25 border-amber-700/40 hover:bg-amber-900/45 text-amber-100'
                      )}
                    >
                      <span className="leading-snug">{promptText}</span>
                      <ArrowRight
                        size={15}
                        className="shrink-0 mt-0.5 group-hover:translate-x-1 transition-transform"
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
