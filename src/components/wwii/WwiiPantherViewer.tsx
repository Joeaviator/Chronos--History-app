import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  AlertCircle,
  Compass,
  Grid,
  Hand,
  Layers,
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
  PantherShaderUniforms,
  buildPantherLiveryThumbSvg,
  createPantherArmorSurfaceMaps,
  pantherLiveryIdToIndex,
  patchPantherArmorShader,
} from './pantherDetail';
import {
  PANTHER_ENV_PRESETS,
  PantherEnvBuildResult,
  PantherEnvPresetId,
  buildPantherEnvironment,
} from './pantherEnvironment';

THREE.Cache.enabled = true;

export interface WwiiPantherViewerProps {
  equipment: WwiiEquipment;
  selectedComponentId: string | null;
  onSelectComponent: (componentId: string | null, focusCamera?: boolean) => void;
  activePaintScheme?: WwiiPaintScheme;
  onSelectPaintScheme?: (scheme: WwiiPaintScheme) => void;
  focusRequestTick: number;
  isDarkTheme: boolean;
}

type PantherCameraViewId =
  | 'showcase'
  | 'front'
  | 'left'
  | 'right'
  | 'rear'
  | 'top'
  | 'turret-cupola'
  | 'running-gear';

interface CameraPreset {
  id: PantherCameraViewId;
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
}

const CAMERA_PRESETS: CameraPreset[] = [
  { id: 'showcase', label: '3/4 Exhibit', pos: [8.8, 3.3, 9.2], target: [0, 1.35, 0.35] },
  { id: 'front', label: 'Front 55° Glacis', pos: [0.35, 1.8, 9.8], target: [0, 1.25, 0.65] },
  { id: 'left', label: 'Left Profile', pos: [11.0, 1.9, 0.35], target: [0, 1.25, 0.3] },
  { id: 'right', label: 'Right (Open Skirt)', pos: [-11.0, 1.9, 0.35], target: [0, 1.25, 0.3] },
  { id: 'rear', label: 'Rear Engine Deck', pos: [-1.4, 3.6, -8.2], target: [0, 1.35, -0.9] },
  { id: 'top', label: 'Top Planform', pos: [0.1, 13.8, -0.2], target: [0, 1.2, 0.2] },
  { id: 'turret-cupola', label: 'Turret & KwK 42', pos: [4.2, 3.85, 2.7], target: [0, 2.15, 0.35] },
  { id: 'running-gear', label: 'Interleaved Gear', pos: [-4.8, 0.85, 1.2], target: [-1.31, 0.52, 0.2] },
];

const DEMO_COMMENTARY_CHAPTERS = [
  {
    title: 'Eight-Station Interleaved Schachtellaufwerk',
    detail:
      'Overlapping rubber-rimmed road wheels on dual torsion bars delivered a remarkably steady firing platform, though mud and ice packed tightly between wheel layers on the Eastern Front.',
  },
  {
    title: '660 mm Dual-Guide-Horn Tracks & Front Drive Sprockets',
    detail:
      'Engine power routed forward through the hull to 17-tooth front sprockets, pulling 660 mm wide steel track chains across the rear spoked idlers.',
  },
  {
    title: '55° Sloped 80 mm Glacis & Late-War Ausf. G Improvements',
    detail:
      'Ausf. G removed the vulnerable glacis driver visor slot, adopted single-piece 30° side armour, and added a vertical chin to the curved gun mantlet to eliminate shot traps.',
  },
  {
    title: '7.5 cm KwK 42 L/70 & Flammvernichter Rear Exhausts',
    detail:
      'Its ultra-long 70-calibre gun achieved flat-trajectory anti-armour performance beyond Tiger I’s 88 mm, while twin flame-dampening rear stacks reduced night exhaust glare.',
  },
];

const COMPONENT_CAMERA_FOCUS: Record<string, { pos: [number, number, number]; target: [number, number, number] }> = {
  'panther-kwk42': { pos: [3.2, 2.6, 6.2], target: [0, 2.25, 3.4] },
  'panther-turret': { pos: [4.6, 3.4, 2.4], target: [0, 2.25, 0.25] },
  'panther-cupola': { pos: [2.8, 3.8, 0.2], target: [0.35, 2.85, -0.18] },
  'panther-glacis': { pos: [-1.4, 2.1, 6.2], target: [0, 1.35, 2.55] },
  'panther-wheels': { pos: [-5.1, 0.9, 1.3], target: [-1.31, 0.50, 0.1] },
  'panther-tracks': { pos: [5.4, 0.95, 2.8], target: [1.31, 0.45, 0.2] },
  'panther-engine': { pos: [-1.8, 3.8, -6.2], target: [0, 1.75, -2.2] },
  'panther-hull': { pos: [7.8, 2.3, -2.8], target: [0, 1.25, 0.0] },
};

const TRACK_COUNT = 92;

