import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  GraduationCap,
  Lock,
  LogIn,
  Sparkles,
  Layers,
  CheckCircle2,
  XCircle,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Download,
  Loader2,
  AlertTriangle,
  FileSearch,
  BookOpen,
  Trophy,
  PenTool,
  Cuboid,
  Shield,
} from 'lucide-react';
import { useApp } from './Layout';
import { cn } from '../lib/utils';
import { ERAS } from '../constants';
import { PLAN_LIMITS } from '../services/atlasService';
import { grantGrindOSXp } from '../services/ecosystemService';
import { generateScholarStudyPack, analyzePrimarySource } from '../services/gemini';
import {
  buildScholarPackMarkdown,
  downloadScholarPackMarkdown,
  buildSourceAnalysisMarkdown,
  downloadSourceAnalysisMarkdown,
} from '../lib/exportStudyCard';
import { Colosseum3DViewer } from './interactive/Colosseum3DViewer';
import { RomanTacticsSandbox } from './interactive/RomanTacticsSandbox';
import { db, doc, setDoc, increment } from '../firebase';
import { PrimarySourceAnalysis, ScholarStudyPack } from '../types';

type ScholarTab = '3d' | 'tactics' | 'pack' | 'source';

const DIFFICULTIES = ['Middle School', 'High School / AP', 'University Prep'] as const;

const QUICK_TOPICS = [
  { era: 'Ancient Civilizations', topic: 'The Silk Road Trade & Cultural Exchange' },
  { era: 'Ancient Civilizations', topic: 'Queen Esther & Persian Diplomacy' },
  { era: 'Medieval Era', topic: 'The Magna Carta & Limits on Royal Power' },
  { era: 'Industrial Revolution', topic: 'Steam Power, Factories & Urbanization' },
  { era: 'Modern Era', topic: 'Apollo 11 Spaceflight & Guidance Computing' },
];

const SAMPLE_SOURCES = [
  {
    titleHint: 'Magna Carta (1215), Clause 39',
    text: 'No free man shall be seized or imprisoned, or stripped of his rights or possessions, or outlawed or exiled, or deprived of his standing in any other way, nor will we proceed with force against him, or send others to do so, except by the lawful judgment of his equals or by the law of the land.',
  },
  {
    titleHint: 'Code of Hammurabi (c. 1750 BCE)',
    text: 'If a builder builds a house for someone and does not construct it properly, and the house which he built falls in and kills its owner, then that builder shall be put to death.',
  },
  {
    titleHint: 'Gettysburg Address (1863)',
    text: 'Four score and seven years ago our fathers brought forth on this continent, a new nation, conceived in Liberty, and dedicated to the proposition that all men are created equal.',
  },
  {
    titleHint: 'Common Myth Fact-Check: Viking Helmets',
    text: 'Historical claim to check: Norse Viking warriors routinely wore heavy iron helmets adorned with large bull horns into battle during raids across Europe.',
  },
];

