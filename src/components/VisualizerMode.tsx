import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { OptimizedImage } from './OptimizedImage';
import {
  Eye,
  MapPin,
  Clock,
  Layers,
  Sparkles,
  Info,
  Zap,
  RefreshCw,
  Search,
  BookOpen,
  Home,
  Image as ImageIcon,
  Globe,
  Bookmark,
  Download,
  Share2,
  Trash2,
  LogIn,
  Check,
  ShieldCheck,
  Star,
  GraduationCap,
} from 'lucide-react';
import { useApp } from './Layout';
import { cn } from '../lib/utils';
import { checkBackendHealth } from '../services/gemini';
import { generateStudioSceneImage } from '../services/imageGeneration';
import { downloadStudyPoster } from '../lib/exportStudyCard';
import {
  CURATED_ATLAS_SCENES,
  GUEST_VISUALIZER_LIMIT,
  GuestUsageState,
  PLAN_LIMITS,
  fetchSharedAtlasScenes,
  incrementGuestUsage,
  loadSavedJournal,
  publishSceneToAtlas,
  readGuestUsage,
  recordCreditUsage,
  removeSceneFromJournal,
  saveSceneToJournal,
} from '../services/atlasService';
import { consumeBonusStudioCredit } from '../services/starShopService';
import { grantGrindOSXp } from '../services/ecosystemService';
import { VisualizerScene } from '../types';

const eras = [
  { id: 'ancient_egypt', name: 'Ancient Egypt', color: 'from-amber-400 to-orange-600' },
  { id: 'ancient_rome', name: 'Ancient Rome', color: 'from-red-600 to-red-800' },
  { id: 'medieval', name: 'Medieval Europe', color: 'from-emerald-600 to-emerald-800' },
  { id: 'renaissance', name: 'Renaissance', color: 'from-indigo-600 to-indigo-800' },
  { id: 'industrial', name: 'Industrial Revolution', color: 'from-slate-600 to-slate-800' },
  { id: 'space_age', name: 'Space Age', color: 'from-blue-600 to-blue-900' },
];

const eventTypes = [
  { id: 'daily_life', name: 'Daily Life', icon: <Home size={16} /> },
  { id: 'battle', name: 'Battle Preparation', icon: <Zap size={16} /> },
  { id: 'invention', name: 'Invention & Science', icon: <Layers size={16} /> },
  { id: 'exploration', name: 'Exploration', icon: <MapPin size={16} /> },
  { id: 'ceremony', name: 'Royal Ceremony', icon: <Sparkles size={16} /> },
];

const locations = [
  { id: 'city', name: 'Bustling City' },
  { id: 'village', name: 'Quiet Village' },
  { id: 'palace', name: 'Royal Palace' },
  { id: 'outpost', name: 'Remote Outpost' },
  { id: 'workshop', name: 'Workshop/Lab' },
];

const suggestions: Record<string, string[]> = {
  ancient_egypt: [
    'A bustling marketplace near the Nile',
    'Architects planning the Great Pyramid',
    'A ritual inside a sun-lit temple',
  ],
  ancient_rome: [
    'Gladiators preparing in the Ludus',
    'The Senate in a heated debate',
    'A grand triumphal procession through the Forum',
  ],
  medieval: [
    "A blacksmith forging a knight's armor",
    'Harvest festival in a peaceful village',
    'Scribes working in a monastery scriptorium',
  ],
  renaissance: [
    'Leonardo da Vinci in his workshop',
    'A grand masquerade ball in Venice',
    'The construction of a Florentine cathedral',
  ],
  industrial: [
    'Workers in a massive Victorian textile mill',
    'The first steam locomotive arriving at a station',
    'Street vendors on a foggy London evening',
  ],
  space_age: [
    'Mission control during the Moon landing',
    'The assembly of a Saturn V rocket',
    'Astronauts training in a zero-G simulator',
  ],
};

function mapEraTitleToVisualizerId(eraTitle: string | null): string | null {
  if (!eraTitle) return null;
  const lower = eraTitle.toLowerCase();
  if (lower.includes('stone') || lower.includes('bronze') || lower.includes('ancient')) return 'ancient_egypt';
  if (lower.includes('classical') || lower.includes('iron') || lower.includes('rome')) return 'ancient_rome';
  if (lower.includes('medieval')) return 'medieval';
  if (lower.includes('renaissance')) return 'renaissance';
  if (lower.includes('industrial')) return 'industrial';
  if (lower.includes('modern') || lower.includes('contemporary') || lower.includes('space')) return 'space_age';
  return null;
}

type VisualizerTab = 'atlas' | 'studio' | 'journal';

