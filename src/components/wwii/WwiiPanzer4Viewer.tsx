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
  Panzer4ShaderUniforms,
  buildPanzer4LiveryThumbSvg,
  createPanzer4ArmorSurfaceMaps,
  panzer4LiveryIdToIndex,
  patchPanzer4ArmorShader,
} from './panzer4Detail';
import {
  PANZER4_ENV_PRESETS,
  Panzer4EnvBuildResult,
  Panzer4EnvPresetId,
  buildPanzer4Environment,
} from './panzer4Environment';

THREE.Cache.enabled = true;

export interface WwiiPanzer4ViewerProps {
  equipment: WwiiEquipment;
  selectedComponentId: string | null;
  onSelectComponent: (componentId: string | null, focusCamera?: boolean) => void;
  activePaintScheme?: WwiiPaintScheme;
  onSelectPaintScheme?: (scheme: WwiiPaintScheme) => void;
  focusRequestTick: number;
  isDarkTheme: boolean;
}

type Pz4CameraViewId =
  | 'showcase'
  | 'front'
  | 'left'
  | 'right'
  | 'rear'
  | 'top'
  | 'turret-cupola'
  | 'running-gear';

interface CameraPreset {
  id: Pz4CameraViewId;
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
}

const CAMERA_PRESETS: CameraPreset[] = [
  { id: 'showcase', label: '3/4 Exhibit', pos: [7.8, 2.95, 8.2], target: [0, 1.15, 0.25] },
  { id: 'front', label: 'Front 80mm Plate', pos: [0.35, 1.55, 8.4], target: [0, 1.15, 0.65] },
  { id: 'left', label: 'Left (Schürzen)', pos: [9.6, 1.7, 0.2], target: [0, 1.1, 0.2] },
  { id: 'right', label: 'Right (Open Bogies)', pos: [-9.6, 1.7, 0.2], target: [0, 1.1, 0.2] },
  { id: 'rear', label: 'Rear Muffler & Deck', pos: [-1.4, 3.2, -7.2], target: [0, 1.15, -0.8] },
  { id: 'top', label: 'Overhead Planform', pos: [0.1, 12.2, -0.2], target: [0, 1.0, 0.2] },
  { id: 'turret-cupola', label: 'Turret & KwK 40', pos: [3.8, 3.3, 2.4], target: [0, 1.95, 0.2] },
  { id: 'running-gear', label: 'Leaf-Spring Bogies', pos: [-4.4, 0.72, 1.2], target: [-1.24, 0.42, 0.2] },
];

const DEMO_COMMENTARY_CHAPTERS = [
  {
    title: 'Four Paired Leaf-Spring Bogies & Four Return Rollers',
    detail:
      'Eight rubber-rimmed 470 mm road wheels per side are paired in four external leaf-spring bogie units, simplifying field servicing compared to complex interleaved suspensions.',
  },
  {
    title: '400 mm Tracks, 20-Tooth Front Sprockets & Spoked Idlers',
    detail:
      'Compact 400 mm steel track links travel forward across four upper return rollers to the front bolted final-drive sprockets and wrap around tubular spoked rear idlers.',
  },
  {
    title: 'Spaced 5 mm Hull & Turret Schürzen Armour',
    detail:
      'Ausf. H mounted full-length removable side skirts plus a curved collar wrapping the turret sides and Rommelkiste bin to defeat Soviet anti-tank rifles and early shaped charges.',
  },
  {
    title: '7.5 cm KwK 40 L/48 & Late-Type Commander Cupola',
    detail:
      'The high-velocity L/48 gun with its bulged double-baffle muzzle brake kept the Panzer IV competitive through 1944–45, paired with a single-piece cupola hatch.',
  },
];

