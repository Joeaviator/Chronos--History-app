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

export type MonumentId = 'colosseum' | 'aqueduct' | 'pyramid';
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

const MONUMENT_CONFIG: Record<
  MonumentId,
  {
    title: string;
    subtitle: string;
    era: string;
    parts: Record<string, PartMetadata>;
    presets: CameraPreset[];
    walkPortals: WalkPortal[];
  }
> = {
  colosseum: {
    title: 'Flavian Amphitheater (Colosseum)',
    subtitle: '80 CE · Travertine, Roman Pozzolana Concrete & Cedar Rigging',
    era: 'Classical Rome',
    presets: [
      { id: 'overview', label: 'Aerial Orbit', position: [24, 15, 24], target: [0, 2.2, 0] },
      { id: 'split', label: 'Split Section', position: [22, 10, 4], target: [0, 2.4, 0] },
      { id: 'hypogeum', label: 'Hypogeum Vaults', position: [9.5, 6.8, 9.5], target: [0, 0.5, 0] },
      { id: 'awning', label: 'Velarium Sails', position: [19, 13, -15], target: [0, 5.2, 0] },
    ],
    walkPortals: [
      {
        id: 'arch-entry',
        label: '1. Outer Arch Portal',
        position: [17.4, 1.35, 0.95],
        lookAt: [0, 1.45, 0.4],
        partId: 'arcade',
        maxCutaway: 0.15,
      },
      {
        id: 'corridor',
        label: '2. Vaulted Corridor',
        position: [11.6, 1.35, 0.95],
        lookAt: [0, 1.75, 0.2],
        partId: 'arcade',
        maxCutaway: 0.15,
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
    parts: {
      arcade: {
        id: 'arcade',
        name: 'Travertine Arched Facade & Vomitoria',
        era: '80 CE',
        summary: 'Four-story outer travertine ring featuring 240 semicircular load-bearing arches and radial barrel-vaulted ambulatory corridors.',
        engineeringNote: 'Switch to Walk Through or Guided Tour to pass straight through the open East archway into the vaulted interior ring.',
      },
      cavea: {
        id: 'cavea',
        name: 'Stepped Marble Cavea & Imperial Box',
        era: 'Tiered Seating',
        summary: 'Concentric sloped marble seating tiers divided by Roman rank from the Emperor’s marble podium up to the colonnaded gallery.',
        engineeringNote: 'Use Axial Half-Split to cleave the entire amphitheater along its central axis and inspect the exposed seating cross-section.',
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
        engineeringNote: 'Split the monument open or deploy the lifts to watch bronze cages rise cleanly through the arena trapdoors.',
      },
      velarium: {
        id: 'velarium',
        name: 'Retractable Velarium Awning',
        era: 'Naval Rigging',
        summary: 'Cedar masts socketed into stone corbels carried billowing linen shade sails rigged by Roman fleet sailors from Misenum.',
        engineeringNote: 'Adjust the Velarium Sail slider to retract or unfurl all 24 radial canvas sectors above the upper attic.',
      },
    },
  },
  aqueduct: {
    title: 'Three-Tier Roman Aqueduct',
    subtitle: 'Pont du Gard Engineering · Gravity-Fed Hydraulic Arches',
    era: 'Roman Engineering',
    presets: [
      { id: 'overview', label: 'Full Span', position: [22, 11, 20], target: [0, 4.5, 0] },
      { id: 'specus', label: 'Water Channel', position: [10, 12.5, 9], target: [0, 8.8, 0] },
      { id: 'piers', label: 'River Cutwaters', position: [11, 3.2, 12], target: [0, 2.2, 0] },
    ],
    walkPortals: [
      {
        id: 'river-bank',
        label: 'Riverbank View',
        position: [13, 1.8, 7.5],
        lookAt: [0, 4.2, 0],
        partId: 'piers',
      },
      {
        id: 'arch-walk',
        label: 'Under Lower Arch',
        position: [-5.2, 1.75, 4.2],
        lookAt: [-1.75, 2.2, -3],
        partId: 'arches',
      },
      {
        id: 'specus-rim',
        label: 'Specus Conduit',
        position: [-9.5, 10.6, 1.4],
        lookAt: [6, 9.2, 0],
        partId: 'specus',
      },
    ],
    parts: {
      piers: {
        id: 'piers',
        name: 'Riverbed Masonry Piers',
        era: 'Ashlar Dry-Stone',
        summary: 'Triangular cutwater noses slice river currents to prevent flood erosion around the base foundations.',
        engineeringNote: 'Six-ton limestone blocks fit together using friction alone without mortar in the lower tiers.',
      },
      arches: {
        id: 'arches',
        name: 'Voussoir Compression Arches',
        era: 'Keystone Physics',
        summary: 'Wedge-shaped stone blocks redirect vertical roof weight cleanly into lateral thrust down each stone pier.',
        engineeringNote: 'Triple-stacked open arches minimize wind load while climbing 49 meters above the river valley.',
      },
      specus: {
        id: 'specus',
        name: 'Specus Hydraulic Channel',
        era: 'Opus Signinum',
        summary: 'Enclosed limestone conduit lined with waterproof crushed-tile hydraulic mortar carrying 40 million liters daily.',
        engineeringNote: 'Adjust the Channel Slope slider below to observe gravity-driven water velocity change in real time.',
      },
    },
  },
  pyramid: {
    title: 'Great Pyramid of Giza Cutaway',
    subtitle: 'c. 2560 BCE · Internal Chambers, Grand Gallery & Tura Casing',
    era: 'Old Kingdom Egypt',
    presets: [
      { id: 'overview', label: 'Exterior Apex', position: [22, 14, 22], target: [0, 4, 0] },
      { id: 'chambers', label: 'Inner Chambers', position: [14, 7.5, 16], target: [0, 4.2, 0] },
      { id: 'capstone', label: 'Electrum Apex', position: [9, 14, 9], target: [0, 10, 0] },
    ],
    walkPortals: [
      {
        id: 'casing-split',
        label: 'Split Limestone Face',
        position: [12.5, 3.8, 11.5],
        lookAt: [0, 4.8, 0],
        partId: 'casing',
        minCutaway: 0.65,
      },
      {
        id: 'grand-gallery',
        label: 'Grand Gallery Ramp',
        position: [-4.2, 3.6, 2.8],
        lookAt: [1.5, 5.4, 0],
        partId: 'gallery',
        minCutaway: 0.72,
      },
      {
        id: 'kings-vault',
        label: 'King’s Chamber',
        position: [-0.6, 6.2, 2.2],
        lookAt: [2.1, 5.9, 0],
        partId: 'kings',
        minCutaway: 0.8,
      },
    ],
    parts: {
      casing: {
        id: 'casing',
        name: 'Polished Tura Limestone Casing',
        era: 'c. 2560 BCE',
        summary: 'Precision-cut white limestone outer blocks slanted at 51°50′ reflected desert sunlight for miles.',
        engineeringNote: 'Slide Split Reveal open to separate the outer limestone halves and inspect the interior chambers.',
      },
      capstone: {
        id: 'capstone',
        name: 'Gilded Electrum Pyramidion',
        era: 'Solar Benben',
        summary: 'A monolithic capstone clad in gold-silver alloy crowning the 146.6-meter summit.',
        engineeringNote: 'Caught the first rays of dawn as a sacred beacon of Ra above the Nile plateau.',
      },
      gallery: {
        id: 'gallery',
        name: 'Corbeled Grand Gallery',
        era: 'Ascending Passage',
        summary: 'A 47-meter corbeled limestone ramp rising inside the core to channel granite blocking plugs and reach the King’s vault.',
        engineeringNote: 'Overhead corbeling narrows in 7 stepped courses to distribute crushing stone loads away from the passage.',
      },
      kings: {
        id: 'kings',
        name: 'Granite King’s Chamber',
        era: 'Aswan Red Granite',
        summary: 'Housed Khufu’s monolithic granite sarcophagus beneath five stacked stress-relieving granite beam chambers.',
        engineeringNote: 'Forty-ton Aswan granite lintels were floated 800 km north down the Nile during annual floods.',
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
    pos: new THREE.Vector3(24, 15, 24),
    target: new THREE.Vector3(0, 2.2, 0),
  });

  const walkStateRef = useRef<{
    pos: THREE.Vector3;
    yaw: number;
    pitch: number;
    syncNeeded: boolean;
    goalActive: boolean;
    goalPos: THREE.Vector3;
    goalYaw: number;
    goalPitch: number;
  }>({
    pos: new THREE.Vector3(17.4, 1.35, 0.95),
    yaw: Math.PI / 2,
    pitch: -0.04,
    syncNeeded: false,
    goalActive: false,
    goalPos: new THREE.Vector3(17.4, 1.35, 0.95),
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
    lastStopId: string;
  }>({
    progress: 0,
    lastStopId: '',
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
        walkStateRef.current.syncNeeded = true;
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
      if (next === 'pyramid') {
        setCutaway(0.45);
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
      setCutaway(0.68);
    } else if (preset.id === 'hypogeum' || preset.id === 'chambers') {
      setCutaway((prev) => Math.max(prev, 0.72));
      setLiftsDeployed(true);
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
        tourStateRef.current.progress = 0;
        tourStateRef.current.lastStopId = '';
        if (monument === 'colosseum') {
          setSplitStyle('strata');
          setCutaway(0);
          setLiftsDeployed(true);
        }
      }
    },
    [monument, setWalkLookTarget]
  );

  // Keyboard bindings for Walk Through mode (ignored when typing inside inputs)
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
    scene.background = new THREE.Color('#0c1220');
    scene.fog = new THREE.FogExp2('#0c1220', 0.011);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.22, 240);
    camera.position.set(24, 15, 24);
    camera.rotation.order = 'YXZ';

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4.2;
    controls.maxDistance = 52;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.target.set(0, 2.2, 0);

    const onControlStart = () => {
      cameraGoalRef.current.active = false;
    };
    controls.addEventListener('start', onControlStart);

    // Lighting Rig
    const hemiLight = new THREE.HemisphereLight('#c4dcff', '#624830', 0.95);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight('#fff2da', 2.45);
    dirLight.position.set(22, 32, 18);
    if (!isSoftwareGl) {
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.set(1024, 1024);
      dirLight.shadow.camera.near = 5;
      dirLight.shadow.camera.far = 85;
      const d = 24;
      dirLight.shadow.camera.left = -d;
      dirLight.shadow.camera.right = d;
      dirLight.shadow.camera.top = d;
      dirLight.shadow.camera.bottom = -d;
      dirLight.shadow.bias = -0.0005;
    }
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight('#64b5f6', 0.65);
    rimLight.position.set(-20, 14, -18);
    scene.add(rimLight);

    const torchLightA = new THREE.PointLight('#ff9a3c', 0, 34, 1.3);
    torchLightA.position.set(0, 3.4, 0);
    scene.add(torchLightA);

    const torchLightB = new THREE.PointLight('#ff7b29', 0, 28, 1.4);
    torchLightB.position.set(9.5, 4.2, -5.5);
    scene.add(torchLightB);

    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // Ground plaza & soft radial contact shadow disc
    const plazaMat = track(
      new THREE.MeshStandardMaterial({
        color: '#2c251f',
        roughness: 0.92,
        metalness: 0.04,
      })
    );
    const plaza = new THREE.Mesh(track(new THREE.CylinderGeometry(36, 37, 0.5, 64)), plazaMat);
    plaza.position.y = -0.25;
    plaza.receiveShadow = !isSoftwareGl;
    scene.add(plaza);

    const contactShadowMat = track(
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    );
    const contactShadowPlane = new THREE.Mesh(
      track(new THREE.PlaneGeometry(34, 28)),
      contactShadowMat
    );
    contactShadowPlane.rotation.x = -Math.PI / 2;
    contactShadowPlane.position.y = 0.015;
    scene.add(contactShadowPlane);

    const ringGridMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.travertine,
        color: '#8f7d68',
        roughness: 0.85,
        metalness: 0.08,
      })
    );
    const plinthBorderGeo = track(new THREE.RingGeometry(15.2, 16.3, 64));
    plinthBorderGeo.rotateX(-Math.PI / 2);
    const plinthBorder = new THREE.Mesh(plinthBorderGeo, ringGridMat);
    plinthBorder.position.y = 0.02;
    scene.add(plinthBorder);

    // Textured Architectural Materials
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
    const graniteMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.warmStone,
        color: '#984f44',
        roughness: 0.58,
        metalness: 0.14,
      })
    );
    const whiteLimestoneMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.limestone,
        color: '#f0eadb',
        roughness: 0.48,
        metalness: 0.05,
      })
    );
    const waterMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.water,
        color: '#46c8f2',
        roughness: 0.18,
        metalness: 0.32,
        emissive: '#0c5c7a',
        emissiveIntensity: 0.3,
      })
    );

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

    // Helper: create an extruded half-ellipse ring segment centered around Y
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

    // Helper: true open semicircular arch bay (walkable portal!)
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

    // =========================================================
    // MONUMENT 1: COLOSSEUM GROUP (SPLITTABLE & WALKABLE)
    // =========================================================
    const colosseumGroup = new THREE.Group();
    scene.add(colosseumGroup);

    const ELLIPSE_X = 1.22;
    const ELLIPSE_Z = 0.96;

    // Central stationary Hypogeum labyrinth core
    const colHypogeumGroup = new THREE.Group();
    colosseumGroup.add(colHypogeumGroup);

    // North (-Z) and South (+Z) splitting assemblies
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

    // 1A. Subterranean Hypogeum Vaults + Interactive Bronze Winch Lifts
    const hypFloorGeo = track(new THREE.CylinderGeometry(6.8, 6.8, 0.24, 40));
    const hypFloor = new THREE.Mesh(hypFloorGeo, darkMarbleMat);
    hypFloor.scale.set(ELLIPSE_X, 1, ELLIPSE_Z);
    hypFloor.position.y = 0.12;
    colHypogeumGroup.add(hypFloor);

    // Subterranean axial spine corridors & curved ring partitions (with wide walkable openings)
    const hypWallGeo = track(new THREE.BoxGeometry(1.05, 1.38, 0.22));
    for (let ring = 0; ring < 2; ring++) {
      const r = ring === 0 ? 2.65 : 4.85;
      const segs = ring === 0 ? 12 : 20;
      for (let i = 0; i < segs; i++) {
        if (i % 3 === 0) continue; // open arched passageways for walkthrough
        const a = (i / segs) * Math.PI * 2;
        const w = new THREE.Mesh(hypWallGeo, warmStoneMat);
        w.position.set(Math.cos(a) * r * ELLIPSE_X, 0.92, Math.sin(a) * r * ELLIPSE_Z);
        w.rotation.y = -a + Math.PI / 2;
        colHypogeumGroup.add(w);
      }
    }

    // Subterranean perimeter retaining wall around arena pit
    const arenaRetainingGeo = createHalfRingGeo(6.55, 6.88, 1.55, 0, Math.PI * 2);
    const arenaRetaining = new THREE.Mesh(arenaRetainingGeo, warmStoneMat);
    arenaRetaining.scale.set(ELLIPSE_X, 1, ELLIPSE_Z);
    arenaRetaining.position.y = 1.68;
    colHypogeumGroup.add(arenaRetaining);

    // 4 Interactive Winch Elevator Cages aligned beneath trapdoors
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
      // Stationary timber guide posts anchored in hypogeum floor
      const gPostL = new THREE.Mesh(guideRailGeo, cedarMat);
      gPostL.position.set(lx - 0.56, 0.95, lz);
      const gPostR = new THREE.Mesh(guideRailGeo, cedarMat);
      gPostR.position.set(lx + 0.56, 0.95, lz);
      colHypogeumGroup.add(gPostL, gPostR);

      // Moving bronze elevator cage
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

    // 1B. Timber & Sand Arena Deck (North & South Halves + 4 Interactive Trapdoors)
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

    // 4 Interactive Hinged Trapdoor Assemblies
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
      hinge.userData.isInteractiveLift = true;
      targetParent.add(hinge);
      trapdoorHinges.push(hinge);
    });

    tagPart(colArenaNorth, 'arena');
    tagPart(colArenaSouth, 'arena');
    // Re-tag interactive lift flag cleanly onto trapdoor children
    trapdoorHinges.forEach((h) => {
      h.traverse((c) => {
        c.userData.isInteractiveLift = true;
      });
    });
    liftCages.forEach((c) => {
      c.traverse((m) => {
        m.userData.isInteractiveLift = true;
      });
    });

    // 1C. Stepped Marble Cavea Seating Halves + Imperial Box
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

    // Emperor's Imperial Marble Box (Pulvinar) on North Cavea overlook
    const pulvinarBase = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.6, 0.9, 1.5)),
      marbleStepsMat
    );
    pulvinarBase.position.set(0, 3.25, -7.85);
    const pulvinarCanopy = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.8, 0.2, 1.7)),
      goldMat
    );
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

    // 1D. True Open Arched Outer Travertine Facade + Radial Vaulted Ambulatory Corridors
    const outerPiers = 36;
    const groundArchGeo = createArchBayGeo(2.14, 2.08, 0.64, 1.24, 0.72);
    const upperArchGeo = createArchBayGeo(2.14, 2.04, 0.56, 1.2, 0.68);
    const corniceGeo = track(new THREE.BoxGeometry(2.22, 0.15, 0.84));
    const engagedColGeo = track(new THREE.CylinderGeometry(0.12, 0.14, 1.94, 10));
    const atticWallGeo = track(new THREE.BoxGeometry(2.14, 1.48, 0.56));
    const shieldGeo = track(new THREE.CylinderGeometry(0.24, 0.24, 0.09, 14));
    shieldGeo.rotateX(Math.PI / 2);

    // Inner corridor arch ribs so walking through an arch leads into a vaulted ambulatory!
    const innerVaultGeo = createArchBayGeo(1.88, 2.15, 0.58, 1.28, 0.64);
    const vaultCeilingGeo = track(new THREE.BoxGeometry(1.9, 0.24, 1.85));

    const facadeSlices: THREE.Group[] = [];

    for (let i = 0; i < outerPiers; i++) {
      // Half-step offset ensures clean split along Z=0 with 18 North and 18 South bays
      const theta = ((i + 0.5) / outerPiers) * Math.PI * 2;
      const isNorth = Math.sin(theta) < 0;

      const sliceGroup = new THREE.Group();
      const rx = 11.45 * ELLIPSE_X;
      const rz = 11.45 * ELLIPSE_Z;
      sliceGroup.position.set(Math.cos(theta) * rx, 0, Math.sin(theta) * rz);
      sliceGroup.rotation.y = -theta + Math.PI / 2;

      // Ground story: extra-open walkable archway
      const gArch = new THREE.Mesh(groundArchGeo, travertineMat);
      gArch.position.set(0, 0, 0);
      const gCornice = new THREE.Mesh(corniceGeo, warmStoneMat);
      gCornice.position.set(0, 2.06, 0);
      const colL = new THREE.Mesh(engagedColGeo, travertineMat);
      colL.position.set(-0.92, 0.98, 0.36);
      const colR = new THREE.Mesh(engagedColGeo, travertineMat);
      colR.position.set(0.92, 0.98, 0.36);
      sliceGroup.add(gArch, gCornice, colL, colR);

      // Inner radial vaulted ambulatory pier & ceiling connecting outer ring to cavea
      const innerVault = new THREE.Mesh(innerVaultGeo, warmStoneMat);
      innerVault.position.set(0, 0, -1.68);
      const corridorRoof = new THREE.Mesh(vaultCeilingGeo, warmStoneMat);
      corridorRoof.position.set(0, 2.05, -0.84);
      sliceGroup.add(innerVault, corridorRoof);

      // 2nd & 3rd upper arched stories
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

      // 4th Attic story with bronze clipeus shields
      const attic = new THREE.Mesh(atticWallGeo, travertineMat);
      attic.position.set(0, 7.08, 0);
      const clipeus = new THREE.Mesh(shieldGeo, bronzeMat);
      clipeus.position.set(0, 7.08, 0.3);
      sliceGroup.add(attic, clipeus);

      // Front cutaway quadrant slices retract smoothly when splitStyle === 'strata'
      sliceGroup.userData.isCutawaySector = theta > 0.12 && theta < 1.62;
      sliceGroup.userData.baseX = sliceGroup.position.x;
      sliceGroup.userData.baseZ = sliceGroup.position.z;

      if (isNorth) {
        colArcadeNorth.add(sliceGroup);
      } else {
        colArcadeSouth.add(sliceGroup);
      }
      facadeSlices.push(sliceGroup);
    }
    tagPart(colArcadeNorth, 'arcade');
    tagPart(colArcadeSouth, 'arcade');

    // 1E. Retractable Velarium Masts & Canvas Sails (Split North & South)
    const mastGeo = track(new THREE.CylinderGeometry(0.08, 0.11, 2.3, 8));
    const sailSectors: THREE.Mesh[] = [];
    const sailCount = 24;
    for (let i = 0; i < sailCount; i++) {
      const a0 = ((i + 0.5) / sailCount) * Math.PI * 2;
      const a1 = ((i + 1.36) / sailCount) * Math.PI * 2;
      const midAngle = (a0 + a1) * 0.5;
      const isNorth = Math.sin(midAngle) < 0;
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
    // MONUMENT 2: ROMAN AQUEDUCT GROUP
    // =========================================================
    const aqueductGroup = new THREE.Group();
    aqueductGroup.visible = false;
    scene.add(aqueductGroup);

    const aqPiersGroup = new THREE.Group();
    const aqArchesGroup = new THREE.Group();
    const aqSpecusGroup = new THREE.Group();
    aqueductGroup.add(aqPiersGroup, aqArchesGroup, aqSpecusGroup);

    const river = new THREE.Mesh(track(new THREE.BoxGeometry(11, 0.25, 32)), waterMat);
    river.position.set(0, 0.14, 0);
    aqueductGroup.add(river);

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
    // MONUMENT 3: GREAT PYRAMID CUTAWAY GROUP
    // =========================================================
    const pyramidGroup = new THREE.Group();
    pyramidGroup.visible = false;
    scene.add(pyramidGroup);

    const pyrCasingL = new THREE.Group();
    const pyrCasingR = new THREE.Group();
    const pyrCapstone = new THREE.Group();
    const pyrGalleryGroup = new THREE.Group();
    const pyrKingsGroup = new THREE.Group();
    pyramidGroup.add(pyrGalleryGroup, pyrKingsGroup, pyrCasingL, pyrCasingR, pyrCapstone);

    const coreStep1 = new THREE.Mesh(track(new THREE.BoxGeometry(15.2, 2.2, 15.2)), warmStoneMat);
    coreStep1.position.y = 1.1;
    const coreStep2 = new THREE.Mesh(track(new THREE.BoxGeometry(11.6, 2.4, 11.6)), warmStoneMat);
    coreStep2.position.y = 3.4;
    pyramidGroup.add(coreStep1, coreStep2);

    const halfConeGeo = track(new THREE.ConeGeometry(12.2, 11.4, 4, 1, false, 0, Math.PI));
    halfConeGeo.rotateY(Math.PI / 4);
    const leftCasingMesh = new THREE.Mesh(halfConeGeo, whiteLimestoneMat);
    leftCasingMesh.position.y = 5.7;
    pyrCasingL.add(leftCasingMesh);

    const rightConeGeo = track(new THREE.ConeGeometry(12.2, 11.4, 4, 1, false, Math.PI, Math.PI));
    rightConeGeo.rotateY(Math.PI / 4);
    const rightCasingMesh = new THREE.Mesh(rightConeGeo, whiteLimestoneMat);
    rightCasingMesh.position.y = 5.7;
    pyrCasingR.add(rightCasingMesh);

    tagPart(pyrCasingL, 'casing');
    tagPart(pyrCasingR, 'casing');

    const capGeo = track(new THREE.ConeGeometry(2.15, 2.0, 4));
    capGeo.rotateY(Math.PI / 4);
    const capMesh = new THREE.Mesh(capGeo, goldMat);
    capMesh.position.y = 10.65;
    pyrCapstone.add(capMesh);
    tagPart(pyrCapstone, 'capstone');

    const galleryMesh = new THREE.Mesh(track(new THREE.BoxGeometry(6.8, 0.95, 1.35)), travertineMat);
    galleryMesh.position.set(-1.3, 4.1, 0);
    galleryMesh.rotation.z = 0.44;
    pyrGalleryGroup.add(galleryMesh);
    tagPart(pyrGalleryGroup, 'gallery');

    const chamberFloor = new THREE.Mesh(track(new THREE.BoxGeometry(3.6, 0.4, 2.6)), graniteMat);
    chamberFloor.position.set(1.8, 5.4, 0);
    const chamberRoof = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 0.5, 2.8)), graniteMat);
    chamberRoof.position.set(1.8, 7.6, 0);
    const sarcophagus = new THREE.Mesh(track(new THREE.BoxGeometry(1.3, 0.65, 0.72)), goldMat);
    sarcophagus.position.set(2.1, 5.9, 0);
    pyrKingsGroup.add(chamberFloor, chamberRoof, sarcophagus);
    tagPart(pyrKingsGroup, 'kings');

    // Guided Tour Waypoints (Smooth spline path flying straight through arch -> corridor -> arena -> hypogeum -> overview)
    const tourPosCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(19.2, 2.1, 1.15),
        new THREE.Vector3(14.5, 1.45, 0.95),
        new THREE.Vector3(11.4, 1.55, 0.9),
        new THREE.Vector3(6.8, 2.95, 0.4),
        new THREE.Vector3(1.8, 2.75, 0.8),
        new THREE.Vector3(1.5, 1.35, 1.9),
        new THREE.Vector3(-4.2, 4.4, -5.8),
        new THREE.Vector3(-12.5, 10.5, 9.5),
      ],
      true
    );
    const tourLookCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(10.0, 1.8, 0.9),
        new THREE.Vector3(6.0, 1.5, 0.6),
        new THREE.Vector3(2.0, 2.1, 0.2),
        new THREE.Vector3(-3.0, 2.6, 0.0),
        new THREE.Vector3(-2.0, 1.2, 1.4),
        new THREE.Vector3(-2.5, 1.1, -1.5),
        new THREE.Vector3(1.0, 2.6, 1.5),
        new THREE.Vector3(0.0, 2.2, 0.0),
      ],
      true
    );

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
          : pyramidGroup;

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

    // Pre-allocated vectors for GC-free animation loop
    const _tourPos = new THREE.Vector3();
    const _tourLook = new THREE.Vector3();
    const _walkFwd = new THREE.Vector3();
    const _walkRight = new THREE.Vector3();

    let animId = 0;
    let lastTime = performance.now();
    let dampedCutaway = liveParamsRef.current.cutaway;
    let dampedVelarium = liveParamsRef.current.velariumOpen;
    let dampedLift = liveParamsRef.current.liftsDeployed ? 1 : 0;
    let dampedSlope = liveParamsRef.current.aqueductSlope;

    const noonSky = new THREE.Color('#13223b');
    const torchSky = new THREE.Color('#140d08');
    const currentSky = new THREE.Color('#13223b');

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const p = liveParamsRef.current;

      colosseumGroup.visible = p.monument === 'colosseum';
      aqueductGroup.visible = p.monument === 'aqueduct';
      pyramidGroup.visible = p.monument === 'pyramid';

      dampedCutaway = THREE.MathUtils.damp(dampedCutaway, p.cutaway, 6.5, dt);
      dampedVelarium = THREE.MathUtils.damp(dampedVelarium, p.velariumOpen, 6.5, dt);
      dampedLift = THREE.MathUtils.damp(dampedLift, p.liftsDeployed ? 1 : 0, 5.2, dt);
      dampedSlope = THREE.MathUtils.damp(dampedSlope, p.aqueductSlope, 6.5, dt);

      // Update Colosseum split mechanics & animated lifts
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
          // Vertical Strata Explode + Front Quadrant Cutaway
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

        // Animate Hypogeum Lifts & Arena Trapdoors
        liftCages.forEach((cage, idx) => {
          const wave = Math.sin(now * 0.002 + idx) * 0.04 * dampedLift;
          cage.position.y = 0.52 + dampedLift * 1.24 + wave;
        });
        trapdoorHinges.forEach((hinge) => {
          hinge.rotation.x = -dampedLift * 1.34;
        });
      }

      // Aqueduct slope tilt & flowing particles
      if (p.monument === 'aqueduct') {
        aqSpecusGroup.rotation.z = -dampedSlope * 0.018;
        const speed = 1.6 + dampedSlope * 3.4;
        waterDroplets.forEach((d) => {
          d.position.x += speed * dt;
          if (d.position.x > 11.7) d.position.x = -11.7;
        });
      }

      // Pyramid split casing reveal
      if (p.monument === 'pyramid') {
        const splitOffset = dampedCutaway * 7.2;
        pyrCasingL.position.set(-splitOffset * 0.45, 0, -splitOffset);
        pyrCasingR.position.set(splitOffset * 0.45, 0, splitOffset);
        pyrCapstone.position.y = dampedCutaway * 1.6;
      }

      // Lighting interpolation
      const isTorch = p.lightingMode === 'torchlight';
      currentSky.lerp(isTorch ? torchSky : noonSky, 0.06);
      scene.background = currentSky;
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(currentSky);
      }
      dirLight.intensity = THREE.MathUtils.damp(dirLight.intensity, isTorch ? 0.95 : 2.5, 5, dt);
      hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, isTorch ? 0.48 : 0.95, 5, dt);
      const flicker = Math.sin(now * 0.008) * 1.4 + Math.cos(now * 0.013) * 0.9;
      torchLightA.intensity = isTorch ? 30 + flicker : 0;
      torchLightB.intensity = isTorch ? 22 - flicker * 0.6 : 0;

      // Camera Navigation Mode Handling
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
        if (ws.syncNeeded) {
          ws.syncNeeded = false;
        }
        if (ws.goalActive) {
          ws.pos.lerp(ws.goalPos, 0.1);
          // Shortest-angle interpolation for yaw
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

        // Keep explorer cleanly inside plaza bounds and above floor
        ws.pos.y = THREE.MathUtils.clamp(ws.pos.y, 0.85, 15.0);
        const horizLen = Math.hypot(ws.pos.x, ws.pos.z);
        if (horizLen > 30) {
          ws.pos.x *= 30 / horizLen;
          ws.pos.z *= 30 / horizLen;
        }

        camera.position.copy(ws.pos);
        camera.rotation.set(ws.pitch, ws.yaw, 0, 'YXZ');
      } else if (p.navMode === 'tour') {
        controls.enabled = false;
        controls.autoRotate = false;

        if (p.monument === 'colosseum') {
          tourStateRef.current.progress = (tourStateRef.current.progress + dt * 0.042) % 1;
          const t = tourStateRef.current.progress;
          tourPosCurve.getPointAt(t, _tourPos);
          tourLookCurve.getPointAt(t, _tourLook);
          camera.position.lerp(_tourPos, 0.12);
          camera.lookAt(_tourLook);

          const stopId =
            t < 0.25
              ? 'arcade'
              : t < 0.45
                ? 'arena'
                : t < 0.72
                  ? 'hypogeum'
                  : t < 0.88
                    ? 'cavea'
                    : 'velarium';

          if (stopId !== tourStateRef.current.lastStopId) {
            tourStateRef.current.lastStopId = stopId;
            setSelectedPartFromLoopRef.current(stopId);
            if (stopId === 'hypogeum') {
              setCutaway(0.68);
            } else if (stopId === 'arcade') {
              setCutaway(0);
            }
          }
        } else {
          // Gentle close inspection glide for Aqueduct & Pyramid during Guided Tour
          const angle = now * 0.00032;
          _tourPos.set(Math.cos(angle) * 16, 6.2 + Math.sin(angle * 2) * 2.2, Math.sin(angle) * 16);
          camera.position.lerp(_tourPos, 0.08);
          camera.lookAt(0, 4.2, 0);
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
                { id: 'pyramid', label: 'Giza Cutaway' },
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
              {/* Navigation Mode Pills */}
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
                  <span>Guided Tour</span>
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
            title="Toggle Sun vs Torchlight"
          >
            {lightingMode === 'noon' ? (
              <>
                <Sun size={14} className="text-amber-300" />
                <span>Daylight</span>
              </>
            ) : (
              <>
                <Moon size={14} className="text-orange-400" />
                <span>Torchlight</span>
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
                    if (part.id === 'hypogeum' || part.id === 'gallery' || part.id === 'kings') {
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
                          <span className="font-bold text-white/85">Casing Split Cutaway</span>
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
                            recordInspection('gallery');
                          }}
                          className="w-full accent-cyan-400 cursor-pointer"
                        />
                      </label>
                      <div className="md:col-span-6 flex items-center justify-between px-3.5 py-2 rounded-xl bg-white/5 border border-white/10">
                        <span className="text-xs text-white/75 font-semibold flex items-center gap-1.5">
                          <Sparkles size={13} className="text-amber-300" />
                          Orbit or Walk Through Giza Chambers
                        </span>
                        <span className="text-xs font-black text-amber-300 tabular-nums">
                          2.3M Blocks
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
