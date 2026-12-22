import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Cuboid,
  Layers,
  Sun,
  Moon,
  RotateCcw,
  Eye,
  EyeOff,
  Compass,
  Sparkles,
  CheckCircle2,
  Droplets,
  Columns2,
  Footprints,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ChevronUp,
  ChevronDown,
  ArrowUpFromLine,
  Maximize2,
  Minimize2,
  Info,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { grantGrindOSXp } from '../../services/ecosystemService';
import { createProceduralTextures } from './colosseumTextures';
import { buildAncientRomanContext } from './romanContext';

export type MonumentId = 'colosseum' | 'aqueduct' | 'tajmahal';
type LightingMode = 'noon' | 'torchlight';
type SplitStyle = 'axial' | 'strata';
type NavMode = 'orbit' | 'walk' | 'tour';

interface PartMetadata {
  id: string;
  name: string;
  era: string;
  summary: string;
  engineeringNote: string;
}

interface CameraPreset {
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

interface WalkPortal {
  id: string;
  label: string;
  position: [number, number, number];
  lookAt: [number, number, number];
  partId: string;
  minCutaway?: number;
  maxCutaway?: number;
  deployLifts?: boolean;
}

interface VirtualTourStop {
  id: string;
  title: string;
  caption: string;
  partId: string;
  tStart: number;
  splitStyle?: SplitStyle;
  cutaway?: number;
  liftsDeployed?: boolean;
}

const MONUMENT_CONFIG: Record<
  MonumentId,
  {
    title: string;
    subtitle: string;
    era: string;
    parts: Record<string, PartMetadata>;
    presets: CameraPreset[];
    walkPortals: WalkPortal[];
    tourStops: VirtualTourStop[];
  }
> = {
  colosseum: {
    title: 'Flavian Amphitheater (Colosseum)',
    subtitle: '80 CE · Beveled Travertine, Earth Plaza, Counterweight Winches & Billowing Velarium',
    era: 'Classical Rome',
    presets: [
      { id: 'overview', label: 'Aerial Orbit', position: [25, 14, 24], target: [0, 2.5, 0] },
      { id: 'split', label: 'Split Section', position: [23, 9.5, 4.5], target: [0, 2.5, 0] },
      { id: 'hypogeum', label: 'Hypogeum Vaults', position: [9.5, 6.8, 9.5], target: [0, 0.7, 0] },
      { id: 'awning', label: 'Velarium Sails', position: [19, 13, -15], target: [0, 5.2, 0] },
    ],
    walkPortals: [
      {
        id: 'arch-entry',
        label: '1. Outer Arch Portal',
        position: [18.2, 1.35, 0.95],
        lookAt: [0, 1.45, 0.4],
        partId: 'arcade',
        maxCutaway: 0.12,
      },
      {
        id: 'corridor',
        label: '2. Vaulted Corridor',
        position: [11.6, 1.35, 0.95],
        lookAt: [0, 1.75, 0.2],
        partId: 'arcade',
        maxCutaway: 0.12,
      },
      {
        id: 'arena-floor',
        label: '3. Arena Sand',
        position: [5.4, 2.85, 0.5],
        lookAt: [-4, 3.2, -1],
        partId: 'arena',
        maxCutaway: 0.1,
        deployLifts: true,
      },
      {
        id: 'hypogeum-maze',
        label: '4. Hypogeum Tunnels',
        position: [1.6, 1.15, 1.9],
        lookAt: [-2.2, 1.1, -1.6],
        partId: 'hypogeum',
        minCutaway: 0.72,
        deployLifts: true,
      },
      {
        id: 'imperial-box',
        label: '5. Imperial Box',
        position: [0.4, 4.65, -8.3],
        lookAt: [0, 2.1, 2.5],
        partId: 'cavea',
        maxCutaway: 0.25,
      },
    ],
    tourStops: [
      {
        id: 'approach',
        title: 'Roman Dirt Plaza Approach',
        caption: 'Approaching the 4-story sculpted travertine facade across packed earth and stone pines.',
        partId: 'arcade',
        tStart: 0.0,
        splitStyle: 'strata',
        cutaway: 0,
        liftsDeployed: false,
      },
      {
        id: 'archway',
        title: 'Porta Triumphalis Portal',
        caption: 'Passing straight through beveled ground-floor travertine archways framed by Tuscan capitals.',
        partId: 'arcade',
        tStart: 0.17,
        splitStyle: 'strata',
        cutaway: 0,
        liftsDeployed: false,
      },
      {
        id: 'arena',
        title: 'Arena Sand & Counterweight Hatches',
        caption: 'Emerging onto the timber-and-sand harena floor as bronze counterweight trapdoors swing open.',
        partId: 'arena',
        tStart: 0.34,
        splitStyle: 'strata',
        cutaway: 0.04,
        liftsDeployed: true,
      },
      {
        id: 'hypogeum',
        title: 'Subterranean Hypogeum Winches',
        caption: 'Strata layers lift to expose arched stone corridors, rotating capstans, and rising bronze cages.',
        partId: 'hypogeum',
        tStart: 0.52,
        splitStyle: 'strata',
        cutaway: 0.72,
        liftsDeployed: true,
      },
      {
        id: 'cavea',
        title: 'Imperial Box & Marble Cavea',
        caption: 'Gliding across tiered limestone seating sloped at 37° for 65,000 spectators.',
        partId: 'cavea',
        tStart: 0.72,
        splitStyle: 'axial',
        cutaway: 0.45,
        liftsDeployed: true,
      },
      {
        id: 'velarium',
        title: 'Billowing Velarium Rigging',
        caption: 'Soaring above cedar masts, catenary ropes, and wind-rippled linen canopies under the Roman sky.',
        partId: 'velarium',
        tStart: 0.86,
        splitStyle: 'axial',
        cutaway: 0,
        liftsDeployed: false,
      },
    ],
    parts: {
      arcade: {
        id: 'arcade',
        name: 'Beveled Travertine Arcade & Engaged Columns',
        era: '80 CE',
        summary: 'Four-story outer travertine ring featuring sculpted arch voussoirs, engaged Tuscan/Ionic columns, keystones, and vaulted corridors.',
        engineeringNote: 'Use Walk Through or 3D Virtual Tour to pass straight through the open East archway.',
      },
      cavea: {
        id: 'cavea',
        name: 'Stepped Marble Cavea & Imperial Box',
        era: 'Tiered Seating',
        summary: 'Concentric sloped marble seating tiers divided by social rank from the Emperor’s podium up to the attic colonnade.',
        engineeringNote: 'Use Axial Half-Split to cleave the entire Colosseum down its axis and inspect the cross-section.',
      },
      arena: {
        id: 'arena',
        name: 'Timber Deck, Raked Sand & Trapdoors',
        era: 'Removable Floor',
        summary: 'Heavy pine planking topped with raked harena sand embedded with hinged bronze-rimmed trapdoors.',
        engineeringNote: 'Click any trapdoor on the sand or press Deploy Lifts to open the hatches and spin the capstan winches.',
      },
      hypogeum: {
        id: 'hypogeum',
        name: 'Arched Hypogeum & Capstan Winches',
        era: 'Domitian Addition',
        summary: 'Subterranean arched stone labyrinth housing rotating wooden capstan drums, counterweight stones, and bronze lift cages.',
        engineeringNote: 'Split open or deploy lifts to watch capstan gears turn and counterweight blocks drop as cages rise.',
      },
      velarium: {
        id: 'velarium',
        name: 'Wind-Billowing Velarium Awning',
        era: 'Naval Rigging',
        summary: 'Cedar masts socketed into stone corbels support catenary rigging ropes and billowing linen shade sails.',
        engineeringNote: 'Adjust the Velarium Sun Sails slider to furl or unfurl the wind-animated linen panels.',
      },
    },
  },
  aqueduct: {
    title: 'Three-Tier Roman Aqueduct',
    subtitle: 'Pont du Gard Engineering · True Curved Compression Arches & River Gorge',
    era: 'Roman Engineering',
    presets: [
      { id: 'overview', label: 'Full Span', position: [24, 11, 21], target: [0, 4.5, 0] },
      { id: 'specus', label: 'Water Channel', position: [10, 12.5, 9], target: [0, 8.8, 0] },
      { id: 'piers', label: 'River Cutwaters', position: [11, 3.2, 12], target: [0, 2.2, 0] },
    ],
    walkPortals: [
      {
        id: 'river-bank',
        label: '1. Earth Riverbank',
        position: [13, 1.8, 7.5],
        lookAt: [0, 4.2, 0],
        partId: 'piers',
      },
      {
        id: 'arch-walk',
        label: '2. Under Lower Arch',
        position: [-5.2, 1.75, 4.2],
        lookAt: [-1.75, 2.2, -3],
        partId: 'arches',
      },
      {
        id: 'specus-rim',
        label: '3. Specus Conduit',
        position: [-9.5, 10.6, 1.4],
        lookAt: [6, 9.2, 0],
        partId: 'specus',
      },
    ],
    tourStops: [
      {
        id: 'valley',
        title: 'Contoured River Gorge Overview',
        caption: 'Surveying the 3-tier curved stone arch bridge anchored into sculpted river canyon slopes.',
        partId: 'piers',
        tStart: 0.0,
      },
      {
        id: 'cutwaters',
        title: 'Chamfered Flood Cutwaters',
        caption: 'Sweeping low over animated flowing river ripples to inspect wedge-shaped flood prows.',
        partId: 'piers',
        tStart: 0.22,
      },
      {
        id: 'underarch',
        title: 'Through the Curved Compression Arches',
        caption: 'Gliding right beneath semicircular voussoir arch barrels where weight transfers sideways.',
        partId: 'arches',
        tStart: 0.45,
      },
      {
        id: 'specus',
        title: 'Specus Hydraulic Channel',
        caption: 'Climbing to the vaulted limestone conduit carrying rippling spring water by gravity alone.',
        partId: 'specus',
        tStart: 0.72,
      },
    ],
    parts: {
      piers: {
        id: 'piers',
        name: 'Tapered River Piers & Flood Cutwaters',
        era: 'Ashlar Dry-Stone',
        summary: 'Chamfered triangular flood cutwaters anchored in river earth slice flood currents to protect the masonry piers.',
        engineeringNote: 'Six-ton limestone blocks interlock through gravity friction and precision-cut keystones without mortar.',
      },
      arches: {
        id: 'arches',
        name: 'Triple-Tier Voussoir Compression Arches',
        era: 'Keystone Physics',
        summary: 'Sculpted curved stone arches stack across three diminishing levels with beveled impost cornices.',
        engineeringNote: 'Curved semicircular voussoirs transfer vertical loads cleanly into lateral compression along each pier.',
      },
      specus: {
        id: 'specus',
        name: 'Specus Hydraulic Channel',
        era: 'Opus Signinum',
        summary: 'Elevated limestone conduit lined with hydraulic mortar carrying 40 million liters daily along a precise slope.',
        engineeringNote: 'Adjust Channel Slope below to observe live water current ripple velocity along the aqueduct.',
      },
    },
  },
  tajmahal: {
    title: 'Taj Mahal Mausoleum Cutaway',
    subtitle: '1648 CE · Sculpted Makrana Marble Double Dome, Lotus Finial & Rippling Charbagh Pool',
    era: 'Mughal India',
    presets: [
      { id: 'overview', label: 'Charbagh Vista', position: [19, 11.5, 27], target: [0, 4.8, 1] },
      { id: 'split', label: 'Double-Dome Split', position: [21, 9.5, 4.5], target: [0, 5.2, 0] },
      { id: 'sanctum', label: 'Inner Cenotaphs', position: [9, 6.2, 11], target: [0, 3.1, 0] },
      { id: 'gardens', label: 'Reflecting Pool', position: [0, 4.5, 28], target: [0, 4.8, 0] },
    ],
    walkPortals: [
      {
        id: 'garden-walk',
        label: '1. Charbagh Gardens',
        position: [2.2, 1.4, 23.5],
        lookAt: [0, 5.2, 0],
        partId: 'gardens',
        maxCutaway: 0.08,
      },
      {
        id: 'plinth-steps',
        label: '2. Marble Plinth Portal',
        position: [0.0, 2.75, 10.6],
        lookAt: [0, 4.6, 0],
        partId: 'pishtaq',
        maxCutaway: 0.1,
      },
      {
        id: 'sanctum-interior',
        label: '3. Inside Cenotaph Sanctum',
        position: [1.6, 3.05, 3.1],
        lookAt: [0, 2.7, -0.4],
        partId: 'sanctum',
        minCutaway: 0.45,
      },
      {
        id: 'dome-cross-section',
        label: '4. Double-Dome Balcony',
        position: [10.8, 8.6, 2.2],
        lookAt: [0, 9.2, 0],
        partId: 'dome',
        minCutaway: 0.72,
      },
      {
        id: 'minaret-view',
        label: '5. Corner Minaret Deck',
        position: [-6.4, 2.95, 7.8],
        lookAt: [0, 6.4, 0],
        partId: 'minarets',
      },
    ],
    tourStops: [
      {
        id: 'charbagh',
        title: 'Charbagh Gardens & Rippling Pool',
        caption: 'Gliding above emerald lawns, wind-swaying cypress trees, and shimmering Yamuna reflecting water.',
        partId: 'gardens',
        tStart: 0.0,
        cutaway: 0,
      },
      {
        id: 'pishtaq',
        title: 'Pointed Pishtaq Portal & Red Sandstone',
        caption: 'Crossing the beveled Agra sandstone terrace and passing straight into the towering Pishtaq arch.',
        partId: 'pishtaq',
        tStart: 0.2,
        cutaway: 0,
      },
      {
        id: 'sanctum',
        title: 'Octagonal Jali Screen & Twin Cenotaphs',
        caption: 'Inside the luminous chamber beneath a gently swaying bronze lantern and carved marble screens.',
        partId: 'sanctum',
        tStart: 0.42,
        cutaway: 0.45,
      },
      {
        id: 'doubledome',
        title: 'Double-Shell Onion Dome Reveal',
        caption: 'Marble halves cleave smoothly apart to reveal the structural inner brick dome and gilded lotus spire.',
        partId: 'dome',
        tStart: 0.65,
        cutaway: 0.8,
      },
      {
        id: 'minarets',
        title: 'Four Outward-Leaning Minarets',
        caption: 'Rising past sculpted octagonal marble minarets built with a subtle outward seismic tilt.',
        partId: 'minarets',
        tStart: 0.85,
        cutaway: 0.15,
      },
    ],
    parts: {
      pishtaq: {
        id: 'pishtaq',
        name: 'Beveled Pishtaq Arches & Sandstone Terrace',
        era: '1648 CE',
        summary: 'Monumental pointed Mughal iwan archways, flanking double-tier niches, and chamfered corners sit on beveled Sikri sandstone.',
        engineeringNote: 'Walk straight through the open South Pishtaq archway or drag the Split slider to open the monument.',
      },
      dome: {
        id: 'dome',
        name: 'Double-Shell Onion Dome & Lotus Kalash',
        era: 'Makrana Marble',
        summary: 'A sculpted 56-segment marble onion dome topped by carved lotus petals and gilded kalash conceals an inner brick vault.',
        engineeringNote: 'Drag Monument Split past 50% to separate both halves cleanly and inspect the double-shell engineering.',
      },
      minarets: {
        id: 'minarets',
        name: 'Four Outward-Leaning Minarets',
        era: 'Seismic Design',
        summary: 'Four slender three-tiered marble towers with carved chhatri cupolas rise from the corners of the raised marble plinth.',
        engineeringNote: 'Each minaret leans ~2° outward deliberately so an earthquake collapse falls away from the mausoleum.',
      },
      sanctum: {
        id: 'sanctum',
        name: 'Jali Screen & Sculpted Cenotaphs',
        era: 'Pietra Dura',
        summary: 'Carved octagonal marble latticework surrounds sculpted lathe-profile cenotaphs beneath a swaying bronze sanctuary lamp.',
        engineeringNote: 'Open Monument Split or choose Walk Portal #3 to stand inside the central sanctuary.',
      },
      gardens: {
        id: 'gardens',
        name: 'Charbagh Gardens & Shimmering Pool',
        era: 'Paradise Symmetry',
        summary: 'Four-part Persian garden geometry with earth soil beds, grass turf, swaying cypresses, and rippling reflecting water.',
        engineeringNote: 'Use the Charbagh Gardens walk portal or 3D Virtual Tour to glide down the central water axis.',
      },
    },
  },
};

interface WalkInputState {
  forward: boolean;
  back: boolean;
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
}

export const Colosseum3DViewer: React.FC<{
  theme: 'futuristic' | 'ancient';
  userId?: string | null;
}> = ({ theme, userId }) => {
  const viewerContainerRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [monument, setMonument] = useState<MonumentId>('colosseum');
  const [splitStyle, setSplitStyle] = useState<SplitStyle>('axial');
  const [navMode, setNavMode] = useState<NavMode>('orbit');
  const [tourPlaying, setTourPlaying] = useState<boolean>(true);
  const [activeTourStopIdx, setActiveTourStopIdx] = useState<number>(0);
  const [cutaway, setCutaway] = useState<number>(0.18);
  const [velariumOpen, setVelariumOpen] = useState<number>(0.85);
  const [liftsDeployed, setLiftsDeployed] = useState<boolean>(false);
  const [aqueductSlope, setAqueductSlope] = useState<number>(1.2);
  const [lightingMode, setLightingMode] = useState<LightingMode>(
    theme === 'ancient' ? 'torchlight' : 'noon'
  );
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [selectedPart, setSelectedPart] = useState<PartMetadata>(
    MONUMENT_CONFIG.colosseum.parts.arcade
  );
  const [hoveredPartName, setHoveredPartName] = useState<string | null>(null);
  const [inspectedParts, setInspectedParts] = useState<Set<string>>(
    () => new Set<string>(['colosseum:arcade'])
  );
  const [dockExpanded, setDockExpanded] = useState<boolean>(true);
  const [detailsOpen, setDetailsOpen] = useState<boolean>(false);
  const [zenMode, setZenMode] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isCinemaFallback, setIsCinemaFallback] = useState<boolean>(false);
  const [xpAwarded, setXpAwarded] = useState<Set<MonumentId>>(() => new Set<MonumentId>());