const COMPONENT_CAMERA_FOCUS: Record<string, { pos: [number, number, number]; target: [number, number, number] }> = {
  'pz4-kwk40': { pos: [2.8, 2.25, 5.2], target: [0, 1.98, 2.5] },
  'pz4-turret': { pos: [4.2, 3.0, 2.0], target: [0, 1.95, 0.2] },
  'pz4-cupola': { pos: [2.5, 3.45, -0.1], target: [0, 2.45, -0.14] },
  'pz4-glacis': { pos: [-1.2, 1.85, 5.0], target: [0, 1.25, 1.6] },
  'pz4-wheels': { pos: [-4.6, 0.72, 1.1], target: [-1.24, 0.35, 0.1] },
  'pz4-tracks': { pos: [4.8, 0.8, 2.4], target: [1.24, 0.35, 0.2] },
  'pz4-engine': { pos: [-1.6, 3.2, -5.6], target: [0, 1.15, -2.0] },
  'pz4-schurzen': { pos: [6.8, 1.85, -1.8], target: [1.4, 0.9, 0.0] },
};

const TRACK_COUNT = 96;

function buildPanzer4TrackCurve(): THREE.CatmullRomCurve3 {
  const pts = [
    new THREE.Vector3(0, 0.032, -1.78),
    new THREE.Vector3(0, 0.032, -1.06),
    new THREE.Vector3(0, 0.032, -0.34),
    new THREE.Vector3(0, 0.032, 0.38),
    new THREE.Vector3(0, 0.032, 1.10),
    new THREE.Vector3(0, 0.032, 1.94),
    // Climb to front 20-tooth sprocket (z=+2.64, y=0.62, r=0.31)
    new THREE.Vector3(0, 0.14, 2.34),
    new THREE.Vector3(0, 0.38, 2.86),
    new THREE.Vector3(0, 0.62, 2.96),
    new THREE.Vector3(0, 0.86, 2.84),
    new THREE.Vector3(0, 0.96, 2.64),
    // Upper return run across 4 return rollers (y=0.89, r=0.095 -> top y=0.985)
    new THREE.Vector3(0, 1.00, 1.48),
    new THREE.Vector3(0, 1.00, 0.46),
    new THREE.Vector3(0, 1.00, -0.56),
    new THREE.Vector3(0, 1.00, -1.58),
    // Wrap rear spoked idler (z=-2.56, y=0.60, r=0.29)
    new THREE.Vector3(0, 0.92, -2.56),
    new THREE.Vector3(0, 0.80, -2.82),
    new THREE.Vector3(0, 0.60, -2.88),
    new THREE.Vector3(0, 0.38, -2.76),
    new THREE.Vector3(0, 0.15, -2.26),
  ];
  return new THREE.CatmullRomCurve3(pts, true, 'centripetal', 0.26);
}

function resolveComponentFromMeshName(name: string): string | null {
  const n = name.toLowerCase();
  if (n.includes('kwk40') || n.includes('brake')) return 'pz4-kwk40';
  if (n.includes('cupola')) return 'pz4-cupola';
  if (n.includes('schurzen') || n.includes('skirt')) return 'pz4-schurzen';
  if (n.includes('turret') || n.includes('mantlet') || n.includes('stowage_bin')) return 'pz4-turret';
  if (n.includes('glacis') || n.includes('driver_visor') || n.includes('bow_mg') || n.includes('bow_tow') || n.includes('bow_spare'))
    return 'pz4-glacis';
  if (n.includes('wheel') || n.includes('bogie') || n.includes('sprocket') || n.includes('idler') || n.includes('return_'))
    return 'pz4-wheels';
  if (n.includes('track') || n.includes('shoe')) return 'pz4-tracks';
  if (n.includes('engine') || n.includes('exhaust') || n.includes('rear_tow')) return 'pz4-engine';
  return 'pz4-schurzen';
}

