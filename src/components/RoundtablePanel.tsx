import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  Users,
  Crown,
  Lock,
  LogIn,
  Sparkles,
  Send,
  Loader2,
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
} from 'lucide-react';
import { useApp } from './Layout';
import { cn } from '../lib/utils';
import { HISTORICAL_FIGURES } from '../constants';
import { PLAN_LIMITS } from '../services/atlasService';
import { grantGrindOSXp } from '../services/ecosystemService';
import { sendRoundtableMessage } from '../services/gemini';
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
}

const FEATURED_MATCHUPS = [
  { label: 'Power & Diplomacy', a: 'cleopatra', b: 'caesar' },
  { label: 'Genius Across Time', a: 'einstein', b: 'da-vinci' },
  { label: 'Courage Under Fire', a: 'harriet-tubman', b: 'joan-of-arc' },
  { label: 'Science & Invention', a: 'turing', b: 'tesla' },
];

const DEBATE_STARTERS = [
  'Which invention or decision from your eras changed human history the most?',
  'Do bold risks or careful long-term planning decide who wins history?',
  'If both of you teamed up on one challenge today, what would each of you lead?',
];

function renderFormattedText(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-extrabold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <strong key={idx} className="font-extrabold">
          {part.slice(1, -1)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export const RoundtablePanel: React.FC = () => {
  const { theme, user, login, hasProAccess, activePlan, isTester, setMode, setPreferredStudyContext } = useApp();

  const [figureAId, setFigureAId] = useState<string>(HISTORICAL_FIGURES[0]?.id || 'cleopatra');
  const [figureBId, setFigureBId] = useState<string>(HISTORICAL_FIGURES[1]?.id || 'caesar');
  const [threadsByPair, setThreadsByPair] = useState<Record<string, RoundtableEntry[]>>({});
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const figureA = HISTORICAL_FIGURES.find((f) => f.id === figureAId) || HISTORICAL_FIGURES[0];
  const figureB =
    HISTORICAL_FIGURES.find((f) => f.id === figureBId && f.id !== figureA.id) ||
    HISTORICAL_FIGURES.find((f) => f.id !== figureA.id) ||
    HISTORICAL_FIGURES[1];

  const pairKey = `${figureA.id}__${figureB.id}`;
  const messages = threadsByPair[pairKey] || [];

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isSending, pairKey]);

  useEffect(() => {
    setSpeakingMsgId(null);
    stopSpeechNarration();
    return () => {
      stopSpeechNarration();
    };
  }, [pairKey]);

  const handleToggleSpeech = (msg: RoundtableEntry) => {
    if (speakingMsgId === msg.id) {
      stopSpeechNarration();
      setSpeakingMsgId(null);
      return;
    }
    setSpeakingMsgId(msg.id);
    speakHistoricalReply(msg.text, {
      pitch: msg.slot === 'a' ? 1.04 : 0.96,
      onEnd: () => setSpeakingMsgId((prev) => (prev === msg.id ? null : prev)),
      onError: () => setSpeakingMsgId((prev) => (prev === msg.id ? null : prev)),
    });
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

  const handleSend = async (textOverride?: string) => {
    const raw = typeof textOverride === 'string' ? textOverride : input;
    const clean = raw.trim();
    if (!clean || isSending || !hasProAccess) return;

    if (typeof textOverride !== 'string') setInput('');
    setErrorMsg(null);

    const userEntry: RoundtableEntry = {
      id: `rt-usr-${Date.now()}`,
      role: 'user',
      senderName: 'You (Moderator)',
      text: clean,
      slot: 'user',
      status: 'sent',
    };

    const existingThread = threadsByPair[pairKey] || [];
    const nextThreadBeforeReply = [...existingThread, userEntry];
    setThreadsByPair((prev) => ({
      ...prev,
      [pairKey]: nextThreadBeforeReply,
    }));

    setIsSending(true);
    try {
      const historyPayload = existingThread.map((m) => ({
        role: m.role === 'user' ? ('user' as const) : ('model' as const),
        speakerName: m.senderName,
        text: m.text,
      }));

      const turns = await sendRoundtableMessage({
        figureA: {
          id: figureA.id,
          name: figureA.name,
          period: figureA.period,
          systemPrompt: figureA.systemPrompt,
        },
        figureB: {
          id: figureB.id,
          name: figureB.name,
          period: figureB.period,
          systemPrompt: figureB.systemPrompt,
        },
        message: clean,
        history: historyPayload,
      });

      const botEntries: RoundtableEntry[] = turns.map((t, idx) => {
        const isA = t.speakerId === figureA.id;
        const matched = isA ? figureA : figureB;
        return {
          id: `rt-bot-${Date.now()}-${idx}`,
          role: 'bot',
          senderName: matched.name,
          speakerId: matched.id,
          avatar: matched.avatar,
          text: t.message,
          slot: isA ? 'a' : 'b',
          status: 'sent',
        };
      });

      setThreadsByPair((prev) => ({
        ...prev,
        [pairKey]: [...(prev[pairKey] || nextThreadBeforeReply), ...botEntries],
      }));
      grantGrindOSXp({
        category: 'knowledge',
        baseXp: 30,
        label: `Roundtable Debate: ${figureA.name} vs ${figureB.name}`,
      }).catch(() => {});
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to connect both panelists right now. Try again.');
    } finally {
      setIsSending(false);
    }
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
                Put any two historical icons in one room and moderate their live debate.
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
      {/* Matchup Builder */}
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
            <span className="text-xs opacity-65">Pick any 2 panelists to debate your prompt</span>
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Panelist A */}
          <div className="p-3.5 rounded-2xl border border-cyan-500/30 bg-cyan-950/20 flex items-center gap-3">
            <img
              src={figureA.avatar}
              alt={figureA.name}
              className="w-12 h-12 rounded-xl object-cover border border-cyan-400/60 shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="flex-1 min-w-0">
              <label className="text-[10px] font-black uppercase tracking-widest text-cyan-300 block mb-1">
                Panelist A
              </label>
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
          </div>

          {/* Panelist B */}
          <div className="p-3.5 rounded-2xl border border-amber-500/30 bg-amber-950/20 flex items-center gap-3">
            <img
              src={figureB.avatar}
              alt={figureB.name}
              className="w-12 h-12 rounded-xl object-cover border border-amber-400/60 shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="flex-1 min-w-0">
              <label className="text-[10px] font-black uppercase tracking-widest text-amber-300 block mb-1">
                Panelist B
              </label>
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
          </div>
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
          <div className="text-xs font-bold">
            <span className="text-cyan-300">{figureA.name}</span>
            <span className="mx-2 opacity-40">vs.</span>
            <span className="text-amber-300">{figureB.name}</span>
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
                onClick={() =>
                  setThreadsByPair((prev) => {
                    const next = { ...prev };
                    delete next[pairKey];
                    return next;
                  })
                }
                disabled={isSending}
                className="px-3 py-1.5 rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-bold flex items-center gap-1.5 disabled:opacity-40"
              >
                <Trash2 size={13} />
                <span>Clear</span>
              </button>
            </div>
          )}
        </div>

        {/* Messages */}
        <div ref={scrollRef} className="p-5 md:p-6 space-y-5 max-h-[520px] min-h-[320px] overflow-y-auto">
          {messages.length === 0 && (
            <div className="py-10 text-center flex flex-col items-center gap-4">
              <Users size={42} className="opacity-45 text-cyan-400" />
              <div className="space-y-1">
                <p className="text-lg font-black uppercase tracking-wider opacity-80">
                  Moderate the Roundtable
                </p>
                <p className="text-xs opacity-60 max-w-md mx-auto">
                  Pose a debate question to {figureA.name} and {figureB.name}, or pick a starter below.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 max-w-2xl">
                {DEBATE_STARTERS.map((starter, idx) => (
                  <button
                    key={idx}
                    disabled={isSending}
                    onClick={() => handleSend(starter)}
                    className="px-3.5 py-2 rounded-xl border border-cyan-500/25 bg-cyan-500/10 hover:bg-cyan-500/20 text-xs text-cyan-100 text-left flex items-center gap-2 transition-all"
                  >
                    <Sparkles size={13} className="shrink-0" />
                    <span>{starter}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={cn('flex gap-4 max-w-[92%]', msg.slot === 'user' ? 'ml-auto flex-row-reverse' : '')}
            >
              {msg.slot === 'user' ? (
                <div className="w-11 h-11 rounded-xl bg-purple-600/25 border border-purple-400/50 flex items-center justify-center shrink-0">
                  <UserIcon size={20} className="text-purple-200" />
                </div>
              ) : (
                <img
                  src={msg.avatar}
                  alt={msg.senderName}
                  className={cn(
                    'w-11 h-11 rounded-xl object-cover border-2 shrink-0',
                    msg.slot === 'a' ? 'border-cyan-400' : 'border-amber-400'
                  )}
                  referrerPolicy="no-referrer"
                />
              )}
              <div className="flex flex-col gap-1">
                <span
                  className={cn(
                    'text-[10px] font-black uppercase tracking-widest',
                    msg.slot === 'user'
                      ? 'text-right text-purple-300'
                      : msg.slot === 'a'
                        ? 'text-cyan-300'
                        : 'text-amber-300'
                  )}
                >
                  {msg.senderName}
                </span>
                <div
                  className={cn(
                    'p-4 rounded-2xl text-sm md:text-base leading-relaxed whitespace-pre-wrap border',
                    msg.slot === 'user'
                      ? 'bg-purple-600 text-white border-purple-400/40'
                      : msg.slot === 'a'
                        ? 'bg-cyan-950/35 border-cyan-500/30 text-white'
                        : 'bg-amber-950/35 border-amber-500/30 text-amber-50'
                  )}
                >
                  {renderFormattedText(msg.text)}
                </div>
                {msg.slot !== 'user' && isSpeechSynthesisSupported() && (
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
            </div>
          ))}

          {isSending && (
            <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-white/5 border border-white/10 w-fit">
              <Loader2 size={16} className="animate-spin text-cyan-400" />
              <span className="text-xs font-bold opacity-75">
                {figureA.name} & {figureB.name} are debating your question...
              </span>
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="mx-5 mb-3 px-4 py-2.5 rounded-xl bg-red-950/70 border border-red-500/40 text-red-200 text-xs flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <AlertTriangle size={14} />
              {errorMsg}
            </span>
            <button onClick={() => setErrorMsg(null)} className="underline">
              Dismiss
            </button>
          </div>
        )}

        {/* Input */}
        <div className="p-4 border-t border-white/10 bg-black/50 flex gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder={`Ask ${figureA.name} and ${figureB.name} to debate a topic...`}
            className="flex-1 px-4 py-3 rounded-xl bg-black/70 border border-cyan-500/30 focus:border-cyan-400 outline-none text-sm text-white"
          />
          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || isSending}
            className={cn(
              'px-5 py-3 rounded-xl font-black text-xs uppercase tracking-wider flex items-center gap-2 transition-all',
              theme === 'futuristic' ? 'bg-cyan-500 text-black hover:bg-cyan-400' : 'bg-amber-600 text-white',
              (!input.trim() || isSending) && 'opacity-45 cursor-not-allowed'
            )}
          >
            <Send size={15} />
            <span className="hidden sm:inline">Moderate</span>
          </button>
        </div>
      </div>
    </div>
  );
};
