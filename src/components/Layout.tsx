import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Theme, AppMode, CreditPlan, UserCreditsState, StarWalletState } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { OptimizedImage } from './OptimizedImage';
import { Sparkles, Scroll, Clock, MessageSquare, Home, LogIn, LogOut, Target, Eye, ArrowUp, ArrowDown, ExternalLink, GitBranch, Crown, Zap, Star, ShoppingBag, GraduationCap, Compass, X, Mail, KeyRound, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';
import {
  auth,
  authPersistenceReady,
  db,
  doc,
  getDoc,
  googleProvider,
  signInWithPopup,
  signInWithCustomToken,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  User
} from '../firebase';
import {
  CHRONOS_APP_ID,
  GRINDOS_XP_EVENT,
  GRINDOS_XP_ERROR_EVENT,
  GrindOSXpEventDetail,
  GrindOSXpErrorDetail,
  STARVORTEX_MAINFRAME_URL,
  buildPassportLoginUrl,
  syncEcosystemUser,
  syncChronosProgressOnLogin
} from '../services/ecosystemService';
import {
  PLAN_LIMITS,
  fetchUserCredits,
  isProPlan,
  isSuperAccount,
  isTesterAccount,
  setTesterPlan,
} from '../services/atlasService';
import {
  DEFAULT_STAR_WALLET,
  subscribeStarWallet,
} from '../services/starShopService';
import { preloadImages } from '../lib/preloader';
import { HISTORICAL_FIGURES, ERAS } from '../constants';
import { TemporalBackdrop } from './TemporalBackdrop';
import {
  LANDING_ROUTE,
  MODE_TITLES,
  MODE_TO_ROUTE,
  navigateHistory,
  parseAppRoute,
} from '../lib/routes';

interface AppContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  mode: AppMode;
  setMode: (mode: AppMode) => void;
  user: User | null;
  resolvedEmail: string | null;
  credits: UserCreditsState | null;
  starWallet: StarWalletState;
  activePlan: CreditPlan;
  hasProAccess: boolean;
  isTester: boolean;
  isSuper: boolean;
  isSwitchingPlan: boolean;
  switchTesterPlan: (targetPlan: CreditPlan) => Promise<void>;
  refreshCredits: () => Promise<void>;
  loading: boolean;
  isLoggingIn: boolean;
  isHandlingCallback: boolean;
  login: () => void;
  logout: () => Promise<void>;
  authError: string | null;
  setAuthError: (error: string | null) => void;
  guestMode: boolean;
  showLanding: boolean;
  enterGuestMode: (targetMode?: AppMode) => void;
  exitGuestMode: () => void;
  preferredEra: string | null;
  setPreferredEra: (era: string | null) => void;
  preferredFigureId: string | null;
  setPreferredFigureId: (id: string | null) => void;
  preferredStudyContext: { topic: string; era?: string; conversationContext?: string } | null;
  setPreferredStudyContext: (ctx: { topic: string; era?: string; conversationContext?: string } | null) => void;
  // Timeline integration
  timelineState: {
    activeEraId: string | null;
    setActiveEraId: (id: string | null) => void;
    scrollToEra: (id: string) => void;
    jumpToStart: () => void;
    jumpToEnd: () => void;
    setScrollToEra: (fn: (id: string) => void) => void;
    setJumpToStart: (fn: () => void) => void;
    setJumpToEnd: (fn: () => void) => void;
  };
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};

