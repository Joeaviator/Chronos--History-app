import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  AlertCircle,
  Compass,
  Eye,
  EyeOff,
  Grid,
  Hand,
  Maximize2,
  Minimize2,
  Move3D,
  Palette,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { WwiiEquipment, WwiiPaintScheme } from '../../data/wwii/types';
import { cn } from '../../lib/utils';
import {
  ChurchillShaderUniforms,
  buildChurchillLiveryThumbSvg,
  churchillLiveryIdToIndex,
  createChurchillArmorSurfaceMaps,
  isPostWarChurchillScheme,
  patchChurchillArmorShader,
} from './churchillDetail';
import {
  CHURCHILL_ENV_PRESETS,
  ChurchillEnvPresetId,
  ChurchillEnvironmentBuild,
  buildChurchillEnvironment,
} from './churchillEnvironment';

THREE.Cache.enabled = true;

export interface WwiiChurchillViewerProps {
  equipment: WwiiEquipment;
  selectedComponentId: string | null;
  onSelectComponent: (componentId: string | null, focusCamera?: boolean) => void;
  activePaintScheme?: WwiiPaintScheme;
  onSelectPaintScheme?: (scheme: WwiiPaintScheme) => void;
  focusRequestTick: number;
  isDarkTheme: boolean;
}

type ChurchillCameraViewId =
  | 'showcase'
  | 'front'
  | 'left'
  | 'right'
  | 'rear'
  | 'turret-cupola'
  | 'bogies';

interface CameraPreset {
  id: ChurchillCameraViewId;
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
}

const CAMERA_PRESETS: CameraPreset[] = [
  { id: 'showcase', label: '3/4 Exhibit', pos: [9.4, 3.45, 9.6], target: [0, 1.25, 0.35] },
  { id: 'front', label: 'Front 152mm Glacis', pos: [0.35, 1.75, 9.6], target: [0, 1.18, 0.65] },
  { id: 'left', label: 'Left Profile', pos: [11.2, 1.85, 0.15], target: [0, 1.18, 0.1] },
  { id: 'right', label: 'Right Escape Door', pos: [-11.2, 1.85, 0.15], target: [0, 1.18, 0.1] },
  { id: 'rear', label: 'Rear Engine Deck', pos: [-1.75, 3.75, -8.2], target: [0, 1.32, -1.0] },
  { id: 'turret-cupola', label: 'Turret & Cupola', pos: [3.95, 3.65, 2.35], target: [0, 1.98, 0.18] },
  { id: 'bogies', label: '11-Wheel Bogies', pos: [5.4, 0.88, 1.3], target: [1.24, 0.56, 0.1] },
];

const DEMO_COMMENTARY_CHAPTERS = [
  {
    title: '11 Small Bogie Wheels & Coil-Spring Trench Crossing',
    detail:
      'Eleven small 254 mm cast road wheels per side cushion 40.6 tonnes on vertical coil springs, while raised front and rear climbing wheels help bridge ditches up to 3.0 m wide.',
  },
  {
    title: 'Full-Length Wrap-Around Track Horns',
    detail:
      'Continuous 20.5-inch manganese-steel tracks loop from raised front tension idlers over upper mudguard skids to high rear toothed drive sprockets.',
  },
  {
    title: '152 mm Vertical Armour & Circular Side Escape Doors',
    detail:
      'Thick 152 mm frontal armour shielded advancing infantry at walking pace, while circular bolted side pannier doors offered protected crew egress and resupply.',
  },
  {
    title: 'Composite 152 mm Turret & 75 mm ROQF Mk V Ordnance',
    detail:
      'The heavy cast-and-welded Mk VII turret houses an all-round 8-vision-block commander cupola, rear stowage bin, and counterweight-balanced 75 mm Mk V gun.',
  },
];

/**
 * Exact Churchill Mk VII closed track centerline at |x| = 1.24 m.
 * Ground run sits at y = 0.035 (grousers touch y = 0.000), climbs past front/rear W0 & W10,
 * wraps raised front idler (z=+3.24, y=0.88) and rear toothed sprocket (z=-3.22, y=0.88),
 * and sweeps cleanly along upper mudguard return shelf (y=1.245).
 */
function buildChurchillTrackCurve(): THREE.CatmullRomCurve3 {
  const pts = [
    // Bottom ground-contact tangent run (under W9..W1)
    new THREE.Vector3(0, 0.035, -2.09),
    new THREE.Vector3(0, 0.035, -1.05),
    new THREE.Vector3(0, 0.035, 0.0),
    new THREE.Vector3(0, 0.035, 1.05),
    new THREE.Vector3(0, 0.035, 2.15),
    // Climb past raised W0 (z=2.66, y=0.39) up around Front Idler (z=+3.24, y=0.88, r=0.365)
    new THREE.Vector3(0, 0.13, 2.66),
    new THREE.Vector3(0, 0.48, 3.44),
    new THREE.Vector3(0, 0.88, 3.63),
    new THREE.Vector3(0, 1.18, 3.46),
    new THREE.Vector3(0, 1.265, 3.12),
    // Upper return skid rail inside top mudguard trough (below y=1.402)
    new THREE.Vector3(0, 1.245, 2.10),
    new THREE.Vector3(0, 1.245, 1.0),
    new THREE.Vector3(0, 1.245, 0.0),
    new THREE.Vector3(0, 1.245, -1.0),
    new THREE.Vector3(0, 1.245, -2.10),
    // Wrap around Rear Toothed Drive Sprocket (z=-3.22, y=0.88, r=0.37)
    new THREE.Vector3(0, 1.265, -3.10),
    new THREE.Vector3(0, 1.18, -3.45),
    new THREE.Vector3(0, 0.88, -3.61),
    new THREE.Vector3(0, 0.48, -3.42),
    // Descend past raised W10 (z=-2.62, y=0.39)
    new THREE.Vector3(0, 0.13, -2.62),
  ];
  return new THREE.CatmullRomCurve3(pts, true, 'centripetal', 0.25);
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 126);
  grad.addColorStop(0, 'rgba(6, 7, 10, 0.74)');
  grad.addColorStop(0.58, 'rgba(6, 7, 10, 0.44)');
  grad.addColorStop(1, 'rgba(6, 7, 10, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function mergeTrackMasterGeometry(masterGroup: THREE.Object3D): THREE.BufferGeometry | null {
  masterGroup.updateMatrixWorld(true);
  const parts: THREE.BufferGeometry[] = [];
  const rootInv = masterGroup.matrixWorld.clone().invert();

  masterGroup.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      const g = m.geometry.clone();
      const relMat = new THREE.Matrix4().multiplyMatrices(rootInv, m.matrixWorld);
      g.applyMatrix4(relMat);
      const nonIndexed = g.index ? g.toNonIndexed() : g;
      if (nonIndexed.getAttribute('tangent')) nonIndexed.deleteAttribute('tangent');
      if (!nonIndexed.getAttribute('normal')) nonIndexed.computeVertexNormals();
      if (!nonIndexed.getAttribute('uv')) {
        const count = nonIndexed.getAttribute('position').count;
        nonIndexed.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
      }
      parts.push(nonIndexed);
    }
  });

  if (parts.length === 0) return null;
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

