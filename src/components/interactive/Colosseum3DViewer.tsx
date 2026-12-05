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
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { grantGrindOSXp } from '../../services/ecosystemService';
import { createProceduralTextures } from './colosseumTextures';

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
    subtitle: '80 CE · Travertine, Earth Plaza, Pozzolana Concrete & Cedar Rigging',
    era: 'Classical Rome',
    presets: [
      { id: 'overview', label: 'Aerial Orbit', position: [25, 14, 24], target: [0, 2.2, 0] },
      { id: 'split', label: 'Split Section', position: [23, 9.5, 4.5], target: [0, 2.4, 0] },
      { id: 'hypogeum', label: 'Hypogeum Vaults', position: [9.5, 6.8, 9.5], target: [0, 0.5, 0] },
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
        caption: 'Approaching the 4-story travertine facade across the packed earth plaza and Roman pines.',
        partId: 'arcade',
        tStart: 0.0,
        splitStyle: 'strata',
        cutaway: 0,
        liftsDeployed: false,
      },
      {
        id: 'archway',
        title: 'Porta Triumphalis Portal',
        caption: 'Passing straight through one of 76 numbered ground-floor travertine archways.',
        partId: 'arcade',
        tStart: 0.17,
        splitStyle: 'strata',
        cutaway: 0,
        liftsDeployed: false,
      },
      {
        id: 'arena',
        title: 'Arena Sand & Opening Trapdoors',
        caption: 'Emerging onto the timber-and-sand harena floor as bronze counterweight trapdoors swing open.',
        partId: 'arena',
        tStart: 0.34,
        splitStyle: 'strata',
        cutaway: 0.04,
        liftsDeployed: true,
      },
      {
        id: 'hypogeum',
        title: 'Subterranean Hypogeum Maze',
        caption: 'Strata layers lift apart to expose two stories of stone corridors and rising bronze winch cages.',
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
        title: 'Velarium Shade Rigging & Skyline',
        caption: 'Soaring above cedar masts and linen sail canopies framed by the sunlit Roman horizon.',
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
        name: 'Travertine Arched Facade & Vomitoria',
        era: '80 CE',
        summary: 'Four-story outer travertine ring featuring 240 semicircular load-bearing arches and radial barrel-vaulted corridors.',
        engineeringNote: 'Switch to Walk Through or 3D Virtual Tour to pass right through the open East archway.',
      },
      cavea: {
        id: 'cavea',
        name: 'Stepped Marble Cavea & Imperial Box',
        era: 'Tiered Seating',
        summary: 'Concentric sloped marble seating tiers divided by social rank from the Emperor’s marble podium up to the attic.',
        engineeringNote: 'Use Half-Split to cleave the entire Colosseum cleanly down its axis and inspect the interior cross-section.',
      },
      arena: {
        id: 'arena',
        name: 'Timber Deck, Sand & Trapdoors',
        era: 'Removable Floor',
        summary: 'Heavy pine planking topped with raked yellow sand (harena) embedded with hinged bronze-rimmed trapdoors.',
        engineeringNote: 'Click any trapdoor on the sand or press Deploy Lifts to swing open the hatches and raise elevator platforms.',
      },
      hypogeum: {
        id: 'hypogeum',
        name: 'Underground Hypogeum Labyrinth',
        era: 'Domitian Addition',
        summary: 'Two-story subterranean stone maze housing bronze counterweight winch cages, prop corridors, and animal ramps.',
        engineeringNote: 'Split the monument open or deploy the lifts to watch bronze cages rise cleanly through the arena floor.',
      },
      velarium: {
        id: 'velarium',
        name: 'Retractable Velarium Awning',
        era: 'Naval Rigging',
        summary: 'Cedar masts socketed into stone corbels carried billowing linen shade sails rigged by Roman fleet sailors.',
        engineeringNote: 'Adjust the Velarium Sun Sails slider to retract or unfurl all 24 radial canvas sectors.',
      },
    },
  },
  aqueduct: {
    title: 'Three-Tier Roman Aqueduct',
    subtitle: 'Pont du Gard Engineering · River Canyon Earth & Hydraulic Arches',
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
        title: 'Earthen River Gorge Overview',
        caption: 'Surveying the 49-meter bridge anchored into muddy clay embankments and rocky river soil.',
        partId: 'piers',
        tStart: 0.0,
      },
      {
        id: 'cutwaters',
        title: 'Triangular Flood Cutwaters',
        caption: 'Sweeping low over the flowing river to inspect angled cutwater noses that deflect flood surges.',
        partId: 'piers',
        tStart: 0.22,
      },
      {
        id: 'underarch',
        title: 'Through the Compression Arches',
        caption: 'Gliding right beneath the lower voussoir stone arch barrel where vertical weight transfers sideways.',
        partId: 'arches',
        tStart: 0.45,
      },
      {
        id: 'specus',
        title: 'Specus Hydraulic Channel',
        caption: 'Climbing to the top conduit carrying 40 million liters of fresh spring water daily by gravity alone.',
        partId: 'specus',
        tStart: 0.72,
      },
    ],
    parts: {
      piers: {
        id: 'piers',
        name: 'Riverbed Masonry Piers & Soil Banks',
        era: 'Ashlar Dry-Stone',
        summary: 'Triangular cutwater noses anchored in compacted river earth slice flood currents to prevent erosion.',
        engineeringNote: 'Six-ton limestone blocks fit together using friction alone without mortar in the lower tiers.',
      },
      arches: {
        id: 'arches',
        name: 'Voussoir Compression Arches',
        era: 'Keystone Physics',
        summary: 'Wedge-shaped stone blocks redirect vertical roof weight cleanly into lateral thrust down each pier.',
        engineeringNote: 'Triple-stacked open arches minimize wind drag while crossing deep river gorges.',
      },
      specus: {
        id: 'specus',
        name: 'Specus Hydraulic Channel',
        era: 'Opus Signinum',
        summary: 'Enclosed limestone conduit lined with waterproof crushed-tile hydraulic mortar carrying 40M liters daily.',
        engineeringNote: 'Adjust Channel Slope below to observe gravity-driven water velocity shift along the conduit.',
      },
    },
  },
  tajmahal: {
    title: 'Taj Mahal Mausoleum Cutaway',
    subtitle: '1648 CE · Makrana Marble Double Dome, Red Sandstone Terrace & Charbagh Gardens',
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
        title: 'Charbagh Gardens & Reflecting Pool',
        caption: 'Gliding above emerald lawns, earth garden beds, and cypress trees lining the Yamuna reflecting canal.',
        partId: 'gardens',
        tStart: 0.0,
        cutaway: 0,
      },
      {
        id: 'pishtaq',
        title: 'Pointed Pishtaq Portal & Red Sandstone',
        caption: 'Passing across the Sikri red sandstone terrace straight through the towering marble Pishtaq arch.',
        partId: 'pishtaq',
        tStart: 0.2,
        cutaway: 0,
      },
      {
        id: 'sanctum',
        title: 'Octagonal Jali Screen & Twin Cenotaphs',
        caption: 'Inside the luminous octagonal chamber housing the inlaid marble cenotaphs of Mumtaz Mahal and Shah Jahan.',
        partId: 'sanctum',
        tStart: 0.42,
        cutaway: 0.45,
      },
      {
        id: 'doubledome',
        title: 'Double-Shell Onion Dome Reveal',
        caption: 'Marble halves split open to reveal the hidden brick inner dome structurally supporting the towering outer onion dome.',
        partId: 'dome',
        tStart: 0.65,
        cutaway: 0.8,
      },
      {
        id: 'minarets',
        title: 'Four Outward-Leaning Minarets',
        caption: 'Rising past the four tapered corner minarets built to lean outward cleanly away from the tomb during earthquakes.',
        partId: 'minarets',
        tStart: 0.85,
        cutaway: 0.15,
      },
    ],
    parts: {
      pishtaq: {
        id: 'pishtaq',
        name: 'Pishtaq Arches & Red Sandstone Plinth',
        era: '1648 CE',
        summary: 'Monumental pointed Mughal iwan archways inlaid with jasper and jade sit atop a red Sikri sandstone foundation.',
        engineeringNote: 'Walk straight through the open South Pishtaq archway or open Split Reveal to part the mausoleum.',
      },
      dome: {
        id: 'dome',
        name: 'Double-Shell Makrana Onion Dome',
        era: 'Lotus & Kalash',
        summary: 'An iconic bulbous white marble outer dome crowned by a gilded finial rises over a hidden brick inner structural vault.',
        engineeringNote: 'Drag Monument Split past 50% to cleave the outer dome cleanly in half and inspect the inner structural dome!',
      },
      minarets: {
        id: 'minarets',
        name: 'Four Outward-Leaning Minarets',
        era: 'Seismic Design',
        summary: 'Four slender three-tiered marble towers rise symmetrically from the corners of the raised chabutra platform.',
        engineeringNote: 'Each minaret leans ~2° outward deliberately so an earthquake collapse would fall clear of the main tomb.',
      },
      sanctum: {
        id: 'sanctum',
        name: 'Jali Screen & Inlaid Cenotaphs',
        era: 'Pietra Dura',
        summary: 'Carved octagonal marble latticework surrounds the twin cenotaphs of Mumtaz Mahal and Emperor Shah Jahan.',
        engineeringNote: 'Open Monument Split or step through Walk Portal #3 to stand inside the central sanctuary.',
      },
      gardens: {
        id: 'gardens',
        name: 'Charbagh Earth Gardens & Pool',
        era: 'Paradise Symmetry',
        summary: 'Four-part Persian garden geometry of grass lawns, compacted soil beds, cypress avenues, and reflecting canals.',
        engineeringNote: 'Use the Charbagh Gardens walk portal or 3D Virtual Tour to stroll down the central water reflection axis.',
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
  const [zenMode, setZenMode] = useState<boolean>(false);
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

  const cameraGoalRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(25, 14, 24),
    target: new THREE.Vector3(0, 2.2, 0),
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

  // Keyboard navigation for Walk Through mode
  useEffect(() => {
    const updateKey = (code: string, isDown: boolean): boolean => {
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
      if (liveParamsRef.current.navMode !== 'walk') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (updateKey(e.code, true)) {
        e.preventDefault();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      updateKey(e.code, false);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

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
    const nightHorizonHex = new THREE.Color('#1d1410');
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
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4.2;
    controls.maxDistance = 58;
    controls.maxPolarAngle = Math.PI * 0.488; // keep camera cleanly above earth horizon
    controls.target.set(0, 2.2, 0);

    const onControlStart = () => {
      cameraGoalRef.current.active = false;
    };
    controls.addEventListener('start', onControlStart);

    // Track disposable geometries, materials, and shaders for cleanup
    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // =========================================================
    // SKY DOME FOR HORIZON REFERENCE (Daylight Sky & Night Dome)
    // =========================================================
    const skyUniforms = {
      uHorizonColor: { value: dayHorizonHex.clone() },
      uMidColor: { value: new THREE.Color('#7eb7e6') },
      uZenithColor: { value: new THREE.Color('#21528c') },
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

          void main() {
            vec3 dir = normalize(vWorldDir);
            float h = clamp(dir.y, 0.0, 1.0);

            // Smooth atmospheric gradient from warm dusty horizon to crisp azure sky
            vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.24, h));
            col = mix(col, uZenithColor, smoothstep(0.22, 0.85, h));

            // Distant horizon haze band right at eye level for clear skyline reference
            float horizonBand = exp(-abs(dir.y) * 14.0);
            col = mix(col, uHorizonColor * 1.05, horizonBand * 0.55);

            // Soft drifting horizon clouds during daylight
            if (dir.y > 0.03) {
              vec2 cloudUv = dir.xz / (dir.y + 0.28) * 1.4 + vec2(uTime * 0.008, uTime * 0.003);
              float c1 = sin(cloudUv.x * 2.1 + cos(cloudUv.y * 1.7)) * cos(cloudUv.y * 1.9);
              float c2 = sin(cloudUv.x * 4.3 - cloudUv.y * 3.1) * 0.5;
              float cloud = smoothstep(0.25, 0.78, (c1 + c2) * 0.5 + 0.35);
              float cloudFade = smoothstep(0.03, 0.22, dir.y) * (1.0 - smoothstep(0.55, 0.95, dir.y));
              vec3 cloudTint = mix(vec3(0.98, 0.96, 0.92), vec3(0.22, 0.20, 0.24), uNightFactor);
              col = mix(col, cloudTint, cloud * cloudFade * 0.42);
            }

            // Sun / Moon disc + atmospheric corona glow
            float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
            float glow = pow(sunDot, 12.0) * 0.35 + pow(sunDot, 180.0) * 1.1;
            col += uSunColor * glow;

            // Subtle upper-sky stars in Torchlight / Night mode
            if (uNightFactor > 0.1 && dir.y > 0.08) {
              vec2 grid = floor(dir.xz / max(dir.y + 0.3, 0.3) * 65.0);
              float s = hash(grid);
              if (s > 0.992) {
                float twinkle = 0.65 + 0.35 * sin(uTime * 2.2 + s * 40.0);
                col += vec3(0.95, 0.92, 0.85) * uNightFactor * twinkle * smoothstep(0.08, 0.35, dir.y);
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
    // LIGHTING RIG (Warm Key Sun + Cool/Earthly Bounce Hemisphere)
    // =========================================================
    const hemiLight = new THREE.HemisphereLight('#c8e2ff', '#7c5d3d', 1.05);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight('#fff2d6', 2.6);
    dirLight.position.set(24, 30, 18);
    if (!isSoftwareGl) {
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.set(1024, 1024);
      dirLight.shadow.camera.near = 5;
      dirLight.shadow.camera.far = 95;
      const d = 28;
      dirLight.shadow.camera.left = -d;
      dirLight.shadow.camera.right = d;
      dirLight.shadow.camera.top = d;
      dirLight.shadow.camera.bottom = -d;
      dirLight.shadow.bias = -0.0005;
    }
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight('#7cc0ff', 0.6);
    rimLight.position.set(-22, 14, -20);
    scene.add(rimLight);

    const torchLightA = new THREE.PointLight('#ff9a3c', 0, 38, 1.25);
    torchLightA.position.set(0, 3.8, 0);
    scene.add(torchLightA);

    const torchLightB = new THREE.PointLight('#ff7b29', 0, 30, 1.4);
    torchLightB.position.set(9.5, 4.4, -5.5);
    scene.add(torchLightB);

    // =========================================================
    // ARCHITECTURAL & EARTHLY MATERIALS
    // =========================================================
    const earthDirtMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.earthDirt,
        color: '#8f6c4a',
        roughness: 0.96,
        metalness: 0.02,
      })
    );
    const grassMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.grass,
        color: '#6e9c4c',
        roughness: 0.9,
        metalness: 0.02,
      })
    );
    const redSandstoneMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.redSandstone,
        color: '#b85745',
        roughness: 0.82,
        metalness: 0.04,
      })
    );
    const whiteMarbleMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.whiteMarble,
        color: '#faf6ef',
        roughness: 0.36,
        metalness: 0.08,
      })
    );
    const innerBrickMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.warmStone,
        color: '#b87654',
        roughness: 0.88,
        metalness: 0.03,
      })
    );
    const travertineMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.travertine,
        color: '#ebdac0',
        roughness: 0.74,
        metalness: 0.05,
      })
    );
    const warmStoneMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.warmStone,
        color: '#ccb28c',
        roughness: 0.8,
        metalness: 0.04,
      })
    );
    const darkMarbleMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.marbleSteps,
        color: '#8d7a64',
        roughness: 0.65,
        metalness: 0.08,
      })
    );
    const marbleStepsMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.marbleSteps,
        color: '#efe3cb',
        roughness: 0.58,
        metalness: 0.07,
      })
    );
    const sandMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.sand,
        color: '#efd199',
        roughness: 0.94,
        metalness: 0.02,
      })
    );
    const cedarMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.wood,
        color: '#9c683f',
        roughness: 0.82,
        metalness: 0.05,
      })
    );
    const linenMat = track(
      new THREE.MeshStandardMaterial({
        color: '#f2e8cf',
        roughness: 0.86,
        metalness: 0.02,
        side: THREE.DoubleSide,
      })
    );
    const bronzeMat = track(
      new THREE.MeshStandardMaterial({
        color: '#d4923e',
        roughness: 0.34,
        metalness: 0.85,
      })
    );
    const goldMat = track(
      new THREE.MeshStandardMaterial({
        color: '#f5c249',
        roughness: 0.22,
        metalness: 0.92,
        emissive: '#4d3200',
        emissiveIntensity: 0.22,
      })
    );
    const waterMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.water,
        color: '#42c4ef',
        roughness: 0.16,
        metalness: 0.35,
        emissive: '#0c5c7a',
        emissiveIntensity: 0.28,
      })
    );
    const foliageMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.grass,
        color: '#4e7b38',
        roughness: 0.86,
        metalness: 0.02,
      })
    );
    const rockMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.warmStone,
        color: '#8e7d6c',
        roughness: 0.92,
        metalness: 0.04,
      })
    );

    // =========================================================
    // NATURAL EARTHLY TERRAIN, DIRT, BOULDERS & FOLIAGE HORIZON
    // =========================================================
    const terrainGeo = track(new THREE.PlaneGeometry(240, 240, 68, 68));
    terrainGeo.rotateX(-Math.PI / 2);
    const tPos = terrainGeo.attributes.position;
    for (let i = 0; i < tPos.count; i++) {
      const vx = tPos.getX(i);
      const vz = tPos.getZ(i);
      const dist = Math.hypot(vx, vz);
      // Flat central earth pad up to r=24; rolling hills rising cleanly toward horizon outside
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

    // Contact shadow anchor disc right beneath central monuments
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

    // Packed grass meadows & earthen soil berms surrounding the monument pad
    const outerGrassPatchGeo = track(new THREE.RingGeometry(17.5, 42, 48, 4));
    outerGrassPatchGeo.rotateX(-Math.PI / 2);
    const outerGrassRing = new THREE.Mesh(outerGrassPatchGeo, grassMat);
    outerGrassRing.position.y = -0.005;
    outerGrassRing.receiveShadow = !isSoftwareGl;
    scene.add(outerGrassRing);

    // Instanced weathered earth rocks & cypress/pine trees circling the distant perimeter
    const rockCount = 46;
    const rockInstGeo = track(new THREE.DodecahedronGeometry(0.85, 1));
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
      _dummy.position.set(px, Math.max(0, hillY) + 0.15, pz);
      _dummy.rotation.set(i * 0.7, i * 1.3, 0);
      const sx = 0.55 + ((i * 7) % 10) * 0.11;
      const sy = 0.38 + ((i * 5) % 8) * 0.07;
      _dummy.scale.set(sx, sy, sx * 0.85);
      _dummy.updateMatrix();
      rockInstances.setMatrixAt(i, _dummy.matrix);
      _tint.setHSL(0.08, 0.16, 0.45 + ((i * 11) % 20) * 0.015);
      rockInstances.setColorAt(i, _tint);
    }
    rockInstances.computeBoundingSphere();
    scene.add(rockInstances);

    const treeCount = 42;
    const trunkInstances = new THREE.InstancedMesh(
      track(new THREE.CylinderGeometry(0.16, 0.24, 2.2, 7)),
      cedarMat,
      treeCount
    );
    const canopyInstances = new THREE.InstancedMesh(
      track(new THREE.ConeGeometry(1.15, 4.4, 8)),
      foliageMat,
      treeCount
    );
    trunkInstances.castShadow = !isSoftwareGl;
    canopyInstances.castShadow = !isSoftwareGl;
    canopyInstances.receiveShadow = !isSoftwareGl;

    for (let i = 0; i < treeCount; i++) {
      const ang = ((i + 0.4) / treeCount) * Math.PI * 2;
      const rad = 26 + ((i * 23) % 42);
      const px = Math.cos(ang) * rad;
      const pz = Math.sin(ang) * rad;
      const hillY =
        THREE.MathUtils.smoothstep(rad, 24, 95) *
        (Math.sin(px * 0.065) * Math.cos(pz * 0.058) * 3.8);
      const groundY = Math.max(0, hillY);
      const scale = 0.82 + ((i * 13) % 10) * 0.06;

      _dummy.position.set(px, groundY + 1.0 * scale, pz);
      _dummy.rotation.set(0, ang, 0);
      _dummy.scale.set(scale, scale, scale);
      _dummy.updateMatrix();
      trunkInstances.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(px, groundY + 3.4 * scale, pz);
      _dummy.scale.set(scale, scale, scale);
      _dummy.updateMatrix();
      canopyInstances.setMatrixAt(i, _dummy.matrix);
      _tint.setHSL(0.27, 0.38, 0.28 + ((i * 7) % 15) * 0.014);
      canopyInstances.setColorAt(i, _tint);
    }
    trunkInstances.computeBoundingSphere();
    canopyInstances.computeBoundingSphere();
    scene.add(trunkInstances, canopyInstances);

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

    const createHalfRingGeo = (
      innerR: number,
      outerR: number,
      height: number,
      startAngle: number,
      endAngle: number
    ) => {
      const shape = new THREE.Shape();
      shape.absarc(0, 0, outerR, startAngle, endAngle, false);
      shape.lineTo(Math.cos(endAngle) * innerR, Math.sin(endAngle) * innerR);
      shape.absarc(0, 0, innerR, endAngle, startAngle, true);
      shape.closePath();

      const geo = track(
        new THREE.ExtrudeGeometry(shape, {
          depth: height,
          bevelEnabled: false,
          curveSegments: 24,
        })
      );
      geo.rotateX(Math.PI / 2);
      return geo;
    };

    const createArchBayGeo = (
      bayWidth: number,
      bayHeight: number,
      archRadius: number,
      archSpringY: number,
      depth: number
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
          bevelEnabled: false,
          curveSegments: 14,
        })
      );
      geo.translate(0, 0, -depth * 0.5);
      return geo;
    };

    // Pointed Mughal Iwan Pishtaq wall arch helper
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
          bevelEnabled: false,
          curveSegments: 16,
        })
      );
      geo.translate(0, 0, -depth * 0.5);
      return geo;
    };

    // =========================================================
    // MONUMENT 1: COLOSSEUM GROUP (SPLITTABLE & WALKABLE)
    // =========================================================
    const colosseumGroup = new THREE.Group();
    scene.add(colosseumGroup);

    // Roman packed dirt plaza road leading up to East Portal
    const romanDirtRoad = new THREE.Mesh(
      track(new THREE.BoxGeometry(16, 0.08, 4.2)),
      earthDirtMat
    );
    romanDirtRoad.position.set(17, 0.03, 0.8);
    romanDirtRoad.receiveShadow = !isSoftwareGl;
    colosseumGroup.add(romanDirtRoad);

    const ELLIPSE_X = 1.22;
    const ELLIPSE_Z = 0.96;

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
      track(new THREE.CylinderGeometry(6.8, 6.8, 0.24, 40)),
      darkMarbleMat
    );
    hypFloor.scale.set(ELLIPSE_X, 1, ELLIPSE_Z);
    hypFloor.position.y = 0.12;
    colHypogeumGroup.add(hypFloor);

    const hypWallGeo = track(new THREE.BoxGeometry(1.05, 1.38, 0.22));
    for (let ring = 0; ring < 2; ring++) {
      const r = ring === 0 ? 2.65 : 4.85;
      const segs = ring === 0 ? 12 : 20;
      for (let i = 0; i < segs; i++) {
        if (i % 3 === 0) continue;
        const a = (i / segs) * Math.PI * 2;
        const w = new THREE.Mesh(hypWallGeo, warmStoneMat);
        w.position.set(Math.cos(a) * r * ELLIPSE_X, 0.92, Math.sin(a) * r * ELLIPSE_Z);
        w.rotation.y = -a + Math.PI / 2;
        colHypogeumGroup.add(w);
      }
    }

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
    const cageFloorGeo = track(new THREE.BoxGeometry(1.02, 0.14, 1.02));
    const cagePostGeo = track(new THREE.BoxGeometry(0.08, 0.95, 0.08));
    const cageCapGeo = track(new THREE.BoxGeometry(1.06, 0.1, 1.06));
    const guideRailGeo = track(new THREE.BoxGeometry(0.09, 1.65, 0.09));

    liftCoords.forEach(([lx, lz]) => {
      const gPostL = new THREE.Mesh(guideRailGeo, cedarMat);
      gPostL.position.set(lx - 0.56, 0.95, lz);
      const gPostR = new THREE.Mesh(guideRailGeo, cedarMat);
      gPostR.position.set(lx + 0.56, 0.95, lz);
      colHypogeumGroup.add(gPostL, gPostR);

      const cageGroup = new THREE.Group();
      cageGroup.position.set(lx, 0.52, lz);
      const cBase = new THREE.Mesh(cageFloorGeo, cedarMat);
      const cCap = new THREE.Mesh(cageCapGeo, bronzeMat);
      cCap.position.y = 0.92;
      cageGroup.add(cBase, cCap);

      const postOffsets: Array<[number, number]> = [
        [-0.44, -0.44],
        [0.44, -0.44],
        [-0.44, 0.44],
        [0.44, 0.44],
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

    // Arena Deck North & South Halves + Interactive Trapdoors
    const deckHalfWoodN = createHalfRingGeo(0.02, 6.62, 0.24, Math.PI, Math.PI * 2);
    const deckHalfWoodS = createHalfRingGeo(0.02, 6.62, 0.24, 0, Math.PI);
    const deckHalfSandN = createHalfRingGeo(0.02, 6.48, 0.12, Math.PI, Math.PI * 2);
    const deckHalfSandS = createHalfRingGeo(0.02, 6.48, 0.12, 0, Math.PI);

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
    const trapFrameGeo = track(new THREE.BoxGeometry(1.22, 0.16, 1.22));
    const trapDoorLeafGeo = track(new THREE.BoxGeometry(1.06, 0.14, 1.06));
    const trapRimGeo = track(new THREE.BoxGeometry(1.12, 0.08, 0.1));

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
      rim.position.set(0, 0.05, 1.0);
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
      const geoN = createHalfRingGeo(tier.inner, tier.outer, tier.h, Math.PI, Math.PI * 2);
      const meshN = new THREE.Mesh(geoN, tier.mat);
      meshN.scale.set(ELLIPSE_X, 1, ELLIPSE_Z);
      meshN.position.y = tier.y + tier.h;
      colCaveaNorth.add(meshN);

      const geoS = createHalfRingGeo(tier.inner, tier.outer, tier.h, 0, Math.PI);
      const meshS = new THREE.Mesh(geoS, tier.mat);
      meshS.scale.set(ELLIPSE_X, 1, ELLIPSE_Z);
      meshS.position.y = tier.y + tier.h;
      colCaveaSouth.add(meshS);
    });

    const pulvinarBase = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.6, 0.9, 1.5)),
      marbleStepsMat
    );
    pulvinarBase.position.set(0, 3.25, -7.85);
    const pulvinarCanopy = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, 0.2, 1.7)), goldMat);
    pulvinarCanopy.position.set(0, 4.95, -7.85);
    const pColGeo = track(new THREE.CylinderGeometry(0.11, 0.13, 1.65, 10));
    [-1.15, 1.15].forEach((px) => {
      const pc = new THREE.Mesh(pColGeo, travertineMat);
      pc.position.set(px, 4.1, -7.25);
      colCaveaNorth.add(pc);
    });
    colCaveaNorth.add(pulvinarBase, pulvinarCanopy);

    tagPart(colCaveaNorth, 'cavea');
    tagPart(colCaveaSouth, 'cavea');

    // Outer Travertine Arched Arcade + Vaulted Corridors
    const outerPiers = 36;
    const groundArchGeo = createArchBayGeo(2.14, 2.08, 0.64, 1.24, 0.72);
    const upperArchGeo = createArchBayGeo(2.14, 2.04, 0.56, 1.2, 0.68);
    const corniceGeo = track(new THREE.BoxGeometry(2.22, 0.15, 0.84));
    const engagedColGeo = track(new THREE.CylinderGeometry(0.12, 0.14, 1.94, 10));
    const atticWallGeo = track(new THREE.BoxGeometry(2.14, 1.48, 0.56));
    const shieldGeo = track(new THREE.CylinderGeometry(0.24, 0.24, 0.09, 14));
    shieldGeo.rotateX(Math.PI / 2);
    const innerVaultGeo = createArchBayGeo(1.88, 2.15, 0.58, 1.28, 0.64);
    const vaultCeilingGeo = track(new THREE.BoxGeometry(1.9, 0.24, 1.85));

    const facadeSlices: THREE.Group[] = [];
    for (let i = 0; i < outerPiers; i++) {
      const theta = ((i + 0.5) / outerPiers) * Math.PI * 2;
      const isNorth = Math.sin(theta) < 0;

      const sliceGroup = new THREE.Group();
      sliceGroup.position.set(Math.cos(theta) * 11.45 * ELLIPSE_X, 0, Math.sin(theta) * 11.45 * ELLIPSE_Z);
      sliceGroup.rotation.y = -theta + Math.PI / 2;

      const gArch = new THREE.Mesh(groundArchGeo, travertineMat);
      const gCornice = new THREE.Mesh(corniceGeo, warmStoneMat);
      gCornice.position.set(0, 2.06, 0);
      const colL = new THREE.Mesh(engagedColGeo, travertineMat);
      colL.position.set(-0.92, 0.98, 0.36);
      const colR = new THREE.Mesh(engagedColGeo, travertineMat);
      colR.position.set(0.92, 0.98, 0.36);
      sliceGroup.add(gArch, gCornice, colL, colR);

      const innerVault = new THREE.Mesh(innerVaultGeo, warmStoneMat);
      innerVault.position.set(0, 0, -1.68);
      const corridorRoof = new THREE.Mesh(vaultCeilingGeo, warmStoneMat);
      corridorRoof.position.set(0, 2.05, -0.84);
      sliceGroup.add(innerVault, corridorRoof);

      for (let story = 1; story <= 2; story++) {
        const yBase = story * 2.12;
        const arch = new THREE.Mesh(upperArchGeo, travertineMat);
        arch.position.set(0, yBase, 0);
        const corn = new THREE.Mesh(corniceGeo, warmStoneMat);
        corn.position.set(0, yBase + 2.02, 0);
        const scL = new THREE.Mesh(engagedColGeo, travertineMat);
        scL.position.set(-0.92, yBase + 0.96, 0.35);
        const scR = new THREE.Mesh(engagedColGeo, travertineMat);
        scR.position.set(0.92, yBase + 0.96, 0.35);
        sliceGroup.add(arch, corn, scL, scR);
      }

      const attic = new THREE.Mesh(atticWallGeo, travertineMat);
      attic.position.set(0, 7.08, 0);
      const clipeus = new THREE.Mesh(shieldGeo, bronzeMat);
      clipeus.position.set(0, 7.08, 0.3);
      sliceGroup.add(attic, clipeus);

      sliceGroup.userData.isCutawaySector = theta > 0.12 && theta < 1.62;
      if (isNorth) colArcadeNorth.add(sliceGroup);
      else colArcadeSouth.add(sliceGroup);
      facadeSlices.push(sliceGroup);
    }
    tagPart(colArcadeNorth, 'arcade');
    tagPart(colArcadeSouth, 'arcade');

    // Velarium Cedar Masts & Linen Awning Sails
    const mastGeo = track(new THREE.CylinderGeometry(0.08, 0.11, 2.3, 8));
    const sailSectors: THREE.Mesh[] = [];
    const sailCount = 24;
    for (let i = 0; i < sailCount; i++) {
      const a0 = ((i + 0.5) / sailCount) * Math.PI * 2;
      const a1 = ((i + 1.36) / sailCount) * Math.PI * 2;
      const isNorth = Math.sin((a0 + a1) * 0.5) < 0;
      const targetGroup = isNorth ? colVelariumNorth : colVelariumSouth;

      const mast = new THREE.Mesh(mastGeo, cedarMat);
      mast.position.set(Math.cos(a0) * 11.45 * ELLIPSE_X, 8.45, Math.sin(a0) * 11.45 * ELLIPSE_Z);
      targetGroup.add(mast);

      const sailShape = new THREE.Shape();
      sailShape.moveTo(Math.cos(a0) * 11.15 * ELLIPSE_X, Math.sin(a0) * 11.15 * ELLIPSE_Z);
      sailShape.lineTo(Math.cos(a1) * 11.15 * ELLIPSE_X, Math.sin(a1) * 11.15 * ELLIPSE_Z);
      sailShape.lineTo(Math.cos(a1) * 6.95 * ELLIPSE_X, Math.sin(a1) * 6.95 * ELLIPSE_Z);
      sailShape.lineTo(Math.cos(a0) * 6.95 * ELLIPSE_X, Math.sin(a0) * 6.95 * ELLIPSE_Z);
      sailShape.closePath();

      const sailGeo = track(new THREE.ShapeGeometry(sailShape));
      sailGeo.rotateX(Math.PI / 2);
      const sailMesh = new THREE.Mesh(sailGeo, linenMat);
      sailMesh.position.y = 8.7;
      targetGroup.add(sailMesh);
      sailSectors.push(sailMesh);
    }
    tagPart(colVelariumNorth, 'velarium');
    tagPart(colVelariumSouth, 'velarium');

    // =========================================================
    // MONUMENT 2: ROMAN AQUEDUCT GROUP (WITH EARTH CANYON BANKS)
    // =========================================================
    const aqueductGroup = new THREE.Group();
    aqueductGroup.visible = false;
    scene.add(aqueductGroup);

    const aqPiersGroup = new THREE.Group();
    const aqArchesGroup = new THREE.Group();
    const aqSpecusGroup = new THREE.Group();
    aqueductGroup.add(aqPiersGroup, aqArchesGroup, aqSpecusGroup);

    // River trench & earthen clay embankments on both valley sides
    const river = new THREE.Mesh(track(new THREE.BoxGeometry(11.4, 0.22, 54)), waterMat);
    river.position.set(0, 0.12, 0);
    aqueductGroup.add(river);

    const bankGeo = track(new THREE.BoxGeometry(14, 1.35, 48));
    const bankLeft = new THREE.Mesh(bankGeo, earthDirtMat);
    bankLeft.position.set(-12.2, 0.55, 0);
    bankLeft.rotation.z = -0.09;
    const bankRight = new THREE.Mesh(bankGeo, earthDirtMat);
    bankRight.position.set(12.2, 0.55, 0);
    bankRight.rotation.z = 0.09;
    aqueductGroup.add(bankLeft, bankRight);

    const aqPierBaseGeo = track(new THREE.BoxGeometry(1.3, 4.0, 2.2));
    const aqCutwaterGeo = track(new THREE.ConeGeometry(1.1, 3.6, 4));
    const aqMidPierGeo = track(new THREE.BoxGeometry(1.05, 3.4, 1.8));
    const aqArchCrownGeo = track(new THREE.BoxGeometry(2.7, 0.65, 1.85));
    const aqTopArchGeo = track(new THREE.BoxGeometry(1.25, 1.25, 1.4));

    const spanXPositions = [-10.5, -7, -3.5, 0, 3.5, 7, 10.5];
    spanXPositions.forEach((x) => {
      const p1 = new THREE.Mesh(aqPierBaseGeo, travertineMat);
      p1.position.set(x, 2.0, 0);
      const cw = new THREE.Mesh(aqCutwaterGeo, warmStoneMat);
      cw.rotation.y = Math.PI / 4;
      cw.position.set(x, 1.8, 1.15);
      aqPiersGroup.add(p1, cw);

      const p2 = new THREE.Mesh(aqMidPierGeo, travertineMat);
      p2.position.set(x, 5.7, 0);
      aqArchesGroup.add(p2);
    });

    for (let i = 0; i < spanXPositions.length - 1; i++) {
      const midX = (spanXPositions[i] + spanXPositions[i + 1]) * 0.5;
      const archCrown1 = new THREE.Mesh(aqArchCrownGeo, warmStoneMat);
      archCrown1.position.set(midX, 3.85, 0);
      const archCrown2 = new THREE.Mesh(aqArchCrownGeo, travertineMat);
      archCrown2.position.set(midX, 7.35, 0);
      aqArchesGroup.add(archCrown1, archCrown2);
    }

    for (let i = -11; i <= 11; i += 1.65) {
      const pillar = new THREE.Mesh(aqTopArchGeo, warmStoneMat);
      pillar.position.set(i, 8.3, 0);
      aqArchesGroup.add(pillar);
    }
    tagPart(aqPiersGroup, 'piers');
    tagPart(aqArchesGroup, 'arches');

    const specusFloor = new THREE.Mesh(track(new THREE.BoxGeometry(24, 0.35, 1.55)), darkMarbleMat);
    specusFloor.position.set(0, 9.05, 0);
    const specusWallGeo = track(new THREE.BoxGeometry(24, 0.75, 0.2));
    const specusWallN = new THREE.Mesh(specusWallGeo, travertineMat);
    specusWallN.position.set(0, 9.5, -0.68);
    const specusWallS = new THREE.Mesh(specusWallGeo, travertineMat);
    specusWallS.position.set(0, 9.5, 0.68);
    const specusStream = new THREE.Mesh(track(new THREE.BoxGeometry(23.8, 0.24, 1.1)), waterMat);
    specusStream.position.set(0, 9.3, 0);
    aqSpecusGroup.add(specusFloor, specusWallN, specusWallS, specusStream);

    const waterDroplets: THREE.Mesh[] = [];
    const dropletGeo = track(new THREE.SphereGeometry(0.14, 8, 8));
    for (let i = 0; i < 28; i++) {
      const d = new THREE.Mesh(dropletGeo, waterMat);
      d.position.set(-11.5 + (i / 28) * 23, 9.48, ((i % 3) - 1) * 0.26);
      aqSpecusGroup.add(d);
      waterDroplets.push(d);
    }
    tagPart(aqSpecusGroup, 'specus');

    // =========================================================
    // MONUMENT 3: TAJ MAHAL MAUSOLEUM (SPLITTABLE & WALKABLE)
    // =========================================================
    const tajGroup = new THREE.Group();
    tajGroup.visible = false;
    scene.add(tajGroup);

    // Split groups (North -Z vs South +Z along Z=0)
    const tajNorth = new THREE.Group();
    const tajSouth = new THREE.Group();
    const tajSanctumGroup = new THREE.Group();
    const tajMinaretsGroup = new THREE.Group();
    const tajGardensGroup = new THREE.Group();
    tajGroup.add(tajGardensGroup, tajSanctumGroup, tajMinaretsGroup, tajNorth, tajSouth);

    // 3A. Agra Red Sandstone Foundation Terrace + Raised White Marble Chabutra Plinth
    const redTerrace = new THREE.Mesh(
      track(new THREE.BoxGeometry(21.4, 0.68, 21.4)),
      redSandstoneMat
    );
    redTerrace.position.y = 0.34;
    const marblePlinth = new THREE.Mesh(
      track(new THREE.BoxGeometry(16.6, 1.02, 16.6)),
      whiteMarbleMat
    );
    marblePlinth.position.y = 1.18;
    tajGardensGroup.add(redTerrace, marblePlinth);

    // Grand marble entrance staircase steps on South face (+Z)
    for (let s = 0; s < 5; s++) {
      const step = new THREE.Mesh(
        track(new THREE.BoxGeometry(4.2, 0.22, 0.45)),
        whiteMarbleMat
      );
      step.position.set(0, 0.72 + s * 0.2, 9.6 - s * 0.36);
      tajGardensGroup.add(step);
    }

    // 3B. Charbagh Earth Gardens, Lush Lawns, Cypress Walk & Reflecting Pool (+Z vista)
    const poolCurb = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.4, 0.24, 18.0)),
      whiteMarbleMat
    );
    poolCurb.position.set(0, 0.12, 18.8);
    const poolWater = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.5, 0.26, 17.2)),
      waterMat
    );
    poolWater.position.set(0, 0.14, 18.8);
    tajGardensGroup.add(poolCurb, poolWater);

    // Earth soil beds & green lawns flanking the reflecting pool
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

      // Garden cypress avenue lining the pool
      for (let zIdx = 0; zIdx < 4; zIdx++) {
        const treeZ = 12.2 + zIdx * 4.2;
        const cTrunk = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.11, 0.15, 0.9, 7)),
          cedarMat
        );
        cTrunk.position.set(side * 2.75, 0.45, treeZ);
        const cCrown = new THREE.Mesh(
          track(new THREE.ConeGeometry(0.55, 2.7, 8)),
          foliageMat
        );
        cCrown.position.set(side * 2.75, 2.0, treeZ);
        tajGardensGroup.add(cTrunk, cCrown);
      }
    });
    tagPart(tajGardensGroup, 'gardens');

    // 3C. Four Slender Outward-Leaning Octagonal Minarets
    const minRadius = 7.15;
    const minCorners: Array<[number, number, number, number]> = [
      [-minRadius, -minRadius, 0.022, -0.022],
      [minRadius, -minRadius, -0.022, -0.022],
      [-minRadius, minRadius, 0.022, 0.022],
      [minRadius, minRadius, -0.022, 0.022],
    ];
    const minBaseGeo = track(new THREE.CylinderGeometry(0.68, 0.78, 0.65, 8));
    const minShaftGeo = track(new THREE.CylinderGeometry(0.35, 0.56, 7.6, 8));
    const minBalconyGeo = track(new THREE.CylinderGeometry(0.64, 0.52, 0.22, 8));
    const minChhatriColGeo = track(new THREE.CylinderGeometry(0.05, 0.06, 0.95, 6));
    const minCupolaGeo = track(new THREE.SphereGeometry(0.42, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65));
    const minFinialGeo = track(new THREE.ConeGeometry(0.06, 0.75, 8));

    minCorners.forEach(([mx, mz, leanZ, leanX]) => {
      const mGroup = new THREE.Group();
      mGroup.position.set(mx, 1.69, mz);
      // Authentic slight outward seismic tilt
      mGroup.rotation.set(leanX, 0, leanZ);

      const mBase = new THREE.Mesh(minBaseGeo, whiteMarbleMat);
      mBase.position.y = 0.32;
      const mShaft = new THREE.Mesh(minShaftGeo, whiteMarbleMat);
      mShaft.position.y = 4.1;
      mGroup.add(mBase, mShaft);

      [2.6, 5.1, 7.6].forEach((by, bIdx) => {
        const balc = new THREE.Mesh(minBalconyGeo, whiteMarbleMat);
        balc.scale.setScalar(1 - bIdx * 0.08);
        balc.position.y = by;
        mGroup.add(balc);
      });

      for (let c = 0; c < 6; c++) {
        const ca = (c / 6) * Math.PI * 2;
        const col = new THREE.Mesh(minChhatriColGeo, whiteMarbleMat);
        col.position.set(Math.cos(ca) * 0.34, 8.1, Math.sin(ca) * 0.34);
        mGroup.add(col);
      }

      const cupola = new THREE.Mesh(minCupolaGeo, whiteMarbleMat);
      cupola.position.y = 8.65;
      const finial = new THREE.Mesh(minFinialGeo, goldMat);
      finial.position.y = 9.32;
      mGroup.add(cupola, finial);

      tajMinaretsGroup.add(mGroup);
    });
    tagPart(tajMinaretsGroup, 'minarets');

    // 3D. Stationary Inner Octagonal Jali Screen & Twin Cenotaph Sanctum (at Z=0, Y=1.69)
    const sanctumFloor = new THREE.Mesh(
      track(new THREE.CylinderGeometry(4.6, 4.6, 0.14, 8)),
      whiteMarbleMat
    );
    sanctumFloor.position.y = 1.76;
    tajSanctumGroup.add(sanctumFloor);

    // Carved marble Jali octagonal filigree piers with open view gaps
    const jaliPillarGeo = track(new THREE.BoxGeometry(0.18, 1.55, 0.72));
    const jaliRailGeo = track(new THREE.BoxGeometry(0.2, 0.22, 1.35));
    for (let j = 0; j < 8; j++) {
      const a = (j / 8) * Math.PI * 2 + Math.PI / 8;
      if (j === 1 || j === 2) continue; // front entrance gap toward +Z
      const jp = new THREE.Mesh(jaliPillarGeo, whiteMarbleMat);
      jp.position.set(Math.cos(a) * 2.35, 2.52, Math.sin(a) * 2.35);
      jp.rotation.y = -a;
      const jr = new THREE.Mesh(jaliRailGeo, marbleStepsMat);
      jr.position.set(Math.cos(a) * 2.35, 3.22, Math.sin(a) * 2.35);
      jr.rotation.y = -a;
      tajSanctumGroup.add(jp, jr);
    }

    // Twin Cenotaphs: Mumtaz Mahal (center) & Shah Jahan (slightly West, slightly taller)
    const cenotaphMumtazBase = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.85, 0.55, 1.5)),
      whiteMarbleMat
    );
    cenotaphMumtazBase.position.set(0.55, 2.08, 0);
    const cenotaphMumtazInlay = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.52, 0.22, 1.18)),
      goldMat
    );
    cenotaphMumtazInlay.position.set(0.55, 2.45, 0);

    const cenotaphShahBase = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.95, 0.72, 1.7)),
      whiteMarbleMat
    );
    cenotaphShahBase.position.set(-0.75, 2.16, 0);
    const cenotaphShahInlay = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.58, 0.24, 1.35)),
      goldMat
    );
    cenotaphShahInlay.position.set(-0.75, 2.62, 0);

    // Structural inner brick vault shell (exposed cleanly when outer marble onion dome splits apart!)
    const innerVaultShell = new THREE.Mesh(
      track(new THREE.SphereGeometry(3.25, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      innerBrickMat
    );
    innerVaultShell.position.y = 6.95;

    // Hanging bronze sanctuary lantern from inner dome
    const lampCord = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.03, 0.03, 3.8, 6)),
      bronzeMat
    );
    lampCord.position.set(0, 7.6, 0);
    const lampLantern = new THREE.Mesh(
      track(new THREE.OctahedronGeometry(0.32, 0)),
      goldMat
    );
    lampLantern.position.set(0, 5.65, 0);

    tajSanctumGroup.add(
      cenotaphMumtazBase,
      cenotaphMumtazInlay,
      cenotaphShahBase,
      cenotaphShahInlay,
      innerVaultShell,
      lampCord,
      lampLantern
    );
    tagPart(tajSanctumGroup, 'sanctum');

    // 3E. Splittable Outer Mausoleum Walls, Open Pishtaq Portals & Bulbous Double Onion Dome
    const pishtaqMainGeo = createPointedArchWallGeo(7.6, 7.2, 1.85, 2.65, 5.15, 0.95);
    const sideNichesWallGeo = createPointedArchWallGeo(5.1, 6.2, 0.95, 2.1, 3.4, 0.95);
    const sideNicheCapGeo = track(new THREE.BoxGeometry(5.1, 0.95, 0.95));
    const goldSpandrelTrimGeo = track(new THREE.BoxGeometry(7.7, 0.28, 1.06));
    const halfSlabRoofGeo = track(new THREE.BoxGeometry(10.6, 0.45, 5.3));

    // North (-Z) & South (+Z) Mausoleum halves
    const buildMausoleumHalf = (target: THREE.Group, zSign: 1 | -1) => {
      const wallGroup = new THREE.Group();
      // Main monumental Pishtaq entrance portal face at +-5.2 Z
      const frontPishtaq = new THREE.Mesh(pishtaqMainGeo, whiteMarbleMat);
      frontPishtaq.position.set(0, 1.69, zSign * 5.05);
      const pTrim = new THREE.Mesh(goldSpandrelTrimGeo, redSandstoneMat);
      pTrim.position.set(0, 8.75, zSign * 5.05);

      // Flanking chamfered/corner winged facade panels
      [-1, 1].forEach((xSign) => {
        const wing = new THREE.Mesh(sideNichesWallGeo, whiteMarbleMat);
        wing.position.set(xSign * 4.45, 1.69, zSign * 3.1);
        wing.rotation.y = xSign * zSign * (-Math.PI / 3.4);
        const wingTop = new THREE.Mesh(sideNicheCapGeo, whiteMarbleMat);
        wingTop.position.set(xSign * 4.45, 7.65, zSign * 3.1);
        wingTop.rotation.y = xSign * zSign * (-Math.PI / 3.4);
        wallGroup.add(wing, wingTop);
      });

      // Roof deck slab for this half
      const roofHalf = new THREE.Mesh(halfSlabRoofGeo, whiteMarbleMat);
      roofHalf.position.set(0, 8.15, zSign * 2.65);

      wallGroup.add(frontPishtaq, pTrim, roofHalf);
      tagPart(wallGroup, 'pishtaq');
      target.add(wallGroup);

      // Corner Chhatri Cupolas on the mausoleum roof (2 per half)
      [-1, 1].forEach((xSign) => {
        const chhatriGroup = new THREE.Group();
        chhatriGroup.position.set(xSign * 3.55, 8.38, zSign * 3.35);
        for (let c = 0; c < 6; c++) {
          const ca = (c / 6) * Math.PI * 2;
          const col = new THREE.Mesh(
            track(new THREE.CylinderGeometry(0.08, 0.1, 1.25, 6)),
            whiteMarbleMat
          );
          col.position.set(Math.cos(ca) * 0.72, 0.62, Math.sin(ca) * 0.72);
          chhatriGroup.add(col);
        }
        const chDome = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.92, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.68)),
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

    // Bulbous Onion Dome Profile (LatheGeometry split cleanly North PI..2PI and South 0..PI!)
    // Wait: LatheGeometry rotates around Y from angle 0 (+X -> -Z? Check Three.js LatheGeometry: phi=0 is +X, cos/sin -> x=r*sin(phi), z=r*cos(phi)!)
    // Let's verify: In Three.js LatheGeometry, vertex x = -radius * sin(phi) or +sin(phi):
    // Standard LatheGeometry: x = radius * Math.sin(phi), z = radius * Math.cos(phi)!
    // So phi from -PI/2 to +PI/2 gives cos(phi) >= 0 (+Z, South Half)!
    // And phi from PI/2 to 3*PI/2 gives cos(phi) <= 0 (-Z, North Half)!
    const onionProfile: THREE.Vector2[] = [
      new THREE.Vector2(3.62, 0.0),   // Base drum sitting on roof y = 8.38
      new THREE.Vector2(3.55, 1.6),   // High cylindrical drum
      new THREE.Vector2(4.12, 3.1),   // Bulbous onion widest swell
      new THREE.Vector2(3.65, 4.6),   // Upper curve
      new THREE.Vector2(2.35, 5.95),  // Tapering dome shoulder
      new THREE.Vector2(0.88, 6.75),  // Inverted lotus neck
      new THREE.Vector2(0.18, 7.12),  // Peak beneath kalash spire
      new THREE.Vector2(0.0, 7.15),
    ];

    const domeNorthGeo = track(new THREE.LatheGeometry(onionProfile, 28, Math.PI * 0.5, Math.PI));
    const domeSouthGeo = track(new THREE.LatheGeometry(onionProfile, 28, -Math.PI * 0.5, Math.PI));

    const domeNorthGroup = new THREE.Group();
    const domeNorthMesh = new THREE.Mesh(domeNorthGeo, whiteMarbleMat);
    domeNorthMesh.position.y = 8.36;
    const drumBandN = new THREE.Mesh(
      createHalfRingGeo(3.48, 3.68, 0.35, Math.PI, Math.PI * 2),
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
      createHalfRingGeo(3.48, 3.68, 0.35, 0, Math.PI),
      redSandstoneMat
    );
    drumBandS.position.y = 8.72;
    domeSouthGroup.add(domeSouthMesh, drumBandS);
    tagPart(domeSouthGroup, 'dome');
    tajSouth.add(domeSouthGroup);

    // Gilded Kalash Crown Spire anchored to North dome tip
    const kalashSpire = new THREE.Mesh(track(new THREE.ConeGeometry(0.18, 2.2, 10)), goldMat);
    kalashSpire.position.y = 16.5;
    const kalashOrb = new THREE.Mesh(track(new THREE.SphereGeometry(0.26, 12, 10)), goldMat);
    kalashOrb.position.y = 15.85;
    tagPart(kalashSpire, 'dome');
    tagPart(kalashOrb, 'dome');
    tajNorth.add(kalashSpire, kalashOrb);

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

    // Raycasting + Walk-mode Mouse Look (strictly separated drag vs click)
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
              ? `${partMeta.name} (Click to Toggle Lift)`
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

    // Pre-allocated helpers for GC-free animation tick
    const _tourPos = new THREE.Vector3();
    const _tourLook = new THREE.Vector3();
    const _walkFwd = new THREE.Vector3();
    const _walkRight = new THREE.Vector3();
    const _dayMid = new THREE.Color('#7eb7e6');
    const _nightMid = new THREE.Color('#131e36');
    const _dayZenith = new THREE.Color('#21528c');
    const _nightZenith = new THREE.Color('#060a14');
    const _daySunCol = new THREE.Color('#fff1c7');
    const _nightSunCol = new THREE.Color('#ffbe78');

    let animId = 0;
    let lastTime = performance.now();
    let dampedCutaway = liveParamsRef.current.cutaway;
    let dampedVelarium = liveParamsRef.current.velariumOpen;
    let dampedLift = liveParamsRef.current.liftsDeployed ? 1 : 0;
    let dampedSlope = liveParamsRef.current.aqueductSlope;
    let dampedNight = liveParamsRef.current.lightingMode === 'torchlight' ? 1 : 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const p = liveParamsRef.current;

      colosseumGroup.visible = p.monument === 'colosseum';
      aqueductGroup.visible = p.monument === 'aqueduct';
      tajGroup.visible = p.monument === 'tajmahal';

      dampedCutaway = THREE.MathUtils.damp(dampedCutaway, p.cutaway, 6.5, dt);
      dampedVelarium = THREE.MathUtils.damp(dampedVelarium, p.velariumOpen, 6.5, dt);
      dampedLift = THREE.MathUtils.damp(dampedLift, p.liftsDeployed ? 1 : 0, 5.2, dt);
      dampedSlope = THREE.MathUtils.damp(dampedSlope, p.aqueductSlope, 6.5, dt);
      dampedNight = THREE.MathUtils.damp(dampedNight, p.lightingMode === 'torchlight' ? 1 : 0, 4.5, dt);

      // Update Sky Dome Horizon & Matching Scene Atmospheric Fog
      currentHorizonColor.copy(dayHorizonHex).lerp(nightHorizonHex, dampedNight);
      skyUniforms.uHorizonColor.value.copy(currentHorizonColor);
      skyUniforms.uMidColor.value.copy(_dayMid).lerp(_nightMid, dampedNight);
      skyUniforms.uZenithColor.value.copy(_dayZenith).lerp(_nightZenith, dampedNight);
      skyUniforms.uSunColor.value.copy(_daySunCol).lerp(_nightSunCol, dampedNight);
      skyUniforms.uNightFactor.value = dampedNight;
      skyUniforms.uTime.value = now * 0.001;
      scene.background = currentHorizonColor;
      if (scene.fog instanceof THREE.Fog) {
        scene.fog.color.copy(currentHorizonColor);
      }

      // Colosseum Split Mechanics & Lifts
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
          sail.scale.setScalar(0.15 + dampedVelarium * 0.85);
          sail.visible = dampedVelarium > 0.06;
        });

        liftCages.forEach((cage, idx) => {
          const wave = Math.sin(now * 0.002 + idx) * 0.04 * dampedLift;
          cage.position.y = 0.52 + dampedLift * 1.24 + wave;
        });
        trapdoorHinges.forEach((hinge) => {
          hinge.rotation.x = -dampedLift * 1.34;
        });
      }

      // Aqueduct Flow & Slope
      if (p.monument === 'aqueduct') {
        aqSpecusGroup.rotation.z = -dampedSlope * 0.018;
        const speed = 1.6 + dampedSlope * 3.4;
        waterDroplets.forEach((d) => {
          d.position.x += speed * dt;
          if (d.position.x > 11.7) d.position.x = -11.7;
        });
      }

      // Taj Mahal Axial Half-Split (exposes inner octagonal sanctum & double-dome brick vault)
      if (p.monument === 'tajmahal') {
        const tajSplit = dampedCutaway * 6.8;
        tajNorth.position.set(0, 0, -tajSplit);
        tajSouth.position.set(0, 0, tajSplit);
      }

      // Lighting Mood Interpolation
      const isTorch = p.lightingMode === 'torchlight';
      dirLight.intensity = THREE.MathUtils.damp(dirLight.intensity, isTorch ? 0.9 : 2.6, 5, dt);
      hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, isTorch ? 0.48 : 1.05, 5, dt);
      const flicker = Math.sin(now * 0.008) * 1.4 + Math.cos(now * 0.013) * 0.9;
      torchLightA.intensity = isTorch ? 32 + flicker : 0;
      torchLightB.intensity = isTorch ? 22 - flicker * 0.6 : 0;

      // Navigation Mode Execution
      if (p.navMode === 'orbit') {
        controls.enabled = true;
        if (cameraGoalRef.current.active) {
          camera.position.lerp(cameraGoalRef.current.pos, 0.085);
          controls.target.lerp(cameraGoalRef.current.target, 0.085);
          if (
            camera.position.distanceTo(cameraGoalRef.current.pos) < 0.08 &&
            controls.target.distanceTo(cameraGoalRef.current.target) < 0.08
          ) {
            cameraGoalRef.current.active = false;
          }
        }
        controls.autoRotate = p.autoRotate && !cameraGoalRef.current.active;
        controls.autoRotateSpeed = 0.65;
        controls.update();
      } else if (p.navMode === 'walk') {
        controls.enabled = false;
        controls.autoRotate = false;

        const ws = walkStateRef.current;
        if (ws.goalActive) {
          ws.pos.lerp(ws.goalPos, 0.1);
          let yawDiff = ((ws.goalYaw - ws.yaw + Math.PI) % (Math.PI * 2)) - Math.PI;
          if (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
          ws.yaw += yawDiff * 0.12;
          ws.pitch = THREE.MathUtils.lerp(ws.pitch, ws.goalPitch, 0.12);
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
          ts.progress = (ts.progress + dt * 0.04) % 1;
        }

        const curves = tourCurves[p.monument];
        curves.pos.getPointAt(ts.progress, _tourPos);
        curves.look.getPointAt(ts.progress, _tourLook);
        camera.position.lerp(_tourPos, 0.1);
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
      className={cn(
        'relative w-full h-[660px] md:h-[720px] rounded-[32px] border overflow-hidden select-none',
        theme === 'futuristic'
          ? 'border-cyan-500/35 bg-[#0c1220]'
          : 'border-amber-600/40 bg-[#140d08]'
      )}
    >
      {/* Dedicated Three.js Canvas Mount (Zero React Children) */}
      <div
        ref={mountRef}
        className={cn(
          'absolute inset-0 w-full h-full',
          hoveredPartName ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
        )}
      />

      {/* Top Bar: Monument Switcher + Navigation Modes + Lighting */}
      <div className="absolute top-4 left-4 right-4 flex flex-wrap items-start justify-between gap-2.5 pointer-events-none z-10">
        <div className="pointer-events-auto flex flex-col gap-2 max-w-2xl">
          <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-[#090e18]/92 border border-white/15 shadow-xl">
            {(
              [
                { id: 'colosseum', label: 'Colosseum 3D' },
                { id: 'aqueduct', label: 'Roman Aqueduct' },
                { id: 'tajmahal', label: 'Taj Mahal 3D' },
              ] as Array<{ id: MonumentId; label: string }>
            ).map((item) => (
              <button
                key={item.id}
                onClick={() => handleSelectMonument(item.id)}
                className={cn(
                  'px-3 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-colors whitespace-nowrap',
                  monument === item.id
                    ? theme === 'futuristic'
                      ? 'bg-cyan-500 text-black'
                      : 'bg-amber-600 text-white'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                )}
              >
                <Cuboid size={14} />
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          {!zenMode && (
            <div className="inline-flex flex-wrap items-center gap-1.5">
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
                  <span>Walk Through</span>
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
                  <span>3D Virtual Tour</span>
                </button>
              </div>

              {navMode === 'orbit' &&
                activeConfig.presets.map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => applyPreset(preset)}
                    className="px-2.5 py-1.5 rounded-xl bg-[#0b111d]/92 hover:bg-[#172236] border border-white/15 text-[11px] font-bold text-white/90 transition-colors whitespace-nowrap"
                  >
                    {preset.label}
                  </button>
                ))}
            </div>
          )}
        </div>

        {/* Top-Right Quick Actions */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {hoveredPartName && !zenMode && (
            <span className="hidden lg:inline-flex items-center px-3 py-1.5 rounded-xl bg-[#090e18]/92 border border-amber-400/40 text-[11px] font-bold text-amber-200">
              {hoveredPartName}
            </span>
          )}

          <button
            onClick={() => setLightingMode((m) => (m === 'noon' ? 'torchlight' : 'noon'))}
            className="px-3 py-2 rounded-xl bg-[#090e18]/92 border border-white/15 text-xs font-bold text-white/90 hover:bg-white/10 flex items-center gap-1.5 whitespace-nowrap"
            title="Toggle Sunlit Horizon vs Night Torchlight"
          >
            {lightingMode === 'noon' ? (
              <>
                <Sun size={14} className="text-amber-300" />
                <span>Daylight Sky</span>
              </>
            ) : (
              <>
                <Moon size={14} className="text-orange-400" />
                <span>Night Torch</span>
              </>
            )}
          </button>

          {navMode === 'orbit' && (
            <button
              onClick={() => setAutoRotate((r) => !r)}
              className={cn(
                'px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 whitespace-nowrap',
                autoRotate
                  ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                  : 'bg-[#090e18]/92 border-white/15 text-white/75'
              )}
            >
              <RotateCcw size={13} />
              <span>{autoRotate ? 'Orbit On' : 'Paused'}</span>
            </button>
          )}

          <button
            onClick={() => setZenMode((z) => !z)}
            className="px-3 py-2 rounded-xl bg-[#090e18]/92 border border-white/15 text-xs font-bold text-white/90 hover:bg-white/10 flex items-center gap-1.5 whitespace-nowrap"
          >
            {zenMode ? <Eye size={14} /> : <EyeOff size={14} />}
            <span>{zenMode ? 'Show HUD' : 'Zen View'}</span>
          </button>
        </div>
      </div>

      {/* Selected Part Callout Card */}
      {!zenMode && (
        <div className="absolute top-32 left-4 max-w-xs md:max-w-sm pointer-events-auto z-10 hidden sm:block">
          <div className="p-4 rounded-2xl bg-[#090e18]/92 border border-white/15 shadow-2xl space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                {selectedPart.era} · Click any 3D layer
              </span>
              <span className="text-[11px] font-bold text-emerald-300 tabular-nums flex items-center gap-1">
                {xpAwarded.has(monument) && <CheckCircle2 size={12} />}
                {inspectedCount}/{totalPartCount}
              </span>
            </div>
            <h3 className="text-base font-black text-white leading-tight">{selectedPart.name}</h3>
            <p className="text-xs text-white/80 leading-relaxed">{selectedPart.summary}</p>
            <p className="text-[11px] text-cyan-300/95 bg-cyan-500/10 border border-cyan-500/25 rounded-xl px-3 py-2 leading-relaxed">
              {selectedPart.engineeringNote}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-0.5">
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
                    'px-2.5 py-1 rounded-lg text-[10px] font-bold transition-colors border',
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
        </div>
      )}

      {/* Collapsible Bottom Interactive Control Dock */}
      {!zenMode && (
        <div className="absolute bottom-4 left-4 right-4 flex justify-center pointer-events-none z-10">
          <div className="pointer-events-auto w-full max-w-4xl rounded-2xl bg-[#090e18]/94 border border-white/15 shadow-2xl px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex flex-wrap items-center gap-2">
                <Layers size={15} className="text-cyan-400" />
                <span className="text-xs font-black uppercase tracking-wider text-white">
                  {activeConfig.title}
                </span>
                {monument === 'colosseum' && (
                  <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-white/5 border border-white/10 ml-1">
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
                      <Columns2 size={11} />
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
                      <Layers size={11} />
                      <span>Strata Layers</span>
                    </button>
                  </div>
                )}
              </div>

              <button
                onClick={() => setDockExpanded((d) => !d)}
                className="text-[11px] font-bold text-cyan-300 hover:underline"
              >
                {dockExpanded ? 'Collapse Controls' : 'Show Controls'}
              </button>
            </div>

            {dockExpanded && (
              <div className="space-y-3 pt-2 border-t border-white/10">
                {/* 3D Virtual Tour Interactive Player Bar */}
                {navMode === 'tour' && activeTourStop && (
                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-400/30 space-y-2">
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
                            'px-2 py-1 rounded-lg text-[10px] font-bold transition-colors border',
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
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-400/25">
                    <div className="flex flex-wrap items-center gap-1.5">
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

                    <div className="flex flex-wrap items-center gap-1.5">
                      {activeConfig.walkPortals.map((portal) => (
                        <button
                          key={portal.id}
                          onClick={() => handleTeleportPortal(portal)}
                          className="px-2.5 py-1 rounded-lg bg-[#090e18] hover:bg-emerald-500 hover:text-black border border-emerald-400/35 text-[10px] font-bold text-emerald-200 transition-colors whitespace-nowrap"
                        >
                          {portal.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                  {monument === 'aqueduct' ? (
                    <>
                      <label className="md:col-span-7 space-y-1.5 block">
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
                      <div className="md:col-span-5 flex items-center justify-between px-3.5 py-2 rounded-xl bg-white/5 border border-white/10">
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
                      <label className="md:col-span-4 space-y-1.5 block">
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

                      <label className="md:col-span-4 space-y-1.5 block">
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
                            'w-full px-3.5 py-2.5 rounded-xl border text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-colors',
                            liftsDeployed
                              ? 'bg-amber-400 text-black border-amber-300'
                              : 'bg-white/5 border-white/15 text-amber-200 hover:bg-white/10'
                          )}
                        >
                          <ArrowUpFromLine size={14} />
                          <span>{liftsDeployed ? 'Retract Arena Lifts' : 'Deploy Lifts & Trapdoors'}</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <label className="md:col-span-6 space-y-1.5 block">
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
                      <div className="md:col-span-6 flex items-center justify-between px-3.5 py-2 rounded-xl bg-white/5 border border-white/10">
                        <span className="text-xs text-white/75 font-semibold flex items-center gap-1.5">
                          <Sparkles size={13} className="text-amber-300" />
                          Part marble halves to see inner brick dome &amp; cenotaphs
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
