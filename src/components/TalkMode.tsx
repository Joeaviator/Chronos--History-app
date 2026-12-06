import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from './Layout';
import { cn } from '../lib/utils';
import { HISTORICAL_FIGURES } from '../constants';
import { FigureCategory } from '../types';
import {
  sendCharacterMessage,
  checkBackendHealth,
  ConnectionState,
  ChatApiError,
  ChatHistoryTurn,
} from '../services/gemini';
import {
  Send,
  User,
  Users,
  Bot,
  ArrowLeft,
  RotateCcw,
  AlertTriangle,
  Wifi,
  WifiOff,
  Loader2,
  Trash2,
  Download,
  Copy,
  Check,
  Sparkles,
  LogIn,
  Volume2,
  Square,
  GraduationCap,
} from 'lucide-react';
import { db, doc, setDoc, increment } from '../firebase';
import { buildStudyMarkdown, downloadStudyNotesMarkdown } from '../lib/exportStudyCard';
import { GUEST_CHAT_LIMIT } from '../services/atlasService';
import { grantGrindOSXp } from '../services/ecosystemService';
import { RoundtablePanel } from './RoundtablePanel';
import { speakHistoricalReply, stopSpeechNarration, isSpeechSynthesisSupported } from '../lib/speechNarration';

const CATEGORIES: FigureCategory[] = ['Leader', 'Scientist', 'Thinker', 'Explorer', 'Artist', 'Warrior'];

interface ChatMessage {
  id: string;
  role: 'user' | 'bot';
  text: string;
  senderName: string;
  avatar: string;
  timestamp: number;
  status?: 'sending' | 'sent' | 'failed';
  errorMessage?: string;
  retryable?: boolean;
}

interface FigureConnectionInfo {
  state: ConnectionState;
  detail: string;
}

const USER_AVATAR = 'local-user-avatar';

const STUDY_PROMPT_STARTERS = [
  'Give me 3 key historical facts about your era for a school report.',
  'What was the hardest decision or mistake you ever faced?',
  'How would you explain your greatest idea to a curious student today?',
];

/**
 * Formats *Gasp* / *action* and **bold** spans as bold React nodes without raw asterisks.
 */