function resolveChurchillComponentId(obj: THREE.Object3D | null): string | null {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (cur.userData?.componentId) return cur.userData.componentId as string;
    const n = cur.name || '';
    if (n === 'gun_75mm_assembly' || n.startsWith('gun_75_')) return 'churchill-75mm';
    if (n.startsWith('mantlet_') || n === 'turret_cast_shell' || n === 'turret_roof_plate' || n === 'turret_ring_collar' || n.startsWith('turret_lift') || n === 'turret_loader_pistol_port' || n.startsWith('coaxial_')) {
      return 'churchill-turret';
    }
    if (
      n === 'turret_cupola_hatches' ||
      n.startsWith('commander_cupola') ||
      n.startsWith('cupola_vision') ||
      n.startsWith('loader_') ||
      n.startsWith('gunner_periscope') ||
      n === 'turret_roof_vent_dome' ||
      n === 'smoke_discharger_tube' ||
      n === 'wireless_antenna_base' ||
      n === 'radio_whip_antenna' ||
      n.startsWith('turret_rear_bin') ||
      n.startsWith('turret_bin_')
    ) {
      return 'churchill-cupola';
    }
    if (
      n === 'hull_glacis_visor' ||
      n.startsWith('glacis_152mm') ||
      n.startsWith('driver_') ||
      n.startsWith('codriver_') ||
      n.startsWith('bow_besa') ||
      n.startsWith('besa_') ||
      n.startsWith('front_shackle') ||
      n.startsWith('front_tow') ||
      n === 'front_lower_cross_beam' ||
      n.startsWith('front_headlight') ||
      n.startsWith('headlight_')
    ) {
      return 'churchill-glacis';
    }
    if (
      n === 'running_gear' ||
      n.startsWith('bogie_') ||
      n.startsWith('wheel_') ||
      n.startsWith('idler_') ||
      n.startsWith('sprocket_')
    ) {
      return 'churchill-wheels';
    }
    if (n.startsWith('track_') || n.startsWith('spare_track_')) return 'churchill-tracks';
    if (
      n === 'hull_engine_deck' ||
      n.startsWith('radiator_') ||
      n.startsWith('engine_hatch') ||
      n.startsWith('rear_gearbox') ||
      n.startsWith('rear_deck') ||
      n.startsWith('rear_armoured') ||
      n.startsWith('exhaust_') ||
      n.startsWith('side_air_louvre') ||
      n.startsWith('louvre_')
    ) {
      return 'churchill-engine';
    }
    if (
      n === 'hull_panniers_doors' ||
      n === 'central_armoured_hull' ||
      n === 'hull_belly_plate' ||
      n.startsWith('pannier_') ||
      n.startsWith('fender_') ||
      n.startsWith('circular_escape_door') ||
      n.startsWith('escape_door_') ||
      n.startsWith('tow_cable') ||
      n.startsWith('external_shovel') ||
      n === 'rear_stowage_box' ||
      n === 'rear_pintle_hitch'
    ) {
      return 'churchill-hull';
    }
    cur = cur.parent;
  }
  return null;
}

interface HighlightMeshEntry {
  mesh: THREE.Mesh;
  componentId: string;
  baseMat: THREE.Material;
}

interface ChurchillBogieEntry {
  unit: THREE.Object3D;
  wheel: THREE.Object3D;
  restY: number;
  zOffset: number;
  sideSign: number;
}

/** Subtle uneven European ground undulation (meters) for Churchill bogie articulation demo. */
function sampleChurchillTerrain(worldZ: number, sideSign: number): number {
  return 0.024 * Math.sin(worldZ * 1.25 + sideSign * 0.45) + 0.012 * Math.cos(worldZ * 2.45);
}

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _scale = new THREE.Vector3(1, 1, 1);

