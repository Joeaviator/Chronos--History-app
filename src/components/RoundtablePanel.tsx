import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Users,
  Crown,
  Lock,
  LogIn,
  Sparkles,
  Send,
  Copy,
  Check,
  Download,
  Trash2,
  Shuffle,
  AlertTriangle,
  User as UserIcon,
  Volume2,
  Square,
  GraduationCap,
  Scale,
  Flame,
  Compass,
  MessageSquare,
  HelpCircle,
  StopCircle,
  ArrowRight,
  Info,
} from 'lucide-react';
import { useApp } from './Layout';
import { cn } from '../lib/utils';
import { HISTORICAL_FIGURES } from '../constants';
import { PLAN_LIMITS } from '../services/atlasService';
import { grantGrindOSXp } from '../services/ecosystemService';
import { streamRoundtableExchange } from '../services/gemini';
import {
  RoundtableIntent,
  RoundtableMode,
  RoundtableSpeakerState,
  RoundtableSpeakerTarget,
  RoundtableTurnKind,
} from '../types';
import {
  StudyTranscriptMessage,
  buildRoundtableMarkdown,
  downloadRoundtableMarkdown,
} from '../lib/exportStudyCard';
import { speakHistoricalReply, stopSpeechNarration, isSpeechSynthesisSupported } from '../lib/speechNarration';

interface RoundtableEntry extends StudyTranscriptMessage {
  id: string;
  speakerId?: string;
  avatar?: string;
  slot?: 'user' | 'a' | 'b';
  mode?: RoundtableMode;
  turnKind?: RoundtableTurnKind;
  wordCount?: number;
  streaming?: boolean;
}

const FEATURED_MATCHUPS = [
  { label: 'Power & Diplomacy', a: 'cleopatra', b: 'caesar' },
  { label: 'Genius Across Time', a: 'einstein', b: 'da-vinci' },
  { label: 'Courage Under Fire', a: 'harriet-tubman', b: 'joan-of-arc' },
  { label: 'Science & Invention', a: 'turing', b: 'tesla' },
];

const DISCUSSION_MODES: Array<{
  id: RoundtableMode;
  label: string;
  hint: string;
  icon: React.FC<{ size?: number; className?: string }>;
}> = [
  {
    id: 'open',
    label: 'Open',
    hint: 'Independent perspectives developing ideas together',
    icon: MessageSquare,
  },
  {
    id: 'debate',
    label: 'Debate',
    hint: 'Structured arguments and reasoned rebuttals',
    icon: Scale,
  },
  {
    id: 'disagreement',
    label: 'Disagreement',
    hint: 'Principled clashes of worldview and values',
    icon: Flame,
  },
  {
    id: 'philosophical',
    label: 'Philosophical',
    hint: 'Deep inquiry into ethics, power, and meaning',
    icon: Compass,
  },
  {
    id: 'directed',
    label: 'Direct Q&A',
    hint: 'Focused answers to your exact question',
    icon: HelpCircle,
  },
];

const TURN_KIND_LABELS: Record<RoundtableTurnKind, string> = {
  opening: 'Opening Position',
  response: 'Independent Response',
  rebuttal: 'Rebuttal',
  synthesis: 'Continuation',
  direct_answer: 'Direct Answer',
};

const SPEAKER_STATE_LABELS: Record<RoundtableSpeakerState, string> = {
  standby: 'Standby',
  preparing: 'Preparing',
  speaking: 'Speaking',
  waiting: 'Waiting',
  finished: 'Finished',
};

const DEBATE_STARTERS = [
  'What separates legitimate leadership from coercion or tyranny in your era—and who paid the price for it?',
  'Do bold risks or patient institutions shape the lasting fate of civilizations?',
  'Which belief, law, or scientific breakthrough from your world was most misunderstood by your contemporaries?',
];

function shortName(fullName: string): string {
  const first = fullName.trim().split(/\s+/)[0] || fullName;
  return first.length > 14 ? first.slice(0, 14) : first;
}

function renderInlineFormatting(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic opacity-95">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function renderParagraphs(text: string): React.ReactNode {
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (paragraphs.length === 0) return null;
  return (
    <div className="space-y-3.5">
      {paragraphs.map((para, idx) => (
        <p key={idx} className="leading-[1.72] text-[14.5px] md:text-[15px] tracking-[0.005em]">
          {renderInlineFormatting(para)}
        </p>
      ))}
    </div>
  );
}