export const WwiiPanzer4Viewer: React.FC<WwiiPanzer4ViewerProps> = ({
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
  const [envPresetId, setEnvPresetId] = useState<Panzer4EnvPresetId>('western-village');
  const [liveryOpen, setLiveryOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [turretYawDeg, setTurretYawDeg] = useState(0);
  const [gunElevDeg, setGunElevDeg] = useState(2);
  const [explodedAmount, setExplodedAmount] = useState(0);
  const [isDemoPlaying, setIsDemoPlaying] = useState(false);
  const [demoChapterIdx, setDemoChapterIdx] = useState(0);
  const [activePreset, setActivePreset] = useState<Pz4CameraViewId>('showcase');

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});
  const targetCamPosRef = useRef<THREE.Vector3 | null>(null);
  const targetLookAtRef = useRef<THREE.Vector3 | null>(null);

  const tankRootRef = useRef<THREE.Group | null>(null);
  const turretRef = useRef<THREE.Object3D | null>(null);
  const turretSkirtRef = useRef<THREE.Object3D | null>(null);
  const mantletRef = useRef<THREE.Object3D | null>(null);
  const engineRef = useRef<THREE.Object3D | null>(null);
  const schurzenRef = useRef<THREE.Object3D | null>(null);
  const trackInstLRef = useRef<THREE.InstancedMesh | null>(null);
  const trackInstRRef = useRef<THREE.InstancedMesh | null>(null);
  const wheelsRef = useRef<THREE.Object3D[]>([]);
  const sprocketsRef = useRef<THREE.Object3D[]>([]);
  const idlersRef = useRef<THREE.Object3D[]>([]);
  const envBuildRef = useRef<Panzer4EnvBuildResult | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const sunLightRef = useRef<THREE.DirectionalLight | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const fillLightRef = useRef<THREE.DirectionalLight | null>(null);
  const allMaterialsRef = useRef<THREE.MeshStandardMaterial[]>([]);
  const meshBaseEmissiveRef = useRef<Map<THREE.Mesh, THREE.Color>>(new Map());
  const meshComponentRef = useRef<Map<THREE.Mesh, string>>(new Map());

  const shaderUniformsRef = useRef<Panzer4ShaderUniforms>({
    uLiveryIndex: { value: panzer4LiveryIdToIndex(activePaintScheme?.id ?? 'pz4-tritone') },
    uWeathering: { value: 0.62 },
    uDustTint: { value: new THREE.Color('#5d5244') },
    uVehicleInvMatrix: { value: new THREE.Matrix4() },
  });

  const demoPlayingRef = useRef(false);
  const turretYawRef = useRef(0);
  const gunElevRef = useRef(2);
  const explodedRef = useRef(0);
  const baseTurretYRef = useRef(1.62);
  const baseMantletZRef = useRef(0.88);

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

  useEffect(() => {
    shaderUniformsRef.current.uLiveryIndex.value = panzer4LiveryIdToIndex(
      activePaintScheme?.id ?? 'pz4-tritone'
    );
    requestRenderRef.current();
  }, [activePaintScheme]);

  useEffect(() => {
    allMaterialsRef.current.forEach((mat) => {
      mat.wireframe = wireframe;
      mat.needsUpdate = true;
    });
    requestRenderRef.current();
  }, [wireframe]);

  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.mouseButtons = {
        LEFT: panMode ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.PAN,
      };
    }
  }, [panMode]);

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

  useEffect(() => {
    if (!selectedComponentId || focusRequestTick === 0) return;
    const cfg = COMPONENT_CAMERA_FOCUS[selectedComponentId];
    if (cfg) {
      targetCamPosRef.current = new THREE.Vector3(...cfg.pos);
      targetLookAtRef.current = new THREE.Vector3(...cfg.target);
      requestRenderRef.current();
    }
  }, [selectedComponentId, focusRequestTick]);

  const applyEnvironment = useCallback((presetId: Panzer4EnvPresetId) => {
    const scene = sceneRef.current;
    if (!scene) return;
    const preset = PANZER4_ENV_PRESETS.find((p) => p.id === presetId) ?? PANZER4_ENV_PRESETS[0];

    if (envBuildRef.current) {
      scene.remove(envBuildRef.current.group);
      envBuildRef.current.dispose();
    }
    const nextEnv = buildPanzer4Environment(presetId);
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

  useEffect(() => {
    if (!isDemoPlaying) return;
    const timer = window.setInterval(() => {
      setDemoChapterIdx((idx) => (idx + 1) % DEMO_COMMENTARY_CHAPTERS.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [isDemoPlaying]);

  const applyCameraPreset = useCallback((presetId: Pz4CameraViewId) => {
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
    const nextLen = Math.max(3.0, Math.min(22, offset.length() * factor));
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

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(rendererStr);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 520);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;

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
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minDistance = 2.8;
    controls.maxDistance = 26;
    controls.update();
    controlsRef.current = controls;

    const hemiLight = new THREE.HemisphereLight('#c6d6e6', '#4a4740', 1.05);
    scene.add(hemiLight);
    hemiLightRef.current = hemiLight;

    const sunLight = new THREE.DirectionalLight('#fff2db', 2.55);
    sunLight.position.set(15, 20, 14);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 65;
    const sc = 12;
    sunLight.shadow.camera.left = -sc;
    sunLight.shadow.camera.right = sc;
    sunLight.shadow.camera.top = sc;
    sunLight.shadow.camera.bottom = -sc;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
    scene.add(sunLight);
    sunLightRef.current = sunLight;

    const fillLight = new THREE.DirectionalLight('#9fb6cf', 0.54);
    fillLight.position.set(-14, 8, -12);
    scene.add(fillLight);
    fillLightRef.current = fillLight;

    applyEnvironment('western-village');

    const trackCurve = buildPanzer4TrackCurve();
    const surfaceMaps = createPanzer4ArmorSurfaceMaps();
    surfaceMaps.bumpMap.anisotropy = renderer.capabilities.getMaxAnisotropy();
    surfaceMaps.roughnessMap.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const abortCtrl = new AbortController();

    let disposed = false;
    let rafId = 0;
    let renderDirty = true;
    let trackPhase = 0;
    let lastTime = performance.now();
    const dummy = new THREE.Object3D();
    const tmpPos = new THREE.Vector3();
    const tmpTan = new THREE.Vector3();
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
    };

    const requestRender = () => {
      renderDirty = true;
    };
    requestRenderRef.current = requestRender;
    controls.addEventListener('change', requestRender);
    controls.addEventListener('start', () => {
      targetCamPosRef.current = null;
      targetLookAtRef.current = null;
    });

    setLoading(true);
    setLoadError(null);
    const loader = new GLTFLoader();
    fetch('/models/tanks/panzer-iv-ausf-h.glb', { signal: abortCtrl.signal })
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
            const wheels: THREE.Object3D[] = [];
            const sprockets: THREE.Object3D[] = [];
            const idlers: THREE.Object3D[] = [];

            tankRoot.traverse((obj) => {
              if (obj.name === 'turret_group') {
                turretRef.current = obj;
                baseTurretYRef.current = obj.position.y;
              } else if (obj.name === 'turret_schurzen_group') {
                turretSkirtRef.current = obj;
              } else if (obj.name === 'mantlet_root') {
                mantletRef.current = obj;
                baseMantletZRef.current = obj.position.z;
              } else if (obj.name === 'engine_deck_group') {
                engineRef.current = obj;
              } else if (obj.name === 'schurzen_group') {
                schurzenRef.current = obj;
              } else if (/^wheel_[LR]_\d+_[fr]$/.test(obj.name)) {
                wheels.push(obj);
              } else if (obj.name === 'sprocket_L' || obj.name === 'sprocket_R') {
                sprockets.push(obj);
              } else if (obj.name === 'idler_L' || obj.name === 'idler_R') {
                idlers.push(obj);
              }

              if ((obj as THREE.Mesh).isMesh) {
                const mesh = obj as THREE.Mesh;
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
                  mat.bumpScale = role === 'cast' ? 0.030 : 0.015;
                  mat.roughnessMap = surfaceMaps.roughnessMap;
                }
                if (!mName.includes('glass')) {
                  patchPanzer4ArmorShader(mat, shaderUniformsRef.current, role);
                }
                mesh.material = mat;
                mesh.castShadow = !isSoftwareGl && !mName.includes('glass');
                mesh.receiveShadow = true;
                matList.push(mat);

                const compId = resolveComponentFromMeshName(mesh.name);
                if (compId) meshComponentRef.current.set(mesh, compId);
              }
            });

            wheelsRef.current = wheels;
            sprocketsRef.current = sprockets;
            idlersRef.current = idlers;

            if (shoeGeos.length > 0 && trackMatRef) {
              const mergedShoe = mergeGeometries(shoeGeos, false);
              shoeGeos.forEach((g) => g.dispose());
              if (mergedShoe) {
                const trackMat = trackMatRef as THREE.MeshStandardMaterial;
                trackMat.bumpMap = surfaceMaps.bumpMap;
                trackMat.bumpScale = 0.016;
                patchPanzer4ArmorShader(trackMat, shaderUniformsRef.current, 'track');
                matList.push(trackMat);

                const instL = new THREE.InstancedMesh(mergedShoe, trackMat, TRACK_COUNT);
                instL.castShadow = !isSoftwareGl;
                instL.receiveShadow = true;
                instL.frustumCulled = false;
                instL.name = 'pz4_track_chain_L';
                scene.add(instL);
                trackInstLRef.current = instL;

                const instR = new THREE.InstancedMesh(mergedShoe, trackMat, TRACK_COUNT);
                instR.castShadow = !isSoftwareGl;
                instR.receiveShadow = true;
                instR.frustumCulled = false;
                instR.name = 'pz4_track_chain_R';
                scene.add(instR);
                trackInstRRef.current = instR;

                updateTrackInstances(instL, 1.24, 0);
                updateTrackInstances(instR, -1.24, 0);
              }
            }

            allMaterialsRef.current = matList;
            if (!isSoftwareGl) renderer.compile(scene, camera);
            setLoading(false);
            requestRender();
          },
          (err) => {
            if (disposed) return;
            console.error('Panzer IV GLB parse error', err);
            setLoadError('Unable to load the Panzer IV Ausf. H 3D model.');
            setLoading(false);
          }
        );
      })
      .catch((err) => {
        if (disposed || err?.name === 'AbortError') return;
        setLoadError('Unable to fetch the Panzer IV Ausf. H 3D model.');
        setLoading(false);
      });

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

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      let active = renderDirty;

      if (targetCamPosRef.current && targetLookAtRef.current) {
        camera.position.lerp(targetCamPosRef.current, 1 - Math.exp(-7 * dt));
        controls.target.lerp(targetLookAtRef.current, 1 - Math.exp(-7 * dt));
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

      const ex = explodedRef.current;
      if (turretRef.current) {
        const targetYaw = THREE.MathUtils.degToRad(turretYawRef.current);
        turretRef.current.rotation.y = THREE.MathUtils.damp(turretRef.current.rotation.y, targetYaw, 8, dt);
        turretRef.current.position.y = THREE.MathUtils.damp(
          turretRef.current.position.y,
          baseTurretYRef.current + ex * 1.35,
          7,
          dt
        );
      }
      if (turretSkirtRef.current) {
        turretSkirtRef.current.children.forEach((child) => {
          const isLeft = child.name.includes('_L');
          const isRear = child.name.includes('rear_back');
          if (child.userData.baseX === undefined) {
            child.userData.baseX = child.position.x;
            child.userData.baseZ = child.position.z;
          }
          if (isRear) {
            child.position.z = THREE.MathUtils.damp(child.position.z, child.userData.baseZ - ex * 0.72, 7, dt);
          } else {
            child.position.x = THREE.MathUtils.damp(
              child.position.x,
              child.userData.baseX + (isLeft ? 1 : -1) * ex * 0.65,
              7,
              dt
            );
          }
        });
      }
      if (mantletRef.current) {
        const targetPitch = -THREE.MathUtils.degToRad(gunElevRef.current);
        mantletRef.current.rotation.x = THREE.MathUtils.damp(mantletRef.current.rotation.x, targetPitch, 8, dt);
        mantletRef.current.position.z = THREE.MathUtils.damp(
          mantletRef.current.position.z,
          baseMantletZRef.current + ex * 0.85,
          7,
          dt
        );
      }
      if (engineRef.current) {
        engineRef.current.position.y = THREE.MathUtils.damp(engineRef.current.position.y, ex * 0.75, 7, dt);
        engineRef.current.position.z = THREE.MathUtils.damp(engineRef.current.position.z, -ex * 0.58, 7, dt);
      }
      if (schurzenRef.current) {
        schurzenRef.current.children.forEach((child) => {
          const isLeft = child.name.includes('_L');
          if (child.userData.baseX === undefined) child.userData.baseX = child.position.x;
          child.position.x = THREE.MathUtils.damp(
            child.position.x,
            child.userData.baseX + (isLeft ? 1 : -1) * ex * 1.1,
            7,
            dt
          );
        });
      }
      if (trackInstLRef.current) {
        trackInstLRef.current.position.x = THREE.MathUtils.damp(trackInstLRef.current.position.x, ex * 0.68, 7, dt);
      }
      if (trackInstRRef.current) {
        trackInstRRef.current.position.x = THREE.MathUtils.damp(trackInstRRef.current.position.x, -ex * 0.68, 7, dt);
      }

      if (demoPlayingRef.current) {
        const speed = 1.5;
        trackPhase = (trackPhase + (speed * dt) / 11.4) % 1;
        updateTrackInstances(trackInstLRef.current, 1.24, trackPhase);
        updateTrackInstances(trackInstRRef.current, -1.24, trackPhase);
        const dAngle = (speed * dt) / 0.235;
        wheelsRef.current.forEach((w) => {
          w.rotation.x += dAngle;
        });
        sprocketsRef.current.forEach((s) => (s.rotation.x += dAngle * 0.8));
        idlersRef.current.forEach((id) => (id.rotation.x += dAngle * 0.85));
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
      out[s.id] = buildPanzer4LiveryThumbSvg(s.id);
    });
    return out;
  }, [equipment.paintSchemes]);

  const activeEnv = PANZER4_ENV_PRESETS.find((p) => p.id === envPresetId) ?? PANZER4_ENV_PRESETS[0];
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
      <div ref={containerRef} className="absolute inset-0 w-full h-full" />

      <div className="absolute top-3 left-3 z-20 pointer-events-none">
        <div className="px-3 py-1.5 rounded-lg bg-slate-950/90 border border-amber-500/35 text-slate-100">
          <div className="text-[10px] font-mono uppercase tracking-wider text-amber-400">
            Panzerkampfwagen IV · Ausf. H (Sd.Kfz. 161/2)
          </div>
          <div className="text-xs font-bold leading-tight">{activeEnv.label}</div>
          <div className="text-[10px] text-slate-400">{activeEnv.terrainSurfaceLabel}</div>
        </div>
      </div>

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
              <span className="text-slate-300">7.5 cm KwK 40 Elevation</span>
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
      )}

      {liveryOpen && (
        <div className="absolute top-14 left-3 z-20 w-80 max-h-[70%] overflow-y-auto p-3.5 rounded-xl bg-slate-950/95 border border-slate-700 text-slate-100 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
              Historical Liveries (Ausf. H)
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
            Chronology Note: Panzer IV Ausf. H was produced <strong className="text-slate-200">April 1943 – July 1944</strong>,
            after Dunkelgelb replaced early-war Dunkelgrau (Feb 1943). Dark grey is offered strictly as a chronological
            reference to earlier Ausf. F2/G vehicles.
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

      {isDemoPlaying && (
        <div className="absolute bottom-14 left-3 right-3 sm:right-auto sm:max-w-lg z-20 p-3 rounded-xl bg-slate-950/95 border border-amber-500/40 text-slate-100">
          <div className="text-[10px] font-mono uppercase tracking-wider text-amber-400">
            Educational Demonstration · {demoChapterIdx + 1}/{DEMO_COMMENTARY_CHAPTERS.length}
          </div>
          <div className="text-xs font-bold mt-0.5">{activeChapter.title}</div>
          <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">{activeChapter.detail}</p>
        </div>
      )}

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
          {PANZER4_ENV_PRESETS.map((env) => (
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

      {loading && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-slate-950/90 text-slate-200 gap-2">
          <div className="text-xs font-mono uppercase tracking-widest text-amber-400">
            Loading Panzer IV Ausf. H Exhibition
          </div>
          <div className="text-[11px] text-slate-400">Preparing leaf-spring bogies, Schürzen &amp; 400 mm tracks…</div>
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

export default WwiiPanzer4Viewer;