function buildPantherTrackCurve(): THREE.CatmullRomCurve3 {
  const pts = [
    new THREE.Vector3(0, 0.036, -1.96),
    new THREE.Vector3(0, 0.036, -1.12),
    new THREE.Vector3(0, 0.036, -0.28),
    new THREE.Vector3(0, 0.036, 0.56),
    new THREE.Vector3(0, 0.036, 1.40),
    new THREE.Vector3(0, 0.036, 1.96),
    // Climb to front toothed drive sprocket (z=+2.68, y=0.72, r=0.39)
    new THREE.Vector3(0, 0.16, 2.38),
    new THREE.Vector3(0, 0.46, 2.94),
    new THREE.Vector3(0, 0.72, 3.09),
    new THREE.Vector3(0, 1.00, 2.96),
    new THREE.Vector3(0, 1.13, 2.68),
    // Upper return run resting across top of interleaved wheel rims
    new THREE.Vector3(0, 1.07, 1.82),
    new THREE.Vector3(0, 1.02, 0.65),
    new THREE.Vector3(0, 1.02, -0.65),
    new THREE.Vector3(0, 1.04, -1.85),
    // Wrap rear spoked tension idler (z=-2.68, y=0.70, r=0.35)
    new THREE.Vector3(0, 1.06, -2.68),
    new THREE.Vector3(0, 0.94, -2.97),
    new THREE.Vector3(0, 0.70, -3.05),
    new THREE.Vector3(0, 0.46, -2.93),
    new THREE.Vector3(0, 0.16, -2.38),
  ];
  return new THREE.CatmullRomCurve3(pts, true, 'centripetal', 0.28);
}

function resolveComponentFromMeshName(name: string): string | null {
  const n = name.toLowerCase();
  if (n.includes('kwk42') || n.includes('brake')) return 'panther-kwk42';
  if (n.includes('cupola')) return 'panther-cupola';
  if (n.includes('turret') || n.includes('mantlet') || n.includes('antenna') || n.includes('ventilator'))
    return 'panther-turret';
  if (n.includes('glacis') || n.includes('bow_mg') || n.includes('tow_shackle') || n.includes('bow_tow'))
    return 'panther-glacis';
  if (n.includes('wheel') || n.includes('sprocket') || n.includes('idler') || n.includes('swing_arm'))
    return 'panther-wheels';
  if (n.includes('track') || n.includes('shoe')) return 'panther-tracks';
  if (n.includes('engine') || n.includes('cooling_fan') || n.includes('exhaust') || n.includes('jack') || n.includes('rear_stowage'))
    return 'panther-engine';
  return 'panther-hull';
}