export const RoundtablePanel: React.FC = () => {
  const { theme, user, login, hasProAccess, activePlan, isTester, setMode, setPreferredStudyContext } = useApp();

  const [figureAId, setFigureAId] = useState<string>(HISTORICAL_FIGURES[0]?.id || 'cleopatra');
  const [figureBId, setFigureBId] = useState<string>(HISTORICAL_FIGURES[1]?.id || 'caesar');
  const [discussionMode, setDiscussionMode] = useState<RoundtableMode>('debate');
  const [speakerTarget, setSpeakerTarget] = useState<RoundtableSpeakerTarget>('both');
  const [threadsByPair, setThreadsByPair] = useState<Record<string, RoundtableEntry[]>>({});
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [speakerStates, setSpeakerStates] = useState<{
    a: RoundtableSpeakerState;
    b: RoundtableSpeakerState;
  }>({ a: 'standby', b: 'standby' });
  const [activeTurnLabel, setActiveTurnLabel] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const userScrolledUpRef = useRef(false);

  const figureA = HISTORICAL_FIGURES.find((f) => f.id === figureAId) || HISTORICAL_FIGURES[0];
  const figureB =
    HISTORICAL_FIGURES.find((f) => f.id === figureBId && f.id !== figureA.id) ||
    HISTORICAL_FIGURES.find((f) => f.id !== figureA.id) ||
    HISTORICAL_FIGURES[1];

  const pairKey = `${figureA.id}__${figureB.id}`;
  const messages = threadsByPair[pairKey] || [];
  const lastBotMessage = [...messages].reverse().find((m) => m.slot === 'a' || m.slot === 'b');
  const activeModeMeta = DISCUSSION_MODES.find((m) => m.id === discussionMode) || DISCUSSION_MODES[0];

  useEffect(() => {
    if (!scrollRef.current || userScrolledUpRef.current) return;
    scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isSending, pairKey]);

  useEffect(() => {
    // Switching panelists cancels any active stream and resets stage states cleanly
    abortRef.current?.abort();
    abortRef.current = null;
    setIsSending(false);
    setSpeakerStates({ a: 'standby', b: 'standby' });
    setActiveTurnLabel(null);
    setSpeakingMsgId(null);
    userScrolledUpRef.current = false;
    stopSpeechNarration();
    return () => {
      abortRef.current?.abort();
      stopSpeechNarration();
    };
  }, [pairKey]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    userScrolledUpRef.current = distanceFromBottom > 140;
  };

  const handleToggleSpeech = (msg: RoundtableEntry) => {
    if (speakingMsgId === msg.id) {
      stopSpeechNarration();
      setSpeakingMsgId(null);
      return;
    }
    setSpeakingMsgId(msg.id);
    speakHistoricalReply(msg.text, {
      pitch: msg.slot === 'a' ? 1.03 : 0.95,
      onEnd: () => setSpeakingMsgId((prev) => (prev === msg.id ? null : prev)),
      onError: () => setSpeakingMsgId((prev) => (prev === msg.id ? null : prev)),
    });
  };

  const handleStopStream = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsSending(false);
    setActiveTurnLabel(null);
    setThreadsByPair((prev) => ({
      ...prev,
      [pairKey]: (prev[pairKey] || []).map((m) => (m.streaming ? { ...m, streaming: false } : m)),
    }));
    setSpeakerStates((prev) => ({
      a: prev.a === 'speaking' || prev.a === 'preparing' || prev.a === 'waiting' ? 'finished' : prev.a,
      b: prev.b === 'speaking' || prev.b === 'preparing' || prev.b === 'waiting' ? 'finished' : prev.b,
    }));
  };

  const handleQuizDebate = () => {
    const transcript = messages
      .slice(-8)
      .map((m) => `${m.senderName}: ${m.text}`)
      .join('\n\n');
    setPreferredStudyContext({
      topic: `Debate: ${figureA.name} vs ${figureB.name}`,
      era: `${figureA.period} & ${figureB.period}`,
      conversationContext: transcript,
    });
    setMode('scholar');
  };

  const randomizeMatchup = () => {
    if (HISTORICAL_FIGURES.length < 2) return;
    const first = HISTORICAL_FIGURES[Math.floor(Math.random() * HISTORICAL_FIGURES.length)];
    const pool = HISTORICAL_FIGURES.filter((f) => f.id !== first.id);
    const second = pool[Math.floor(Math.random() * pool.length)];
    setFigureAId(first.id);
    setFigureBId(second.id);
    setErrorMsg(null);
  };

  const handleSelectA = (nextId: string) => {
    if (nextId === figureB.id) {
      setFigureBId(figureA.id);
    }
    setFigureAId(nextId);
    setErrorMsg(null);
  };

  const handleSelectB = (nextId: string) => {
    if (nextId === figureA.id) {
      setFigureAId(figureB.id);
    }
    setFigureBId(nextId);
    setErrorMsg(null);
  };

  const runExchange = async (params: {
    text?: string;
    target?: RoundtableSpeakerTarget;
    intent?: RoundtableIntent;
    mode?: RoundtableMode;
    moderatorLabel?: string;
    addUserBubble?: boolean;
  }) => {
    if (isSending || !hasProAccess) return;

    const intent = params.intent || 'discuss';
    const target = params.target || speakerTarget;
    const mode = params.mode || discussionMode;
    const clean = (params.text ?? '').trim();

    if (!clean && intent === 'discuss') return;
    if (!clean && intent !== 'discuss' && messages.length === 0) return;

    setErrorMsg(null);
    userScrolledUpRef.current = false;

    const existingThread = threadsByPair[pairKey] || [];
    const lastSlot =
      lastBotMessage?.slot === 'a' || lastBotMessage?.slot === 'b' ? lastBotMessage.slot : null;

    let displayUserText = clean;
    if (!displayUserText && intent !== 'discuss') {
      const targetName =
        target === 'a'
          ? figureA.name
          : target === 'b'
            ? figureB.name
            : `${figureA.name} & ${figureB.name}`;
      if (intent === 'continue') displayUserText = `Continue the discussion (${targetName}).`;
      else if (intent === 'respond') displayUserText = `Invite ${targetName} to respond.`;
      else if (intent === 'challenge') displayUserText = `Challenge the previous argument (${targetName}).`;
      else displayUserText = `Clarify with deeper context (${targetName}).`;
    }

    const shouldAddUser = params.addUserBubble !== false;
    const userEntry: RoundtableEntry | null = shouldAddUser
      ? {
          id: `rt-usr-${Date.now()}`,
          role: 'user',
          senderName: params.moderatorLabel || 'You (Moderator)',
          text: displayUserText,
          slot: 'user',
          status: 'sent',
        }
      : null;

    const nextThread = userEntry ? [...existingThread, userEntry] : [...existingThread];
    if (userEntry) {
      setThreadsByPair((prev) => ({
        ...prev,
        [pairKey]: nextThread,
      }));
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setIsSending(true);
    setSpeakerStates({
      a: target === 'a' ? 'preparing' : target === 'both' ? 'waiting' : 'standby',
      b: target === 'b' ? 'preparing' : target === 'both' ? 'waiting' : 'standby',
    });

    const activeMessageIds: Partial<Record<'a' | 'b', string>> = {};
    let hasAwardedXp = false;

    try {
      const historyPayload = existingThread.map((m) => ({
        role: m.role === 'user' ? ('user' as const) : ('model' as const),
        speakerId: m.speakerId,
        speakerName: m.senderName,
        text: m.text,
      }));

      const result = await streamRoundtableExchange({
        figureA: {
          id: figureA.id,
          name: figureA.name,
          period: figureA.period,
          category: figureA.category,
          description: figureA.description,
          personalityTraits: figureA.personalityTraits,
          systemPrompt: figureA.systemPrompt,
        },
        figureB: {
          id: figureB.id,
          name: figureB.name,
          period: figureB.period,
          category: figureB.category,
          description: figureB.description,
          personalityTraits: figureB.personalityTraits,
          systemPrompt: figureB.systemPrompt,
        },
        message: clean,
        mode,
        target,
        intent,
        lastSpeakerSlot: lastSlot,
        history: historyPayload,
        signal: controller.signal,
        onEvent: (event) => {
          if (event.type === 'session_start') {
            const first = event.turnOrder[0];
            const second = event.turnOrder[1];
            setSpeakerStates({
              a: first === 'a' ? 'preparing' : second === 'a' ? 'waiting' : 'standby',
              b: first === 'b' ? 'preparing' : second === 'b' ? 'waiting' : 'standby',
            });
            return;
          }

          if (event.type === 'speaker_preparing') {
            setActiveTurnLabel(`${event.speakerName} is formulating a response…`);
            setSpeakerStates((prev) => ({
              ...prev,
              [event.slot]: 'preparing',
            }));
            return;
          }

          if (event.type === 'speaker_start') {
            const figure = event.slot === 'a' ? figureA : figureB;
            const msgId = `rt-bot-${Date.now()}-${event.slot}`;
            activeMessageIds[event.slot] = msgId;
            setActiveTurnLabel(`${event.speakerName} · ${TURN_KIND_LABELS[event.turnKind] || 'Speaking'}`);
            setSpeakerStates((prev) => ({
              ...prev,
              [event.slot]: 'speaking',
            }));

            const placeholder: RoundtableEntry = {
              id: msgId,
              role: 'bot',
              senderName: figure.name,
              speakerId: figure.id,
              avatar: figure.avatar,
              text: '',
              slot: event.slot,
              mode,
              turnKind: event.turnKind,
              status: 'sent',
              streaming: true,
            };

            setThreadsByPair((prev) => ({
              ...prev,
              [pairKey]: [...(prev[pairKey] || nextThread), placeholder],
            }));
            return;
          }

          if (event.type === 'chunk') {
            const msgId = activeMessageIds[event.slot];
            if (!msgId) return;
            setThreadsByPair((prev) => ({
              ...prev,
              [pairKey]: (prev[pairKey] || []).map((m) =>
                m.id === msgId ? { ...m, text: event.text, streaming: true } : m
              ),
            }));
            return;
          }

          if (event.type === 'speaker_replace') {
            const msgId = activeMessageIds[event.slot];
            if (!msgId) return;
            setThreadsByPair((prev) => ({
              ...prev,
              [pairKey]: (prev[pairKey] || []).map((m) =>
                m.id === msgId ? { ...m, text: event.text, streaming: true } : m
              ),
            }));
            return;
          }

          if (event.type === 'speaker_done') {
            const figure = event.slot === 'a' ? figureA : figureB;
            const msgId = activeMessageIds[event.slot] || `rt-bot-${Date.now()}-${event.slot}`;
            activeMessageIds[event.slot] = msgId;

            setThreadsByPair((prev) => {
              const list = prev[pairKey] || nextThread;
              const exists = list.some((m) => m.id === msgId);
              if (exists) {
                return {
                  ...prev,
                  [pairKey]: list.map((m) =>
                    m.id === msgId
                      ? {
                          ...m,
                          text: event.message,
                          turnKind: event.turnKind,
                          wordCount: event.wordCount,
                          streaming: false,
                        }
                      : m
                  ),
                };
              }
              return {
                ...prev,
                [pairKey]: [
                  ...list,
                  {
                    id: msgId,
                    role: 'bot',
                    senderName: figure.name,
                    speakerId: figure.id,
                    avatar: figure.avatar,
                    text: event.message,
                    slot: event.slot,
                    mode,
                    turnKind: event.turnKind,
                    wordCount: event.wordCount,
                    status: 'sent',
                    streaming: false,
                  },
                ],
              };
            });

            setSpeakerStates((prev) => ({
              ...prev,
              [event.slot]: 'finished',
            }));
            return;
          }

          if (event.type === 'round_complete') {
            if (!hasAwardedXp && event.turns.length > 0) {
              hasAwardedXp = true;
              grantGrindOSXp({
                category: 'knowledge',
                baseXp: event.turns.length > 1 ? 35 : 20,
                label: `Roundtable (${activeModeMeta.label}): ${figureA.name} & ${figureB.name}`,
              }).catch(() => {});
            }
          }
        },
      });

      if (!result.aborted) {
        setActiveTurnLabel(null);
      }
    } catch (err: any) {
      if (!controller.signal.aborted) {
        setErrorMsg(err?.message || 'Unable to connect the panelists right now. Try again.');
      }
      setSpeakerStates((prev) => ({
        a: prev.a === 'speaking' || prev.a === 'preparing' || prev.a === 'waiting' ? 'standby' : prev.a,
        b: prev.b === 'speaking' || prev.b === 'preparing' || prev.b === 'waiting' ? 'standby' : prev.b,
      }));
      setThreadsByPair((prev) => ({
        ...prev,
        [pairKey]: (prev[pairKey] || []).map((m) => (m.streaming ? { ...m, streaming: false } : m)),
      }));
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setIsSending(false);
      setActiveTurnLabel(null);
    }
  };

  const handleSend = async (textOverride?: string) => {
    const raw = typeof textOverride === 'string' ? textOverride : input;
    const clean = raw.trim();
    if (!clean || isSending || !hasProAccess) return;
    if (typeof textOverride !== 'string') setInput('');
    await runExchange({
      text: clean,
      target: speakerTarget,
      intent: 'discuss',
      mode: discussionMode,
    });
  };

  const handleCopy = async () => {
    if (messages.length === 0) return;
    const md = buildRoundtableMarkdown(figureA.name, figureB.name, messages);
    try {
      await navigator.clipboard.writeText(md);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      downloadRoundtableMarkdown(figureA.name, figureB.name, messages);
    }
  };

  const renderStateBadge = (state: RoundtableSpeakerState, slot: 'a' | 'b') => {
    const accent = slot === 'a' ? 'cyan' : 'amber';
    const styles: Record<RoundtableSpeakerState, string> = {
      standby: 'bg-white/5 border-white/10 text-white/50',
      preparing:
        accent === 'cyan'
          ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-200'
          : 'bg-amber-500/15 border-amber-400/40 text-amber-200',
      speaking:
        accent === 'cyan'
          ? 'bg-cyan-400 text-black border-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.45)]'
          : 'bg-amber-400 text-black border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.45)]',
      waiting: 'bg-white/5 border-white/15 text-white/65',
      finished: 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200',
    };
    return (
      <span
        className={cn(
          'px-2 py-0.5 rounded-full border text-[9px] font-black uppercase tracking-wider transition-all duration-300',
          styles[state]
        )}
      >
        {SPEAKER_STATE_LABELS[state]}
      </span>
    );
  };

  if (!hasProAccess) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn(
          'rounded-[36px] border p-8 md:p-10 shadow-2xl space-y-6',
          theme === 'futuristic'
            ? 'bg-black/60 border-cyan-500/25 backdrop-blur-xl'
            : 'bg-[#1a140e]/85 border-amber-800/40 backdrop-blur-xl'
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-amber-400/15 text-amber-300">
              <Users size={24} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-2xl font-black tracking-tight">Historical Roundtable</h3>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[10px] font-black uppercase tracking-widest">
                  PRO
                </span>
              </div>
              <p className="text-sm opacity-75">
                Convene any two independent historical minds for deep, moderated discussion.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {FEATURED_MATCHUPS.map((m) => {
            const a = HISTORICAL_FIGURES.find((f) => f.id === m.a);
            const b = HISTORICAL_FIGURES.find((f) => f.id === m.b);
            if (!a || !b) return null;
            return (
              <div key={m.label} className="p-4 rounded-2xl border border-white/10 bg-white/5 space-y-2">
                <p className="text-[10px] font-black uppercase tracking-wider text-amber-300">{m.label}</p>
                <p className="text-xs font-bold">
                  {a.name} vs. {b.name}
                </p>
              </div>
            );
          })}
        </div>

        <div className="p-5 rounded-2xl border border-amber-500/30 bg-amber-950/25 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Lock size={20} className="text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-xs font-black uppercase tracking-wider">
                {user
                  ? `Current Plan: ${PLAN_LIMITS[activePlan].label} (${PLAN_LIMITS[activePlan].priceLabel})`
                  : `Chronos Plus (${PLAN_LIMITS.plus.priceLabel}) or Classroom Pass (${PLAN_LIMITS.classroom.priceLabel}) Required`}
              </p>
              <p className="text-xs opacity-80 leading-relaxed">
                {isTester
                  ? 'Tester Pass detected! Click "Plus" or "Class" in the Tester Pass bar at the top-right to unlock Historical Roundtable.'
                  : `Spend shared StarVortexAI Stars in the Star Shop to unlock Chronos Plus (${PLAN_LIMITS.plus.priceLabel}) or Classroom Pass (${PLAN_LIMITS.classroom.priceLabel}) for 2-figure Historical Roundtables. 1-on-1 interviews stay free.`}
              </p>
            </div>
          </div>

          {!user ? (
            <button
              onClick={login}
              className={cn(
                'px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 shrink-0',
                theme === 'futuristic' ? 'bg-cyan-500 text-black' : 'bg-amber-600 text-white'
              )}
            >
              <LogIn size={14} />
              <span>Login with Passport</span>
            </button>
          ) : (
            <button
              onClick={() => setMode('shop')}
              className={cn(
                'px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 shrink-0 transition-colors',
                theme === 'futuristic'
                  ? 'bg-cyan-500 text-black hover:bg-cyan-400'
                  : 'bg-amber-600 text-white hover:bg-amber-500'
              )}
            >
              <Sparkles size={14} />
              <span>Unlock in Star Shop</span>
            </button>
          )}
        </div>
      </motion.div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Matchup Builder & Discussion Mode */}
      <div
        className={cn(
          'p-5 rounded-3xl border space-y-4',
          theme === 'futuristic'
            ? 'bg-black/55 border-cyan-500/25 backdrop-blur-xl'
            : 'bg-[#1a140e]/85 border-amber-900/40 backdrop-blur-xl'
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[10px] font-black uppercase tracking-widest flex items-center gap-1">
              <Crown size={11} />
              Roundtable Pro
            </span>
            <span className="text-xs opacity-65">You control who speaks, when, and in what format</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {FEATURED_MATCHUPS.map((m) => (
              <button
                key={m.label}
                onClick={() => {
                  setFigureAId(m.a);
                  setFigureBId(m.b);
                  setErrorMsg(null);
                }}
                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] font-bold transition-all"
              >
                {m.label}
              </button>
            ))}
            <button
              onClick={randomizeMatchup}
              className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/30 text-cyan-300 text-[11px] font-bold flex items-center gap-1"
            >
              <Shuffle size={12} />
              <span>Random</span>
            </button>
          </div>
        </div>

        {/* Panelist Portrait Cards with Live Speaker States */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Panelist A */}
          <motion.div
            animate={{
              scale: speakerStates.a === 'speaking' ? 1.012 : 1,
              opacity: isSending && speakerStates.a === 'waiting' ? 0.72 : 1,
            }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className={cn(
              'p-3.5 rounded-2xl border flex items-center gap-3.5 transition-all duration-300',
              speakerStates.a === 'speaking'
                ? 'border-cyan-400/80 bg-cyan-950/45 shadow-[0_0_24px_rgba(34,211,238,0.18)]'
                : speakerStates.a === 'preparing'
                  ? 'border-cyan-400/50 bg-cyan-950/30'
                  : 'border-cyan-500/30 bg-cyan-950/20'
            )}
          >
            <div className="relative shrink-0">
              <img
                src={figureA.avatar}
                alt={figureA.name}
                className={cn(
                  'w-14 h-14 rounded-xl object-cover border-2 transition-all duration-300',
                  speakerStates.a === 'speaking'
                    ? 'border-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.5)]'
                    : 'border-cyan-400/50'
                )}
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-cyan-300">
                  Panelist A
                </label>
                {renderStateBadge(speakerStates.a, 'a')}
              </div>
              <select
                value={figureA.id}
                onChange={(e) => handleSelectA(e.target.value)}
                className="w-full bg-black/70 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white outline-none"
              >
                {HISTORICAL_FIGURES.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.period})
                  </option>
                ))}
              </select>
            </div>
          </motion.div>

          {/* Panelist B */}
          <motion.div
            animate={{
              scale: speakerStates.b === 'speaking' ? 1.012 : 1,
              opacity: isSending && speakerStates.b === 'waiting' ? 0.72 : 1,
            }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className={cn(
              'p-3.5 rounded-2xl border flex items-center gap-3.5 transition-all duration-300',
              speakerStates.b === 'speaking'
                ? 'border-amber-400/80 bg-amber-950/45 shadow-[0_0_24px_rgba(251,191,36,0.18)]'
                : speakerStates.b === 'preparing'
                  ? 'border-amber-400/50 bg-amber-950/30'
                  : 'border-amber-500/30 bg-amber-950/20'
            )}
          >
            <div className="relative shrink-0">
              <img
                src={figureB.avatar}
                alt={figureB.name}
                className={cn(
                  'w-14 h-14 rounded-xl object-cover border-2 transition-all duration-300',
                  speakerStates.b === 'speaking'
                    ? 'border-amber-300 shadow-[0_0_16px_rgba(251,191,36,0.5)]'
                    : 'border-amber-400/50'
                )}
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                  Panelist B
                </label>
                {renderStateBadge(speakerStates.b, 'b')}
              </div>
              <select
                value={figureB.id}
                onChange={(e) => handleSelectB(e.target.value)}
                className="w-full bg-black/70 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs font-bold text-white outline-none"
              >
                {HISTORICAL_FIGURES.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.period})
                  </option>
                ))}
              </select>
            </div>
          </motion.div>
        </div>

        {/* Discussion Mode Selector */}
        <div className="pt-1 flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {DISCUSSION_MODES.map((m) => {
              const Icon = m.icon;
              const active = discussionMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setDiscussionMode(m.id)}
                  className={cn(
                    'px-3 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 transition-all duration-200',
                    active
                      ? theme === 'futuristic'
                        ? 'bg-cyan-500/20 border-cyan-400/70 text-cyan-100 shadow-[0_0_12px_rgba(34,211,238,0.16)]'
                        : 'bg-amber-500/25 border-amber-400/70 text-amber-100'
                      : 'bg-white/5 border-white/10 text-white/65 hover:text-white hover:bg-white/10'
                  )}
                >
                  <Icon size={13} />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>
          <p className="text-[11px] opacity-60 pl-0.5">{activeModeMeta.hint}</p>
        </div>
      </div>

      {/* Debate Transcript Area */}
      <div
        className={cn(
          'rounded-3xl border flex flex-col overflow-hidden',
          theme === 'futuristic' ? 'bg-black/50 border-white/10' : 'bg-black/35 border-amber-900/30'
        )}
      >
        {/* Top Toolbar */}
        <div className="px-5 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 bg-black/40">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="text-xs font-bold">
              <span className="text-cyan-300">{figureA.name}</span>
              <span className="mx-2 opacity-40">vs.</span>
              <span className="text-amber-300">{figureB.name}</span>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1 text-[10px] opacity-55 border-l border-white/10 pl-3">
              <Info size={11} />
              <span>AI dialogue grounded in documented history & interpretation</span>
            </span>
          </div>
          {messages.length > 0 && (
            <div className="flex items-center gap-2">
              <button
                onClick={handleCopy}
                className="px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-bold flex items-center gap-1.5"
              >
                {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                onClick={() => downloadRoundtableMarkdown(figureA.name, figureB.name, messages)}
                className="px-3 py-1.5 rounded-lg border border-cyan-500/30 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 text-xs font-bold flex items-center gap-1.5"
              >
                <Download size={13} />
                <span>Study Sheet</span>
              </button>
              {messages.length >= 2 && (
                <button
                  onClick={handleQuizDebate}
                  className="px-3 py-1.5 rounded-lg border border-amber-400/40 bg-amber-400/15 hover:bg-amber-400/25 text-amber-200 text-xs font-bold flex items-center gap-1.5"
                >
                  <GraduationCap size={13} />
                  <span>Quiz Debate</span>
                </button>
              )}
              <button
                onClick={() => {
                  handleStopStream();
                  setSpeakerStates({ a: 'standby', b: 'standby' });
                  setThreadsByPair((prev) => {
                    const next = { ...prev };
                    delete next[pairKey];
                    return next;
                  });
                }}
                className="px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-bold flex items-center gap-1.5"
              >
                <Trash2 size={13} />
                <span>Clear</span>
              </button>
            </div>
          )}
        </div>

        {/* Messages */}
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="p-5 md:p-6 space-y-6 max-h-[600px] min-h-[340px] overflow-y-auto scroll-smooth"
        >
          {messages.length === 0 && (
            <div className="py-10 text-center flex flex-col items-center gap-4">
              <Users size={42} className="opacity-45 text-cyan-400" />
              <div className="space-y-1.5">
                <p className="text-lg font-black uppercase tracking-wider opacity-85">
                  Moderate the Roundtable
                </p>
                <p className="text-xs opacity-65 max-w-lg mx-auto leading-relaxed">
                  {figureA.name} and {figureB.name} are on standby. Neither will speak until you invite them.
                  Pose a complex historical, political, cultural, or philosophical question below—or choose a starter.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 max-w-2xl">
                {DEBATE_STARTERS.map((starter, idx) => (
                  <button
                    key={idx}
                    disabled={isSending}
                    onClick={() => handleSend(starter)}
                    className="px-3.5 py-2.5 rounded-xl border border-cyan-500/25 bg-cyan-500/10 hover:bg-cyan-500/20 text-xs text-cyan-100 text-left flex items-center gap-2 transition-all"
                  >
                    <Sparkles size={13} className="shrink-0" />
                    <span>{starter}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 12, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                className={cn(
                  'flex gap-4',
                  msg.slot === 'user' ? 'max-w-[85%] ml-auto flex-row-reverse' : 'max-w-[95%]'
                )}
              >
                {msg.slot === 'user' ? (
                  <div className="w-11 h-11 rounded-xl bg-purple-600/25 border border-purple-400/50 flex items-center justify-center shrink-0">
                    <UserIcon size={20} className="text-purple-200" />
                  </div>
                ) : (
                  <motion.div
                    animate={{
                      boxShadow: msg.streaming
                        ? msg.slot === 'a'
                          ? '0 0 18px rgba(34,211,238,0.45)'
                          : '0 0 18px rgba(251,191,36,0.45)'
                        : '0 0 0px rgba(0,0,0,0)',
                    }}
                    transition={{ duration: 0.4 }}
                    className="rounded-xl shrink-0 h-fit"
                  >
                    <img
                      src={msg.avatar}
                      alt={msg.senderName}
                      className={cn(
                        'w-12 h-12 rounded-xl object-cover border-2 transition-colors duration-300',
                        msg.slot === 'a' ? 'border-cyan-400' : 'border-amber-400'
                      )}
                      referrerPolicy="no-referrer"
                    />
                  </motion.div>
                )}

                <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                  <div
                    className={cn(
                      'flex items-center gap-2 flex-wrap',
                      msg.slot === 'user' ? 'justify-end' : 'justify-start'
                    )}
                  >
                    <span
                      className={cn(
                        'text-[10.5px] font-black uppercase tracking-widest',
                        msg.slot === 'user'
                          ? 'text-purple-300'
                          : msg.slot === 'a'
                            ? 'text-cyan-300'
                            : 'text-amber-300'
                      )}
                    >
                      {msg.senderName}
                    </span>
                    {msg.slot !== 'user' && msg.turnKind && (
                      <span className="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[9.5px] font-bold uppercase tracking-wider text-white/60">
                        {TURN_KIND_LABELS[msg.turnKind]}
                      </span>
                    )}
                    {msg.slot !== 'user' && msg.streaming && (
                      <span className="text-[10px] font-semibold text-white/55">Speaking…</span>
                    )}
                    {msg.slot !== 'user' && !msg.streaming && msg.wordCount ? (
                      <span className="text-[10px] text-white/40">{msg.wordCount} words</span>
                    ) : null}
                  </div>

                  <div
                    className={cn(
                      'p-4 md:p-5 rounded-2xl border transition-all duration-300',
                      msg.slot === 'user'
                        ? 'bg-purple-600/90 text-white border-purple-400/40'
                        : msg.slot === 'a'
                          ? cn(
                              'bg-cyan-950/35 text-slate-50',
                              msg.streaming
                                ? 'border-cyan-400/75 shadow-[0_0_24px_rgba(34,211,238,0.12)]'
                                : 'border-cyan-500/25'
                            )
                          : cn(
                              'bg-amber-950/35 text-amber-50',
                              msg.streaming
                                ? 'border-amber-400/75 shadow-[0_0_24px_rgba(251,191,36,0.12)]'
                                : 'border-amber-500/25'
                            )
                    )}
                  >
                    {msg.text ? (
                      <>
                        {renderParagraphs(msg.text)}
                        {msg.streaming && (
                          <span
                            className={cn(
                              'inline-block w-1.5 h-4 ml-1 align-middle rounded-[1px] opacity-80',
                              msg.slot === 'a' ? 'bg-cyan-300' : 'bg-amber-300'
                            )}
                          />
                        )}
                      </>
                    ) : (
                      <span className="text-xs opacity-65">Preparing opening thoughts…</span>
                    )}
                  </div>

                  {msg.slot !== 'user' && !msg.streaming && isSpeechSynthesisSupported() && (
                    <button
                      onClick={() => handleToggleSpeech(msg)}
                      className={cn(
                        'px-2.5 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-1.5 w-fit transition-all',
                        speakingMsgId === msg.id
                          ? 'bg-cyan-500 text-black border-cyan-300'
                          : 'bg-white/5 border-white/15 text-white/70 hover:text-white hover:bg-white/10'
                      )}
                    >
                      {speakingMsgId === msg.id ? <Square size={10} className="fill-current" /> : <Volume2 size={11} />}
                      <span>{speakingMsgId === msg.id ? 'Stop' : 'Listen'}</span>
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {isSending && activeTurnLabel && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-white/5 border border-white/10 w-full max-w-md"
            >
              <span className="text-xs font-semibold opacity-80">{activeTurnLabel}</span>
              <button
                type="button"
                onClick={handleStopStream}
                className="text-[11px] font-bold text-red-300 hover:text-red-200 flex items-center gap-1 shrink-0"
              >
                <StopCircle size={13} />
                <span>Stop</span>
              </button>
            </motion.div>
          )}
        </div>

        {/* Explicit Post-Turn Moderator Follow-Up Controls (Zero Auto-Chaining) */}
        {!isSending && lastBotMessage && (
          <div className="px-4 py-2.5 border-t border-white/10 bg-black/30 flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-white/45 mr-1">
              Next step:
            </span>
            <button
              type="button"
              onClick={() => runExchange({ target: 'both', intent: 'continue' })}
              className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-[11px] font-bold flex items-center gap-1 transition-all"
            >
              <ArrowRight size={11} />
              <span>Continue Exchange</span>
            </button>
            <button
              type="button"
              onClick={() => runExchange({ target: 'a', intent: 'respond' })}
              className="px-2.5 py-1 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 text-cyan-200 text-[11px] font-bold transition-all"
            >
              Invite {shortName(figureA.name)}
            </button>
            <button
              type="button"
              onClick={() => runExchange({ target: 'b', intent: 'respond' })}
              className="px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-200 text-[11px] font-bold transition-all"
            >
              Invite {shortName(figureB.name)}
            </button>
            <button
              type="button"
              onClick={() =>
                runExchange({
                  target: lastBotMessage.slot === 'a' ? 'b' : 'a',
                  intent: 'challenge',
                  mode: 'disagreement',
                })
              }
              className="px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-200 text-[11px] font-bold transition-all"
            >
              Challenge Previous Point
            </button>
            <button
              type="button"
              onClick={() => runExchange({ target: 'both', intent: 'clarify' })}
              className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-white/75 text-[11px] font-bold transition-all"
            >
              Deepen Context
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="mx-5 my-3 px-4 py-2.5 rounded-xl bg-red-950/70 border border-red-500/40 text-red-200 text-xs flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <AlertTriangle size={14} className="shrink-0" />
              {errorMsg}
            </span>
            <button onClick={() => setErrorMsg(null)} className="underline shrink-0">
              Dismiss
            </button>
          </div>
        )}

        {/* Input + Explicit Speaker Target Selector */}
        <div className="p-4 border-t border-white/10 bg-black/50 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-white/45">
              Speak to:
            </span>
            {(
              [
                { id: 'both', label: 'Both Panelists' },
                { id: 'a', label: `Only ${shortName(figureA.name)}` },
                { id: 'b', label: `Only ${shortName(figureB.name)}` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSpeakerTarget(opt.id)}
                className={cn(
                  'px-2.5 py-1 rounded-lg border text-[10.5px] font-bold transition-all',
                  speakerTarget === opt.id
                    ? opt.id === 'a'
                      ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-100'
                      : opt.id === 'b'
                        ? 'bg-amber-500/20 border-amber-400/60 text-amber-100'
                        : 'bg-white/15 border-white/40 text-white'
                    : 'bg-white/5 border-white/10 text-white/55 hover:text-white'
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder={
                speakerTarget === 'a'
                  ? `Direct a question exclusively to ${figureA.name}…`
                  : speakerTarget === 'b'
                    ? `Direct a question exclusively to ${figureB.name}…`
                    : `Ask ${figureA.name} and ${figureB.name} to explore a topic (${activeModeMeta.label})…`
              }
              className="flex-1 px-4 py-3 rounded-xl bg-black/70 border border-cyan-500/30 focus:border-cyan-400 outline-none text-sm text-white"
            />
            {isSending ? (
              <button
                type="button"
                onClick={handleStopStream}
                className="px-5 py-3 rounded-xl font-black text-xs uppercase tracking-wider flex items-center gap-2 bg-red-600/85 hover:bg-red-500 text-white transition-all"
              >
                <StopCircle size={15} />
                <span className="hidden sm:inline">Stop</span>
              </button>
            ) : (
              <button
                onClick={() => handleSend()}
                disabled={!input.trim()}
                className={cn(
                  'px-5 py-3 rounded-xl font-black text-xs uppercase tracking-wider flex items-center gap-2 transition-all',
                  theme === 'futuristic' ? 'bg-cyan-500 text-black hover:bg-cyan-400' : 'bg-amber-600 text-white hover:bg-amber-500',
                  !input.trim() && 'opacity-45 cursor-not-allowed'
                )}
              >
                <Send size={15} />
                <span className="hidden sm:inline">
                  {speakerTarget === 'a'
                    ? `Ask ${shortName(figureA.name)}`
                    : speakerTarget === 'b'
                      ? `Ask ${shortName(figureB.name)}`
                      : 'Moderate'}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