  const liveParamsRef = useRef({
    monument,
    splitStyle,
    navMode,
    tourPlaying,
    cutaway,
    velariumOpen,
    liftsDeployed,
    aqueductSlope,
    lightingMode,
    autoRotate,
  });

  useEffect(() => {
    liveParamsRef.current = {
      monument,
      splitStyle,
      navMode,
      tourPlaying,
      cutaway,
      velariumOpen,
      liftsDeployed,
      aqueductSlope,
      lightingMode,
      autoRotate,
    };
  }, [
    monument,
    splitStyle,
    navMode,
    tourPlaying,
    cutaway,
    velariumOpen,
    liftsDeployed,
    aqueductSlope,
    lightingMode,
    autoRotate,
  ]);

  const toggleFullscreen = useCallback(async () => {
    const el = viewerContainerRef.current;
    if (!el) return;

    if (document.fullscreenElement === el) {
      try {
        await document.exitFullscreen();
      } catch {
        setIsCinemaFallback(false);
        setIsFullscreen(false);
      }
      return;
    }

    if (isCinemaFallback) {
      setIsCinemaFallback(false);
      setIsFullscreen(false);
      return;
    }

    if (typeof el.requestFullscreen === 'function') {
      try {
        await el.requestFullscreen();
        return;
      } catch {
        // Sandboxed iframe or browser blocked native Fullscreen API -> smooth CSS Cinema Fullscreen fallback
      }
    }
    setIsCinemaFallback(true);
    setIsFullscreen(true);
  }, [isCinemaFallback]);

