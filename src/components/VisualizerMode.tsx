import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { OptimizedImage } from './OptimizedImage';
import { 
  Eye, 
  MapPin, 
  Clock, 
  Layers, 
  Sparkles, 
  ChevronRight, 
  Info, 
  Zap,
  RefreshCw,
  Search,
  BookOpen,
  Home,
  Image as ImageIcon
} from 'lucide-react';
import { useApp } from './Layout';
import { cn } from '../lib/utils';
import { generateChronosImage } from '../services/imageGeneration';
import { GoogleGenerativeAI } from "@google/generative-ai";

const eras = [
  { id: 'ancient_egypt', name: 'Ancient Egypt', color: 'from-amber-400 to-orange-600' },
  { id: 'ancient_rome', name: 'Ancient Rome', color: 'from-red-600 to-red-800' },
  { id: 'medieval', name: 'Medieval Europe', color: 'from-emerald-600 to-emerald-800' },
  { id: 'renaissance', name: 'Renaissance', color: 'from-indigo-600 to-indigo-800' },
  { id: 'industrial', name: 'Industrial Revolution', color: 'from-slate-600 to-slate-800' },
  { id: 'space_age', name: 'Space Age', color: 'from-blue-600 to-blue-900' },
];

const eventTypes = [
  { id: 'daily_life', name: 'Daily Life', icon: <Home size={18} /> },
  { id: 'battle', name: 'Battle Preparation', icon: <Zap size={18} /> },
  { id: 'invention', name: 'Invention & Science', icon: <Layers size={18} /> },
  { id: 'exploration', name: 'Exploration', icon: <MapPin size={18} /> },
  { id: 'ceremony', name: 'Royal Ceremony', icon: <Sparkles size={18} /> },
];

const locations = [
  { id: 'city', name: 'Bustling City' },
  { id: 'village', name: 'Quiet Village' },
  { id: 'palace', name: 'Royal Palace' },
  { id: 'outpost', name: 'Remote Outpost' },
  { id: 'workshop', name: 'Workshop/Lab' },
];

interface GeneratedScene {
  imageUrl: string;
  title: string;
  description: string;
  context: string;
  hotspots: {
    id: string;
    label: string;
    info: string;
    x: number;
    y: number;
  }[];
}

