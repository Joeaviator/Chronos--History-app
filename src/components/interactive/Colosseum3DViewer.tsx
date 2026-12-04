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
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { grantGrindOSXp } from '../../services/ecosystemService';

export type MonumentId = 'colosseum' | 'aqueduct' | 'pyramid';
type LightingMode = 'noon' | 'torchlight';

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

const MONUMENT_CONFIG: Record<
  MonumentId,
  {
    title: string;
    subtitle: string;
    era: string;
    parts: Record<string, PartMetadata>;
    presets: CameraPreset[];
  }
> = {
  colosseum: {
    title: 'Flavian Amphitheater (Colosseum)',
    subtitle: '80 CE · Travertine, Roman Pozzolana Concrete & Cedar Rigging',
    era: 'Classical Rome',
    presets: [
      { id: 'overview', label: 'Aerial Orbit', position: [24, 15, 24], target: [0, 2.2, 0] },
      { id: 'arena', label: 'Arena Level', position: [10, 4.5, 11], target: [0, 1.4, 0] },
      { id: 'hypogeum', label: 'Hypogeum Vaults', position: [8.5, 6.2, 8.5], target: [0, 0.2, 0] },
      { id: 'awning', label: 'Velarium Sails', position: [19, 13, -15], target: [0, 5.2, 0] },
    ],
    parts: {
      arcade: {
        id: 'arcade',
        name: 'Travertine Arched Facade',
        era: '80 CE',
        summary: '4-story exterior ring combining 240 load-bearing travertine arches with engaged Tuscan, Ionic, and Corinthian half-columns.',
        engineeringNote: 'Barrel-vaulted radial corridors funneled 65,000 spectators to exact seats in under 15 minutes.',
      },
      cavea: {
        id: 'cavea',
        name: 'Stepped Marble Cavea',
        era: 'Tiered Seating',
        summary: 'Concentric sloped limestone and marble seating tiers divided by Roman social hierarchy from Emperor podium to upper portico.',
        engineeringNote: 'A 37-degree slope maximized sightlines across the 83m × 48m elliptical arena floor.',
      },
      arena: {
        id: 'arena',
        name: 'Timber & Sand Arena Floor',
        era: 'Removable Deck',
        summary: 'Heavy pine planks topped with fine yellow sand (harena) to absorb blood and provide traction for gladiators.',
        engineeringNote: 'Trapdoors hinged flush into the deck allowed props, scenery, and wild animals to appear mid-bout.',
      },
      hypogeum: {
        id: 'hypogeum',
        name: 'Underground Hypogeum Labyrinth',
        era: 'Domitian Addition',
        summary: 'Two-level subterranean stone maze housing 32 animal/gladiator lift shafts, bronze capstans, and trapdoor ramps.',
        engineeringNote: 'Drag Cutaway Explode above 35% to lift the arena floor and inspect the subterranean lift chambers.',
      },
      velarium: {
        id: 'velarium',
        name: 'Retractable Velarium Awning',
        era: 'Naval Rigging',
        summary: '240 cedar masts anchored in stone corbels suspended linen sailcloth canopies operated by sailors from the Roman fleet at Misenum.',
        engineeringNote: 'Cool shade dropped arena temperatures by up to 8°C during summer games.',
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
        engineeringNote: 'Triple-stacked arches keep wind drag low while climbing 49 meters above the valley floor.',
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
    parts: {
      casing: {
        id: 'casing',
        name: 'Polished Tura Limestone Casing',
        era: 'c. 2560 BCE',
        summary: 'Precision-cut white limestone outer blocks slanted at 51°50′ reflected desert sunlight for miles.',
        engineeringNote: 'Slide Cutaway Explode open to separate the outer shell and inspect the interior chamber network.',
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

export const Colosseum3DViewer: React.FC<{
  theme: 'futuristic' | 'ancient';
  userId?: string | null;
}> = ({ theme, userId }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [monument, setMonument] = useState<MonumentId>('colosseum');
  const [cutaway, setCutaway] = useState<number>(0.22);
  const [velariumOpen, setVelariumOpen] = useState<number>(0.85);
  const [aqueductSlope, setAqueductSlope] = useState<number>(1.2);
  const [lightingMode, setLightingMode] = useState<LightingMode>(
    theme === 'ancient' ? 'torchlight' : 'noon'
  );
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [selectedPart, setSelectedPart] = useState<PartMetadata>(
    MONUMENT_CONFIG.colosseum.parts.hypogeum
  );
  const [inspectedParts, setInspectedParts] = useState<Set<string>>(() => new Set<string>(['colosseum:hypogeum']));
  const [dockExpanded, setDockExpanded] = useState<boolean>(true);
  const [zenMode, setZenMode] = useState<boolean>(false);
  const [xpAwarded, setXpAwarded] = useState<Set<MonumentId>>(() => new Set<MonumentId>());

  // Mutable live refs read directly inside the 60fps Three.js tick loop (no re-init!)
  const liveParamsRef = useRef({
    monument,
    cutaway,
    velariumOpen,
    aqueductSlope,
    lightingMode,
    autoRotate,
  });

  useEffect(() => {
    liveParamsRef.current = {
      monument,
      cutaway,
      velariumOpen,
      aqueductSlope,
      lightingMode,
      autoRotate,
    };
  }, [monument, cutaway, velariumOpen, aqueductSlope, lightingMode, autoRotate]);

  const cameraGoalRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(24, 15, 24),
    target: new THREE.Vector3(0, 2.2, 0),
  });

  const handleSelectMonument = useCallback((next: MonumentId) => {
    setMonument(next);
    const cfg = MONUMENT_CONFIG[next];
    const firstPart = Object.values(cfg.parts)[0];
    setSelectedPart(firstPart);
    const defaultPreset = cfg.presets[0];
    cameraGoalRef.current = {
      active: true,
      pos: new THREE.Vector3(...defaultPreset.position),
      target: new THREE.Vector3(...defaultPreset.target),
    };
    if (next === 'pyramid') {
      setCutaway(0.45);
    } else if (next === 'colosseum') {
      setCutaway(0.22);
    } else {
      setCutaway(0);
    }
  }, []);

  const applyPreset = useCallback((preset: CameraPreset) => {
    cameraGoalRef.current = {
      active: true,
      pos: new THREE.Vector3(...preset.position),
      target: new THREE.Vector3(...preset.target),
    };
    if (preset.id === 'hypogeum' || preset.id === 'chambers') {
      setCutaway((prev) => Math.max(prev, 0.72));
    }
    if (preset.id === 'awning') {
      setVelariumOpen(1);
    }
  }, []);

  // Track unique inspected parts and award GrindOS XP upon inspecting 3+ parts of a monument
  const recordInspection = useCallback(
    (partKey: string) => {
      const uniqueKey = `${monument}:${partKey}`;
      setInspectedParts((prev) => {
        const next = new Set<string>(prev);
        next.add(uniqueKey);
        const countForMonument = (Array.from(next) as string[]).filter((k) =>
          k.startsWith(`${monument}:`)
        ).length;
        if (
          userId &&
          countForMonument >= 3 &&
          !xpAwarded.has(monument)
        ) {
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

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0c1220');
    scene.fog = new THREE.FogExp2('#0c1220', 0.012);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.25, 220);
    camera.position.set(24, 15, 24);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.minDistance = 8;
    controls.maxDistance = 48;
    controls.maxPolarAngle = Math.PI * 0.475;
    controls.target.set(0, 2.2, 0);

    // Interrupt preset camera glide if the user grabs orbit controls
    const onControlStart = () => {
      cameraGoalRef.current.active = false;
    };
    controls.addEventListener('start', onControlStart);

    // Lighting rig
    const hemiLight = new THREE.HemisphereLight('#bfd9ff', '#5d442b', 0.9);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight('#fff2da', 2.4);
    dirLight.position.set(22, 30, 18);
    if (!isSoftwareGl) {
      dirLight.castShadow = true;
      dirLight.shadow.mapSize.set(1024, 1024);
      dirLight.shadow.camera.near = 5;
      dirLight.shadow.camera.far = 85;
      const d = 22;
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

    const torchLightA = new THREE.PointLight('#ff9a3c', 0, 28, 1.4);
    torchLightA.position.set(0, 3.2, 0);
    scene.add(torchLightA);

    const torchLightB = new THREE.PointLight('#ff7b29', 0, 24, 1.5);
    torchLightB.position.set(8, 5, -7);
    scene.add(torchLightB);

    // Track disposable geometries and materials for cleanup
    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // Ground plaza disc
    const plazaMat = track(
      new THREE.MeshStandardMaterial({
        color: '#2d2620',
        roughness: 0.92,
        metalness: 0.05,
      })
    );
    const plazaGeo = track(new THREE.CylinderGeometry(34, 35, 0.5, 64));
    const plaza = new THREE.Mesh(plazaGeo, plazaMat);
    plaza.position.y = -0.25;
    plaza.receiveShadow = !isSoftwareGl;
    scene.add(plaza);

    const ringGridMat = track(
      new THREE.MeshStandardMaterial({
        color: '#6b5b49',
        roughness: 0.85,
        metalness: 0.12,
      })
    );
    const plinthBorderGeo = track(new THREE.RingGeometry(15.2, 16.2, 64));
    plinthBorderGeo.rotateX(-Math.PI / 2);
    const plinthBorder = new THREE.Mesh(plinthBorderGeo, ringGridMat);
    plinthBorder.position.y = 0.01;
    scene.add(plinthBorder);

    // Shared architectural materials
    const travertineMat = track(
      new THREE.MeshStandardMaterial({
        color: '#d9c5a3',
        roughness: 0.72,
        metalness: 0.06,
      })
    );
    const warmStoneMat = track(
      new THREE.MeshStandardMaterial({
        color: '#b79f7b',
        roughness: 0.78,
        metalness: 0.05,
      })
    );
    const darkMarbleMat = track(
      new THREE.MeshStandardMaterial({
        color: '#8f7960',
        roughness: 0.65,
        metalness: 0.08,
      })
    );
    const sandMat = track(
      new THREE.MeshStandardMaterial({
        color: '#deb97a',
        roughness: 0.95,
        metalness: 0.02,
      })
    );
    const cedarMat = track(
      new THREE.MeshStandardMaterial({
        color: '#6e472b',
        roughness: 0.82,
        metalness: 0.05,
      })
    );
    const linenMat = track(
      new THREE.MeshStandardMaterial({
        color: '#f2e8cf',
        roughness: 0.85,
        metalness: 0.02,
        side: THREE.DoubleSide,
      })
    );
    const bronzeMat = track(
      new THREE.MeshStandardMaterial({
        color: '#cd8c3b',
        roughness: 0.35,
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
        color: '#7c3f38',
        roughness: 0.58,
        metalness: 0.14,
      })
    );
    const whiteLimestoneMat = track(
      new THREE.MeshStandardMaterial({
        color: '#ebe4d1',
        roughness: 0.45,
        metalness: 0.06,
      })
    );
    const waterMat = track(
      new THREE.MeshStandardMaterial({
        color: '#2eb5e5',
        roughness: 0.18,
        metalness: 0.35,
        emissive: '#0c5c7a',
        emissiveIntensity: 0.35,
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

    // =========================================================
    // MONUMENT 1: COLOSSEUM GROUP
    // =========================================================
    const colosseumGroup = new THREE.Group();
    scene.add(colosseumGroup);

    const colArcadeGroup = new THREE.Group();
    const colCaveaGroup = new THREE.Group();
    const colArenaGroup = new THREE.Group();
    const colHypogeumGroup = new THREE.Group();
    const colVelariumGroup = new THREE.Group();
    colosseumGroup.add(colHypogeumGroup, colArenaGroup, colCaveaGroup, colArcadeGroup, colVelariumGroup);

    // Elliptical scale factor for Colosseum proportions (major axis X=1.22, Z=0.96)
    const ELLIPSE_X = 1.22;
    const ELLIPSE_Z = 0.96;

    // 1A. Hypogeum Subterranean Vaults & Lift Cages
    const hypPitGeo = track(new THREE.CylinderGeometry(6.8, 6.8, 0.35, 40));
    const hypPit = new THREE.Mesh(hypPitGeo, darkMarbleMat);
    hypPit.scale.set(ELLIPSE_X, 1, ELLIPSE_Z);
    hypPit.position.y = 0.18;
    colHypogeumGroup.add(hypPit);

    const wallGeo = track(new THREE.BoxGeometry(1.1, 1.35, 0.24));
    for (let ring = 0; ring < 2; ring++) {
      const r = ring === 0 ? 2.8 : 4.9;
      const segs = ring === 0 ? 10 : 16;
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        if (i % 3 === 0) continue; // passages
        const w = new THREE.Mesh(wallGeo, warmStoneMat);
        w.position.set(Math.cos(a) * r * ELLIPSE_X, 0.88, Math.sin(a) * r * ELLIPSE_Z);
        w.rotation.y = -a + Math.PI / 2;
        colHypogeumGroup.add(w);
      }
    }
    const liftCageGeo = track(new THREE.BoxGeometry(0.7, 0.85, 0.7));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const cage = new THREE.Mesh(liftCageGeo, bronzeMat);
      cage.position.set(Math.cos(a) * 3.8 * ELLIPSE_X, 0.85, Math.sin(a) * 3.8 * ELLIPSE_Z);
      colHypogeumGroup.add(cage);
    }
    tagPart(colHypogeumGroup, 'hypogeum');

    // 1B. Timber & Sand Arena Deck (lifts cleanly on cutaway)
    const deckWoodGeo = track(new THREE.CylinderGeometry(6.6, 6.6, 0.28, 40));
    const deckWood = new THREE.Mesh(deckWoodGeo, cedarMat);
    deckWood.scale.set(ELLIPSE_X, 1, ELLIPSE_Z);
    deckWood.position.y = 1.62;
    const deckSandGeo = track(new THREE.CylinderGeometry(6.42, 6.42, 0.12, 40));
    const deckSand = new THREE.Mesh(deckSandGeo, sandMat);
    deckSand.scale.set(ELLIPSE_X, 1, ELLIPSE_Z);
    deckSand.position.y = 1.78;
    colArenaGroup.add(deckWood, deckSand);
    tagPart(colArenaGroup, 'arena');

    // 1C. Stepped Marble Cavea Seating Rings (3 tiered concentric bowls)
    const seatingTiers = [
      { inner: 6.75, outer: 8.3, h: 1.4, y: 1.9, mat: travertineMat },
      { inner: 8.2, outer: 9.8, h: 1.7, y: 3.1, mat: warmStoneMat },
      { inner: 9.7, outer: 11.1, h: 1.9, y: 4.5, mat: travertineMat },
    ];
    seatingTiers.forEach((tier) => {
      const shape = new THREE.Shape();
      shape.absarc(0, 0, tier.outer, 0, Math.PI * 2, false);
      const hole = new THREE.Path();
      hole.absarc(0, 0, tier.inner, 0, Math.PI * 2, true);
      shape.holes.push(hole);
      const extrudeGeo = track(
        new THREE.ExtrudeGeometry(shape, {
          depth: tier.h,
          bevelEnabled: false,
          curveSegments: 36,
        })
      );
      extrudeGeo.rotateX(Math.PI / 2);
      const mesh = new THREE.Mesh(extrudeGeo, tier.mat);
      mesh.scale.set(ELLIPSE_X, 1, ELLIPSE_Z);
      mesh.position.y = tier.y + tier.h;
      colCaveaGroup.add(mesh);
    });
    tagPart(colCaveaGroup, 'cavea');

    // 1D. Outer Travertine Arched Arcade Facade (4 stories, cut wedge when cutaway increases)
    const outerPiers = 36;
    const pierGeo = track(new THREE.BoxGeometry(0.46, 1.85, 0.65));
    const spandrelGeo = track(new THREE.BoxGeometry(2.12, 0.42, 0.68));
    const atticWallGeo = track(new THREE.BoxGeometry(2.14, 1.45, 0.56));
    const facadeSlices: THREE.Group[] = [];

    for (let i = 0; i < outerPiers; i++) {
      const theta = (i / outerPiers) * Math.PI * 2;
      const sliceGroup = new THREE.Group();
      const rx = 11.35 * ELLIPSE_X;
      const rz = 11.35 * ELLIPSE_Z;
      sliceGroup.position.set(Math.cos(theta) * rx, 0, Math.sin(theta) * rz);
      sliceGroup.rotation.y = -theta + Math.PI / 2;

      // 3 arched arcade stories
      for (let story = 0; story < 3; story++) {
        const yBase = story * 2.05;
        const pierL = new THREE.Mesh(pierGeo, travertineMat);
        pierL.position.set(-0.78, yBase + 0.92, 0);
        const pierR = new THREE.Mesh(pierGeo, travertineMat);
        pierR.position.set(0.78, yBase + 0.92, 0);
        const lintel = new THREE.Mesh(spandrelGeo, warmStoneMat);
        lintel.position.set(0, yBase + 1.92, 0);
        sliceGroup.add(pierL, pierR, lintel);
      }
      // 4th Attic story with bronze shield accents
      const attic = new THREE.Mesh(atticWallGeo, travertineMat);
      attic.position.set(0, 6.9, 0);
      const shieldGeo = track(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 12));
      shieldGeo.rotateX(Math.PI / 2);
      const clipeus = new THREE.Mesh(shieldGeo, bronzeMat);
      clipeus.position.set(0, 6.9, 0.3);
      sliceGroup.add(attic, clipeus);

      // Front cutaway quadrant slices smoothly retract outward & fade down when exploding
      sliceGroup.userData.isCutawaySector = theta > 0.15 && theta < 1.65;
      sliceGroup.userData.baseX = sliceGroup.position.x;
      sliceGroup.userData.baseZ = sliceGroup.position.z;
      sliceGroup.userData.theta = theta;

      colArcadeGroup.add(sliceGroup);
      facadeSlices.push(sliceGroup);
    }
    tagPart(colArcadeGroup, 'arcade');

    // 1E. Retractable Velarium Cedar Masts & Linen Awning Sails
    const mastGeo = track(new THREE.CylinderGeometry(0.08, 0.11, 2.2, 8));
    const sailSectors: THREE.Mesh[] = [];
    const sailCount = 24;
    for (let i = 0; i < sailCount; i++) {
      const a0 = (i / sailCount) * Math.PI * 2;
      const a1 = ((i + 0.86) / sailCount) * Math.PI * 2;
      const mast = new THREE.Mesh(mastGeo, cedarMat);
      mast.position.set(Math.cos(a0) * 11.4 * ELLIPSE_X, 8.2, Math.sin(a0) * 11.4 * ELLIPSE_Z);
      colVelariumGroup.add(mast);

      const sailShape = new THREE.Shape();
      sailShape.moveTo(Math.cos(a0) * 11.1 * ELLIPSE_X, Math.sin(a0) * 11.1 * ELLIPSE_Z);
      sailShape.lineTo(Math.cos(a1) * 11.1 * ELLIPSE_X, Math.sin(a1) * 11.1 * ELLIPSE_Z);
      sailShape.lineTo(Math.cos(a1) * 6.9 * ELLIPSE_X, Math.sin(a1) * 6.9 * ELLIPSE_Z);
      sailShape.lineTo(Math.cos(a0) * 6.9 * ELLIPSE_X, Math.sin(a0) * 6.9 * ELLIPSE_Z);
      sailShape.closePath();

      const sailGeo = track(new THREE.ShapeGeometry(sailShape));
      sailGeo.rotateX(Math.PI / 2);
      const sailMesh = new THREE.Mesh(sailGeo, linenMat);
      sailMesh.position.y = 8.45;
      sailMesh.userData.anchorX = Math.cos((a0 + a1) * 0.5) * 11.1 * ELLIPSE_X;
      sailMesh.userData.anchorZ = Math.sin((a0 + a1) * 0.5) * 11.1 * ELLIPSE_Z;
      colVelariumGroup.add(sailMesh);
      sailSectors.push(sailMesh);
    }
    tagPart(colVelariumGroup, 'velarium');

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

    // River trench water below lower piers
    const riverGeo = track(new THREE.BoxGeometry(11, 0.25, 32));
    const river = new THREE.Mesh(riverGeo, waterMat);
    river.position.set(0, 0.14, 0);
    aqueductGroup.add(river);

    const aqPierBaseGeo = track(new THREE.BoxGeometry(1.3, 4.0, 2.2));
    const aqCutwaterGeo = track(new THREE.ConeGeometry(1.1, 3.6, 4));
    const aqMidPierGeo = track(new THREE.BoxGeometry(1.05, 3.4, 1.8));
    const aqArchCrownGeo = track(new THREE.BoxGeometry(2.7, 0.65, 1.85));
    const aqTopArchGeo = track(new THREE.BoxGeometry(1.25, 1.25, 1.4));

    const spanXPositions = [-10.5, -7, -3.5, 0, 3.5, 7, 10.5];
    spanXPositions.forEach((x) => {
      // Tier 1 piers + cutwaters
      const p1 = new THREE.Mesh(aqPierBaseGeo, travertineMat);
      p1.position.set(x, 2.0, 0);
      const cw = new THREE.Mesh(aqCutwaterGeo, warmStoneMat);
      cw.rotation.y = Math.PI / 4;
      cw.position.set(x, 1.8, 1.15);
      aqPiersGroup.add(p1, cw);

      // Tier 2 mid piers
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

    // Tier 3 upper arcade supporting Specus channel
    for (let i = -11; i <= 11; i += 1.65) {
      const pillar = new THREE.Mesh(aqTopArchGeo, warmStoneMat);
      pillar.position.set(i, 8.3, 0);
      aqArchesGroup.add(pillar);
    }
    tagPart(aqPiersGroup, 'piers');
    tagPart(aqArchesGroup, 'arches');

    // Specus water channel + flowing water particles
    const specusFloorGeo = track(new THREE.BoxGeometry(24, 0.35, 1.55));
    const specusWallGeo = track(new THREE.BoxGeometry(24, 0.75, 0.2));
    const specusFloor = new THREE.Mesh(specusFloorGeo, darkMarbleMat);
    specusFloor.position.set(0, 9.05, 0);
    const specusWallN = new THREE.Mesh(specusWallGeo, travertineMat);
    specusWallN.position.set(0, 9.5, -0.68);
    const specusWallS = new THREE.Mesh(specusWallGeo, travertineMat);
    specusWallS.position.set(0, 9.5, 0.68);
    const specusStreamGeo = track(new THREE.BoxGeometry(23.8, 0.24, 1.1));
    const specusStream = new THREE.Mesh(specusStreamGeo, waterMat);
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

    // Inner stepped core plinth
    const coreStep1 = new THREE.Mesh(track(new THREE.BoxGeometry(15.2, 2.2, 15.2)), warmStoneMat);
    coreStep1.position.y = 1.1;
    const coreStep2 = new THREE.Mesh(track(new THREE.BoxGeometry(11.6, 2.4, 11.6)), warmStoneMat);
    coreStep2.position.y = 3.4;
    pyramidGroup.add(coreStep1, coreStep2);

    // Two split exterior limestone pyramid halves that glide open cleanly on cutaway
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

    // Golden Electrum Pyramidion
    const capGeo = track(new THREE.ConeGeometry(2.15, 2.0, 4));
    capGeo.rotateY(Math.PI / 4);
    const capMesh = new THREE.Mesh(capGeo, goldMat);
    capMesh.position.y = 10.65;
    pyrCapstone.add(capMesh);
    tagPart(pyrCapstone, 'capstone');

    // Corbeled Grand Gallery Ramp
    const galleryGeo = track(new THREE.BoxGeometry(6.8, 0.95, 1.35));
    const galleryMesh = new THREE.Mesh(galleryGeo, travertineMat);
    galleryMesh.position.set(-1.3, 4.1, 0);
    galleryMesh.rotation.z = 0.44;
    pyrGalleryGroup.add(galleryMesh);
    tagPart(pyrGalleryGroup, 'gallery');

    // Granite King's Chamber & Sarcophagus
    const chamberFloor = new THREE.Mesh(track(new THREE.BoxGeometry(3.6, 0.4, 2.6)), graniteMat);
    chamberFloor.position.set(1.8, 5.4, 0);
    const chamberRoof = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 0.5, 2.8)), graniteMat);
    chamberRoof.position.set(1.8, 7.6, 0);
    const sarcophagus = new THREE.Mesh(track(new THREE.BoxGeometry(1.3, 0.65, 0.72)), goldMat);
    sarcophagus.position.set(2.1, 5.9, 0);
    pyrKingsGroup.add(chamberFloor, chamberRoof, sarcophagus);
    tagPart(pyrKingsGroup, 'kings');

    // Raycasting pointer click inspection (never triggers on orbit drag)
    const raycaster = new THREE.Raycaster();
    const ndcPointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (dx * dx + dy * dy > 36) return; // dragged to orbit, skip selection

      const rect = renderer.domElement.getBoundingClientRect();
      ndcPointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ndcPointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndcPointer, camera);

      const activeGroup =
        liveParamsRef.current.monument === 'colosseum'
          ? colosseumGroup
          : liveParamsRef.current.monument === 'aqueduct'
            ? aqueductGroup
            : pyramidGroup;

      const hits = raycaster.intersectObjects(activeGroup.children, true);
      for (const hit of hits) {
        const partId = hit.object.userData?.partId as string | undefined;
        if (partId) {
          const cfg = MONUMENT_CONFIG[liveParamsRef.current.monument];
          if (cfg.parts[partId]) {
            setSelectedPart(cfg.parts[partId]);
            recordInspectionRef.current(partId);
          }
          break;
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Animation loop with smoothed damping & zero per-frame allocations
    let animId = 0;
    let lastTime = performance.now();
    let dampedCutaway = liveParamsRef.current.cutaway;
    let dampedVelarium = liveParamsRef.current.velariumOpen;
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

      // Toggle monument group visibility
      colosseumGroup.visible = p.monument === 'colosseum';
      aqueductGroup.visible = p.monument === 'aqueduct';
      pyramidGroup.visible = p.monument === 'pyramid';

      // Smooth damped slider interpolation
      dampedCutaway = THREE.MathUtils.damp(dampedCutaway, p.cutaway, 6.5, dt);
      dampedVelarium = THREE.MathUtils.damp(dampedVelarium, p.velariumOpen, 6.5, dt);
      dampedSlope = THREE.MathUtils.damp(dampedSlope, p.aqueductSlope, 6.5, dt);

      // Update Colosseum cutaway & velarium sails
      if (p.monument === 'colosseum') {
        colArenaGroup.position.y = dampedCutaway * 4.4;
        colVelariumGroup.position.y = dampedCutaway * 2.2;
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
        sailSectors.forEach((sail) => {
          sail.scale.setScalar(0.15 + dampedVelarium * 0.85);
          sail.visible = dampedVelarium > 0.06;
        });
      }

      // Update Aqueduct slope tilt & flowing particles
      if (p.monument === 'aqueduct') {
        aqSpecusGroup.rotation.z = -dampedSlope * 0.018;
        const speed = 1.6 + dampedSlope * 3.4;
        waterDroplets.forEach((d) => {
          d.position.x += speed * dt;
          if (d.position.x > 11.7) d.position.x = -11.7;
        });
      }

      // Update Pyramid split casing reveal
      if (p.monument === 'pyramid') {
        const splitOffset = dampedCutaway * 7.2;
        pyrCasingL.position.set(-splitOffset * 0.45, 0, -splitOffset);
        pyrCasingR.position.set(splitOffset * 0.45, 0, splitOffset);
        pyrCapstone.position.y = dampedCutaway * 1.6;
      }

      // Lighting mood interpolation
      const isTorch = p.lightingMode === 'torchlight';
      currentSky.lerp(isTorch ? torchSky : noonSky, 0.06);
      scene.background = currentSky;
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(currentSky);
      }
      dirLight.intensity = THREE.MathUtils.damp(dirLight.intensity, isTorch ? 0.9 : 2.5, 5, dt);
      hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, isTorch ? 0.45 : 0.95, 5, dt);
      const flicker = Math.sin(now * 0.008) * 1.4 + Math.cos(now * 0.013) * 0.9;
      torchLightA.intensity = isTorch ? 28 + flicker : 0;
      torchLightB.intensity = isTorch ? 20 - flicker * 0.6 : 0;

      // Preset camera glide
      if (cameraGoalRef.current.active) {
        camera.position.lerp(cameraGoalRef.current.pos, 0.08);
        controls.target.lerp(cameraGoalRef.current.target, 0.08);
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
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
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

  return (
    <div
      className={cn(
        'relative w-full h-[640px] md:h-[700px] rounded-[32px] border overflow-hidden select-none',
        theme === 'futuristic'
          ? 'border-cyan-500/35 bg-[#0c1220]'
          : 'border-amber-600/40 bg-[#140d08]'
      )}
    >
      {/* Dedicated Three.js Canvas Mount (Strictly Isolated, Zero React Children) */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Top-Left Monument Switcher + Camera Presets (Solid/Translucent without backdrop-blur over WebGL) */}
      <div className="absolute top-4 left-4 right-4 flex flex-wrap items-start justify-between gap-3 pointer-events-none z-10">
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
                  'px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-colors whitespace-nowrap',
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
              {activeConfig.presets.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => applyPreset(preset)}
                  className="px-3 py-1.5 rounded-xl bg-[#0b111d]/90 hover:bg-[#172236] border border-white/15 text-[11px] font-bold text-white/90 flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Compass size={12} className="text-cyan-400" />
                  <span>{preset.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Top-Right Quick Actions */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            onClick={() =>
              setLightingMode((m) => (m === 'noon' ? 'torchlight' : 'noon'))
            }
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
            <span>{autoRotate ? 'Orbit On' : 'Orbit Paused'}</span>
          </button>

          <button
            onClick={() => setZenMode((z) => !z)}
            className="px-3 py-2 rounded-xl bg-[#090e18]/92 border border-white/15 text-xs font-bold text-white/90 hover:bg-white/10 flex items-center gap-1.5 whitespace-nowrap"
            title="Toggle full viewport inspection"
          >
            {zenMode ? <Eye size={14} /> : <EyeOff size={14} />}
            <span>{zenMode ? 'Show HUD' : 'Zen View'}</span>
          </button>
        </div>
      </div>

      {/* Selected Part Callout Card (Top-Left/Middle) */}
      {!zenMode && (
        <div className="absolute top-32 left-4 max-w-sm pointer-events-auto z-10 hidden sm:block">
          <div className="p-4 rounded-2xl bg-[#090e18]/92 border border-white/15 shadow-2xl space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-amber-300">
                {selectedPart.era} · Click any 3D layer
              </span>
              <span className="text-[11px] font-bold text-emerald-300 tabular-nums flex items-center gap-1">
                {xpAwarded.has(monument) && <CheckCircle2 size={12} />}
                {inspectedCount}/{totalPartCount} inspected
              </span>
            </div>
            <h3 className="text-base font-black text-white leading-tight">
              {selectedPart.name}
            </h3>
            <p className="text-xs text-white/80 leading-relaxed">{selectedPart.summary}</p>
            <p className="text-[11px] text-cyan-300/95 bg-cyan-500/10 border border-cyan-500/25 rounded-xl px-3 py-2 leading-relaxed">
              {selectedPart.engineeringNote}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {(Object.values(activeConfig.parts) as PartMetadata[]).map((part) => (
                <button
                  key={part.id}
                  onClick={() => {
                    setSelectedPart(part);
                    recordInspection(part.id);
                    if (part.id === 'hypogeum' || part.id === 'gallery' || part.id === 'kings') {
                      setCutaway((prev) => Math.max(prev, 0.78));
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

      {/* Collapsible Bottom Control Dock inside Viewport */}
      {!zenMode && (
        <div className="absolute bottom-4 left-4 right-4 flex justify-center pointer-events-none z-10">
          <div className="pointer-events-auto w-full max-w-3xl rounded-2xl bg-[#090e18]/94 border border-white/15 shadow-2xl px-4 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <Layers size={15} className="text-cyan-400" />
                <span className="text-xs font-black uppercase tracking-wider text-white">
                  {activeConfig.title}
                </span>
              </div>
              <button
                onClick={() => setDockExpanded((d) => !d)}
                className="text-[11px] font-bold text-cyan-300 hover:underline"
              >
                {dockExpanded ? 'Hide Sliders' : 'Show Sliders'}
              </button>
            </div>

            {dockExpanded && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-white/10">
                {monument === 'aqueduct' ? (
                  <>
                    <label className="space-y-1.5 block">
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
                    <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-white/5 border border-white/10">
                      <span className="text-xs text-white/75 font-semibold">
                        Estimated City Supply
                      </span>
                      <span className="text-sm font-black text-emerald-300 tabular-nums">
                        {(flowLitersPerDay / 1_000_000).toFixed(1)}M L / day
                      </span>
                    </div>
                  </>
                ) : (
                  <>
                    <label className="space-y-1.5 block">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-white/85">
                          {monument === 'colosseum'
                            ? 'Cutaway & Hypogeum Lift'
                            : 'Casing Split Cutaway'}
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
                          recordInspection(
                            monument === 'colosseum' ? 'hypogeum' : 'gallery'
                          );
                        }}
                        className="w-full accent-cyan-400 cursor-pointer"
                      />
                    </label>

                    {monument === 'colosseum' ? (
                      <label className="space-y-1.5 block">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-white/85">
                            Velarium Sun Awning Extension
                          </span>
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
                    ) : (
                      <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-white/5 border border-white/10">
                        <span className="text-xs text-white/75 font-semibold flex items-center gap-1.5">
                          <Sparkles size={13} className="text-amber-300" />
                          Drag to orbit, scroll to zoom, click chambers
                        </span>
                        <span className="text-xs font-black text-amber-300 tabular-nums">
                          2.3M Blocks
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