const isPassportCallbackUrl = () =>
  typeof window !== 'undefined' &&
  (window.location.pathname === '/passport-login-success' ||
    new URLSearchParams(window.location.search).has('auth_token'));

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [initialRoute] = useState(() =>
    typeof window !== 'undefined'
      ? parseAppRoute(window.location.pathname, window.location.search)
      : ({ kind: 'root' } as const)
  );
  const [theme, setTheme] = useState<Theme>('futuristic');
  const [mode, setModeState] = useState<AppMode>(
    initialRoute.kind === 'mode' ? initialRoute.mode : 'home'
  );
  const [isLandingView, setIsLandingView] = useState<boolean>(initialRoute.kind === 'landing');
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isHandlingCallback, setIsHandlingCallback] = useState(isPassportCallbackUrl);
  const [authError, setAuthError] = useState<string | null>(null);
  const [guestMode, setGuestMode] = useState<boolean>(() => {
    if (initialRoute.kind === 'landing') return false;
    if (initialRoute.kind === 'mode') return true;
    try {
      return sessionStorage.getItem('chronos_guest_preview') === '1';
    } catch {
      return false;
    }
  });
  const [preferredEra, setPreferredEra] = useState<string | null>(null);
  const [preferredFigureId, setPreferredFigureId] = useState<string | null>(null);
  const [preferredStudyContext, setPreferredStudyContext] = useState<{ topic: string; era?: string; conversationContext?: string } | null>(null);
  const [resolvedEmail, setResolvedEmail] = useState<string | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [credits, setCredits] = useState<UserCreditsState | null>(null);
  const [starWallet, setStarWallet] = useState<StarWalletState>(DEFAULT_STAR_WALLET);
  const [isSwitchingPlan, setIsSwitchingPlan] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authEmailInput, setAuthEmailInput] = useState('');
  const [authPasswordInput, setAuthPasswordInput] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authModalError, setAuthModalError] = useState<string | null>(null);
  const [authModalSuccess, setAuthModalSuccess] = useState<string | null>(null);
  const syncedUidRef = React.useRef<string | null>(null);

  // Timeline state hooks
  const [activeEraId, setActiveEraId] = useState<string | null>(null);
  const [scrollFn, setScrollFn] = useState<(id: string) => void>(() => () => {});
  const [startFn, setStartFn] = useState<() => void>(() => () => {});
  const [endFn, setEndFn] = useState<() => void>(() => () => {});

  useEffect(() => {
    document.body.className = `theme-${theme}`;
  }, [theme]);

  const syncUserAndProgress = async (currentUser: User) => {
    if (syncedUidRef.current === currentUser.uid) return;
    syncedUidRef.current = currentUser.uid;
    try {
      await syncEcosystemUser(currentUser, CHRONOS_APP_ID);
      await syncChronosProgressOnLogin(currentUser.uid);
    } catch (error) {
      syncedUidRef.current = null;
      console.error('Error syncing Chronos ecosystem state:', error);
    }
  };

  const loadAccountEntitlements = useCallback(async (currentUser: User | null) => {
    if (!currentUser) {
      setResolvedEmail(null);
      setUserRole(null);
      setCredits(null);
      return;
    }

    let emailToUse: string | null = currentUser.email || null;
    let roleToUse: string | null = null;
    try {
      const snap = await getDoc(doc(db, 'users', currentUser.uid));
      if (snap.exists()) {
        const data = snap.data();
        if (!emailToUse && typeof data?.email === 'string' && data.email.trim()) {
          emailToUse = data.email.trim();
        }
        if (typeof data?.role === 'string' && data.role.trim()) {
          roleToUse = data.role.trim();
        }
      }
    } catch {
      // ignore profile read fallback
    }

    setResolvedEmail(emailToUse);
    setUserRole(roleToUse);
    const loadedCredits = await fetchUserCredits(currentUser.uid, emailToUse, roleToUse);
    setCredits(loadedCredits);
  }, []);

  const refreshCredits = useCallback(async () => {
    if (!user) {
      setCredits(null);
      return;
    }
    const updated = await fetchUserCredits(user.uid, resolvedEmail || user.email, userRole);
    setCredits(updated);
  }, [user, resolvedEmail, userRole]);

  const isSuper = Boolean(user && isSuperAccount(resolvedEmail || user.email, userRole));
  const isTester = Boolean(user && isTesterAccount(resolvedEmail || user.email, userRole));
  const activePlan: CreditPlan = credits?.plan || (isSuper ? 'classroom' : 'free');
  const hasProAccess = Boolean(user && isProPlan(activePlan));

  const switchTesterPlan = useCallback(
    async (targetPlan: CreditPlan) => {
      if (!user || !isTester) return;
      setIsSwitchingPlan(true);
      try {
        const updated = await setTesterPlan(user.uid, resolvedEmail || user.email, targetPlan, userRole);
        setCredits(updated);
      } finally {
        setIsSwitchingPlan(false);
      }
    },
    [user, isTester, resolvedEmail, userRole]
  );

  // Handle Passport SSO callback route (/passport-login-success)
  useEffect(() => {
    if (!isPassportCallbackUrl()) return;

    let cancelled = false;
    const processPassportCallback = async () => {
      setIsHandlingCallback(true);
      setAuthError(null);

      const params = new URLSearchParams(window.location.search);
      const authToken = params.get('auth_token')?.trim() || '';
      const passportId = params.get('passport_id')?.trim() || '';
      const callbackError = params.get('error')?.trim() || '';

      // Clear sensitive handshake params from URL immediately and open dashboard route
      navigateHistory(MODE_TO_ROUTE.home, true);

      if (callbackError || !authToken) {
        if (!cancelled) {
          setAuthError(
            callbackError
              ? `Passport authentication was not completed: ${callbackError}`
              : 'Invalid or incomplete Passport login callback. Please sign in using Passport.'
          );
          setIsHandlingCallback(false);
          setLoading(false);
        }
        return;
      }

      try {
        await authPersistenceReady;
        const credential = await signInWithCustomToken(auth, authToken);

        if (passportId && credential.user.uid !== passportId) {
          await signOut(auth);
          syncedUidRef.current = null;
          if (!cancelled) {
            setAuthError('Passport identity verification failed: mismatched Passport ID.');
          }
          return;
        }

        await syncUserAndProgress(credential.user);
      } catch (error: unknown) {
        console.error('Passport SSO verification failed:', error);
        if (!cancelled) {
          const message = error instanceof Error ? error.message : 'Unable to verify Passport token.';
          setAuthError(`Passport verification failed: ${message}`);
        }
      } finally {
        if (!cancelled) {
          setIsHandlingCallback(false);
          setLoading(false);
        }
      }
    };

    processPassportCallback();
    return () => {
      cancelled = true;
    };
  }, []);

  // Maintain authenticated session across page refreshes
  useEffect(() => {
    let unsubscribe = () => {};
    let mounted = true;

    const initAuthListener = async () => {
      await authPersistenceReady;
      if (!mounted) return;

      unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
        if (!mounted) return;
        setUser(currentUser);
        if (currentUser) {
          setGuestMode(false);
          try {
            sessionStorage.removeItem('chronos_guest_preview');
          } catch {
            // ignore
          }
          await syncUserAndProgress(currentUser);
          if (mounted) {
            await loadAccountEntitlements(currentUser);
          }
        } else {
          syncedUidRef.current = null;
          setResolvedEmail(null);
          setUserRole(null);
          setCredits(null);
        }
        if (!isPassportCallbackUrl()) {
          setLoading(false);
        }
      });
    };

    initAuthListener();
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  // Subscribe in real-time to the user's shared StarVortexAI Stars wallet at /users/{uid}
  useEffect(() => {
    if (!user?.uid) {
      setStarWallet(DEFAULT_STAR_WALLET);
      return;
    }
    const unsub = subscribeStarWallet(user.uid, setStarWallet);
    return () => unsub();
  }, [user?.uid]);

  const setMode = (nextMode: AppMode) => {
    setIsLandingView(false);
    setModeState(nextMode);
    navigateHistory(MODE_TO_ROUTE[nextMode]);
  };

  const login = () => {
    setAuthError(null);
    setAuthModalError(null);
    setAuthModalSuccess(null);
    setShowAuthModal(true);
  };

  const handleGoogleSignIn = async () => {
    setAuthModalError(null);
    setAuthModalSuccess(null);
    setAuthBusy(true);
    try {
      await authPersistenceReady;
      await signInWithPopup(auth, googleProvider);
      setShowAuthModal(false);
      setIsLandingView(false);
    } catch (err: unknown) {
      const code = typeof err === 'object' && err && 'code' in err ? String((err as { code?: unknown }).code) : '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthModalError('Google sign-in popup was closed before completing sign-in.');
      } else if (code === 'auth/popup-blocked') {
        setAuthModalError('Browser blocked the Google popup. Allow popups for this preview or send a password reset email below.');
      } else {
        setAuthModalError(err instanceof Error ? err.message : 'Google sign-in failed. Try email reset or Passport below.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePassportRedirect = () => {
    setAuthError(null);
    setIsLoggingIn(true);
    window.location.assign(buildPassportLoginUrl());
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = authEmailInput.trim();
    if (!cleanEmail || !authPasswordInput) {
      setAuthModalError('Enter your email and password, or click "Send Password Reset Email" if you forgot your password.');
      return;
    }
    setAuthModalError(null);
    setAuthModalSuccess(null);
    setAuthBusy(true);
    try {
      await authPersistenceReady;
      await signInWithEmailAndPassword(auth, cleanEmail, authPasswordInput);
      setShowAuthModal(false);
      setIsLandingView(false);
      setAuthPasswordInput('');
    } catch (err: unknown) {
      const code = typeof err === 'object' && err && 'code' in err ? String((err as { code?: unknown }).code) : '';
      if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
        setAuthModalError('Incorrect email or password. Use "Send Password Reset Email" below or sign in instantly with Google (no password needed).');
      } else {
        setAuthModalError(err instanceof Error ? err.message : 'Unable to sign in with email and password.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePasswordReset = async () => {
    const cleanEmail = authEmailInput.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setAuthModalError('Enter your email address first, then click "Send Password Reset Email".');
      return;
    }
    setAuthModalError(null);
    setAuthModalSuccess(null);
    setAuthBusy(true);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setAuthModalSuccess(`Password reset link sent to ${cleanEmail}. Check your inbox or spam folder, or click "Continue with Google" above.`);
    } catch (err: unknown) {
      setAuthModalError(err instanceof Error ? err.message : 'Could not send reset email. Check the email address or use Google Sign-In above.');
    } finally {
      setAuthBusy(false);
    }
  };

  const logout = async () => {
    setAuthError(null);
    syncedUidRef.current = null;
    try {
      await signOut(auth);
      setGuestMode(false);
      setIsLandingView(true);
      setModeState('home');
      try {
        sessionStorage.removeItem('chronos_guest_preview');
      } catch {
        // ignore
      }
      navigateHistory(LANDING_ROUTE);
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const enterGuestMode = (targetMode: AppMode = 'home') => {
    setIsLandingView(false);
    setGuestMode(true);
    setModeState(targetMode);
    try {
      sessionStorage.setItem('chronos_guest_preview', '1');
    } catch {
      // ignore
    }
    navigateHistory(MODE_TO_ROUTE[targetMode]);
  };

  const exitGuestMode = () => {
    setGuestMode(false);
    setIsLandingView(true);
    setModeState('home');
    try {
      sessionStorage.removeItem('chronos_guest_preview');
    } catch {
      // ignore
    }
    navigateHistory(LANDING_ROUTE);
  };

  const showLanding = isLandingView || (!user && !guestMode);

  // Keep browser URL canonical and sync document title once auth settles
  useEffect(() => {
    if (loading || isHandlingCallback || isPassportCallbackUrl()) return;
    if (showLanding) {
      navigateHistory(LANDING_ROUTE, true);
      document.title = 'Chronos — Interactive Time-Travel Study Studio';
    } else {
      navigateHistory(MODE_TO_ROUTE[mode], true);
      document.title = MODE_TITLES[mode];
    }
  }, [loading, isHandlingCallback, showLanding, mode]);

  // Handle browser Back / Forward buttons cleanly
  useEffect(() => {
    const onPopState = () => {
      const parsed = parseAppRoute(window.location.pathname, window.location.search);
      if (parsed.kind === 'callback') return;

      if (parsed.kind === 'landing') {
        setIsLandingView(true);
        return;
      }

      if (parsed.kind === 'mode') {
        setIsLandingView(false);
        setModeState(parsed.mode);
        if (!user) {
          setGuestMode(true);
          try {
            sessionStorage.setItem('chronos_guest_preview', '1');
          } catch {
            // ignore
          }
        }
        return;
      }

      setIsLandingView(!user && !guestMode);
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [user, guestMode]);

  return (
    <AppContext.Provider value={{ 
      theme, setTheme, mode, setMode, user, resolvedEmail, credits, starWallet, activePlan, hasProAccess, isTester, isSuper, isSwitchingPlan, switchTesterPlan, refreshCredits, loading, isLoggingIn, isHandlingCallback, login, logout, authError, setAuthError,
      guestMode, showLanding, enterGuestMode, exitGuestMode, preferredEra, setPreferredEra,
      preferredFigureId, setPreferredFigureId,
      preferredStudyContext, setPreferredStudyContext,
      timelineState: {
        activeEraId,
        setActiveEraId,
        scrollToEra: scrollFn,
        jumpToStart: startFn,
        jumpToEnd: endFn,
        setScrollToEra: setScrollFn,
        setJumpToStart: setStartFn,
        setJumpToEnd: setEndFn
      }
    }}>
      {children}

      {/* Sign-In & Password Recovery Modal */}
      <AnimatePresence>
        {showAuthModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[220] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
            onClick={() => !authBusy && setShowAuthModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className={cn(
                'w-full max-w-md rounded-3xl border p-6 md:p-7 shadow-2xl space-y-5 relative',
                theme === 'futuristic'
                  ? 'bg-[#090e18] border-cyan-500/40 text-white'
                  : 'bg-[#1a140e] border-amber-600/45 text-amber-50'
              )}
            >
              <button
                onClick={() => !authBusy && setShowAuthModal(false)}
                className="absolute top-4 right-4 p-2 rounded-xl bg-white/5 hover:bg-white/15 text-white/70 hover:text-white transition-colors"
                aria-label="Close sign-in dialog"
              >
                <X size={16} />
              </button>

              <div className="space-y-1.5 pr-8">
                <p className={cn(
                  'text-[10px] font-black uppercase tracking-[0.28em]',
                  theme === 'futuristic' ? 'text-cyan-400' : 'text-amber-400'
                )}>
                  StarVortexAI · Chronos Access
                </p>
                <h2 className="text-xl font-black tracking-tight">
                  Sign In or Reset Password
                </h2>
                <p className="text-xs opacity-70 leading-relaxed">
                  Don&apos;t remember your password? Use 1-click Google Sign-In (no password needed) or send a password reset link to your email.
                </p>
              </div>

              {authModalError && (
                <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/40 text-red-200 text-xs flex items-start gap-2">
                  <AlertCircle size={15} className="shrink-0 mt-0.5 text-red-400" />
                  <span>{authModalError}</span>
                </div>
              )}

              {authModalSuccess && (
                <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs flex items-start gap-2">
                  <CheckCircle2 size={15} className="shrink-0 mt-0.5 text-emerald-400" />
                  <span>{authModalSuccess}</span>
                </div>
              )}

              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handleGoogleSignIn}
                  className={cn(
                    'w-full py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-colors shadow-lg',
                    theme === 'futuristic'
                      ? 'bg-cyan-500 text-black hover:bg-cyan-400'
                      : 'bg-amber-600 text-white hover:bg-amber-500',
                    authBusy && 'opacity-60 cursor-wait'
                  )}
                >
                  {authBusy ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
                  <span>Continue with Google (No Password Needed)</span>
                </button>

                <button
                  type="button"
                  disabled={authBusy || isLoggingIn}
                  onClick={handlePassportRedirect}
                  className="w-full py-2.5 px-4 rounded-xl text-xs font-bold uppercase tracking-wider border border-white/15 bg-white/5 hover:bg-white/10 flex items-center justify-center gap-2 transition-colors"
                >
                  <ExternalLink size={14} />
                  <span>{isLoggingIn ? 'Redirecting...' : 'Sign In via StarVortex Passport'}</span>
                </button>
              </div>

              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-white/10" />
                <span className="text-[10px] font-bold uppercase tracking-widest opacity-50">
                  Or Email &amp; Reset
                </span>
                <div className="h-px flex-1 bg-white/10" />
              </div>

              <form onSubmit={handleEmailSignIn} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase tracking-wider opacity-70 flex items-center gap-1.5">
                    <Mail size={12} />
                    <span>Email Address</span>
                  </label>
                  <input
                    type="email"
                    value={authEmailInput}
                    onChange={(e) => setAuthEmailInput(e.target.value)}
                    placeholder="you@gmail.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm outline-none focus:border-cyan-400"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase tracking-wider opacity-70 flex items-center gap-1.5">
                    <KeyRound size={12} />
                    <span>Password</span>
                  </label>
                  <input
                    type="password"
                    value={authPasswordInput}
                    onChange={(e) => setAuthPasswordInput(e.target.value)}
                    placeholder="Leave blank to send reset email"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-black/50 border border-white/15 text-sm outline-none focus:border-cyan-400"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <button
                    type="submit"
                    disabled={authBusy}
                    className="py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-bold uppercase tracking-wider transition-colors"
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    disabled={authBusy}
                    onClick={handlePasswordReset}
                    className="py-2.5 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-xs font-bold uppercase tracking-wider transition-colors"
                  >
                    Forgot Password?
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppContext.Provider>
  );
};

const SidebarButton: React.FC<{ 
  icon: React.ReactNode; 
  active: boolean; 
  onClick: () => void; 
  label: string;
  expanded: boolean;
}> = ({ icon, active, onClick, label, expanded }) => {
  const { theme } = useApp();
  return (
    <motion.button
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={cn(
        "relative flex items-center gap-4 p-4 rounded-xl transition-all duration-300 group overflow-hidden mx-2",
        active 
          ? (theme === 'futuristic' ? "bg-cyan-500 text-black shadow-[0_0_15px_rgba(6,182,212,0.5)]" : "bg-amber-600 text-white shadow-lg")
          : (theme === 'futuristic' ? "text-cyan-400/40 hover:text-cyan-400 hover:bg-cyan-500/5" : "text-amber-100/40 hover:text-amber-100 hover:bg-amber-900/10")
      )}
    >
      {/* Rectangular Tab Indicator */}
      {active && (
        <motion.div
          layoutId="sidebar-active-indicator"
          className={cn(
            "absolute left-0 top-0 bottom-0 w-1",
            theme === 'futuristic' ? "bg-white" : "bg-amber-200"
          )}
        />
      )}
      
      <div className="shrink-0 relative z-10">
        {icon}
      </div>
      
      <AnimatePresence>
        {expanded && (
          <motion.span
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            className="text-xs font-bold uppercase tracking-[0.2em] whitespace-nowrap relative z-10"
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>

      {!expanded && (
        <span className={cn(
          "absolute left-20 px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none whitespace-nowrap text-[10px] font-bold tracking-[0.2em] uppercase z-[100]",
          theme === 'futuristic' ? "bg-cyan-500 text-black" : "bg-amber-800 text-white"
        )}>
          {label}
        </span>
      )}
    </motion.button>
  );
};

const NavButton: React.FC<{ 
  icon: React.ReactNode; 
  active: boolean; 
  onClick: () => void; 
  label: string;
  theme: string;
  proTag?: boolean;
}> = ({ icon, active, onClick, label, theme, proTag }) => {
  return (
    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={cn(
        "relative flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all duration-300 group",
        active 
          ? (theme === 'futuristic' ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30" : "bg-amber-900/40 text-amber-500 border border-amber-900/40")
          : (theme === 'futuristic' ? "text-white/40 hover:text-white hover:bg-white/5" : "text-amber-100/40 hover:text-amber-100 hover:bg-amber-900/10")
      )}
    >
      <div className="shrink-0">
        {icon}
      </div>
      <span className="text-[10px] font-bold uppercase tracking-widest hidden md:inline whitespace-nowrap">
        {label}
      </span>
      {proTag && (
        <span className={cn(
          "hidden xl:inline-flex px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider",
          theme === 'futuristic' ? "bg-amber-400/20 text-amber-300" : "bg-amber-500/25 text-amber-200"
        )}>
          PRO
        </span>
      )}
      {active && (
        <motion.div 
          layoutId="nav-active-indicator"
          className={cn(
            "absolute -bottom-1 left-2 right-2 h-0.5 rounded-full",
            theme === 'futuristic' ? "bg-cyan-500 shadow-[0_0_10px_#06b6d4]" : "bg-amber-500 shadow-[0_0_10px_#f59e0b]"
          )}
        />
      )}
    </motion.button>
  );
};

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    theme,
    setTheme,
    mode,
    setMode,
    user,
    activePlan,
    credits,
    starWallet,
    hasProAccess,
    isTester,
    isSuper,
    isSwitchingPlan,
    switchTesterPlan,
    login,
    logout,
    exitGuestMode,
    timelineState,
  } = useApp();
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(false);
  const [scrollY, setScrollY] = useState(0);
  const [xpToasts, setXpToasts] = useState<Array<GrindOSXpEventDetail & { toastKey: string; isError?: boolean; errorMsg?: string }>>([]);

  useEffect(() => {
    const handleGrindOSXp = (event: Event) => {
      const detail = (event as CustomEvent<GrindOSXpEventDetail>).detail;
      if (!detail) return;
      const toastKey = `${detail.id}_${Math.random().toString(36).slice(2, 7)}`;
      setXpToasts((prev) => [...prev.slice(-2), { ...detail, toastKey }]);
      window.setTimeout(() => {
        setXpToasts((prev) => prev.filter((item) => item.toastKey !== toastKey));
      }, 3800);
    };

    const handleGrindOSXpError = (event: Event) => {
      const detail = (event as CustomEvent<GrindOSXpErrorDetail>).detail;
      if (!detail) return;
      const toastKey = `err_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setXpToasts((prev) => [
        ...prev.slice(-2),
        {
          id: toastKey,
          sourceApp: CHRONOS_APP_ID,
          category: 'knowledge',
          baseXp: 0,
          shards: 0,
          label: detail.label,
          createdAt: Date.now(),
          toastKey,
          isError: true,
          errorMsg: detail.message,
        },
      ]);
      window.setTimeout(() => {
        setXpToasts((prev) => prev.filter((item) => item.toastKey !== toastKey));
      }, 5000);
    };

    window.addEventListener(GRINDOS_XP_EVENT, handleGrindOSXp);
    window.addEventListener(GRINDOS_XP_ERROR_EVENT, handleGrindOSXpError);
    return () => {
      window.removeEventListener(GRINDOS_XP_EVENT, handleGrindOSXp);
      window.removeEventListener(GRINDOS_XP_ERROR_EVENT, handleGrindOSXpError);
    };
  }, []);

  // Preload critical assets
  useEffect(() => {
    const criticalImages = [
      ...HISTORICAL_FIGURES.map(f => f.avatar),
      ...ERAS.map(e => e.heroImage),
      ...ERAS.map(e => e.imageUrl),
      ...ERAS.flatMap(e => e.gallery.map(g => g.url))
    ];
    // Use a small delay to not block the main thread
    const timeout = setTimeout(() => {
      preloadImages(criticalImages);
    }, 1000);
    return () => clearTimeout(timeout);
  }, []);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    setScrollY(e.currentTarget.scrollTop);
  };

  const toggleTheme = () => {
    setIsTransitioning(true);
    setTimeout(() => {
      setTheme(theme === 'futuristic' ? 'ancient' : 'futuristic');
      setTimeout(() => setIsTransitioning(false), 500);
    }, 500);
  };

  const isTimelineMode = mode === 'history' && !isTransitioning;

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden">
      {/* 60fps Starfield, Aurora & Astrolabe Background */}
      <TemporalBackdrop theme={theme} intensity="workspace" />

      {/* Theme Transition Shockwave Overlay */}
      <AnimatePresence>
        {isTransitioning && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="fixed inset-0 z-[120] pointer-events-none flex items-center justify-center"
          >
            <motion.div
              initial={{ scale: 0.15, rotate: 0, opacity: 0.9 }}
              animate={{ scale: 6, rotate: 180, opacity: 0 }}
              transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
              className={cn(
                'w-72 h-72 rounded-full border-2',
                theme === 'futuristic'
                  ? 'border-cyan-400 shadow-[0_0_80px_rgba(34,211,238,0.65)] portal-vortex'
                  : 'border-amber-400 shadow-[0_0_80px_rgba(245,158,11,0.65)] ancient-portal'
              )}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Global Navbar */}
      <header className="fixed top-0 left-0 right-0 z-[100] flex justify-center p-6 pointer-events-none">
        <motion.nav 
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className={cn(
            "flex items-center gap-2 p-2 rounded-2xl border backdrop-blur-xl pointer-events-auto shadow-2xl",
            theme === 'futuristic' ? "bg-black/60 border-cyan-500/20 shadow-cyan-500/10" : "bg-[#1a140e]/80 border-amber-900/40 shadow-amber-900/20"
          )}
        >
          <NavButton icon={<Home size={18} />} active={mode === 'home'} onClick={() => setMode('home')} label="Dashboard" theme={theme} />
          <NavButton icon={<Clock size={18} />} active={mode === 'history'} onClick={() => setMode('history')} label="History" theme={theme} />
          <NavButton icon={<Compass size={18} />} active={mode === 'wwii'} onClick={() => setMode('wwii')} label="WWII" theme={theme} />
          <NavButton icon={<Eye size={18} />} active={mode === 'visualizer'} onClick={() => setMode('visualizer')} label="Visualizer" theme={theme} />
          <NavButton icon={<Target size={18} />} active={mode === 'mission'} onClick={() => setMode('mission')} label="Missions" theme={theme} />
          <NavButton icon={<MessageSquare size={18} />} active={mode === 'talk'} onClick={() => setMode('talk')} label="Comms" theme={theme} />
          <NavButton icon={<GitBranch size={18} />} active={mode === 'whatif'} onClick={() => setMode('whatif')} label="What-If" theme={theme} proTag />
          <NavButton icon={<GraduationCap size={18} />} active={mode === 'scholar'} onClick={() => setMode('scholar')} label="3D Lab" theme={theme} proTag />
          <NavButton icon={<ShoppingBag size={18} />} active={mode === 'shop'} onClick={() => setMode('shop')} label="Stars" theme={theme} />
          
          <div className="w-px h-6 bg-white/10 mx-1" />
          
          {/* Jump Buttons (only in history mode) */}
          <AnimatePresence>
            {mode === 'history' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8, width: 0 }}
                animate={{ opacity: 1, scale: 1, width: 'auto' }}
                exit={{ opacity: 0, scale: 0.8, width: 0 }}
                className="flex items-center gap-1 overflow-hidden"
              >
                <NavButton icon={<ArrowUp size={16} />} active={false} onClick={timelineState.jumpToStart} label="Past" theme={theme} />
                <NavButton icon={<ArrowDown size={16} />} active={false} onClick={timelineState.jumpToEnd} label="Present" theme={theme} />
                <div className="w-px h-6 bg-white/10 mx-1" />
              </motion.div>
            )}
          </AnimatePresence>

          <button
             onClick={toggleTheme}
             className={cn(
               "p-2 rounded-xl transition-all hover:scale-110 group",
               theme === 'futuristic' ? "text-cyan-400" : "text-amber-500"
             )}
          >
            {theme === 'futuristic' ? <Sparkles size={18} /> : <Scroll size={18} />}
          </button>

          <a
            href={STARVORTEX_MAINFRAME_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "px-2.5 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5 transition-all",
              theme === 'futuristic'
                ? "text-cyan-400/70 hover:text-cyan-300 hover:bg-cyan-500/10"
                : "text-amber-300/70 hover:text-amber-200 hover:bg-amber-900/20"
            )}
            title="Return to StarVortexAI Mainframe"
          >
            <span className="hidden xl:inline">StarVortex</span>
            <ExternalLink size={14} />
          </a>

          <div className="w-px h-6 bg-white/10 mx-1" />

          {user ? (
            <div className="flex items-center gap-2 pr-2">
              <button
                onClick={() => setMode('shop')}
                title="Open Chronos Star Shop"
                className={cn(
                  'px-2.5 py-1.5 rounded-xl border text-[11px] font-black flex items-center gap-1.5 transition-all',
                  mode === 'shop'
                    ? 'bg-amber-400 text-black border-amber-300'
                    : 'bg-amber-400/15 border-amber-400/35 text-amber-300 hover:bg-amber-400/25'
                )}
              >
                <Star size={13} className="fill-current" />
                <span className="tabular-nums">{starWallet.stars.toLocaleString()}</span>
              </button>
              <OptimizedImage 
                src={user.photoURL || `https://image.pollinations.ai/prompt/Avatar%20of%20a%20mysterious%20human%20explorer%2C%20minimalist%2C%20stylized%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?seed=${user.uid}&width=100&height=100&model=flux`} 
                alt="User" 
                className={cn(
                  "w-8 h-8 rounded-lg border",
                  theme === 'futuristic' ? "border-cyan-500/50" : "border-amber-600/50"
                 )}
              />
              <button 
                onClick={logout}
                className="p-2 rounded-xl text-red-400 hover:bg-red-500/20 transition-all"
                title="Logout"
              >
                <LogOut size={18} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 pr-1">
              <button
                onClick={exitGuestMode}
                className={cn(
                  "px-3 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all whitespace-nowrap shrink-0",
                  theme === 'futuristic' ? "text-white/60 hover:text-white hover:bg-white/10" : "text-amber-200/70 hover:text-amber-100 hover:bg-amber-900/20"
                )}
                title="Back to Overview"
              >
                Overview
              </button>
              <button 
                onClick={login}
                className={cn(
                  "px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center gap-2 whitespace-nowrap shrink-0",
                  theme === 'futuristic' ? "bg-cyan-500 text-black shadow-[0_0_15px_rgba(6,182,212,0.5)]" : "bg-amber-600 text-white shadow-lg"
                )}
              >
                <LogIn size={16} />
                <span>Sign In</span>
              </button>
            </div>
          )}
        </motion.nav>
      </header>

      {/* Main Layout Structure */}
      <div className="flex flex-1 relative z-10 overflow-hidden">
        {/* Sidebar Navigation */}
        <AnimatePresence mode="wait">
          {!isTimelineMode ? (
            <motion.aside
              key="global-sidebar"
              initial={{ x: -80, opacity: 0 }}
              animate={{ x: 0, opacity: 1, width: isSidebarExpanded ? 240 : 80 }}
              exit={{ x: -80, opacity: 0 }}
              transition={{ type: "spring", damping: 20, stiffness: 100 }}
              onMouseEnter={() => setIsSidebarExpanded(true)}
              onMouseLeave={() => setIsSidebarExpanded(false)}
              className={cn(
                "h-screen sticky top-0 z-[60] flex flex-col transition-all duration-500 border-r overflow-hidden pt-24",
                theme === 'futuristic' 
                  ? "bg-black/40 border-cyan-500/10 backdrop-blur-xl" 
                  : "bg-[#1a140e]/60 border-amber-900/20 backdrop-blur-md shadow-[10px_0_30px_rgba(0,0,0,0.3)]"
              )}
            >
              {/* Navigation Links */}
              <nav className="px-3 flex flex-col gap-4 flex-1">
                <SidebarButton icon={<Home size={22} />} active={mode === 'home'} onClick={() => setMode('home')} label="Dashboard" expanded={isSidebarExpanded} />
                <SidebarButton icon={<Clock size={22} />} active={mode === 'history'} onClick={() => setMode('history')} label="Timeline" expanded={isSidebarExpanded} />
                <SidebarButton icon={<Compass size={22} />} active={mode === 'wwii'} onClick={() => setMode('wwii')} label="WWII Archive" expanded={isSidebarExpanded} />
                <SidebarButton icon={<Eye size={22} />} active={mode === 'visualizer'} onClick={() => setMode('visualizer')} label="Visualizer" expanded={isSidebarExpanded} />
                <SidebarButton icon={<Target size={22} />} active={mode === 'mission'} onClick={() => setMode('mission')} label="Missions" expanded={isSidebarExpanded} />
                <SidebarButton icon={<MessageSquare size={22} />} active={mode === 'talk'} onClick={() => setMode('talk')} label="Comm-Link" expanded={isSidebarExpanded} />
                <SidebarButton icon={<GitBranch size={22} />} active={mode === 'whatif'} onClick={() => setMode('whatif')} label="What-If" expanded={isSidebarExpanded} />
                <SidebarButton icon={<GraduationCap size={22} />} active={mode === 'scholar'} onClick={() => setMode('scholar')} label="ChronoLab 3D" expanded={isSidebarExpanded} />
                <SidebarButton icon={<ShoppingBag size={22} />} active={mode === 'shop'} onClick={() => setMode('shop')} label="Star Shop" expanded={isSidebarExpanded} />
              </nav>
            </motion.aside>
          ) : null}
        </AnimatePresence>

        {/* Tester / Super Pass Plan Switcher (Invisible to standard accounts) */}
        {isTester && (
          <div
            className={cn(
              'fixed top-24 right-4 z-[95] flex items-center gap-1.5 px-3 py-1.5 rounded-xl border backdrop-blur-xl shadow-xl text-[10px] font-bold',
              theme === 'futuristic'
                ? 'bg-black/80 border-amber-400/40 text-amber-200'
                : 'bg-[#1a140e]/90 border-amber-500/40 text-amber-100'
            )}
          >
            <Crown size={12} className="text-amber-400 shrink-0" />
            <span className="uppercase tracking-wider text-amber-300/90 hidden sm:inline">
              {isSuper ? 'Admin:' : 'Tester:'}
            </span>
            {(['free', 'plus', 'classroom'] as CreditPlan[]).map((planKey) => {
              const active = activePlan === planKey;
              const shortLabel = planKey === 'free' ? 'Free' : planKey === 'plus' ? 'Plus' : 'Class';
              return (
                <button
                  key={planKey}
                  disabled={isSwitchingPlan}
                  onClick={() => switchTesterPlan(planKey)}
                  title={`Switch to ${PLAN_LIMITS[planKey].label} (${PLAN_LIMITS[planKey].monthlyLimit} credits/mo)`}
                  className={cn(
                    'px-2 py-1 rounded-lg uppercase tracking-wider transition-all',
                    active
                      ? 'bg-amber-400 text-black font-black shadow'
                      : 'bg-white/5 text-white/70 hover:bg-white/15 hover:text-white',
                    isSwitchingPlan && 'opacity-50 cursor-wait'
                  )}
                >
                  {shortLabel}
                </button>
              );
            })}
            {isSuper ? (
              <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 uppercase tracking-wider text-[9px] font-black hidden md:inline">
                FREE ACCESS
              </span>
            ) : credits && (
              <span className="text-[10px] opacity-65 pl-1 hidden md:inline tabular-nums">
                {Math.max(0, credits.monthlyLimit - credits.creditsUsed)}/{credits.monthlyLimit}
              </span>
            )}
            {hasProAccess && (
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 uppercase tracking-wider text-[9px] font-black hidden lg:inline">
                PRO ON
              </span>
            )}
          </div>
        )}

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden relative">
          <main 
            className="flex-1 relative z-10 overflow-y-auto scroll-smooth pt-24"
            onScroll={handleScroll}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={mode}
                initial={{ opacity: 0, y: 18, scale: 0.985, filter: 'blur(8px)' }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -14, scale: 1.015, filter: 'blur(8px)' }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="h-full"
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </main>

          {/* Bottom Gradient Fade (Visual Hint for Scroll) */}
          {mode !== 'talk' && mode !== 'history' && (
            <div className={cn(
              "absolute bottom-0 left-0 right-0 h-32 pointer-events-none z-20 transition-opacity duration-500",
              scrollY > 100 ? "opacity-0" : "opacity-100",
              theme === 'futuristic' 
                ? "bg-gradient-to-t from-black to-transparent" 
                : "bg-gradient-to-t from-[#1a140e] to-transparent"
            )} />
          )}
        </div>
      </div>

      {/* GrindOS Ecosystem XP Bridge Toasts */}
      <div className="fixed bottom-6 right-6 z-[130] flex flex-col items-end gap-2 pointer-events-none">
        <AnimatePresence>
          {xpToasts.map((toast) => (
            <motion.div
              key={toast.toastKey}
              initial={{ opacity: 0, y: 16, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.94 }}
              transition={{ duration: 0.25 }}
              className={cn(
                'flex items-center gap-2.5 px-4 py-2.5 rounded-2xl border backdrop-blur-xl shadow-2xl max-w-xs',
                toast.isError
                  ? 'bg-[#220a0a]/95 border-red-400/60 text-red-100 shadow-red-500/20'
                  : theme === 'futuristic'
                    ? 'bg-[#07131a]/95 border-cyan-400/50 text-cyan-100 shadow-cyan-500/20'
                    : 'bg-[#21170e]/95 border-amber-500/50 text-amber-100 shadow-amber-900/30'
              )}
            >
              <div
                className={cn(
                  'p-1.5 rounded-lg shrink-0',
                  toast.isError
                    ? 'bg-red-500/25 text-red-300'
                    : theme === 'futuristic'
                      ? 'bg-cyan-400/20 text-cyan-300'
                      : 'bg-amber-500/20 text-amber-300'
                )}
              >
                <Zap size={14} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-black tracking-wide leading-tight">
                  {toast.isError
                    ? 'GrindOS XP Sync Deferred'
                    : `+${toast.baseXp} XP · +${toast.shards} Shards synced to GrindOS`}
                </p>
                <p className="text-[10px] opacity-75 truncate">
                  {toast.isError ? `${toast.label} — Re-syncing via Passport` : toast.label}
                </p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};
