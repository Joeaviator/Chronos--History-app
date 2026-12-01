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
import { TimeControlPanel } from './TimeControlPanel';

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

  return (
    <AppContext.Provider value={{ 
      theme, setTheme, mode, setMode, user, loading, isLoggingIn, isHandlingCallback, login, logout, authError, setAuthError,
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
  const { theme, setTheme, mode, setMode, user, loading, login, logout, timelineState } = useApp();
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(false);
  const [scrollY, setScrollY] = useState(0);

  // Preload critical assets
  useEffect(() => {
    const criticalImages = [
      ...HISTORICAL_FIGURES.map(f => f.avatar),
      ...ERAS.map(e => e.heroImage),
      ...ERAS.map(e => e.imageUrl),
      ...ERAS.flatMap(e => e.gallery.map(g => g.url)),
      "https://image.pollinations.ai/prompt/Cinematic%20collage%20of%20human%20history%20from%20ancient%20to%20modern%2C%20dreamy%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=1000&height=1000&model=flux"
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
      {/* Background Atmosphere */}
      <motion.div 
        className="fixed inset-0 pointer-events-none z-0"
        style={{ y: scrollY * -0.1 }} // Parallax effect
      >
        {/* Futuristic Background */}
        <div className={cn(
          "absolute inset-0 transition-opacity duration-1000",
          theme === 'futuristic' ? "opacity-100" : "opacity-0"
        )}>
          <div className="absolute inset-0 bg-[url('https://image.pollinations.ai/prompt/Subtle%20abstract%20carbon%20fiber%20texture%2C%20dark%20grey%2C%20seamless%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=500&height=500&model=flux')] opacity-20" />
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:40px_40px]" />
          <div className="absolute top-[-10%] left-[-10%] w-[60%] h-[60%] bg-cyan-500/10 blur-[150px] rounded-full animate-pulse" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-purple-600/10 blur-[150px] rounded-full animate-pulse" />
          
          {/* Data Streams & Holographic Blocks */}
          <div className="absolute inset-0 overflow-hidden opacity-20">
            {[...Array(15)].map((_, i) => (
              <motion.div
                key={i}
                initial={{ y: -100, x: Math.random() * 100 + '%' }}
                animate={{ y: '110vh' }}
                transition={{ duration: Math.random() * 5 + 5, repeat: Infinity, ease: "linear", delay: Math.random() * 5 }}
                className="w-[1px] h-32 bg-cyan-400/50"
              />
            ))}
            {[...Array(8)].map((_, i) => (
              <motion.div
                key={`block-${i}`}
                animate={{ 
                  y: [0, -20, 0],
                  opacity: [0.1, 0.3, 0.1],
                  rotate: [i * 15, i * 15 + 5, i * 15]
                }}
                transition={{ duration: 4 + i, repeat: Infinity }}
                className="absolute w-32 h-32 border border-cyan-500/20 rounded-lg flex items-center justify-center"
                style={{ 
                  left: (10 + i * 12) + '%', 
                  top: (5 + i * 15) + '%',
                }}
              >
                <div className="w-16 h-16 border border-cyan-500/10 rounded-full animate-ping" />
              </motion.div>
            ))}
          </div>
        </div>

        {/* Ancient Background */}
        <div className={cn(
          "absolute inset-0 transition-opacity duration-1000",
          theme === 'ancient' ? "opacity-100" : "opacity-0"
        )}>
          <div className="absolute inset-0 bg-[url('https://image.pollinations.ai/prompt/Subtle%20abstract%20dark%20stone%20texture%2C%20aged%2C%20seamless%2C%20in%20the%20style%20of%20nanao%20abanana%2C%208k?width=500&height=500&model=flux')] opacity-40" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-orange-900/5 to-black/60" />
          
          {/* Pillars & Statues (Abstract) */}
          <div className="absolute inset-0 opacity-20 pointer-events-none">
            <div className="absolute left-0 top-0 bottom-0 w-32 bg-gradient-to-r from-amber-900/40 to-transparent border-r-4 border-amber-900/30 flex flex-col justify-around items-center py-20">
              {[...Array(5)].map((_, i) => <div key={i} className="w-16 h-32 bg-amber-900/20 rounded-t-full border-2 border-amber-900/30" />)}
            </div>
            <div className="absolute right-0 top-0 bottom-0 w-32 bg-gradient-to-l from-amber-900/40 to-transparent border-l-4 border-amber-900/30 flex flex-col justify-around items-center py-20">
              {[...Array(5)].map((_, i) => <div key={i} className="w-16 h-32 bg-amber-900/20 rounded-t-full border-2 border-amber-900/30" />)}
            </div>
            
            {/* Floating Runes */}
            {[...Array(20)].map((_, i) => (
              <motion.div
                key={`rune-${i}`}
                animate={{ 
                  opacity: [0.1, 0.5, 0.1],
                  y: [0, -20, 0],
                  rotate: [0, 10, -10, 0]
                }}
                transition={{ duration: 6 + i, repeat: Infinity }}
                className="absolute text-amber-500/20 font-serif text-5xl rune-glow"
                style={{ 
                  left: (5 + Math.random() * 90) + '%', 
                  top: (5 + Math.random() * 90) + '%' 
                }}
              >
                {['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ', 'ᚺ', 'ᚻ', 'ᚼ'][i % 11]}
              </motion.div>
            ))}
          </div>

          {/* Dust Particles */}
          <div className="absolute inset-0 overflow-hidden">
            {[...Array(40)].map((_, i) => (
              <div 
                key={i} 
                className="dust-particle" 
                style={{ 
                  left: Math.random() * 100 + '%', 
                  top: Math.random() * 100 + '%',
                  animationDelay: Math.random() * 10 + 's',
                  animationDuration: (Math.random() * 5 + 10) + 's'
                }} 
              />
            ))}
          </div>

          {/* Torch Flickers */}
          <div className="absolute top-20 left-10 w-48 h-48 bg-orange-500/10 blur-[80px] rounded-full torch-glow" />
          <div className="absolute bottom-20 right-10 w-64 h-64 bg-yellow-600/10 blur-[100px] rounded-full torch-glow" />
          <div className="absolute top-1/2 right-0 w-32 h-96 bg-orange-600/5 blur-[90px] rounded-full torch-glow" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80%] h-[80%] bg-amber-900/5 blur-[120px] rounded-full" />
          
          {/* Moving Shadows */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden opacity-30">
            {[...Array(3)].map((_, i) => (
              <motion.div
                key={`shadow-${i}`}
                animate={{ 
                  x: [-100, 100, -100],
                  opacity: [0.1, 0.3, 0.1]
                }}
                transition={{ duration: 15 + i * 5, repeat: Infinity, ease: "linear" }}
                className="absolute w-[40vw] h-full bg-black/40 blur-[100px]"
                style={{ left: (i * 30) + '%' }}
              />
            ))}
          </div>
        </div>
      </motion.div>

      {/* Theme Transition Overlay */}
      <AnimatePresence>
        {isTransitioning && (
          <motion.div
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 5 }}
            exit={{ opacity: 0, scale: 10 }}
            transition={{ duration: 0.8, ease: "easeInOut" }}
            className={cn(
              "fixed inset-0 z-[100] pointer-events-none flex items-center justify-center",
              theme === 'futuristic' ? "text-cyan-400" : "text-amber-500"
            )}
          >
            <div className={cn(
              "w-64 h-64 rounded-full",
              theme === 'futuristic' ? "ancient-portal" : "portal-vortex"
            )} />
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
            <button 
              onClick={login}
              className={cn(
                "px-4 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center gap-2",
                theme === 'futuristic' ? "bg-cyan-500 text-black shadow-[0_0_15px_rgba(6,182,212,0.5)]" : "bg-amber-600 text-white shadow-lg"
              )}
            >
              <LogIn size={16} />
              <span>Login using Passport</span>
            </button>
          )}
        </motion.nav>
      </header>

      {/* Main Layout Structure */}
      <div className="flex flex-1 relative z-10 overflow-hidden">
        {/* Fill Empty Spaces with Ambient Elements */}
        <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
          {/* Animated Background Rings */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[120vw] h-[120vw] opacity-5">
            {[...Array(5)].map((_, i) => (
              <motion.div
                key={i}
                animate={{ rotate: 360 }}
                transition={{ duration: 20 + i * 10, repeat: Infinity, ease: "linear" }}
                className={cn(
                  "absolute inset-0 border rounded-full",
                  theme === 'futuristic' ? "border-cyan-500" : "border-amber-600"
                )}
                style={{ scale: 0.2 + i * 0.2 }}
              />
            ))}
          </div>

          {/* Corner Decals */}
          <div className="absolute top-0 left-0 w-32 h-32 border-l-2 border-t-2 border-white/5 m-8" />
          <div className="absolute top-0 right-0 w-32 h-32 border-r-2 border-t-2 border-white/5 m-8" />
          <div className="absolute bottom-0 left-0 w-32 h-32 border-l-2 border-b-2 border-white/5 m-8" />
          <div className="absolute bottom-0 right-0 w-32 h-32 border-r-2 border-b-2 border-white/5 m-8" />

          {/* Left Side Decorative Widgets */}
          <motion.div 
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            className="absolute top-32 left-8 flex flex-col gap-8 pointer-events-auto"
          >
            <div className={cn(
              "p-4 rounded-xl border flex flex-col gap-2 backdrop-blur-md shadow-xl",
              theme === 'futuristic' ? "bg-black/40 border-cyan-500/20" : "bg-[#1a140e]/40 border-amber-900/20"
            )}>
              <span className="text-[8px] uppercase tracking-widest opacity-40 font-bold">Temporal Sync</span>
              <div className="flex items-center gap-2">
                <div className={cn("w-2 h-2 rounded-full animate-pulse", theme === 'futuristic' ? "bg-cyan-500" : "bg-amber-500")} />
                <span className="text-[10px] font-mono">ACTIVE-LINK</span>
              </div>
            </div>
            <div className={cn(
              "p-4 rounded-xl border flex flex-col gap-2 backdrop-blur-md shadow-xl",
              theme === 'futuristic' ? "bg-black/40 border-cyan-500/20" : "bg-[#1a140e]/40 border-amber-900/20"
            )}>
              <span className="text-[8px] uppercase tracking-widest opacity-40 font-bold">Chronos Load</span>
              <div className="w-24 h-1 bg-white/5 rounded-full overflow-hidden">
                <motion.div 
                  animate={{ width: ['20%', '80%', '40%', '90%'] }}
                  transition={{ duration: 10, repeat: Infinity }}
                  className={cn("h-full", theme === 'futuristic' ? "bg-cyan-500" : "bg-amber-600")} 
                />
              </div>
            </div>
          </motion.div>

          {/* Right Side Widgets (Historical Flux) */}
          <motion.div 
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            className="absolute top-32 right-8 flex flex-col items-end gap-8 pointer-events-auto"
          >
            <div className={cn(
              "p-4 rounded-xl border flex flex-col items-end gap-2 backdrop-blur-md shadow-xl",
              theme === 'futuristic' ? "bg-black/40 border-cyan-500/20" : "bg-[#1a140e]/40 border-amber-900/20"
            )}>
              <span className="text-[8px] uppercase tracking-widest opacity-40 font-bold">Flux Frequency</span>
              <div className="flex items-center gap-1 opacity-20">
                {[...Array(8)].map((_, i) => (
                  <motion.div 
                    key={i}
                    animate={{ height: [4, 16, 4] }}
                    transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
                    className={cn("w-1", theme === 'futuristic' ? "bg-cyan-500" : "bg-amber-500")}
                  />
                ))}
              </div>
            </div>
          </motion.div>
        </div>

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
                initial={{ opacity: 0, y: 20, filter: 'blur(10px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -20, filter: 'blur(10px)' }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className="h-full"
              >
                {children}
              </motion.div>
            </AnimatePresence>
          </main>

          {/* Bottom Gradient Fade (Visual Hint for Scroll) */}
          <div className={cn(
            "absolute bottom-0 left-0 right-0 h-32 pointer-events-none z-20 transition-opacity duration-500",
            scrollY > 100 ? "opacity-0" : "opacity-100",
            theme === 'futuristic' 
              ? "bg-gradient-to-t from-black to-transparent" 
              : "bg-gradient-to-t from-[#1a140e] to-transparent"
          )} />
        </div>
      </div>
    </div>
  );
};
