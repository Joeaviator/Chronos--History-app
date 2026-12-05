import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Star,
  Crown,
  Sparkles,
  Zap,
  CheckCircle2,
  LogIn,
  AlertTriangle,
  Loader2,
  ShieldCheck,
  ShoppingBag,
  History,
  ExternalLink,
} from 'lucide-react';
import { useApp } from './Layout';
import { cn } from '../lib/utils';
import { PLAN_LIMITS } from '../services/atlasService';
import { STARVORTEX_MAINFRAME_URL } from '../services/ecosystemService';
import {
  STAR_SHOP_CATALOG,
  purchaseShopItemWithStars,
} from '../services/starShopService';
import { StarShopItem } from '../types';

export const ShopMode: React.FC = () => {
  const {
    theme,
    user,
    resolvedEmail,
    activePlan,
    credits,
    starWallet,
    isSuper,
    login,
    refreshCredits,
    setMode,
  } = useApp();

  const [purchasingId, setPurchasingId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handlePurchase = async (item: StarShopItem) => {
    if (!user) {
      login();
      return;
    }

    setPurchasingId(item.id);
    setStatusMessage(null);
    setErrorMessage(null);

    try {
      const res = await purchaseShopItemWithStars({
        uid: user.uid,
        email: resolvedEmail || user.email,
        item,
      });

      await refreshCredits();

      setStatusMessage(
        res.starsSpent === 0
          ? `Unlocked "${item.title}" with Super Pass free access!`
          : `Unlocked "${item.title}" for ${res.starsSpent} Stars! Remaining balance: ${res.wallet.stars} Stars.`
      );
    } catch (err) {
      let friendlyMsg = 'Unable to complete Star purchase right now.';
      if (err instanceof Error && err.message) {
        try {
          const parsed = JSON.parse(err.message) as {
            error?: string;
            path?: string;
            authInfo?: { emailVerified?: boolean; providerInfo?: Array<{ providerId?: string }> };
          };
          if (parsed && typeof parsed.error === 'string') {
            const isPasswordUnverified =
              parsed.authInfo?.emailVerified === false &&
              parsed.authInfo?.providerInfo?.some((p) => p.providerId === 'password');
            if (isPasswordUnverified) {
              friendlyMsg =
                'Firestore rejected the purchase because your email/password account is not verified yet, or use StarVortex Passport / Google sign-in.';
            } else if (parsed.error.toLowerCase().includes('permission')) {
              friendlyMsg =
                'Missing Firestore write permissions for your Star balance or Monthly Pass. Make sure the latest Chronos Firestore rules are deployed to your StarVortexAI project.';
            } else {
              friendlyMsg = parsed.error;
            }
          } else {
            friendlyMsg = err.message;
          }
        } catch {
          friendlyMsg = err.message;
        }
      }
      setErrorMessage(friendlyMsg);
    } finally {
      setPurchasingId(null);
    }
  };

  const isPlanOwned = (item: StarShopItem): boolean => {
    if (item.kind !== 'plan' || !item.targetPlan) return false;
    if (activePlan === 'classroom') return true;
    return activePlan === item.targetPlan;
  };

  const monthlyRemaining = credits
    ? Math.max(0, credits.monthlyLimit - credits.creditsUsed)
    : 0;

  return (
    <div className="max-w-7xl mx-auto p-6 md:p-10 pb-32 space-y-8">
      {/* Header & Live Star Wallet */}
      <div
        className={cn(
          'rounded-[36px] border p-7 md:p-9 relative overflow-hidden shadow-2xl',
          theme === 'futuristic'
            ? 'bg-gradient-to-br from-cyan-500/12 via-black/75 to-amber-500/10 border-cyan-500/30 backdrop-blur-xl'
            : 'bg-gradient-to-br from-amber-800/25 via-[#1a140e]/90 to-amber-950/75 border-amber-600/40 backdrop-blur-xl'
        )}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/35 text-amber-300 text-[10px] font-black uppercase tracking-widest">
              <ShoppingBag size={12} />
              <span>StarVortexAI Ecosystem Currency</span>
            </div>
            <h2
              className={cn(
                'text-3xl md:text-5xl font-black tracking-tight',
                theme === 'ancient' ? 'text-amber-100 font-serif' : 'text-white'
              )}
            >
              Chronos Star Shop
            </h2>
            <p className="text-sm md:text-base opacity-75 leading-relaxed">
              Spend your shared StarVortexAI <strong className="text-amber-300">Stars</strong> from your Passport profile to unlock Pro tools, Classroom passes, Scene Studio render packs, and 2× Mission XP boosts—no fiat or card payments required.
            </p>
          </div>

          {/* Live Wallet Card */}
          <div
            className={cn(
              'p-5 rounded-3xl border min-w-[280px] space-y-3',
              theme === 'futuristic'
                ? 'bg-black/70 border-amber-400/40'
                : 'bg-[#120d08]/85 border-amber-500/40'
            )}
          >
            {user ? (
              <>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[11px] font-bold uppercase tracking-widest opacity-65">
                    Your Star Balance
                  </span>
                  <span className="px-2 py-0.5 rounded bg-white/10 text-[10px] font-bold uppercase tracking-wider">
                    {PLAN_LIMITS[activePlan].label}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 rounded-2xl bg-amber-400/20 text-amber-300">
                    <Star size={24} className="fill-amber-400 text-amber-300" />
                  </div>
                  <div>
                    <p className="text-3xl font-black tabular-nums text-amber-300 leading-none">
                      {starWallet.stars.toLocaleString()}
                    </p>
                    <p className="text-[11px] opacity-65 mt-1">
                      Shared across StarVortexAI apps
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10 text-[11px]">
                  <div className="p-2 rounded-xl bg-white/5">
                    <p className="opacity-60 text-[10px] uppercase font-bold">Studio Credits</p>
                    <p className="font-black text-cyan-300">
                      {isSuper
                        ? 'Unlimited'
                        : `${monthlyRemaining + starWallet.bonusCredits} left`}
                    </p>
                  </div>
                  <div className="p-2 rounded-xl bg-white/5">
                    <p className="opacity-60 text-[10px] uppercase font-bold">2× XP Boosts</p>
                    <p className="font-black text-emerald-300">
                      {starWallet.xpBoostCharges} charges
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-3">
                <p className="text-xs font-bold opacity-85">
                  Sign in with StarVortex Passport to view and spend your ecosystem Stars balance.
                </p>
                <button
                  onClick={login}
                  className={cn(
                    'w-full py-3 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2',
                    theme === 'futuristic' ? 'bg-cyan-500 text-black' : 'bg-amber-600 text-white'
                  )}
                >
                  <LogIn size={15} />
                  <span>Sign In with Passport</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Feedback Banners */}
      {statusMessage && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-2xl border border-emerald-500/40 bg-emerald-950/60 text-emerald-200 text-sm flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2.5 font-medium">
            <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
            {statusMessage}
          </span>
          <button
            onClick={() => setStatusMessage(null)}
            className="text-xs font-bold uppercase opacity-75 hover:opacity-100"
          >
            Dismiss
          </button>
        </motion.div>
      )}

      {errorMessage && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-2xl border border-red-500/40 bg-red-950/60 text-red-200 text-sm flex flex-wrap items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2.5">
            <AlertTriangle size={18} className="text-red-400 shrink-0" />
            {errorMessage}
          </span>
          <div className="flex items-center gap-3">
            <a
              href={STARVORTEX_MAINFRAME_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-bold underline flex items-center gap-1 text-amber-300"
            >
              <span>Earn Stars on StarVortexAI</span>
              <ExternalLink size={12} />
            </a>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-xs font-bold uppercase opacity-75 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        </motion.div>
      )}

      {/* Catalog Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {STAR_SHOP_CATALOG.map((item, idx) => {
          const owned = isPlanOwned(item);
          const isBusy = purchasingId === item.id;
          const displayCost = isSuper ? 0 : item.starCost;
          const canAfford = !user || isSuper || starWallet.stars >= item.starCost;

          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.06 }}
              className={cn(
                'p-7 rounded-[30px] border flex flex-col gap-5 relative overflow-hidden transition-all',
                owned
                  ? 'border-emerald-400/50 bg-emerald-950/20'
                  : theme === 'futuristic'
                    ? 'bg-black/55 border-cyan-500/25 hover:border-cyan-400/50 backdrop-blur-xl'
                    : 'bg-[#1a140e]/85 border-amber-800/40 hover:border-amber-500/60 backdrop-blur-xl'
              )}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-xl md:text-2xl font-black tracking-tight">
                      {item.title}
                    </h3>
                    {item.badge && !owned && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[10px] font-black uppercase tracking-widest">
                        {item.badge}
                      </span>
                    )}
                    {owned && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-black uppercase tracking-widest">
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-bold uppercase tracking-wider opacity-65">
                    {item.subtitle}
                  </p>
                </div>

                <div className="px-3.5 py-2 rounded-2xl bg-amber-400/15 border border-amber-400/35 flex items-center gap-1.5 shrink-0">
                  <Star size={16} className="fill-amber-400 text-amber-300" />
                  <span className="text-sm font-black text-amber-300 tabular-nums">
                    {displayCost === 0 ? 'FREE' : `${displayCost} Stars`}
                  </span>
                </div>
              </div>

              <p className="text-sm opacity-80 leading-relaxed">{item.description}</p>

              <ul className="space-y-2 text-xs md:text-sm opacity-90 flex-1">
                {item.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <CheckCircle2
                      size={15}
                      className={cn(
                        'shrink-0 mt-0.5',
                        theme === 'futuristic' ? 'text-cyan-400' : 'text-amber-400'
                      )}
                    />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <div className="pt-2 flex items-center gap-3">
                <button
                  disabled={owned || isBusy || (Boolean(user) && !canAfford)}
                  onClick={() => handlePurchase(item)}
                  className={cn(
                    'w-full py-3.5 rounded-2xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all',
                    owned
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 cursor-default'
                      : !user
                        ? theme === 'futuristic'
                          ? 'bg-cyan-500 text-black hover:bg-cyan-400'
                          : 'bg-amber-600 text-white hover:bg-amber-500'
                        : !canAfford
                          ? 'bg-white/10 text-white/50 border border-white/15 cursor-not-allowed'
                          : theme === 'futuristic'
                            ? 'bg-amber-400 text-black hover:bg-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.25)]'
                            : 'bg-amber-500 text-black hover:bg-amber-400 shadow-lg',
                    isBusy && 'opacity-70 cursor-wait'
                  )}
                >
                  {isBusy ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      <span>Unlocking...</span>
                    </>
                  ) : owned ? (
                    <>
                      <ShieldCheck size={15} />
                      <span>Unlocked</span>
                    </>
                  ) : !user ? (
                    <>
                      <LogIn size={15} />
                      <span>Sign In to Unlock</span>
                    </>
                  ) : !canAfford ? (
                    <>
                      <Star size={15} />
                      <span>Need {item.starCost - starWallet.stars} More Stars</span>
                    </>
                  ) : (
                    <>
                      {item.kind === 'plan' ? (
                        <Crown size={15} />
                      ) : item.kind === 'credits' ? (
                        <Sparkles size={15} />
                      ) : (
                        <Zap size={15} />
                      )}
                      <span>
                        {isSuper
                          ? 'Unlock Free (Super Pass)'
                          : `Unlock for ${item.starCost} Stars`}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Quick Actions & Purchase History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div
          className={cn(
            'p-6 rounded-3xl border space-y-4',
            theme === 'futuristic'
              ? 'bg-black/45 border-white/10'
              : 'bg-[#1a140e]/80 border-amber-900/35'
          )}
        >
          <h3 className="text-sm font-black uppercase tracking-widest opacity-75">
            Where Your Unlocks Work
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              onClick={() => setMode('scholar')}
              className="p-3.5 rounded-2xl border border-amber-400/25 bg-amber-400/10 hover:bg-amber-400/15 text-left transition-all"
            >
              <p className="text-xs font-black text-amber-300">Scholar Studio PRO</p>
              <p className="text-[11px] opacity-70 mt-1">Flashcards, Quizzes & Source Fact-Check</p>
            </button>
            <button
              onClick={() => setMode('whatif')}
              className="p-3.5 rounded-2xl border border-white/10 bg-white/5 hover:bg-white/10 text-left transition-all"
            >
              <p className="text-xs font-black text-cyan-300">What-If Lab</p>
              <p className="text-[11px] opacity-65 mt-1">Included in Plus & Class</p>
            </button>
            <button
              onClick={() => setMode('talk')}
              className="p-3.5 rounded-2xl border border-white/10 bg-white/5 hover:bg-white/10 text-left transition-all"
            >
              <p className="text-xs font-black text-purple-300">Roundtable & Voice Audio</p>
              <p className="text-[11px] opacity-65 mt-1">2-figure debates + read-aloud replies</p>
            </button>
            <button
              onClick={() => setMode('visualizer')}
              className="p-3.5 rounded-2xl border border-white/10 bg-white/5 hover:bg-white/10 text-left transition-all"
            >
              <p className="text-xs font-black text-emerald-300">Scene Studio</p>
              <p className="text-[11px] opacity-65 mt-1">Uses monthly + bonus renders</p>
            </button>
          </div>
        </div>

        <div
          className={cn(
            'p-6 rounded-3xl border space-y-4',
            theme === 'futuristic'
              ? 'bg-black/45 border-white/10'
              : 'bg-[#1a140e]/80 border-amber-900/35'
          )}
        >
          <div className="flex items-center gap-2 text-sm font-black uppercase tracking-widest opacity-75">
            <History size={16} />
            <span>Recent Star Unlocks</span>
          </div>

          {!user || starWallet.purchases.length === 0 ? (
            <p className="text-xs opacity-60">
              No Chronos Star unlocks recorded on this account yet.
            </p>
          ) : (
            <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
              {[...starWallet.purchases]
                .sort((a, b) => b.purchasedAt - a.purchasedAt)
                .slice(0, 6)
                .map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs"
                  >
                    <span className="font-bold truncate">{p.title}</span>
                    <span className="text-amber-300 font-black shrink-0 tabular-nums">
                      {p.starsSpent === 0 ? 'FREE' : `-${p.starsSpent} ★`}
                    </span>
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
