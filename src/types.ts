export type Theme = 'futuristic' | 'ancient';

export type AppMode = 'home' | 'history' | 'talk' | 'museum' | 'mythology' | 'mission' | 'visualizer' | 'whatif' | 'scholar' | 'shop' | 'wwii';

export type TimelinePeriod = 
  | 'Stone Age'
  | 'Bronze Age'
  | 'Iron Age'
  | 'Ancient Civilizations'
  | 'Classical Era'
  | 'Medieval Era'
  | 'Renaissance'
  | 'Industrial Revolution'
  | 'Modern Era'
  | 'Contemporary Era';

export interface Era {
  id: string;
  title: TimelinePeriod;
  description: string;
  yearRange: string;
  imageUrl: string;
  heroImage: string;
  iconName: string; // Lucide icon name
  gallery: { url: string; caption: string }[];
  facts: {
    dailyLife: string[];
    events: string[];
    innovations: string[];
    funFacts: string[];
  };
}

export type FigureCategory = 'Leader' | 'Scientist' | 'Thinker' | 'Explorer' | 'Artist' | 'Warrior';

export interface HistoricalFigure {
  id: string;
  name: string;
  period: TimelinePeriod;
  category: FigureCategory;
  role: 'main' | 'side' | 'guide' | 'fun';
  description: string;
  avatar: string;
  systemPrompt: string;
  statusMessages: string[];
  personalityTraits: string[];
}

export interface Artifact {
  id: string;
  name: string;
  period: string;
  description: string;
  story: string;
  imageUrl: string;
}

export interface MythologyMission {
  id: string;
  title: string;
  godParent: string;
  description: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Extreme';
  story: string; // Step 1: Learn
  challenge: {
    question: string;
    options: string[];
    correctAnswer: string;
    hint: string;
  }; // Step 2: Play
  animationType: 'lightning' | 'waves' | 'strategy' | 'fire' | 'nature' | 'sun' | 'moon' | 'love' | 'tools' | 'message' | 'wine' | 'peacock';
}

export interface GodParent {
  id: string;
  name: string;
  domain: string;
  description: string;
  personality: string;
  iconName: string; // Lucide icon name
}

export interface MissionStep {
  id: string;
  type: 'intro' | 'learn' | 'visual' | 'task' | 'scenario' | 'comparison' | 'complete';
  title: string;
  content: string;
  imageUrl?: string;
  comparison?: {
    left: { title: string; content: string; imageUrl: string };
    right: { title: string; content: string; imageUrl: string };
  };
  characterHint?: {
    figureId: string;
    text: string;
  };
  items?: {
    id: string;
    name: string;
    description: string;
    imageUrl: string;
    function: string;
  }[];
  task?: {
    question: string;
    type: 'multiple-choice' | 'identification' | 'matching' | 'decision';
    options: { 
      id: string; 
      label: string; 
      isCorrect?: boolean; 
      feedback: string;
      nextStepId?: string; // For branching
      impact?: {
        difficultyChange?: number;
        xpBonus?: number;
      };
    }[];
    correctAnswerId?: string;
  };
  xpValue?: number;
}

export interface Mission {
  id: string;
  title: string;
  era: TimelinePeriod;
  description: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Expert';
  steps: MissionStep[];
  reward: {
    badge: string;
    xp: number;
    unlocks?: string[];
  };
}

export interface HistoryEvent {
  id: string;
  title: string;
  period: TimelinePeriod;
  year: string;
  description: string;
  imageUrl: string;
  didYouKnow: string[];
  interactiveElements: {
    id: string;
    label: string;
    fact: string;
    position: { x: number; y: number };
  }[];
}

export interface UserProgress {
  uid: string;
  unlockedEras: string[];
  completedMissions: string[];
  collectedArtifacts: string[];
  totalPoints: number;
  forecasts_generated: number;
  accuracy_score: number;
  timeline_events_tracked: number;
  active_simulations: number;
}

export interface VisualizerHotspot {
  id: string;
  label: string;
  info: string;
  x: number;
  y: number;
}

export interface VisualizerScene {
  id: string;
  title: string;
  era: string;
  eraId?: string;
  momentType: string;
  location: string;
  description: string;
  context: string;
  imageUrl: string;
  imagePrompt?: string;
  geminiResponse?: string;
  geminiModel?: string;
  provider?: 'openai' | 'pollinations' | 'curated';
  hotspots: VisualizerHotspot[];
  authorName?: string;
  createdAt?: number;
  isCurated?: boolean;
}