export const VisualizerMode: React.FC = () => {
  const { theme, user, resolvedEmail, credits, starWallet, isSuper, hasProAccess, refreshCredits, login, setMode, preferredEra, setPreferredEra, setPreferredStudyContext } = useApp();

  const [activeTab, setActiveTab] = useState<VisualizerTab>(preferredEra ? 'studio' : 'atlas');
  const [selectedEra, setSelectedEra] = useState(
    () => mapEraTitleToVisualizerId(preferredEra) || eras[0].id
  );
  const [selectedType, setSelectedType] = useState(eventTypes[0].id);
  const [selectedLocation, setSelectedLocation] = useState(locations[0].id);
  const [quality, setQuality] = useState<'low' | 'medium'>('low');

  const [isGenerating, setIsGenerating] = useState(false);
  const [isRefining, setIsRefining] = useState(false);
  const [scene, setScene] = useState<VisualizerScene | null>(CURATED_ATLAS_SCENES[0]);
  const [activeHotspot, setActiveHotspot] = useState<string | null>(null);
  const [customPrompt, setCustomPrompt] = useState('');
  const [refinedPromptDisplay, setRefinedPromptDisplay] = useState<string | null>(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [imageEngine, setImageEngine] = useState<'openai' | 'preview'>('preview');
  const [guestUsage, setGuestUsage] = useState<GuestUsageState>(() => readGuestUsage());

  const [atlasScenes, setAtlasScenes] = useState<VisualizerScene[]>(CURATED_ATLAS_SCENES);
  const [journalScenes, setJournalScenes] = useState<VisualizerScene[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [isPublishing, setIsPublishing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Respect preferredEra set from History or Mission mode
  useEffect(() => {
    if (!preferredEra) return;
    const mapped = mapEraTitleToVisualizerId(preferredEra);
    if (mapped) {
      setSelectedEra(mapped);
      setActiveTab('studio');
    }
    setPreferredEra(null);
  }, [preferredEra, setPreferredEra]);

  const refreshJournal = useCallback(async () => {
    const saved = await loadSavedJournal(user);
    setJournalScenes(saved);
    setSavedIds(new Set(saved.map((s) => s.id)));
  }, [user]);

  useEffect(() => {
    let mounted = true;
    checkBackendHealth().then((health) => {
      if (!mounted) return;
      if (health.imageEngine === 'openai') {
        setImageEngine('openai');
      }
    });
    fetchSharedAtlasScenes().then((list) => {
      if (mounted && list.length > 0) {
        setAtlasScenes(list);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    refreshJournal();
    if (user) {
      refreshCredits().catch(() => {});
    } else {
      setGuestUsage(readGuestUsage());
    }
  }, [user, refreshJournal, refreshCredits]);

  const creditCost = quality === 'medium' ? 2 : 1;
  const monthlyRemaining = credits
    ? Math.max(0, credits.monthlyLimit - credits.creditsUsed)
    : 0;
  const remainingUserCredits = monthlyRemaining + starWallet.bonusCredits;
  const remainingGuestCredits = Math.max(0, GUEST_VISUALIZER_LIMIT - guestUsage.visualizerCount);
  const quotaExceeded = isSuper
    ? false
    : user
      ? Boolean(credits && remainingUserCredits < creditCost)
      : remainingGuestCredits <= 0;

  const showTemporaryStatus = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => {
      setStatusMsg((prev) => (prev === msg ? null : prev));
    }, 4500);
  };

  const handleOpenAtlasScene = (item: VisualizerScene) => {
    setScene(item);
    setActiveHotspot(null);
    setErrorMsg(null);
    if (item.eraId) setSelectedEra(item.eraId);
    showTemporaryStatus(`Loaded "${item.title}" from Shared Time Atlas (0 credits used).`);
  };

  const handleSaveCurrentScene = async () => {
    if (!scene) return;
    const saved = await saveSceneToJournal(user, scene);
    setScene(saved);
    await refreshJournal();
    showTemporaryStatus('Scene saved to your Time-Journal.');
  };

  const handlePublishToAtlas = async () => {
    if (!scene || !user) return;
    if (!scene.imageUrl.startsWith('https://')) {
      setErrorMsg(
        'Direct OpenAI studio renders are stored in your private Time-Journal. Pre-cached URL scenes can be published to the Shared Time Atlas.'
      );
      return;
    }
    setIsPublishing(true);
    setErrorMsg(null);
    try {
      const result = await publishSceneToAtlas(user, scene);
      const updatedAtlas = await fetchSharedAtlasScenes();
      setAtlasScenes(updatedAtlas);
      setScene(result.scene);
      showTemporaryStatus('Published to Shared Time Atlas for everyone to study.');
    } catch (err: any) {
      setErrorMsg(
        err?.message ||
          'Cloud Atlas sync requires updated Firestore rules. Scene remains saved in your Time-Journal.'
      );
    } finally {
      setIsPublishing(false);
    }
  };

  const handleDownloadPoster = async () => {
    if (!scene) return;
    setIsExporting(true);
    try {
      await downloadStudyPoster(scene);
      showTemporaryStatus('Downloaded 1600x1120 Study Poster PNG.');
    } catch {
      setErrorMsg('Unable to generate study poster for this image.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleDeleteFromJournal = async (sceneId: string) => {
    await removeSceneFromJournal(user, sceneId);
    await refreshJournal();
    if (scene?.id === sceneId) {
      setScene(CURATED_ATLAS_SCENES[0]);
    }
    showTemporaryStatus('Removed scene from Time-Journal.');
  };

  const witnessHistory = async (rawInput?: string) => {
    if (quotaExceeded) {
      setErrorMsg(
        user
          ? `Studio credit limit reached (${credits?.creditsUsed}/${credits?.monthlyLimit} monthly, ${starWallet.bonusCredits} bonus). Spend Stars in the Star Shop for +25 bonus renders or explore the Shared Time Atlas free.`
          : 'Free guest studio preview limit reached (2/2). Sign in with StarVortex Passport for monthly credits, or explore the Shared Time Atlas free.'
      );
      return;
    }

    const eraObj = eras.find((e) => e.id === selectedEra) || eras[0];
    const typeObj = eventTypes.find((t) => t.id === selectedType) || eventTypes[0];
    const locationObj = locations.find((l) => l.id === selectedLocation) || locations[0];
    const input =
      (rawInput || customPrompt).trim() ||
      `${typeObj.name} in a ${locationObj.name} during ${eraObj.name}`;

    setActiveTab('studio');
    setIsGenerating(true);
    setIsRefining(true);
    setActiveHotspot(null);
    setRefinedPromptDisplay(null);
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      let refinedPrompt = `${input}, ${typeObj.name}, set in a ${locationObj.name} during ${eraObj.name}`;
      let suggestedTitle = `${eraObj.name}: ${typeObj.name}`;

      try {
        const refineRes = await fetch('/api/visualizer/refine', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eraName: eraObj.name,
            input,
            momentType: typeObj.name,
            location: locationObj.name,
          }),
        });

        const refineCt = refineRes.headers.get('content-type') || '';
        if (refineRes.ok && refineCt.includes('application/json')) {
          const refineData = await refineRes.json();
          if (refineData.isSafe === false) {
            throw new Error(refineData.feedback || 'Historical sync failed safety checks.');
          }
          refinedPrompt = refineData.refinedPrompt || refinedPrompt;
          suggestedTitle = refineData.suggestedTitle || suggestedTitle;
          setRefinedPromptDisplay(refinedPrompt);
        }
      } catch (refineErr: any) {
        if (refineErr?.message?.toLowerCase().includes('safety')) {
          throw refineErr;
        }
      }

      setIsRefining(false);

      let metadata = {
        description: `Experience ${eraObj.name} inside a ${locationObj.name}. This reconstruction highlights period architecture, tools, clothing, and daily life.`,
        context: `${input} illustrates a pivotal aspect of ${eraObj.name} culture during a ${typeObj.name.toLowerCase()} moment.`,
        hotspots: [
          {
            id: 'h1',
            label: 'Primary Focus',
            info: 'Period-accurate clothing, materials, and surroundings crafted from historical records.',
            x: 50,
            y: 50,
          },
        ],
      };

      const imagePromise = generateStudioSceneImage(refinedPrompt, {
        quality,
        size: '1536x1024',
      });

      const metadataPromise = fetch('/api/visualizer/metadata', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eraName: eraObj.name, refinedPrompt }),
      })
        .then((res) => {
          const ct = res.headers.get('content-type') || '';
          return res.ok && ct.includes('application/json') ? res.json() : null;
        })
        .catch(() => null);

      const [imageResult, metadataJson] = await Promise.all([imagePromise, metadataPromise]);
      if (metadataJson && Array.isArray(metadataJson.hotspots) && metadataJson.hotspots.length > 0) {
        metadata = metadataJson;
      }

      const generatedScene: VisualizerScene = {
        id: `scene_${Date.now()}`,
        title: suggestedTitle,
        era: eraObj.name,
        eraId: eraObj.id,
        momentType: typeObj.name,
        location: locationObj.name,
        description: metadata.description,
        context: metadata.context,
        imageUrl: imageResult.imageUrl,
        imagePrompt: refinedPrompt,
        provider: imageResult.provider,
        hotspots: metadata.hotspots,
        createdAt: Date.now(),
      };

      const savedScene = await saveSceneToJournal(user, generatedScene);
      setScene(savedScene);
      await refreshJournal();

      if (user) {
        if (!isSuper) {
          if (monthlyRemaining >= creditCost) {
            await recordCreditUsage(user.uid, creditCost, resolvedEmail || user.email);
          } else {
            if (monthlyRemaining > 0) {
              await recordCreditUsage(user.uid, monthlyRemaining, resolvedEmail || user.email);
            }
            await consumeBonusStudioCredit(
              user.uid,
              resolvedEmail || user.email,
              creditCost - monthlyRemaining
            );
          }
        }
        await refreshCredits();
        grantGrindOSXp({
          category: 'creation',
          baseXp: 30,
          label: `Visualized Scene: ${generatedScene.title}`,
        }).catch(() => {});
      } else {
        const nextGuest = incrementGuestUsage('visualizerCount');
        setGuestUsage(nextGuest);
      }

      showTemporaryStatus(
        imageResult.provider === 'openai'
          ? 'Rendered with Studio Engine and saved to your Time-Journal.'
          : 'Generated in Free Preview mode and saved to your Time-Journal.'
      );
    } catch (error: any) {
      setErrorMsg(error?.message || 'Temporal sync failed. Please try a different description.');
    } finally {
      setIsGenerating(false);
      setIsRefining(false);
    }
  };

  const isCurrentSaved = Boolean(scene && savedIds.has(scene.id));

  return (
    <div className="flex flex-col h-full max-w-7xl mx-auto p-6 md:p-8 gap-6 overflow-y-auto pb-28">
      {/* Header + Credits / Engine Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'p-2.5 rounded-xl',
                theme === 'futuristic' ? 'bg-cyan-500/15 text-cyan-400' : 'bg-amber-500/15 text-amber-500'
              )}
            >
              <Eye size={24} />
            </div>
            <div>
              <h2
                className={cn(
                  'text-2xl md:text-3xl font-black tracking-tight uppercase',
                  theme === 'ancient' ? 'text-amber-100 font-serif' : 'text-white font-sans'
                )}
              >
                Time-Window Studio
              </h2>
              <p className="text-xs md:text-sm opacity-70">
                Browse the Shared Time Atlas for free, generate new historical scenes, and export study cards.
              </p>
            </div>
          </div>
        </div>

        {/* Plan / Quota Status Pill */}
        <div className="flex flex-wrap items-center gap-3">
          <div
            className={cn(
              'px-4 py-2 rounded-xl border text-xs font-bold flex items-center gap-2',
              theme === 'futuristic'
                ? 'bg-black/50 border-cyan-500/30 text-cyan-300'
                : 'bg-amber-950/60 border-amber-700/40 text-amber-200'
            )}
          >
            <ShieldCheck size={15} />
            <span>
              {imageEngine === 'openai' ? 'Studio HD Engine Ready' : 'Preview Renderer Active'}
            </span>
          </div>

          {user && credits ? (
            <div className="flex flex-wrap items-center gap-2">
              <div
                className={cn(
                  'px-4 py-2 rounded-xl border text-xs font-bold flex items-center gap-2',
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
                    ? 'Super Pass: Unlimited Free Access'
                    : `${PLAN_LIMITS[credits.plan].label}: ${monthlyRemaining} / ${credits.monthlyLimit}${starWallet.bonusCredits > 0 ? ` (+${starWallet.bonusCredits} Bonus)` : ''} Credits`}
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
            <div className="flex items-center gap-2">
              <div
                className={cn(
                  'px-4 py-2 rounded-xl border text-xs font-bold flex items-center gap-2',
                  remainingGuestCredits > 0
                    ? 'bg-white/5 border-white/15 text-white/80'
                    : 'bg-red-500/15 border-red-500/40 text-red-300'
                )}
              >
                <Zap size={14} />
                <span>
                  {remainingGuestCredits} / {GUEST_VISUALIZER_LIMIT} Free Previews Left
                </span>
              </div>
              {!user && (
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
              )}
            </div>
          )}
        </div>
      </div>

      {/* Mode Switcher Tabs */}
      <div className="flex flex-wrap items-center gap-3 border-b border-white/10 pb-4">
        <button
          onClick={() => setActiveTab('atlas')}
          className={cn(
            'px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all',
            activeTab === 'atlas'
              ? theme === 'futuristic'
                ? 'bg-cyan-500 text-black shadow-lg'
                : 'bg-amber-600 text-white shadow-lg'
              : 'bg-white/5 text-white/70 hover:bg-white/10 hover:text-white'
          )}
        >
          <Globe size={15} />
          <span>Shared Time Atlas (Free)</span>
        </button>

        <button
          onClick={() => setActiveTab('studio')}
          className={cn(
            'px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all',
            activeTab === 'studio'
              ? theme === 'futuristic'
                ? 'bg-cyan-500 text-black shadow-lg'
                : 'bg-amber-600 text-white shadow-lg'
              : 'bg-white/5 text-white/70 hover:bg-white/10 hover:text-white'
          )}
        >
          <Sparkles size={15} />
          <span>Scene Studio (Generate)</span>
        </button>

        <button
          onClick={() => setActiveTab('journal')}
          className={cn(
            'px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all',
            activeTab === 'journal'
              ? theme === 'futuristic'
                ? 'bg-cyan-500 text-black shadow-lg'
                : 'bg-amber-600 text-white shadow-lg'
              : 'bg-white/5 text-white/70 hover:bg-white/10 hover:text-white'
          )}
        >
          <Bookmark size={15} />
          <span>My Time-Journal ({journalScenes.length})</span>
        </button>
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Sidebar Panel based on activeTab */}
        <div className="lg:col-span-4 flex flex-col gap-5">
          {activeTab === 'atlas' && (
            <div
              className={cn(
                'p-5 rounded-2xl border flex flex-col gap-4',
                theme === 'futuristic'
                  ? 'bg-black/40 border-cyan-500/20 backdrop-blur-xl'
                  : 'bg-amber-900/10 border-amber-900/30 backdrop-blur-md'
              )}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider">Shared Time Atlas</h3>
                  <p className="text-xs opacity-60">Curated & community scenes · Zero credits</p>
                </div>
                <button
                  onClick={() => setActiveTab('studio')}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider',
                    theme === 'futuristic'
                      ? 'bg-cyan-500/15 text-cyan-300 hover:bg-cyan-500/25'
                      : 'bg-amber-600/20 text-amber-300 hover:bg-amber-600/30'
                  )}
                >
                  + Custom
                </button>
              </div>

              <div className="flex flex-col gap-3 max-h-[560px] overflow-y-auto pr-1">
                {atlasScenes.map((item) => {
                  const isActive = scene?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleOpenAtlasScene(item)}
                      className={cn(
                        'p-3 rounded-xl border text-left transition-all flex gap-3 items-center group',
                        isActive
                          ? theme === 'futuristic'
                            ? 'bg-cyan-500/15 border-cyan-400 text-white'
                            : 'bg-amber-600/20 border-amber-500 text-amber-50'
                          : 'bg-black/30 border-white/10 hover:border-white/25'
                      )}
                    >
                      <OptimizedImage
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-20 h-14 rounded-lg shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] font-bold uppercase tracking-wider opacity-60 truncate">
                          {item.era} · {item.location}
                        </p>
                        <p className="text-xs font-bold truncate group-hover:underline">
                          {item.title}
                        </p>
                        <p className="text-[11px] opacity-60 line-clamp-1">{item.description}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'studio' && (
            <div
              className={cn(
                'p-6 rounded-2xl border flex flex-col gap-6',
                theme === 'futuristic'
                  ? 'bg-black/40 border-cyan-500/20 backdrop-blur-xl'
                  : 'bg-amber-900/10 border-amber-900/30 backdrop-blur-md'
              )}
            >
              {/* Custom Input */}
              <div className="flex flex-col gap-3">
                <label className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest opacity-70">
                  <Search size={14} />
                  Describe a Historical Moment
                </label>
                <textarea
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="e.g., Architects surveying the Giza pyramid ramp at sunrise..."
                  className={cn(
                    'w-full h-28 p-3.5 rounded-xl text-sm border focus:outline-none transition-all resize-none',
                    theme === 'futuristic'
                      ? 'bg-black/40 border-cyan-500/20 text-cyan-100 placeholder:text-cyan-500/35 focus:border-cyan-500'
                      : 'bg-[#1a140e]/40 border-amber-900/40 text-amber-100 placeholder:text-amber-500/35 focus:border-amber-600'
                  )}
                />

                <div className="flex flex-wrap gap-1.5">
                  {(suggestions[selectedEra] || []).map((suggestion, i) => (
                    <button
                      key={i}
                      onClick={() => setCustomPrompt(suggestion)}
                      className={cn(
                        'px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all border text-left',
                        theme === 'futuristic'
                          ? 'border-cyan-500/20 hover:border-cyan-500/50 hover:bg-cyan-500/10 text-cyan-300'
                          : 'border-amber-900/30 hover:border-amber-700/60 hover:bg-amber-900/20 text-amber-300'
                      )}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>

              {/* Era Selection */}
              <div className="flex flex-col gap-2.5">
                <label className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest opacity-60">
                  <Clock size={12} />
                  Era
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {eras.map((era) => (
                    <button
                      key={era.id}
                      onClick={() => setSelectedEra(era.id)}
                      className={cn(
                        'p-2.5 rounded-lg text-left text-xs font-bold transition-all',
                        selectedEra === era.id
                          ? theme === 'futuristic'
                            ? 'bg-cyan-500 text-black shadow-[0_0_12px_rgba(6,182,212,0.45)]'
                            : 'bg-amber-600 text-white shadow-lg'
                          : theme === 'futuristic'
                            ? 'bg-cyan-500/5 text-cyan-300 hover:bg-cyan-500/15'
                            : 'bg-amber-900/10 text-amber-200 hover:bg-amber-900/25'
                      )}
                    >
                      {era.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Moment Type */}
              <div className="flex flex-col gap-2.5">
                <label className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest opacity-60">
                  <Zap size={12} />
                  Moment Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {eventTypes.map((type) => (
                    <button
                      key={type.id}
                      onClick={() => setSelectedType(type.id)}
                      className={cn(
                        'p-2 rounded-lg flex items-center gap-2 text-xs transition-all',
                        selectedType === type.id
                          ? theme === 'futuristic'
                            ? 'bg-cyan-500 text-black font-bold'
                            : 'bg-amber-600 text-white font-bold'
                          : 'bg-white/5 text-white/75 hover:bg-white/10'
                      )}
                    >
                      {type.icon}
                      <span className="truncate">{type.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Setting Location */}
              <div className="flex flex-col gap-2.5">
                <label className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest opacity-60">
                  <MapPin size={12} />
                  Setting
                </label>
                <div className="flex flex-wrap gap-2">
                  {locations.map((loc) => (
                    <button
                      key={loc.id}
                      onClick={() => setSelectedLocation(loc.id)}
                      className={cn(
                        'px-3 py-1.5 rounded-lg text-xs transition-all',
                        selectedLocation === loc.id
                          ? theme === 'futuristic'
                            ? 'bg-cyan-500 text-black font-bold'
                            : 'bg-amber-600 text-white font-bold'
                          : 'bg-white/5 text-white/75 hover:bg-white/10'
                      )}
                    >
                      {loc.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quality / Credit Tier Selector */}
              <div className="flex flex-col gap-2">
                <label className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest opacity-60">
                  <Layers size={12} />
                  Render Quality
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setQuality('low')}
                    className={cn(
                      'p-2.5 rounded-xl border text-left transition-all',
                      quality === 'low'
                        ? theme === 'futuristic'
                          ? 'bg-cyan-500/15 border-cyan-400 text-white'
                          : 'bg-amber-600/20 border-amber-500 text-amber-50'
                        : 'bg-black/30 border-white/10 text-white/70'
                    )}
                  >
                    <p className="text-xs font-black">Standard</p>
                    <p className="text-[11px] opacity-70">1 credit · Fast wide render</p>
                  </button>
                  <button
                    onClick={() => setQuality('medium')}
                    className={cn(
                      'p-2.5 rounded-xl border text-left transition-all',
                      quality === 'medium'
                        ? theme === 'futuristic'
                          ? 'bg-cyan-500/15 border-cyan-400 text-white'
                          : 'bg-amber-600/20 border-amber-500 text-amber-50'
                        : 'bg-black/30 border-white/10 text-white/70'
                    )}
                  >
                    <p className="text-xs font-black">Enhanced</p>
                    <p className="text-[11px] opacity-70">2 credits · Extra fine detail</p>
                  </button>
                </div>
              </div>

              <button
                onClick={() => witnessHistory()}
                disabled={isGenerating || isRefining}
                className={cn(
                  'p-4 rounded-xl flex items-center justify-center gap-2.5 font-black uppercase tracking-wider text-sm transition-all',
                  quotaExceeded
                    ? 'bg-white/10 border border-white/20 text-white/70 hover:bg-white/15'
                    : theme === 'futuristic'
                      ? 'bg-cyan-500 text-black hover:bg-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.4)]'
                      : 'bg-amber-600 text-white hover:bg-amber-500 shadow-lg',
                  'disabled:opacity-50'
                )}
              >
                {isGenerating ? (
                  <>
                    <RefreshCw size={18} className="animate-spin" />
                    <span>{isRefining ? 'Refining Prompt...' : 'Visualizing Scene...'}</span>
                  </>
                ) : quotaExceeded ? (
                  <>
                    <LogIn size={18} />
                    <span>{user ? 'Limit Reached' : 'Sign In for Credits'}</span>
                  </>
                ) : (
                  <>
                    <Sparkles size={18} />
                    <span>Witness History ({creditCost} {creditCost === 1 ? 'Credit' : 'Credits'})</span>
                  </>
                )}
              </button>
            </div>
          )}

          {activeTab === 'journal' && (
            <div
              className={cn(
                'p-5 rounded-2xl border flex flex-col gap-4',
                theme === 'futuristic'
                  ? 'bg-black/40 border-cyan-500/20 backdrop-blur-xl'
                  : 'bg-amber-900/10 border-amber-900/30 backdrop-blur-md'
              )}
            >
              <div>
                <h3 className="text-sm font-black uppercase tracking-wider">Saved Time-Journal</h3>
                <p className="text-xs opacity-60">
                  Your saved scenes stay ready for instant study & poster downloads.
                </p>
              </div>

              {journalScenes.length === 0 ? (
                <div className="p-6 rounded-xl border border-dashed border-white/15 text-center space-y-3">
                  <p className="text-xs opacity-70">
                    No saved scenes yet. Generate a scene or bookmark one from the Shared Time Atlas.
                  </p>
                  <button
                    onClick={() => setActiveTab('atlas')}
                    className={cn(
                      'px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider',
                      theme === 'futuristic' ? 'bg-cyan-500 text-black' : 'bg-amber-600 text-white'
                    )}
                  >
                    Browse Time Atlas
                  </button>
                </div>
              ) : (
                <div className="flex flex-col gap-3 max-h-[560px] overflow-y-auto pr-1">
                  {journalScenes.map((item) => {
                    const isActive = scene?.id === item.id;
                    return (
                      <div
                        key={item.id}
                        className={cn(
                          'p-3 rounded-xl border flex gap-3 items-center',
                          isActive
                            ? theme === 'futuristic'
                              ? 'bg-cyan-500/15 border-cyan-400'
                              : 'bg-amber-600/20 border-amber-500'
                            : 'bg-black/30 border-white/10'
                        )}
                      >
                        <button
                          onClick={() => {
                            setScene(item);
                            setActiveHotspot(null);
                          }}
                          className="flex gap-3 items-center text-left min-w-0 flex-1"
                        >
                          <OptimizedImage
                            src={item.imageUrl}
                            alt={item.title}
                            className="w-16 h-12 rounded-lg shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-[10px] font-bold uppercase tracking-wider opacity-60 truncate">
                              {item.era}
                            </p>
                            <p className="text-xs font-bold truncate">{item.title}</p>
                          </div>
                        </button>
                        <button
                          onClick={() => handleDeleteFromJournal(item.id)}
                          title="Delete saved scene"
                          className="p-2 rounded-lg text-red-400/70 hover:text-red-300 hover:bg-red-500/15 transition-colors shrink-0"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Display Panel */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <AnimatePresence mode="wait">
            {isGenerating && (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className={cn(
                  'min-h-[480px] rounded-3xl border flex flex-col items-center justify-center p-10 text-center gap-6 relative overflow-hidden',
                  theme === 'futuristic'
                    ? 'bg-black/60 border-cyan-500/20'
                    : 'bg-black/60 border-amber-900/30'
                )}
              >
                <div className="relative w-28 h-28 flex items-center justify-center">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
                    className={cn(
                      'absolute inset-0 border-4 border-t-transparent rounded-full',
                      theme === 'futuristic' ? 'border-cyan-400' : 'border-amber-500'
                    )}
                  />
                  <motion.div
                    animate={{ rotate: -360 }}
                    transition={{ duration: 2.6, repeat: Infinity, ease: 'linear' }}
                    className={cn(
                      'absolute inset-3 border-2 border-b-transparent rounded-full opacity-70',
                      theme === 'futuristic' ? 'border-purple-400' : 'border-orange-400'
                    )}
                  />
                  <Sparkles
                    size={26}
                    className={theme === 'futuristic' ? 'text-cyan-300' : 'text-amber-400'}
                  />
                </div>
                <div className="space-y-2 max-w-md">
                  <h3 className="text-2xl font-black uppercase tracking-tight">
                    Synthesizing Temporal Reality
                  </h3>
                  <p className="text-sm opacity-75">
                    Mapping architectural references, historical attire, and interactive study hotspots...
                  </p>
                </div>
                {refinedPromptDisplay && (
                  <div className="p-4 rounded-xl bg-black/50 border border-white/10 max-w-lg text-left">
                    <p className="text-[10px] font-bold uppercase tracking-widest opacity-50 mb-1">
                      Refined Scene Prompt
                    </p>
                    <p className="text-xs font-mono opacity-80">{refinedPromptDisplay}</p>
                  </div>
                )}
              </motion.div>
            )}

            {!isGenerating && !scene && (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className={cn(
                  'min-h-[480px] rounded-3xl border-2 border-dashed flex flex-col items-center justify-center p-12 text-center gap-4',
                  theme === 'futuristic'
                    ? 'border-cyan-500/20 text-cyan-500/50'
                    : 'border-amber-900/30 text-amber-500/50'
                )}
              >
                <ImageIcon size={44} />
                <h3 className="text-xl font-bold uppercase">Ready for Visualization</h3>
                <p className="text-sm max-w-sm opacity-80">
                  Pick a curated era from the Shared Time Atlas or craft a custom moment in Scene Studio.
                </p>
              </motion.div>
            )}

            {scene && !isGenerating && (
              <motion.div
                key={scene.id}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col gap-5"
              >
                {/* Interactive Image Viewer */}
                <div className="relative group rounded-3xl overflow-hidden border-2 border-white/10 shadow-2xl bg-black">
                  <OptimizedImage
                    src={scene.imageUrl}
                    alt={scene.title}
                    className="w-full aspect-video"
                  />

                  {/* Numbered Interactive Hotspots */}
                  <div className="absolute inset-0 pointer-events-none">
                    {scene.hotspots.map((spot, idx) => (
                      <div
                        key={spot.id}
                        className="absolute pointer-events-auto"
                        style={{ left: `${spot.x}%`, top: `${spot.y}%` }}
                      >
                        <button
                          onClick={() => setActiveHotspot(activeHotspot === spot.id ? null : spot.id)}
                          aria-label={`Inspect ${spot.label}`}
                          className={cn(
                            'relative w-8 h-8 -translate-x-1/2 -translate-y-1/2 rounded-full flex items-center justify-center text-xs font-black border-2 border-white shadow-xl transition-transform',
                            activeHotspot === spot.id ? 'scale-125' : 'hover:scale-110',
                            theme === 'futuristic'
                              ? 'bg-cyan-500 text-black'
                              : 'bg-amber-600 text-white'
                          )}
                        >
                          <span
                            className={cn(
                              'absolute inset-0 rounded-full border hotspot-ripple pointer-events-none',
                              theme === 'futuristic' ? 'border-cyan-300' : 'border-amber-300'
                            )}
                          />
                          <span className="relative z-10">{idx + 1}</span>
                        </button>

                        <AnimatePresence>
                          {activeHotspot === spot.id && (
                            <motion.div
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 14 }}
                              exit={{ opacity: 0, y: 8 }}
                              className={cn(
                                'absolute left-1/2 -translate-x-1/2 z-50 w-64 p-4 rounded-xl border-2 shadow-2xl backdrop-blur-xl',
                                theme === 'futuristic'
                                  ? 'bg-black/95 border-cyan-500/50 text-cyan-100'
                                  : 'bg-[#1a140e]/95 border-amber-500/50 text-amber-50'
                              )}
                            >
                              <div className="flex items-center gap-2 mb-1.5">
                                <Info size={14} />
                                <h4 className="font-bold text-xs uppercase tracking-wider">
                                  {spot.label}
                                </h4>
                              </div>
                              <p className="text-xs leading-relaxed opacity-90">{spot.info}</p>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    ))}
                  </div>

                  <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-black via-black/60 to-transparent">
                    <h3 className="text-2xl md:text-3xl font-black uppercase tracking-tight text-white mb-2">
                      {scene.title}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[10px] font-bold uppercase tracking-widest text-white border border-white/20">
                        <Clock size={12} />
                        {scene.era}
                      </span>
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-[10px] font-bold uppercase tracking-widest text-white border border-white/20">
                        <MapPin size={12} />
                        {scene.location}
                      </span>
                      {scene.provider === 'curated' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-[10px] font-bold uppercase tracking-widest text-emerald-300 border border-emerald-500/30">
                          <Globe size={12} />
                          Atlas Free
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Action Toolbar: Save, Share, Export Poster */}
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border border-white/10 bg-black/40">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      onClick={handleSaveCurrentScene}
                      className={cn(
                        'px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 border transition-all',
                        isCurrentSaved
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                          : 'bg-white/5 border-white/15 text-white hover:bg-white/10'
                      )}
                    >
                      {isCurrentSaved ? <Check size={14} /> : <Bookmark size={14} />}
                      <span>{isCurrentSaved ? 'Saved in Journal' : 'Save to Journal'}</span>
                    </button>

                    {user && !scene.isCurated && scene.imageUrl.startsWith('https://') && (
                      <button
                        onClick={handlePublishToAtlas}
                        disabled={isPublishing}
                        className="px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 border border-white/15 bg-white/5 text-white hover:bg-white/10 transition-all disabled:opacity-50"
                      >
                        <Share2 size={14} />
                        <span>{isPublishing ? 'Sharing...' : 'Share to Time Atlas'}</span>
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      onClick={() => {
                        if (!hasProAccess) {
                          setMode('shop');
                          return;
                        }
                        setPreferredStudyContext({
                          topic: scene.title,
                          era: scene.era,
                          conversationContext: `${scene.description}\n\nHistorical Context: ${scene.context}`,
                        });
                        setMode('scholar');
                      }}
                      title={hasProAccess ? 'Generate flashcards, quiz & essay prompts for this scene' : 'Pro feature — Unlock in Star Shop'}
                      className={cn(
                        'px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 border transition-all',
                        hasProAccess
                          ? 'bg-amber-400/15 border-amber-400/40 text-amber-200 hover:bg-amber-400/25'
                          : 'bg-white/5 border-white/15 text-white/80 hover:bg-white/10'
                      )}
                    >
                      <GraduationCap size={15} />
                      <span>{hasProAccess ? 'Study Pack' : 'Study Pack · PRO'}</span>
                    </button>

                    <button
                      onClick={handleDownloadPoster}
                      disabled={isExporting}
                      className={cn(
                        'px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all',
                        theme === 'futuristic'
                          ? 'bg-cyan-500 text-black hover:bg-cyan-400'
                          : 'bg-amber-600 text-white hover:bg-amber-500',
                        isExporting && 'opacity-50'
                      )}
                    >
                      <Download size={15} />
                      <span>{isExporting ? 'Preparing PNG...' : 'Download Study Poster'}</span>
                    </button>
                  </div>
                </div>

                {/* Synthesis & Context Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div
                    className={cn(
                      'p-6 rounded-3xl border flex flex-col gap-4',
                      theme === 'futuristic'
                        ? 'bg-black/40 border-cyan-500/20'
                        : 'bg-amber-900/10 border-amber-900/30'
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      <BookOpen
                        size={18}
                        className={theme === 'futuristic' ? 'text-cyan-400' : 'text-amber-500'}
                      />
                      <h4 className="font-bold uppercase tracking-widest text-xs">
                        Historical Synthesis
                      </h4>
                    </div>
                    <p className="text-sm leading-relaxed opacity-85 whitespace-pre-wrap">
                      {scene.description}
                    </p>
                    {scene.imagePrompt && (
                      <div className="mt-auto p-3.5 rounded-xl bg-black/40 border border-white/5">
                        <p className="text-[10px] font-bold uppercase tracking-widest opacity-45 mb-1">
                          Prompt Blueprint
                        </p>
                        <p className="text-[11px] font-mono opacity-65 italic">
                          "{scene.imagePrompt}"
                        </p>
                      </div>
                    )}
                  </div>

                  <div
                    className={cn(
                      'p-6 rounded-3xl border flex flex-col gap-4',
                      theme === 'futuristic'
                        ? 'bg-cyan-500/5 border-cyan-500/20'
                        : 'bg-amber-600/5 border-amber-500/30'
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      <Zap
                        size={18}
                        className={theme === 'futuristic' ? 'text-cyan-400' : 'text-amber-500'}
                      />
                      <h4 className="font-bold uppercase tracking-widest text-xs">Why It Matters</h4>
                    </div>
                    <p className="text-sm leading-relaxed opacity-85">{scene.context}</p>

                    <div className="mt-auto space-y-2.5">
                      <p className="text-[10px] font-bold uppercase tracking-widest opacity-50">
                        Interactive Artifacts (Click Pin or Card)
                      </p>
                      <div className="grid grid-cols-1 gap-2">
                        {scene.hotspots.map((spot, idx) => (
                          <button
                            key={spot.id}
                            onClick={() =>
                              setActiveHotspot(activeHotspot === spot.id ? null : spot.id)
                            }
                            className={cn(
                              'p-2.5 rounded-xl text-left border transition-all flex items-start gap-2.5',
                              activeHotspot === spot.id
                                ? theme === 'futuristic'
                                  ? 'bg-cyan-500/15 border-cyan-400'
                                  : 'bg-amber-600/20 border-amber-500'
                                : 'bg-black/30 border-white/10 hover:border-white/25'
                            )}
                          >
                            <span
                              className={cn(
                                'w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 mt-0.5',
                                theme === 'futuristic'
                                  ? 'bg-cyan-500 text-black'
                                  : 'bg-amber-600 text-white'
                              )}
                            >
                              {idx + 1}
                            </span>
                            <div>
                              <p className="text-xs font-bold">{spot.label}</p>
                              <p className="text-[11px] opacity-70">{spot.info}</p>
                            </div>
                          </button>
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
