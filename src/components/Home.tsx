import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useApp } from './Layout';
import { cn } from '../lib/utils';
import { Clock, MessageSquare, Sparkles, Eye } from 'lucide-react';

export const Home: React.FC = () => {
  const { theme, setMode } = useApp();
  const [eggFact, setEggFact] = useState<string | null>(null);

  return (
    <div className="min-h-full flex flex-col items-center py-20 px-6 text-center relative overflow-x-hidden">
      {/* Decorative Background Elements */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div
          className={cn(
            "absolute inset-0 transition-opacity duration-1000",
            theme === 'futuristic'
              ? "bg-[radial-gradient(ellipse_at_center,rgba(6,182,212,0.08)_0%,rgba(2,6,23,0.4)_55%,transparent_100%)]"
              : "bg-[radial-gradient(ellipse_at_center,rgba(212,175,55,0.08)_0%,rgba(26,20,14,0.4)_55%,transparent_100%)]"
          )}
        />
        {theme === 'futuristic' ? (
          <div className="absolute inset-0">
            <div className="absolute top-0 left-0 w-full h-full bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:20px_20px]" />
            <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-cyan-400 rounded-full animate-ping" />
            <div className="absolute bottom-1/4 right-1/3 w-1 h-1 bg-purple-500 rounded-full animate-pulse" />
            <div className="absolute top-1/3 right-1/4 w-[1px] h-40 bg-gradient-to-b from-cyan-500 to-transparent opacity-50" />
            <div className="absolute bottom-1/3 left-1/5 w-[1px] h-60 bg-gradient-to-t from-purple-500 to-transparent opacity-30" />
            
            {/* Holographic HUD elements */}
            <div className="absolute top-10 right-10 w-48 h-48 border border-cyan-500/10 rounded-full flex items-center justify-center">
              <div className="w-40 h-40 border border-cyan-500/5 rounded-full animate-spin" style={{ animationDuration: '20s' }} />
              <div className="absolute text-[8px] font-mono text-cyan-500/40 tracking-widest uppercase">System Active</div>
            </div>
          </div>
        ) : (
          <div className="absolute inset-0">
            <div className="absolute top-1/4 right-1/4 w-8 h-8 bg-orange-500/10 rounded-full blur-xl animate-pulse" />
            <div className="absolute bottom-1/3 left-1/4 w-6 h-6 bg-yellow-600/10 rounded-full blur-xl animate-pulse" />
            
            {/* Ancient ruins silhouettes */}
            <div className="absolute bottom-0 left-0 w-full h-64 bg-gradient-to-t from-black/40 to-transparent opacity-20" />
            <div className="absolute bottom-0 left-10 w-32 h-96 bg-amber-900/10 rounded-t-full blur-sm" />
            <div className="absolute bottom-0 right-20 w-48 h-[30rem] bg-amber-900/10 rounded-t-full blur-sm" />
          </div>
        )}
      </div>

      <motion.div
        initial={{ scale: 0.5, opacity: 0, rotate: -180 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
        className="relative mb-8"
      >
        <div className={cn(
          "w-80 h-80 rounded-full flex items-center justify-center relative",
          theme === 'futuristic' ? "portal-vortex" : "ancient-portal"
        )}>
          <div className={cn(
            "w-64 h-64 rounded-full flex items-center justify-center relative z-10",
            theme === 'futuristic' ? "bg-black/80 backdrop-blur-md border border-cyan-500/50" : "bg-[#1a140e] border-4 border-amber-600/50"
          )}>
            <motion.div
              animate={{ 
                scale: [1, 1.1, 1],
                rotate: [0, 5, -5, 0]
              }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            >
              <Sparkles size={64} className={theme === 'futuristic' ? "text-cyan-400" : "text-amber-500"} />
            </motion.div>
            
            {/* Hidden Easter Egg: Center click */}
            <button 
              className="absolute inset-0 rounded-full z-20 cursor-default"
              onClick={() => {
                const facts = [
                  "TIME PARADOX: Cleopatra lived closer to the iPhone than to the building of the Great Pyramid!",
                  "SECRET: The Great Wall of China is NOT visible from space with the naked eye.",
                  "MYTH: Vikings didn't actually wear horned helmets. That was added by 19th-century opera designers!",
                  "ANOMALY: Oxford University is older than the Aztec Empire!"
                ];
                setEggFact(facts[Math.floor(Math.random() * facts.length)]);
              }}
            />
          </div>
        </div>

        {/* Orbiting Elements */}
        {[...Array(3)].map((_, i) => (
          <motion.div
            key={i}
            animate={{ rotate: 360 }}
            transition={{ duration: 10 + i * 5, repeat: Infinity, ease: "linear" }}
            className="absolute inset-[-20px] pointer-events-none"
          >
            <div 
              className={cn(
                "w-4 h-4 rounded-full absolute",
                theme === 'futuristic' ? "bg-cyan-400 neon-glow" : "bg-amber-600 gold-glow"
              )} 
              style={{ top: '50%', left: '0' }}
            />
          </motion.div>
        ))}
      </motion.div>

      <div className="relative z-10">
        <motion.h2
          initial={{ y: 30, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.8 }}
          className={cn(
            "text-5xl md:text-7xl font-black mb-6 tracking-tighter",
            theme === 'futuristic' ? "text-white" : "text-amber-100 font-serif italic"
          )}
        >
          {theme === 'futuristic' ? "The Human Story, Reimagined." : "The Sands of Time Await..."}
        </motion.h2>

        <motion.p
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 1 }}
          className={cn(
            "max-w-2xl text-xl mb-12 mx-auto leading-relaxed",
            theme === 'futuristic' ? "text-cyan-100/80" : "text-amber-200/70 italic"
          )}
        >
          {theme === 'futuristic' 
            ? "Travel through time to meet the people who shaped our world. Walk their streets, hear their voices, and discover the secrets of our shared history."
            : "Listen closely to the whispers of the ancients. The stone remembers what the wind has forgotten."}
        </motion.p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full max-w-6xl mx-auto mb-20">
          <ModeCard 
            title="Timeline" 
            desc="Scroll through the ages. Explore pivotal eras from the Stone Age to the Contemporary Era." 
            onClick={() => setMode('history')} 
            icon={<Clock size={32} />}
          />
          <ModeCard 
            title="Visualizer" 
            desc="Witness deep historical moments through AI-generated immersive scenes." 
            onClick={() => setMode('visualizer')} 
            icon={<Eye size={32} />}
          />
          <ModeCard 
            title="Comm-Link" 
            desc="Have a real conversation with history's greatest minds and hear their stories." 
            onClick={() => setMode('talk')} 
            onEasterEgg={() => setEggFact("HIDDEN ARCHIVE UNLOCKED: In 1923, archeologists found a 3,000-year-old pot of honey in an Egyptian tomb... and it was still edible!")}
            icon={<MessageSquare size={32} />}
          />
        </div>

        {/* Scroll Indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="flex flex-col items-center gap-2 text-white/30"
        >
          <span className="text-[10px] uppercase tracking-[0.3em]">Scroll to Discover</span>
          <div className="w-[1px] h-12 bg-gradient-to-b from-white/30 to-transparent" />
        </motion.div>
      </div>

      {eggFact && (
        <div
          className={cn(
            "fixed bottom-8 right-8 z-50 max-w-sm p-5 rounded-2xl border backdrop-blur-xl shadow-2xl text-left flex flex-col gap-3",
            theme === 'futuristic'
              ? "bg-black/90 border-cyan-500/40 text-cyan-100"
              : "bg-[#1a140e]/95 border-amber-500/40 text-amber-100"
          )}
        >
          <p className="text-xs leading-relaxed font-medium">{eggFact}</p>
          <button
            onClick={() => setEggFact(null)}
            className="self-end text-[10px] font-bold uppercase tracking-widest opacity-70 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
};

const ModeCard: React.FC<{ title: string; desc: string; onClick: () => void; onEasterEgg?: () => void; icon: React.ReactNode }> = ({ title, desc, onClick, onEasterEgg, icon }) => {
  const { theme } = useApp();
  return (
    <motion.button
      whileHover={{ scale: 1.02, y: -5 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={cn(
        "p-8 text-left transition-all duration-500 group relative overflow-hidden rounded-[32px]",
        theme === 'futuristic' ? "hologram-panel hover:bg-cyan-500/10" : "temple-panel hover:bg-amber-900/20"
      )}
    >
      <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-30 transition-opacity">
        {React.cloneElement(icon as React.ReactElement, { size: 120 })}
      </div>
      
      <div className={cn(
        "mb-6 p-4 rounded-2xl w-fit relative z-10",
        theme === 'futuristic' ? "bg-cyan-500/20 text-cyan-400 neon-glow" : "bg-amber-800/20 text-amber-500 torch-glow"
      )}>
        {icon}
      </div>
      
      <h3 className={cn(
        "text-3xl font-black mb-4 relative z-10",
        theme === 'futuristic' ? "text-white" : "text-amber-100 font-serif"
      )}>
        {title}
      </h3>
      
      <p className={cn(
        "text-base leading-relaxed relative z-10",
        theme === 'futuristic' ? "text-cyan-100/60 font-mono" : "text-amber-200/70"
      )}>
        {desc}
      </p>

      {/* Secret Easter Egg: Corner click */}
      {onEasterEgg && (
        <div 
          className="absolute bottom-0 right-0 w-10 h-10 cursor-help opacity-0 group-hover:opacity-100"
          onClick={(e) => {
            e.stopPropagation();
            onEasterEgg();
          }}
        />
      )}
    </motion.button>
  );
};