export type CreditPlan = 'free' | 'plus' | 'classroom';

export interface UserCreditsState {
  uid: string;
  monthKey: string;
  plan: CreditPlan;
  monthlyLimit: number;
  creditsUsed: number;
}

export type RoundtableMode = 'open' | 'debate' | 'disagreement' | 'philosophical' | 'directed';

export type RoundtableSpeakerTarget = 'both' | 'a' | 'b';

export type RoundtableIntent = 'discuss' | 'continue' | 'respond' | 'challenge' | 'clarify';

export type RoundtableTurnKind = 'opening' | 'response' | 'rebuttal' | 'synthesis' | 'direct_answer';

export type RoundtableSpeakerState = 'standby' | 'preparing' | 'speaking' | 'waiting' | 'finished';

export interface RoundtableTurn {
  speakerId: string;
  speakerName: string;
  message: string;
  mode?: RoundtableMode;
  turnKind?: RoundtableTurnKind;
  wordCount?: number;
  slot?: 'a' | 'b';
}

export type RoundtableStreamEvent =
  | {
      type: 'session_start';
      mode: RoundtableMode;
      target: RoundtableSpeakerTarget;
      turnOrder: Array<'a' | 'b'>;
    }
  | {
      type: 'speaker_preparing';
      slot: 'a' | 'b';
      speakerId: string;
      speakerName: string;
      turnKind: RoundtableTurnKind;
    }
  | {
      type: 'speaker_start';
      slot: 'a' | 'b';
      speakerId: string;
      speakerName: string;
      turnKind: RoundtableTurnKind;
      model: string;
    }
  | {
      type: 'chunk';
      slot: 'a' | 'b';
      speakerId: string;
      delta: string;
      text: string;
    }
  | {
      type: 'speaker_replace';
      slot: 'a' | 'b';
      speakerId: string;
      text: string;
      reason: 'quality_refinement' | 'deduplication';
    }
  | {
      type: 'speaker_done';
      slot: 'a' | 'b';
      speakerId: string;
      speakerName: string;
      turnKind: RoundtableTurnKind;
      message: string;
      wordCount: number;
      model: string;
    }
  | {
      type: 'round_complete';
      turns: RoundtableTurn[];
      mode: RoundtableMode;
      target: RoundtableSpeakerTarget;
      turnOrder: Array<'a' | 'b'>;
      model: string;
      latencyMs: number;
    }
  | {
      type: 'error';
      error: string;
      code?: string;
      retryable?: boolean;
      slot?: 'a' | 'b';
    };

export interface WhatIfTimelineStage {
  timeframe: string;
  headline: string;
  detail: string;
}

export interface WhatIfScenario {
  title: string;
  era: string;
  premise: string;
  pointOfDivergence: string;
  realHistorySummary: string;
  alternateOutcomeSummary: string;
  timelineStages: WhatIfTimelineStage[];
  keyHistoricalFact: string;
  nextWhatIfPrompts: string[];
}

export interface ShopPurchaseRecord {
  id: string;
  itemId: string;
  title: string;
  starsSpent: number;
  purchasedAt: number;
}

export interface StarWalletState {
  stars: number;
  bonusCredits: number;
  xpBoostCharges: number;
  purchases: ShopPurchaseRecord[];
}

export type StarShopItemKind = 'plan' | 'credits' | 'xp_boost';

export interface StarShopItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  starCost: number;
  kind: StarShopItemKind;
  targetPlan?: CreditPlan;
  creditAmount?: number;
  boostCharges?: number;
  badge?: string;
  features: string[];
}

export interface StudyFlashcard {
  id: string;
  term: string;
  eraOrDate: string;
  frontPrompt: string;
  backAnswer: string;
  memoryHook: string;
}

export interface StudyQuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ScholarStudyPack {
  topic: string;
  era: string;
  difficulty: string;
  summary: string;
  flashcards: StudyFlashcard[];
  quiz: StudyQuizQuestion[];
  essayPrompts: string[];
  keyEvidence: string[];
}

export interface PrimarySourceAnalysis {
  title: string;
  eraOrOrigin: string;
  historicalContext: string;
  keyArguments: string[];
  biasAndPerspective: string;
  factCheckNotes: string[];
  citationSummary: string;
}