export const ScholarMode: React.FC = () => {
  const {
    theme,
    user,
    login,
    hasProAccess,
    activePlan,
    isTester,
    setMode,
    preferredStudyContext,
    setPreferredStudyContext,
  } = useApp();

  const [tab, setTab] = useState<ScholarTab>('3d');

  // Study Pack state
  const [topic, setTopic] = useState(QUICK_TOPICS[0].topic);
  const [era, setEra] = useState(QUICK_TOPICS[0].era);
  const [difficulty, setDifficulty] = useState<string>('High School / AP');
  const [pack, setPack] = useState<ScholarStudyPack | null>(null);
  const [isGeneratingPack, setIsGeneratingPack] = useState(false);
  const [packError, setPackError] = useState<string | null>(null);
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [masteredIds, setMasteredIds] = useState<Set<string>>(new Set());
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizAwarded, setQuizAwarded] = useState(false);
  const [copiedPack, setCopiedPack] = useState(false);

  // Source Analyzer state
  const [titleHint, setTitleHint] = useState('');
  const [sourceText, setSourceText] = useState('');
  const [analysis, setAnalysis] = useState<PrimarySourceAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [sourceError, setSourceError] = useState<string | null>(null);
  const [copiedAnalysis, setCopiedAnalysis] = useState(false);

  const runStudyPackGeneration = useCallback(
    async (opts: { topic: string; era: string; difficulty: string; conversationContext?: string }) => {
      if (!opts.topic.trim() || !hasProAccess) return;
      setIsGeneratingPack(true);
      setPackError(null);
      try {
        const result = await generateScholarStudyPack(opts);
        setPack(result);
        setCardIndex(0);
        setIsFlipped(false);
        setMasteredIds(new Set());
        setQuizAnswers({});
        setQuizAwarded(false);

        if (user) {
          grantGrindOSXp({
            category: 'knowledge',
            baseXp: 40,
            label: `Scholar Study Pack: ${result.topic}`,
          }).catch(() => {});
        }
      } catch (err) {
        setPackError(err instanceof Error ? err.message : 'Unable to generate study pack right now.');
      } finally {
        setIsGeneratingPack(false);
      }
    },
    [hasProAccess, user]
  );

  // Auto-load study context pushed from Comm-Link, Timeline, or Visualizer
  useEffect(() => {
    if (!preferredStudyContext) return;
    const nextTopic = preferredStudyContext.topic;
    const nextEra = preferredStudyContext.era || 'World History';
    const convCtx = preferredStudyContext.conversationContext;
    setTab('pack');
    setTopic(nextTopic);
    setEra(nextEra);
    setPreferredStudyContext(null);

    if (hasProAccess) {
      runStudyPackGeneration({
        topic: nextTopic,
        era: nextEra,
        difficulty,
        conversationContext: convCtx,
      });
    }
  }, [preferredStudyContext, setPreferredStudyContext, hasProAccess, difficulty, runStudyPackGeneration]);

  // Award XP once when all quiz questions are answered
  useEffect(() => {
    if (!pack || quizAwarded || pack.quiz.length === 0) return;
    const answeredCount = pack.quiz.filter((q) => typeof quizAnswers[q.id] === 'number').length;
    if (answeredCount !== pack.quiz.length) return;

    setQuizAwarded(true);
    const correctCount = pack.quiz.filter((q) => quizAnswers[q.id] === q.correctIndex).length;
    const earnedXp = Math.max(25, correctCount * 30);

    if (user) {
      const progressRef = doc(db, 'users', user.uid, 'progress', 'data');
      setDoc(
        progressRef,
        {
          uid: user.uid,
          totalPoints: increment(earnedXp),
        },
        { merge: true }
      ).catch(() => {});

      grantGrindOSXp({
        category: 'knowledge',
        baseXp: earnedXp,
        label: `Scholar Quiz (${correctCount}/${pack.quiz.length}): ${pack.topic}`,
      }).catch(() => {});
    }
  }, [pack, quizAnswers, quizAwarded, user]);

  const handleAnalyzeSource = async (overrideText?: string, overrideTitle?: string) => {
    const cleanText = (overrideText ?? sourceText).trim();
    const cleanTitle = (overrideTitle ?? titleHint).trim();
    if (!cleanText || isAnalyzing || !hasProAccess) return;

    setIsAnalyzing(true);
    setSourceError(null);
    try {
      const result = await analyzePrimarySource({
        sourceText: cleanText,
        titleHint: cleanTitle,
      });
      setAnalysis(result);
      if (user) {
        grantGrindOSXp({
          category: 'knowledge',
          baseXp: 35,
          label: `Source Analysis: ${result.title}`,
        }).catch(() => {});
      }
    } catch (err) {
      setSourceError(err instanceof Error ? err.message : 'Unable to analyze this source right now.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  if (!hasProAccess) {
    return (
      <div className="max-w-5xl mx-auto p-6 md:p-12 pb-28">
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
          <div className="flex flex-wrap items-center gap-4 mb-8">
            <div
              className={cn(
                'p-3.5 rounded-2xl',
                theme === 'futuristic' ? 'bg-cyan-500/15 text-cyan-400' : 'bg-amber-600/20 text-amber-400'
              )}
            >
              <GraduationCap size={30} />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-2xl md:text-4xl font-black tracking-tight">
                  ChronoLab 3D &amp; Study Studio
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[10px] font-black uppercase tracking-widest">
                  PRO
                </span>
              </div>
              <p className="text-sm opacity-75 mt-1">
                Explore interactive 3D architectural cutaways, command Roman siege formations in real time, and generate AI study decks.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            {[
              {
                title: 'Interactive 3D Monument Explorer',
                desc: 'Orbit, split open, walk through, and take 3D Virtual Tours of the Roman Colosseum, Pont du Gard Aqueduct, and Taj Mahal.',
              },
              {
                title: 'Playable Roman Siege Sandbox',
                desc: 'Command a live Roman cohort—switch Testudo, Shield Wall, & Wedge formations and throw Pilum volleys against Gallic waves.',
              },
              {
                title: 'AI Decks & Primary Source Lab',
                desc: 'Generate flashcards, graded quizzes, DBQ prompts, and primary-source bias checks from any topic or Comm-Link interview.',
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
                    ? 'Tester Pass detected! Switch to "Plus" or "Class" in the Tester Pass bar at the top-right to unlock and test Scholar Studio.'
                    : user
                      ? `Spend your shared StarVortexAI Stars in the Star Shop to unlock Chronos Plus (${PLAN_LIMITS.plus.priceLabel}) or Classroom Pass (${PLAN_LIMITS.classroom.priceLabel}).`
                      : `Sign in with StarVortex Passport and spend shared StarVortexAI Stars (${PLAN_LIMITS.plus.priceLabel} / ${PLAN_LIMITS.classroom.priceLabel}) to unlock Scholar Studio.`}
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
                    onClick={() => setMode('mission')}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider bg-white/10 hover:bg-white/15"
                  >
                    Play Free Missions
                  </button>
                </>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  const activeCard = pack?.flashcards[cardIndex] || null;
  const quizAnsweredCount = pack
    ? pack.quiz.filter((q) => typeof quizAnswers[q.id] === 'number').length
    : 0;
  const quizCorrectCount = pack
    ? pack.quiz.filter((q) => quizAnswers[q.id] === q.correctIndex).length
    : 0;

  return (
    <div className="max-w-7xl mx-auto p-6 md:p-8 pb-28 space-y-6">
      {/* Header + Sub-Tab Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div
            className={cn(
              'p-3 rounded-2xl',
              theme === 'futuristic' ? 'bg-cyan-500/15 text-cyan-400' : 'bg-amber-600/20 text-amber-400'
            )}
          >
            <GraduationCap size={26} />
          </div>
          <div>
            <div className="flex items-center gap-2.5">
              <h2
                className={cn(
                  'text-2xl md:text-3xl font-black tracking-tight',
                  theme === 'ancient' ? 'font-serif text-amber-100' : 'text-white'
                )}
              >
                ChronoLab 3D &amp; Study Studio
              </h2>
              <span className="px-2 py-0.5 rounded bg-amber-400/20 text-amber-300 text-[10px] font-black uppercase tracking-widest">
                PRO
              </span>
            </div>
            <p className="text-xs md:text-sm opacity-70">
              Interactive 3D architectural cutaways, real-time Roman battle formation physics, study decks, and source analysis.
            </p>
          </div>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl border border-white/10 bg-black/50 self-start">
          <button
            onClick={() => setTab('3d')}
            className={cn(
              'px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all whitespace-nowrap',
              tab === '3d'
                ? theme === 'futuristic'
                  ? 'bg-cyan-500 text-black shadow'
                  : 'bg-amber-600 text-white shadow'
                : 'text-white/70 hover:text-white hover:bg-white/5'
            )}
          >
            <Cuboid size={14} />
            <span>3D Explorer</span>
          </button>
          <button
            onClick={() => setTab('tactics')}
            className={cn(
              'px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all whitespace-nowrap',
              tab === 'tactics'
                ? theme === 'futuristic'
                  ? 'bg-cyan-500 text-black shadow'
                  : 'bg-amber-600 text-white shadow'
                : 'text-white/70 hover:text-white hover:bg-white/5'
            )}
          >
            <Shield size={14} />
            <span>Roman Tactics Sim</span>
          </button>
          <button
            onClick={() => setTab('pack')}
            className={cn(
              'px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all whitespace-nowrap',
              tab === 'pack'
                ? theme === 'futuristic'
                  ? 'bg-cyan-500 text-black shadow'
                  : 'bg-amber-600 text-white shadow'
                : 'text-white/70 hover:text-white hover:bg-white/5'
            )}
          >
            <Layers size={14} />
            <span>Study Decks</span>
          </button>
          <button
            onClick={() => setTab('source')}
            className={cn(
              'px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all whitespace-nowrap',
              tab === 'source'
                ? theme === 'futuristic'
                  ? 'bg-cyan-500 text-black shadow'
                  : 'bg-amber-600 text-white shadow'
                : 'text-white/70 hover:text-white hover:bg-white/5'
            )}
          >
            <FileSearch size={14} />
            <span>Fact-Check</span>
          </button>
        </div>
      </div>

      {tab === '3d' ? (
        <Colosseum3DViewer theme={theme} userId={user?.uid} />
      ) : tab === 'tactics' ? (
        <RomanTacticsSandbox theme={theme} userId={user?.uid} />
      ) : tab === 'pack' ? (
        <div className="space-y-6">
          {/* Study Pack Generator Builder */}
          <div
            className={cn(
              'p-6 rounded-3xl border space-y-5',
              theme === 'futuristic'
                ? 'bg-black/55 border-cyan-500/25 backdrop-blur-xl'
                : 'bg-[#1a140e]/85 border-amber-900/40 backdrop-blur-xl'
            )}
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
              <div className="lg:col-span-5 space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-widest opacity-65">
                  History Topic, Figure, or Exam Unit
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  onKeyDown={(e) =>
                    e.key === 'Enter' && runStudyPackGeneration({ topic, era, difficulty })
                  }
                  placeholder="e.g., Causes of the Renaissance in Florence..."
                  className="w-full px-4 py-3 rounded-xl bg-black/60 border border-white/15 text-sm outline-none focus:border-cyan-400"
                />
              </div>

              <div className="lg:col-span-3 space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-widest opacity-65">
                  Historical Era
                </label>
                <select
                  value={era}
                  onChange={(e) => setEra(e.target.value)}
                  className="w-full px-3.5 py-3 rounded-xl bg-black/60 border border-white/15 text-sm outline-none focus:border-cyan-400"
                >
                  <option value="World History">World History</option>
                  {ERAS.map((item) => (
                    <option key={item.id} value={item.title}>
                      {item.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-4 space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-widest opacity-65">
                  Study Level
                </label>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-black/60 border border-white/15">
                  {DIFFICULTIES.map((lvl) => (
                    <button
                      key={lvl}
                      onClick={() => setDifficulty(lvl)}
                      className={cn(
                        'py-2 px-2 rounded-lg text-[11px] font-bold transition-all truncate',
                        difficulty === lvl
                          ? theme === 'futuristic'
                            ? 'bg-cyan-500 text-black'
                            : 'bg-amber-600 text-white'
                          : 'text-white/65 hover:text-white'
                      )}
                    >
                      {lvl.replace(' / AP', ' AP')}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] uppercase tracking-wider font-bold opacity-55 mr-1">
                  Quick Picks:
                </span>
                {QUICK_TOPICS.map((preset) => (
                  <button
                    key={preset.topic}
                    onClick={() => {
                      setTopic(preset.topic);
                      setEra(preset.era);
                      runStudyPackGeneration({
                        topic: preset.topic,
                        era: preset.era,
                        difficulty,
                      });
                    }}
                    className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs transition-colors"
                  >
                    {preset.topic}
                  </button>
                ))}
              </div>

              <button
                onClick={() => runStudyPackGeneration({ topic, era, difficulty })}
                disabled={!topic.trim() || isGeneratingPack}
                className={cn(
                  'px-6 py-3 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all shrink-0',
                  theme === 'futuristic'
                    ? 'bg-cyan-500 text-black hover:bg-cyan-400'
                    : 'bg-amber-600 text-white hover:bg-amber-500',
                  (!topic.trim() || isGeneratingPack) && 'opacity-50 cursor-not-allowed'
                )}
              >
                {isGeneratingPack ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>Building Study Pack...</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={15} />
                    <span>Generate Study Pack</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {packError && (
            <div className="p-4 rounded-2xl border border-red-500/40 bg-red-950/60 text-red-200 text-sm flex items-center gap-3">
              <AlertTriangle size={18} className="text-red-400 shrink-0" />
              <span>{packError}</span>
            </div>
          )}

          {/* Study Pack Results */}
          {pack && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* Summary + Export Bar */}
              <div
                className={cn(
                  'p-6 rounded-3xl border flex flex-col md:flex-row md:items-center justify-between gap-4',
                  theme === 'futuristic'
                    ? 'bg-black/50 border-white/10'
                    : 'bg-[#1a140e]/85 border-amber-900/35'
                )}
              >
                <div className="space-y-1.5 max-w-3xl">
                  <p className="text-xs font-bold uppercase tracking-wider opacity-60">
                    {pack.era} · {pack.difficulty}
                  </p>
                  <h3 className="text-xl md:text-2xl font-black tracking-tight">{pack.topic}</h3>
                  <p className="text-sm opacity-85 leading-relaxed">{pack.summary}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={async () => {
                      const md = buildScholarPackMarkdown(pack);
                      await navigator.clipboard.writeText(md).catch(() => {});
                      setCopiedPack(true);
                      setTimeout(() => setCopiedPack(false), 2000);
                    }}
                    className="px-3.5 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-bold flex items-center gap-1.5"
                  >
                    {copiedPack ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                    <span>{copiedPack ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    onClick={() => downloadScholarPackMarkdown(pack)}
                    className={cn(
                      'px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5',
                      theme === 'futuristic'
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-500/30'
                        : 'bg-amber-600/25 text-amber-200 border border-amber-500/40 hover:bg-amber-600/40'
                    )}
                  >
                    <Download size={14} />
                    <span>Export .md</span>
                  </button>
                </div>
              </div>

              {/* Split: Flashcards + Quiz */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Interactive Flashcards */}
                <div
                  className={cn(
                    'lg:col-span-5 p-6 rounded-3xl border space-y-4',
                    theme === 'futuristic'
                      ? 'bg-black/55 border-cyan-500/25'
                      : 'bg-[#1a140e]/85 border-amber-900/40'
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <BookOpen size={17} className="text-cyan-400" />
                      <h4 className="text-sm font-black uppercase tracking-wider">
                        Flashcards ({cardIndex + 1}/{pack.flashcards.length})
                      </h4>
                    </div>
                    <span className="text-xs font-bold text-emerald-300 tabular-nums">
                      {masteredIds.size} mastered
                    </span>
                  </div>

                  {activeCard && (
                    <button
                      onClick={() => setIsFlipped((f) => !f)}
                      className={cn(
                        'w-full min-h-[240px] p-6 rounded-2xl border text-left flex flex-col justify-between transition-all',
                        isFlipped
                          ? theme === 'futuristic'
                            ? 'bg-cyan-500/12 border-cyan-400/50'
                            : 'bg-amber-900/35 border-amber-500/50'
                          : 'bg-white/5 border-white/15 hover:border-white/30'
                      )}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs opacity-65">
                        <span className="font-bold uppercase tracking-wider">{activeCard.eraOrDate}</span>
                        <span className="inline-flex items-center gap-1 font-bold">
                          <RotateCw size={12} />
                          <span>{isFlipped ? 'Answer' : 'Click to Flip'}</span>
                        </span>
                      </div>

                      <div className="my-4 space-y-2">
                        <p className="text-lg md:text-xl font-black tracking-tight">
                          {activeCard.term}
                        </p>
                        <p className="text-sm leading-relaxed opacity-90">
                          {isFlipped ? activeCard.backAnswer : activeCard.frontPrompt}
                        </p>
                      </div>

                      <p className="text-xs italic opacity-75">
                        {isFlipped ? `Memory Hook: ${activeCard.memoryHook}` : 'Tap card to reveal answer & memory hook'}
                      </p>
                    </button>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setIsFlipped(false);
                          setCardIndex((i) => (i - 1 + pack.flashcards.length) % pack.flashcards.length);
                        }}
                        className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10"
                        aria-label="Previous flashcard"
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <button
                        onClick={() => {
                          setIsFlipped(false);
                          setCardIndex((i) => (i + 1) % pack.flashcards.length);
                        }}
                        className="p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10"
                        aria-label="Next flashcard"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>

                    {activeCard && (
                      <button
                        onClick={() => {
                          setMasteredIds((prev) => {
                            const next = new Set(prev);
                            if (next.has(activeCard.id)) next.delete(activeCard.id);
                            else next.add(activeCard.id);
                            return next;
                          });
                        }}
                        className={cn(
                          'px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-colors',
                          masteredIds.has(activeCard.id)
                            ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                            : 'bg-white/5 border-white/15 hover:bg-white/10'
                        )}
                      >
                        <CheckCircle2 size={14} />
                        <span>{masteredIds.has(activeCard.id) ? 'Mastered' : 'Mark Mastered'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Interactive Quiz */}
                <div
                  className={cn(
                    'lg:col-span-7 p-6 rounded-3xl border space-y-5',
                    theme === 'futuristic'
                      ? 'bg-black/55 border-cyan-500/25'
                      : 'bg-[#1a140e]/85 border-amber-900/40'
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Trophy size={17} className="text-amber-400" />
                      <h4 className="text-sm font-black uppercase tracking-wider">
                        Practice Quiz ({quizAnsweredCount}/{pack.quiz.length} answered)
                      </h4>
                    </div>
                    {quizAnsweredCount > 0 && (
                      <span className="text-xs font-black text-amber-300 tabular-nums">
                        Score: {quizCorrectCount} / {pack.quiz.length}
                      </span>
                    )}
                  </div>

                  <div className="space-y-4">
                    {pack.quiz.map((q, qIdx) => {
                      const chosen = quizAnswers[q.id];
                      const hasAnswered = typeof chosen === 'number';
                      return (
                        <div key={q.id} className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-3">
                          <p className="text-sm font-bold leading-snug">
                            {qIdx + 1}. {q.question}
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {q.options.map((opt, optIdx) => {
                              const isChosen = chosen === optIdx;
                              const isCorrectOpt = q.correctIndex === optIdx;
                              return (
                                <button
                                  key={optIdx}
                                  disabled={hasAnswered}
                                  onClick={() =>
                                    setQuizAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                                  }
                                  className={cn(
                                    'px-3.5 py-2.5 rounded-xl border text-left text-xs font-medium flex items-center justify-between gap-2 transition-all',
                                    !hasAnswered
                                      ? 'bg-black/40 border-white/10 hover:border-cyan-400/50 hover:bg-white/10'
                                      : isCorrectOpt
                                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                                        : isChosen
                                          ? 'bg-red-500/20 border-red-400/60 text-red-200'
                                          : 'bg-black/30 border-white/5 opacity-55'
                                  )}
                                >
                                  <span>{opt}</span>
                                  {hasAnswered && isCorrectOpt && (
                                    <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
                                  )}
                                  {hasAnswered && isChosen && !isCorrectOpt && (
                                    <XCircle size={14} className="text-red-400 shrink-0" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                          {hasAnswered && (
                            <p className="text-xs opacity-80 leading-relaxed pt-1">
                              {q.explanation}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Essay Prompts & DBQ Evidence */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-6 rounded-3xl border border-white/10 bg-black/45 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-cyan-300">
                    <PenTool size={15} />
                    <span>Essay & DBQ Thesis Prompts</span>
                  </div>
                  <ul className="space-y-2.5 text-sm opacity-90">
                    {pack.essayPrompts.map((prompt, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="font-black text-cyan-400 tabular-nums">{idx + 1}.</span>
                        <span>{prompt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-6 rounded-3xl border border-white/10 bg-black/45 space-y-3">
                  <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-amber-300">
                    <BookOpen size={15} />
                    <span>Evidence Bank for Reports</span>
                  </div>
                  <ul className="space-y-2.5 text-sm opacity-90">
                    {pack.keyEvidence.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 size={15} className="text-amber-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      ) : (
        /* Primary Source & Fact-Check Analyzer Tab */
        <div className="space-y-6">
          <div
            className={cn(
              'p-6 rounded-3xl border space-y-4',
              theme === 'futuristic'
                ? 'bg-black/55 border-cyan-500/25 backdrop-blur-xl'
                : 'bg-[#1a140e]/85 border-amber-900/40 backdrop-blur-xl'
            )}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider opacity-60 mr-1">
                Sample Sources:
              </span>
              {SAMPLE_SOURCES.map((sample) => (
                <button
                  key={sample.titleHint}
                  onClick={() => {
                    setTitleHint(sample.titleHint);
                    setSourceText(sample.text);
                    handleAnalyzeSource(sample.text, sample.titleHint);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs transition-colors"
                >
                  {sample.titleHint}
                </button>
              ))}
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-widest opacity-65">
                Source Title or Speaker (Optional)
              </label>
              <input
                type="text"
                value={titleHint}
                onChange={(e) => setTitleHint(e.target.value)}
                placeholder="e.g., Pericles' Funeral Oration, 431 BCE"
                className="w-full px-4 py-2.5 rounded-xl bg-black/60 border border-white/15 text-sm outline-none focus:border-cyan-400"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-widest opacity-65">
                Paste Historical Quote, Primary Document Excerpt, or Claim to Fact-Check
              </label>
              <textarea
                rows={4}
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                placeholder="Paste a speech excerpt, historical law, diary quote, or history myth to break down..."
                className="w-full p-4 rounded-2xl bg-black/60 border border-white/15 text-sm outline-none focus:border-cyan-400 resize-y"
              />
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => handleAnalyzeSource()}
                disabled={sourceText.trim().length < 15 || isAnalyzing}
                className={cn(
                  'px-6 py-3 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all',
                  theme === 'futuristic'
                    ? 'bg-cyan-500 text-black hover:bg-cyan-400'
                    : 'bg-amber-600 text-white hover:bg-amber-500',
                  (sourceText.trim().length < 15 || isAnalyzing) && 'opacity-50 cursor-not-allowed'
                )}
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 size={15} className="animate-spin" />
                    <span>Analyzing Source...</span>
                  </>
                ) : (
                  <>
                    <FileSearch size={15} />
                    <span>Analyze & Fact-Check</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {sourceError && (
            <div className="p-4 rounded-2xl border border-red-500/40 bg-red-950/60 text-red-200 text-sm flex items-center gap-3">
              <AlertTriangle size={18} className="text-red-400 shrink-0" />
              <span>{sourceError}</span>
            </div>
          )}

          {analysis && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-5"
            >
              <div className="p-6 rounded-3xl border border-white/10 bg-black/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    {analysis.eraOrOrigin}
                  </p>
                  <h3 className="text-xl md:text-2xl font-black">{analysis.title}</h3>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={async () => {
                      const md = buildSourceAnalysisMarkdown(analysis);
                      await navigator.clipboard.writeText(md).catch(() => {});
                      setCopiedAnalysis(true);
                      setTimeout(() => setCopiedAnalysis(false), 2000);
                    }}
                    className="px-3.5 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-bold flex items-center gap-1.5"
                  >
                    {copiedAnalysis ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                    <span>{copiedAnalysis ? 'Copied' : 'Copy'}</span>
                  </button>
                  <button
                    onClick={() => downloadSourceAnalysisMarkdown(analysis)}
                    className={cn(
                      'px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5',
                      theme === 'futuristic'
                        ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-500/30'
                        : 'bg-amber-600/25 text-amber-200 border border-amber-500/40 hover:bg-amber-600/40'
                    )}
                  >
                    <Download size={14} />
                    <span>Export .md</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="p-6 rounded-3xl border border-white/10 bg-black/45 space-y-2">
                  <h4 className="text-xs font-black uppercase tracking-wider text-cyan-300">
                    Historical Context
                  </h4>
                  <p className="text-sm opacity-90 leading-relaxed">{analysis.historicalContext}</p>
                </div>

                <div className="p-6 rounded-3xl border border-white/10 bg-black/45 space-y-2">
                  <h4 className="text-xs font-black uppercase tracking-wider text-amber-300">
                    Perspective & Bias Lens
                  </h4>
                  <p className="text-sm opacity-90 leading-relaxed">{analysis.biasAndPerspective}</p>
                </div>

                <div className="p-6 rounded-3xl border border-white/10 bg-black/45 space-y-2.5">
                  <h4 className="text-xs font-black uppercase tracking-wider text-emerald-300">
                    Key Arguments & Takeaways
                  </h4>
                  <ul className="space-y-2 text-sm opacity-90">
                    {analysis.keyArguments.map((arg, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 size={14} className="text-emerald-400 shrink-0 mt-1" />
                        <span>{arg}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-6 rounded-3xl border border-white/10 bg-black/45 space-y-2.5">
                  <h4 className="text-xs font-black uppercase tracking-wider text-amber-300">
                    Fact-Check & Myth Notes
                  </h4>
                  <ul className="space-y-2 text-sm opacity-90">
                    {analysis.factCheckNotes.map((note, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Sparkles size={14} className="text-amber-400 shrink-0 mt-1" />
                        <span>{note}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="p-6 rounded-3xl border border-cyan-500/25 bg-cyan-950/20 space-y-1.5">
                <h4 className="text-xs font-black uppercase tracking-wider text-cyan-300">
                  Citation-Ready Summary
                </h4>
                <p className="text-sm leading-relaxed opacity-95">{analysis.citationSummary}</p>
              </div>
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
};
