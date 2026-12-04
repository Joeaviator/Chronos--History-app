import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BookOpen, Eye, Zap, CheckCircle2, ChevronRight, ChevronLeft, Trophy, Info, AlertCircle, RotateCcw, MessageSquare, LogIn, Star, Cuboid } from 'lucide-react';
import { Mission, UserProgress } from '../types';
import { MISSIONS } from '../constants/missions';
import { HISTORICAL_FIGURES } from '../constants';
import { readLocalProgress, grantGrindOSXp } from '../services/ecosystemService';
import { consumeXpBoostCharge } from '../services/starShopService';
import { useApp } from './Layout';
import { OptimizedImage } from './OptimizedImage';
import { cn } from '../lib/utils';
import { db, doc, setDoc, increment, arrayUnion, onSnapshot, handleFirestoreError, OperationType } from '../firebase';

export const MissionMode: React.FC = () => {
  const { theme, user, resolvedEmail, starWallet, setMode, setPreferredEra, login } = useApp();
  const [selectedMission, setSelectedMission] = useState<Mission | null>(null);
  const [currentStepId, setCurrentStepId] = useState<string | null>(null);
  const [userProgress, setUserProgress] = useState<UserProgress | null>(null);
  const [taskFeedback, setTaskFeedback] = useState<{ isCorrect: boolean; message: string; nextStepId?: string } | null>(null);
  const [missionXp, setMissionXp] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const stepScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    stepScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentStepId]);

  // Load user progress from Firestore (or localStorage preview progress for guests)
  useEffect(() => {
    if (!user) {
      const local = readLocalProgress();
      setUserProgress({
        uid: 'guest',
        unlockedEras: local?.unlockedEras || ['Stone Age'],
        completedMissions: local?.completedMissions || [],
        collectedArtifacts: local?.collectedArtifacts || [],
        totalPoints: Number(local?.totalPoints || 0),
        forecasts_generated: Number(local?.forecasts_generated || 0),
        accuracy_score: typeof local?.accuracy_score === 'number' ? local.accuracy_score : 100,
        timeline_events_tracked: Number(local?.timeline_events_tracked || 0),
        active_simulations: Number(local?.active_simulations || 0),
      });
      return;
    }

    const docPath = `users/${user.uid}/progress/data`;
    const progressRef = doc(db, 'users', user.uid, 'progress', 'data');
    const unsubscribe = onSnapshot(
      progressRef,
      (snapshot) => {
        if (snapshot.exists()) {
          setUserProgress(snapshot.data() as UserProgress);
        } else {
          // Initialize progress if it doesn't exist
          const initialProgress: UserProgress = {
            uid: user.uid,
            unlockedEras: ['Stone Age'],
            completedMissions: [],
            collectedArtifacts: [],
            totalPoints: 0,
            forecasts_generated: 0,
            accuracy_score: 100,
            timeline_events_tracked: 0,
            active_simulations: 0
          };
          setDoc(progressRef, initialProgress, { merge: true }).catch((err) => {
            console.error('Error initializing mission progress:', err);
          });
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, docPath);
      }
    );

    return () => unsubscribe();
  }, [user]);

  const currentMission = selectedMission;
  const currentStep = currentMission?.steps.find(s => s.id === (currentStepId || currentMission.steps[0].id));
  const currentStepIndex = currentMission?.steps.findIndex(s => s.id === currentStep?.id) ?? 0;

  const handleNext = () => {
    if (!currentMission || !currentStep) return;
    
    // Check if we have a branching path from task feedback
    if (taskFeedback?.nextStepId) {
      setHistory(prev => [...prev, currentStep.id]);
      setCurrentStepId(taskFeedback.nextStepId);
      setTaskFeedback(null);
      setShowHint(false);
      return;
    }

    // Default sequential progression
    if (currentStepIndex < currentMission.steps.length - 1) {
      setHistory(prev => [...prev, currentStep.id]);
      const nextStep = currentMission.steps[currentStepIndex + 1];
      setCurrentStepId(nextStep.id);
      setTaskFeedback(null);
      setShowHint(false);
      
      // Add XP for completing the step
      if (currentStep.xpValue) {
        setMissionXp(prev => prev + currentStep.xpValue!);
      }
    }
  };

  const handleBack = () => {
    if (history.length > 0) {
      const prevStepId = history[history.length - 1];
      setHistory(prev => prev.slice(0, -1));
      setCurrentStepId(prevStepId);
      setTaskFeedback(null);
      setShowHint(false);
    }
  };

  const handleTaskOption = (option: any) => {
    setTaskFeedback({
      isCorrect: option.isCorrect ?? true,
      message: option.feedback,
      nextStepId: option.nextStepId
    });

    if (option.impact?.xpBonus) {
      setMissionXp(prev => prev + option.impact.xpBonus);
    }
  };

  const startMission = async (mission: Mission) => {
    setSelectedMission(mission);
    setCurrentStepId(mission.steps[0].id);
    setMissionXp(0);
    setHistory([]);
    setTaskFeedback(null);

    if (user) {
      const progressRef = doc(db, 'users', user.uid, 'progress', 'data');
      await setDoc(progressRef, {
        uid: user.uid,
        active_simulations: increment(1)
      }, { merge: true }).catch(() => {});
    } else {
      try {
        const existing = readLocalProgress() || {};
        localStorage.setItem('chronos_local_progress', JSON.stringify({
          ...existing,
          active_simulations: Number(existing.active_simulations || 0) + 1,
        }));
      } catch {
        // ignore
      }
    }
  };

  const finishMission = async () => {
    if (!currentMission) return;

    const isPerfect = currentStepId === 'complete-perfect' || currentStepId === 'v-complete-glory' || currentStepId === 's-complete';
    const missionScore = isPerfect ? 100 : 80;
    const completedCount = userProgress?.completedMissions?.length ?? 0;
    const prevAccuracy = userProgress?.accuracy_score ?? 100;
    const newAccuracy = completedCount > 0
      ? (prevAccuracy * completedCount + missionScore) / (completedCount + 1)
      : missionScore;
    const baseEarnedXp = missionXp + currentMission.reward.xp;
    const usedBoost = user
      ? await consumeXpBoostCharge(user.uid, resolvedEmail || user.email)
      : false;
    const earnedXp = usedBoost ? baseEarnedXp * 2 : baseEarnedXp;

    if (user) {
      const progressRef = doc(db, 'users', user.uid, 'progress', 'data');
      await setDoc(progressRef, {
        uid: user.uid,
        completedMissions: arrayUnion(currentMission.id),
        totalPoints: increment(earnedXp),
        accuracy_score: Math.round(newAccuracy)
      }, { merge: true }).catch(() => {});

      grantGrindOSXp({
        category: 'knowledge',
        baseXp: earnedXp,
        label: `Completed Mission: ${currentMission.title}${usedBoost ? ' (2× Surge)' : ''}`,
      }).catch(() => {});
    } else {
      const existing = readLocalProgress() || {};
      const nextCompleted = Array.from(new Set([...(existing.completedMissions || []), currentMission.id]));
      const nextPoints = Number(existing.totalPoints || 0) + earnedXp;
      const updatedLocal = {
        ...existing,
        completedMissions: nextCompleted,
        totalPoints: nextPoints,
        accuracy_score: Math.round(newAccuracy),
      };
      try {
        localStorage.setItem('chronos_local_progress', JSON.stringify(updatedLocal));
      } catch {
        // ignore
      }
      setUserProgress((prev) => prev ? {
        ...prev,
        completedMissions: nextCompleted,
        totalPoints: nextPoints,
        accuracy_score: Math.round(newAccuracy),
      } : null);
    }

    setSelectedMission(null);
    setCurrentStepId(null);
    setHistory([]);
  };

  return (
    <div className={cn(
      "h-full flex flex-col max-w-6xl mx-auto w-full px-5 md:px-10",
      selectedMission ? "pt-3 pb-4 md:pt-4 md:pb-6" : "py-6 md:py-10"
    )}>
      <AnimatePresence mode="wait">
        {!selectedMission ? (
          <motion.div
            key="mission-list"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-8"
          >
            <div className="space-y-2">
              <div className="flex flex-wrap justify-between items-center gap-4">
                <h2 className={cn(
                  "text-4xl font-black tracking-tight",
                  theme === 'futuristic' ? "text-cyan-400" : "text-amber-500 font-serif"
                )}>
                  MISSION COMMAND
                </h2>
                <div className="flex flex-wrap items-center gap-3">
                  {user && starWallet.xpBoostCharges > 0 ? (
                    <div
                      className="px-3.5 py-2 rounded-xl border border-amber-400/50 bg-amber-500/15 text-amber-300 text-xs font-black uppercase tracking-wider flex items-center gap-1.5"
                      title="Your next mission completion will award 2× XP and 2× GrindOS Bridge XP"
                    >
                      <Star size={14} className="fill-amber-400 text-amber-400" />
                      <span>2× XP Surge ({starWallet.xpBoostCharges})</span>
                    </div>
                  ) : user ? (
                    <button
                      onClick={() => setMode('shop')}
                      className="px-3.5 py-2 rounded-xl border border-amber-400/35 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20 text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors"
                    >
                      <Star size={14} className="fill-current" />
                      <span>XP Boosts</span>
                    </button>
                  ) : (
                    <button
                      onClick={login}
                      className={cn(
                        "px-3.5 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border",
                        theme === 'futuristic'
                          ? "bg-cyan-500/10 border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/20"
                          : "bg-amber-900/20 border-amber-700/40 text-amber-200 hover:bg-amber-900/40"
                      )}
                    >
                      <LogIn size={14} />
                      <span>Sign In to Sync XP</span>
                    </button>
                  )}
                  <div className={cn(
                    "px-4 py-2 rounded-xl border flex items-center gap-2",
                    theme === 'futuristic' ? "bg-cyan-500/10 border-cyan-500/30 text-cyan-400" : "bg-amber-900/20 border-amber-900/30 text-amber-500"
                  )}>
                    <Zap size={16} />
                    <span className="text-sm font-black tracking-widest">{userProgress?.totalPoints || 0} XP</span>
                  </div>
                </div>
              </div>
              <p className="text-lg opacity-60">Select a historical operation to begin your interactive training.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {MISSIONS.map((mission) => (
                <motion.div
                  key={mission.id}
                  whileHover={{ scale: 1.02, y: -5 }}
                  onClick={() => startMission(mission)}
                  className={cn(
                    "p-6 rounded-2xl border-2 cursor-pointer transition-all duration-300 relative overflow-hidden group",
                    theme === 'futuristic' 
                      ? "bg-black/40 border-cyan-500/20 hover:border-cyan-400/50" 
                      : "bg-amber-900/10 border-amber-900/30 hover:border-amber-500/50"
                  )}
                >
                  <div className="relative z-10 space-y-4">
                    <div className="flex justify-between items-start">
                      <span className={cn(
                        "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest",
                        theme === 'futuristic' ? "bg-cyan-500/20 text-cyan-400" : "bg-amber-500/20 text-amber-500"
                      )}>
                        {mission.era}
                      </span>
                      {userProgress?.completedMissions.includes(mission.id) && (
                        <CheckCircle2 className="text-green-500" size={20} />
                      )}
                    </div>
                    <h3 className={cn(
                      "text-2xl font-bold",
                      theme === 'futuristic' ? "text-white" : "text-amber-100 font-serif"
                    )}>
                      {mission.title}
                    </h3>
                    <p className="text-sm opacity-70 line-clamp-2">{mission.description}</p>
                    <div className="flex items-center gap-4 text-xs font-bold opacity-50">
                      <span className="flex items-center gap-1"><Zap size={14} /> {mission.difficulty}</span>
                      <span className="flex items-center gap-1"><Trophy size={14} /> {mission.reward.xp} XP</span>
                    </div>
                  </div>
                  
                  {/* Background Decoration */}
                  <div className={cn(
                    "absolute -right-4 -bottom-4 w-24 h-24 opacity-10 transition-transform duration-500 group-hover:scale-150",
                    theme === 'futuristic' ? "text-cyan-400" : "text-amber-500"
                  )}>
                    <Zap size={96} />
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="mission-active"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            className="flex-initial min-h-0 flex flex-col gap-3"
          >
            {/* Mission Header */}
            <div className="flex items-center justify-between border-b pb-3 border-white/10 shrink-0">
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setSelectedMission(null)}
                  className="p-2 rounded-full hover:bg-white/10 transition-colors"
                >
                  <ChevronLeft size={22} />
                </button>
                <div>
                  <h3 className="text-xs font-bold opacity-55 uppercase tracking-widest">{currentMission.title}</h3>
                  <div className="flex items-center gap-1.5 mt-1">
                    {currentMission.steps.map((_, i) => (
                      <div 
                        key={i} 
                        className={cn(
                          "h-1.5 rounded-full transition-all duration-500",
                          i === currentStepIndex ? "w-8 bg-current" : "w-2 bg-white/10",
                          i < currentStepIndex ? (theme === 'futuristic' ? "bg-cyan-500" : "bg-amber-500") : ""
                        )}
                        style={{ color: theme === 'futuristic' ? '#22d3ee' : '#f59e0b' }}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <div className="hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white/5 border border-white/10">
                <Zap size={15} className={theme === 'futuristic' ? "text-cyan-400" : "text-amber-500"} />
                <span className="text-xs font-bold uppercase tracking-tighter tabular-nums">{missionXp} XP</span>
              </div>
            </div>

            {/* Step Content */}
            <div
              ref={stepScrollRef}
              className="max-h-[calc(100vh-15.5rem)] min-h-0 overflow-y-auto pr-2 custom-scrollbar"
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentStep?.id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-5 pb-3"
                >
                  {/* Step Icon & Title */}
                  <div className="flex items-center gap-3.5">
                    <div className={cn(
                      "p-3 rounded-2xl",
                      theme === 'futuristic' ? "bg-cyan-500/20 text-cyan-400" : "bg-amber-500/20 text-amber-500"
                    )}>
                      {currentStep?.type === 'intro' && <Info size={26} />}
                      {currentStep?.type === 'learn' && <BookOpen size={26} />}
                      {currentStep?.type === 'visual' && <Eye size={26} />}
                      {currentStep?.type === 'task' && <Zap size={26} />}
                      {currentStep?.type === 'complete' && <CheckCircle2 size={26} />}
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-[0.3em] opacity-50">
                        {currentStep?.type} Phase
                      </span>
                      <h2 className={cn(
                        "text-2xl md:text-3xl font-black leading-tight",
                        theme === 'ancient' && "font-serif"
                      )}>
                        {currentStep?.title}
                      </h2>
                    </div>
                  </div>

                  {/* Main Content */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                    <div className="space-y-4">
                      <div className={cn(
                        "text-lg leading-relaxed opacity-80 whitespace-pre-wrap",
                        theme === 'ancient' ? "font-serif" : "font-sans"
                      )}>
                        {currentStep?.content.split('\n\n').map((para, i) => (
                          <p key={i} className="mb-4">
                            {para.split('**').map((part, j) => 
                              j % 2 === 1 ? (
                                <span key={j} className={cn(
                                  "font-bold",
                                  theme === 'futuristic' ? "text-cyan-400" : "text-amber-500"
                                )}>{part}</span>
                              ) : part
                            )}
                          </p>
                        ))}
                      </div>

                      {/* Comparison Step */}
                      {currentStep?.type === 'comparison' && currentStep.comparison && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                          {[currentStep.comparison.left, currentStep.comparison.right].map((side, idx) => (
                            <motion.div
                              key={idx}
                              initial={{ opacity: 0, x: idx === 0 ? -20 : 20 }}
                              animate={{ opacity: 1, x: 0 }}
                              className={cn(
                                "p-6 rounded-3xl border flex flex-col gap-4",
                                theme === 'futuristic' ? "bg-cyan-500/5 border-cyan-500/20" : "bg-amber-900/10 border-amber-900/20"
                              )}
                            >
                              <div className="aspect-video rounded-2xl overflow-hidden border border-white/10">
                                <OptimizedImage
                                  src={side.imageUrl}
                                  alt={side.title}
                                  className="w-full h-full object-cover"
                                  fallbackType="scene"
                                />
                              </div>
                              <h5 className={cn(
                                "text-lg font-bold",
                                theme === 'futuristic' ? "text-cyan-400" : "text-amber-500"
                              )}>{side.title}</h5>
                              <p className="text-sm opacity-70 leading-relaxed">{side.content}</p>
                            </motion.div>
                          ))}
                        </div>
                      )}

                      {/* Task Options */}
                      {(currentStep?.type === 'task' || currentStep?.type === 'scenario') && currentStep.task && (
                        <div className="space-y-4 pt-4">
                          <h4 className="text-sm font-bold uppercase tracking-widest opacity-50">
                            {currentStep.type === 'scenario' ? 'Make a Decision:' : 'Choose Wisely:'}
                          </h4>
                          <div className="grid gap-3">
                            {currentStep.task.options.map((opt) => (
                              <button
                                key={opt.id}
                                onClick={() => handleTaskOption(opt)}
                                className={cn(
                                  "p-4 rounded-xl border-2 text-left transition-all duration-300 font-bold",
                                  taskFeedback?.message === opt.feedback
                                    ? (opt.isCorrect !== false ? "bg-green-500/20 border-green-500 text-green-400" : "bg-red-500/20 border-red-500 text-red-400")
                                    : "bg-white/5 border-white/10 hover:border-white/30"
                                )}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                          
                          <AnimatePresence>
                            {taskFeedback && (
                              <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className={cn(
                                  "p-4 rounded-xl flex items-center gap-3",
                                  taskFeedback.isCorrect !== false ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"
                                )}
                              >
                                {taskFeedback.isCorrect !== false ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
                                <span className="text-sm font-medium">{taskFeedback.message}</span>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      )}
                    </div>

                    <div className="space-y-6">
                      {/* Character Hint */}
                      {currentStep?.characterHint && (
                        <div className={cn(
                          "p-6 rounded-3xl border relative overflow-hidden",
                          theme === 'futuristic' ? "bg-cyan-500/5 border-cyan-500/20" : "bg-amber-900/10 border-amber-900/20"
                        )}>
                          <div className="flex items-center gap-4 mb-4">
                            <div className={cn(
                              "w-12 h-12 rounded-full border-2 overflow-hidden shrink-0",
                              theme === 'futuristic' ? "border-cyan-500" : "border-amber-600"
                            )}>
                              <OptimizedImage
                                src={
                                  HISTORICAL_FIGURES.find(f => f.id === currentStep.characterHint?.figureId)?.avatar ||
                                  HISTORICAL_FIGURES[0].avatar
                                }
                                alt="Guide"
                                className="w-full h-full object-cover"
                                fallbackType="avatar"
                              />
                            </div>
                            <div>
                              <p className="text-[10px] font-black uppercase tracking-widest opacity-50">Tactical Advice</p>
                              <p className={cn(
                                "font-bold",
                                theme === 'futuristic' ? "text-cyan-400" : "text-amber-500"
                              )}>{currentStep.characterHint.figureId.toUpperCase()}</p>
                            </div>
                          </div>
                          <p className={cn(
                            "text-sm italic leading-relaxed",
                            theme === 'ancient' ? "font-serif" : "font-sans"
                          )}>
                            "{currentStep.characterHint.text}"
                          </p>
                        </div>
                      )}

                      {/* Image Display */}
                      {currentStep?.imageUrl && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="relative group"
                        >
                          <OptimizedImage
                            src={currentStep.imageUrl}
                            alt={currentStep.title}
                            className="w-full aspect-video rounded-3xl border-4 border-white/10 shadow-2xl"
                            fallbackType="scene"
                          />
                        </motion.div>
                      )}

                      {/* Items Grid (Learn Phase) */}
                      {currentStep?.items && (
                        <div className="grid gap-4">
                          {currentStep.items.map((item) => (
                            <motion.div
                              key={item.id}
                              whileHover={{ x: 10 }}
                              className={cn(
                                "p-4 rounded-2xl border flex gap-4 items-center",
                                theme === 'futuristic' ? "bg-cyan-500/5 border-cyan-500/20" : "bg-amber-900/10 border-amber-900/20"
                              )}
                            >
                              <OptimizedImage
                                src={item.imageUrl}
                                alt={item.name}
                                className="w-28 h-20 rounded-xl border-2 border-white/10 shrink-0"
                                fallbackType="artifact"
                              />
                              <div>
                                <h4 className={cn(
                                  "font-bold text-lg",
                                  theme === 'futuristic' ? "text-cyan-400" : "text-amber-500"
                                )}>{item.name}</h4>
                                <p className="text-xs opacity-70 mb-1">{item.description}</p>
                                <p className="text-[10px] font-bold uppercase tracking-tighter opacity-40">Function: {item.function}</p>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Navigation Controls (Pinned / Elevated in Viewport) */}
            <div className={cn(
              "sticky bottom-4 z-30 shrink-0 flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-2xl border backdrop-blur-xl shadow-2xl",
              theme === 'futuristic'
                ? "bg-black/85 border-cyan-500/25"
                : "bg-[#1a140e]/90 border-amber-700/35"
            )}>
              <button
                onClick={handleBack}
                disabled={history.length === 0}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm transition-all disabled:opacity-25 hover:bg-white/10"
              >
                <ChevronLeft size={18} /> Back
              </button>

              {currentStep?.type === 'complete' ? (
                <div className="flex flex-wrap gap-2.5 justify-end">
                  <button
                    onClick={() => {
                      setPreferredEra(currentMission.era);
                      setMode('visualizer');
                    }}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all border",
                      theme === 'futuristic' ? "border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/10" : "border-amber-600/30 text-amber-300 hover:bg-amber-600/10"
                    )}
                  >
                    <Eye size={16} />
                    <span>Visualize Era</span>
                  </button>
                  <button
                    onClick={() => setMode('scholar')}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all border",
                      theme === 'futuristic' ? "border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/10" : "border-amber-600/30 text-amber-300 hover:bg-amber-600/10"
                    )}
                  >
                    <Cuboid size={16} />
                    <span>Launch 3D & Tactics Lab</span>
                  </button>
                  <button
                    onClick={() => setMode('talk')}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all border",
                      theme === 'futuristic' ? "border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/10" : "border-amber-600/30 text-amber-300 hover:bg-amber-600/10"
                    )}
                  >
                    <MessageSquare size={16} />
                    <span>Debrief in Comm-Link</span>
                  </button>
                  <button
                    onClick={() => startMission(currentMission)}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all border",
                      theme === 'futuristic' ? "border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10" : "border-amber-600/30 text-amber-600 hover:bg-amber-600/10"
                    )}
                  >
                    <RotateCcw size={16} />
                    <span>Replay</span>
                  </button>
                  <button
                    onClick={finishMission}
                    className={cn(
                      "flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-xl",
                      theme === 'futuristic' ? "bg-cyan-500 text-black neon-glow" : "bg-amber-600 text-white"
                    )}
                  >
                    <Trophy size={16} />
                    <span>Claim Rewards</span>
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleNext}
                  disabled={(currentStep?.type === 'task' || currentStep?.type === 'scenario') && !taskFeedback}
                  className={cn(
                    "flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all disabled:opacity-25 disabled:grayscale",
                    theme === 'futuristic' ? "bg-cyan-500 text-black neon-glow" : "bg-amber-600 text-black"
                  )}
                >
                  Next Phase <ChevronRight size={18} />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