export const VisualizerMode: React.FC = () => {
  const { theme } = useApp();
  const [selectedEra, setSelectedEra] = useState(eras[0].id);
  const [selectedType, setSelectedType] = useState(eventTypes[0].id);
  const [selectedLocation, setSelectedLocation] = useState(locations[0].id);
  const [isGenerating, setIsGenerating] = useState(false);
  const [scene, setScene] = useState<GeneratedScene | null>(null);
  const [activeHotspot, setActiveHotspot] = useState<string | null>(null);
  const [customPrompt, setCustomPrompt] = useState('');
  const [isRefining, setIsRefining] = useState(false);
  const [refinedPromptDisplay, setRefinedPromptDisplay] = useState<string | null>(null);

  const suggestions = {
    ancient_egypt: ["A bustling marketplace near the Nile", "Architects planning the Great Pyramid", "A ritual inside a sun-lit temple"],
    ancient_rome: ["Gladiators preparing in the Ludus", "The Senate in a heated debate", "A grand triumphal procession through the Forum"],
    medieval: ["A blacksmith forging a knight's armor", "Harvest festival in a peaceful village", "Scribes working in a monastery scriptorium"],
    renaissance: ["Leonardo da Vinci in his workshop", "A grand masquerade ball in Venice", "The construction of a Florentine cathedral"],
    industrial: ["Workers in a massive Victorian textile mill", "The first steam locomotive arriving at a station", "Street vendors in a foggy London evening"],
    space_age: ["Mission control during the Moon landing", "The assembly of a Saturn V rocket", "Astronauts training in a zero-G simulator"],
  };

  const witnessHistory = async (rawInput?: string) => {
    const input = rawInput || customPrompt || `A representative scene from ${eras.find(e => e.id === selectedEra)?.name}.`;
    
    setIsGenerating(true);
    setIsRefining(true);
    setActiveHotspot(null);
    setScene(null); 
    setRefinedPromptDisplay(null);

    console.log("[Visualizer] Step 1: Capture Input", { input, era: selectedEra });

    try {
      const eraName = eras.find(e => e.id === selectedEra)?.name;
      const apiKey = process.env.GEMINI_API_KEY_IMAGE || process.env.GEMINI_API_KEY;
      
      let refinedPrompt = input;
      let suggestedTitle = eraName + " Scene";
      let isHistoricallyRelevant = true;
      let feedback = "";

      if (apiKey) {
        try {
          const genAI = new GoogleGenerativeAI(apiKey);
          const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-latest" });

          // Step 2-3: Prompt Refinement & Validation (Gemini API)
          console.log("[Visualizer] Step 2-3: Refining Prompt via Gemini...");
          const refinementPrompt = `You are a historical accuracy expert.
          Target Era: ${eraName}
          User Input: "${input}"

          TASKS:
          1. REFINEMENT: Rewrite the input into a professional, cinematic 8k image prompt (style: "nanao abanana").
             - Format: "[Era] scene of [subject] performing [action], historically accurate, detailed environment, consistent style, no modern elements".
          2. VALIDATION: Check for safety and historical relevance.

          Return ONLY a JSON object:
          {
            "isSafe": boolean,
            "isHistoricallyRelevant": boolean,
            "refinedPrompt": "...",
            "suggestedTitle": "3-5 word title",
            "feedback": "string"
          }`;

          const refineResult = await model.generateContent(refinementPrompt);
          const refineResponse = await refineResult.response;
          const refineText = refineResponse.text();
          
          // Robust JSON extraction
          const refineJsonMatch = refineText.match(/\{[\s\S]*\}/);
          const refineData = refineJsonMatch ? JSON.parse(refineJsonMatch[0]) : {};

          if (refineData.isSafe === false) {
             throw new Error(refineData.feedback || "Historical sync failed safety checks.");
          }

          refinedPrompt = refineData.refinedPrompt || refinedPrompt;
          suggestedTitle = refineData.suggestedTitle || suggestedTitle;
          isHistoricallyRelevant = refineData.isHistoricallyRelevant !== false;
          feedback = refineData.feedback || "";
          
          console.log("[Visualizer] Refined Prompt:", refinedPrompt);
          setRefinedPromptDisplay(refinedPrompt);
        } catch (refineErr) {
          console.error("[Visualizer] Refinement step failed, continuing with raw input:", refineErr);
        }
      } else {
        console.warn("[Visualizer] No API key found, skipping refinement step.");
      }

      setIsRefining(false);

      // Step 4-5: Trigger Image Gen and Label Generation in Parallel (Synced)
      console.log("[Visualizer] Step 4-5: Generating Image and Labels...");
      
      let metadata = {
        description: `Experience the atmosphere of ${eraName}. This visualization brings to life the specific details of the period, from architecture to social interactions.`,
        context: `${input} represents a significant aspect of ${eraName} culture and history.`,
        hotspots: [
          { id: 'h1', label: 'Historical Detail', info: 'This scene depicts key architectural or cultural elements of the period.', x: 50, y: 50 }
        ]
      } as any;

      const imagePromise = generateChronosImage(refinedPrompt, { width: 1280, height: 720, category: 'scene' });
      
      if (apiKey) {
        try {
          const genAI = new GoogleGenerativeAI(apiKey);
          const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-latest" });
          const metadataPrompt = `Generate historical labels/hotspots for this EXACT scene: "${refinedPrompt}". 
          Target Era: ${eraName}
          The labels MUST match objects that would logically appear in this specific visualization.

          Return ONLY JSON:
          {
            "description": "2-paragraph historical description",
            "context": "1-paragraph significance",
            "hotspots": [
              {"id": "s1", "label": "Object Name", "info": "Brief educational fact", "x": horizontal_pos_0_100, "y": vertical_pos_0_100}
            ]
          }`;

          const [imageUrl, metadataResult] = await Promise.all([
            imagePromise,
            model.generateContent(metadataPrompt)
          ]);

          const metadataResponse = await metadataResult.response;
          const metadataText = metadataResponse.text();
          const metadataJsonMatch = metadataText.match(/\{[\s\S]*\}/);
          const metadataJson = metadataJsonMatch ? JSON.parse(metadataJsonMatch[0]) : null;
          
          if (metadataJson) {
            metadata = metadataJson;
          }

          setScene({
            ...metadata,
            title: suggestedTitle,
            imageUrl,
            imagePrompt: refinedPrompt
          });
          return; // Success
        } catch (metaErr) {
          console.error("[Visualizer] Metadata generation failed, using fallbacks:", metaErr);
        }
      }

      // Fallback for metadata or if API key is missing
      const imageUrl = await imagePromise;
      setScene({
        ...metadata,
        title: suggestedTitle,
        imageUrl,
        imagePrompt: refinedPrompt
      });

    } catch (error: any) {
      console.error("[Visualizer] Pipeline Failure:", error);
      alert(error.message || "Temporal sync failed. Please try a different description.");
    } finally {
      setIsGenerating(false);
      setIsRefining(false);
    }
  };

  return (
    <div className="flex flex-col h-full max-w-7xl mx-auto p-8 gap-8 overflow-y-auto">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <div className={cn(
            "p-2 rounded-lg",
            theme === 'futuristic' ? "bg-cyan-500/10 text-cyan-400" : "bg-amber-500/10 text-amber-600"
          )}>
            <Eye size={24} />
          </div>
          <h2 className={cn(
            "text-3xl font-black tracking-tight uppercase",
            theme === 'ancient' ? "text-amber-100 font-serif" : "text-white font-sans"
          )}>
            Scene Visualizer
          </h2>
        </div>
        <p className={cn(
          "text-sm max-w-2xl opacity-70",
          theme === 'ancient' ? "font-serif italic" : "font-sans"
        )}>
          Witness history through the lens of AI. Select your parameters to generate an immersive, historically accurate visualization of the past.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Controls Panel */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className={cn(
            "p-6 rounded-2xl border flex flex-col gap-8",
            theme === 'futuristic' ? "bg-black/40 border-cyan-500/20 backdrop-blur-xl" : "bg-amber-900/10 border-amber-900/30 backdrop-blur-md"
          )}>
            {/* Custom Input Section */}
            <div className="flex flex-col gap-4">
              <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest opacity-60">
                <Search size={14} />
                Describe a Scene
              </label>
              <div className="relative">
                <textarea
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="e.g., Roman soldiers preparing for battle..."
                  className={cn(
                    "w-full h-32 p-4 rounded-xl text-sm border focus:outline-none transition-all resize-none",
                    theme === 'futuristic' 
                      ? "bg-black/40 border-cyan-500/20 text-cyan-100 placeholder:text-cyan-500/30 focus:border-cyan-500" 
                      : "bg-[#1a140e]/40 border-amber-900/40 text-amber-100 placeholder:text-amber-900/40 focus:border-amber-600"
                  )}
                />
                <button
                  onClick={() => witnessHistory()}
                  disabled={!customPrompt.trim() || isRefining || isGenerating}
                  className={cn(
                    "absolute bottom-4 right-4 p-2 rounded-lg transition-all",
                    theme === 'futuristic' ? "bg-cyan-500 text-black hover:scale-105" : "bg-amber-600 text-white hover:scale-105",
                    "disabled:opacity-0 disabled:pointer-events-none"
                  )}
                >
                  {isRefining ? <RefreshCw size={18} className="animate-spin" /> : <ChevronRight size={18} />}
                </button>
              </div>

              {/* Suggestions */}
              <div className="flex flex-col gap-2">
                <p className="text-[10px] uppercase font-bold tracking-widest opacity-40">Quick Suggestions</p>
                <div className="flex flex-wrap gap-2">
                  {suggestions[selectedEra as keyof typeof suggestions].map((suggestion, i) => (
                    <button
                      key={i}
                      onClick={() => setCustomPrompt(suggestion)}
                      className={cn(
                        "px-3 py-1.5 rounded-lg text-[10px] font-medium transition-all border",
                        theme === 'futuristic' 
                          ? "border-cyan-500/20 hover:border-cyan-500/50 hover:bg-cyan-500/10 text-cyan-400" 
                          : "border-amber-900/30 hover:border-amber-900/50 hover:bg-amber-900/10 text-amber-500"
                      )}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="h-px bg-white/5" />

            {/* Parameter Controls (Legacy mode) */}
            <div className="flex flex-col gap-6 opacity-60 hover:opacity-100 transition-opacity">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-center mb-2">Or select parameters</p>
              
              {/* Eras */}
              <div className="flex flex-col gap-4">
                <label className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest opacity-60">
                  <Clock size={12} />
                  Select Era
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {eras.map(era => (
                    <button
                      key={era.id}
                      onClick={() => setSelectedEra(era.id)}
                      className={cn(
                        "p-2.5 rounded-lg text-left text-[11px] font-bold transition-all relative overflow-hidden",
                        selectedEra === era.id 
                          ? (theme === 'futuristic' ? "bg-cyan-500 text-black shadow-[0_0_15px_rgba(6,182,212,0.5)]" : "bg-amber-600 text-white shadow-lg")
                          : (theme === 'futuristic' ? "bg-cyan-500/5 text-cyan-400 hover:bg-cyan-500/10" : "bg-amber-900/5 text-amber-500 hover:bg-amber-900/10")
                      )}
                    >
                      {era.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Event Type */}
              <div className="flex flex-col gap-4">
                <label className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest opacity-60">
                  <Zap size={12} />
                  Moment Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {eventTypes.map(type => (
                    <button
                      key={type.id}
                      onClick={() => setSelectedType(type.id)}
                      className={cn(
                        "p-2.5 rounded-lg flex items-center gap-2 text-[11px] transition-all",
                        selectedType === type.id 
                          ? (theme === 'futuristic' ? "bg-cyan-500 text-black" : "bg-amber-600 text-white")
                          : (theme === 'futuristic' ? "bg-cyan-500/5 text-white/70 hover:bg-cyan-500/10" : "bg-amber-900/5 text-amber-100 hover:bg-amber-900/10")
                      )}
                    >
                      {type.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={() => witnessHistory()}
              disabled={isGenerating || isRefining}
              className={cn(
                "p-4 rounded-xl flex items-center justify-center gap-3 font-black uppercase tracking-widest transition-all",
                theme === 'futuristic' 
                  ? "bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/20 disabled:opacity-50" 
                  : "bg-amber-600/10 border border-amber-900/30 text-amber-600 hover:bg-amber-600/20 disabled:opacity-50"
              )}
            >
              {isGenerating ? (
                <>
                  <RefreshCw size={20} className="animate-spin" />
                  Visualizing...
                </>
              ) : (
                <>
                  <Sparkles size={20} />
                  Standard Witness
                </>
              )}
            </button>
          </div>
        </div>

        {/* Display Panel */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <AnimatePresence mode="wait">
            {refinedPromptDisplay && !scene && !isGenerating && (
               <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "p-6 rounded-2xl border backdrop-blur-xl flex flex-col gap-4",
                  theme === 'futuristic' ? "bg-cyan-500/5 border-cyan-500/20" : "bg-amber-600/5 border-amber-600/20"
                )}
               >
                 <div className="flex items-center gap-3">
                   <div className={cn("p-2 rounded-lg", theme === 'futuristic' ? "bg-cyan-500/20" : "bg-amber-600/20")}>
                      <Zap size={18} className={theme === 'futuristic' ? "text-cyan-400" : "text-amber-500"} />
                   </div>
                   <h4 className="font-bold uppercase tracking-widest text-sm">Refining History</h4>
                 </div>
                 <p className="text-xs opacity-70 italic leading-relaxed">
                   "We've analyzed your description and are optimizing it for historical accuracy and cinematic fidelity..."
                 </p>
                 <div className="p-4 rounded-xl bg-black/40 border border-white/5">
                    <p className="text-[11px] font-mono opacity-80">{refinedPromptDisplay}</p>
                 </div>
               </motion.div>
            )}

            {!scene && !isGenerating && !refinedPromptDisplay && (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className={cn(
                  "flex-1 min-h-[500px] rounded-3xl border-2 border-dashed flex flex-col items-center justify-center p-12 text-center gap-4",
                  theme === 'futuristic' ? "border-cyan-500/20 text-cyan-500/40" : "border-amber-900/30 text-amber-900/40"
                )}
              >
                <div className="p-6 rounded-full bg-white/5">
                  <ImageIcon size={48} />
                </div>
                <div className="flex flex-col gap-2">
                  <h3 className="text-xl font-bold uppercase tracking-tight">Ready for Visualization</h3>
                  <p className="text-sm max-w-sm">Select an era and moment type, then press "Witness History" to generate a scene.</p>
                </div>
              </motion.div>
            )}

            {isGenerating && (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className={cn(
                  "flex-1 min-h-[500px] rounded-3xl border flex flex-col items-center justify-center p-12 text-center gap-8 relative overflow-hidden",
                  theme === 'futuristic' ? "bg-black/60 border-cyan-500/20" : "bg-black/60 border-amber-900/30"
                )}
              >
                <div className="relative">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                    className={cn(
                      "w-32 h-32 border-4 border-t-transparent rounded-full",
                      theme === 'futuristic' ? "border-cyan-500" : "border-amber-600"
                    )}
                  />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Sparkles size={32} className={cn(
                      theme === 'futuristic' ? "text-cyan-400" : "text-amber-500",
                      "animate-pulse"
                    )} />
                  </div>
                </div>
                <div className="flex flex-col gap-4 max-w-md">
                  <h3 className="text-2xl font-black uppercase tracking-tighter">Synthesizing Temporal Reality</h3>
                  <p className="text-sm opacity-70 animate-pulse">Consulting historical archives, mapping architectural patterns, and rendering environmental variables...</p>
                </div>
                {/* Random Historical Fact while loading */}
                <div className={cn(
                  "mt-12 p-4 rounded-xl max-w-sm",
                  theme === 'futuristic' ? "bg-cyan-500/10 text-cyan-400" : "bg-amber-900/20 text-amber-500"
                )}>
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] mb-2">Historical Detail</p>
                  <p className="text-sm italic italic">Did you know? The Great Pyramid was originally covered in highly polished limestone that reflected the sun like a mirror.</p>
                </div>
              </motion.div>
            )}

            {scene && !isGenerating && (
              <motion.div
                key="scene"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col gap-6"
              >
                {/* The Image Container with Hotspots */}
                <div className="relative group rounded-3xl overflow-hidden border-4 border-black shadow-2xl">
                  <OptimizedImage 
                    src={scene.imageUrl} 
                    alt={scene.title}
                    className="w-full aspect-video transition-transform duration-700 group-hover:scale-105"
                  />
                  
                  {/* Hotspots Overlay */}
                  <div className="absolute inset-0 pointer-events-none">
                    {scene.hotspots.map(spot => (
                      <div
                        key={spot.id}
                        className="absolute pointer-events-auto"
                        style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                      >
                        <button
                          onClick={() => setActiveHotspot(activeHotspot === spot.id ? null : spot.id)}
                          className={cn(
                            "relative w-8 h-8 -translate-x-1/2 -translate-y-1/2 flex items-center justify-center group/spot",
                            theme === 'futuristic' ? "text-cyan-400" : "text-amber-500"
                          )}
                        >
                          <motion.div
                            animate={{ scale: [1, 1.5, 1] }}
                            transition={{ duration: 2, repeat: Infinity }}
                            className="absolute inset-0 bg-current rounded-full opacity-20"
                          />
                          <div className={cn(
                            "w-4 h-4 bg-current rounded-full shadow-lg border-2 border-white transition-transform duration-300",
                            activeHotspot === spot.id && "scale-150"
                          )} />
                          
                          {/* Label on Hover */}
                          <span className="absolute top-10 left-1/2 -translate-x-1/2 px-2 py-1 bg-black/80 rounded text-[10px] whitespace-nowrap opacity-0 group-hover/spot:opacity-100 transition-opacity">
                            {spot.label}
                          </span>
                        </button>

                        <AnimatePresence>
                          {activeHotspot === spot.id && (
                            <motion.div
                              initial={{ opacity: 0, y: 10, x: -100 }}
                              animate={{ opacity: 1, y: 30, x: -100 }}
                              exit={{ opacity: 0, y: 10, x: -100 }}
                              className={cn(
                                "absolute z-50 w-64 p-4 rounded-xl border-2 shadow-2xl backdrop-blur-xl",
                                theme === 'futuristic' 
                                  ? "bg-black/90 border-cyan-500/40 text-cyan-100" 
                                  : "bg-amber-900/90 border-amber-500/40 text-amber-50"
                              )}
                            >
                              <div className="flex items-center gap-2 mb-2">
                                <Info size={14} className="text-current" />
                                <h4 className="font-bold text-sm uppercase tracking-wider">{spot.label}</h4>
                              </div>
                              <p className="text-xs leading-relaxed opacity-90">{spot.info}</p>
                              <div className={cn(
                                "absolute -top-2 left-1/2 -translate-x-1/2 w-4 h-4 rotate-45 border-l border-t",
                                theme === 'futuristic' ? "bg-black/90 border-cyan-500/40" : "bg-amber-900/90 border-amber-500/40"
                              )} />
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    ))}
                  </div>

                  <div className="absolute bottom-0 left-0 right-0 p-8 bg-gradient-to-t from-black via-black/40 to-transparent">
                    <h3 className="text-3xl font-black uppercase tracking-tight text-white mb-2">{scene.title}</h3>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[10px] font-bold uppercase tracking-widest text-white border border-white/20">
                        <Clock size={12} />
                        {selectedEra.replace('_', ' ')}
                      </div>
                      <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[10px] font-bold uppercase tracking-widest text-white border border-white/20">
                        <MapPin size={12} />
                        {selectedLocation}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Info Display */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className={cn(
                    "p-8 rounded-3xl border flex flex-col gap-6",
                    theme === 'futuristic' ? "bg-black/40 border-cyan-500/20" : "bg-amber-900/10 border-amber-900/30"
                  )}>
                    <div className="flex flex-col gap-4">
                      <div className="flex items-center gap-3">
                        <BookOpen size={20} className={theme === 'futuristic' ? "text-cyan-400" : "text-amber-500"} />
                        <h4 className="font-bold uppercase tracking-widest text-sm">The Synthesis</h4>
                      </div>
                      <p className="text-sm leading-relaxed opacity-80 whitespace-pre-wrap">{scene.description}</p>
                    </div>

                    {/* Show Refined Prompt */}
                    <div className="mt-4 p-4 rounded-xl bg-black/40 border border-white/5 flex flex-col gap-2">
                       <label className="text-[10px] font-bold uppercase tracking-widest opacity-40">Refined Historical Prompt</label>
                       <p className="text-[11px] font-mono opacity-60 leading-relaxed italic">
                         "{scene.imagePrompt}"
                       </p>
                    </div>
                  </div>

                  <div className={cn(
                    "p-8 rounded-3xl border flex flex-col gap-6",
                    theme === 'futuristic' ? "bg-cyan-500/5 border-cyan-500/20" : "bg-amber-600/5 border-amber-500/30"
                  )}>
                    <div className="flex items-center gap-3">
                      <Zap size={20} className={theme === 'futuristic' ? "text-cyan-400" : "text-amber-500"} />
                      <h4 className="font-bold uppercase tracking-widest text-sm">Historical Context</h4>
                    </div>
                    <p className="text-sm leading-relaxed opacity-80">{scene.context}</p>
                    
                    <div className="mt-auto flex flex-col gap-3">
                      <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-40">Artifacts in view</p>
                      <div className="flex flex-wrap gap-2">
                        {scene.hotspots.slice(0, 3).map(spot => (
                          <span key={spot.id} className={cn(
                            "px-3 py-1 rounded-lg text-[9px] font-bold uppercase tracking-widest border",
                            theme === 'futuristic' ? "bg-cyan-500/10 border-cyan-500/30 text-cyan-400" : "bg-amber-900/20 border-amber-900/40 text-amber-500"
                          )}>
                            {spot.label}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