  useEffect(() => {
    const onFsChange = () => {
      const active = Boolean(
        viewerContainerRef.current && document.fullscreenElement === viewerContainerRef.current
      );
      if (!active && !isCinemaFallback) {
        setIsFullscreen(false);
      } else if (active) {
        setIsFullscreen(true);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, [isCinemaFallback]);

  const cameraGoalRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(25, 14, 24),
    target: new THREE.Vector3(0, 2.5, 0),
  });

  const walkStateRef = useRef<{
    pos: THREE.Vector3;
    yaw: number;
    pitch: number;
    goalActive: boolean;
    goalPos: THREE.Vector3;
    goalYaw: number;
    goalPitch: number;
  }>({
    pos: new THREE.Vector3(18.2, 1.35, 0.95),
    yaw: Math.PI / 2,
    pitch: -0.04,
    goalActive: false,
    goalPos: new THREE.Vector3(18.2, 1.35, 0.95),
    goalYaw: Math.PI / 2,
    goalPitch: -0.04,
  });

  const walkInputRef = useRef<WalkInputState>({
    forward: false,
    back: false,
    left: false,
    right: false,
    up: false,
    down: false,
  });

  const tourStateRef = useRef<{
    progress: number;
    targetProgress: number | null;
    lastStopIdx: number;
  }>({
    progress: 0,
    targetProgress: null,
    lastStopIdx: -1,
  });

  const setWalkLookTarget = useCallback(
    (posTuple: [number, number, number], lookAtTuple: [number, number, number], snap = false) => {
      const dx = lookAtTuple[0] - posTuple[0];
      const dy = lookAtTuple[1] - posTuple[1];
      const dz = lookAtTuple[2] - posTuple[2];
      const horiz = Math.max(0.001, Math.hypot(dx, dz));
      const yaw = Math.atan2(-dx, -dz);
      const pitch = THREE.MathUtils.clamp(Math.atan2(dy, horiz), -1.15, 1.15);

      if (snap) {
        walkStateRef.current.pos.set(...posTuple);
        walkStateRef.current.yaw = yaw;
        walkStateRef.current.pitch = pitch;
        walkStateRef.current.goalActive = false;
      } else {
        walkStateRef.current.goalPos.set(...posTuple);
        walkStateRef.current.goalYaw = yaw;
        walkStateRef.current.goalPitch = pitch;
        walkStateRef.current.goalActive = true;
      }
    },
    []
  );

  const recordInspection = useCallback(
    (partKey: string) => {
      const uniqueKey = `${monument}:${partKey}`;
      setInspectedParts((prev) => {
        const next = new Set<string>(prev);
        next.add(uniqueKey);
        const countForMonument = (Array.from(next) as string[]).filter((k) =>
          k.startsWith(`${monument}:`)
        ).length;
        if (userId && countForMonument >= 3 && !xpAwarded.has(monument)) {
          setXpAwarded((done) => new Set<MonumentId>(done).add(monument));
          grantGrindOSXp({
            category: 'knowledge',
            baseXp: 90,
            label: `3D Architecture Mastery: ${MONUMENT_CONFIG[monument].title}`,
          }).catch(() => {});
        }
        return next;
      });
    },
    [monument, userId, xpAwarded]
  );

  const recordInspectionRef = useRef(recordInspection);
  useEffect(() => {
    recordInspectionRef.current = recordInspection;
  }, [recordInspection]);

  const syncTourStopFromLoopRef = useRef<(idx: number) => void>(() => {});
  useEffect(() => {
    syncTourStopFromLoopRef.current = (idx: number) => {
      const cfg = MONUMENT_CONFIG[monument];
      const stop = cfg.tourStops[idx];
      if (!stop) return;
      setActiveTourStopIdx(idx);
      const part = cfg.parts[stop.partId];
      if (part) {
        setSelectedPart(part);
        recordInspection(stop.partId);
      }
      if (stop.splitStyle) setSplitStyle(stop.splitStyle);
      if (typeof stop.cutaway === 'number') setCutaway(stop.cutaway);
      if (typeof stop.liftsDeployed === 'boolean') setLiftsDeployed(stop.liftsDeployed);
    };
  }, [monument, recordInspection]);

  const setSelectedPartFromLoopRef = useRef<(partId: string) => void>(() => {});
  useEffect(() => {
    setSelectedPartFromLoopRef.current = (partId: string) => {
      const part = MONUMENT_CONFIG[liveParamsRef.current.monument].parts[partId];
      if (part) {
        setSelectedPart(part);
        recordInspectionRef.current(partId);
      }
    };
  }, []);

  const handleSelectMonument = useCallback(
    (next: MonumentId) => {
      setMonument(next);
      setNavMode('orbit');
      setActiveTourStopIdx(0);
      tourStateRef.current = { progress: 0, targetProgress: null, lastStopIdx: -1 };
      const cfg = MONUMENT_CONFIG[next];
      const firstPart = Object.values(cfg.parts)[0];
      setSelectedPart(firstPart);
      const defaultPreset = cfg.presets[0];
      cameraGoalRef.current = {
        active: true,
        pos: new THREE.Vector3(...defaultPreset.position),
        target: new THREE.Vector3(...defaultPreset.target),
      };
      const defaultPortal = cfg.walkPortals[0];
      setWalkLookTarget(defaultPortal.position, defaultPortal.lookAt, true);
      if (next === 'tajmahal') {
        setCutaway(0.28);
      } else if (next === 'colosseum') {
        setCutaway(0.18);
      } else {
        setCutaway(0);
      }
    },
    [setWalkLookTarget]
  );

  const applyPreset = useCallback((preset: CameraPreset) => {
    setNavMode('orbit');
    cameraGoalRef.current = {
      active: true,
      pos: new THREE.Vector3(...preset.position),
      target: new THREE.Vector3(...preset.target),
    };
    if (preset.id === 'split') {
      setSplitStyle('axial');
      setCutaway(0.72);
    } else if (preset.id === 'hypogeum' || preset.id === 'sanctum') {
      setCutaway((prev) => Math.max(prev, 0.72));
      if (preset.id === 'hypogeum') setLiftsDeployed(true);
    } else if (preset.id === 'awning') {
      setVelariumOpen(1);
    }
  }, []);

  const handleTeleportPortal = useCallback(
    (portal: WalkPortal) => {
      setNavMode('walk');
      setAutoRotate(false);
      setWalkLookTarget(portal.position, portal.lookAt, false);
      const part = MONUMENT_CONFIG[monument].parts[portal.partId];
      if (part) {
        setSelectedPart(part);
        recordInspection(portal.partId);
      }
      if (typeof portal.minCutaway === 'number') {
        setCutaway((prev) => Math.max(prev, portal.minCutaway!));
      } else if (typeof portal.maxCutaway === 'number') {
        setCutaway((prev) => Math.min(prev, portal.maxCutaway!));
      }
      if (typeof portal.deployLifts === 'boolean') {
        setLiftsDeployed(portal.deployLifts);
      }
    },
    [monument, recordInspection, setWalkLookTarget]
  );

  const jumpToTourStop = useCallback(
    (idx: number) => {
      const stops = MONUMENT_CONFIG[monument].tourStops;
      const safeIdx = ((idx % stops.length) + stops.length) % stops.length;
      const stop = stops[safeIdx];
      tourStateRef.current.targetProgress = stop.tStart;
      tourStateRef.current.lastStopIdx = safeIdx;
      setActiveTourStopIdx(safeIdx);
      syncTourStopFromLoopRef.current(safeIdx);
    },
    [monument]
  );

  const handleSwitchNavMode = useCallback(
    (nextMode: NavMode) => {
      setNavMode(nextMode);
      if (nextMode === 'walk') {
        setAutoRotate(false);
        const firstPortal = MONUMENT_CONFIG[monument].walkPortals[0];
        setWalkLookTarget(firstPortal.position, firstPortal.lookAt, false);
        if (typeof firstPortal.maxCutaway === 'number') {
          setCutaway((prev) => Math.min(prev, firstPortal.maxCutaway!));
        }
      } else if (nextMode === 'tour') {
        setAutoRotate(false);
        setTourPlaying(true);
        tourStateRef.current = { progress: 0, targetProgress: 0, lastStopIdx: -1 };
        setActiveTourStopIdx(0);
        syncTourStopFromLoopRef.current(0);
      }
    },
    [monument, setWalkLookTarget]
  );

  // Keyboard shortcuts (F = Fullscreen, H = Zen HUD, Escape = exit Cinema fallback, WASD = Walk)
  useEffect(() => {
    const updateWalkKey = (code: string, isDown: boolean): boolean => {
      switch (code) {
        case 'KeyW':
        case 'ArrowUp':
          walkInputRef.current.forward = isDown;
          return true;
        case 'KeyS':
        case 'ArrowDown':
          walkInputRef.current.back = isDown;
          return true;
        case 'KeyA':
        case 'ArrowLeft':
          walkInputRef.current.left = isDown;
          return true;
        case 'KeyD':
        case 'ArrowRight':
          walkInputRef.current.right = isDown;
          return true;
        case 'KeyE':
        case 'Space':
          walkInputRef.current.up = isDown;
          return true;
        case 'KeyQ':
        case 'ShiftLeft':
        case 'ShiftRight':
          walkInputRef.current.down = isDown;
          return true;
        default:
          return false;
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'KeyF') {
        e.preventDefault();
        toggleFullscreen();
        return;
      }
      if (e.code === 'KeyH') {
        e.preventDefault();
        setZenMode((z) => !z);
        return;
      }
      if (e.code === 'Escape' && isCinemaFallback) {
        setIsCinemaFallback(false);
        setIsFullscreen(false);
        return;
      }

      if (liveParamsRef.current.navMode !== 'walk') return;
      if (updateWalkKey(e.code, true)) {
        e.preventDefault();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      updateWalkKey(e.code, false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [isCinemaFallback, toggleFullscreen]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    const gl = renderer.getContext();
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererString = debugInfo
      ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) || '')
      : '';
    const isSoftwareGl = /swiftshader|llvmpipe|software|mesa offscreen/i.test(rendererString);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const textures = createProceduralTextures(renderer.capabilities.getMaxAnisotropy());

    const scene = new THREE.Scene();
    const dayHorizonHex = new THREE.Color('#d8c6ab');
    const nightHorizonHex = new THREE.Color('#19120e');
    const currentHorizonColor = dayHorizonHex.clone();
    scene.background = currentHorizonColor;
    scene.fog = new THREE.Fog(currentHorizonColor.getHex(), 48, 155);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.22, 340);
    camera.position.set(25, 14, 24);
    camera.rotation.order = 'YXZ';

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.055;
    controls.minDistance = 4.0;
    controls.maxDistance = 62;
    controls.maxPolarAngle = Math.PI * 0.488;
    controls.target.set(0, 2.5, 0);

    const onControlStart = () => {
      cameraGoalRef.current.active = false;
    };
    controls.addEventListener('start', onControlStart);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // =========================================================
    // ATMOSPHERIC SKY DOME FOR HORIZON REFERENCE
    // =========================================================
    const skyUniforms = {
      uHorizonColor: { value: dayHorizonHex.clone() },
      uMidColor: { value: new THREE.Color('#7eb7e6') },
      uZenithColor: { value: new THREE.Color('#1e4f8a') },
      uSunDir: { value: new THREE.Vector3(24, 30, 18).normalize() },
      uSunColor: { value: new THREE.Color('#fff1c7') },
      uNightFactor: { value: 0.0 },
      uTime: { value: 0.0 },
    };

    const skyMat = track(
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: skyUniforms,
        vertexShader: `
          varying vec3 vWorldDir;
          void main() {
            vWorldDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uHorizonColor;
          uniform vec3 uMidColor;
          uniform vec3 uZenithColor;
          uniform vec3 uSunDir;
          uniform vec3 uSunColor;
          uniform float uNightFactor;
          uniform float uTime;
          varying vec3 vWorldDir;

          float hash(vec2 p) {
            return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
          }

          float noise(vec2 p) {
            vec2 i = floor(p);
            vec2 f = fract(p);
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
              mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
              u.y
            );
          }

          void main() {
            vec3 dir = normalize(vWorldDir);
            float h = clamp(dir.y, 0.0, 1.0);

            vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.24, h));
            col = mix(col, uZenithColor, smoothstep(0.22, 0.85, h));

            float horizonBand = exp(-abs(dir.y) * 14.0);
            col = mix(col, uHorizonColor * 1.06, horizonBand * 0.58);

            // Multi-octave soft drifting clouds
            if (dir.y > 0.02) {
              vec2 cloudUv = dir.xz / (dir.y + 0.24) * 1.35 + vec2(uTime * 0.008, uTime * 0.003);
              float n = noise(cloudUv) * 0.55 + noise(cloudUv * 2.3) * 0.3 + noise(cloudUv * 5.1) * 0.15;
              float cloud = smoothstep(0.46, 0.78, n);
              float cloudFade = smoothstep(0.02, 0.22, dir.y) * (1.0 - smoothstep(0.58, 0.95, dir.y));
              vec3 cloudTint = mix(vec3(0.99, 0.97, 0.93), vec3(0.20, 0.18, 0.24), uNightFactor);
              col = mix(col, cloudTint, cloud * cloudFade * 0.48);
            }

            // Sun / Moon disc + atmospheric corona glow
            float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
            float glow = pow(sunDot, 10.0) * 0.36 + pow(sunDot, 220.0) * 1.25;
            col += uSunColor * glow;

            // Subtle upper-sky twinkling stars in Night Torch mode
            if (uNightFactor > 0.08 && dir.y > 0.08) {
              vec2 grid = floor(dir.xz / max(dir.y + 0.3, 0.3) * 72.0);
              float s = hash(grid);
              if (s > 0.992) {
                float twinkle = 0.65 + 0.35 * sin(uTime * 2.4 + s * 45.0);
                col += vec3(0.96, 0.93, 0.86) * uNightFactor * twinkle * smoothstep(0.08, 0.35, dir.y);
              }
            }

            gl_FragColor = vec4(col, 1.0);
          }
        `,
      })
    );
    const skyDome = new THREE.Mesh(track(new THREE.SphereGeometry(210, 32, 24)), skyMat);
    scene.add(skyDome);

    // =========================================================
    // 3-POINT STUDIO SUN + TORCHLIGHT RIG
    // =========================================================
    const hemiLight = new THREE.HemisphereLight('#cce4ff', '#7d5b3b', 1.05);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight('#fff2d6', 2.65);
    dirLight.position.set(24, 30, 18);
    if (!isSoftwareGl) {
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.set(2048, 2048);
      dirLight.shadow.camera.near = 5;
      dirLight.shadow.camera.far = 95;
      const d = 28;
      dirLight.shadow.camera.left = -d;
      dirLight.shadow.camera.right = d;
      dirLight.shadow.camera.top = d;
      dirLight.shadow.camera.bottom = -d;
      dirLight.shadow.bias = -0.0004;
      dirLight.shadow.normalBias = 0.02;
    }
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight('#7cc0ff', 0.65);
    rimLight.position.set(-22, 14, -20);
    scene.add(rimLight);

    const torchLightA = new THREE.PointLight('#ff9a3c', 0, 42, 1.2);
    torchLightA.position.set(0, 4.2, 0);
    scene.add(torchLightA);

    const torchLightB = new THREE.PointLight('#ff7b29', 0, 32, 1.35);
    torchLightB.position.set(9.5, 4.6, -5.5);
    scene.add(torchLightB);

    // =========================================================
    // PHYSICALLY BASED ARCHITECTURAL & EARTHLY MATERIALS (WITH BUMP/NORMAL)
    // =========================================================
    const shaderTimeUniform = { value: 0 };
    const shaderVelariumUniform = { value: 0.85 };
    const shaderWaterSpeedUniform = { value: 1.0 };

    const earthDirtMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.earthDirt,
        bumpMap: textures.earthBump,
        bumpScale: 0.14,
        color: '#8f6c4a',
        roughness: 0.96,
        metalness: 0.02,
      })
    );
    const grassMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.grass,
        bumpMap: textures.earthBump,
        bumpScale: 0.08,
        color: '#6e9c4c',
        roughness: 0.9,
        metalness: 0.02,
      })
    );
    const redSandstoneMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.redSandstone,
        bumpMap: textures.stoneBump,
        bumpScale: 0.07,
        color: '#b85745',
        roughness: 0.82,
        metalness: 0.04,
      })
    );
    const whiteMarbleMat = track(
      new THREE.MeshPhysicalMaterial({
        map: textures.whiteMarble,
        bumpMap: textures.marbleBump,
        bumpScale: 0.035,
        color: '#faf6ef',
        roughness: 0.28,
        metalness: 0.06,
        clearcoat: 0.42,
        clearcoatRoughness: 0.24,
      })
    );
    const innerBrickMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.warmStone,
        bumpMap: textures.stoneBump,
        bumpScale: 0.09,
        color: '#b87654',
        roughness: 0.88,
        metalness: 0.03,
      })
    );
    const travertineMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.travertine,
        bumpMap: textures.stoneBump,
        bumpScale: 0.08,
        color: '#ebdac0',
        roughness: 0.72,
        metalness: 0.05,
      })
    );
    const warmStoneMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.warmStone,
        bumpMap: textures.stoneBump,
        bumpScale: 0.08,
        color: '#ccb28c',
        roughness: 0.8,
        metalness: 0.04,
      })
    );
    const darkMarbleMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.marbleSteps,
        bumpMap: textures.marbleBump,
        bumpScale: 0.04,
        color: '#8d7a64',
        roughness: 0.6,
        metalness: 0.1,
      })
    );
    const marbleStepsMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.marbleSteps,
        bumpMap: textures.marbleBump,
        bumpScale: 0.05,
        color: '#efe3cb',
        roughness: 0.56,
        metalness: 0.08,
      })
    );
    const sandMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.sand,
        bumpMap: textures.sandBump,
        bumpScale: 0.09,
        color: '#efd199',
        roughness: 0.94,
        metalness: 0.02,
      })
    );
    const cedarMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.wood,
        bumpMap: textures.woodBump,
        bumpScale: 0.07,
        color: '#9c683f',
        roughness: 0.8,
        metalness: 0.05,
      })
    );
    // Cloth Linen Material with dynamic GLSL wind billow animation & fabric sheen
    const linenMat = track(
      new THREE.MeshPhysicalMaterial({
        color: '#f4ead2',
        roughness: 0.84,
        metalness: 0.02,
        sheen: 0.9,
        sheenRoughness: 0.65,
        sheenColor: new THREE.Color('#fff9ea'),
        side: THREE.DoubleSide,
      })
    );
    linenMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = shaderTimeUniform;
      shader.uniforms.uVelarium = shaderVelariumUniform;
      shader.vertexShader =
        `uniform float uTime;\nuniform float uVelarium;\n` + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float distFromEdge = length(position.xz);
        float windRipple = sin(distFromEdge * 1.45 - uTime * 2.4 + position.x * 0.55) * 0.14
                         + cos(position.z * 0.85 + uTime * 1.8) * 0.08;
        float sag = sin(clamp((distFromEdge - 6.8) / 4.4, 0.0, 1.0) * 3.14159) * -0.22;
        transformed.y += (sag + windRipple * uVelarium);
        `
      );
    };

    const ropeMat = track(
      new THREE.MeshStandardMaterial({
        color: '#8f724d',
        roughness: 0.9,
        metalness: 0.06,
      })
    );
    const bronzeMat = track(
      new THREE.MeshStandardMaterial({
        color: '#d4923e',
        roughness: 0.3,
        metalness: 0.88,
      })
    );
    const goldMat = track(
      new THREE.MeshPhysicalMaterial({
        color: '#f5c249',
        roughness: 0.2,
        metalness: 0.94,
        clearcoat: 0.55,
        clearcoatRoughness: 0.16,
        emissive: '#4d3200',
        emissiveIntensity: 0.22,
      })
    );

    // Animated Rippling Water Material (Normal map + vertex surface waves via onBeforeCompile)
    const waterMat = track(
      new THREE.MeshPhysicalMaterial({
        map: textures.water,
        normalMap: textures.waterNormal,
        normalScale: new THREE.Vector2(0.85, 0.85),
        color: '#2cb3df',
        roughness: 0.14,
        metalness: 0.28,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        emissive: '#084760',
        emissiveIntensity: 0.24,
      })
    );
    waterMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = shaderTimeUniform;
      shader.uniforms.uSpeed = shaderWaterSpeedUniform;
      shader.vertexShader =
        `uniform float uTime;\nuniform float uSpeed;\n` + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float wave = sin(position.x * 1.4 + uTime * 2.2 * uSpeed) * 0.028
                   + cos(position.z * 1.8 - uTime * 1.7 * uSpeed) * 0.022;
        transformed.y += wave;
        `
      );
    };

    const foliageMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.grass,
        color: '#4c7936',
        roughness: 0.86,
        metalness: 0.02,
      })
    );
    const rockMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.warmStone,
        bumpMap: textures.earthBump,
        bumpScale: 0.12,
        color: '#8c7b6a',
        roughness: 0.92,
        metalness: 0.04,
      })
    );

    // =========================================================
    // NATURAL EARTHLY TERRAIN, MULTI-LOBE TREES & BOULDER CLUSTERS
    // =========================================================
    const terrainGeo = track(new THREE.PlaneGeometry(240, 240, 72, 72));
    terrainGeo.rotateX(-Math.PI / 2);
    const tPos = terrainGeo.attributes.position;
    for (let i = 0; i < tPos.count; i++) {
      const vx = tPos.getX(i);
      const vz = tPos.getZ(i);
      const dist = Math.hypot(vx, vz);
      const hillBlend = THREE.MathUtils.smoothstep(dist, 24, 95);
      const undulation =
        (Math.sin(vx * 0.065) * Math.cos(vz * 0.058) * 3.8 +
          Math.sin(vx * 0.14 + vz * 0.11) * 1.4) *
        hillBlend;
      tPos.setY(i, Math.max(-0.08, undulation - 0.03));
    }
    terrainGeo.computeVertexNormals();
    const earthTerrain = new THREE.Mesh(terrainGeo, earthDirtMat);
    earthTerrain.receiveShadow = !isSoftwareGl;
    scene.add(earthTerrain);

    const contactShadowMat = track(
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    const contactShadowPlane = new THREE.Mesh(
      track(new THREE.PlaneGeometry(36, 30)),
      contactShadowMat
    );
    contactShadowPlane.rotation.x = -Math.PI / 2;
    contactShadowPlane.position.y = 0.015;
    scene.add(contactShadowPlane);

    const outerGrassPatchGeo = track(new THREE.RingGeometry(17.5, 42, 48, 4));
    outerGrassPatchGeo.rotateX(-Math.PI / 2);
    const outerGrassRing = new THREE.Mesh(outerGrassPatchGeo, grassMat);
    outerGrassRing.position.y = -0.005;
    outerGrassRing.receiveShadow = !isSoftwareGl;
    scene.add(outerGrassRing);

    // Sculpted weathered boulder clusters (Icosahedron with organic displacement look)
    const rockCount = 48;
    const rockInstGeo = track(new THREE.IcosahedronGeometry(0.8, 1));
    const rPos = rockInstGeo.attributes.position;
    for (let i = 0; i < rPos.count; i++) {
      const rx = rPos.getX(i);
      const ry = rPos.getY(i);
      const rz = rPos.getZ(i);
      const disp = 1 + Math.sin(rx * 4.2 + ry * 3.1) * 0.18 + Math.cos(rz * 5.0) * 0.12;
      rPos.setXYZ(i, rx * disp, ry * disp, rz * disp);
    }
    rockInstGeo.computeVertexNormals();
    const rockInstances = new THREE.InstancedMesh(rockInstGeo, rockMat, rockCount);
    rockInstances.castShadow = !isSoftwareGl;
    rockInstances.receiveShadow = !isSoftwareGl;
    const _dummy = new THREE.Object3D();
    const _tint = new THREE.Color();

    for (let i = 0; i < rockCount; i++) {
      const ang = (i / rockCount) * Math.PI * 2 + (i % 3) * 0.14;
      const rad = 21 + ((i * 19) % 44);
      const px = Math.cos(ang) * rad;
      const pz = Math.sin(ang) * rad;
      const hillY =
        THREE.MathUtils.smoothstep(rad, 24, 95) *
        (Math.sin(px * 0.065) * Math.cos(pz * 0.058) * 3.8);
      _dummy.position.set(px, Math.max(0, hillY) + 0.14, pz);
      _dummy.rotation.set(i * 0.7, i * 1.3, 0);
      const sx = 0.55 + ((i * 7) % 10) * 0.11;
      const sy = 0.36 + ((i * 5) % 8) * 0.07;
      _dummy.scale.set(sx, sy, sx * 0.85);
      _dummy.updateMatrix();
      rockInstances.setMatrixAt(i, _dummy.matrix);
      _tint.setHSL(0.08, 0.16, 0.45 + ((i * 11) % 20) * 0.015);
      rockInstances.setColorAt(i, _tint);
    }
    rockInstances.computeBoundingSphere();
    scene.add(rockInstances);

    // Multi-Lobe Composite Mediterranean Trees (Trunk + 3 overlapping canopy spheres/ellipsoids)
    const treeCount = 42;
    const treeTransforms: Array<{ px: number; pz: number; groundY: number; scale: number; ang: number }> = [];
    const trunkInstances = new THREE.InstancedMesh(
      track(new THREE.CylinderGeometry(0.14, 0.26, 2.5, 8)),
      cedarMat,
      treeCount
    );
    const canopyLower = new THREE.InstancedMesh(
      track(new THREE.DodecahedronGeometry(1.15, 1)),
      foliageMat,
      treeCount
    );
    const canopyMid = new THREE.InstancedMesh(
      track(new THREE.DodecahedronGeometry(0.95, 1)),
      foliageMat,
      treeCount
    );
    const canopyCrown = new THREE.InstancedMesh(
      track(new THREE.DodecahedronGeometry(0.7, 1)),
      foliageMat,
      treeCount
    );
    [trunkInstances, canopyLower, canopyMid, canopyCrown].forEach((inst) => {
      inst.castShadow = !isSoftwareGl;
      inst.receiveShadow = !isSoftwareGl;
    });

    for (let i = 0; i < treeCount; i++) {
      const ang = ((i + 0.4) / treeCount) * Math.PI * 2;
      const rad = 26 + ((i * 23) % 42);
      const px = Math.cos(ang) * rad;
      const pz = Math.sin(ang) * rad;
      const hillY =
        THREE.MathUtils.smoothstep(rad, 24, 95) *
        (Math.sin(px * 0.065) * Math.cos(pz * 0.058) * 3.8);
      const groundY = Math.max(0, hillY);
      const scale = 0.82 + ((i * 13) % 10) * 0.065;
      treeTransforms.push({ px, pz, groundY, scale, ang });

      _dummy.position.set(px, groundY + 1.15 * scale, pz);
      _dummy.rotation.set(0, ang, 0);
      _dummy.scale.set(scale, scale, scale);
      _dummy.updateMatrix();
      trunkInstances.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(px, groundY + 2.55 * scale, pz);
      _dummy.scale.set(scale * 1.15, scale * 0.8, scale * 1.15);
      _dummy.updateMatrix();
      canopyLower.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(px + Math.cos(ang) * 0.25 * scale, groundY + 3.45 * scale, pz);
      _dummy.scale.set(scale * 1.0, scale * 0.88, scale * 1.0);
      _dummy.updateMatrix();
      canopyMid.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(px, groundY + 4.3 * scale, pz);
      _dummy.scale.set(scale * 0.8, scale * 1.05, scale * 0.8);
      _dummy.updateMatrix();
      canopyCrown.setMatrixAt(i, _dummy.matrix);

      _tint.setHSL(0.27, 0.36, 0.27 + ((i * 7) % 15) * 0.014);
      canopyLower.setColorAt(i, _tint);
      canopyMid.setColorAt(i, _tint);
      canopyCrown.setColorAt(i, _tint);
    }
    [trunkInstances, canopyLower, canopyMid, canopyCrown].forEach((m) => m.computeBoundingSphere());
    scene.add(trunkInstances, canopyLower, canopyMid, canopyCrown);

    // =========================================================
    // AMBIENT FLOATING DUST MOTES / NIGHT EMBER PARTICLES
    // =========================================================
    const particleCount = 240;
    const pPositions = new Float32Array(particleCount * 3);
    const pSeeds = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      const ang = (i * 2.39996) % (Math.PI * 2);
      const rad = 2 + ((i * 17.3) % 24);
      pPositions[i * 3] = Math.cos(ang) * rad;
      pPositions[i * 3 + 1] = 0.7 + ((i * 7.1) % 13.5);
      pPositions[i * 3 + 2] = Math.sin(ang) * rad;
      pSeeds[i] = i * 0.618;
    }
    const particleGeo = track(new THREE.BufferGeometry());
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const particleMat = track(
      new THREE.PointsMaterial({
        color: '#ffe3a3',
        size: 0.14,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      })
    );
    const ambientParticles = new THREE.Points(particleGeo, particleMat);
    scene.add(ambientParticles);

    // Animated Torch Brazier Helper (Bronze bowl + animated glowing flame cone)
    const flameCones: THREE.Mesh[] = [];
    const brazierBowlGeo = track(new THREE.CylinderGeometry(0.28, 0.14, 0.26, 10));
    const brazierStandGeo = track(new THREE.CylinderGeometry(0.08, 0.14, 0.9, 8));
    const flameGeo = track(new THREE.ConeGeometry(0.16, 0.55, 8));
    const flameMat = track(
      new THREE.MeshBasicMaterial({
        color: '#ff9c38',
        transparent: true,
        opacity: 0.92,
      })
    );
    const addBrazier = (parent: THREE.Object3D, x: number, y: number, z: number) => {
      const stand = new THREE.Mesh(brazierStandGeo, bronzeMat);
      stand.position.set(x, y + 0.45, z);
      const bowl = new THREE.Mesh(brazierBowlGeo, bronzeMat);
      bowl.position.set(x, y + 0.96, z);
      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.set(x, y + 1.26, z);
      parent.add(stand, bowl, flame);
      flameCones.push(flame);
    };

    const tagPart = (obj: THREE.Object3D, partId: string) => {
      obj.userData.partId = partId;
      obj.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.userData.partId = partId;
          child.castShadow = !isSoftwareGl;
          child.receiveShadow = !isSoftwareGl;
        }
      });
    };

    // Beveled Half-Ring Extrusion Helper (anti-blocky stepped tiers!)
    const createHalfRingGeo = (
      innerR: number,
      outerR: number,
      height: number,
      startAngle: number,
      endAngle: number,
      bevel = true
    ) => {
      const shape = new THREE.Shape();
      shape.absarc(0, 0, outerR, startAngle, endAngle, false);
      shape.lineTo(Math.cos(endAngle) * innerR, Math.sin(endAngle) * innerR);
      shape.absarc(0, 0, innerR, endAngle, startAngle, true);
      shape.closePath();

      const geo = track(
        new THREE.ExtrudeGeometry(shape, {
          depth: height,
          bevelEnabled: bevel,
          bevelThickness: bevel ? 0.035 : 0,
          bevelSize: bevel ? 0.03 : 0,
          bevelSegments: bevel ? 2 : 1,
          curveSegments: 28,
        })
      );
      geo.rotateX(Math.PI / 2);
      return geo;
    };

    // Beveled Roman Arch Bay Helper
    const createArchBayGeo = (
      bayWidth: number,
      bayHeight: number,
      archRadius: number,
      archSpringY: number,
      depth: number,
      bevel = true
    ) => {
      const hw = bayWidth * 0.5;
      const shape = new THREE.Shape();
      shape.moveTo(-hw, 0);
      shape.lineTo(-archRadius, 0);
      shape.lineTo(-archRadius, archSpringY);
      shape.absarc(0, archSpringY, archRadius, Math.PI, 0, true);
      shape.lineTo(archRadius, 0);
      shape.lineTo(hw, 0);
      shape.lineTo(hw, bayHeight);
      shape.lineTo(-hw, bayHeight);
      shape.closePath();

      const geo = track(
        new THREE.ExtrudeGeometry(shape, {
          depth,
          bevelEnabled: bevel,
          bevelThickness: bevel ? 0.035 : 0,
          bevelSize: bevel ? 0.025 : 0,
          bevelSegments: bevel ? 2 : 1,
          curveSegments: 18,
        })
      );
      geo.translate(0, 0, -depth * 0.5);
      return geo;
    };

    // Beveled Pointed Mughal Iwan Pishtaq Arch Helper
    const createPointedArchWallGeo = (
      wallWidth: number,
      wallHeight: number,
      archHalfW: number,
      archSpringY: number,
      archApexY: number,
      depth: number
    ) => {
      const hw = wallWidth * 0.5;
      const shape = new THREE.Shape();
      shape.moveTo(-hw, 0);
      shape.lineTo(-archHalfW, 0);
      shape.lineTo(-archHalfW, archSpringY);
      shape.quadraticCurveTo(-archHalfW * 0.45, archApexY * 0.92, 0, archApexY);
      shape.quadraticCurveTo(archHalfW * 0.45, archApexY * 0.92, archHalfW, archSpringY);
      shape.lineTo(archHalfW, 0);
      shape.lineTo(hw, 0);
      shape.lineTo(hw, wallHeight);
      shape.lineTo(-hw, wallHeight);
      shape.closePath();

      const geo = track(
        new THREE.ExtrudeGeometry(shape, {
          depth,
          bevelEnabled: true,
          bevelThickness: 0.04,
          bevelSize: 0.03,
          bevelSegments: 2,
          curveSegments: 20,
        })
      );
      geo.translate(0, 0, -depth * 0.5);
      return geo;
    };

    // =========================================================
    // MONUMENT 1: COLOSSEUM GROUP (SCULPTED, SPLITTABLE & WALKABLE)
    // =========================================================
    const colosseumGroup = new THREE.Group();
    scene.add(colosseumGroup);

    const ELLIPSE_X = 1.22;
    const ELLIPSE_Z = 0.96;

    // Circular Travertine & Cobblestone Apron around outer arcade (instead of sharp rectangle)
    const travertineApronGeo = track(new THREE.CylinderGeometry(13.8, 14.3, 0.14, 48));
    travertineApronGeo.scale(ELLIPSE_X, 1, ELLIPSE_Z);
    const travertineApron = new THREE.Mesh(travertineApronGeo, warmStoneMat);
    travertineApron.position.y = 0.06;
    travertineApron.receiveShadow = !isSoftwareGl;
    colosseumGroup.add(travertineApron);

    // Authentic Ancient Roman Urban Context (basalt Via Sacra/Triumphalis, Meta Sudans,
    // Triumphal Arch, opus testaceum tabernae, terracotta insulae, umbrella pines & cypresses)
    const romanContext = buildAncientRomanContext();
    colosseumGroup.add(romanContext.group);

    // Torch braziers flanking the East approach & arena rim
    addBrazier(colosseumGroup, 15.8, 0.08, -1.35);
    addBrazier(colosseumGroup, 15.8, 0.08, 2.85);

    const colHypogeumGroup = new THREE.Group();
    colosseumGroup.add(colHypogeumGroup);

    const colArcadeNorth = new THREE.Group();
    const colArcadeSouth = new THREE.Group();
    const colCaveaNorth = new THREE.Group();
    const colCaveaSouth = new THREE.Group();
    const colArenaNorth = new THREE.Group();
    const colArenaSouth = new THREE.Group();
    const colVelariumNorth = new THREE.Group();
    const colVelariumSouth = new THREE.Group();

    colosseumGroup.add(
      colArenaNorth,
      colArenaSouth,
      colCaveaNorth,
      colCaveaSouth,
      colArcadeNorth,
      colArcadeSouth,
      colVelariumNorth,
      colVelariumSouth
    );

    const hypFloor = new THREE.Mesh(
      track(new THREE.CylinderGeometry(6.8, 6.8, 0.24, 44)),
      darkMarbleMat
    );
    hypFloor.scale.set(ELLIPSE_X, 1, ELLIPSE_Z);
    hypFloor.position.y = 0.12;
    colHypogeumGroup.add(hypFloor);

    // Arched subterranean hypogeum corridor walls (curved openings instead of plain boxes!)
    const hypArchWallGeo = createArchBayGeo(1.12, 1.38, 0.34, 0.72, 0.24, true);
    for (let ring = 0; ring < 2; ring++) {
      const r = ring === 0 ? 2.65 : 4.85;
      const segs = ring === 0 ? 12 : 20;
      for (let i = 0; i < segs; i++) {
        if (i % 3 === 0) continue;
        const a = (i / segs) * Math.PI * 2;
        const w = new THREE.Mesh(hypArchWallGeo, warmStoneMat);
        w.position.set(Math.cos(a) * r * ELLIPSE_X, 0.24, Math.sin(a) * r * ELLIPSE_Z);
        w.rotation.y = -a + Math.PI / 2;
        colHypogeumGroup.add(w);
      }
    }
    addBrazier(colHypogeumGroup, 0, 0.24, 0);

    const arenaRetainingGeo = createHalfRingGeo(6.55, 6.88, 1.55, 0, Math.PI * 2);
    const arenaRetaining = new THREE.Mesh(arenaRetainingGeo, warmStoneMat);
    arenaRetaining.scale.set(ELLIPSE_X, 1, ELLIPSE_Z);
    arenaRetaining.position.y = 1.68;
    colHypogeumGroup.add(arenaRetaining);

    const liftCoords: Array<[number, number]> = [
      [2.8 * ELLIPSE_X, -2.0 * ELLIPSE_Z],
      [-2.8 * ELLIPSE_X, -2.0 * ELLIPSE_Z],
      [2.8 * ELLIPSE_X, 2.0 * ELLIPSE_Z],
      [-2.8 * ELLIPSE_X, 2.0 * ELLIPSE_Z],
    ];
    const liftCages: THREE.Group[] = [];
    const capstanRotors: THREE.Group[] = [];
    const counterweightBlocks: THREE.Mesh[] = [];
    const liftCables: THREE.Mesh[] = [];

    const cageFloorGeo = track(new THREE.CylinderGeometry(0.68, 0.68, 0.14, 8));
    const cagePostGeo = track(new THREE.CylinderGeometry(0.04, 0.045, 0.95, 8));
    const cageCapGeo = track(new THREE.CylinderGeometry(0.72, 0.72, 0.1, 8));
    const guideRailGeo = track(new THREE.CylinderGeometry(0.045, 0.055, 1.65, 8));
    const capstanDrumGeo = track(new THREE.CylinderGeometry(0.18, 0.22, 0.72, 10));
    const capstanBarGeo = track(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6));
    capstanBarGeo.rotateZ(Math.PI / 2);
    const counterweightGeo = track(new THREE.DodecahedronGeometry(0.22, 0));
    const liftCableGeo = track(new THREE.CylinderGeometry(0.016, 0.016, 1.0, 6));

    liftCoords.forEach(([lx, lz]) => {
      const gPostL = new THREE.Mesh(guideRailGeo, cedarMat);
      gPostL.position.set(lx - 0.56, 0.95, lz);
      const gPostR = new THREE.Mesh(guideRailGeo, cedarMat);
      gPostR.position.set(lx + 0.56, 0.95, lz);
      colHypogeumGroup.add(gPostL, gPostR);

      // Rotating bronze-bound wooden Capstan Winch beside each elevator shaft
      const capstan = new THREE.Group();
      capstan.position.set(lx + 0.96, 0.56, lz);
      const drum = new THREE.Mesh(capstanDrumGeo, cedarMat);
      const collar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.21, 0.21, 0.09, 10)), bronzeMat);
      collar.position.y = 0.28;
      const barA = new THREE.Mesh(capstanBarGeo, cedarMat);
      barA.position.y = 0.28;
      const barB = new THREE.Mesh(capstanBarGeo, cedarMat);
      barB.position.y = 0.28;
      barB.rotation.y = Math.PI / 2;
      capstan.add(drum, collar, barA, barB);
      colHypogeumGroup.add(capstan);
      capstanRotors.push(capstan);

      // Descending counterweight stone & vertical tension cable
      const cw = new THREE.Mesh(counterweightGeo, warmStoneMat);
      cw.position.set(lx + 0.68, 1.42, lz);
      colHypogeumGroup.add(cw);
      counterweightBlocks.push(cw);

      const cable = new THREE.Mesh(liftCableGeo, ropeMat);
      cable.position.set(lx, 1.25, lz);
      colHypogeumGroup.add(cable);
      liftCables.push(cable);

      const cageGroup = new THREE.Group();
      cageGroup.position.set(lx, 0.52, lz);
      const cBase = new THREE.Mesh(cageFloorGeo, cedarMat);
      const cCap = new THREE.Mesh(cageCapGeo, bronzeMat);
      cCap.position.y = 0.92;
      cageGroup.add(cBase, cCap);

      const postOffsets: Array<[number, number]> = [
        [-0.4, -0.4],
        [0.4, -0.4],
        [-0.4, 0.4],
        [0.4, 0.4],
      ];
      postOffsets.forEach(([px, pz]) => {
        const post = new THREE.Mesh(cagePostGeo, bronzeMat);
        post.position.set(px, 0.46, pz);
        cageGroup.add(post);
      });

      cageGroup.userData.isInteractiveLift = true;
      colHypogeumGroup.add(cageGroup);
      liftCages.push(cageGroup);
    });
    tagPart(colHypogeumGroup, 'hypogeum');

    // Arena Deck North & South Halves + Interactive Hinged Trapdoors
    const deckHalfWoodN = createHalfRingGeo(0.02, 6.62, 0.24, Math.PI, Math.PI * 2, false);
    const deckHalfWoodS = createHalfRingGeo(0.02, 6.62, 0.24, 0, Math.PI, false);
    const deckHalfSandN = createHalfRingGeo(0.02, 6.48, 0.12, Math.PI, Math.PI * 2, false);
    const deckHalfSandS = createHalfRingGeo(0.02, 6.48, 0.12, 0, Math.PI, false);

    const woodNMesh = new THREE.Mesh(deckHalfWoodN, cedarMat);
    woodNMesh.scale.set(ELLIPSE_X, 1, ELLIPSE_Z);
    woodNMesh.position.y = 1.72;
    const sandNMesh = new THREE.Mesh(deckHalfSandN, sandMat);
    sandNMesh.scale.set(ELLIPSE_X, 1, ELLIPSE_Z);
    sandNMesh.position.y = 1.84;
    colArenaNorth.add(woodNMesh, sandNMesh);

    const woodSMesh = new THREE.Mesh(deckHalfWoodS, cedarMat);
    woodSMesh.scale.set(ELLIPSE_X, 1, ELLIPSE_Z);
    woodSMesh.position.y = 1.72;
    const sandSMesh = new THREE.Mesh(deckHalfSandS, sandMat);
    sandSMesh.scale.set(ELLIPSE_X, 1, ELLIPSE_Z);
    sandSMesh.position.y = 1.84;
    colArenaSouth.add(woodSMesh, sandSMesh);

    const trapdoorHinges: THREE.Group[] = [];
    const trapFrameGeo = track(new THREE.BoxGeometry(1.24, 0.16, 1.24));
    const trapDoorLeafGeo = track(new THREE.BoxGeometry(1.06, 0.14, 1.06));
    const trapRimGeo = track(new THREE.CylinderGeometry(0.045, 0.045, 1.08, 8));
    trapRimGeo.rotateZ(Math.PI / 2);

    liftCoords.forEach(([lx, lz]) => {
      const targetParent = lz < 0 ? colArenaNorth : colArenaSouth;
      const wellFrame = new THREE.Mesh(trapFrameGeo, bronzeMat);
      wellFrame.position.set(lx, 1.8, lz);
      targetParent.add(wellFrame);

      const hinge = new THREE.Group();
      hinge.position.set(lx, 1.87, lz - 0.53);
      const leaf = new THREE.Mesh(trapDoorLeafGeo, sandMat);
      leaf.position.set(0, 0, 0.53);
      const rim = new THREE.Mesh(trapRimGeo, bronzeMat);
      rim.position.set(0, 0.06, 1.02);
      hinge.add(leaf, rim);
      targetParent.add(hinge);
      trapdoorHinges.push(hinge);
    });

    tagPart(colArenaNorth, 'arena');
    tagPart(colArenaSouth, 'arena');
    trapdoorHinges.forEach((h) => h.traverse((c) => (c.userData.isInteractiveLift = true)));
    liftCages.forEach((c) => c.traverse((m) => (m.userData.isInteractiveLift = true)));

    // Stepped Cavea Seating Halves + Imperial Box
    const caveaSpecs = [
      { inner: 6.72, outer: 7.55, h: 0.95, y: 1.8, mat: marbleStepsMat },
      { inner: 7.5, outer: 8.45, h: 1.05, y: 2.65, mat: travertineMat },
      { inner: 8.4, outer: 9.35, h: 1.15, y: 3.55, mat: marbleStepsMat },
      { inner: 9.3, outer: 10.25, h: 1.25, y: 4.5, mat: warmStoneMat },
      { inner: 10.2, outer: 11.05, h: 1.35, y: 5.55, mat: marbleStepsMat },
    ];
    caveaSpecs.forEach((tier) => {
      const geoN = createHalfRingGeo(tier.inner, tier.outer, tier.h, Math.PI, Math.PI * 2, true);
      const meshN = new THREE.Mesh(geoN, tier.mat);
      meshN.scale.set(ELLIPSE_X, 1, ELLIPSE_Z);
      meshN.position.y = tier.y + tier.h;
      colCaveaNorth.add(meshN);

      const geoS = createHalfRingGeo(tier.inner, tier.outer, tier.h, 0, Math.PI, true);
      const meshS = new THREE.Mesh(geoS, tier.mat);
      meshS.scale.set(ELLIPSE_X, 1, ELLIPSE_Z);
      meshS.position.y = tier.y + tier.h;
      colCaveaSouth.add(meshS);
    });

    const pulvinarBase = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.5, 1.65, 0.9, 8)),
      marbleStepsMat
    );
    pulvinarBase.position.set(0, 3.25, -7.85);
    const pulvinarCanopy = new THREE.Mesh(track(new THREE.CylinderGeometry(1.7, 1.85, 0.24, 8)), goldMat);
    pulvinarCanopy.position.set(0, 4.95, -7.85);
    const pColGeo = track(new THREE.CylinderGeometry(0.11, 0.13, 1.65, 12));
    [-1.15, 1.15].forEach((px) => {
      const pc = new THREE.Mesh(pColGeo, travertineMat);
      pc.position.set(px, 4.1, -7.25);
      colCaveaNorth.add(pc);
    });
    colCaveaNorth.add(pulvinarBase, pulvinarCanopy);

    tagPart(colCaveaNorth, 'cavea');
    tagPart(colCaveaSouth, 'cavea');

    // Outer Travertine Arched Arcade with Lathe Capitals, Keystones & Beveled Cornices
    const outerPiers = 36;
    const groundArchGeo = createArchBayGeo(2.14, 2.08, 0.64, 1.24, 0.72, true);
    const upperArchGeo = createArchBayGeo(2.14, 2.04, 0.56, 1.2, 0.68, true);
    const corniceGeo = track(new THREE.BoxGeometry(2.24, 0.16, 0.88));
    const keystoneGeo = track(new THREE.BoxGeometry(0.22, 0.34, 0.78));

    // LatheGeometry Classical Column with Plinth, Shaft, Astragal Neck & Capital
    const engagedColGeo = track(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.0, 0.0),
          new THREE.Vector2(0.19, 0.0),
          new THREE.Vector2(0.19, 0.14),
          new THREE.Vector2(0.14, 0.22),
          new THREE.Vector2(0.125, 1.65),
          new THREE.Vector2(0.16, 1.78),
          new THREE.Vector2(0.2, 1.88),
          new THREE.Vector2(0.2, 1.96),
          new THREE.Vector2(0.0, 1.96),
        ],
        12
      )
    );
    const atticWallGeo = track(new THREE.BoxGeometry(2.14, 1.48, 0.56));
    const shieldGeo = track(new THREE.CylinderGeometry(0.24, 0.24, 0.09, 16));
    shieldGeo.rotateX(Math.PI / 2);
    const archStatueGeo = track(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0, 0),
          new THREE.Vector2(0.22, 0),
          new THREE.Vector2(0.18, 0.22),
          new THREE.Vector2(0.2, 0.85),
          new THREE.Vector2(0.14, 1.0),
          new THREE.Vector2(0.12, 1.22),
          new THREE.Vector2(0, 1.26),
        ],
        10
      )
    );
    const innerVaultGeo = createArchBayGeo(1.88, 2.15, 0.58, 1.28, 0.64, true);
    const vaultCeilingGeo = track(new THREE.BoxGeometry(1.9, 0.24, 1.85));

    const facadeSlices: THREE.Group[] = [];
    for (let i = 0; i < outerPiers; i++) {
      const theta = ((i + 0.5) / outerPiers) * Math.PI * 2;
      const isNorth = Math.sin(theta) < 0;

      const sliceGroup = new THREE.Group();
      sliceGroup.position.set(Math.cos(theta) * 11.45 * ELLIPSE_X, 0, Math.sin(theta) * 11.45 * ELLIPSE_Z);
      sliceGroup.rotation.y = -theta + Math.PI / 2;

      const gArch = new THREE.Mesh(groundArchGeo, travertineMat);
      const gKey = new THREE.Mesh(keystoneGeo, marbleStepsMat);
      gKey.position.set(0, 1.85, 0.02);
      const gCornice = new THREE.Mesh(corniceGeo, warmStoneMat);
      gCornice.position.set(0, 2.06, 0.04);
      const colL = new THREE.Mesh(engagedColGeo, travertineMat);
      colL.position.set(-0.92, 0, 0.38);
      const colR = new THREE.Mesh(engagedColGeo, travertineMat);
      colR.position.set(0.92, 0, 0.38);
      sliceGroup.add(gArch, gKey, gCornice, colL, colR);

      const innerVault = new THREE.Mesh(innerVaultGeo, warmStoneMat);
      innerVault.position.set(0, 0, -1.68);
      const corridorRoof = new THREE.Mesh(vaultCeilingGeo, warmStoneMat);
      corridorRoof.position.set(0, 2.05, -0.84);
      sliceGroup.add(innerVault, corridorRoof);

      for (let story = 1; story <= 2; story++) {
        const yBase = story * 2.12;
        const arch = new THREE.Mesh(upperArchGeo, travertineMat);
        arch.position.set(0, yBase, 0);
        const key = new THREE.Mesh(keystoneGeo, marbleStepsMat);
        key.position.set(0, yBase + 1.76, 0.02);
        const corn = new THREE.Mesh(corniceGeo, warmStoneMat);
        corn.position.set(0, yBase + 2.02, 0.04);
        const scL = new THREE.Mesh(engagedColGeo, travertineMat);
        scL.position.set(-0.92, yBase, 0.36);
        const scR = new THREE.Mesh(engagedColGeo, travertineMat);
        scR.position.set(0.92, yBase, 0.36);
        sliceGroup.add(arch, key, corn, scL, scR);

        if (i % 2 === 0) {
          const statue = new THREE.Mesh(archStatueGeo, whiteMarbleMat);
          statue.position.set(0, yBase + 0.14, 0.12);
          sliceGroup.add(statue);
        }
      }

      const attic = new THREE.Mesh(atticWallGeo, travertineMat);
      attic.position.set(0, 7.08, 0);
      const atticCorn = new THREE.Mesh(corniceGeo, warmStoneMat);
      atticCorn.position.set(0, 7.84, 0.04);
      const clipeus = new THREE.Mesh(shieldGeo, bronzeMat);
      clipeus.position.set(0, 7.08, 0.32);
      sliceGroup.add(attic, atticCorn, clipeus);

      sliceGroup.userData.isCutawaySector = theta > 0.12 && theta < 1.62;
      if (isNorth) colArcadeNorth.add(sliceGroup);
      else colArcadeSouth.add(sliceGroup);
      facadeSlices.push(sliceGroup);
    }
    tagPart(colArcadeNorth, 'arcade');
    tagPart(colArcadeSouth, 'arcade');

    // Velarium Cedar Masts + Catenary Rigging Cables + Subdivided Wind-Billowing Sails
    const mastGeo = track(new THREE.CylinderGeometry(0.07, 0.12, 2.35, 10));
    const sailSectors: THREE.Mesh[] = [];
    const sailCount = 24;
    for (let i = 0; i < sailCount; i++) {
      const a0 = ((i + 0.5) / sailCount) * Math.PI * 2;
      const a1 = ((i + 1.38) / sailCount) * Math.PI * 2;
      const isNorth = Math.sin((a0 + a1) * 0.5) < 0;
      const targetGroup = isNorth ? colVelariumNorth : colVelariumSouth;

      const mastX = Math.cos(a0) * 11.45 * ELLIPSE_X;
      const mastZ = Math.sin(a0) * 11.45 * ELLIPSE_Z;
      const mast = new THREE.Mesh(mastGeo, cedarMat);
      mast.position.set(mastX, 8.48, mastZ);
      targetGroup.add(mast);

      // Catenary rope cable sagging realistically from mast top to inner ring
      const innerX = Math.cos(a0) * 6.85 * ELLIPSE_X;
      const innerZ = Math.sin(a0) * 6.85 * ELLIPSE_Z;
      const ropeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(mastX, 9.52, mastZ),
        new THREE.Vector3((mastX + innerX) * 0.5, 8.65, (mastZ + innerZ) * 0.5),
        new THREE.Vector3(innerX, 8.75, innerZ),
      ]);
      const ropeMesh = new THREE.Mesh(
        track(new THREE.TubeGeometry(ropeCurve, 10, 0.025, 5, false)),
        ropeMat
      );
      targetGroup.add(ropeMesh);

      // Subdivided curved fabric panel (6 radial rings x 4 angle steps) for smooth GLSL wind waves
      const rSteps = 6;
      const aSteps = 4;
      const verts: number[] = [];
      const uvs: number[] = [];
      const indices: number[] = [];
      for (let r = 0; r <= rSteps; r++) {
        const rt = r / rSteps;
        const radius = THREE.MathUtils.lerp(11.15, 6.95, rt);
        const yDrop = Math.sin(rt * Math.PI) * -0.18 + rt * -0.35;
        for (let s = 0; s <= aSteps; s++) {
          const st = s / aSteps;
          const ang = THREE.MathUtils.lerp(a0, a1, st);
          verts.push(
            Math.cos(ang) * radius * ELLIPSE_X,
            8.95 + yDrop,
            Math.sin(ang) * radius * ELLIPSE_Z
          );
          uvs.push(st, rt);
        }
      }
      for (let r = 0; r < rSteps; r++) {
        for (let s = 0; s < aSteps; s++) {
          const row0 = r * (aSteps + 1) + s;
          const row1 = (r + 1) * (aSteps + 1) + s;
          indices.push(row0, row1, row0 + 1);
          indices.push(row0 + 1, row1, row1 + 1);
        }
      }
      const sailGeo = track(new THREE.BufferGeometry());
      sailGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      sailGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      sailGeo.setIndex(indices);
      sailGeo.computeVertexNormals();

      const sailMesh = new THREE.Mesh(sailGeo, linenMat);
      targetGroup.add(sailMesh);
      sailSectors.push(sailMesh);
    }
    tagPart(colVelariumNorth, 'velarium');
    tagPart(colVelariumSouth, 'velarium');

    // =========================================================
    // MONUMENT 2: THREE-TIER CURVED ROMAN AQUEDUCT (ZERO BLOCKY BOXES!)
    // =========================================================
    const aqueductGroup = new THREE.Group();
    aqueductGroup.visible = false;
    scene.add(aqueductGroup);

    const aqPiersGroup = new THREE.Group();
    const aqArchesGroup = new THREE.Group();
    const aqSpecusGroup = new THREE.Group();
    aqueductGroup.add(aqPiersGroup, aqArchesGroup, aqSpecusGroup);

    // Rippling river & smoothly contoured earthen canyon slopes on both riverbanks
    const riverGeo = track(new THREE.PlaneGeometry(13.5, 56, 20, 48));
    riverGeo.rotateX(-Math.PI / 2);
    const river = new THREE.Mesh(riverGeo, waterMat);
    river.position.set(0, 0.22, 0);
    aqueductGroup.add(river);

    [-1, 1].forEach((side) => {
      const bankGeo = track(new THREE.PlaneGeometry(18, 54, 14, 16));
      bankGeo.rotateX(-Math.PI / 2);
      const bPos = bankGeo.attributes.position;
      for (let i = 0; i < bPos.count; i++) {
        const bx = bPos.getX(i);
        const bz = bPos.getZ(i);
        const distFromWater = side === -1 ? 9 - bx : bx + 9;
        const slope = THREE.MathUtils.smoothstep(distFromWater, 0, 14) * 2.15;
        const ripple = Math.sin(bz * 0.25 + bx * 0.3) * 0.22;
        bPos.setY(i, slope + ripple - 0.1);
      }
      bankGeo.computeVertexNormals();
      const bankMesh = new THREE.Mesh(bankGeo, earthDirtMat);
      bankMesh.position.set(side * 14.2, 0.08, 0);
      bankMesh.receiveShadow = !isSoftwareGl;
      aqueductGroup.add(bankMesh);
    });

    addBrazier(aqueductGroup, -5.8, 0.55, 6.2);
    addBrazier(aqueductGroup, 5.8, 0.55, 6.2);

    // Sculpted 3-Tier Curved Stone Arches!
    const spanXPositions = [-10.5, -7, -3.5, 0, 3.5, 7, 10.5];
    const aqPierBaseGeo = track(new THREE.CylinderGeometry(0.78, 0.94, 4.05, 8));
    const aqCutwaterGeo = track(new THREE.CylinderGeometry(0.05, 0.82, 3.65, 3));
    const aqPierImpostGeo = track(new THREE.BoxGeometry(1.52, 0.22, 2.25));
    const aqMidPierGeo = track(new THREE.CylinderGeometry(0.64, 0.74, 3.45, 8));
    const aqLowerArchBayGeo = createArchBayGeo(3.52, 2.25, 1.18, 0.9, 1.82, true);
    const aqMidArchBayGeo = createArchBayGeo(3.52, 2.05, 1.14, 0.75, 1.56, true);
    const aqTopArchBayGeo = createArchBayGeo(1.18, 1.52, 0.42, 0.92, 1.24, true);
    const aqCorniceBandGeo = track(new THREE.BoxGeometry(24.5, 0.24, 1.72));

    spanXPositions.forEach((x) => {
      const p1 = new THREE.Mesh(aqPierBaseGeo, travertineMat);
      p1.scale.set(0.85, 1, 1.32);
      p1.position.set(x, 2.0, 0);
      const cwFront = new THREE.Mesh(aqCutwaterGeo, warmStoneMat);
      cwFront.position.set(x, 1.82, 1.18);
      const cwBack = new THREE.Mesh(aqCutwaterGeo, warmStoneMat);
      cwBack.rotation.y = Math.PI;
      cwBack.position.set(x, 1.82, -1.18);
      const imp1 = new THREE.Mesh(aqPierImpostGeo, marbleStepsMat);
      imp1.position.set(x, 2.55, 0);
      aqPiersGroup.add(p1, cwFront, cwBack, imp1);

      const p2 = new THREE.Mesh(aqMidPierGeo, travertineMat);
      p2.scale.set(0.85, 1, 1.2);
      p2.position.set(x, 5.75, 0);
      aqArchesGroup.add(p2);
    });

    for (let i = 0; i < spanXPositions.length - 1; i++) {
      const midX = (spanXPositions[i] + spanXPositions[i + 1]) * 0.5;
      const lowerArch = new THREE.Mesh(aqLowerArchBayGeo, travertineMat);
      lowerArch.position.set(midX, 1.85, 0);
      const midArch = new THREE.Mesh(aqMidArchBayGeo, warmStoneMat);
      midArch.position.set(midX, 5.45, 0);
      aqArchesGroup.add(lowerArch, midArch);
    }

    const cornice1 = new THREE.Mesh(aqCorniceBandGeo, marbleStepsMat);
    cornice1.position.set(0, 4.05, 0);
    const cornice2 = new THREE.Mesh(aqCorniceBandGeo, marbleStepsMat);
    cornice2.position.set(0, 7.5, 0);
    aqArchesGroup.add(cornice1, cornice2);

    // Tier 3: 18 curved top arcade arches supporting the specus!
    for (let i = 0; i < 18; i++) {
      const tx = -10.03 + i * 1.18;
      const topArch = new THREE.Mesh(aqTopArchBayGeo, travertineMat);
      topArch.position.set(tx, 7.62, 0);
      aqArchesGroup.add(topArch);
    }
    tagPart(aqPiersGroup, 'piers');
    tagPart(aqArchesGroup, 'arches');

    const specusFloor = new THREE.Mesh(track(new THREE.BoxGeometry(24, 0.35, 1.55)), darkMarbleMat);
    specusFloor.position.set(0, 9.24, 0);
    const specusWallGeo = track(new THREE.BoxGeometry(24, 0.72, 0.2));
    const specusWallN = new THREE.Mesh(specusWallGeo, travertineMat);
    specusWallN.position.set(0, 9.68, -0.68);
    const specusWallS = new THREE.Mesh(specusWallGeo, travertineMat);
    specusWallS.position.set(0, 9.68, 0.68);
    const specusStreamGeo = track(new THREE.PlaneGeometry(23.8, 1.12, 32, 4));
    specusStreamGeo.rotateX(-Math.PI / 2);
    const specusStream = new THREE.Mesh(specusStreamGeo, waterMat);
    specusStream.position.set(0, 9.62, 0);
    aqSpecusGroup.add(specusFloor, specusWallN, specusWallS, specusStream);

    // Subtle elongated specular water foam streaks flowing smoothly in the conduit (no blocky spheres!)
    const waterStreaks: THREE.Mesh[] = [];
    const streakGeo = track(new THREE.CapsuleGeometry(0.035, 0.55, 4, 8));
    streakGeo.rotateZ(Math.PI / 2);
    const streakMat = track(
      new THREE.MeshBasicMaterial({
        color: '#c9f3ff',
        transparent: true,
        opacity: 0.72,
      })
    );
    for (let i = 0; i < 24; i++) {
      const st = new THREE.Mesh(streakGeo, streakMat);
      st.position.set(-11.4 + (i / 24) * 22.8, 9.65, ((i % 3) - 1) * 0.25);
      aqSpecusGroup.add(st);
      waterStreaks.push(st);
    }
    tagPart(aqSpecusGroup, 'specus');

    // =========================================================
    // MONUMENT 3: SCULPTED TAJ MAHAL MAUSOLEUM (ANTI-BLOCKY EDITION)
    // =========================================================
    const tajGroup = new THREE.Group();
    tajGroup.visible = false;
    scene.add(tajGroup);

    const tajNorth = new THREE.Group();
    const tajSouth = new THREE.Group();
    const tajSanctumGroup = new THREE.Group();
    const tajMinaretsGroup = new THREE.Group();
    const tajGardensGroup = new THREE.Group();
    tajGroup.add(tajGardensGroup, tajSanctumGroup, tajMinaretsGroup, tajNorth, tajSouth);

    // Beveled Octagonal-Trimmed Agra Red Sandstone Terrace + Raised White Marble Chabutra Plinth
    const createBeveledSquareGeo = (size: number, height: number, bevel: number) => {
      const h = size * 0.5;
      const c = bevel * 2.2;
      const shape = new THREE.Shape();
      shape.moveTo(-h + c, -h);
      shape.lineTo(h - c, -h);
      shape.lineTo(h, -h + c);
      shape.lineTo(h, h - c);
      shape.lineTo(h - c, h);
      shape.lineTo(-h + c, h);
      shape.lineTo(-h, h - c);
      shape.lineTo(-h, -h + c);
      shape.closePath();
      const geo = track(
        new THREE.ExtrudeGeometry(shape, {
          depth: height,
          bevelEnabled: true,
          bevelThickness: 0.06,
          bevelSize: 0.06,
          bevelSegments: 2,
        })
      );
      geo.rotateX(Math.PI / 2);
      return geo;
    };

    const redTerrace = new THREE.Mesh(createBeveledSquareGeo(21.6, 0.68, 0.4), redSandstoneMat);
    redTerrace.position.y = 0.72;
    const marblePlinth = new THREE.Mesh(createBeveledSquareGeo(16.6, 1.0, 0.35), whiteMarbleMat);
    marblePlinth.position.y = 1.72;
    tajGardensGroup.add(redTerrace, marblePlinth);

    // Carved Red Sandstone Corner Jawab/Burj Towers framing the terrace
    const burjShaftGeo = track(new THREE.CylinderGeometry(0.95, 1.05, 2.1, 8));
    const burjDomeGeo = track(new THREE.SphereGeometry(0.98, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62));
    const burjFinialGeo = track(new THREE.ConeGeometry(0.08, 0.55, 8));
    [
      [-9.8, -9.8],
      [9.8, -9.8],
      [-9.8, 9.8],
      [9.8, 9.8],
    ].forEach(([bx, bz]) => {
      const bShaft = new THREE.Mesh(burjShaftGeo, redSandstoneMat);
      bShaft.position.set(bx, 1.72, bz);
      const bDome = new THREE.Mesh(burjDomeGeo, whiteMarbleMat);
      bDome.position.set(bx, 2.72, bz);
      const bFin = new THREE.Mesh(burjFinialGeo, goldMat);
      bFin.position.set(bx, 3.85, bz);
      tajGardensGroup.add(bShaft, bDome, bFin);
    });

    // Grand entrance stairs with carved marble baluster walls
    for (let s = 0; s < 5; s++) {
      const step = new THREE.Mesh(
        track(new THREE.BoxGeometry(4.2, 0.22, 0.45)),
        whiteMarbleMat
      );
      step.position.set(0, 0.72 + s * 0.2, 9.6 - s * 0.36);
      tajGardensGroup.add(step);
    }

    // Charbagh Reflecting Pool with Animated Water Ripples & Molded Curb
    const poolCurb = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.4, 0.24, 18.0)),
      whiteMarbleMat
    );
    poolCurb.position.set(0, 0.12, 18.8);
    const poolWaterGeo = track(new THREE.PlaneGeometry(2.55, 17.2, 10, 32));
    poolWaterGeo.rotateX(-Math.PI / 2);
    const poolWater = new THREE.Mesh(poolWaterGeo, waterMat);
    poolWater.position.set(0, 0.26, 18.8);
    tajGardensGroup.add(poolCurb, poolWater);

    addBrazier(tajGardensGroup, -2.5, 0.08, 10.6);
    addBrazier(tajGardensGroup, 2.5, 0.08, 10.6);

    const tajCypressTrees: THREE.Group[] = [];
    [-1, 1].forEach((side) => {
      const soilBed = new THREE.Mesh(
        track(new THREE.BoxGeometry(7.2, 0.12, 17.5)),
        earthDirtMat
      );
      soilBed.position.set(side * 6.4, 0.06, 18.8);
      const lawn = new THREE.Mesh(
        track(new THREE.BoxGeometry(6.0, 0.14, 16.0)),
        grassMat
      );
      lawn.position.set(side * 6.4, 0.08, 18.8);
      tajGardensGroup.add(soilBed, lawn);

      // Multi-lobe swaying Mughal cypress trees
      for (let zIdx = 0; zIdx < 4; zIdx++) {
        const treeZ = 12.2 + zIdx * 4.2;
        const cGroup = new THREE.Group();
        cGroup.position.set(side * 2.75, 0.1, treeZ);
        cGroup.userData.phase = zIdx * 0.9 + side;
        const cTrunk = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.09, 0.14, 0.9, 8)),
          cedarMat
        );
        cTrunk.position.y = 0.45;
        const cLow = new THREE.Mesh(track(new THREE.DodecahedronGeometry(0.56, 1)), foliageMat);
        cLow.scale.set(0.85, 1.35, 0.85);
        cLow.position.y = 1.45;
        const cMid = new THREE.Mesh(track(new THREE.DodecahedronGeometry(0.45, 1)), foliageMat);
        cMid.scale.set(0.75, 1.45, 0.75);
        cMid.position.y = 2.3;
        const cTip = new THREE.Mesh(track(new THREE.DodecahedronGeometry(0.28, 1)), foliageMat);
        cTip.scale.set(0.65, 1.5, 0.65);
        cTip.position.y = 3.05;
        cGroup.add(cTrunk, cLow, cMid, cTip);
        tajGardensGroup.add(cGroup);
        tajCypressTrees.push(cGroup);
      }
    });
    tagPart(tajGardensGroup, 'gardens');

    // Four Outward-Leaning Octagonal Minarets with Sculpted Lathe Profile
    const minRadius = 7.15;
    const minCorners: Array<[number, number, number, number]> = [
      [-minRadius, -minRadius, 0.022, -0.022],
      [minRadius, -minRadius, -0.022, -0.022],
      [-minRadius, minRadius, 0.022, 0.022],
      [minRadius, minRadius, -0.022, 0.022],
    ];
    const minShaftGeo = track(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.0, 0.0),
          new THREE.Vector2(0.78, 0.0),
          new THREE.Vector2(0.72, 0.55),
          new THREE.Vector2(0.56, 0.72),
          new THREE.Vector2(0.52, 2.55),
          new THREE.Vector2(0.68, 2.68),
          new THREE.Vector2(0.50, 2.82),
          new THREE.Vector2(0.46, 5.0),
          new THREE.Vector2(0.62, 5.14),
          new THREE.Vector2(0.43, 5.28),
          new THREE.Vector2(0.36, 7.55),
          new THREE.Vector2(0.54, 7.72),
          new THREE.Vector2(0.0, 7.72),
        ],
        12
      )
    );
    const minChhatriColGeo = track(new THREE.CylinderGeometry(0.05, 0.06, 0.95, 8));
    const minCupolaGeo = track(new THREE.SphereGeometry(0.44, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.65));
    const minFinialGeo = track(new THREE.ConeGeometry(0.06, 0.78, 10));

    minCorners.forEach(([mx, mz, leanZ, leanX]) => {
      const mGroup = new THREE.Group();
      mGroup.position.set(mx, 1.69, mz);
      mGroup.rotation.set(leanX, 0, leanZ);

      const mBody = new THREE.Mesh(minShaftGeo, whiteMarbleMat);
      mGroup.add(mBody);

      for (let c = 0; c < 6; c++) {
        const ca = (c / 6) * Math.PI * 2;
        const col = new THREE.Mesh(minChhatriColGeo, whiteMarbleMat);
        col.position.set(Math.cos(ca) * 0.34, 8.15, Math.sin(ca) * 0.34);
        mGroup.add(col);
      }

      const cupola = new THREE.Mesh(minCupolaGeo, whiteMarbleMat);
      cupola.position.y = 8.68;
      const finial = new THREE.Mesh(minFinialGeo, goldMat);
      finial.position.y = 9.36;
      mGroup.add(cupola, finial);

      tajMinaretsGroup.add(mGroup);
    });
    tagPart(tajMinaretsGroup, 'minarets');

    // Stationary Inner Octagonal Jali Screen & Lathe-Sculpted Twin Cenotaphs
    const sanctumFloor = new THREE.Mesh(
      track(new THREE.CylinderGeometry(4.6, 4.6, 0.14, 16)),
      whiteMarbleMat
    );
    sanctumFloor.position.y = 1.76;
    tajSanctumGroup.add(sanctumFloor);

    const jaliPillarGeo = track(new THREE.CylinderGeometry(0.11, 0.13, 1.55, 8));
    const jaliRailGeo = track(new THREE.BoxGeometry(0.2, 0.22, 1.35));
    for (let j = 0; j < 8; j++) {
      const a = (j / 8) * Math.PI * 2 + Math.PI / 8;
      if (j === 1 || j === 2) continue;
      const jp = new THREE.Mesh(jaliPillarGeo, whiteMarbleMat);
      jp.position.set(Math.cos(a) * 2.35, 2.52, Math.sin(a) * 2.35);
      const jr = new THREE.Mesh(jaliRailGeo, marbleStepsMat);
      jr.position.set(Math.cos(a) * 2.35, 3.22, Math.sin(a) * 2.35);
      jr.rotation.y = -a;
      tajSanctumGroup.add(jp, jr);
    }

    // Sculpted Cenotaph Pedestals (curved lathe + tiered inlaid cap)
    const buildCenotaph = (cx: number, scaleH: number) => {
      const grp = new THREE.Group();
      grp.position.set(cx, 1.83, 0);
      const plinth = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.68, 0.78, 0.35 * scaleH, 8)),
        whiteMarbleMat
      );
      plinth.scale.set(0.85, 1, 1.45);
      plinth.position.y = 0.17 * scaleH;
      const sarcophagus = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.46, 0.56, 0.48 * scaleH, 8)),
        whiteMarbleMat
      );
      sarcophagus.scale.set(0.82, 1, 1.55);
      sarcophagus.position.y = 0.54 * scaleH;
      const inlay = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.26, 0.36, 0.22 * scaleH, 8)),
        goldMat
      );
      inlay.scale.set(0.8, 1, 1.55);
      inlay.position.y = 0.85 * scaleH;
      grp.add(plinth, sarcophagus, inlay);
      return grp;
    };
    tajSanctumGroup.add(buildCenotaph(0.62, 1.0), buildCenotaph(-0.75, 1.2));

    const innerVaultShell = new THREE.Mesh(
      track(new THREE.SphereGeometry(3.25, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      innerBrickMat
    );
    innerVaultShell.position.y = 6.95;

    // Hanging Bronze Sanctuary Lantern (pivots from ceiling chain so it sways gently!)
    const lanternPivot = new THREE.Group();
    lanternPivot.position.set(0, 9.5, 0);
    const lampCord = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.025, 0.025, 3.85, 6)),
      bronzeMat
    );
    lampCord.position.set(0, -1.92, 0);
    const lampLantern = new THREE.Mesh(
      track(new THREE.OctahedronGeometry(0.32, 1)),
      goldMat
    );
    lampLantern.position.set(0, -3.9, 0);
    lanternPivot.add(lampCord, lampLantern);

    tajSanctumGroup.add(innerVaultShell, lanternPivot);
    tagPart(tajSanctumGroup, 'sanctum');

    // Splittable Outer Mausoleum Walls, Open Pishtaq Portals & 56-Segment Onion Dome
    const pishtaqMainGeo = createPointedArchWallGeo(7.6, 7.2, 1.85, 2.65, 5.15, 0.95);
    const sideNichesWallGeo = createPointedArchWallGeo(5.1, 6.2, 0.95, 2.1, 3.4, 0.95);
    const sideNicheCapGeo = track(new THREE.BoxGeometry(5.1, 0.95, 0.95));
    const goldSpandrelTrimGeo = track(new THREE.BoxGeometry(7.72, 0.28, 1.08));
    const halfSlabRoofGeo = track(new THREE.BoxGeometry(10.6, 0.45, 5.3));
    const guldastaPinnacleGeo = track(new THREE.CylinderGeometry(0.08, 0.14, 1.35, 8));
    const guldastaTipGeo = track(new THREE.SphereGeometry(0.14, 10, 8));

    const buildMausoleumHalf = (target: THREE.Group, zSign: 1 | -1) => {
      const wallGroup = new THREE.Group();
      const frontPishtaq = new THREE.Mesh(pishtaqMainGeo, whiteMarbleMat);
      frontPishtaq.position.set(0, 1.69, zSign * 5.05);
      const pTrim = new THREE.Mesh(goldSpandrelTrimGeo, redSandstoneMat);
      pTrim.position.set(0, 8.75, zSign * 5.05);

      // Decorative Guldasta lotus pinnacles crowning the Pishtaq corners
      [-3.75, 3.75].forEach((gx) => {
        const pin = new THREE.Mesh(guldastaPinnacleGeo, whiteMarbleMat);
        pin.position.set(gx, 9.15, zSign * 5.05);
        const tip = new THREE.Mesh(guldastaTipGeo, goldMat);
        tip.position.set(gx, 9.9, zSign * 5.05);
        wallGroup.add(pin, tip);
      });

      [-1, 1].forEach((xSign) => {
        const wing = new THREE.Mesh(sideNichesWallGeo, whiteMarbleMat);
        wing.position.set(xSign * 4.45, 1.69, zSign * 3.1);
        wing.rotation.y = xSign * zSign * (-Math.PI / 3.4);
        const wingTop = new THREE.Mesh(sideNicheCapGeo, whiteMarbleMat);
        wingTop.position.set(xSign * 4.45, 7.65, zSign * 3.1);
        wingTop.rotation.y = xSign * zSign * (-Math.PI / 3.4);
        wallGroup.add(wing, wingTop);
      });

      const roofHalf = new THREE.Mesh(halfSlabRoofGeo, whiteMarbleMat);
      roofHalf.position.set(0, 8.15, zSign * 2.65);

      wallGroup.add(frontPishtaq, pTrim, roofHalf);
      tagPart(wallGroup, 'pishtaq');
      target.add(wallGroup);

      // Corner Chhatri Cupolas on roof
      [-1, 1].forEach((xSign) => {
        const chhatriGroup = new THREE.Group();
        chhatriGroup.position.set(xSign * 3.55, 8.38, zSign * 3.35);
        for (let c = 0; c < 8; c++) {
          const ca = (c / 8) * Math.PI * 2;
          const col = new THREE.Mesh(
            track(new THREE.CylinderGeometry(0.07, 0.09, 1.25, 8)),
            whiteMarbleMat
          );
          col.position.set(Math.cos(ca) * 0.72, 0.62, Math.sin(ca) * 0.72);
          chhatriGroup.add(col);
        }
        const chDome = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.92, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.68)),
          whiteMarbleMat
        );
        chDome.position.y = 1.45;
        const chFinial = new THREE.Mesh(
          track(new THREE.ConeGeometry(0.08, 0.65, 8)),
          goldMat
        );
        chFinial.position.y = 2.6;
        chhatriGroup.add(chDome, chFinial);
        tagPart(chhatriGroup, 'dome');
        target.add(chhatriGroup);
      });
    };

    buildMausoleumHalf(tajNorth, -1);
    buildMausoleumHalf(tajSouth, 1);

    // 56-Segment Smooth Double Onion Dome + Inverted Lotus Blossom Collar
    const onionProfile: THREE.Vector2[] = [
      new THREE.Vector2(3.62, 0.0),
      new THREE.Vector2(3.56, 1.55),
      new THREE.Vector2(4.06, 2.75),
      new THREE.Vector2(4.15, 3.45),
      new THREE.Vector2(3.75, 4.55),
      new THREE.Vector2(2.75, 5.65),
      new THREE.Vector2(1.45, 6.45),
      new THREE.Vector2(0.85, 6.78),
      new THREE.Vector2(1.08, 7.04), // Inverted lotus flare
      new THREE.Vector2(0.24, 7.24),
      new THREE.Vector2(0.0, 7.26),
    ];

    const domeNorthGeo = track(new THREE.LatheGeometry(onionProfile, 44, Math.PI * 0.5, Math.PI));
    const domeSouthGeo = track(new THREE.LatheGeometry(onionProfile, 44, -Math.PI * 0.5, Math.PI));

    const domeNorthGroup = new THREE.Group();
    const domeNorthMesh = new THREE.Mesh(domeNorthGeo, whiteMarbleMat);
    domeNorthMesh.position.y = 8.36;
    const drumBandN = new THREE.Mesh(
      createHalfRingGeo(3.48, 3.68, 0.35, Math.PI, Math.PI * 2, true),
      redSandstoneMat
    );
    drumBandN.position.y = 8.72;
    domeNorthGroup.add(domeNorthMesh, drumBandN);
    tagPart(domeNorthGroup, 'dome');
    tajNorth.add(domeNorthGroup);

    const domeSouthGroup = new THREE.Group();
    const domeSouthMesh = new THREE.Mesh(domeSouthGeo, whiteMarbleMat);
    domeSouthMesh.position.y = 8.36;
    const drumBandS = new THREE.Mesh(
      createHalfRingGeo(3.48, 3.68, 0.35, 0, Math.PI, true),
      redSandstoneMat
    );
    drumBandS.position.y = 8.72;
    domeSouthGroup.add(domeSouthMesh, drumBandS);
    tagPart(domeSouthGroup, 'dome');
    tajSouth.add(domeSouthGroup);

    // Gilded Multi-Tiered Kalash Crown Spire & Crescent
    const kalashSpire = new THREE.Mesh(
      track(
        new THREE.LatheGeometry(
          [
            new THREE.Vector2(0, 0),
            new THREE.Vector2(0.28, 0.18),
            new THREE.Vector2(0.14, 0.45),
            new THREE.Vector2(0.32, 0.72),
            new THREE.Vector2(0.12, 1.05),
            new THREE.Vector2(0.2, 1.32),
            new THREE.Vector2(0.05, 2.2),
            new THREE.Vector2(0, 2.25),
          ],
          16
        )
      ),
      goldMat
    );
    kalashSpire.position.y = 15.6;
    tagPart(kalashSpire, 'dome');
    tajNorth.add(kalashSpire);

    // =========================================================
    // 3D VIRTUAL TOUR CURVES FOR ALL 3 MONUMENTS
    // =========================================================
    const tourCurves: Record<
      MonumentId,
      { pos: THREE.CatmullRomCurve3; look: THREE.CatmullRomCurve3 }
    > = {
      colosseum: {
        pos: new THREE.CatmullRomCurve3(
          [
            new THREE.Vector3(21.5, 2.5, 1.3),
            new THREE.Vector3(15.2, 1.45, 0.98),
            new THREE.Vector3(11.4, 1.55, 0.92),
            new THREE.Vector3(6.6, 2.95, 0.4),
            new THREE.Vector3(1.6, 2.45, 0.85),
            new THREE.Vector3(1.5, 1.35, 1.9),
            new THREE.Vector3(-4.2, 4.6, -6.2),
            new THREE.Vector3(-12.8, 10.8, 10.5),
          ],
          true
        ),
        look: new THREE.CatmullRomCurve3(
          [
            new THREE.Vector3(10.0, 2.2, 0.9),
            new THREE.Vector3(6.0, 1.5, 0.6),
            new THREE.Vector3(2.0, 2.1, 0.2),
            new THREE.Vector3(-3.0, 2.6, 0.0),
            new THREE.Vector3(-2.0, 1.2, 1.4),
            new THREE.Vector3(-2.5, 1.1, -1.5),
            new THREE.Vector3(1.2, 2.6, 1.5),
            new THREE.Vector3(0.0, 2.4, 0.0),
          ],
          true
        ),
      },
      aqueduct: {
        pos: new THREE.CatmullRomCurve3(
          [
            new THREE.Vector3(17.5, 4.2, 15.0),
            new THREE.Vector3(8.5, 1.95, 11.5),
            new THREE.Vector3(-1.8, 1.85, 6.2),
            new THREE.Vector3(-1.75, 2.15, -5.5),
            new THREE.Vector3(-12.5, 7.8, -5.5),
            new THREE.Vector3(-9.5, 11.2, 2.2),
            new THREE.Vector3(8.5, 11.4, 3.4),
          ],
          true
        ),
        look: new THREE.CatmullRomCurve3(
          [
            new THREE.Vector3(0, 4.2, 0),
            new THREE.Vector3(0, 2.4, 0),
            new THREE.Vector3(-1.75, 2.4, -2),
            new THREE.Vector3(-1.75, 4.8, 0),
            new THREE.Vector3(0, 7.8, 0),
            new THREE.Vector3(4, 9.2, 0),
            new THREE.Vector3(0, 5.2, 0),
          ],
          true
        ),
      },
      tajmahal: {
        pos: new THREE.CatmullRomCurve3(
          [
            new THREE.Vector3(0.4, 3.2, 27.0),
            new THREE.Vector3(0.2, 2.8, 14.5),
            new THREE.Vector3(0.0, 2.9, 6.4),
            new THREE.Vector3(1.5, 3.05, 2.8),
            new THREE.Vector3(2.4, 3.6, -1.6),
            new THREE.Vector3(15.5, 9.8, 4.5),
            new THREE.Vector3(12.2, 13.5, 14.8),
          ],
          true
        ),
        look: new THREE.CatmullRomCurve3(
          [
            new THREE.Vector3(0, 5.8, 0),
            new THREE.Vector3(0, 5.4, 0),
            new THREE.Vector3(0, 3.6, 0),
            new THREE.Vector3(-0.2, 2.5, -0.3),
            new THREE.Vector3(0, 4.8, 0),
            new THREE.Vector3(0, 9.2, 0),
            new THREE.Vector3(0, 6.2, 0),
          ],
          true
        ),
      },
    };

    // Raycasting + Walk-mode Mouse Look
    const raycaster = new THREE.Raycaster();
    const ndcPointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let lastLookPos = { x: 0, y: 0 };
    let isWalkLooking = false;
    let lastHoverTime = 0;

    const getActiveGroup = () =>
      liveParamsRef.current.monument === 'colosseum'
        ? colosseumGroup
        : liveParamsRef.current.monument === 'aqueduct'
          ? aqueductGroup
          : tajGroup;

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      lastLookPos = { x: e.clientX, y: e.clientY };
      if (liveParamsRef.current.navMode === 'walk') {
        isWalkLooking = true;
        walkStateRef.current.goalActive = false;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isWalkLooking && liveParamsRef.current.navMode === 'walk') {
        const dx = e.clientX - lastLookPos.x;
        const dy = e.clientY - lastLookPos.y;
        lastLookPos = { x: e.clientX, y: e.clientY };
        walkStateRef.current.yaw -= dx * 0.0048;
        walkStateRef.current.pitch = THREE.MathUtils.clamp(
          walkStateRef.current.pitch - dy * 0.0042,
          -1.15,
          1.15
        );
        return;
      }

      const now = performance.now();
      if (now - lastHoverTime < 65) return;
      lastHoverTime = now;

      const rect = renderer.domElement.getBoundingClientRect();
      ndcPointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ndcPointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndcPointer, camera);

      const hits = raycaster.intersectObjects(getActiveGroup().children, true);
      let nextHover: string | null = null;
      for (const hit of hits) {
        if (!hit.object.visible) continue;
        const partId = hit.object.userData?.partId as string | undefined;
        if (partId) {
          const partMeta = MONUMENT_CONFIG[liveParamsRef.current.monument].parts[partId];
          if (partMeta) {
            nextHover = hit.object.userData?.isInteractiveLift
              ? `${partMeta.name} (Click to Toggle Winch)`
              : partMeta.name;
            break;
          }
        }
      }
      setHoveredPartName((prev) => (prev === nextHover ? prev : nextHover));
    };

    const onPointerUp = (e: PointerEvent) => {
      isWalkLooking = false;
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (dx * dx + dy * dy > 36) return;

      const rect = renderer.domElement.getBoundingClientRect();
      ndcPointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ndcPointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndcPointer, camera);

      const hits = raycaster.intersectObjects(getActiveGroup().children, true);
      for (const hit of hits) {
        if (!hit.object.visible) continue;
        if (hit.object.userData?.isInteractiveLift) {
          setLiftsDeployed((prev) => !prev);
        }
        const partId = hit.object.userData?.partId as string | undefined;
        if (partId) {
          setSelectedPartFromLoopRef.current(partId);
          break;
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    // Pre-allocated GC-free animation helpers
    const _tourPos = new THREE.Vector3();
    const _tourLook = new THREE.Vector3();
    const _walkFwd = new THREE.Vector3();
    const _walkRight = new THREE.Vector3();
    const _dayMid = new THREE.Color('#7eb7e6');
    const _nightMid = new THREE.Color('#131e36');
    const _dayZenith = new THREE.Color('#1e4f8a');
    const _nightZenith = new THREE.Color('#060a14');
    const _daySunCol = new THREE.Color('#fff1c7');
    const _nightSunCol = new THREE.Color('#ffbe78');
    const _dayParticle = new THREE.Color('#fff1c2');
    const _nightParticle = new THREE.Color('#ff943b');

    let animId = 0;
    let lastTime = performance.now();
    let dampedCutaway = liveParamsRef.current.cutaway;
    let dampedVelarium = liveParamsRef.current.velariumOpen;
    let dampedLift = liveParamsRef.current.liftsDeployed ? 1 : 0;
    let dampedSlope = liveParamsRef.current.aqueductSlope;
    let dampedNight = liveParamsRef.current.lightingMode === 'torchlight' ? 1 : 0;
    let prevLiftValue = dampedLift;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const elapsedSec = now * 0.001;

      const p = liveParamsRef.current;

      colosseumGroup.visible = p.monument === 'colosseum';
      aqueductGroup.visible = p.monument === 'aqueduct';
      tajGroup.visible = p.monument === 'tajmahal';

      dampedCutaway = THREE.MathUtils.damp(dampedCutaway, p.cutaway, 6.2, dt);
      dampedVelarium = THREE.MathUtils.damp(dampedVelarium, p.velariumOpen, 5.5, dt);
      dampedLift = THREE.MathUtils.damp(dampedLift, p.liftsDeployed ? 1 : 0, 4.4, dt);
      const liftVelocity = (dampedLift - prevLiftValue) / Math.max(dt, 0.001);
      prevLiftValue = dampedLift;

      dampedSlope = THREE.MathUtils.damp(dampedSlope, p.aqueductSlope, 6.5, dt);
      dampedNight = THREE.MathUtils.damp(dampedNight, p.lightingMode === 'torchlight' ? 1 : 0, 4.5, dt);

      // Update shaders & flowing water normal offset
      shaderTimeUniform.value = elapsedSec;
      shaderVelariumUniform.value = dampedVelarium;
      shaderWaterSpeedUniform.value = 0.75 + dampedSlope * 0.55;
      textures.waterNormal.offset.x = (elapsedSec * 0.06 * shaderWaterSpeedUniform.value) % 1;
      textures.waterNormal.offset.y = (elapsedSec * 0.035) % 1;

      // Update Sky Dome Horizon & Atmospheric Fog
      currentHorizonColor.copy(dayHorizonHex).lerp(nightHorizonHex, dampedNight);
      skyUniforms.uHorizonColor.value.copy(currentHorizonColor);
      skyUniforms.uMidColor.value.copy(_dayMid).lerp(_nightMid, dampedNight);
      skyUniforms.uZenithColor.value.copy(_dayZenith).lerp(_nightZenith, dampedNight);
      skyUniforms.uSunColor.value.copy(_daySunCol).lerp(_nightSunCol, dampedNight);
      skyUniforms.uNightFactor.value = dampedNight;
      skyUniforms.uTime.value = elapsedSec;
      scene.background = currentHorizonColor;
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.copy(currentHorizonColor);
      }

      // Organic Ambient Dust Motes / Ember Drift
      const pAttr = particleGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        const seed = pSeeds[i];
        const py = pAttr.getY(i) + dt * (0.14 + dampedNight * 0.28);
        pAttr.setY(i, py > 15 ? 0.6 : py);
        pAttr.setX(i, pAttr.getX(i) + Math.sin(elapsedSec * 0.7 + seed) * dt * 0.14);
      }
      pAttr.needsUpdate = true;
      particleMat.color.copy(_dayParticle).lerp(_nightParticle, dampedNight);
      particleMat.opacity = 0.38 + dampedNight * 0.45;

      // Subtle Wind Sway on Outer Cypress/Pine Canopies
      for (let i = 0; i < treeCount; i++) {
        const tr = treeTransforms[i];
        const sway = Math.sin(elapsedSec * 1.15 + i * 0.7) * 0.035;
        _dummy.position.set(tr.px + sway, tr.groundY + 4.3 * tr.scale, tr.pz);
        _dummy.rotation.set(0, tr.ang, sway * 0.65);
        _dummy.scale.set(tr.scale * 0.8, tr.scale * 1.05, tr.scale * 0.8);
        _dummy.updateMatrix();
        canopyCrown.setMatrixAt(i, _dummy.matrix);
      }
      canopyCrown.instanceMatrix.needsUpdate = true;

      // Flickering Bronze Brazier Flames
      flameCones.forEach((flame, idx) => {
        const flick = 0.85 + Math.sin(elapsedSec * 14 + idx * 1.9) * 0.18 + Math.cos(elapsedSec * 23 + idx) * 0.1;
        flame.scale.set(0.92 + (flick - 1) * 0.35, flick * (0.55 + dampedNight * 0.75), 0.92);
        flame.rotation.z = Math.sin(elapsedSec * 9 + idx) * 0.09;
      });

      // Colosseum Split Mechanics, Capstan Winches, Counterweights & Velarium Cloth
      if (p.monument === 'colosseum') {
        if (p.splitStyle === 'axial') {
          const halfOffset = dampedCutaway * 8.2;
          colArcadeNorth.position.set(0, 0, -halfOffset);
          colArcadeSouth.position.set(0, 0, halfOffset);
          colCaveaNorth.position.set(0, 0, -halfOffset);
          colCaveaSouth.position.set(0, 0, halfOffset);
          colArenaNorth.position.set(0, 0, -halfOffset);
          colArenaSouth.position.set(0, 0, halfOffset);
          colVelariumNorth.position.set(0, 0, -halfOffset);
          colVelariumSouth.position.set(0, 0, halfOffset);

          facadeSlices.forEach((slice) => {
            slice.scale.y = 1;
            slice.visible = true;
          });
        } else {
          colArcadeNorth.position.set(0, 0, 0);
          colArcadeSouth.position.set(0, 0, 0);
          colCaveaNorth.position.set(0, dampedCutaway * 1.15, 0);
          colCaveaSouth.position.set(0, dampedCutaway * 1.15, 0);
          colArenaNorth.position.set(0, dampedCutaway * 4.4, 0);
          colArenaSouth.position.set(0, dampedCutaway * 4.4, 0);
          colVelariumNorth.position.set(0, dampedCutaway * 2.5, 0);
          colVelariumSouth.position.set(0, dampedCutaway * 2.5, 0);

          facadeSlices.forEach((slice) => {
            if (slice.userData.isCutawaySector) {
              const drop = Math.max(0, 1 - dampedCutaway * 1.45);
              slice.scale.y = Math.max(0.02, drop);
              slice.visible = drop > 0.04;
            } else {
              slice.scale.y = 1;
              slice.visible = true;
            }
          });
        }

        sailSectors.forEach((sail) => {
          sail.scale.setScalar(0.18 + dampedVelarium * 0.82);
          sail.visible = dampedVelarium > 0.05;
        });

        liftCages.forEach((cage, idx) => {
          const settle = Math.sin(elapsedSec * 2.1 + idx) * 0.022 * dampedLift;
          const cageY = 0.52 + dampedLift * 1.24 + settle;
          cage.position.y = cageY;

          // Spin wooden capstan drum proportionally to cage elevation + live motion
          const capstan = capstanRotors[idx];
          if (capstan) {
            capstan.rotation.y = dampedLift * Math.PI * 3.5 + liftVelocity * 0.04;
          }
          // Counterweight descends smoothly as elevator ascends
          const cw = counterweightBlocks[idx];
          if (cw) {
            cw.position.y = 1.45 - dampedLift * 0.95;
          }
          // Stretch cable between guide frame top & cage cap
          const cab = liftCables[idx];
          if (cab) {
            const topY = 1.78;
            const curCapY = cageY + 0.92;
            const len = Math.max(0.12, Math.abs(topY - curCapY));
            cab.scale.y = len;
            cab.position.y = (topY + curCapY) * 0.5;
          }
        });

        trapdoorHinges.forEach((hinge, idx) => {
          const latchBounce = Math.sin(dampedLift * Math.PI) * 0.06 * (idx % 2 === 0 ? 1 : -1);
          hinge.rotation.x = -dampedLift * 1.38 + latchBounce;
        });
      }

      // Aqueduct Flow & Slope
      if (p.monument === 'aqueduct') {
        aqSpecusGroup.rotation.z = -dampedSlope * 0.018;
        const speed = 2.0 + dampedSlope * 3.8;
        waterStreaks.forEach((st) => {
          st.position.x += speed * dt;
          if (st.position.x > 11.7) st.position.x = -11.7;
        });
      }

      // Taj Mahal Axial Half-Split + Swaying Cypresses & Sanctuary Lantern
      if (p.monument === 'tajmahal') {
        const tajSplit = dampedCutaway * 6.8;
        tajNorth.position.set(0, 0, -tajSplit);
        tajSouth.position.set(0, 0, tajSplit);

        lanternPivot.rotation.z = Math.sin(elapsedSec * 0.9) * 0.032;
        lanternPivot.rotation.x = Math.cos(elapsedSec * 0.7) * 0.022;

        tajCypressTrees.forEach((tree) => {
          const ph = tree.userData.phase || 0;
          tree.rotation.z = Math.sin(elapsedSec * 1.2 + ph) * 0.028;
          tree.rotation.x = Math.cos(elapsedSec * 0.9 + ph) * 0.018;
        });
      }

      // Lighting Mood Interpolation
      const isTorch = p.lightingMode === 'torchlight';
      dirLight.intensity = THREE.MathUtils.damp(dirLight.intensity, isTorch ? 0.85 : 2.65, 5, dt);
      hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, isTorch ? 0.48 : 1.05, 5, dt);
      const flicker = Math.sin(now * 0.008) * 1.6 + Math.cos(now * 0.013) * 1.1;
      torchLightA.intensity = isTorch ? 34 + flicker : 0;
      torchLightB.intensity = isTorch ? 24 - flicker * 0.65 : 0;

      // Navigation Mode Execution (frame-rate independent exponential damping!)
      if (p.navMode === 'orbit') {
        controls.enabled = true;
        if (cameraGoalRef.current.active) {
          const alpha = 1 - Math.exp(-5.5 * dt);
          camera.position.lerp(cameraGoalRef.current.pos, alpha);
          controls.target.lerp(cameraGoalRef.current.target, alpha);
          if (
            camera.position.distanceTo(cameraGoalRef.current.pos) < 0.08 &&
            controls.target.distanceTo(cameraGoalRef.current.target) < 0.08
          ) {
            cameraGoalRef.current.active = false;
          }
        }
        controls.autoRotate = p.autoRotate && !cameraGoalRef.current.active;
        controls.autoRotateSpeed = 0.6;
        controls.update();
      } else if (p.navMode === 'walk') {
        controls.enabled = false;
        controls.autoRotate = false;

        const ws = walkStateRef.current;
        if (ws.goalActive) {
          const wAlpha = 1 - Math.exp(-6.2 * dt);
          ws.pos.lerp(ws.goalPos, wAlpha);
          let yawDiff = ((ws.goalYaw - ws.yaw + Math.PI) % (Math.PI * 2)) - Math.PI;
          if (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
          ws.yaw += yawDiff * wAlpha;
          ws.pitch = THREE.MathUtils.lerp(ws.pitch, ws.goalPitch, wAlpha);
          if (ws.pos.distanceTo(ws.goalPos) < 0.08 && Math.abs(yawDiff) < 0.02) {
            ws.goalActive = false;
          }
        }

        const moveSpeed = 6.2 * dt;
        const vertSpeed = 3.8 * dt;
        const inp = walkInputRef.current;

        _walkFwd.set(-Math.sin(ws.yaw), 0, -Math.cos(ws.yaw)).normalize();
        _walkRight.set(Math.cos(ws.yaw), 0, -Math.sin(ws.yaw)).normalize();

        if (inp.forward) ws.pos.addScaledVector(_walkFwd, moveSpeed);
        if (inp.back) ws.pos.addScaledVector(_walkFwd, -moveSpeed);
        if (inp.right) ws.pos.addScaledVector(_walkRight, moveSpeed);
        if (inp.left) ws.pos.addScaledVector(_walkRight, -moveSpeed);
        if (inp.up) ws.pos.y += vertSpeed;
        if (inp.down) ws.pos.y -= vertSpeed;

        ws.pos.y = THREE.MathUtils.clamp(ws.pos.y, 0.85, 18.0);
        const horizLen = Math.hypot(ws.pos.x, ws.pos.z);
        if (horizLen > 38) {
          ws.pos.x *= 38 / horizLen;
          ws.pos.z *= 38 / horizLen;
        }

        camera.position.copy(ws.pos);
        camera.rotation.set(ws.pitch, ws.yaw, 0, 'YXZ');
      } else if (p.navMode === 'tour') {
        controls.enabled = false;
        controls.autoRotate = false;

        const ts = tourStateRef.current;
        if (ts.targetProgress !== null) {
          ts.progress = ts.targetProgress;
          ts.targetProgress = null;
        } else if (p.tourPlaying) {
          ts.progress = (ts.progress + dt * 0.038) % 1;
        }

        const curves = tourCurves[p.monument];
        curves.pos.getPointAt(ts.progress, _tourPos);
        curves.look.getPointAt(ts.progress, _tourLook);
        const tourAlpha = 1 - Math.exp(-5.0 * dt);
        camera.position.lerp(_tourPos, tourAlpha);
        camera.lookAt(_tourLook);

        const stops = MONUMENT_CONFIG[p.monument].tourStops;
        let stopIdx = 0;
        for (let i = 0; i < stops.length; i++) {
          if (ts.progress >= stops[i].tStart) {
            stopIdx = i;
          }
        }
        if (stopIdx !== ts.lastStopIdx) {
          ts.lastStopIdx = stopIdx;
          syncTourStopFromLoopRef.current(stopIdx);
        }
      }

      renderer.render(scene, camera);

      if (isSoftwareGl && typeof (gl as WebGLRenderingContext).finish === 'function') {
        (gl as WebGLRenderingContext).finish();
      }
    };

    animId = requestAnimationFrame(animate);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const nextW = Math.max(entry.contentRect.width, 280);
      const nextH = Math.max(entry.contentRect.height, 280);
      camera.aspect = nextW / nextH;
      camera.updateProjectionMatrix();
      renderer.setSize(nextW, nextH);
    });
    resizeObserver.observe(container);

    return () => {
      cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      romanContext.dispose();
      textures.dispose();
      disposables.forEach((d) => d.dispose());
      envTarget.dispose();
      renderer.dispose();
    };
  }, []);

  const activeConfig = MONUMENT_CONFIG[monument];
  const activeTourStop = activeConfig.tourStops[activeTourStopIdx] || activeConfig.tourStops[0];
  const flowLitersPerDay = Math.round(18_000_000 + aqueductSlope * 22_000_000);
  const inspectedCount = (Array.from(inspectedParts) as string[]).filter((k) =>
    k.startsWith(`${monument}:`)
  ).length;
  const totalPartCount = Object.keys(activeConfig.parts).length;

  const setWalkHold = (key: keyof WalkInputState, active: boolean) => {
    walkInputRef.current[key] = active;
  };

  return (
    <div
      ref={viewerContainerRef}
      className={cn(
        'overflow-hidden select-none transition-all',
        isFullscreen || isCinemaFallback
          ? 'fixed inset-0 z-[120] w-screen h-screen rounded-none border-0'
          : 'relative w-full h-[72vh] min-h-[600px] max-h-[860px] rounded-[28px] border',
        theme === 'futuristic'
          ? 'border-cyan-500/35 bg-[#0c1220]'
          : 'border-amber-600/40 bg-[#140d08]'
      )}
    >
      {/* Dedicated Three.js Canvas Mount (100% Unobstructed Center Viewport) */}
      <div
        ref={mountRef}
        className={cn(
          'absolute inset-0 w-full h-full',
          hoveredPartName ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
        )}
      />

      {/* Compact Top Bar: Monument Switcher & Mode (Left) + Environment & Fullscreen (Right) */}
      <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none z-10">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[#090e18]/92 border border-white/15 shadow-xl">
            {(
              [
                { id: 'colosseum', label: 'Colosseum' },
                { id: 'aqueduct', label: 'Aqueduct' },
                { id: 'tajmahal', label: 'Taj Mahal' },
              ] as Array<{ id: MonumentId; label: string }>
            ).map((item) => (
              <button
                key={item.id}
                onClick={() => handleSelectMonument(item.id)}
                className={cn(
                  'px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-colors whitespace-nowrap',
                  monument === item.id
                    ? theme === 'futuristic'
                      ? 'bg-cyan-500 text-black'
                      : 'bg-amber-600 text-white'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                )}
              >
                <Cuboid size={13} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          {!zenMode && (
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#090e18]/92 border border-white/15">
              <button
                onClick={() => handleSwitchNavMode('orbit')}
                className={cn(
                  'px-2.5 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 whitespace-nowrap',
                  navMode === 'orbit'
                    ? 'bg-white text-black'
                    : 'text-white/75 hover:bg-white/10'
                )}
              >
                <Compass size={12} />
                <span>Orbit</span>
              </button>
              <button
                onClick={() => handleSwitchNavMode('walk')}
                className={cn(
                  'px-2.5 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 whitespace-nowrap',
                  navMode === 'walk'
                    ? 'bg-emerald-400 text-black'
                    : 'text-white/75 hover:bg-white/10'
                )}
              >
                <Footprints size={12} />
                <span>Walk</span>
              </button>
              <button
                onClick={() => handleSwitchNavMode('tour')}
                className={cn(
                  'px-2.5 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 whitespace-nowrap',
                  navMode === 'tour'
                    ? 'bg-amber-400 text-black'
                    : 'text-white/75 hover:bg-white/10'
                )}
              >
                <Play size={12} />
                <span>3D Tour</span>
              </button>
            </div>
          )}
        </div>

        {/* Top-Right Compact Controls + Fullscreen Toggle */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          {hoveredPartName && !zenMode && (
            <span className="hidden xl:inline-flex items-center px-3 py-1.5 rounded-xl bg-[#090e18]/92 border border-amber-400/40 text-[11px] font-bold text-amber-200">
              {hoveredPartName}
            </span>
          )}

          <button
            onClick={() => setLightingMode((m) => (m === 'noon' ? 'torchlight' : 'noon'))}
            className="px-2.5 py-2 rounded-xl bg-[#090e18]/92 border border-white/15 text-xs font-bold text-white/90 hover:bg-white/10 flex items-center gap-1.5 whitespace-nowrap"
            title="Toggle Sunlit Horizon vs Night Torchlight"
          >
            {lightingMode === 'noon' ? (
              <>
                <Sun size={14} className="text-amber-300" />
                <span className="hidden sm:inline">Daylight</span>
              </>
            ) : (
              <>
                <Moon size={14} className="text-orange-400" />
                <span className="hidden sm:inline">Torch</span>
              </>
            )}
          </button>

          {navMode === 'orbit' && !zenMode && (
            <button
              onClick={() => setAutoRotate((r) => !r)}
              className={cn(
                'px-2.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 whitespace-nowrap',
                autoRotate
                  ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                  : 'bg-[#090e18]/92 border-white/15 text-white/75'
              )}
              title="Toggle Auto-Orbit"
            >
              <RotateCcw size={13} />
              <span className="hidden md:inline">{autoRotate ? 'Orbit On' : 'Paused'}</span>
            </button>
          )}

          <button
            onClick={() => setZenMode((z) => !z)}
            className="px-2.5 py-2 rounded-xl bg-[#090e18]/92 border border-white/15 text-xs font-bold text-white/90 hover:bg-white/10 flex items-center gap-1.5 whitespace-nowrap"
            title="Hide / Show HUD (H)"
          >
            {zenMode ? <Eye size={14} /> : <EyeOff size={14} />}
            <span className="hidden sm:inline">{zenMode ? 'Show HUD' : 'Zen'}</span>
          </button>

          <button
            onClick={toggleFullscreen}
            className={cn(
              'px-3 py-2 rounded-xl border text-xs font-black uppercase tracking-wider flex items-center gap-1.5 whitespace-nowrap transition-colors',
              isFullscreen
                ? 'bg-amber-400 text-black border-amber-300'
                : 'bg-[#090e18]/92 border-cyan-400/45 text-cyan-200 hover:bg-cyan-500/20'
            )}
            title="Toggle Fullscreen (F)"
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            <span>{isFullscreen ? 'Exit Full' : 'Fullscreen'}</span>
          </button>
        </div>
      </div>

      {/* Unified Collapsible Bottom Dock (Zero Mid-Screen Occlusion!) */}
      {!zenMode && (
        <div className="absolute bottom-3 left-3 right-3 flex justify-center pointer-events-none z-10">
          <div className="pointer-events-auto w-full max-w-4xl rounded-2xl bg-[#090e18]/94 border border-white/15 shadow-2xl px-3.5 py-2.5">
            {/* Compact Header Row: Selected Part Chip + Camera Presets + Expand Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <button
                  onClick={() => setDetailsOpen((o) => !o)}
                  className={cn(
                    'inline-flex items-center gap-2 px-2.5 py-1 rounded-xl border text-left transition-colors',
                    detailsOpen
                      ? 'bg-amber-400/15 border-amber-400/45 text-amber-200'
                      : 'bg-white/5 border-white/10 text-white/90 hover:bg-white/10'
                  )}
                >
                  <Info size={13} className="text-amber-300 shrink-0" />
                  <span className="text-[11px] font-black truncate max-w-[190px] sm:max-w-[260px]">
                    {selectedPart.name}
                  </span>
                  <span className="text-[10px] font-bold text-emerald-300 tabular-nums inline-flex items-center gap-0.5 shrink-0">
                    {xpAwarded.has(monument) && <CheckCircle2 size={11} />}
                    {inspectedCount}/{totalPartCount}
                  </span>
                </button>

                {navMode === 'orbit' && (
                  <div className="hidden lg:inline-flex items-center gap-1">
                    {activeConfig.presets.map((preset) => (
                      <button
                        key={preset.id}
                        onClick={() => applyPreset(preset)}
                        className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-[10px] font-bold text-white/80 transition-colors whitespace-nowrap"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                )}

                {monument === 'colosseum' && (
                  <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-white/5 border border-white/10">
                    <button
                      onClick={() => {
                        setSplitStyle('axial');
                        setCutaway((prev) => (prev < 0.1 ? 0.65 : prev));
                      }}
                      className={cn(
                        'px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider flex items-center gap-1',
                        splitStyle === 'axial'
                          ? 'bg-cyan-500 text-black'
                          : 'text-white/70 hover:text-white'
                      )}
                    >
                      <Columns2 size={10} />
                      <span>Half-Split</span>
                    </button>
                    <button
                      onClick={() => {
                        setSplitStyle('strata');
                        setCutaway((prev) => (prev < 0.1 ? 0.65 : prev));
                      }}
                      className={cn(
                        'px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider flex items-center gap-1',
                        splitStyle === 'strata'
                          ? 'bg-cyan-500 text-black'
                          : 'text-white/70 hover:text-white'
                      )}
                    >
                      <Layers size={10} />
                      <span>Strata</span>
                    </button>
                  </div>
                )}
              </div>

              <button
                onClick={() => setDockExpanded((d) => !d)}
                className="text-[11px] font-bold text-cyan-300 hover:underline whitespace-nowrap"
              >
                {dockExpanded ? 'Collapse Controls ▾' : 'Show Controls ▴'}
              </button>
            </div>

            {/* Expandable Inline Architecture Notes (inside bottom dock, never blocks 3D view) */}
            {detailsOpen && (
              <div className="mt-2 pt-2 border-t border-white/10 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <p className="text-xs text-white/80 leading-relaxed flex-1">
                    <strong className="text-amber-300 uppercase tracking-wider text-[10px] mr-1.5">
                      {selectedPart.era}:
                    </strong>
                    {selectedPart.summary}
                  </p>
                  <p className="text-[11px] text-cyan-300/95 bg-cyan-500/10 border border-cyan-500/25 rounded-lg px-2.5 py-1.5 sm:max-w-xs">
                    {selectedPart.engineeringNote}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.values(activeConfig.parts) as PartMetadata[]).map((part) => (
                    <button
                      key={part.id}
                      onClick={() => {
                        setSelectedPart(part);
                        recordInspection(part.id);
                        if (part.id === 'hypogeum' || part.id === 'dome' || part.id === 'sanctum') {
                          setCutaway((prev) => Math.max(prev, 0.72));
                        }
                        if (part.id === 'hypogeum') {
                          setLiftsDeployed(true);
                        }
                      }}
                      className={cn(
                        'px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors border',
                        selectedPart.id === part.id
                          ? 'bg-amber-400 text-black border-amber-300'
                          : 'bg-white/5 border-white/10 text-white/75 hover:bg-white/10'
                      )}
                    >
                      {part.name.split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {dockExpanded && (
              <div className="space-y-2.5 pt-2 mt-2 border-t border-white/10">
                {/* Mobile/Tablet Preset Row */}
                {navMode === 'orbit' && (
                  <div className="flex lg:hidden flex-wrap gap-1.5">
                    {activeConfig.presets.map((preset) => (
                      <button
                        key={preset.id}
                        onClick={() => applyPreset(preset)}
                        className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-[10px] font-bold text-white/80 transition-colors"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                )}

                {/* 3D Virtual Tour Interactive Player Bar */}
                {navMode === 'tour' && activeTourStop && (
                  <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-400/30 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                          3D Virtual Tour · Stop {activeTourStopIdx + 1}/{activeConfig.tourStops.length}: {activeTourStop.title}
                        </p>
                        <p className="text-[11px] text-white/85 truncate">{activeTourStop.caption}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => jumpToTourStop(activeTourStopIdx - 1)}
                          className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                          title="Previous Tour Stop"
                        >
                          <SkipBack size={13} />
                        </button>
                        <button
                          onClick={() => setTourPlaying((p) => !p)}
                          className="px-2.5 py-1.5 rounded-lg bg-amber-400 text-black text-[10px] font-black uppercase tracking-wider flex items-center gap-1"
                        >
                          {tourPlaying ? <Pause size={12} /> : <Play size={12} />}
                          <span>{tourPlaying ? 'Pause' : 'Play'}</span>
                        </button>
                        <button
                          onClick={() => jumpToTourStop(activeTourStopIdx + 1)}
                          className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                          title="Next Tour Stop"
                        >
                          <SkipForward size={13} />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {activeConfig.tourStops.map((stop, idx) => (
                        <button
                          key={stop.id}
                          onClick={() => jumpToTourStop(idx)}
                          className={cn(
                            'px-2 py-0.5 rounded-lg text-[10px] font-bold transition-colors border',
                            idx === activeTourStopIdx
                              ? 'bg-amber-400 text-black border-amber-300'
                              : 'bg-[#090e18]/80 border-white/10 text-white/75 hover:bg-white/10'
                          )}
                        >
                          {idx + 1}. {stop.title}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Walk-Through Directional Controls & Portal Jumps */}
                {navMode === 'walk' && (
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5 p-2 rounded-xl bg-emerald-500/10 border border-emerald-400/25">
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300 mr-1">
                        Walk (WASD + Drag):
                      </span>
                      <button
                        onPointerDown={() => setWalkHold('forward', true)}
                        onPointerUp={() => setWalkHold('forward', false)}
                        onPointerLeave={() => setWalkHold('forward', false)}
                        className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                        title="Move Forward (W)"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        onPointerDown={() => setWalkHold('back', true)}
                        onPointerUp={() => setWalkHold('back', false)}
                        onPointerLeave={() => setWalkHold('back', false)}
                        className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                        title="Move Back (S)"
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        onPointerDown={() => setWalkHold('left', true)}
                        onPointerUp={() => setWalkHold('left', false)}
                        onPointerLeave={() => setWalkHold('left', false)}
                        className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                        title="Strafe Left (A)"
                      >
                        <ArrowLeft size={13} />
                      </button>
                      <button
                        onPointerDown={() => setWalkHold('right', true)}
                        onPointerUp={() => setWalkHold('right', false)}
                        onPointerLeave={() => setWalkHold('right', false)}
                        className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                        title="Strafe Right (D)"
                      >
                        <ArrowRight size={13} />
                      </button>
                      <button
                        onPointerDown={() => setWalkHold('up', true)}
                        onPointerUp={() => setWalkHold('up', false)}
                        onPointerLeave={() => setWalkHold('up', false)}
                        className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                        title="Ascend (E / Space)"
                      >
                        <ChevronUp size={13} />
                      </button>
                      <button
                        onPointerDown={() => setWalkHold('down', true)}
                        onPointerUp={() => setWalkHold('down', false)}
                        onPointerLeave={() => setWalkHold('down', false)}
                        className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                        title="Descend (Q / Shift)"
                      >
                        <ChevronDown size={13} />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1">
                      {activeConfig.walkPortals.map((portal) => (
                        <button
                          key={portal.id}
                          onClick={() => handleTeleportPortal(portal)}
                          className="px-2 py-1 rounded-lg bg-[#090e18] hover:bg-emerald-500 hover:text-black border border-emerald-400/35 text-[10px] font-bold text-emerald-200 transition-colors whitespace-nowrap"
                        >
                          {portal.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-center">
                  {monument === 'aqueduct' ? (
                    <>
                      <label className="md:col-span-7 space-y-1 block">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-white/85 flex items-center gap-1.5">
                            <Droplets size={13} className="text-cyan-400" />
                            Channel Slope Gradient
                          </span>
                          <span className="font-black text-cyan-300 tabular-nums">
                            {aqueductSlope.toFixed(1)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.2}
                          max={2.5}
                          step={0.1}
                          value={aqueductSlope}
                          onChange={(e) => setAqueductSlope(parseFloat(e.target.value))}
                          className="w-full accent-cyan-400 cursor-pointer"
                        />
                      </label>
                      <div className="md:col-span-5 flex items-center justify-between px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
                        <span className="text-xs text-white/75 font-semibold">
                          Estimated City Supply
                        </span>
                        <span className="text-sm font-black text-emerald-300 tabular-nums">
                          {(flowLitersPerDay / 1_000_000).toFixed(1)}M L / day
                        </span>
                      </div>
                    </>
                  ) : monument === 'colosseum' ? (
                    <>
                      <label className="md:col-span-4 space-y-1 block">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-white/85">
                            {splitStyle === 'axial' ? 'Axial Half-Split' : 'Strata Explode'}
                          </span>
                          <span className="font-black text-cyan-300 tabular-nums">
                            {Math.round(cutaway * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.02}
                          value={cutaway}
                          onChange={(e) => {
                            setCutaway(parseFloat(e.target.value));
                            recordInspection('hypogeum');
                          }}
                          className="w-full accent-cyan-400 cursor-pointer"
                        />
                      </label>

                      <label className="md:col-span-4 space-y-1 block">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-white/85">Velarium Sun Sails</span>
                          <span className="font-black text-amber-300 tabular-nums">
                            {Math.round(velariumOpen * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.02}
                          value={velariumOpen}
                          onChange={(e) => {
                            setVelariumOpen(parseFloat(e.target.value));
                            recordInspection('velarium');
                          }}
                          className="w-full accent-amber-400 cursor-pointer"
                        />
                      </label>

                      <div className="md:col-span-4 flex items-center justify-end">
                        <button
                          onClick={() => {
                            setLiftsDeployed((prev) => !prev);
                            recordInspection('hypogeum');
                            recordInspection('arena');
                          }}
                          className={cn(
                            'w-full px-3 py-2 rounded-xl border text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-colors',
                            liftsDeployed
                              ? 'bg-amber-400 text-black border-amber-300'
                              : 'bg-white/5 border-white/15 text-amber-200 hover:bg-white/10'
                          )}
                        >
                          <ArrowUpFromLine size={14} />
                          <span>{liftsDeployed ? 'Retract Lifts & Winches' : 'Deploy Lifts & Winches'}</span>
                        </button>
                      </div>
                      <div className="md:col-span-12 pt-2 border-t border-white/10 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-white/75">
                        <span className="font-bold uppercase tracking-wider text-amber-300">Historical Basis:</span>
                        <span><strong className="text-emerald-300">Surviving:</strong> Outer travertine shell, inner brick piers, hypogeum core</span>
                        <span><strong className="text-sky-300">Archaeologically Supported:</strong> Basalt Via Sacra, Meta Sudans base, Triumphal Arch</span>
                        <span><strong className="text-amber-200">Reconstructed:</strong> Arena floor, marble cavea, surrounding tabernae &amp; insulae</span>
                        <span><strong className="text-slate-300">Uncertain:</strong> Velarium rigging detail &amp; timber lift count</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <label className="md:col-span-6 space-y-1 block">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-white/85">
                            Mausoleum &amp; Double-Dome Split
                          </span>
                          <span className="font-black text-cyan-300 tabular-nums">
                            {Math.round(cutaway * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.02}
                          value={cutaway}
                          onChange={(e) => {
                            setCutaway(parseFloat(e.target.value));
                            recordInspection('dome');
                            recordInspection('sanctum');
                          }}
                          className="w-full accent-cyan-400 cursor-pointer"
                        />
                      </label>
                      <div className="md:col-span-6 flex items-center justify-between px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
                        <span className="text-xs text-white/75 font-semibold flex items-center gap-1.5">
                          <Sparkles size={13} className="text-amber-300" />
                          Split marble shells to inspect inner brick dome &amp; cenotaphs
                        </span>
                        <span className="text-xs font-black text-amber-300 tabular-nums">
                          1648 CE
                        </span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