function renderFormattedChatText(text: string): React.ReactNode {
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

function generateMessageId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function loadStoredConversations(storageKey: string): Record<string, ChatMessage[]> {
  try {
    const raw = sessionStorage.getItem(storageKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, ChatMessage[]>;
    if (!parsed || typeof parsed !== 'object') return {};

    const normalized: Record<string, ChatMessage[]> = {};
    for (const [figId, msgs] of Object.entries(parsed)) {
      if (!Array.isArray(msgs)) continue;
      normalized[figId] = msgs.map((m) =>
        m.role === 'user' && m.status === 'sending'
          ? {
              ...m,
              status: 'failed',
              errorMessage: 'Previous transmission was interrupted. Click Retry to send.',
              retryable: true,
            }
          : m
      );
    }
    return normalized;
  } catch {
    return {};
  }
}

export const TalkMode: React.FC = () => {
  const {
    theme,
    user,
    login,
    hasProAccess,
    setMode,
    setPreferredStudyContext,
    preferredFigureId,
    setPreferredFigureId,
  } = useApp();
  const isSignedIn = Boolean(user?.uid);
  const storageKey = user?.uid ? `chronos_comm_history_${user.uid}` : null;
  const activeFigureStorageKey = user?.uid ? `chronos_active_figure_${user.uid}` : null;

  const [commTab, setCommTab] = useState<'solo' | 'roundtable'>('solo');
  const [selectedCategory, setSelectedCategory] = useState<FigureCategory | 'All'>('All');
  const [activeFigureId, setActiveFigureId] = useState<string | null>(() => {
    if (!activeFigureStorageKey) return null;
    try {
      const saved = sessionStorage.getItem(activeFigureStorageKey);
      return saved && HISTORICAL_FIGURES.some((f) => f.id === saved) ? saved : null;
    } catch {
      return null;
    }
  });
  const [isSelectionOpen, setIsSelectionOpen] = useState(() => !activeFigureId);
  const [conversationsByFigure, setConversationsByFigure] = useState<Record<string, ChatMessage[]>>(() =>
    storageKey ? loadStoredConversations(storageKey) : {}
  );
  const [streamingTextByFigure, setStreamingTextByFigure] = useState<Record<string, string>>({});
  const [connectionByFigure, setConnectionByFigure] = useState<Record<string, FigureConnectionInfo>>({});
  const [backendConfigured, setBackendConfigured] = useState<boolean | null>(null);
  const [input, setInput] = useState('');
  const [currentStatus, setCurrentStatus] = useState('');
  // Guest message counter resets to 0 on every page refresh (3 free messages per refresh)
  const [guestSessionChatCount, setGuestSessionChatCount] = useState(0);
  const [copiedNotes, setCopiedNotes] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Per-figure lock prevents duplicate sends/retries while a request is active for that figure
  const inFlightRef = useRef<Record<string, string | null>>({});
  // Always keep latest conversations accessible inside async callbacks without stale closures
  const conversationsRef = useRef(conversationsByFigure);
  conversationsRef.current = conversationsByFigure;

  // Wipe any leftover guest chat history from storage and reset locks when identity changes
  useEffect(() => {
    inFlightRef.current = {};
    setStreamingTextByFigure({});
    setConnectionByFigure({});

    try {
      sessionStorage.removeItem('chronos_comm_history_guest');
      sessionStorage.removeItem('chronos_active_figure_guest');
    } catch {
      // ignore
    }

    if (!storageKey || !activeFigureStorageKey) {
      setConversationsByFigure({});
      setActiveFigureId(null);
      setIsSelectionOpen(true);
      return;
    }

    setGuestSessionChatCount(0);
    setConversationsByFigure(loadStoredConversations(storageKey));
    try {
      const savedFig = sessionStorage.getItem(activeFigureStorageKey);
      if (savedFig && HISTORICAL_FIGURES.some((f) => f.id === savedFig)) {
        setActiveFigureId(savedFig);
        setIsSelectionOpen(false);
      } else {
        setActiveFigureId(null);
      }
    } catch {
      // ignore
    }
  }, [storageKey, activeFigureStorageKey]);

  // Honor cross-navigation from WWII Historical Figures or Study Hub
  useEffect(() => {
    if (!preferredFigureId) return;
    if (HISTORICAL_FIGURES.some((f) => f.id === preferredFigureId)) {
      setCommTab('solo');
      setActiveFigureId(preferredFigureId);
      setIsSelectionOpen(false);
    }
    setPreferredFigureId(null);
  }, [preferredFigureId, setPreferredFigureId]);

  // Persist active figure only for signed-in users
  useEffect(() => {
    if (!activeFigureStorageKey) return;
    try {
      if (activeFigureId) {
        sessionStorage.setItem(activeFigureStorageKey, activeFigureId);
      } else {
        sessionStorage.removeItem(activeFigureStorageKey);
      }
    } catch {
      // ignore
    }
  }, [activeFigureId, activeFigureStorageKey]);

  // Persist conversation history only for signed-in users (guests have no saved chat history)
  useEffect(() => {
    if (!storageKey) return;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(conversationsByFigure));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [conversationsByFigure, storageKey]);

  // Probe backend connectivity on mount
  useEffect(() => {
    let mounted = true;
    checkBackendHealth().then((health) => {
      if (!mounted) return;
      setBackendConfigured(health.ok && health.configured);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const filteredFigures =
    selectedCategory === 'All'
      ? HISTORICAL_FIGURES
      : HISTORICAL_FIGURES.filter((f) => f.category === selectedCategory);

  const activeFigure = HISTORICAL_FIGURES.find((f) => f.id === activeFigureId);
  const messages = activeFigureId ? conversationsByFigure[activeFigureId] || [] : [];
  const streamingText = activeFigureId ? streamingTextByFigure[activeFigureId] || '' : '';
  const isTyping = Boolean(activeFigureId && inFlightRef.current[activeFigureId]);
  const activeConnection: FigureConnectionInfo = activeFigureId
    ? connectionByFigure[activeFigureId] ||
      (backendConfigured === false
        ? { state: 'error', detail: 'AI service key not configured' }
        : { state: 'connected', detail: 'Link Active' })
    : { state: 'connected', detail: 'Link Active' };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, streamingText, isTyping, activeFigureId]);

  // Dynamic Character Flavor Status System
  useEffect(() => {
    if (!activeFigure) return;

    const updateStatus = () => {
      const statuses = activeFigure.statusMessages;
      const randomStatus = statuses[Math.floor(Math.random() * statuses.length)];
      setCurrentStatus(randomStatus);
    };

    updateStatus();
    const interval = setInterval(updateStatus, 8000);
    return () => clearInterval(interval);
  }, [activeFigureId, activeFigure]);

  useEffect(() => {
    setSpeakingMsgId(null);
    stopSpeechNarration();
    return () => {
      stopSpeechNarration();
    };
  }, [activeFigureId, commTab]);

  const handleToggleSpeech = (msg: ChatMessage) => {
    if (!hasProAccess) {
      setMode('shop');
      return;
    }
    if (speakingMsgId === msg.id) {
      stopSpeechNarration();
      setSpeakingMsgId(null);
      return;
    }
    setSpeakingMsgId(msg.id);
    speakHistoricalReply(msg.text, {
      onEnd: () => setSpeakingMsgId((prev) => (prev === msg.id ? null : prev)),
      onError: () => setSpeakingMsgId((prev) => (prev === msg.id ? null : prev)),
    });
  };

  const handleQuizFromChat = () => {
    if (!activeFigure) return;
    if (!hasProAccess) {
      setMode('shop');
      return;
    }
    const transcript = buildCleanHistory(messages)
      .slice(-8)
      .map((t) => `${t.role === 'user' ? 'Student' : activeFigure.name}: ${t.text}`)
      .join('\n\n');
    setPreferredStudyContext({
      topic: `Interview with ${activeFigure.name}`,
      era: activeFigure.period,
      conversationContext: transcript,
    });
    setMode('scholar');
  };

  const trackForecastSuccess = useCallback(() => {
    if (!user) return;
    const progressRef = doc(db, 'users', user.uid, 'progress', 'data');
    setDoc(
      progressRef,
      {
        uid: user.uid,
        forecasts_generated: increment(1),
      },
      { merge: true }
    ).catch((err) => console.error('Error tracking forecast:', err));
  }, [user]);

  const setFigureConnection = useCallback((figureId: string, state: ConnectionState, detail?: string) => {
    setConnectionByFigure((prev) => ({
      ...prev,
      [figureId]: {
        state,
        detail:
          detail ||
          (state === 'connected'
            ? 'Link Active'
            : state === 'connecting'
              ? 'Transmitting...'
              : state === 'retrying'
                ? 'Reconnecting...'
                : 'Connection Interrupted'),
      },
    }));
  }, []);

  const buildCleanHistory = (thread: ChatMessage[], stopBeforeMsgId?: string): ChatHistoryTurn[] => {
    const slice = stopBeforeMsgId
      ? thread.slice(0, Math.max(0, thread.findIndex((m) => m.id === stopBeforeMsgId)))
      : thread;

    return slice
      .filter((m) => m.status !== 'failed' && m.status !== 'sending' && m.text.trim().length > 0)
      .map((m) => ({
        role: m.role === 'user' ? ('user' as const) : ('model' as const),
        text: m.text.trim(),
      }));
  };

  const executeTransmission = useCallback(
    async (figureId: string, userMsgId: string, userMsgText: string, historyTurns: ChatHistoryTurn[]) => {
      const figure = HISTORICAL_FIGURES.find((f) => f.id === figureId);
      if (!figure) return;

      inFlightRef.current[figureId] = userMsgId;
      setFigureConnection(figureId, 'connecting', 'Transmitting...');
      setStreamingTextByFigure((prev) => ({ ...prev, [figureId]: '' }));

      try {
        const replyText = await sendCharacterMessage({
          figureId: figure.id,
          figurePrompt: figure.systemPrompt,
          message: userMsgText,
          history: historyTurns,
          onChunk: (partial) => {
            setStreamingTextByFigure((prev) => ({ ...prev, [figureId]: partial }));
          },
          onStatusChange: (state, detail) => {
            setFigureConnection(figureId, state, detail);
          },
        });

        const botMsgId = `bot-${userMsgId}`;
        setConversationsByFigure((prev) => {
          const thread = prev[figureId] || [];
          const updatedThread = thread.map((m) =>
            m.id === userMsgId
              ? { ...m, status: 'sent' as const, errorMessage: undefined, retryable: undefined }
              : m
          );

          // Prevent duplicate bot replies for the same userMsgId
          if (updatedThread.some((m) => m.id === botMsgId)) {
            return { ...prev, [figureId]: updatedThread };
          }

          const botMessage: ChatMessage = {
            id: botMsgId,
            role: 'bot',
            text: replyText,
            senderName: figure.name,
            avatar: figure.avatar,
            timestamp: Date.now(),
            status: 'sent',
          };

          // Place bot reply immediately after the retried user message if newer messages exist, otherwise append
          const userIdx = updatedThread.findIndex((m) => m.id === userMsgId);
          if (userIdx !== -1 && userIdx < updatedThread.length - 1) {
            const copy = [...updatedThread];
            copy.splice(userIdx + 1, 0, botMessage);
            return { ...prev, [figureId]: copy };
          }

          return { ...prev, [figureId]: [...updatedThread, botMessage] };
        });

        setBackendConfigured(true);
        setFigureConnection(figureId, 'connected', 'Link Active');
        if (!isSignedIn) {
          setGuestSessionChatCount((prev) => prev + 1);
        }
        trackForecastSuccess();
        if (isSignedIn) {
          grantGrindOSXp({
            category: 'knowledge',
            baseXp: 20,
            label: `Comm-Link Forecast: ${figure.name}`,
          }).catch(() => {});
        }
      } catch (err) {
        const errorMessage =
          err instanceof ChatApiError || err instanceof Error
            ? err.message
            : 'Unable to reach this historical figure right now.';
        const retryable = err instanceof ChatApiError ? err.retryable : true;

        setConversationsByFigure((prev) => {
          const thread = prev[figureId] || [];
          return {
            ...prev,
            [figureId]: thread.map((m) =>
              m.id === userMsgId
                ? { ...m, status: 'failed' as const, errorMessage, retryable }
                : m
            ),
          };
        });

        setFigureConnection(figureId, 'error', errorMessage);
      } finally {
        inFlightRef.current[figureId] = null;
        setStreamingTextByFigure((prev) => {
          const next = { ...prev };
          delete next[figureId];
          return next;
        });
      }
    },
    [setFigureConnection, trackForecastSuccess, isSignedIn]
  );

  const guestLimitReached = !isSignedIn && guestSessionChatCount >= GUEST_CHAT_LIMIT;

  const sendTextMessage = async (textOverride?: string) => {
    const raw = typeof textOverride === 'string' ? textOverride : input;
    if (!raw.trim() || !activeFigure) return;
    if (inFlightRef.current[activeFigure.id]) return;
    if (guestLimitReached) return;

    const userMsg = raw.trim();
    const userMsgId = generateMessageId('usr');
    const currentThread = conversationsRef.current[activeFigure.id] || [];
    const historyTurns = buildCleanHistory(currentThread);

    if (typeof textOverride !== 'string') {
      setInput('');
    }

    const newUserMessage: ChatMessage = {
      id: userMsgId,
      role: 'user',
      text: userMsg,
      senderName: 'You',
      avatar: USER_AVATAR,
      timestamp: Date.now(),
      status: 'sending',
    };

    setConversationsByFigure((prev) => ({
      ...prev,
      [activeFigure.id]: [...(prev[activeFigure.id] || []), newUserMessage],
    }));

    await executeTransmission(activeFigure.id, userMsgId, userMsg, historyTurns);
  };

  const handleSend = () => sendTextMessage();

  const handleCopyNotes = async () => {
    if (!activeFigure || messages.length === 0) return;
    const md = buildStudyMarkdown(
      activeFigure.name,
      activeFigure.period,
      activeFigure.description,
      messages
    );
    try {
      await navigator.clipboard.writeText(md);
      setCopiedNotes(true);
      setTimeout(() => setCopiedNotes(false), 2000);
    } catch {
      downloadStudyNotesMarkdown(
        activeFigure.name,
        activeFigure.period,
        activeFigure.description,
        messages
      );
    }
  };

  const handleDownloadNotes = () => {
    if (!activeFigure || messages.length === 0) return;
    downloadStudyNotesMarkdown(
      activeFigure.name,
      activeFigure.period,
      activeFigure.description,
      messages
    );
  };

  const handleRetryMessage = async (msgId: string) => {
    if (!activeFigure) return;
    if (inFlightRef.current[activeFigure.id]) return;

    const currentThread = conversationsRef.current[activeFigure.id] || [];
    const targetMsg = currentThread.find((m) => m.id === msgId && m.role === 'user');
    if (!targetMsg) return;

    const historyTurns = buildCleanHistory(currentThread, msgId);

    setConversationsByFigure((prev) => ({
      ...prev,
      [activeFigure.id]: (prev[activeFigure.id] || []).map((m) =>
        m.id === msgId
          ? { ...m, status: 'sending' as const, errorMessage: undefined }
          : m
      ),
    }));

    await executeTransmission(activeFigure.id, msgId, targetMsg.text, historyTurns);
  };

  const handleClearActiveChat = () => {
    if (!activeFigureId || inFlightRef.current[activeFigureId]) return;
    setConversationsByFigure((prev) => {
      const next = { ...prev };
      delete next[activeFigureId];
      return next;
    });
    setFigureConnection(activeFigureId, 'connected', 'Link Active');
  };

  if (!activeFigureId) {
    return (
      <div className="p-8 max-w-7xl mx-auto pb-32">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-10"
        >
          <h2
            className={cn(
              'text-6xl font-black mb-4 tracking-tighter',
              theme === 'futuristic' ? 'text-white' : 'text-amber-100 font-serif italic'
            )}
          >
            {theme === 'futuristic' ? 'Comm-Link: Character Hub' : 'The Hall of Ancestors'}
          </h2>
          <p className="text-xl opacity-60">
            Connect with the most influential minds across all of human history.
          </p>

          <div className="inline-flex items-center gap-2 p-1.5 rounded-2xl border border-white/10 bg-black/50 mt-8">
            <button
              onClick={() => setCommTab('solo')}
              className={cn(
                'px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all',
                commTab === 'solo'
                  ? theme === 'futuristic'
                    ? 'bg-cyan-500 text-black shadow'
                    : 'bg-amber-600 text-white shadow'
                  : 'text-white/70 hover:text-white hover:bg-white/5'
              )}
            >
              <User size={15} />
              <span>1-on-1 Interview</span>
            </button>
            <button
              onClick={() => setCommTab('roundtable')}
              className={cn(
                'px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all',
                commTab === 'roundtable'
                  ? theme === 'futuristic'
                    ? 'bg-cyan-500 text-black shadow'
                    : 'bg-amber-600 text-white shadow'
                  : 'text-white/70 hover:text-white hover:bg-white/5'
              )}
            >
              <Users size={15} />
              <span>Roundtable Debate</span>
              <span className="px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-300 text-[9px] font-black">
                PRO
              </span>
            </button>
          </div>
        </motion.div>

        {commTab === 'roundtable' ? (
          <RoundtablePanel />
        ) : (
          <>
        {/* Category Filter */}
        <div className="flex flex-wrap justify-center gap-3 mb-12">
          <button
            onClick={() => setSelectedCategory('All')}
            className={cn(
              'px-6 py-3 rounded-full text-sm font-bold transition-all',
              selectedCategory === 'All'
                ? theme === 'futuristic'
                  ? 'bg-cyan-500 text-black'
                  : 'bg-amber-600 text-white'
                : theme === 'futuristic'
                  ? 'bg-white/5 text-white hover:bg-white/10'
                  : 'bg-amber-900/20 text-amber-200 hover:bg-amber-900/40'
            )}
          >
            All Roles
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                'px-6 py-3 rounded-full text-sm font-bold transition-all',
                selectedCategory === cat
                  ? theme === 'futuristic'
                    ? 'bg-cyan-500 text-black'
                    : 'bg-amber-600 text-white'
                  : theme === 'futuristic'
                    ? 'bg-white/5 text-white hover:bg-white/10'
                    : 'bg-amber-900/20 text-amber-200 hover:bg-amber-900/40'
              )}
            >
              {cat}s
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          <AnimatePresence mode="popLayout">
            {filteredFigures.map((figure, i) => {
              const savedCount = (conversationsByFigure[figure.id] || []).length;
              return (
                <motion.button
                  key={figure.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.45, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
                  whileHover={{ y: -8, scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    setActiveFigureId(figure.id);
                    setIsSelectionOpen(false);
                  }}
                  className={cn(
                    'p-8 rounded-[40px] text-left transition-all group relative overflow-hidden flex flex-col gap-6 sheen-hover',
                    theme === 'futuristic' ? 'hologram-panel' : 'temple-panel'
                  )}
                >
                  {/* Theme-specific Overlays */}
                  {theme === 'futuristic' ? (
                    <div className="absolute inset-0 pointer-events-none">
                      <div className="absolute top-0 left-0 w-full h-1 bg-cyan-500/20 group-hover:bg-cyan-500/60 transition-colors" />
                      <div className="absolute top-0 right-0 w-1 h-full bg-cyan-500/10" />
                      <div className="absolute bottom-0 left-0 w-full h-[1px] bg-cyan-500/5" />
                      <div className="absolute top-2 left-2 text-[8px] font-mono text-cyan-500/30 uppercase tracking-tighter">
                        Identity Verified
                      </div>
                    </div>
                  ) : (
                    <div className="absolute inset-0 pointer-events-none">
                      <div className="absolute inset-2 border border-amber-900/20 rounded-[32px]" />
                      <div className="absolute top-4 left-1/2 -translate-x-1/2 text-[10px] text-amber-500/20 rune-glow">
                        ᚹᚺᚻ
                      </div>
                    </div>
                  )}

                  <div className="flex gap-6 items-center relative z-10">
                    <img
                      src={figure.avatar}
                      alt={figure.name}
                      className={cn(
                        'w-24 h-24 rounded-2xl object-cover border-2 visual-style transition-all duration-500 group-hover:scale-110',
                        theme === 'futuristic'
                          ? 'border-cyan-400/30 group-hover:border-cyan-400'
                          : 'border-amber-900/30 group-hover:border-amber-600'
                      )}
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <h3
                        className={cn(
                          'text-3xl font-black mb-1',
                          theme === 'futuristic' ? 'text-white' : 'text-amber-100 font-serif'
                        )}
                      >
                        {figure.name}
                      </h3>
                      <p className="opacity-40 text-[10px] tracking-widest uppercase font-bold">
                        {figure.category} • {figure.period}
                      </p>
                      {savedCount > 0 && (
                        <span
                          className={cn(
                            'inline-block mt-2 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider',
                            theme === 'futuristic'
                              ? 'bg-cyan-500/20 text-cyan-300'
                              : 'bg-amber-600/20 text-amber-300'
                          )}
                        >
                          {savedCount} {savedCount === 1 ? 'message' : 'messages'} in session
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-sm opacity-60 line-clamp-2">{figure.description}</p>

                  <div className="flex flex-wrap gap-2 mt-auto">
                    {figure.personalityTraits.map((trait) => (
                      <span
                        key={trait}
                        className={cn(
                          'px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest',
                          theme === 'futuristic'
                            ? 'bg-cyan-500/10 text-cyan-400'
                            : 'bg-amber-900/20 text-amber-500'
                        )}
                      >
                        {trait}
                      </span>
                    ))}
                  </div>
                </motion.button>
              );
            })}
          </AnimatePresence>
        </div>
          </>
        )}
      </div>
    );
  }

  const selectFigure = (figureId: string) => {
    if (!isSignedIn) {
      // Guests do not keep cross-character chat history
      setConversationsByFigure({});
    }
    setActiveFigureId(figureId);
    setIsSelectionOpen(false);
  };

  const leaveConversationToHub = () => {
    if (!isSignedIn) {
      setConversationsByFigure({});
    }
    setActiveFigureId(null);
  };

  return (
    <div className="h-full min-h-0 flex flex-col relative">

      {/* Character Selection Overlay */}
      <AnimatePresence>
        {isSelectionOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute inset-x-0 top-0 z-40 p-6"
          >
            <div
              className={cn(
                'max-w-4xl mx-auto p-8 rounded-[40px] shadow-2xl relative overflow-hidden',
                theme === 'futuristic' ? 'hologram-panel' : 'temple-panel'
              )}
            >
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-6">
                  <button
                    onClick={leaveConversationToHub}
                    className={cn(
                      'p-3 rounded-xl transition-all',
                      theme === 'futuristic'
                        ? 'bg-cyan-500/10 text-white hover:bg-cyan-500/20'
                        : 'bg-amber-900/20 text-amber-100 hover:bg-amber-900/40'
                    )}
                  >
                    <ArrowLeft size={20} />
                  </button>
                  <h3
                    className={cn(
                      'text-2xl font-black',
                      theme === 'futuristic' ? 'text-white' : 'text-amber-100 font-serif'
                    )}
                  >
                    Switch Character
                  </h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedCategory(cat)}
                      className={cn(
                        'px-3 py-1 rounded-lg text-[10px] font-bold uppercase transition-all',
                        selectedCategory === cat
                          ? theme === 'futuristic'
                            ? 'bg-cyan-500 text-black'
                            : 'bg-amber-600 text-white'
                          : theme === 'futuristic'
                            ? 'bg-white/5 text-white'
                            : 'bg-amber-900/20 text-amber-200'
                      )}
                    >
                      {cat}
                    </button>
                  ))}
                  <button
                    onClick={() => setSelectedCategory('All')}
                    className={cn(
                      'px-3 py-1 rounded-lg text-[10px] font-bold uppercase transition-all',
                      selectedCategory === 'All'
                        ? theme === 'futuristic'
                          ? 'bg-cyan-500 text-black'
                          : 'bg-amber-600 text-white'
                        : theme === 'futuristic'
                          ? 'bg-white/5 text-white'
                          : 'bg-amber-900/20 text-amber-200'
                    )}
                  >
                    All
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-h-[60vh] overflow-y-auto p-2">
                {filteredFigures.map((figure) => (
                  <button
                    key={figure.id}
                    onClick={() => selectFigure(figure.id)}
                    className={cn(
                      'p-8 rounded-[32px] transition-all duration-300 text-left group relative border-2',
                      activeFigureId === figure.id
                        ? theme === 'futuristic'
                          ? 'bg-cyan-500/20 border-cyan-400'
                          : 'bg-amber-900/40 border-amber-500'
                        : 'bg-black/20 border-transparent hover:bg-black/40'
                    )}
                  >
                    <div className="flex gap-6 items-center mb-6">
                      <img
                        src={figure.avatar}
                        alt={figure.name}
                        className={cn(
                          'w-20 h-20 rounded-2xl object-cover border-2 visual-style',
                          activeFigureId === figure.id
                            ? theme === 'futuristic'
                              ? 'border-cyan-400 neon-glow'
                              : 'border-amber-500 torch-glow'
                            : 'border-transparent opacity-60 group-hover:opacity-100'
                        )}
                        referrerPolicy="no-referrer"
                      />
                      <div>
                        <h4
                          className={cn(
                            'font-black text-xl mb-1',
                            theme === 'futuristic' ? 'text-white' : 'text-amber-100'
                          )}
                        >
                          {figure.name}
                        </h4>
                        <p className="text-[10px] uppercase tracking-widest opacity-40 font-black">
                          {figure.role}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {figure.personalityTraits.map((trait) => (
                        <span
                          key={trait}
                          className={cn(
                            'px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-widest',
                            theme === 'futuristic'
                              ? 'bg-cyan-500/10 text-cyan-400'
                              : 'bg-amber-900/20 text-amber-500'
                          )}
                        >
                          {trait}
                        </span>
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Maximized Chat Area */}
      <div className="flex-1 min-h-0 flex flex-col max-w-5xl mx-auto w-full px-4 pt-3 pb-4 gap-3 relative">
        {/* Solid Non-Overlapping Active Figure Header Bar */}
        <div
          className={cn(
            'shrink-0 flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl border backdrop-blur-xl relative z-20',
            theme === 'futuristic'
              ? 'bg-[#080d14]/95 border-cyan-500/20 shadow-lg'
              : 'bg-[#1a130c]/95 border-amber-800/30 shadow-lg'
          )}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <button
              onClick={leaveConversationToHub}
              title="Back to Character Hub"
              className={cn(
                'p-2.5 rounded-xl transition-all shrink-0',
                theme === 'futuristic'
                  ? 'bg-white/5 text-white hover:bg-cyan-500/20'
                  : 'bg-amber-900/20 text-amber-100 hover:bg-amber-900/40'
              )}
            >
              <ArrowLeft size={18} />
            </button>
            <div className="relative shrink-0">
              <img
                src={activeFigure?.avatar}
                alt={activeFigure?.name}
                className={cn(
                  'w-11 h-11 rounded-xl object-cover border visual-style',
                  theme === 'futuristic' ? 'border-cyan-500' : 'border-amber-600'
                )}
                referrerPolicy="no-referrer"
              />
              <div
                className={cn(
                  'absolute -bottom-1 -right-1 w-3 h-3 rounded-full border-2 border-black',
                  activeConnection.state === 'connected' && 'bg-emerald-500',
                  (activeConnection.state === 'connecting' || activeConnection.state === 'retrying') &&
                    'bg-amber-400 animate-pulse',
                  activeConnection.state === 'error' && 'bg-red-500'
                )}
              />
            </div>
            <div className="min-w-0">
              <p
                className={cn(
                  'font-black text-sm truncate',
                  theme === 'futuristic' ? 'text-white' : 'text-amber-100'
                )}
              >
                {activeFigure?.name}
              </p>
              <p className="text-[10px] uppercase tracking-[0.18em] opacity-60 font-bold truncate">
                {currentStatus}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Connection Status Indicator */}
            <div
              className={cn(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold border',
                activeConnection.state === 'connected' &&
                  'bg-emerald-500/10 border-emerald-500/30 text-emerald-300',
                (activeConnection.state === 'connecting' || activeConnection.state === 'retrying') &&
                  'bg-amber-500/10 border-amber-500/30 text-amber-300',
                activeConnection.state === 'error' &&
                  'bg-red-500/10 border-red-500/40 text-red-300'
              )}
            >
              {activeConnection.state === 'connected' && <Wifi size={13} />}
              {(activeConnection.state === 'connecting' || activeConnection.state === 'retrying') && (
                <Loader2 size={13} className="animate-spin" />
              )}
              {activeConnection.state === 'error' && <WifiOff size={13} />}
              <span className="max-w-[190px] truncate">
                {activeConnection.state === 'connected'
                  ? 'Link Active'
                  : activeConnection.state === 'connecting'
                    ? 'Transmitting...'
                    : activeConnection.state === 'retrying'
                      ? activeConnection.detail
                      : 'Connection Interrupted'}
              </span>
            </div>

            <button
              onClick={() => setIsSelectionOpen((prev) => !prev)}
              title="Switch Historical Figure"
              className={cn(
                'p-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all',
                theme === 'futuristic'
                  ? 'border-white/10 text-cyan-300 hover:bg-cyan-500/15'
                  : 'border-amber-800/40 text-amber-200 hover:bg-amber-900/30'
              )}
            >
              <Users size={14} />
              <span className="hidden md:inline">Switch</span>
            </button>

            {messages.length > 0 && (
              <>
                <button
                  onClick={handleCopyNotes}
                  title="Copy interview transcript as Markdown"
                  className={cn(
                    'p-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all',
                    theme === 'futuristic'
                      ? 'border-white/10 text-white/70 hover:text-white hover:bg-white/10'
                      : 'border-amber-900/30 text-amber-200/80 hover:text-amber-100 hover:bg-amber-900/30'
                  )}
                >
                  {copiedNotes ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                  <span className="hidden lg:inline">{copiedNotes ? 'Copied' : 'Copy'}</span>
                </button>

                <button
                  onClick={handleDownloadNotes}
                  title="Download study sheet (.md)"
                  className={cn(
                    'p-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all',
                    theme === 'futuristic'
                      ? 'border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/15'
                      : 'border-amber-700/40 text-amber-300 hover:bg-amber-900/30'
                  )}
                >
                  <Download size={14} />
                  <span className="hidden sm:inline">Study Sheet</span>
                </button>

                {messages.length >= 2 && (
                  <button
                    onClick={handleQuizFromChat}
                    title={hasProAccess ? 'Generate flashcards & quiz from this interview' : 'Pro feature — Unlock in Star Shop'}
                    className={cn(
                      'p-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all',
                      hasProAccess
                        ? 'border-amber-400/40 bg-amber-400/15 text-amber-200 hover:bg-amber-400/25'
                        : 'border-white/15 bg-white/5 text-white/75 hover:bg-white/10'
                    )}
                  >
                    <GraduationCap size={14} />
                    <span className="hidden sm:inline">Quiz Me</span>
                    {!hasProAccess && (
                      <span className="px-1 py-0.5 rounded bg-amber-400/25 text-amber-300 text-[9px] font-black">
                        PRO
                      </span>
                    )}
                  </button>
                )}

                <button
                  onClick={handleClearActiveChat}
                  disabled={isTyping}
                  title="Start a new conversation with this character"
                  className={cn(
                    'p-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all',
                    theme === 'futuristic'
                      ? 'border-white/10 text-white/60 hover:text-white hover:bg-white/10'
                      : 'border-amber-900/30 text-amber-200/70 hover:text-amber-100 hover:bg-amber-900/30',
                    isTyping && 'opacity-40 cursor-not-allowed'
                  )}
                >
                  <Trash2 size={14} />
                  <span className="hidden sm:inline">Clear</span>
                </button>
              </>
            )}
          </div>
        </div>

        {activeFigure?.systemPrompt.startsWith('HISTORICAL_SERIOUS_TONE:') && (
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-4 py-2 rounded-xl border border-amber-500/35 bg-amber-950/40 text-amber-100 text-xs">
            <div className="flex items-center gap-2">
              <AlertTriangle size={14} className="text-amber-400 shrink-0" />
              <span>
                <strong>Fictional AI Educational Reconstruction:</strong> Responses reflect historical context for study purposes only and are not genuine archival quotations.
              </span>
            </div>
            <button
              onClick={() => setMode('wwii')}
              className="px-2.5 py-1 rounded-lg border border-amber-400/35 bg-amber-500/15 hover:bg-amber-500/25 text-[11px] font-bold uppercase tracking-wider text-amber-200 transition-colors"
            >
              Return to WWII Archive
            </button>
          </div>
        )}

        <div
          ref={scrollRef}
          className={cn(
            'flex-1 min-h-0 overflow-y-auto p-6 md:p-8 space-y-6 rounded-[28px] relative scroll-smooth',
            theme === 'futuristic'
              ? 'bg-black/45 border border-white/10'
              : 'bg-black/25 border border-amber-900/25'
          )}
        >
          {/* Background Texture */}
          <div className="fixed inset-0 pointer-events-none opacity-5">
            {theme === 'futuristic' ? (
              <div className="w-full h-full bg-[url('https://www.transparenttextures.com/patterns/grid-me.png')]" />
            ) : (
              <div className="w-full h-full bg-[url('https://www.transparenttextures.com/patterns/old-map.png')]" />
            )}
          </div>

          {messages.length === 0 && (
            <div className="text-center py-16 md:py-24 flex flex-col items-center gap-6 relative z-10">
              <div
                className={cn(
                  'p-7 rounded-full opacity-50',
                  theme === 'futuristic'
                    ? 'bg-cyan-500/10 text-cyan-400'
                    : 'bg-amber-800/10 text-amber-500'
                )}
              >
                <Bot size={52} />
              </div>
              <div className="space-y-2">
                <p className="text-2xl font-black tracking-[0.2em] uppercase opacity-60">
                  {theme === 'futuristic' ? 'Ready to Chat' : 'The Ancestors Await'}
                </p>
                <p className="text-xs opacity-50 max-w-md mx-auto">
                  Ask a question for research, homework, or curiosity — or pick a starter below.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2.5 max-w-2xl">
                {STUDY_PROMPT_STARTERS.map((starter, idx) => (
                  <button
                    key={idx}
                    onClick={() => sendTextMessage(starter)}
                    disabled={isTyping || guestLimitReached}
                    className={cn(
                      'px-4 py-2.5 rounded-xl border text-xs font-medium text-left flex items-center gap-2 transition-all',
                      theme === 'futuristic'
                        ? 'bg-cyan-500/10 border-cyan-500/25 text-cyan-200 hover:bg-cyan-500/20'
                        : 'bg-amber-900/20 border-amber-700/30 text-amber-100 hover:bg-amber-900/40',
                      (isTyping || guestLimitReached) && 'opacity-40 cursor-not-allowed'
                    )}
                  >
                    <Sparkles size={13} className="shrink-0" />
                    <span>{starter}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                'flex gap-8 max-w-[90%] relative z-10',
                msg.role === 'user' ? 'ml-auto flex-row-reverse' : ''
              )}
            >
              <div className="flex-shrink-0">
                {msg.role === 'user' ? (
                  <div
                    className={cn(
                      'w-16 h-16 rounded-2xl border-2 shadow-2xl flex items-center justify-center',
                      theme === 'futuristic'
                        ? 'bg-purple-600/20 border-purple-500 text-purple-300'
                        : 'bg-amber-900/40 border-amber-800 text-amber-200'
                    )}
                  >
                    <User size={26} />
                  </div>
                ) : (
                  <img
                    src={msg.avatar}
                    alt={msg.senderName}
                    className={cn(
                      'w-16 h-16 rounded-2xl object-cover border-2 shadow-2xl visual-style',
                      theme === 'futuristic' ? 'border-cyan-500' : 'border-amber-600'
                    )}
                    referrerPolicy="no-referrer"
                  />
                )}
              </div>
              <div className="flex flex-col gap-2">
                <span
                  className={cn(
                    'text-[10px] font-black uppercase tracking-widest opacity-50',
                    msg.role === 'user' ? 'text-right' : 'text-left'
                  )}
                >
                  {msg.senderName}
                </span>
                <div
                  className={cn(
                    'p-6 md:p-7 rounded-[28px] shadow-2xl transition-all text-base md:text-lg leading-relaxed whitespace-pre-wrap',
                    msg.role === 'user'
                      ? theme === 'futuristic'
                        ? 'bg-purple-600 text-white'
                        : 'bg-amber-900 text-amber-50'
                      : theme === 'futuristic'
                        ? 'hologram-panel bg-white/5 text-white'
                        : 'temple-panel bg-[#2a2118] text-amber-100',
                    msg.status === 'failed' && 'border-2 border-red-400/70 opacity-90'
                  )}
                >
                  {renderFormattedChatText(msg.text)}
                </div>

                {msg.role === 'bot' && isSpeechSynthesisSupported() && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleToggleSpeech(msg)}
                      title={hasProAccess ? 'Read historical reply aloud' : 'Voice Narration is a Pro perk — click to open Star Shop'}
                      className={cn(
                        'px-3 py-1 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 transition-all w-fit',
                        speakingMsgId === msg.id
                          ? 'bg-cyan-500 text-black border-cyan-300'
                          : hasProAccess
                            ? 'bg-white/5 border-white/15 text-white/75 hover:text-white hover:bg-white/10'
                            : 'bg-amber-400/10 border-amber-400/30 text-amber-300 hover:bg-amber-400/20'
                      )}
                    >
                      {speakingMsgId === msg.id ? <Square size={11} className="fill-current" /> : <Volume2 size={12} />}
                      <span>
                        {speakingMsgId === msg.id ? 'Stop Audio' : hasProAccess ? 'Listen' : 'Listen · PRO'}
                      </span>
                    </button>
                  </div>
                )}

                {msg.role === 'user' && msg.status === 'failed' && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-3 mt-1 px-4 py-3 rounded-2xl bg-red-950/70 border border-red-500/40 text-red-200 text-xs">
                    <div className="flex items-center gap-2">
                      <AlertTriangle size={15} className="text-red-400 flex-shrink-0" />
                      <span>{msg.errorMessage || 'Message failed to deliver.'}</span>
                    </div>
                    <button
                      onClick={() => handleRetryMessage(msg.id)}
                      disabled={isTyping}
                      className={cn(
                        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold uppercase tracking-wider text-[11px] bg-red-500 text-white hover:bg-red-400 transition-colors self-end sm:self-auto flex-shrink-0',
                        isTyping && 'opacity-50 cursor-not-allowed'
                      )}
                    >
                      <RotateCcw size={13} />
                      Retry
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          ))}

          {isTyping && (
            <div className="flex gap-8 relative z-10">
              <div className="flex-shrink-0">
                <img
                  src={activeFigure?.avatar}
                  alt="Responding..."
                  className={cn(
                    'w-16 h-16 rounded-2xl object-cover border-2 animate-pulse visual-style',
                    theme === 'futuristic' ? 'border-cyan-500' : 'border-amber-600'
                  )}
                  referrerPolicy="no-referrer"
                />
              </div>
              {streamingText ? (
                <div className="flex flex-col gap-2 max-w-[90%]">
                  <span className="text-[10px] font-black uppercase tracking-widest opacity-50">
                    {activeFigure?.name}
                  </span>
                  <div
                    className={cn(
                      'p-6 md:p-7 rounded-[28px] shadow-2xl text-base md:text-lg leading-relaxed whitespace-pre-wrap',
                      theme === 'futuristic'
                        ? 'hologram-panel bg-white/5 text-white'
                        : 'temple-panel bg-[#2a2118] text-amber-100'
                    )}
                  >
                    {renderFormattedChatText(streamingText)}
                    <span className="inline-block w-2 h-5 ml-1 bg-current animate-pulse align-middle" />
                  </div>
                </div>
              ) : (
                <div
                  className={cn(
                    'flex gap-3 items-center px-6 py-5 rounded-[32px]',
                    theme === 'futuristic' ? 'hologram-panel bg-white/5' : 'temple-panel bg-white/5'
                  )}
                >
                  <motion.div
                    animate={{ scale: [1, 1.4, 1], opacity: [0.4, 1, 0.4] }}
                    transition={{ repeat: Infinity, duration: 1 }}
                    className={cn('w-2.5 h-2.5 rounded-full', theme === 'futuristic' ? 'bg-cyan-400' : 'bg-amber-400')}
                  />
                  <motion.div
                    animate={{ scale: [1, 1.4, 1], opacity: [0.4, 1, 0.4] }}
                    transition={{ repeat: Infinity, duration: 1, delay: 0.2 }}
                    className={cn('w-2.5 h-2.5 rounded-full', theme === 'futuristic' ? 'bg-cyan-400' : 'bg-amber-400')}
                  />
                  <motion.div
                    animate={{ scale: [1, 1.4, 1], opacity: [0.4, 1, 0.4] }}
                    transition={{ repeat: Infinity, duration: 1, delay: 0.4 }}
                    className={cn('w-2.5 h-2.5 rounded-full', theme === 'futuristic' ? 'bg-cyan-400' : 'bg-amber-400')}
                  />
                  <span className="ml-2 text-xs font-medium opacity-70">
                    {activeConnection.detail || 'Connecting to historical relay...'}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Spacious Input Area */}
        <div className="shrink-0 w-full">
          <div className="max-w-5xl mx-auto w-full space-y-2.5">
            {!isSignedIn && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 rounded-xl bg-black/75 border border-white/10 text-xs">
                <span className="opacity-80">
                  {guestLimitReached
                    ? `Guest preview limit reached (${GUEST_CHAT_LIMIT}/${GUEST_CHAT_LIMIT}). Sign in with Passport for unlimited chat & saved history.`
                    : `Guest mode: ${Math.max(0, GUEST_CHAT_LIMIT - guestSessionChatCount)} of ${GUEST_CHAT_LIMIT} messages left • Chat history not saved`}
                </span>
                <button
                  onClick={login}
                  className={cn(
                    'px-3 py-1 rounded-lg font-black uppercase tracking-wider text-[11px] flex items-center gap-1.5',
                    theme === 'futuristic'
                      ? 'bg-cyan-500 text-black hover:bg-cyan-400'
                      : 'bg-amber-600 text-white hover:bg-amber-500'
                  )}
                >
                  <LogIn size={12} />
                  <span>Login with Passport</span>
                </button>
              </div>
            )}

            <div className="relative group w-full">
              <div
                className={cn(
                  'absolute -inset-1 rounded-[32px] blur opacity-20 group-hover:opacity-40 transition duration-1000',
                  theme === 'futuristic' ? 'bg-cyan-500' : 'bg-amber-600'
                )}
              />
              <input
                type="text"
                value={input}
                disabled={guestLimitReached}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder={
                  guestLimitReached
                    ? 'Sign in with StarVortex Passport to continue chatting...'
                    : theme === 'futuristic'
                      ? `Message ${activeFigure?.name}...`
                      : `Speak with ${activeFigure?.name}...`
                }
                className={cn(
                  'w-full p-7 pr-24 rounded-[32px] outline-none transition-all relative z-10 text-lg md:text-xl',
                  theme === 'futuristic'
                    ? 'bg-black/85 text-white border border-cyan-500/30 focus:border-cyan-400 focus:neon-glow font-mono'
                    : 'bg-[#1a140e] text-amber-100 border border-amber-800/40 focus:border-amber-500 focus:torch-glow italic',
                  guestLimitReached && 'opacity-60 cursor-not-allowed'
                )}
              />
              <button
                onClick={guestLimitReached ? login : handleSend}
                disabled={!guestLimitReached && (!input.trim() || isTyping)}
                className={cn(
                  'absolute right-5 top-1/2 -translate-y-1/2 p-4 rounded-2xl transition-all z-20',
                  theme === 'futuristic'
                    ? 'bg-cyan-500 text-black hover:bg-cyan-400 neon-glow'
                    : 'bg-amber-600 text-black hover:bg-amber-500 torch-glow',
                  !guestLimitReached && (!input.trim() || isTyping) && 'opacity-50 cursor-not-allowed'
                )}
              >
                {guestLimitReached ? <LogIn size={26} /> : <Send size={28} />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
