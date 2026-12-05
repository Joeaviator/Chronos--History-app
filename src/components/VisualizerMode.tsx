import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { OptimizedImage } from './OptimizedImage';
import {
  Wand2,
  Send,
  RefreshCw,
  Image as ImageIcon,
  MessageSquare,
  Zap,
  Star,
  LogIn,
  Check,
  Clock,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { useApp } from './Layout';
import { cn } from '../lib/utils';
import { generateGeminiPromptAndImage } from '../services/imageGeneration';
import {
  GUEST_VISUALIZER_LIMIT,
  GuestUsageState,
  PLAN_LIMITS,
  incrementGuestUsage,
  readGuestUsage,
  recordCreditUsage,
} from '../services/atlasService';
import { consumeBonusStudioCredit } from '../services/starShopService';
import { grantGrindOSXp } from '../services/ecosystemService';

const GEMINI_STYLES = [
  'Cinematic Realism',
  'Architectural Cutaway',
  'Museum Oil Painting',
  'Archival Blueprint',
] as const;

const GEMINI_STARTER_PROMPTS = [
  'Show the Library of Alexandria at its peak and explain how scholars preserved scrolls',
  'Draw a Roman aqueduct carrying water over a canyon and explain the arch engineering',
  'Leonardo da Vinci testing a wooden flying machine in Florence — describe the mechanics',
];

interface GeneratedResult {
  id: string;
  prompt: string;
  title: string;
  era: string;
  location: string;
  aspectRatio: '16:9' | '4:3' | '1:1';
  imageUrl: string;
  geminiResponse: string;
  geminiModel: string;
}

export const VisualizerMode: React.FC = () => {
  const {
    theme,
    user,
    resolvedEmail,
    credits,
    starWallet,
    isSuper,
    refreshCredits,
    login,
    setMode,
    preferredEra,
    setPreferredEra,
  } = useApp();

  const [promptInput, setPromptInput] = useState('');
  const [selectedStyle, setSelectedStyle] = useState<string>(GEMINI_STYLES[0]);
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '4:3' | '1:1'>('16:9');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [result, setResult] = useState<GeneratedResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [guestUsage, setGuestUsage] = useState<GuestUsageState>(() => readGuestUsage());

  useEffect(() => {
    if (!preferredEra) return;
    setPromptInput(
      `Show an accurate historical scene from ${preferredEra} and explain what is happening`
    );
    setPreferredEra(null);
  }, [preferredEra, setPreferredEra]);

  useEffect(() => {
    if (user) {
      refreshCredits().catch(() => {});
    } else {
      setGuestUsage(readGuestUsage());
    }
  }, [user, refreshCredits]);

  const monthlyRemaining = credits
    ? Math.max(0, credits.monthlyLimit - credits.creditsUsed)
    : 0;
  const remainingUserCredits = monthlyRemaining + starWallet.bonusCredits;
  const remainingGuestCredits = Math.max(0, GUEST_VISUALIZER_LIMIT - guestUsage.visualizerCount);
  const quotaExceeded = isSuper
    ? false
    : user
      ? Boolean(credits && remainingUserCredits < 1)
      : remainingGuestCredits <= 0;

  const showTemporaryStatus = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => {
      setStatusMsg((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const handleGenerate = async (overridePrompt?: string) => {
    const promptToSend = (overridePrompt ?? promptInput).trim();
    if (!promptToSend) {
      setErrorMsg('Write what you want to see or ask Gemini before generating.');
      return;
    }

    if (quotaExceeded) {
      setErrorMsg(
        user
          ? `Studio credit limit reached (${credits?.creditsUsed}/${credits?.monthlyLimit} monthly, ${starWallet.bonusCredits} bonus). Spend Stars in the Star Shop for +25 bonus renders.`
          : 'Free guest preview limit reached (2/2). Sign in with StarVortex Passport for monthly credits.'
      );
      return;
    }

    setPromptInput(promptToSend);
    setIsGenerating(true);
    setIsRefining(true);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      const response = await generateGeminiPromptAndImage({
        prompt: promptToSend,
        style: selectedStyle,
        aspectRatio,
      });
      setIsRefining(false);

      setResult({
        id: `gemini_${Date.now()}`,
        prompt: promptToSend,
        title: response.title,
        era: response.era,
        location: response.location,
        aspectRatio,
        imageUrl: response.imageResult.imageUrl,
        geminiResponse: response.geminiResponse || response.context,
        geminiModel: response.model,
      });

      if (user) {
        if (!isSuper) {
          if (monthlyRemaining >= 1) {
            await recordCreditUsage(user.uid, 1, resolvedEmail || user.email);
          } else {
            await consumeBonusStudioCredit(user.uid, resolvedEmail || user.email, 1);
          }
        }
        await refreshCredits();
        grantGrindOSXp({
          category: 'creation',
          baseXp: 30,
          label: `Gemini Prompt Image: ${response.title}`,
        }).catch(() => {});
      } else {
        setGuestUsage(incrementGuestUsage('visualizerCount'));
      }

      showTemporaryStatus(`Generated "${response.title}" with Gemini.`);
    } catch (error: unknown) {
      const msg =
        error instanceof Error && error.message
          ? error.message
          : 'Gemini could not complete that image prompt right now.';
      setErrorMsg(msg);
    } finally {
      setIsGenerating(false);
      setIsRefining(false);
    }
  };

  const aspectClass =
    result?.aspectRatio === '1:1'
      ? 'aspect-square max-w-xl mx-auto'
      : result?.aspectRatio === '4:3'
        ? 'aspect-[4/3]'
        : 'aspect-video';

  return (
    <div className="flex flex-col h-full max-w-6xl mx-auto p-6 md:p-10 gap-7 overflow-y-auto pb-28">
      {/* Clean Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div
            className={cn(
              'p-3 rounded-2xl',
              theme === 'futuristic'
                ? 'bg-cyan-500/15 text-cyan-400'
                : 'bg-amber-500/15 text-amber-400'
            )}
          >
            <Wand2 size={24} />
          </div>
          <div>
            <h2
              className={cn(
                'text-2xl md:text-3xl font-black tracking-tight uppercase',
                theme === 'ancient' ? 'text-amber-100 font-serif' : 'text-white font-sans'
              )}
            >
              Gemini Image Visualizer
            </h2>
            <p className="text-xs md:text-sm opacity-70">
              Write any prompt — Gemini replies and generates a matching visual scene.
            </p>
          </div>
        </div>

        {/* Credits Status */}
        {user && credits ? (
          <div className="flex items-center gap-2 shrink-0">
            <div
              className={cn(
                'px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-2',
                isSuper || remainingUserCredits > 0
                  ? theme === 'futuristic'
                    ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300'
                    : 'bg-amber-600/20 border-amber-600/40 text-amber-200'
                  : 'bg-red-500/15 border-red-500/40 text-red-300'
              )}
            >
              <Zap size={14} />
              <span>
                {isSuper
                  ? 'Super Pass: Unlimited'
                  : `${PLAN_LIMITS[credits.plan].label}: ${monthlyRemaining}/${credits.monthlyLimit}${starWallet.bonusCredits > 0 ? ` (+${starWallet.bonusCredits})` : ''}`}
              </span>
            </div>
            {!isSuper && (
              <button
                onClick={() => setMode('shop')}
                className={cn(
                  'px-3 py-2 rounded-xl border text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-colors',
                  theme === 'futuristic'
                    ? 'bg-amber-500/15 border-amber-400/40 text-amber-300 hover:bg-amber-500/25'
                    : 'bg-amber-600/20 border-amber-500/40 text-amber-200 hover:bg-amber-600/35'
                )}
              >
                <Star size={13} className="fill-current" />
                <span>Boosts</span>
              </button>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 shrink-0">
            <div
              className={cn(
                'px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-2',
                remainingGuestCredits > 0
                  ? 'bg-white/5 border-white/15 text-white/80'
                  : 'bg-red-500/15 border-red-500/40 text-red-300'
              )}
            >
              <Zap size={14} />
              <span>
                {remainingGuestCredits}/{GUEST_VISUALIZER_LIMIT} Free Previews
              </span>
            </div>
            <button
              onClick={login}
              className={cn(
                'px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all',
                theme === 'futuristic'
                  ? 'bg-cyan-500 text-black hover:bg-cyan-400'
                  : 'bg-amber-600 text-white hover:bg-amber-500'
              )}
            >
              <LogIn size={14} />
              <span>Passport</span>
            </button>
          </div>
        )}
      </div>

      {/* Feedback Banners */}
      {statusMsg && (
        <div
          className={cn(
            'px-4 py-3 rounded-xl border text-xs font-bold flex items-center justify-between gap-3',
            theme === 'futuristic'
              ? 'bg-cyan-950/60 border-cyan-500/40 text-cyan-200'
              : 'bg-amber-950/70 border-amber-500/40 text-amber-200'
          )}
        >
          <span className="flex items-center gap-2">
            <Check size={15} />
            {statusMsg}
          </span>
          <button onClick={() => setStatusMsg(null)} className="opacity-60 hover:opacity-100">
            Dismiss
          </button>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 rounded-xl border border-red-500/40 bg-red-950/60 text-red-200 text-sm flex flex-wrap items-center justify-between gap-4">
          <span>{errorMsg}</span>
          <div className="flex items-center gap-2">
            {!user ? (
              <button
                onClick={login}
                className="px-3 py-1.5 rounded-lg bg-cyan-500 text-black text-xs font-black uppercase tracking-wider"
              >
                Sign In with Passport
              </button>
            ) : quotaExceeded ? (
              <button
                onClick={() => setMode('shop')}
                className="px-3 py-1.5 rounded-lg bg-amber-400 text-black text-xs font-black uppercase tracking-wider flex items-center gap-1"
              >
                <Star size={12} className="fill-current" />
                <span>Spend Stars for Boost</span>
              </button>
            ) : null}
            <button
              onClick={() => setErrorMsg(null)}
              className="px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-xs font-bold uppercase tracking-wider"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Focused 2-Column Gemini Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Prompt Input Card */}
        <div
          className={cn(
            'lg:col-span-5 p-6 rounded-3xl border flex flex-col gap-5',
            theme === 'futuristic'
              ? 'bg-black/45 border-cyan-500/25 backdrop-blur-xl'
              : 'bg-amber-900/15 border-amber-700/35 backdrop-blur-md'
          )}
        >
          <div className="flex flex-col gap-2.5">
            <label className="flex items-center justify-between text-xs font-bold uppercase tracking-widest opacity-70">
              <span>Your Prompt for Gemini</span>
              <span className="text-[10px] opacity-60 font-normal normal-case">
                Ctrl/Cmd + Enter
              </span>
            </label>
            <textarea
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !isGenerating) {
                  e.preventDefault();
                  handleGenerate();
                }
              }}
              placeholder="Describe any scene, invention, historical moment, or question you want Gemini to answer and illustrate..."
              className={cn(
                'w-full h-36 p-4 rounded-2xl text-sm border focus:outline-none transition-all resize-none',
                theme === 'futuristic'
                  ? 'bg-black/45 border-cyan-500/25 text-cyan-100 placeholder:text-cyan-400/35 focus:border-cyan-400'
                  : 'bg-[#1a140e]/50 border-amber-800/40 text-amber-100 placeholder:text-amber-400/35 focus:border-amber-500'
              )}
            />

            <div className="space-y-1.5 pt-1">
              <p className="text-[10px] font-bold uppercase tracking-widest opacity-55">
                Starter prompts
              </p>
              <div className="flex flex-col gap-1.5">
                {GEMINI_STARTER_PROMPTS.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setPromptInput(sample)}
                    className={cn(
                      'px-3 py-2 rounded-xl text-[11px] font-medium transition-all border text-left',
                      theme === 'futuristic'
                        ? 'border-cyan-500/20 hover:border-cyan-400/50 hover:bg-cyan-500/10 text-cyan-200'
                        : 'border-amber-800/35 hover:border-amber-600/60 hover:bg-amber-900/20 text-amber-200'
                    )}
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Style */}
          <div className="flex flex-col gap-2">
            <label className="text-[11px] font-bold uppercase tracking-widest opacity-60">
              Visual Style
            </label>
            <div className="grid grid-cols-2 gap-2">
              {GEMINI_STYLES.map((styleOption) => (
                <button
                  key={styleOption}
                  type="button"
                  onClick={() => setSelectedStyle(styleOption)}
                  className={cn(
                    'px-3 py-2 rounded-xl text-xs font-bold text-left transition-all',
                    selectedStyle === styleOption
                      ? theme === 'futuristic'
                        ? 'bg-cyan-500 text-black'
                        : 'bg-amber-600 text-white'
                      : 'bg-white/5 text-white/75 hover:bg-white/10'
                  )}
                >
                  {styleOption}
                </button>
              ))}
            </div>
          </div>

          {/* Frame Ratio */}
          <div className="flex flex-col gap-2">
            <label className="text-[11px] font-bold uppercase tracking-widest opacity-60">
              Frame Ratio
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: '16:9', label: '16:9 Wide' },
                  { id: '4:3', label: '4:3 Classic' },
                  { id: '1:1', label: '1:1 Square' },
                ] as const
              ).map((ratio) => (
                <button
                  key={ratio.id}
                  type="button"
                  onClick={() => setAspectRatio(ratio.id)}
                  className={cn(
                    'px-2.5 py-2 rounded-xl text-xs font-bold transition-all',
                    aspectRatio === ratio.id
                      ? theme === 'futuristic'
                        ? 'bg-cyan-500/20 border border-cyan-400 text-cyan-200'
                        : 'bg-amber-600/25 border border-amber-400 text-amber-100'
                      : 'bg-white/5 border border-transparent text-white/70 hover:bg-white/10'
                  )}
                >
                  {ratio.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleGenerate()}
            disabled={isGenerating}
            className={cn(
              'p-4 rounded-2xl flex items-center justify-center gap-2.5 font-black uppercase tracking-wider text-sm transition-all disabled:opacity-50',
              theme === 'futuristic'
                ? 'bg-cyan-500 text-black hover:bg-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.35)]'
                : 'bg-amber-600 text-white hover:bg-amber-500 shadow-lg'
            )}
          >
            {isGenerating ? (
              <>
                <RefreshCw size={18} className="animate-spin" />
                <span>{isRefining ? 'Asking Gemini...' : 'Rendering Image...'}</span>
              </>
            ) : (
              <>
                <Send size={16} />
                <span>Send to Gemini &amp; Generate ({isSuper ? 'Free' : '1 Credit'})</span>
              </>
            )}
          </button>
        </div>

        {/* Output Card: Generated Image + Gemini Response */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          <AnimatePresence mode="wait">
            {isGenerating && (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className={cn(
                  'min-h-[440px] rounded-3xl border flex flex-col items-center justify-center p-10 text-center gap-5',
                  theme === 'futuristic'
                    ? 'bg-black/55 border-cyan-500/20'
                    : 'bg-black/55 border-amber-900/30'
                )}
              >
                <div className="relative w-24 h-24 flex items-center justify-center">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 3.5, repeat: Infinity, ease: 'linear' }}
                    className={cn(
                      'absolute inset-0 border-4 border-t-transparent rounded-full',
                      theme === 'futuristic' ? 'border-cyan-400' : 'border-amber-500'
                    )}
                  />
                  <Sparkles
                    size={24}
                    className={theme === 'futuristic' ? 'text-cyan-300' : 'text-amber-400'}
                  />
                </div>
                <div className="space-y-1.5 max-w-md">
                  <h3 className="text-xl font-black uppercase tracking-tight">
                    {isRefining ? 'Sending Prompt to Gemini' : 'Rendering Scene Image'}
                  </h3>
                  <p className="text-sm opacity-75">
                    Generating Gemini&apos;s written explanation and custom visual reconstruction...
                  </p>
                </div>
              </motion.div>
            )}

            {!isGenerating && !result && (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className={cn(
                  'min-h-[440px] rounded-3xl border-2 border-dashed flex flex-col items-center justify-center p-12 text-center gap-3',
                  theme === 'futuristic'
                    ? 'border-cyan-500/20 text-cyan-400/60'
                    : 'border-amber-900/35 text-amber-400/60'
                )}
              >
                <ImageIcon size={44} />
                <h3 className="text-lg font-bold uppercase tracking-wide">
                  Ready for Your Prompt
                </h3>
                <p className="text-sm max-w-sm opacity-80">
                  Type a prompt on the left or pick a starter prompt to get a Gemini response and generated image.
                </p>
              </motion.div>
            )}

            {result && !isGenerating && (
              <motion.div
                key={result.id}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col gap-5"
              >
                <div className="relative rounded-3xl overflow-hidden border border-white/15 shadow-2xl bg-black">
                  <OptimizedImage
                    src={result.imageUrl}
                    alt={result.title}
                    className={cn('w-full', aspectClass)}
                  />
                  <div className="absolute bottom-0 left-0 right-0 p-5 bg-gradient-to-t from-black via-black/65 to-transparent">
                    <h3 className="text-xl md:text-2xl font-black uppercase tracking-tight text-white mb-2">
                      {result.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[10px] font-bold uppercase tracking-widest text-white border border-white/20">
                        <Clock size={12} />
                        {result.era}
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[10px] font-bold uppercase tracking-widest text-white border border-white/20">
                        <MapPin size={12} />
                        {result.location}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Gemini Response Card */}
                <div
                  className={cn(
                    'p-6 rounded-3xl border flex flex-col gap-3.5',
                    theme === 'futuristic'
                      ? 'bg-gradient-to-br from-cyan-500/12 via-black/60 to-purple-500/10 border-cyan-400/35'
                      : 'bg-gradient-to-br from-amber-600/15 via-[#1a140e]/85 to-orange-950/30 border-amber-500/40'
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={cn(
                          'p-2 rounded-xl',
                          theme === 'futuristic'
                            ? 'bg-cyan-500/20 text-cyan-300'
                            : 'bg-amber-500/20 text-amber-300'
                        )}
                      >
                        <MessageSquare size={16} />
                      </div>
                      <div>
                        <h4 className="font-black uppercase tracking-widest text-xs">
                          Gemini Response
                        </h4>
                        <p className="text-[11px] opacity-65 truncate max-w-md">
                          Prompt: &ldquo;{result.prompt}&rdquo;
                        </p>
                      </div>
                    </div>
                    <span
                      className={cn(
                        'px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border',
                        theme === 'futuristic'
                          ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300'
                          : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                      )}
                    >
                      {result.geminiModel}
                    </span>
                  </div>

                  <p className="text-sm md:text-base leading-relaxed whitespace-pre-wrap">
                    {result.geminiResponse}
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