export const WwiiPantherViewer: React.FC<WwiiPantherViewerProps> = ({
  equipment,
  selectedComponentId,
  onSelectComponent,
  activePaintScheme,
  onSelectPaintScheme,
  focusRequestTick,
  isDarkTheme,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const hostRef = useRef<HTMLDivElement>(null);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [wireframe, setWireframe] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [panMode, setPanMode] = useState(false);
  const [envPresetId, setEnvPresetId] = useState<PantherEnvPresetId>('western-village');
  const [liveryOpen, setLiveryOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [turretYawDeg, setTurretYawDeg] = useState(0);
  const [gunElevDeg, setGunElevDeg] = useState(2);
  const [explodedAmount, setExplodedAmount] = useState(0); // 0..1 educational separation
  const [isDemoPlaying, setIsDemoPlaying] = useState(false);
  const [demoChapterIdx, setDemoChapterIdx] = useState(0);
  const [activePreset, setActivePreset] = useState<PantherCameraViewId>('showcase');

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});
  const targetCamPosRef = useRef<THREE.Vector3 | null>(null);
  const targetLookAtRef = useRef<THREE.Vector3 | null>(null);

  const tankRootRef = useRef<THREE.Group | null>(null);
  const turretRef = useRef<THREE.Object3D | null>(null);
  const mantletRef = useRef<THREE.Object3D | null>(null);
  const engineRef = useRef<THREE.Object3D | null>(null);
  const schurzenRef = useRef<THREE.Object3D | null>(null);
  const trackInstLRef = useRef<THREE.InstancedMesh | null>(null);
  const trackInstRRef = useRef<THREE.InstancedMesh | null>(null);
  const wheelsLRef = useRef<THREE.Object3D[]>([]);
  const wheelsRRef = useRef<THREE.Object3D[]>([]);
  const sprocketsRef = useRef<THREE.Object3D[]>([]);
  const idlersRef = useRef<THREE.Object3D[]>([]);
  const envBuildRef = useRef<PantherEnvBuildResult | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const sunLightRef = useRef<THREE.DirectionalLight | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const fillLightRef = useRef<THREE.DirectionalLight | null>(null);
  const allMaterialsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const meshBaseEmissiveRef = useRef<Map<THREE.Mesh, THREE.Color>>(new Map());
  const meshComponentRef = useRef<Map<THREE.Mesh, string>>(new Map());

  const shaderUniformsRef = useRef<PantherShaderUniforms>({
    uLiveryIndex: { value: pantherLiveryIdToIndex(activePaintScheme?.id ?? 'panther-ambush') },
    uWeathering: { value: 0.64 },
    uDustTint: { value: new THREE.Color('#5e5243') },
    uVehicleInvMatrix: { value: new THREE.Matrix4() },
  });

  const demoPlayingRef = useRef(false);
  const turretYawRef = useRef(0);
  const gunElevRef = useRef(2);
  const explodedRef = useRef(0);
  const baseTurretYRef = useRef(1.90);
  const baseMantletZRef = useRef(1.06);

  useEffect(() => {
    demoPlayingRef.current = isDemoPlaying;
  }, [isDemoPlaying]);

  useEffect(() => {
    turretYawRef.current = turretYawDeg;
    requestRenderRef.current();
  }, [turretYawDeg]);

  useEffect(() => {
    gunElevRef.current = gunElevDeg;
    requestRenderRef.current();
  }, [gunElevDeg]);

  useEffect(() => {
    explodedRef.current = explodedAmount;
    requestRenderRef.current();
  }, [explodedAmount]);

  // Update livery shader uniform
  useEffect(() => {
    shaderUniformsRef.current.uLiveryIndex.value = pantherLiveryIdToIndex(
      activePaintScheme?.id ?? 'panther-ambush'
    );
    requestRenderRef.current();
  }, [activePaintScheme]);

  // Toggle wireframe across tank materials
  useEffect(() => {
    allMaterialsRef.current.forEach((mat) => {
      mat.wireframe = wireframe;
      mat.needsUpdate = true;
    });
    requestRenderRef.current();
  }, [wireframe]);

  // Toggle OrbitControls left mouse drag pan mode
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.mouseButtons = {
        LEFT: panMode ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.PAN,
      };
    }
  }, [panMode]);

  // Highlight selected component meshes
  useEffect(() => {
    meshComponentRef.current.forEach((compId, mesh) => {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (!mat || !('emissive' in mat)) return;
      if (!meshBaseEmissiveRef.current.has(mesh)) {
        meshBaseEmissiveRef.current.set(mesh, mat.emissive.clone());
      }
      const base = meshBaseEmissiveRef.current.get(mesh)!;
      if (selectedComponentId && compId === selectedComponentId) {
        mat.emissive.setHex(0xd97706);
        mat.emissiveIntensity = 0.28;
      } else {
        mat.emissive.copy(base);
        mat.emissiveIntensity = 0.0;
      }
    });
    requestRenderRef.current();
  }, [selectedComponentId]);

  // Focus camera when requested from diagram / component explorer
  useEffect(() => {
    if (!selectedComponentId || focusRequestTick === 0) return;
    const targetCfg = COMPONENT_CAMERA_FOCUS[selectedComponentId];
    if (targetCfg) {
      targetCamPosRef.current = new THREE.Vector3(...targetCfg.pos);
      targetLookAtRef.current = new THREE.Vector3(...targetCfg.target);
      requestRenderRef.current();
    }
  }, [selectedComponentId, focusRequestTick]);

  // Rebuild environment when preset changes
  const applyEnvironment = useCallback((presetId: PantherEnvPresetId) => {
    const scene = sceneRef.current;
    if (!scene) return;
    const preset = PANTHER_ENV_PRESETS.find((p) => p.id === presetId) ?? PANTHER_ENV_PRESETS[0];

    if (envBuildRef.current) {
      scene.remove(envBuildRef.current.group);
      envBuildRef.current.dispose();
    }
    const nextEnv = buildPantherEnvironment(presetId);
    scene.add(nextEnv.group);
    envBuildRef.current = nextEnv;

    scene.background = new THREE.Color(preset.skyColor);
    scene.fog = new THREE.Fog(preset.fogColor, preset.fogNear, preset.fogFar);

    if (sunLightRef.current) {
      sunLightRef.current.color.set(preset.sunColor);
      sunLightRef.current.intensity = preset.sunIntensity;
      sunLightRef.current.position.set(...preset.sunPos);
    }
    if (hemiLightRef.current) {
      hemiLightRef.current.color.set(preset.hemiSky);
      hemiLightRef.current.groundColor.set(preset.hemiGround);
      hemiLightRef.current.intensity = preset.hemiIntensity;
    }
    if (fillLightRef.current) {
      fillLightRef.current.color.set(preset.fillColor);
      fillLightRef.current.intensity = preset.fillIntensity;
    }
    shaderUniformsRef.current.uWeathering.value = preset.weathering;
    shaderUniformsRef.current.uDustTint.value.set(preset.dustTint);
    requestRenderRef.current();
  }, []);

  useEffect(() => {
    applyEnvironment(envPresetId);
  }, [envPresetId, applyEnvironment]);

  // Cycle commentary chapter while demo plays
  useEffect(() => {
    if (!isDemoPlaying) return;
    const timer = window.setInterval(() => {
      setDemoChapterIdx((idx) => (idx + 1) % DEMO_COMMENTARY_CHAPTERS.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [isDemoPlaying]);

  const applyCameraPreset = useCallback((presetId: PantherCameraViewId) => {
    const preset = CAMERA_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePreset(presetId);
    targetCamPosRef.current = new THREE.Vector3(...preset.pos);
    targetLookAtRef.current = new THREE.Vector3(...preset.target);
    requestRenderRef.current();
  }, []);

  const zoomCamera = useCallback((factor: number) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    const offset = cam.position.clone().sub(ctrl.target);
    const nextLen = Math.max(3.4, Math.min(24, offset.length() * factor));
    offset.setLength(nextLen);
    targetCamPosRef.current = ctrl.target.clone().add(offset);
    targetLookAtRef.current = ctrl.target.clone();
    requestRenderRef.current();
  }, []);

  const toggleFullscreen = useCallback(() => {
    const host = hostRef.current;
    if (!host) return;
    if (!document.fullscreenElement) {
      host.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Main Three.js scene lifecycle
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /swiftshader|llvmpipe|software/i.test(rendererStr);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 520);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Neutral studio PMREM reflections so steel armor and optics catch subtle highlights
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      36,
      (container.clientWidth || 800) / (container.clientHeight || 520),
      0.15,
      260
    );
    camera.position.set(...CAMERA_PRESETS[0].pos);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESETS[0].target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minDistance = 3.2;
    controls.maxDistance = 28;
    controls.update();
    controlsRef.current = controls;

    // Three-point outdoor daylight rig
    const hemiLight = new THREE.HemisphereLight('#c6d6e6', '#4a4740', 1.05);
    scene.add(hemiLight);
    hemiLightRef.current = hemiLight;

    const sunLight = new THREE.DirectionalLight('#fff2db', 2.55);
    sunLight.position.set(16, 20, 14);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(isSoftwareGl ? 1024 : 2048, isSoftwareGl ? 1024 : 2048);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 70;
    const sc = 14;
    sunLight.shadow.camera.left = -sc;
    sunLight.shadow.camera.right = sc;
    sunLight.shadow.camera.top = sc;
    sunLight.shadow.camera.bottom = -sc;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.03;
    scene.add(sunLight);
    sunLightRef.current = sunLight;

    const fillLight = new THREE.DirectionalLight('#9fb6cf', 0.54);
    fillLight.position.set(-14, 8, -12);
    scene.add(fillLight);
    fillLightRef.current = fillLight;

    applyEnvironment('western-village');

    // Track curve & procedural armor maps
    const trackCurve = buildPantherTrackCurve();
    const surfaceMaps = createPantherArmorSurfaceMaps();
    const abortCtrl = new AbortController();

    let disposed = false;
    let rafId = 0;
    let renderDirty = true;
    let trackPhase = 0;
    let lastTime = performance.now();
    const dummy = new THREE.Object3D();
    const tmpPos = new THREE.Vector3();
    const tmpTan = new THREE.Vector3();
    const upVec = new THREE.Vector3(0, 1, 0);
    const sideVec = new THREE.Vector3(1, 0, 0);
    const normVec = new THREE.Vector3();
    const rotMat = new THREE.Matrix4();

    const updateTrackInstances = (inst: THREE.InstancedMesh | null, xOff: number, phase: number) => {
      if (!inst) return;
      for (let i = 0; i < TRACK_COUNT; i++) {
        const u = ((i / TRACK_COUNT) + phase) % 1;
        const uWrapped = u < 0 ? u + 1 : u;
        trackCurve.getPointAt(uWrapped, tmpPos);
        trackCurve.getTangentAt(uWrapped, tmpTan).normalize();
        normVec.crossVectors(tmpTan, sideVec).normalize();
        rotMat.makeBasis(sideVec, normVec, tmpTan);
        dummy.position.set(xOff, tmpPos.y, tmpPos.z);
        dummy.quaternion.setFromRotationMatrix(rotMat);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
      void upVec;
    };

    const requestRender = () => {
      renderDirty = true;
    };
    requestRenderRef.current = requestRender;

    controls.addEventListener('change', requestRender);

    // Load Panther Ausf. G GLB via AbortController-managed fetch
    setLoading(true);
    setLoadError(null);
    const loader = new GLTFLoader();
    fetch('/models/tanks/panther-ausf-g.glb', { signal: abortCtrl.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      })
      .then((buf) => {
        if (disposed) return;
        loader.parse(
          buf,
          '',
          (gltf) => {
            if (disposed) return;
            const tankRoot = gltf.scene;
            tankRootRef.current = tankRoot;
            scene.add(tankRoot);

            const matList: THREE.MeshStandardMaterial[] = [];
            const shoeGeos: THREE.BufferGeometry[] = [];
            let trackMatRef: THREE.MeshStandardMaterial | null = null;
            const wheelsL: THREE.Object3D[] = [];
            const wheelsR: THREE.Object3D[] = [];
            const sprockets: THREE.Object3D[] = [];
            const idlers: THREE.Object3D[] = [];

            tankRoot.traverse((obj) => {
              if (obj.name === 'turret_group') {
                turretRef.current = obj;
                baseTurretYRef.current = obj.position.y;
              } else if (obj.name === 'mantlet_root') {
                mantletRef.current = obj;
                baseMantletZRef.current = obj.position.z;
              } else if (obj.name === 'engine_deck_group') {
                engineRef.current = obj;
              } else if (obj.name === 'schurzen_group') {
                schurzenRef.current = obj;
              } else if (/^wheel_L_\d+$/.test(obj.name)) {
                wheelsL.push(obj);
              } else if (/^wheel_R_\d+$/.test(obj.name)) {
                wheelsR.push(obj);
              } else if (obj.name === 'sprocket_L' || obj.name === 'sprocket_R') {
                sprockets.push(obj);
              } else if (obj.name === 'idler_L' || obj.name === 'idler_R') {
                idlers.push(obj);
              }

              if ((obj as THREE.Mesh).isMesh) {
                const mesh = obj as THREE.Mesh;
                // Check if inside track_shoe_master template
                let inMaster = false;
                let p: THREE.Object3D | null = mesh;
                while (p) {
                  if (p.name === 'track_shoe_master') {
                    inMaster = true;
                    break;
                  }
                  p = p.parent;
                }
                if (inMaster) {
                  const g = mesh.geometry.clone();
                  mesh.updateMatrix();
                  g.applyMatrix4(mesh.matrix);
                  shoeGeos.push(g);
                  if (!trackMatRef && mesh.material) {
                    trackMatRef = (mesh.material as THREE.MeshStandardMaterial).clone();
                  }
                  mesh.visible = false;
                  return;
                }

                // Clone material per mesh so highlight emissive stays isolated
                const srcMat = mesh.material as THREE.MeshStandardMaterial;
                const mat = srcMat.clone();
                const mName = (srcMat.name || '').toLowerCase();
                let role:
                  | 'armor'
                  | 'cast'
                  | 'barrel'
                  | 'wheel'
                  | 'track'
                  | 'iron'
                  | 'exhaust'
                  | 'rubber'
                  | 'timber' = 'armor';
                if (mName.includes('cast')) role = 'cast';
                else if (mName.includes('barrel')) role = 'barrel';
                else if (mName.includes('wheel')) role = 'wheel';
                else if (mName.includes('track')) role = 'track';
                else if (mName.includes('exhaust')) role = 'exhaust';
                else if (mName.includes('rubber')) role = 'rubber';
                else if (mName.includes('timber')) role = 'timber';
                else if (mName.includes('iron')) role = 'iron';

                if (role !== 'rubber' && role !== 'timber' && !mName.includes('glass')) {
                  mat.bumpMap = surfaceMaps.bumpMap;
                  mat.bumpScale = role === 'cast' ? 0.032 : 0.016;
                  mat.roughnessMap = surfaceMaps.roughnessMap;
                }
                if (!mName.includes('glass')) {
                  patchPantherArmorShader(mat, shaderUniformsRef.current, role);
                }
                mesh.material = mat;
                mesh.castShadow = !mName.includes('glass');
                mesh.receiveShadow = true;
                matList.push(mat);

                const compId = resolveComponentFromMeshName(mesh.name);
                if (compId) meshComponentRef.current.set(mesh, compId);
              }
            });

            wheelsLRef.current = wheelsL;
            wheelsRRef.current = wheelsR;
            sprocketsRef.current = sprockets;
            idlersRef.current = idlers;

            // Build instanced 660 mm dual-guide-horn tracks on both sides
            if (shoeGeos.length > 0 && trackMatRef) {
              const mergedShoe = mergeGeometries(shoeGeos, false);
              shoeGeos.forEach((g) => g.dispose());
              if (mergedShoe) {
                const trackMat = trackMatRef as THREE.MeshStandardMaterial;
                trackMat.bumpMap = surfaceMaps.bumpMap;
                trackMat.bumpScale = 0.018;
                patchPantherArmorShader(trackMat, shaderUniformsRef.current, 'track');
                matList.push(trackMat);

                const instL = new THREE.InstancedMesh(mergedShoe, trackMat, TRACK_COUNT);
                instL.castShadow = true;
                instL.receiveShadow = true;
                instL.frustumCulled = false;
                instL.name = 'panther_track_chain_L';
                scene.add(instL);
                trackInstLRef.current = instL;

                const instR = new THREE.InstancedMesh(mergedShoe, trackMat, TRACK_COUNT);
                instR.castShadow = true;
                instR.receiveShadow = true;
                instR.frustumCulled = false;
                instR.name = 'panther_track_chain_R';
                scene.add(instR);
                trackInstRRef.current = instR;

                updateTrackInstances(instL, 1.31, 0);
                updateTrackInstances(instR, -1.31, 0);
              }
            }

            allMaterialsRef.current = matList;
            setLoading(false);
            requestRender();
          },
          (err) => {
            if (disposed) return;
            console.error('Panther GLB parse error', err);
            setLoadError('Unable to load the Panther Ausf. G 3D model.');
            setLoading(false);
          }
        );
      })
      .catch((err) => {
        if (disposed || err?.name === 'AbortError') return;
        setLoadError('Unable to fetch the Panther Ausf. G 3D model.');
        setLoading(false);
      });

    // Click raycasting on tank meshes
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      if (!tankRootRef.current) return;
      const hits = raycaster.intersectObjects(tankRootRef.current.children, true);
      for (const hit of hits) {
        const mesh = hit.object as THREE.Mesh;
        if (mesh.visible && meshComponentRef.current.has(mesh)) {
          const compId = meshComponentRef.current.get(mesh)!;
          onSelectComponent(compId, false);
          return;
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Animation loop paced cleanly for both GPU and software WebGL
    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      let active = renderDirty;

      // Smooth camera transition
      if (targetCamPosRef.current && targetLookAtRef.current) {
        camera.position.lerp(targetCamPosRef.current, Math.min(1, dt * 7));
        controls.target.lerp(targetLookAtRef.current, Math.min(1, dt * 7));
        if (
          camera.position.distanceTo(targetCamPosRef.current) < 0.04 &&
          controls.target.distanceTo(targetLookAtRef.current) < 0.04
        ) {
          camera.position.copy(targetCamPosRef.current);
          controls.target.copy(targetLookAtRef.current);
          targetCamPosRef.current = null;
          targetLookAtRef.current = null;
        }
        active = true;
      }

      // Smooth turret yaw / gun elevation + optional Exploded View
      const ex = explodedRef.current;
      if (turretRef.current) {
        const targetYaw = THREE.MathUtils.degToRad(turretYawRef.current);
        turretRef.current.rotation.y = THREE.MathUtils.lerp(turretRef.current.rotation.y, targetYaw, dt * 8);
        turretRef.current.position.y = THREE.MathUtils.lerp(
          turretRef.current.position.y,
          baseTurretYRef.current + ex * 1.45,
          dt * 7
        );
      }
      if (mantletRef.current) {
        const targetPitch = -THREE.MathUtils.degToRad(gunElevRef.current);
        mantletRef.current.rotation.x = THREE.MathUtils.lerp(mantletRef.current.rotation.x, targetPitch, dt * 8);
        mantletRef.current.position.z = THREE.MathUtils.lerp(
          mantletRef.current.position.z,
          baseMantletZRef.current + ex * 0.95,
          dt * 7
        );
      }
      if (engineRef.current) {
        engineRef.current.position.y = THREE.MathUtils.lerp(engineRef.current.position.y, ex * 0.85, dt * 7);
        engineRef.current.position.z = THREE.MathUtils.lerp(engineRef.current.position.z, -ex * 0.65, dt * 7);
      }
      if (schurzenRef.current) {
        // Separate left & right skirt rails outward smoothly during Exploded View
        schurzenRef.current.children.forEach((child) => {
          const isLeft = child.name.includes('_L');
          const sign = isLeft ? 1 : -1;
          if (!child.userData.baseX) child.userData.baseX = child.position.x;
          child.position.x = THREE.MathUtils.lerp(
            child.position.x,
            child.userData.baseX + sign * ex * 1.15,
            dt * 7
          );
        });
      }
      if (trackInstLRef.current) {
        trackInstLRef.current.position.x = THREE.MathUtils.lerp(
          trackInstLRef.current.position.x,
          ex * 0.72,
          dt * 7
        );
      }
      if (trackInstRRef.current) {
        trackInstRRef.current.position.x = THREE.MathUtils.lerp(
          trackInstRRef.current.position.x,
          -ex * 0.72,
          dt * 7
        );
      }

      // Educational drive demonstration (slow speed with wheel/sprocket rotation + ground scroll)
      if (demoPlayingRef.current) {
        const speed = 1.65;
        trackPhase = (trackPhase + (speed * dt) / 13.8) % 1;
        updateTrackInstances(trackInstLRef.current, 1.31, trackPhase);
        updateTrackInstances(trackInstRRef.current, -1.31, trackPhase);
        const dAngle = (speed * dt) / 0.43;
        wheelsLRef.current.forEach((w, i) => {
          w.rotation.x += dAngle;
          w.position.y = 0.485 + Math.sin(now * 0.004 + i * 0.9) * 0.016;
        });
        wheelsRRef.current.forEach((w, i) => {
          w.rotation.x += dAngle;
          w.position.y = 0.485 + Math.sin(now * 0.004 + i * 0.9 + 1.1) * 0.016;
        });
        sprocketsRef.current.forEach((s) => (s.rotation.x += dAngle * 1.1));
        idlersRef.current.forEach((id) => (id.rotation.x += dAngle * 1.2));
        if (envBuildRef.current?.scrollRoadTex) {
          envBuildRef.current.scrollRoadTex.offset.y -= speed * dt * 0.14;
        }
        if (envBuildRef.current?.scrollGroundTex) {
          envBuildRef.current.scrollGroundTex.offset.y -= speed * dt * 0.14;
        }
        active = true;
      }

      if (tankRootRef.current) {
        tankRootRef.current.updateMatrixWorld();
        shaderUniformsRef.current.uVehicleInvMatrix.value.copy(tankRootRef.current.matrixWorld).invert();
      }

      controls.update();
      if (active) {
        renderer.render(scene, camera);
        renderDirty = false;
      }
    };
    animate();

    // Responsive resize observer
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 520;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    return () => {
      disposed = true;
      abortCtrl.abort();
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      envBuildRef.current?.dispose();
      surfaceMaps.bumpMap.dispose();
      surfaceMaps.roughnessMap.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [applyEnvironment, onSelectComponent]);

  const liveryThumbs = useMemo(() => {
    const out: Record<string, string> = {};
    equipment.paintSchemes.forEach((s) => {
      out[s.id] = buildPantherLiveryThumbSvg(s.id);
    });
    return out;
  }, [equipment.paintSchemes]);

  const activeEnv = PANTHER_ENV_PRESETS.find((p) => p.id === envPresetId) ?? PANTHER_ENV_PRESETS[0];
  const activeChapter = DEMO_COMMENTARY_CHAPTERS[demoChapterIdx];

  return (
    <div
      ref={hostRef}
      className={cn(
        'relative rounded-2xl border overflow-hidden select-none',
        isDarkTheme ? 'bg-slate-950 border-slate-800' : 'bg-[#1a1510] border-amber-900/50',
        isFullscreen ? 'h-screen w-screen rounded-none border-none' : 'h-[540px] sm:h-[600px]'
      )}
    >
      {/* 3D WebGL Canvas Mount */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full" />

      {/* Top Left Vehicle Identity Badge */}
      <div className="absolute top-3 left-3 z-20 pointer-events-none space-y-1">
        <div className="px-3 py-1.5 rounded-lg bg-slate-950/90 border border-amber-500/35 text-slate-100">
          <div className="text-[10px] font-mono uppercase tracking-wider text-amber-400">
            Panzerkampfwagen V · Ausf. G (Sd.Kfz. 171)
          </div>
          <div className="text-xs font-bold leading-tight">{activeEnv.label}</div>
          <div className="text-[10px] text-slate-400">{activeEnv.terrainSurfaceLabel}</div>
        </div>
      </div>

      {/* Top Right Utility Bar */}
      <div className="absolute top-3 right-3 z-20 flex items-center gap-1.5 flex-wrap justify-end">
        <button
          type="button"
          onClick={() => setIsDemoPlaying((v) => !v)}
          className={cn(
            'px-2.5 py-1.5 rounded-lg text-[11px] font-bold border flex items-center gap-1.5 cursor-pointer',
            isDemoPlaying
              ? 'bg-amber-500 text-stone-950 border-amber-300'
              : 'bg-slate-950/90 text-slate-100 border-slate-700 hover:border-amber-400'
          )}
          title="Play or pause slow educational track drive demonstration"
        >
          {isDemoPlaying ? <Pause size={12} /> : <Play size={12} />}
          {isDemoPlaying ? 'Pause Demo' : 'Drive Demo'}
        </button>

        <button
          type="button"
          onClick={() => setExplodedAmount((v) => (v > 0.2 ? 0 : 1))}
          className={cn(
            'px-2.5 py-1.5 rounded-lg text-[11px] font-bold border flex items-center gap-1.5 cursor-pointer',
            explodedAmount > 0.2
              ? 'bg-cyan-500 text-slate-950 border-cyan-300'
              : 'bg-slate-950/90 text-slate-100 border-slate-700 hover:border-cyan-400'
          )}
          title="Toggle exploded educational assembly separation"
        >
          <Layers size={12} />
          Exploded
        </button>

        <button
          type="button"
          onClick={() => setLiveryOpen((v) => !v)}
          className={cn(
            'px-2.5 py-1.5 rounded-lg text-[11px] font-bold border flex items-center gap-1.5 cursor-pointer',
            liveryOpen
              ? 'bg-amber-500/25 text-amber-200 border-amber-400'
              : 'bg-slate-950/90 text-slate-100 border-slate-700 hover:border-slate-500'
          )}
        >
          <Palette size={12} />
          Liveries
        </button>

        <button
          type="button"
          onClick={() => setControlsOpen((v) => !v)}
          className={cn(
            'px-2.5 py-1.5 rounded-lg text-[11px] font-bold border flex items-center gap-1.5 cursor-pointer',
            controlsOpen
              ? 'bg-amber-500/25 text-amber-200 border-amber-400'
              : 'bg-slate-950/90 text-slate-100 border-slate-700 hover:border-slate-500'
          )}
        >
          <SlidersHorizontal size={12} />
          Turret &amp; View
        </button>

        <button
          type="button"
          onClick={() => setPanMode((v) => !v)}
          className={cn(
            'p-1.5 rounded-lg border cursor-pointer',
            panMode
              ? 'bg-sky-500/25 border-sky-400 text-sky-200'
              : 'bg-slate-950/90 border-slate-700 text-slate-200 hover:border-slate-500'
          )}
          title={panMode ? 'Pan Mode Active' : 'Orbit Mode Active'}
        >
          {panMode ? <Hand size={13} /> : <Move3D size={13} />}
        </button>

        <button
          type="button"
          onClick={() => setWireframe((v) => !v)}
          className={cn(
            'p-1.5 rounded-lg border cursor-pointer',
            wireframe
              ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
              : 'bg-slate-950/90 border-slate-700 text-slate-200 hover:border-slate-500'
          )}
          title="Toggle Wireframe"
        >
          <Grid size={13} />
        </button>

        <button
          type="button"
          onClick={() => zoomCamera(0.8)}
          className="p-1.5 rounded-lg border bg-slate-950/90 border-slate-700 text-slate-200 hover:border-slate-500 cursor-pointer"
          title="Zoom In"
        >
          <ZoomIn size={13} />
        </button>
        <button
          type="button"
          onClick={() => zoomCamera(1.25)}
          className="p-1.5 rounded-lg border bg-slate-950/90 border-slate-700 text-slate-200 hover:border-slate-500 cursor-pointer"
          title="Zoom Out"
        >
          <ZoomOut size={13} />
        </button>
        <button
          type="button"
          onClick={() => applyCameraPreset('showcase')}
          className="p-1.5 rounded-lg border bg-slate-950/90 border-slate-700 text-slate-200 hover:border-slate-500 cursor-pointer"
          title="Reset View"
        >
          <RotateCcw size={13} />
        </button>
        <button
          type="button"
          onClick={toggleFullscreen}
          className="p-1.5 rounded-lg border bg-slate-950/90 border-slate-700 text-slate-200 hover:border-slate-500 cursor-pointer"
          title="Toggle Fullscreen"
        >
          {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
        </button>
      </div>

      {/* Turret / Gun / Exploded View Controls Panel */}
      {controlsOpen && (
        <div className="absolute top-14 right-3 z-20 w-72 p-3.5 rounded-xl bg-slate-950/95 border border-slate-700 text-slate-100 space-y-3">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
            Turret, Ordnance &amp; Exploded View
          </div>
          <label className="block space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-300">Turret Traverse</span>
              <span className="font-mono text-amber-300">{turretYawDeg}°</span>
            </div>
            <input
              type="range"
              min={-180}
              max={180}
              step={1}
              value={turretYawDeg}
              onChange={(e) => setTurretYawDeg(Number(e.target.value))}
              className="w-full accent-amber-500"
            />
          </label>
          <label className="block space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-300">7.5 cm KwK 42 Elevation</span>
              <span className="font-mono text-amber-300">{gunElevDeg}°</span>
            </div>
            <input
              type="range"
              min={-8}
              max={18}
              step={1}
              value={gunElevDeg}
              onChange={(e) => setGunElevDeg(Number(e.target.value))}
              className="w-full accent-amber-500"
            />
          </label>
          <label className="block space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-300">Exploded Assembly View</span>
              <span className="font-mono text-cyan-300">{Math.round(explodedAmount * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={explodedAmount}
              onChange={(e) => setExplodedAmount(Number(e.target.value))}
              className="w-full accent-cyan-400"
            />
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setTurretYawDeg(0);
                setGunElevDeg(2);
                setExplodedAmount(0);
              }}
              className="w-full py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold cursor-pointer"
            >
              Reset Assemblies
            </button>
          </div>
        </div>
      )}

      {/* Historical Livery Selector Drawer */}
      {liveryOpen && (
        <div className="absolute top-14 left-3 z-20 w-80 max-h-[70%] overflow-y-auto p-3.5 rounded-xl bg-slate-950/95 border border-slate-700 text-slate-100 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
              Historical Liveries (Ausf. G)
            </span>
            <button
              type="button"
              onClick={() => setLiveryOpen(false)}
              className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
            >
              Close
            </button>
          </div>
          <p className="text-[10px] leading-relaxed text-slate-400 border border-slate-800 rounded-lg p-2 bg-slate-900/70">
            Chronology Note: Panther Ausf. G entered production in <strong className="text-slate-200">March 1944</strong>,
            over a year after early-war Panzergrau (RAL 7021) was replaced by Dunkelgelb (Feb 1943). Panzergrau is therefore
            not assigned as a wartime Ausf. G finish.
          </p>
          <div className="space-y-2">
            {equipment.paintSchemes.map((scheme) => {
              const isSelected = activePaintScheme?.id === scheme.id;
              return (
                <button
                  key={scheme.id}
                  type="button"
                  onClick={() => onSelectPaintScheme?.(scheme)}
                  className={cn(
                    'w-full text-left p-2 rounded-lg border flex gap-2.5 items-start cursor-pointer transition-colors',
                    isSelected
                      ? 'bg-amber-500/20 border-amber-400'
                      : 'bg-slate-900/70 border-slate-800 hover:border-slate-600'
                  )}
                >
                  <div
                    className="w-20 h-11 shrink-0 rounded overflow-hidden border border-slate-700 bg-slate-900"
                    dangerouslySetInnerHTML={{ __html: liveryThumbs[scheme.id] || '' }}
                  />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-slate-100 leading-tight">{scheme.name}</div>
                    <div className="text-[10px] text-amber-300/90 mt-0.5">{scheme.theatre}</div>
                    <div className="text-[10px] text-slate-400 leading-snug mt-0.5">{scheme.notes}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Demo Commentary Strip */}
      {isDemoPlaying && (
        <div className="absolute bottom-14 left-3 right-3 sm:right-auto sm:max-w-lg z-20 p-3 rounded-xl bg-slate-950/95 border border-amber-500/40 text-slate-100">
          <div className="text-[10px] font-mono uppercase tracking-wider text-amber-400">
            Educational Demonstration · {demoChapterIdx + 1}/{DEMO_COMMENTARY_CHAPTERS.length}
          </div>
          <div className="text-xs font-bold mt-0.5">{activeChapter.title}</div>
          <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">{activeChapter.detail}</p>
        </div>
      )}

      {/* Bottom Camera Preset & Environment Strip */}
      <div className="absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1 bg-slate-950/90 border border-slate-800 rounded-lg p-1">
          <Compass size={12} className="text-amber-400 mx-1" />
          {CAMERA_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyCameraPreset(p.id)}
              className={cn(
                'px-2 py-1 rounded text-[10px] font-semibold cursor-pointer transition-colors',
                activePreset === p.id
                  ? 'bg-amber-500 text-stone-950'
                  : 'text-slate-300 hover:bg-slate-800'
              )}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1 bg-slate-950/90 border border-slate-800 rounded-lg p-1">
          {PANTHER_ENV_PRESETS.map((env) => (
            <button
              key={env.id}
              type="button"
              onClick={() => setEnvPresetId(env.id)}
              className={cn(
                'px-2 py-1 rounded text-[10px] font-semibold cursor-pointer transition-colors',
                envPresetId === env.id
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800'
              )}
            >
              {env.shortLabel}
            </button>
          ))}
        </div>
      </div>

      {/* Loading & Error States */}
      {loading && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-slate-950/90 text-slate-200 gap-2">
          <div className="text-xs font-mono uppercase tracking-widest text-amber-400">
            Loading Panther Ausf. G Exhibition
          </div>
          <div className="text-[11px] text-slate-400">Preparing interleaved suspension &amp; 660 mm tracks…</div>
        </div>
      )}
      {loadError && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-slate-950/95 text-rose-200 gap-2 p-4 text-center">
          <AlertCircle size={22} className="text-rose-400" />
          <div className="text-sm font-bold">{loadError}</div>
        </div>
      )}
    </div>
  );
};

export default WwiiPantherViewer;
