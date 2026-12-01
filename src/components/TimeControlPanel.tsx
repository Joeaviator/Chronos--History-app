import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from './Layout';
import { cn } from '../lib/utils';
import { ERAS } from '../constants';
import { OptimizedImage } from './OptimizedImage';
import * as Icons from 'lucide-react';
import { 
  Clock, Home, Sword, Settings, Palette, ArrowUp, ArrowDown, LayoutList, Info, History
} from 'lucide-react';
import { Era } from '../types';

export const TimeControlPanel: React.FC = () => {
  const { theme, setMode, timelineState } = useApp();
  const { activeEraId, setActiveEraId, scrollToEra, jumpToStart, jumpToEnd } = timelineState;
  const [expanded, setExpanded] = useState({ eras: true, themes: true, actions: true });
  const [activeTheme, setActiveTheme] = useState<string | null>(null);

  const categories = [
    { id: 'daily', name: 'Daily Life', icon: <Home size={16} /> },
    { id: 'war', name: 'War & Conquest', icon: <Sword size={16} /> },
    { id: 'tech', name: 'Inventions', icon: <Settings size={16} /> },
    { id: 'culture', name: 'Culture', icon: <Palette size={16} /> },
  ];

  const toggleSection = (section: keyof typeof expanded) => {
    setExpanded(prev => ({ ...prev, [section]: !prev[section] }));
  };

  return (
    <motion.aside
      initial={{ x: -100, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      className={cn(
        "w-80 h-full border-r relative z-50 flex flex-col overflow-hidden",
        theme === 'futuristic' 
          ? "bg-black/80 backdrop-blur-xl border-cyan-500/20" 
          : "bg-[#1a140e]/95 backdrop-blur-md border-amber-900/30 shadow-[10px_0_30px_rgba(0,0,0,0.5)]"
      )}
    >
      {/* Back to Hub Button */}
      <button 
        onClick={() => setMode('home')}
        className={cn(
          "absolute top-8 right-6 p-2 rounded-lg transition-all z-20 hover:scale-110",
          theme === 'futuristic' ? "text-cyan-400 hover:bg-cyan-500/10" : "text-amber-500 hover:bg-amber-900/20"
        )}
        title="Back to Home"
      >
        <Home size={18} />
      </button>

      {/* Decorative vertical line */}
      <div className={cn(
        "absolute left-8 top-0 bottom-0 w-px",
        theme === 'futuristic' 
          ? "bg-gradient-to-b from-transparent via-cyan-500/50 to-transparent" 
          : "bg-gradient-to-b from-transparent via-amber-900/30 to-transparent"
      )} />

      {/* Futuristic Energy / Ancient Dust Flow */}
      {theme === 'futuristic' ? (
        <motion.div 
          animate={{ top: ['-10%', '110%'] }}
          transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
          className="absolute left-[31px] w-[3px] h-20 bg-cyan-400 blur-[2px] z-0"
        />
      ) : (
        <div className="absolute left-8 top-0 bottom-0 pointer-events-none z-0">
          {[...Array(5)].map((_, i) => (
            <motion.div 
              key={i}
              animate={{ opacity: [0, 1, 0], y: [0, 100] }}
              transition={{ duration: 5, repeat: Infinity, delay: i * 2 }}
              className="absolute w-1 h-1 bg-amber-500/20 rounded-full"
              style={{ left: -2, top: `${i * 20}%` }}
            />
          ))}
        </div>
      )}

      {/* Header */}
      <div className="p-8 pb-4 relative z-10">
        <h2 className={cn(
          "text-xs font-black uppercase tracking-[0.4em] mb-2 opacity-50",
          theme === 'futuristic' ? "text-cyan-400" : "text-amber-500"
        )}>
          Chronos Control
        </h2>
        <div className="flex items-center gap-2">
          <Clock size={20} className={theme === 'futuristic' ? "text-cyan-400" : "text-amber-600"} />
          <span className={cn(
            "text-xl font-black tracking-tight",
            theme === 'futuristic' ? "text-white" : "text-amber-100 font-serif"
          )}>
            Timeline Nav
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar p-6 space-y-8 relative z-10">
        {/* Eras Section */}
        <section className="space-y-4">
          <button 
            onClick={() => toggleSection('eras')}
            className={cn(
              "flex items-center justify-between w-full text-left font-black uppercase tracking-widest text-[10px] opacity-40 hover:opacity-100 transition-opacity",
              theme === 'futuristic' ? "text-cyan-400" : "text-amber-500"
            )}
          >
            <span>Timeline Eras</span>
            {expanded.eras ? <ArrowUp size={12} /> : <ArrowDown size={12} />}
          </button>
          
          <AnimatePresence>
            {expanded.eras && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="space-y-2 overflow-hidden"
              >
                {ERAS.map((era) => {
                  const Icon = (Icons as any)[era.iconName || 'Circle'];
                  const isActive = activeEraId === era.id;
                  
                  return (
                    <button
                      key={era.id}
                      onClick={() => {
                        setActiveEraId(era.id);
                        scrollToEra(era.id);
                      }}
                      className={cn(
                        "w-full group flex items-center gap-4 p-3 rounded-xl transition-all relative overflow-hidden",
                        isActive 
                          ? (theme === 'futuristic' ? "bg-cyan-500 text-black shadow-[0_0_20px_rgba(6,182,212,0.5)]" : "bg-amber-600/20 text-amber-100 border border-amber-500/30")
                          : "hover:bg-white/5 text-white/60 hover:text-white"
                      )}
                    >
                      <motion.div 
                        initial={{ opacity: 0, x: 20 }}
                        whileHover={{ opacity: 1, x: 0 }}
                        className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none z-20"
                      >
                        <OptimizedImage 
                          src={era.imageUrl} 
                          className="w-12 h-12 rounded-lg border border-white/20 shadow-xl"
                        />
                      </motion.div>

                      <div className={cn(
                        "relative z-10 w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform group-hover:scale-110",
                        isActive 
                          ? (theme === 'futuristic' ? "bg-black/20" : "bg-amber-600 text-white")
                          : (theme === 'futuristic' ? "bg-cyan-500/10 text-cyan-400" : "bg-amber-900/30 text-amber-500")
                      )}>
                        {Icon ? <Icon size={16} /> : <History size={16} />}
                      </div>
                      
                      <div className="flex flex-col items-start overflow-hidden relative z-10 text-left">
                        <span className="text-xs font-black truncate uppercase tracking-wider">{era.title}</span>
                        <span className="text-[9px] opacity-40 font-mono">{era.yearRange.split('-')[0]}</span>
                      </div>
                    </button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Themes Section */}
        <section className="space-y-4">
          <button 
            onClick={() => toggleSection('themes')}
            className={cn(
              "flex items-center justify-between w-full text-left font-black uppercase tracking-widest text-[10px] opacity-40 hover:opacity-100 transition-opacity",
              theme === 'futuristic' ? "text-cyan-400" : "text-amber-500"
            )}
          >
            <span>Themes & Filters</span>
            {expanded.themes ? <ArrowUp size={12} /> : <ArrowDown size={12} />}
          </button>
          
          <AnimatePresence>
            {expanded.themes && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="grid grid-cols-2 gap-2 overflow-hidden"
              >
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setActiveTheme(activeTheme === cat.id ? null : cat.id)}
                    className={cn(
                      "flex flex-col items-center justify-center p-4 rounded-2xl gap-2 transition-all border",
                      activeTheme === cat.id
                        ? (theme === 'futuristic' ? "bg-cyan-500 text-black border-cyan-400" : "bg-amber-600 text-white border-amber-500")
                        : (theme === 'futuristic' ? "bg-white/5 border-white/10 hover:border-cyan-500/30 text-white/60" : "bg-amber-900/10 border-amber-900/30 hover:border-amber-700 text-amber-200/60")
                    )}
                  >
                    {cat.icon}
                    <span className="text-[9px] font-bold uppercase tracking-widest text-center">{cat.name}</span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Quick Actions */}
        <section className="space-y-4">
           <button 
            onClick={() => toggleSection('actions')}
            className={cn(
              "flex items-center justify-between w-full text-left font-black uppercase tracking-widest text-[10px] opacity-40 hover:opacity-100 transition-opacity",
              theme === 'futuristic' ? "text-cyan-400" : "text-amber-500"
            )}
          >
            <span>Jump Gates</span>
            {expanded.actions ? <ArrowUp size={12} /> : <ArrowDown size={12} />}
          </button>

          <AnimatePresence>
            {expanded.actions && (
              <motion.div 
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="space-y-2 overflow-hidden"
              >
                <div className="grid grid-cols-2 gap-3">
                  <button 
                    onClick={jumpToStart}
                    className={cn(
                      "flex items-center gap-2 px-3 py-4 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                      theme === 'futuristic' ? "bg-white/5 hover:bg-cyan-500/20 text-cyan-400" : "bg-amber-900/20 hover:bg-amber-800/40 text-amber-100"
                    )}
                  >
                    <LayoutList size={14} />
                    Origins
                  </button>
                  <button 
                    onClick={jumpToEnd}
                    className={cn(
                      "flex items-center gap-2 px-3 py-4 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all",
                      theme === 'futuristic' ? "bg-white/5 hover:bg-cyan-500/20 text-cyan-400" : "bg-amber-900/20 hover:bg-amber-800/40 text-amber-100"
                    )}
                  >
                    <Clock size={14} />
                    Present
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </div>

      {/* Footer Info */}
      <div className="p-8 border-t border-white/5">
        <div className={cn(
          "p-4 rounded-2xl flex items-center gap-4",
          theme === 'futuristic' ? "bg-cyan-500/5 text-cyan-400" : "bg-amber-900/20 text-amber-200"
        )}>
          <Info size={16} />
          <div className="flex flex-col">
            <span className="text-[9px] font-black uppercase tracking-widest">Active Status</span>
            <span className="text-[8px] opacity-60">Continuum Sync: OK</span>
          </div>
        </div>
      </div>
    </motion.aside>
  );
};
