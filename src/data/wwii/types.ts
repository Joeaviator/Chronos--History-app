export type WwiiTheatre =
  | 'European (Western)'
  | 'Eastern Front'
  | 'North Africa & Mediterranean'
  | 'Pacific & Asian'
  | 'Atlantic & Maritime'
  | 'Global / Home Front';

export type WwiiMapCategory =
  | 'land'
  | 'naval'
  | 'air'
  | 'battle'
  | 'resistance'
  | 'liberation'
  | 'site';

export type WwiiControlFaction = 'allies' | 'axis' | 'soviet' | 'contested' | 'neutral';

export type WwiiArchivalPlateId =
  | 'archive-desk'
  | 'trench-coastal'
  | 'pacific-fleet'
  | 'airfield-hangar'
  | 'aftermath-hall';

export interface WwiiSourceCitation {
  institution: string;
  title: string;
  detail: string;
}

export interface WwiiSection {
  id: string;
  number: number;
  title: string;
  timeframe: string;
  theatre: WwiiTheatre;
  subtitle: string;
  plateId: WwiiArchivalPlateId;
  summary: string;
  paragraphs: string[];
  keyFacts: string[];
  historiographyNote: string;
  relatedBattleIds: string[];
  relatedEquipmentIds: string[];
  relatedFigureIds: string[];
  sources: WwiiSourceCitation[];
}

export interface WwiiMapLocation {
  id: string;
  name: string;
  country: string;
  theatre: WwiiTheatre;
  category: WwiiMapCategory;
  yearStart: number;
  yearEnd: number;
  dates: string;
  /** SVG normalized Equirectangular projection coordinates: x in [0, 1000], y in [0, 500] */
  x: number;
  y: number;
  summary: string;
  significance: string;
  peopleInvolved: string[];
  plateId: WwiiArchivalPlateId;
  relatedBattleId?: string;
  relatedFigureIds: string[];
  relatedTimelineIds: string[];
  sources: WwiiSourceCitation[];
}

export interface WwiiFrontLinePath {
  id: string;
  label: string;
  category: WwiiMapCategory;
  faction: WwiiControlFaction;
  /** SVG path in 1000x500 coordinate space */
  pathD: string;
  description: string;
}

export interface WwiiTheatreRegionOverlay {
  id: string;
  label: string;
  faction: WwiiControlFaction;
  /** SVG polygon or circle approximation for broad historical situation */
  pathD: string;
  opacity?: number;
}

export interface WwiiYearSnapshot {
  year: number;
  headline: string;
  strategicSituation: string;
  territorialSummary: string[];
  majorPowers: {
    allies: string[];
    axis: string[];
    other: string[];
  };
  regions: WwiiTheatreRegionOverlay[];
  frontLines: WwiiFrontLinePath[];
}

export interface WwiiTimelineEvent {
  id: string;
  date: string;
  year: number;
  month: number;
  title: string;
  theatre: WwiiTheatre;
  category: WwiiMapCategory;
  countries: string[];
  summary: string;
  significance: string;
  mapLocationId?: string;
  relatedBattleId?: string;
  relatedFigureIds: string[];
}

export interface WwiiBattle {
  id: string;
  name: string;
  theatreGroup: 'European' | 'North Africa & Mediterranean' | 'Pacific & Asian' | 'Naval & Atlantic';
  theatre: WwiiTheatre;
  dates: string;
  yearStart: number;
  yearEnd: number;
  location: string;
  mapCoordinates: { x: number; y: number };
  mapFocusBox: { x: number; y: number; w: number; h: number };
  plateId: WwiiArchivalPlateId;
  background: string;
  causesAndContext: string;
  participatingNations: {
    sideA: { label: string; forces: string };
    sideB: { label: string; forces: string };
  };
  commanders: {
    sideA: string[];
    sideB: string[];
  };
  overview: string[];
  keyDevelopments: string[];
  outcome: string;
  significance: string;
  equipmentIds: string[];
  relatedFigureIds: string[];
  timelineEventIds: string[];
  sources: WwiiSourceCitation[];
}