export const WwiiChurchillViewer: React.FC<WwiiChurchillViewerProps> = ({
  equipment,
  selectedComponentId,
  onSelectComponent,
  activePaintScheme,
  onSelectPaintScheme,
  focusRequestTick,
  isDarkTheme,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasWrapRef = useRef<HTMLDivElement>(null);

  const [envId, setEnvId] = useState<ChurchillEnvPresetId>('museum');
  const [activeView, setActiveView] = useState<ChurchillCameraViewId>('showcase');
  const [interactionMode, setInteractionMode] = useState<'orbit' | 'pan'>('orbit');
  const [wireframe, setWireframe] = useState(false);
  const [showLiveryDrawer, setShowLiveryDrawer] = useState(false);
  const [showHud, setShowHud] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');

  // Non-operational mechanical turret & 75 mm gun inspection angles
  const [turretYawDeg, setTurretYawDeg] = useState(0);
  const [barrelElevDeg, setBarrelElevDeg] = useState(2);
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [demoChapterIdx, setDemoChapterIdx] = useState(0);

  const currentScheme = activePaintScheme || equipment.paintSchemes[0];
  const currentEnv = useMemo(
    () => CHURCHILL_ENV_PRESETS.find((e) => e.id === envId) || CHURCHILL_ENV_PRESETS[0],
    [envId]
  );

  const { wwiiSchemes, postWarSchemes } = useMemo(() => {
    const wwii: WwiiPaintScheme[] = [];
    const postWar: WwiiPaintScheme[] = [];
    equipment.paintSchemes.forEach((s) => {
      if (isPostWarChurchillScheme(s.id)) postWar.push(s);
      else wwii.push(s);
    });
    return { wwiiSchemes: wwii, postWarSchemes: postWar };
  }, [equipment.paintSchemes]);

  const liveryThumbs = useMemo(() => {
    const map: Record<string, string> = {};
    equipment.paintSchemes.forEach((s) => {
      map[s.id] = buildChurchillLiveryThumbSvg(s.id, s.primaryHex, s.secondaryHex, s.accentHex);
    });
    return map;
  }, [equipment.paintSchemes]);

  const turretYawRef = useRef(0);
  const barrelElevRef = useRef(2);
  const demoPlayingRef = useRef(false);
  const userTurretOverrideRef = useRef(false);
  const wireframeRef = useRef(false);
  const envIdRef = useRef<ChurchillEnvPresetId>(envId);
  const liveryIdRef = useRef<string>(currentScheme.id);

  useEffect(() => {
    turretYawRef.current = turretYawDeg;
  }, [turretYawDeg]);

  useEffect(() => {
    barrelElevRef.current = barrelElevDeg;
  }, [barrelElevDeg]);

  useEffect(() => {
    demoPlayingRef.current = demoPlaying;
  }, [demoPlaying]);

  useEffect(() => {
    wireframeRef.current = wireframe;
  }, [wireframe]);

  useEffect(() => {
    envIdRef.current = envId;
  }, [envId]);

  useEffect(() => {
    liveryIdRef.current = currentScheme.id;
  }, [currentScheme.id]);

  const threeRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    sunLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    fillLight: THREE.DirectionalLight;
    uniforms: ChurchillShaderUniforms;
    vehicleRoot: THREE.Group;
    hullGroup: THREE.Group | null;
    turretRoot: THREE.Group | null;
    mantletRoot: THREE.Group | null;
    bogies: ChurchillBogieEntry[];
    idlerL: THREE.Object3D | null;
    idlerR: THREE.Object3D | null;
    sprocketL: THREE.Object3D | null;
    sprocketR: THREE.Object3D | null;
    trackInstL: THREE.InstancedMesh | null;
    trackInstR: THREE.InstancedMesh | null;
    trackCurve: THREE.CatmullRomCurve3;
    trackLength: number;
    contactShadow: THREE.Mesh;
    envBuild: ChurchillEnvironmentBuild | null;
    activeEnvId: ChurchillEnvPresetId;
    highlightEntries: HighlightMeshEntry[];
    allMaterials: THREE.MeshStandardMaterial[];
    camAnim: {
      active: boolean;
      goalPos: THREE.Vector3;
      goalTarget: THREE.Vector3;
    };
    requestRender: () => void;
    trackPhase: number;
    groundDist: number;
    isSoftwareGl: boolean;
  } | null>(null);

  const highlightMatsRef = useRef<Map<string, THREE.MeshStandardMaterial>>(new Map());
  const onSelectCompRef = useRef(onSelectComponent);
  useEffect(() => {
    onSelectCompRef.current = onSelectComponent;
  }, [onSelectComponent]);

  useEffect(() => {
    if (!demoPlaying) return;
    const id = window.setInterval(() => {
      setDemoChapterIdx((prev) => (prev + 1) % DEMO_COMMENTARY_CHAPTERS.length);
    }, 6500);
    return () => window.clearInterval(id);
  }, [demoPlaying]);

  useEffect(() => {
    const mount = canvasWrapRef.current;
    if (!mount) return;
    const ac = new AbortController();

    // Hardware vs Software WebGL probe
    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const w = mount.clientWidth || 960;
    const h = mount.clientHeight || 540;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    const scene = new THREE.Scene();
    const initEnv = CHURCHILL_ENV_PRESETS.find((e) => e.id === envIdRef.current) || CHURCHILL_ENV_PRESETS[3];
    scene.background = new THREE.Color(initEnv.skyColor);
    scene.fog = new THREE.FogExp2(initEnv.fogColor, initEnv.fogDensity);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(36, w / h, 0.15, 220);
    const startPreset = CAMERA_PRESETS[0];
    camera.position.set(...startPreset.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...startPreset.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.minDistance = 2.6;
    controls.maxDistance = 24;
    controls.maxPolarAngle = Math.PI * 0.488;
    controls.update();

    const hemiLight = new THREE.HemisphereLight(initEnv.hemiSky, initEnv.hemiGround, initEnv.hemiIntensity);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(initEnv.sunColor, initEnv.sunIntensity);
    sunLight.position.set(...initEnv.sunPos);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 65;
    const d = 10;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(0xc2d8f2, 0.68);
    fillLight.position.set(-14, 9, -12);
    scene.add(fillLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const envBuild = buildChurchillEnvironment(initEnv.id, maxAniso);
    scene.add(envBuild.group);

    // Contact shadow plane directly under Churchill long hull
    const contactShadowTex = createContactShadowTexture();
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.56,
    });
    const contactShadowGeo = new THREE.PlaneGeometry(5.6, 9.6);
    contactShadowGeo.rotateX(-Math.PI / 2);
    const contactShadow = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    contactShadow.position.y = 0.004;
    scene.add(contactShadow);

    const vehicleRoot = new THREE.Group();
    scene.add(vehicleRoot);

    const uniforms: ChurchillShaderUniforms = {
      uLiveryIndex: { value: churchillLiveryIdToIndex(liveryIdRef.current) },
      uWeathering: { value: initEnv.weathering },
      uDustTint: { value: new THREE.Color(initEnv.dustTint) },
      uVehicleInvMatrix: { value: new THREE.Matrix4() },
    };

    const { bumpMap, roughnessMap } = createChurchillArmorSurfaceMaps();
    bumpMap.anisotropy = maxAniso;
    roughnessMap.anisotropy = maxAniso;

    const trackCurve = buildChurchillTrackCurve();
    const trackLength = trackCurve.getLength();

    const stateObj = {
      scene,
      camera,
      renderer,
      controls,
      sunLight,
      hemiLight,
      fillLight,
      uniforms,
      vehicleRoot,
      hullGroup: null as THREE.Group | null,
      turretRoot: null as THREE.Group | null,
      mantletRoot: null as THREE.Group | null,
      bogies: [] as ChurchillBogieEntry[],
      idlerL: null as THREE.Object3D | null,
      idlerR: null as THREE.Object3D | null,
      sprocketL: null as THREE.Object3D | null,
      sprocketR: null as THREE.Object3D | null,
      trackInstL: null as THREE.InstancedMesh | null,
      trackInstR: null as THREE.InstancedMesh | null,
      trackCurve,
      trackLength,
      contactShadow,
      envBuild,
      activeEnvId: initEnv.id,
      highlightEntries: [] as HighlightMeshEntry[],
      allMaterials: [] as THREE.MeshStandardMaterial[],
      camAnim: {
        active: false,
        goalPos: new THREE.Vector3(...startPreset.pos),
        goalTarget: new THREE.Vector3(...startPreset.target),
      },
      requestRender: () => {},
      trackPhase: 0,
      groundDist: 0,
      isSoftwareGl,
    };
    threeRef.current = stateObj;

    const TRACK_COUNT = 96;
    const positionTrackLinks = (inst: THREE.InstancedMesh, xSide: number, phaseOffset: number, sideSign: number) => {
      for (let i = 0; i < TRACK_COUNT; i++) {
        const u = (((i / TRACK_COUNT + phaseOffset) % 1) + 1) % 1;
        trackCurve.getPointAt(u, _vec3A);
        trackCurve.getTangentAt(u, _vec3B);

        // Apply subtle terrain articulation along bottom ground contact run when demoing
        let yAdj = _vec3A.y;
        if (_vec3A.y < 0.25 && demoPlayingRef.current) {
          yAdj += sampleChurchillTerrain(stateObj.groundDist + _vec3A.z, sideSign) * 0.55;
        }
        _vec3A.set(xSide, yAdj, _vec3A.z);

        // Orient shoe local +Z along tangent, +Y outward normal
        const yawAngle = Math.atan2(_vec3B.y, _vec3B.z);
        _quat.setFromAxisAngle(_scale.set(1, 0, 0), -yawAngle);
        _scale.set(1, 1, 1);
        _mat4.compose(_vec3A, _quat, _scale);
        inst.setMatrixAt(i, _mat4);
      }
      inst.instanceMatrix.needsUpdate = true;
    };

    const advanceKinematics = (dt: number) => {
      // Smooth camera transition
      if (stateObj.camAnim.active) {
        const k = Math.min(1, 1 - Math.exp(-6.5 * dt));
        camera.position.lerp(stateObj.camAnim.goalPos, k);
        controls.target.lerp(stateObj.camAnim.goalTarget, k);
        if (
          camera.position.distanceTo(stateObj.camAnim.goalPos) < 0.025 &&
          controls.target.distanceTo(stateObj.camAnim.goalTarget) < 0.025
        ) {
          camera.position.copy(stateObj.camAnim.goalPos);
          controls.target.copy(stateObj.camAnim.goalTarget);
          stateObj.camAnim.active = false;
        }
      }

      // Turret & gun mechanical inspection rotation
      if (stateObj.turretRoot) {
        let targetYawRad = THREE.MathUtils.degToRad(turretYawRef.current);
        if (demoPlayingRef.current && !userTurretOverrideRef.current) {
          targetYawRad = Math.sin(stateObj.groundDist * 0.22) * 0.22;
        }
        stateObj.turretRoot.rotation.y = THREE.MathUtils.damp(
          stateObj.turretRoot.rotation.y,
          targetYawRad,
          6.0,
          dt
        );
      }
      if (stateObj.mantletRoot) {
        const targetElevRad = THREE.MathUtils.degToRad(-barrelElevRef.current);
        stateObj.mantletRoot.rotation.x = THREE.MathUtils.damp(
          stateObj.mantletRoot.rotation.x,
          targetElevRad,
          7.0,
          dt
        );
      }

      // Continuous Movement & 11-Wheel Bogie Terrain Demo
      if (demoPlayingRef.current) {
        const speedMps = 1.45; // Churchill steady infantry-support pace
        const ds = speedMps * dt;
        stateObj.groundDist += ds;
        stateObj.trackPhase = (stateObj.trackPhase + ds / stateObj.trackLength) % 1;

        // Scroll ground & road strips backward to convey forward progression
        if (stateObj.envBuild?.scrollGroundTex) {
          stateObj.envBuild.scrollGroundTex.offset.y = (stateObj.groundDist * 8) / 140;
        }
        if (stateObj.envBuild?.scrollRoadTex) {
          stateObj.envBuild.scrollRoadTex.offset.y = (stateObj.groundDist * 14) / 140;
        }

        // Articulate 11 individual bogie wheels per side + hull heave/pitch over undulating ground
        let avgHeave = 0;
        let frontAvg = 0;
        let rearAvg = 0;
        let frontCnt = 0;
        let rearCnt = 0;
        stateObj.bogies.forEach((b) => {
          const terr = sampleChurchillTerrain(stateObj.groundDist + b.zOffset, b.sideSign);
          b.unit.position.y = b.restY + terr * 0.85;
          // Road wheel spin (r = 0.24 m)
          b.wheel.rotation.x += ds / 0.24;
          avgHeave += terr;
          if (b.zOffset > 0.3) {
            frontAvg += terr;
            frontCnt += 1;
          } else if (b.zOffset < -0.3) {
            rearAvg += terr;
            rearCnt += 1;
          }
        });
        const count = Math.max(1, stateObj.bogies.length);
        const heave = (avgHeave / count) * 0.65;
        const fH = frontCnt ? frontAvg / frontCnt : 0;
        const rH = rearCnt ? rearAvg / rearCnt : 0;
        const pitch = Math.atan2(rH - fH, 3.6) * 0.72;
        if (stateObj.hullGroup) {
          stateObj.hullGroup.position.y = heave;
          stateObj.hullGroup.rotation.x = pitch;
        }
        if (stateObj.turretRoot) {
          stateObj.turretRoot.position.y = 1.56 + heave;
          stateObj.turretRoot.rotation.x = pitch;
        }

        // Raised front idlers (r=0.365) & rear sprockets (r=0.37)
        if (stateObj.idlerL) stateObj.idlerL.rotation.x += ds / 0.365;
        if (stateObj.idlerR) stateObj.idlerR.rotation.x += ds / 0.365;
        if (stateObj.sprocketL) stateObj.sprocketL.rotation.x += ds / 0.37;
        if (stateObj.sprocketR) stateObj.sprocketR.rotation.x += ds / 0.37;

        if (stateObj.trackInstL) positionTrackLinks(stateObj.trackInstL, 1.24, stateObj.trackPhase, 1);
        if (stateObj.trackInstR) positionTrackLinks(stateObj.trackInstR, -1.24, stateObj.trackPhase, -1);
      }

      vehicleRoot.updateMatrixWorld(true);
      uniforms.uVehicleInvMatrix.value.copy(vehicleRoot.matrixWorld).invert();
    };

    // Rendering lifecycle: coalesced on-demand for static state; paced with afterDraw on software WebGL during demo
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTs = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (ac.signal.aborted) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (ac.signal.aborted) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        if (ac.signal.aborted) return;
        renderDirty = false;
        const dt = Math.min(0.08, Math.max(0.001, (now - lastTs) / 1000));
        lastTs = now;

        controls.update();
        advanceKinematics(dt);
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (ac.signal.aborted) return;
          if (demoPlayingRef.current || stateObj.camAnim.active || renderDirty) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }
    stateObj.requestRender = requestRender;

    controls.addEventListener('start', () => {
      stateObj.camAnim.active = false;
    });
    controls.addEventListener('change', () => {
      requestRender();
    });

    const onResize = () => {
      const nw = mount.clientWidth || 960;
      const nh = mount.clientHeight || 540;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      requestRender();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(mount);

    // Fetch & parse Churchill Mk VII GLB cleanly with AbortController
    const loader = new GLTFLoader();
    fetch('/models/tanks/churchill-mk-vii.glb', { signal: ac.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then(
        (buf) =>
          new Promise<void>((resolve, reject) => {
            loader.parse(
              buf,
              '',
              (gltf) => {
                if (ac.signal.aborted) return resolve();
                const model = gltf.scene;
                vehicleRoot.add(model);

                const hullGrp = model.getObjectByName('hull_group') as THREE.Group | null;
                const turretRoot = model.getObjectByName('turret_root') as THREE.Group | null;
                const mantletRoot = model.getObjectByName('mantlet_root') as THREE.Group | null;
                stateObj.hullGroup = hullGrp;
                stateObj.turretRoot = turretRoot;
                stateObj.mantletRoot = mantletRoot;

                stateObj.idlerL = model.getObjectByName('idler_L') || null;
                stateObj.idlerR = model.getObjectByName('idler_R') || null;
                stateObj.sprocketL = model.getObjectByName('sprocket_L') || null;
                stateObj.sprocketR = model.getObjectByName('sprocket_R') || null;

                // Collect 11 bogies per side (22 total)
                const bogieList: ChurchillBogieEntry[] = [];
                for (const [side, sign] of [['L', 1], ['R', -1]] as const) {
                  for (let i = 0; i < 11; i++) {
                    const u = model.getObjectByName(`bogie_unit_${side}_${i}`);
                    const wObj = model.getObjectByName(`wheel_${side}_${i}`);
                    if (u && wObj) {
                      bogieList.push({
                        unit: u,
                        wheel: wObj,
                        restY: u.position.y,
                        zOffset: u.position.z,
                        sideSign: sign,
                      });
                    }
                  }
                }
                stateObj.bogies = bogieList;

                // Build instanced track chains from track_shoe_master
                const masterShoe = model.getObjectByName('track_shoe_master');
                let trackMat: THREE.MeshStandardMaterial | null = null;
                if (masterShoe) {
                  masterShoe.visible = false;
                  const mergedShoeGeo = mergeTrackMasterGeometry(masterShoe);
                  if (mergedShoeGeo) {
                    trackMat = new THREE.MeshStandardMaterial({
                      color: 0xffffff,
                      roughness: 0.64,
                      metalness: 0.66,
                      bumpMap,
                      bumpScale: 0.008,
                      roughnessMap,
                    });
                    patchChurchillArmorShader(trackMat, uniforms, 'track');
                    stateObj.allMaterials.push(trackMat);

                    const instL = new THREE.InstancedMesh(mergedShoeGeo, trackMat, TRACK_COUNT);
                    instL.name = 'track_chain_left';
                    instL.castShadow = !isSoftwareGl;
                    instL.receiveShadow = !isSoftwareGl;
                    instL.frustumCulled = false;
                    instL.userData.componentId = 'churchill-tracks';
                    positionTrackLinks(instL, 1.24, 0, 1);

                    const instR = new THREE.InstancedMesh(mergedShoeGeo, trackMat, TRACK_COUNT);
                    instR.name = 'track_chain_right';
                    instR.castShadow = !isSoftwareGl;
                    instR.receiveShadow = !isSoftwareGl;
                    instR.frustumCulled = false;
                    instR.userData.componentId = 'churchill-tracks';
                    positionTrackLinks(instR, -1.24, 0, -1);

                    if (hullGrp) {
                      hullGrp.add(instL);
                      hullGrp.add(instR);
                    } else {
                      vehicleRoot.add(instL);
                      vehicleRoot.add(instR);
                    }
                    stateObj.trackInstL = instL;
                    stateObj.trackInstR = instR;
                    stateObj.highlightEntries.push(
                      { mesh: instL, componentId: 'churchill-tracks', baseMat: trackMat },
                      { mesh: instR, componentId: 'churchill-tracks', baseMat: trackMat }
                    );
                  }
                }

                // Upgrade GLB materials into unified PBR + British shader materials & build clickable highlight map
                const clonedMats = new Map<string, THREE.MeshStandardMaterial>();
                model.traverse((obj) => {
                  if (!(obj as THREE.Mesh).isMesh) return;
                  const mesh = obj as THREE.Mesh;
                  if (!mesh.visible || mesh.parent?.name === 'track_shoe_master') return;
                  mesh.castShadow = !isSoftwareGl;
                  mesh.receiveShadow = !isSoftwareGl;

                  const origMat = mesh.material as THREE.MeshStandardMaterial;
                  const matKey = origMat?.name || 'default';
                  let mat = clonedMats.get(matKey);
                  if (!mat) {
                    mat = origMat ? origMat.clone() : new THREE.MeshStandardMaterial({ color: 0x4b543b });
                    if (
                      matKey === 'churchill_rolled_armor' ||
                      matKey === 'churchill_cast_turret' ||
                      matKey === 'churchill_steel_wheel' ||
                      matKey === 'churchill_75mm_gun'
                    ) {
                      mat.color.setHex(0xffffff);
                      mat.bumpMap = bumpMap;
                      mat.bumpScale = matKey === 'churchill_cast_turret' ? 0.015 : 0.008;
                      mat.roughnessMap = roughnessMap;
                      const role =
                        matKey === 'churchill_cast_turret'
                          ? 'cast'
                          : matKey === 'churchill_steel_wheel'
                            ? 'wheel'
                            : matKey === 'churchill_75mm_gun'
                              ? 'barrel'
                              : 'armor';
                      patchChurchillArmorShader(mat, uniforms, role);
                    }
                    mat.wireframe = wireframeRef.current;
                    clonedMats.set(matKey, mat);
                    stateObj.allMaterials.push(mat);
                  }
                  mesh.material = mat;

                  const compId = resolveChurchillComponentId(mesh);
                  if (compId) {
                    stateObj.highlightEntries.push({ mesh, componentId: compId, baseMat: mat });
                  }
                });

                vehicleRoot.updateMatrixWorld(true);
                uniforms.uVehicleInvMatrix.value.copy(vehicleRoot.matrixWorld).invert();

                if (!isSoftwareGl) {
                  renderer.compile(scene, camera);
                }

                setLoadState('ready');
                requestRender();
                resolve();
              },
              reject
            );
          })
      )
      .catch((err) => {
        if (err?.name === 'AbortError' || ac.signal.aborted) return;
        console.error('Churchill Mk VII load error:', err);
        setLoadState('error');
      });

    // Raycast click to select components
    let downX = 0;
    let downY = 0;
    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      const ray = new THREE.Raycaster();
      ray.setFromCamera(ndc, camera);
      const hits = ray.intersectObjects(vehicleRoot.children, true);
      for (const hit of hits) {
        if (!hit.object.visible) continue;
        const cid = resolveChurchillComponentId(hit.object);
        if (cid) {
          onSelectCompRef.current(cid, false);
          return;
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    return () => {
      ac.abort();
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      envBuild.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
      contactShadowTex.dispose();
      contactShadowGeo.dispose();
      contactShadowMat.dispose();
      stateObj.allMaterials.forEach((m) => m.dispose());
      highlightMatsRef.current.forEach((m) => m.dispose());
      highlightMatsRef.current.clear();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
      threeRef.current = null;
    };
  }, []);

  // Sync environment preset
  useEffect(() => {
    const st = threeRef.current;
    if (!st || st.activeEnvId === envId) return;
    const preset = CHURCHILL_ENV_PRESETS.find((e) => e.id === envId) || CHURCHILL_ENV_PRESETS[0];

    st.scene.background = new THREE.Color(preset.skyColor);
    st.scene.fog = new THREE.FogExp2(preset.fogColor, preset.fogDensity);
    st.sunLight.color.set(preset.sunColor);
    st.sunLight.intensity = preset.sunIntensity;
    st.sunLight.position.set(...preset.sunPos);
    st.hemiLight.color.set(preset.hemiSky);
    st.hemiLight.groundColor.set(preset.hemiGround);
    st.hemiLight.intensity = preset.hemiIntensity;
    st.uniforms.uWeathering.value = preset.weathering;
    st.uniforms.uDustTint.value.set(preset.dustTint);

    if (st.envBuild) {
      st.scene.remove(st.envBuild.group);
      st.envBuild.dispose();
    }
    const maxAniso = st.renderer.capabilities.getMaxAnisotropy();
    const nextEnv = buildChurchillEnvironment(preset.id, maxAniso);
    st.scene.add(nextEnv.group);
    st.envBuild = nextEnv;
    st.activeEnvId = envId;
    st.requestRender();
  }, [envId]);

  // Sync paint livery index
  useEffect(() => {
    const st = threeRef.current;
    if (!st) return;
    st.uniforms.uLiveryIndex.value = churchillLiveryIdToIndex(currentScheme.id);
    st.requestRender();
  }, [currentScheme.id]);

  // Sync wireframe mode
  useEffect(() => {
    const st = threeRef.current;
    if (!st) return;
    st.allMaterials.forEach((m) => {
      m.wireframe = wireframe;
    });
    highlightMatsRef.current.forEach((m) => {
      m.wireframe = wireframe;
    });
    st.requestRender();
  }, [wireframe]);

  // Sync Orbit vs Pan mouse buttons
  useEffect(() => {
    const st = threeRef.current;
    if (!st) return;
    if (interactionMode === 'pan') {
      st.controls.mouseButtons = {
        LEFT: THREE.MOUSE.PAN,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.ROTATE,
      };
    } else {
      st.controls.mouseButtons = {
        LEFT: THREE.MOUSE.ROTATE,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.PAN,
      };
    }
  }, [interactionMode]);

  // Sync component highlight
  useEffect(() => {
    const st = threeRef.current;
    if (!st) return;
    st.highlightEntries.forEach(({ mesh, componentId, baseMat }) => {
      if (selectedComponentId && componentId === selectedComponentId) {
        let hMat = highlightMatsRef.current.get(baseMat.uuid);
        if (!hMat) {
          hMat = (baseMat as THREE.MeshStandardMaterial).clone();
          hMat.emissive = new THREE.Color(0xd97706);
          hMat.emissiveIntensity = 0.42;
          hMat.wireframe = wireframeRef.current;
          highlightMatsRef.current.set(baseMat.uuid, hMat);
        }
        mesh.material = hMat;
      } else {
        mesh.material = baseMat;
      }
    });
    st.requestRender();
  }, [selectedComponentId]);

  // Smooth camera transition to focused component when focusRequestTick increments
  useEffect(() => {
    const st = threeRef.current;
    if (!st || !focusRequestTick || !selectedComponentId) return;
    const comp = equipment.components.find((c) => c.id === selectedComponentId);
    if (!comp?.anchor3D) return;
    const [ax, ay, az] = comp.anchor3D;
    const dir = new THREE.Vector3(ax >= 0 ? 1 : -1, 0.55, az >= 0 ? 1 : -1).normalize();
    st.camAnim.goalTarget.set(ax, ay, az);
    st.camAnim.goalPos.set(ax + dir.x * 3.8, Math.max(0.85, ay + 1.55), az + dir.z * 3.8);
    st.camAnim.active = true;
    st.requestRender();
  }, [focusRequestTick, selectedComponentId, equipment.components]);

  // Trigger render loop when demoPlaying toggles on, or reset terrain pitch when paused
  useEffect(() => {
    const st = threeRef.current;
    if (!st) return;
    st.requestRender();
  }, [demoPlaying]);

  // Turret / barrel slider change trigger render
  useEffect(() => {
    threeRef.current?.requestRender();
  }, [turretYawDeg, barrelElevDeg]);

  const applyPreset = useCallback((preset: CameraPreset) => {
    const st = threeRef.current;
    setActiveView(preset.id);
    if (!st) return;
    st.camAnim.goalPos.set(...preset.pos);
    st.camAnim.goalTarget.set(...preset.target);
    st.camAnim.active = true;
    st.requestRender();
  }, []);

  const zoomStep = useCallback((factor: number) => {
    const st = threeRef.current;
    if (!st) return;
    const offset = st.camera.position.clone().sub(st.controls.target);
    const nextLen = THREE.MathUtils.clamp(offset.length() * factor, 2.6, 24);
    offset.setLength(nextLen);
    st.camera.position.copy(st.controls.target).add(offset);
    st.controls.update();
    st.requestRender();
  }, []);

  const resetAll = useCallback(() => {
    userTurretOverrideRef.current = false;
    setTurretYawDeg(0);
    setBarrelElevDeg(2);
    applyPreset(CAMERA_PRESETS[0]);
  }, [applyPreset]);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const activeChapter = DEMO_COMMENTARY_CHAPTERS[demoChapterIdx];

  return (
    <div
      ref={containerRef}
      data-churchill-viewer="true"
      className={cn(
        'relative rounded-2xl overflow-hidden border select-none',
        isFullscreen ? 'h-screen w-screen rounded-none' : 'h-[480px] sm:h-[580px]',
        isDarkTheme
          ? 'bg-slate-950 border-slate-800 text-slate-100'
          : 'bg-stone-950 border-amber-900/50 text-amber-50'
      )}
    >
      {/* Dedicated Empty WebGL Mount */}
      <div ref={canvasWrapRef} className="absolute inset-0 w-full h-full" />

      {/* Loading & Error States */}
      {loadState === 'loading' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/95 gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-amber-400 border-t-transparent animate-spin" />
          <p className="text-xs font-mono uppercase tracking-widest text-amber-300">
            Assembling Churchill Mk VII (152 mm Hull &amp; 11-Wheel Bogies)...
          </p>
        </div>
      )}
      {loadState === 'error' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/95 p-6 text-center gap-2">
          <AlertCircle size={28} className="text-rose-400" />
          <p className="text-sm font-bold">Unable to load Churchill Mk VII 3D exhibit.</p>
          <p className="text-xs opacity-75">Please refresh the viewport to retry WebGL initialization.</p>
        </div>
      )}

      {/* Top Overlay: Theatre Environments (Left) + Utility Tools (Right) */}
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        {showHud ? (
          <div className="pointer-events-auto flex flex-wrap items-center gap-1 bg-slate-950/90 border border-white/15 rounded-xl px-2.5 py-1.5">
            <span className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-400 pr-1.5">
              <Compass size={12} /> Theatre
            </span>
            {CHURCHILL_ENV_PRESETS.map((env) => (
              <button
                key={env.id}
                type="button"
                onClick={() => setEnvId(env.id)}
                title={env.subtitle}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap',
                  envId === env.id
                    ? 'bg-amber-500 text-stone-950 font-bold'
                    : 'text-slate-200 hover:bg-white/10'
                )}
              >
                {env.label}
              </button>
            ))}
          </div>
        ) : (
          <div />
        )}

        <div className="pointer-events-auto flex items-center gap-1 bg-slate-950/90 border border-white/15 rounded-xl px-2 py-1.5">
          {showHud && (
            <>
              <button
                type="button"
                onClick={() => setInteractionMode((m) => (m === 'orbit' ? 'pan' : 'orbit'))}
                title="Toggle Orbit / Pan"
                className={cn(
                  'px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap',
                  interactionMode === 'pan' ? 'bg-cyan-500 text-slate-950' : 'hover:bg-white/10'
                )}
              >
                {interactionMode === 'pan' ? <Hand size={12} /> : <Move3D size={12} />}
                {interactionMode === 'pan' ? 'Pan' : 'Orbit'}
              </button>
              <button
                type="button"
                onClick={() => zoomStep(0.84)}
                title="Zoom In"
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <ZoomIn size={13} />
              </button>
              <button
                type="button"
                onClick={() => zoomStep(1.18)}
                title="Zoom Out"
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <ZoomOut size={13} />
              </button>
              <button
                type="button"
                onClick={() => setWireframe((w) => !w)}
                title="Wireframe Mesh Inspection"
                className={cn(
                  'px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap',
                  wireframe ? 'bg-amber-500 text-stone-950' : 'hover:bg-white/10'
                )}
              >
                <Grid size={12} /> Wire
              </button>
              <button
                type="button"
                onClick={resetAll}
                title="Reset View"
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <RotateCcw size={13} />
              </button>
              <button
                type="button"
                onClick={toggleFullscreen}
                title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setShowHud((s) => !s)}
            title={showHud ? 'Hide Controls' : 'Show Controls'}
            className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            {showHud ? <EyeOff size={13} /> : <Eye size={13} />}
          </button>
        </div>
      </div>

      {/* Educational Movement & Suspension Demo Caption Banner */}
      {showHud && demoPlaying && (
        <div className="absolute top-14 left-3 z-10 max-w-md bg-slate-950/92 border border-amber-500/45 rounded-xl px-3.5 py-2.5 pointer-events-auto">
          <div className="flex items-center justify-between gap-2 text-[10px] font-mono uppercase tracking-wider text-amber-400">
            <span>
              Chapter {demoChapterIdx + 1} / {DEMO_COMMENTARY_CHAPTERS.length} · Educational Mobility Study
            </span>
            <button
              type="button"
              onClick={() =>
                setDemoChapterIdx((prev) => (prev + 1) % DEMO_COMMENTARY_CHAPTERS.length)
              }
              className="text-sky-300 hover:text-sky-200 underline cursor-pointer"
            >
              Next Note
            </button>
          </div>
          <p className="text-xs font-bold text-white mt-0.5">{activeChapter.title}</p>
          <p className="text-[11px] text-slate-300 leading-relaxed mt-0.5">{activeChapter.detail}</p>
        </div>
      )}

      {/* Historical Livery Selector Drawer (Collapsible, WWII vs Post-War separated cleanly) */}
      {showHud && showLiveryDrawer && (
        <div className="absolute bottom-[106px] sm:bottom-[94px] left-3 right-3 z-20 mx-auto max-w-4xl max-h-[60%] overflow-y-auto rounded-2xl bg-slate-950/95 border border-white/15 p-4 shadow-2xl">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
            <div>
              <h4 className="text-sm font-bold text-amber-300">
                Churchill Mk VII Documented Finishes &amp; Markings
              </h4>
              <p className="text-[11px] text-slate-400">
                Verified British wartime schemes (1942–1945) separated from Post-War Korean service refurbishment.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowLiveryDrawer(false)}
              className="px-2.5 py-1 rounded-lg border border-white/15 text-xs font-semibold hover:bg-white/10 cursor-pointer"
            >
              Close
            </button>
          </div>

          <div className="mt-3 space-y-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 mb-2">
                WWII Wartime &amp; Mediterranean Precedent Finishes (1942–1945)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {wwiiSchemes.map((scheme) => {
                  const selected = currentScheme.id === scheme.id;
                  return (
                    <button
                      key={scheme.id}
                      type="button"
                      onClick={() => onSelectPaintScheme?.(scheme)}
                      className={cn(
                        'text-left rounded-xl border p-2.5 transition-colors cursor-pointer space-y-1.5',
                        selected
                          ? 'bg-amber-500/15 border-amber-400'
                          : 'bg-black/40 border-white/10 hover:border-white/30'
                      )}
                    >
                      <img
                        src={liveryThumbs[scheme.id]}
                        alt={`${scheme.name} Churchill Mk VII profile`}
                        className="w-full h-16 object-contain rounded-lg bg-slate-900"
                      />
                      <p className="text-xs font-bold text-white leading-snug">{scheme.name}</p>
                      <p className="text-[10px] font-mono text-amber-300/90">{scheme.theatre}</p>
                      <p className="text-[11px] text-slate-300 leading-snug line-clamp-2">
                        {scheme.notes}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {postWarSchemes.length > 0 && (
              <div className="pt-2 border-t border-white/10">
                <p className="text-[10px] font-bold uppercase tracking-wider text-sky-300 mb-2">
                  Post-War Refurbished Service Finishes (1950–1951)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {postWarSchemes.map((scheme) => {
                    const selected = currentScheme.id === scheme.id;
                    return (
                      <button
                        key={scheme.id}
                        type="button"
                        onClick={() => onSelectPaintScheme?.(scheme)}
                        className={cn(
                          'text-left rounded-xl border p-2.5 transition-colors cursor-pointer space-y-1.5',
                          selected
                            ? 'bg-amber-500/15 border-amber-400'
                            : 'bg-black/40 border-white/10 hover:border-white/30'
                        )}
                      >
                        <img
                          src={liveryThumbs[scheme.id]}
                          alt={`${scheme.name} Churchill Mk VII profile`}
                          className="w-full h-16 object-contain rounded-lg bg-slate-900"
                        />
                        <p className="text-xs font-bold text-white leading-snug">{scheme.name}</p>
                        <p className="text-[10px] font-mono text-sky-300/90">{scheme.theatre}</p>
                        <p className="text-[11px] text-slate-300 leading-snug line-clamp-2">
                          {scheme.notes}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock */}
      {showHud && (
        <div className="absolute bottom-3 left-3 right-3 z-10 mx-auto max-w-[960px] bg-slate-950/92 border border-white/15 rounded-2xl px-3 py-2 flex flex-col gap-2">
          {/* Row 1: Camera Presets */}
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
            {CAMERA_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0',
                  activeView === preset.id
                    ? 'bg-amber-500 text-stone-950 font-bold'
                    : 'text-slate-200 hover:bg-white/10'
                )}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Row 2: Mechanical Turret/Gun Sliders + Demo + Livery Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10 text-[11px]">
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-slate-300">
                <SlidersHorizontal size={12} className="text-amber-400" />
                <span className="font-mono tabular-nums whitespace-nowrap">
                  Turret {turretYawDeg > 0 ? `+${turretYawDeg}` : turretYawDeg}°
                </span>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={turretYawDeg}
                  aria-label="Turret inspection rotation degrees"
                  onChange={(e) => {
                    userTurretOverrideRef.current = true;
                    setTurretYawDeg(Number(e.target.value));
                  }}
                  className="w-24 accent-amber-500 cursor-pointer"
                />
              </label>

              <label className="flex items-center gap-2 text-slate-300">
                <span className="font-mono tabular-nums whitespace-nowrap">
                  75 mm Elev {barrelElevDeg > 0 ? `+${barrelElevDeg}` : barrelElevDeg}°
                </span>
                <input
                  type="range"
                  min={-12}
                  max={20}
                  step={1}
                  value={barrelElevDeg}
                  aria-label="75 mm barrel elevation degrees"
                  onChange={(e) => setBarrelElevDeg(Number(e.target.value))}
                  className="w-20 accent-amber-500 cursor-pointer"
                />
              </label>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDemoPlaying((p) => !p)}
                className={cn(
                  'px-3 py-1 rounded-lg font-bold border flex items-center gap-1.5 cursor-pointer whitespace-nowrap',
                  demoPlaying
                    ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                    : 'border-amber-400/60 text-amber-200 hover:bg-amber-500/15'
                )}
              >
                {demoPlaying ? <Pause size={12} /> : <Play size={12} />}
                {demoPlaying ? 'Pause Demo' : 'Mobility & Track Demo'}
              </button>

              <button
                type="button"
                onClick={() => setShowLiveryDrawer((v) => !v)}
                className={cn(
                  'px-3 py-1 rounded-lg font-bold border flex items-center gap-1.5 cursor-pointer whitespace-nowrap',
                  showLiveryDrawer
                    ? 'bg-amber-500 text-stone-950 border-amber-300'
                    : 'border-white/20 text-slate-100 hover:bg-white/10'
                )}
              >
                <Palette size={12} />
                Liveries ({equipment.paintSchemes.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
