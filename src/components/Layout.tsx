import React, { createContext, useContext, useState, useEffect } from 'react';
import { Theme, AppMode } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { OptimizedImage } from './OptimizedImage';
import { Sparkles, Scroll, Clock, MessageSquare, Home, History, LogIn, LogOut, User as UserIcon, Target, Eye, ArrowUp, ArrowDown, ExternalLink } from 'lucide-react';
import { cn } from '../lib/utils';
import {
  auth,
  authPersistenceReady,
  signInWithCustomToken,
  signOut,
  onAuthStateChanged,
  User
} from '../firebase';
import {
  CHRONOS_APP_ID,
  STARVORTEX_MAINFRAME_URL,
  buildPassportLoginUrl,
  syncEcosystemUser,
  syncChronosProgressOnLogin
} from '../services/ecosystemService';
import { preloadImages } from '../lib/preloader';
import { HISTORICAL_FIGURES, ERAS } from '../constants';
import { TemporalBackdrop } from './TemporalBackdrop';

interface AppContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  mode: AppMode;
  setMode: (mode: AppMode) => void;
  user: User | null;
  loading: boolean;
  isLoggingIn: boolean;
  isHandlingCallback: boolean;
  login: () => void;
  logout: () => Promise<void>;
  authError: string | null;
  setAuthError: (error: string | null) => void;
  guestMode: boolean;
  enterGuestMode: (targetMode?: AppMode) => void;
  exitGuestMode: () => void;
  preferredEra: string | null;
  setPreferredEra: (era: string | null) => void;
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
  const [theme, setTheme] = useState<Theme>('futuristic');
  const [mode, setMode] = useState<AppMode>('home');
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isHandlingCallback, setIsHandlingCallback] = useState(isPassportCallbackUrl);
  const [authError, setAuthError] = useState<string | null>(null);
  const [guestMode, setGuestMode] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('chronos_guest_preview') === '1';
    } catch {
      return false;
    }
  });
  const [preferredEra, setPreferredEra] = useState<string | null>(null);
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

      // Clear sensitive handshake params from URL immediately
      window.history.replaceState({}, document.title, '/');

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
        } else {
          syncedUidRef.current = null;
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

  const login = () => {
    setAuthError(null);
    setIsLoggingIn(true);
    window.location.assign(buildPassportLoginUrl());
  };

  const logout = async () => {
    setAuthError(null);
    syncedUidRef.current = null;
    try {
      await signOut(auth);
      setMode('home');
      if (window.location.pathname !== '/') {
        window.history.replaceState({}, document.title, '/');
      }
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const enterGuestMode = (targetMode: AppMode = 'home') => {
    setGuestMode(true);
    setMode(targetMode);
    try {
      sessionStorage.setItem('chronos_guest_preview', '1');
    } catch {
      // ignore
    }
  };

  const exitGuestMode = () => {
    setGuestMode(false);
    setMode('home');
    try {
      sessionStorage.removeItem('chronos_guest_preview');
    } catch {
      // ignore
    }
  };

  return (
    <AppContext.Provider value={{ 
      theme, setTheme, mode, setMode, user, loading, isLoggingIn, isHandlingCallback, login, logout, authError, setAuthError,
      guestMode, enterGuestMode, exitGuestMode, preferredEra, setPreferredEra,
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
}> = ({ icon, active, onClick, label, theme }) => {
  return (
    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className={cn(
        "relative flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all duration-300 group",
        active 
          ? (theme === 'futuristic' ? "bg-cyan-500/20 text-cyan-400 border border-cyan-500/30" : "bg-amber-900/40 text-amber-500 border border-amber-900/40")
          : (theme === 'futuristic' ? "text-white/40 hover:text-white hover:bg-white/5" : "text-amber-100/40 hover:text-amber-100 hover:bg-amber-900/10")
      )}
    >
      <div className="shrink-0">
        {icon}
      </div>
      <span className="text-[10px] font-bold uppercase tracking-widest hidden md:inline">
        {label}
      </span>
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
  const { theme, setTheme, mode, setMode, user, login, logout, exitGuestMode, timelineState } = useApp();
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(false);
  const [scrollY, setScrollY] = useState(0);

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
          <NavButton icon={<Home size={18} />} active={mode === 'home'} onClick={() => setMode('home')} label="Home" theme={theme} />
          <NavButton icon={<Clock size={18} />} active={mode === 'history'} onClick={() => setMode('history')} label="History" theme={theme} />
          <NavButton icon={<Eye size={18} />} active={mode === 'visualizer'} onClick={() => setMode('visualizer')} label="Visualizer" theme={theme} />
          <NavButton icon={<Target size={18} />} active={mode === 'mission'} onClick={() => setMode('mission')} label="Missions" theme={theme} />
          <NavButton icon={<MessageSquare size={18} />} active={mode === 'talk'} onClick={() => setMode('talk')} label="Comms" theme={theme} />
          
          <div className="w-px h-6 bg-white/10 mx-2" />
          
          {/* Jump Buttons (only in history mode) */}
          <AnimatePresence>
            {mode === 'history' && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8, width: 0 }}
                animate={{ opacity: 1, scale: 1, width: 'auto' }}
                exit={{ opacity: 0, scale: 0.8, width: 0 }}
                className="flex items-center gap-1 overflow-hidden"
              >
                <div className="w-px h-6 bg-white/10 mx-1" />
                <NavButton icon={<ArrowUp size={16} />} active={false} onClick={timelineState.jumpToStart} label="Past" theme={theme} />
                <NavButton icon={<ArrowDown size={16} />} active={false} onClick={timelineState.jumpToEnd} label="Present" theme={theme} />
              </motion.div>
            )}
          </AnimatePresence>

          <button
             onClick={toggleTheme}
             className={cn(
               "p-2 rounded-xl transition-all hover:scale-110 group ml-2",
               theme === 'futuristic' ? "text-cyan-400" : "text-amber-500"
             )}
          >
            {theme === 'futuristic' ? <Sparkles size={18} /> : <Scroll size={18} />}
          </button>

          <div className="w-px h-6 bg-white/10 mx-2" />

          <a
            href={STARVORTEX_MAINFRAME_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "px-3 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest flex items-center gap-1.5 transition-all",
              theme === 'futuristic'
                ? "text-cyan-400/70 hover:text-cyan-300 hover:bg-cyan-500/10"
                : "text-amber-300/70 hover:text-amber-200 hover:bg-amber-900/20"
            )}
            title="Return to StarVortexAI Mainframe"
          >
            <span className="hidden lg:inline">StarVortex</span>
            <ExternalLink size={14} />
          </a>

          <div className="w-px h-6 bg-white/10 mx-1" />

          {user ? (
            <div className="flex items-center gap-3 pr-2">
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
                <SidebarButton icon={<Home size={22} />} active={mode === 'home'} onClick={() => setMode('home')} label="Home" expanded={isSidebarExpanded} />
                <SidebarButton icon={<Clock size={22} />} active={mode === 'history'} onClick={() => setMode('history')} label="Timeline" expanded={isSidebarExpanded} />
                <SidebarButton icon={<Eye size={22} />} active={mode === 'visualizer'} onClick={() => setMode('visualizer')} label="Visualizer" expanded={isSidebarExpanded} />
                <SidebarButton icon={<Target size={22} />} active={mode === 'mission'} onClick={() => setMode('mission')} label="Missions" expanded={isSidebarExpanded} />
                <SidebarButton icon={<MessageSquare size={22} />} active={mode === 'talk'} onClick={() => setMode('talk')} label="Comm-Link" expanded={isSidebarExpanded} />
              </nav>
            </motion.aside>
          ) : null}
        </AnimatePresence>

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
    </div>
  );
};