export type WwiiEquipmentCategory = 'aircraft' | 'naval' | 'tank';

export interface WwiiEquipmentComponent {
  id: string;
  name: string;
  role: string;
  detail: string;
  /** Technical engineering documentation distinct from the accessible museum summary */
  technicalNote?: string;
  /** Semantic zone for synchronized 2D engineering schematic highlight */
  diagramZone?: 'cockpit' | 'fuselage' | 'wings' | 'nacelles' | 'propellers' | 'tail' | 'gear';
  /** Substrings matching actual named nodes inside the loaded GLB scene graph */
  meshKeywords?: string[];
  /** Relative 3D anchor coordinates fallback */
  anchor3D: [number, number, number];
}

export interface WwiiPaintScheme {
  id: string;
  name: string;
  theatre: string;
  primaryHex: string;
  secondaryHex: string;
  accentHex: string;
  notes: string;
}

export interface WwiiEquipment {
  id: string;
  name: string;
  designation: string;
  category: WwiiEquipmentCategory;
  subType: string;
  country: 'United States' | 'United Kingdom' | 'Soviet Union' | 'Germany' | 'Japan' | 'Italy';
  manufacturer: string;
  firstAppearance: string;
  productionCount: string;
  historicalRole: string;
  notableOperations: string[];
  plateId: WwiiArchivalPlateId;
  /** 3D geometry profile key for distinct silhouette rendering */
  geometryProfile: string;
  /** Hosted glTF/GLB binary model path for museum-grade CAD display */
  glbPath?: string;
  /** Model source and open-source license attribution */
  attribution?: string;
  specs: {
    label: string;
    value: string;
  }[];
  designCharacteristics: string[];
  strengths: string[];
  limitations: string[];
  whySuccessfulOrSignificant: string;
  interiorOverview: {
    title: string;
    summary: string;
    stations: string[];
  };
  components: WwiiEquipmentComponent[];
  paintSchemes: WwiiPaintScheme[];
  sources: WwiiSourceCitation[];
}

export interface WwiiAmmunitionCategory {
  id: string;
  code: string;
  name: string;
  eraContext: string;
  physicalPrinciple: string;
  typicalHistoricalUse: string;
  engineeringTradeoffs: string;
}

export interface WwiiEnvironmentFeature {
  id: string;
  label: string;
  category: 'documented' | 'reconstruction';
  description: string;
  anchor3D: [number, number, number];
}

export interface WwiiEnvironment {
  id: string;
  title: string;
  typeLabel: string;
  theatreContext: string;
  dates: string;
  plateId: WwiiArchivalPlateId;
  geometryType:
    | 'infantry-trench'
    | 'trench-network'
    | 'concrete-bunker'
    | 'pillbox'
    | 'command-post'
    | 'coastal-defence'
    | 'fortification-line'
    | 'battlefield-ruins'
    | 'military-airfield'
    | 'naval-port';
  overview: string;
  documentedDetails: string[];
  reconstructionNotes: string[];
  livingAndWorkingConditions: string;
  features: WwiiEnvironmentFeature[];
  sources: WwiiSourceCitation[];
}

export interface WwiiTrenchCrossSectionLayer {
  id: string;
  title: string;
  svgRegionLabel: string;
  summary: string;
  details: string[];
}

export interface WwiiFigureProfile {
  id: string;
  name: string;
  country: string;
  roleTitle: string;
  lifespan: string;
  keyDates: string;
  category: 'Allied Political' | 'Allied Military' | 'Axis & Imperial Military/Political';
  biography: string;
  majorDecisions: string[];
  historicalAssessment: string;
  connectedFigureIds: string[];
  relatedBattleIds: string[];
  relatedTimelineIds: string[];
  sources: WwiiSourceCitation[];
}
