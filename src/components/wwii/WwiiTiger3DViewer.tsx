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
  TigerShaderUniforms,
  buildTigerLiveryThumbSvg,
  createTiger131DecalTexture,
  createTigerArmorSurfaceMaps,
  patchTigerArmorShader,
  tigerLiveryIdToIndex,
} from './tiger1Detail';
import {
  TIGER_ENV_PRESETS,
  TigerEnvPresetId,
  TigerEnvironmentBuild,
  buildTigerEnvironment,
} from './tiger1Environment';

THREE.Cache.enabled = true;

export interface WwiiTiger3DViewerProps {
  equipment: WwiiEquipment;
  selectedComponentId: string | null;
  onSelectComponent: (componentId: string | null, focusCamera?: boolean) => void;
  activePaintScheme?: WwiiPaintScheme;
  onSelectPaintScheme?: (scheme: WwiiPaintScheme) => void;
  focusRequestTick: number;
  isDarkTheme: boolean;
}

type CameraViewId =
  | 'showcase'
  | 'front'
  | 'left'
  | 'right'
  | 'rear'
  | 'top'
  | 'running-gear';

interface CameraPreset {
  id: CameraViewId;
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
}

const CAMERA_PRESETS: CameraPreset[] = [
  { id: 'showcase', label: '3/4 Exhibit', pos: [7.5, 3.05, 7.6], target: [0, 1.28, 0.65] },
  { id: 'front', label: 'Front Glacis', pos: [0.35, 1.85, 9.2], target: [0, 1.35, 0.4] },
  { id: 'left', label: 'Left Profile', pos: [10.8, 1.85, 0.85], target: [0, 1.25, 0.85] },
  { id: 'right', label: 'Right Profile', pos: [-10.8, 1.85, 0.85], target: [0, 1.25, 0.85] },
  { id: 'rear', label: 'Rear & Exhausts', pos: [-0.95, 2.4, -8.2], target: [0, 1.28, -0.75] },
  { id: 'top', label: 'Engine Deck', pos: [0.15, 9.2, -1.2], target: [0, 1.4, -0.25] },
  { id: 'running-gear', label: 'Running Gear', pos: [4.5, 0.72, 2.2], target: [1.35, 0.48, 0.4] },
];

const DEMO_COMMENTARY_CHAPTERS = [
  {
    title: 'Interleaved Schachtellaufwerk Suspension',
    detail:
      'Eight torsion-bar axles per side carry alternating inner and outer 800 mm wheels, distributing 57 tonnes evenly over soft ground—though mud and ice packed between wheels in Russia could freeze overnight.',
  },
  {
    title: '725 mm Combat Tracks vs. Rail Gauge',
    detail:
      'Wide 725 mm Kgs 63/725/130 combat tracks lowered ground pressure below many lighter tanks, but exceeded European railway tunnels—requiring crews to swap onto narrow 520 mm transport tracks before loading.',
  },
  {
    title: 'Regenerative Steering & Maybach HL 230',
    detail:
      'Henschel’s dual-radius regenerative steering gearbox allowed the Tiger I to pivot smoothly across varying turn radii, powered by a 700 hp Maybach V-12 petrol engine beneath rear fan grilles.',
  },
  {
    title: 'Turret Traverse & 8.8 cm KwK 36 Balance',
    detail:
      'Powered hydraulically off engine RPM with a manual handwheel backup, a full 360° turret traverse took roughly 60 seconds at tactical idle—faster at higher engine revolutions.',
  },
];

function buildClosedTrackCurve(): THREE.CatmullRomCurve3 {
  const pts = [
    // Bottom ground-contact tangent run (grousers touch y = 0.000, shoe center y = 0.034)
    new THREE.Vector3(0, 0.034, -1.82),
    new THREE.Vector3(0, 0.034, -0.9),
    new THREE.Vector3(0, 0.034, 0.0),
    new THREE.Vector3(0, 0.034, 0.98),
    new THREE.Vector3(0, 0.034, 1.96),
    // Front climb up to drive sprocket (center z=2.68, y=0.64, pitch r=0.365)
    new THREE.Vector3(0, 0.14, 2.38),
    new THREE.Vector3(0, 0.34, 2.86),
    new THREE.Vector3(0, 0.64, 3.045),
    new THREE.Vector3(0, 0.91, 2.93),
    new THREE.Vector3(0, 1.005, 2.68),
    // Upper return run resting gently over tops of 800mm road wheels
    new THREE.Vector3(0, 0.94, 1.96),
    new THREE.Vector3(0, 0.91, 0.88),
    new THREE.Vector3(0, 0.9, -0.2),
    new THREE.Vector3(0, 0.91, -1.28),
    new THREE.Vector3(0, 0.92, -1.88),
    // Rear wrap around idler wheel (center z=-2.64, y=0.56, r=0.355)
    new THREE.Vector3(0, 0.915, -2.64),
    new THREE.Vector3(0, 0.81, -2.9),
    new THREE.Vector3(0, 0.56, -2.995),
    new THREE.Vector3(0, 0.31, -2.89),
    new THREE.Vector3(0, 0.12, -2.42),
  ];
  return new THREE.CatmullRomCurve3(pts, true, 'centripetal', 0.25);
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 126);
  grad.addColorStop(0, 'rgba(6, 7, 10, 0.72)');
  grad.addColorStop(0.55, 'rgba(6, 7, 10, 0.42)');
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
      // Keep matching attributes for clean merge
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

function resolveComponentIdFromObject(obj: THREE.Object3D | null): string | null {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (cur.userData?.componentId) return cur.userData.componentId as string;
    const n = cur.name || '';
    if (n === 'gun_88_barrel' || n === 'kwk36_muzzle_brake' || n.startsWith('kwk36_')) return 'tiger-88';
    if (n === 'mantlet_armour' || n === 'turret_shell' || n === 'rommelkiste_bin') return 'tiger-mantlet';
    if (n === 'turret_cupola_hatches' || n.startsWith('commander_')) return 'tiger-cupola';
    if (n === 'hull_glacis_visor' || n.startsWith('driver_') || n.startsWith('bow_mg')) return 'tiger-glacis';
    if (n === 'hull_engine_deck' || n.startsWith('fan_shroud') || n.startsWith('exhaust_')) return 'tiger-engine';
    if (n === 'hull_upper_sponsons' || n === 'hull_lower' || n.startsWith('tow_cable')) return 'tiger-hull';
    if (n.startsWith('wheel_') || n.startsWith('sprocket_') || n.startsWith('idler_')) return 'tiger-wheels';
    if (n.startsWith('track_')) return 'tiger-tracks';
    cur = cur.parent;
  }
  return null;
}

interface HighlightMeshEntry {
  mesh: THREE.Mesh;
  componentId: string;
  baseMat: THREE.Material;
}

export const WwiiTiger3DViewer: React.FC<WwiiTiger3DViewerProps> = ({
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

  const [envId, setEnvId] = useState<TigerEnvPresetId>('museum');
  const [activeView, setActiveView] = useState<CameraViewId>('showcase');
  const [interactionMode, setInteractionMode] = useState<'orbit' | 'pan'>('orbit');
  const [wireframe, setWireframe] = useState(false);
  const [showLiveryDrawer, setShowLiveryDrawer] = useState(false);
  const [showHud, setShowHud] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');

  // Interactive non-operational controls
  const [turretYawDeg, setTurretYawDeg] = useState(0);
  const [barrelElevDeg, setBarrelElevDeg] = useState(1.5);
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [demoChapterIdx, setDemoChapterIdx] = useState(0);

  const currentScheme = activePaintScheme || equipment.paintSchemes[0];
  const currentEnv = useMemo(
    () => TIGER_ENV_PRESETS.find((e) => e.id === envId) || TIGER_ENV_PRESETS[0],
    [envId]
  );

  // Livery SVG profile previews memoized cleanly
  const liveryThumbs = useMemo(() => {
    const map: Record<string, string> = {};
    equipment.paintSchemes.forEach((s) => {
      map[s.id] = buildTigerLiveryThumbSvg(s.id, s.primaryHex, s.secondaryHex, s.accentHex);
    });
    return map;
  }, [equipment.paintSchemes]);

  // Mutable refs accessed inside render loop cleanly
  const turretYawRef = useRef(0);
  const barrelElevRef = useRef(1.5);
  const demoPlayingRef = useRef(false);
  const userTurretOverrideRef = useRef(false);
  const wireframeRef = useRef(false);
  const selectedCompRef = useRef<string | null>(selectedComponentId);
  const envIdRef = useRef<TigerEnvPresetId>(envId);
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
    selectedCompRef.current = selectedComponentId;
  }, [selectedComponentId]);

  useEffect(() => {
    envIdRef.current = envId;
  }, [envId]);

  useEffect(() => {
    liveryIdRef.current = currentScheme.id;
  }, [currentScheme.id]);

  // Imperative scene handle refs
  const threeRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    renderer: THREE.WebGLRenderer;
    controls: OrbitControls;
    sunLight: THREE.DirectionalLight;
    hemiLight: THREE.HemisphereLight;
    fillLight: THREE.DirectionalLight;
    uniforms: TigerShaderUniforms;
    vehicleRoot: THREE.Group;
    turretRoot: THREE.Group | null;
    mantletRoot: THREE.Group | null;
    wheelsLeft: THREE.Object3D[];
    wheelsRight: THREE.Object3D[];
    sprocketL: THREE.Object3D | null;
    sprocketR: THREE.Object3D | null;
    idlerL: THREE.Object3D | null;
    idlerR: THREE.Object3D | null;
    trackInstL: THREE.InstancedMesh | null;
    trackInstR: THREE.InstancedMesh | null;
    trackCurve: THREE.CatmullRomCurve3;
    trackLength: number;
    decal131Group: THREE.Group | null;
    contactShadow: THREE.Mesh;
    envBuild: TigerEnvironmentBuild | null;
    highlightEntries: HighlightMeshEntry[];
    allMaterials: THREE.MeshStandardMaterial[];
    camAnim: {
      active: boolean;
      fromPos: THREE.Vector3;
      fromTarget: THREE.Vector3;
      toPos: THREE.Vector3;
      toTarget: THREE.Vector3;
      t: number;
    };
    requestRender: () => void;
    isSoftwareGl: boolean;
  } | null>(null);

  const animateCameraTo = useCallback((pos: [number, number, number], target: [number, number, number]) => {
    const st = threeRef.current;
    if (!st) return;
    st.camAnim.active = true;
    st.camAnim.fromPos.copy(st.camera.position);
    st.camAnim.fromTarget.copy(st.controls.target);
    st.camAnim.toPos.set(pos[0], pos[1], pos[2]);
    st.camAnim.toTarget.set(target[0], target[1], target[2]);
    st.camAnim.t = 0;
    st.requestRender();
  }, []);

  const handleSelectCameraPreset = useCallback(
    (preset: CameraPreset) => {
      setActiveView(preset.id);
      const st = threeRef.current;
      const vz = st ? st.vehicleRoot.position.z : 0;
      animateCameraTo(
        [preset.pos[0], preset.pos[1], preset.pos[2] + vz],
        [preset.target[0], preset.target[1], preset.target[2] + vz]
      );
    },
    [animateCameraTo]
  );

  // Sync camera focus when component explorer requests focus
  useEffect(() => {
    if (!focusRequestTick || !selectedComponentId) return;
    const comp = equipment.components.find((c) => c.id === selectedComponentId);
    if (!comp) return;
    const [ax, ay, az] = comp.anchor3D;
    const st = threeRef.current;
    const vz = st ? st.vehicleRoot.position.z : 0;
    const camX = ax >= 0 ? ax + 3.2 : ax - 3.2;
    const camY = Math.max(0.75, ay + 1.15);
    const camZ = az + vz + (az >= 0 ? 2.6 : -2.6);
    animateCameraTo([camX, camY, camZ], [ax, ay, az + vz]);
  }, [focusRequestTick, selectedComponentId, equipment.components, animateCameraTo]);

  // Sync interaction mode (orbit / pan)
  useEffect(() => {
    const st = threeRef.current;
    if (!st) return;
    if (interactionMode === 'pan') {
      st.controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
    } else {
      st.controls.mouseButtons.LEFT = THREE.MOUSE.ROTATE;
    }
  }, [interactionMode]);

  // Sync wireframe toggle across tank materials
  useEffect(() => {
    const st = threeRef.current;
    if (!st) return;
    st.allMaterials.forEach((m) => {
      m.wireframe = wireframe;
    });
    if (st.trackInstL?.material) (st.trackInstL.material as THREE.MeshStandardMaterial).wireframe = wireframe;
    if (st.trackInstR?.material) (st.trackInstR.material as THREE.MeshStandardMaterial).wireframe = wireframe;
    st.requestRender();
  }, [wireframe]);

  // Sync component highlight visual state
  useEffect(() => {
    const st = threeRef.current;
    if (!st) return;
    st.highlightEntries.forEach(({ mesh, baseMat, componentId }) => {
      if (!selectedComponentId) {
        mesh.material = baseMat;
      } else if (componentId === selectedComponentId) {
        const hl = (baseMat as THREE.MeshStandardMaterial).clone();
        hl.emissive = new THREE.Color(0xd97706);
        hl.emissiveIntensity = 0.42;
        mesh.material = hl;
      } else {
        mesh.material = baseMat;
      }
    });
    st.requestRender();
  }, [selectedComponentId]);

  // Sync paint scheme livery & 131 decal visibility
  useEffect(() => {
    const st = threeRef.current;
    if (!st) return;
    st.uniforms.uLiveryIndex.value = tigerLiveryIdToIndex(currentScheme.id);
    if (st.decal131Group) {
      st.decal131Group.visible = currentScheme.id === 'tiger-131-tunisia';
    }
    st.requestRender();
  }, [currentScheme.id]);

  // Sync environment preset (terrain, props, sky, fog, lighting, dust weathering)
  useEffect(() => {
    const st = threeRef.current;
    if (!st) return;
    if (st.envBuild) {
      st.scene.remove(st.envBuild.root);
      st.envBuild.dispose();
    }
    const nextEnv = buildTigerEnvironment(envId, st.isSoftwareGl);
    st.envBuild = nextEnv;
    st.scene.add(nextEnv.root);

    st.scene.background = new THREE.Color(currentEnv.skyHex);
    st.scene.fog = new THREE.Fog(currentEnv.fogHex, currentEnv.fogNear, currentEnv.fogFar);

    st.sunLight.color.set(currentEnv.sunColor);
    st.sunLight.intensity = currentEnv.sunIntensity;
    st.sunLight.position.set(currentEnv.sunPos[0], currentEnv.sunPos[1], currentEnv.sunPos[2]);

    st.hemiLight.color.set(currentEnv.hemiSky);
    st.hemiLight.groundColor.set(currentEnv.hemiGround);
    st.hemiLight.intensity = currentEnv.hemiIntensity;

    st.fillLight.color.set(currentEnv.fillColor);
    st.fillLight.intensity = currentEnv.fillIntensity;

    st.uniforms.uWeathering.value = currentEnv.weatheringFactor;
    st.uniforms.uDustTint.value.set(currentEnv.dustTintHex);
    st.requestRender();
  }, [envId, currentEnv]);

  // Request re-render when turret/barrel sliders move
  useEffect(() => {
    threeRef.current?.requestRender();
  }, [turretYawDeg, barrelElevDeg, demoPlaying]);

  // Demo commentary chapter advancement while playing
  useEffect(() => {
    if (!demoPlaying) return;
    const timer = window.setInterval(() => {
      setDemoChapterIdx((prev) => (prev + 1) % DEMO_COMMENTARY_CHAPTERS.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [demoPlaying]);

  // Main Three.js Scene & GLB Bootstrap
  useEffect(() => {
    const mount = canvasWrapRef.current;
    if (!mount) return;

    const width = Math.max(mount.clientWidth, 320);
    const height = Math.max(mount.clientHeight, 320);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });

    // Software WebGL probe (SwiftShader / llvmpipe guard per threejs skill)
    let isSoftwareGl = false;
    try {
      const gl = renderer.getContext();
      const dbg = gl.getExtension('WEBGL_debug_renderer_info');
      if (dbg) {
        const str = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
        isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(str);
      }
    } catch {
      isSoftwareGl = false;
    }

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(currentEnv.skyHex);
    scene.fog = new THREE.Fog(currentEnv.fogHex, currentEnv.fogNear, currentEnv.fogFar);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.58;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.15, 220);
    camera.position.set(...CAMERA_PRESETS[0].pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.target.set(...CAMERA_PRESETS[0].target);
    controls.minDistance = 2.6;
    controls.maxDistance = 26;
    controls.maxPolarAngle = Math.PI * 0.492; // Stay cleanly above ground datum

    const hemiLight = new THREE.HemisphereLight(
      currentEnv.hemiSky,
      currentEnv.hemiGround,
      currentEnv.hemiIntensity
    );
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(currentEnv.sunColor, currentEnv.sunIntensity);
    sunLight.position.set(currentEnv.sunPos[0], currentEnv.sunPos[1], currentEnv.sunPos[2]);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(isSoftwareGl ? 1024 : 2048, isSoftwareGl ? 1024 : 2048);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 48;
    sunLight.shadow.camera.left = -8;
    sunLight.shadow.camera.right = 8;
    sunLight.shadow.camera.top = 8;
    sunLight.shadow.camera.bottom = -8;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight(currentEnv.fillColor, currentEnv.fillIntensity);
    fillLight.position.set(-12, 8, -10);
    scene.add(fillLight);

    const vehicleRoot = new THREE.Group();
    vehicleRoot.name = 'tiger_vehicle_root';
    scene.add(vehicleRoot);

    const contactShadowGeo = new THREE.PlaneGeometry(5.4, 9.2);
    contactShadowGeo.rotateX(-Math.PI / 2);
    const contactShadowTex = createContactShadowTexture();
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    });
    const contactShadow = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    contactShadow.position.set(0, 0.004, 0.15);
    vehicleRoot.add(contactShadow);

    const uniforms: TigerShaderUniforms = {
      uLiveryIndex: { value: tigerLiveryIdToIndex(liveryIdRef.current) },
      uWeathering: { value: currentEnv.weatheringFactor },
      uDustTint: { value: new THREE.Color(currentEnv.dustTintHex) },
      uVehicleInvMatrix: { value: new THREE.Matrix4() },
    };

    const { bumpMap, roughnessMap } = createTigerArmorSurfaceMaps();
    const decal131Tex = createTiger131DecalTexture();
    const trackCurve = buildClosedTrackCurve();
    const trackLength = trackCurve.getLength();

    const initialEnvBuild = buildTigerEnvironment(envIdRef.current, isSoftwareGl);
    scene.add(initialEnvBuild.root);

    let rafId = 0;
    let renderDirty = true;
    let disposed = false;

    const requestRender = () => {
      renderDirty = true;
    };

    const stObj = {
      scene,
      camera,
      renderer,
      controls,
      sunLight,
      hemiLight,
      fillLight,
      uniforms,
      vehicleRoot,
      turretRoot: null as THREE.Group | null,
      mantletRoot: null as THREE.Group | null,
      wheelsLeft: [] as THREE.Object3D[],
      wheelsRight: [] as THREE.Object3D[],
      sprocketL: null as THREE.Object3D | null,
      sprocketR: null as THREE.Object3D | null,
      idlerL: null as THREE.Object3D | null,
      idlerR: null as THREE.Object3D | null,
      trackInstL: null as THREE.InstancedMesh | null,
      trackInstR: null as THREE.InstancedMesh | null,
      trackCurve,
      trackLength,
      decal131Group: null as THREE.Group | null,
      contactShadow,
      envBuild: initialEnvBuild as TigerEnvironmentBuild | null,
      highlightEntries: [] as HighlightMeshEntry[],
      allMaterials: [] as THREE.MeshStandardMaterial[],
      camAnim: {
        active: false,
        fromPos: new THREE.Vector3(),
        fromTarget: new THREE.Vector3(),
        toPos: new THREE.Vector3(),
        toTarget: new THREE.Vector3(),
        t: 0,
      },
      requestRender,
      isSoftwareGl,
    };
    threeRef.current = stObj;

    // Position 92 individual track links smoothly along closed perimeter curve
    const dummy = new THREE.Object3D();
    const pt = new THREE.Vector3();
    const tan = new THREE.Vector3();
    const up = new THREE.Vector3();
    const rotMat = new THREE.Matrix4();
    const rightAxis = new THREE.Vector3(1, 0, 0);

    const updateTrackChain = (inst: THREE.InstancedMesh | null, xOffset: number, phaseOffset: number) => {
      if (!inst) return;
      const count = inst.count;
      for (let i = 0; i < count; i++) {
        const u = ((i / count + phaseOffset) % 1 + 1) % 1;
        trackCurve.getPointAt(u, pt);
        trackCurve.getTangentAt(u, tan);
        tan.normalize();
        up.crossVectors(tan, rightAxis).normalize();
        // Basis: X = rightAxis, Y = up (guide horn inward toward wheels), Z = tan (along track)
        rotMat.makeBasis(rightAxis, up, tan);
        dummy.position.set(xOffset, pt.y, pt.z);
        dummy.quaternion.setFromRotationMatrix(rotMat);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
    };

    // Load Tiger I GLB
    const loader = new GLTFLoader();
    loader.load(
      '/models/tanks/tiger-1.glb',
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;

        const matCache = new Map<string, THREE.MeshStandardMaterial>();
        const getPatchedMaterial = (orig: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial => {
          const key = orig.name || 'default';
          if (matCache.has(key)) return matCache.get(key)!;

          const m = orig.clone();
          m.wireframe = wireframeRef.current;

          if (key === 'tiger_armor_hull' || key === 'tiger_armor_turret' || key === 'tiger_armor_mantlet') {
            m.bumpMap = bumpMap;
            m.bumpScale = 0.015;
            m.roughnessMap = roughnessMap;
            m.roughness = 0.72;
            m.metalness = 0.24;
            patchTigerArmorShader(m, uniforms, 'armor');
          } else if (key === 'tiger_wheel_steel') {
            m.bumpMap = bumpMap;
            m.bumpScale = 0.01;
            m.roughness = 0.68;
            m.metalness = 0.28;
            patchTigerArmorShader(m, uniforms, 'wheel');
          } else if (key === 'tiger_gun_barrel') {
            m.roughness = 0.44;
            m.metalness = 0.56;
            patchTigerArmorShader(m, uniforms, 'barrel');
          } else if (key === 'tiger_track_steel') {
            m.roughness = 0.52;
            m.metalness = 0.78;
            patchTigerArmorShader(m, uniforms, 'track');
          } else if (key === 'tiger_glass') {
            m.color.setHex(0x1f3a47);
            m.roughness = 0.14;
            m.metalness = 0.22;
          }

          matCache.set(key, m);
          stObj.allMaterials.push(m);
          return m;
        };

        let trackMasterObj: THREE.Object3D | null = null;
        model.traverse((obj) => {
          if (obj.name === 'turret_root') stObj.turretRoot = obj as THREE.Group;
          if (obj.name === 'gun_mantlet_root') stObj.mantletRoot = obj as THREE.Group;
          if (obj.name === 'sprocket_L') stObj.sprocketL = obj;
          if (obj.name === 'sprocket_R') stObj.sprocketR = obj;
          if (obj.name === 'idler_L') stObj.idlerL = obj;
          if (obj.name === 'idler_R') stObj.idlerR = obj;
          if (obj.name.startsWith('wheel_L_')) stObj.wheelsLeft.push(obj);
          if (obj.name.startsWith('wheel_R_')) stObj.wheelsRight.push(obj);
          if (obj.name === 'track_link_master') trackMasterObj = obj;

          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            const origMat = mesh.material as THREE.MeshStandardMaterial;
            const patched = getPatchedMaterial(origMat);
            mesh.material = patched;

            const compId = resolveComponentIdFromObject(mesh);
            if (compId) {
              mesh.userData.componentId = compId;
              stObj.highlightEntries.push({ mesh, componentId: compId, baseMat: patched });
            }
          }
        });

        // Build 131 turret numeral decals (visible only on Tiger 131 scheme)
        if (stObj.turretRoot) {
          const decalGroup = new THREE.Group();
          decalGroup.name = 'decal_131_group';
          decalGroup.visible = liveryIdRef.current === 'tiger-131-tunisia';

          const decalGeo = new THREE.PlaneGeometry(0.42, 0.21);
          const decalMat = new THREE.MeshStandardMaterial({
            map: decal131Tex,
            transparent: true,
            alphaTest: 0.08,
            roughness: 0.72,
            metalness: 0.1,
            polygonOffset: true,
            polygonOffsetFactor: -2,
          });
          const leftDecal = new THREE.Mesh(decalGeo, decalMat);
          leftDecal.position.set(1.135, 0.46, 0.62);
          leftDecal.rotation.y = Math.PI * 0.455;

          const rightDecal = new THREE.Mesh(decalGeo, decalMat);
          rightDecal.position.set(-1.135, 0.46, 0.62);
          rightDecal.rotation.y = -Math.PI * 0.455;

          decalGroup.add(leftDecal, rightDecal);
          stObj.turretRoot.add(decalGroup);
          stObj.decal131Group = decalGroup;
        }

        // Convert master track link template into 92 articulated instances per side
        if (trackMasterObj) {
          (trackMasterObj as THREE.Object3D).visible = false;
          const mergedLinkGeo = mergeTrackMasterGeometry(trackMasterObj);
          if (mergedLinkGeo) {
            const trackMat = new THREE.MeshStandardMaterial({
              color: 0x3b3834,
              roughness: 0.54,
              metalness: 0.78,
              wireframe: wireframeRef.current,
            });
            patchTigerArmorShader(trackMat, uniforms, 'track');
            stObj.allMaterials.push(trackMat);

            const linkCount = 92;
            const instL = new THREE.InstancedMesh(mergedLinkGeo, trackMat, linkCount);
            const instR = new THREE.InstancedMesh(mergedLinkGeo, trackMat, linkCount);
            instL.name = 'track_instanced_L';
            instR.name = 'track_instanced_R';
            instL.castShadow = true;
            instL.receiveShadow = true;
            instR.castShadow = true;
            instR.receiveShadow = true;
            instL.userData.componentId = 'tiger-tracks';
            instR.userData.componentId = 'tiger-tracks';

            vehicleRoot.add(instL, instR);
            stObj.trackInstL = instL;
            stObj.trackInstR = instR;

            updateTrackChain(instL, 1.41, 0);
            updateTrackChain(instR, -1.41, 0);
          }
        }

        vehicleRoot.add(model);
        setLoadState('ready');
        requestRender();
      },
      undefined,
      (err) => {
        console.error('Failed to load Tiger I GLB:', err);
        if (!disposed) setLoadState('error');
      }
    );

    // Raycast click picking for component inspection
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
      const hits = raycaster.intersectObjects(vehicleRoot.children, true);
      for (const hit of hits) {
        if (!hit.object.visible) continue;
        const compId = resolveComponentIdFromObject(hit.object);
        if (compId) {
          onSelectComponent(compId, false);
          return;
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    controls.addEventListener('change', requestRender);

    // Resize observer
    const ro = new ResizeObserver(() => {
      if (!mount || disposed) return;
      const w = Math.max(mount.clientWidth, 300);
      const h = Math.max(mount.clientHeight, 300);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    ro.observe(mount);

    // Render loop
    let lastTime = performance.now();
    let lastSoftRender = 0;
    let demoClock = 0;
    let prevTankZ = 0;
    let trackTravelAccum = 0;

    const tick = (now: number) => {
      if (disposed) return;
      rafId = window.requestAnimationFrame(tick);

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      let active = renderDirty;

      // Camera smooth preset transition (instant snap on software GL so screenshots never stall)
      if (stObj.camAnim.active) {
        if (isSoftwareGl) {
          camera.position.copy(stObj.camAnim.toPos);
          controls.target.copy(stObj.camAnim.toTarget);
          stObj.camAnim.active = false;
        } else {
          stObj.camAnim.t = Math.min(1, stObj.camAnim.t + dt * 2.6);
          const s = stObj.camAnim.t * stObj.camAnim.t * (3 - 2 * stObj.camAnim.t);
          camera.position.lerpVectors(stObj.camAnim.fromPos, stObj.camAnim.toPos, s);
          controls.target.lerpVectors(stObj.camAnim.fromTarget, stObj.camAnim.toTarget, s);
          if (stObj.camAnim.t >= 1) stObj.camAnim.active = false;
        }
        active = true;
      }

      // Historical Demonstration Mode (non-operational movement + track/wheel kinematics + turret sweep)
      if (demoPlayingRef.current) {
        if (isSoftwareGl && !renderDirty && now - lastSoftRender < 120) {
          return;
        }
        demoClock += isSoftwareGl ? 0.12 : dt;
        // Smooth forward/reverse travel along Z in [-2.6, +2.6] m
        const targetZ = Math.sin(demoClock * 0.42) * 2.6;
        const dz = targetZ - prevTankZ;
        prevTankZ = targetZ;

        vehicleRoot.position.z = targetZ;
        // Subtle hull suspension pitch reaction proportional to acceleration
        vehicleRoot.rotation.x = Math.cos(demoClock * 0.42) * -0.008;

        trackTravelAccum += dz;
        const phase = trackTravelAccum / trackLength;
        updateTrackChain(stObj.trackInstL, 1.41, phase);
        updateTrackChain(stObj.trackInstR, -1.41, phase);

        // Synchronized wheel, sprocket & idler angular rotation (+X rotation rolls top forward!)
        const wheelAngle = trackTravelAccum / 0.4;
        const sprocketAngle = trackTravelAccum / 0.365;
        const idlerAngle = trackTravelAccum / 0.345;
        stObj.wheelsLeft.forEach((w) => {
          w.rotation.x = wheelAngle;
        });
        stObj.wheelsRight.forEach((w) => {
          w.rotation.x = wheelAngle;
        });
        if (stObj.sprocketL) stObj.sprocketL.rotation.x = sprocketAngle;
        if (stObj.sprocketR) stObj.sprocketR.rotation.x = sprocketAngle;
        if (stObj.idlerL) stObj.idlerL.rotation.x = idlerAngle;
        if (stObj.idlerR) stObj.idlerR.rotation.x = idlerAngle;

        if (!userTurretOverrideRef.current && stObj.turretRoot) {
          const sweepDeg = Math.sin(demoClock * 0.32) * 20;
          stObj.turretRoot.rotation.y = THREE.MathUtils.degToRad(sweepDeg);
        }
        active = true;
      }

      // Apply manual Turret Azimuth & Barrel Elevation inspection angles
      if (stObj.turretRoot && (!demoPlayingRef.current || userTurretOverrideRef.current)) {
        const targetYaw = THREE.MathUtils.degToRad(turretYawRef.current);
        if (Math.abs(stObj.turretRoot.rotation.y - targetYaw) > 0.0005) {
          stObj.turretRoot.rotation.y = isSoftwareGl
            ? targetYaw
            : THREE.MathUtils.lerp(stObj.turretRoot.rotation.y, targetYaw, Math.min(1, dt * 10));
          active = true;
        }
      }
      if (stObj.mantletRoot) {
        // Negative X rotation lifts +Z barrel upward!
        const targetPitch = -THREE.MathUtils.degToRad(barrelElevRef.current);
        if (Math.abs(stObj.mantletRoot.rotation.x - targetPitch) > 0.0005) {
          stObj.mantletRoot.rotation.x = isSoftwareGl
            ? targetPitch
            : THREE.MathUtils.lerp(stObj.mantletRoot.rotation.x, targetPitch, Math.min(1, dt * 10));
          active = true;
        }
      }

      if (controls.update()) active = true;

      if (active) {
        vehicleRoot.updateMatrixWorld(true);
        uniforms.uVehicleInvMatrix.value.copy(vehicleRoot.matrixWorld).invert();
        renderer.render(scene, camera);
        renderDirty = false;
        lastSoftRender = now;
      }
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      envTarget.dispose();
      pmrem.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
      decal131Tex.dispose();
      contactShadowTex.dispose();
      contactShadowGeo.dispose();
      contactShadowMat.dispose();
      stObj.envBuild?.dispose();
      stObj.allMaterials.forEach((m) => m.dispose());
      renderer.dispose();
    };
  }, []);

  const handleToggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Ignore browser fullscreen denial inside iframe
    }
  };

  const handleZoomStep = (factor: number) => {
    const st = threeRef.current;
    if (!st) return;
    const dir = st.camera.position.clone().sub(st.controls.target);
    const len = THREE.MathUtils.clamp(dir.length() * factor, st.controls.minDistance, st.controls.maxDistance);
    dir.setLength(len);
    st.camera.position.copy(st.controls.target).add(dir);
    st.requestRender();
  };

  const handleResetView = () => {
    userTurretOverrideRef.current = false;
    setTurretYawDeg(0);
    setBarrelElevDeg(1.5);
    setDemoPlaying(false);
    if (threeRef.current) {
      threeRef.current.vehicleRoot.position.z = 0;
      threeRef.current.vehicleRoot.rotation.x = 0;
    }
    handleSelectCameraPreset(CAMERA_PRESETS[0]);
  };

  const activeChapter = DEMO_COMMENTARY_CHAPTERS[demoChapterIdx];
  const isReconstructionScheme = currentScheme.id !== 'tiger-131-tunisia';

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative w-full h-[540px] sm:h-[600px] rounded-2xl overflow-hidden border select-none',
        isDarkTheme ? 'border-slate-800 bg-slate-950' : 'border-amber-900/40 bg-[#18130d]'
      )}
    >
      {/* WebGL Canvas Container */}
      <div ref={canvasWrapRef} className="absolute inset-0 w-full h-full" />

      {/* Loading / Error State */}
      {loadState === 'loading' && (
        <div
          className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none"
          style={{ backgroundColor: 'rgba(10, 14, 22, 0.72)' }}
        >
          <div className="px-4 py-2.5 rounded-xl border border-amber-500/40 text-amber-200 text-xs font-mono tracking-wider uppercase">
            Assembling Tiger I Ausf. E Geometry &amp; 725 mm Tracks…
          </div>
        </div>
      )}

      {loadState === 'error' && (
        <div
          className="absolute inset-0 flex items-center justify-center z-20"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.88)' }}
        >
          <div className="px-5 py-4 rounded-xl border border-rose-500/50 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle size={16} /> Unable to load Tiger I 3D archive model.
          </div>
        </div>
      )}

      {/* Top Compact Toolbar */}
      {showHud && (
        <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          {/* Environment Switcher */}
          <div
            className="flex flex-wrap items-center gap-1 p-1 rounded-xl border border-white/15 pointer-events-auto"
            style={{ backgroundColor: 'rgba(10, 14, 22, 0.84)' }}
          >
            <span className="px-2 text-[10px] font-mono uppercase tracking-wider text-amber-300/90 flex items-center gap-1 whitespace-nowrap shrink-0">
              <Compass size={11} /> Theatre
            </span>
            {TIGER_ENV_PRESETS.map((env) => (
              <button
                key={env.id}
                type="button"
                onClick={() => setEnvId(env.id)}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                  envId === env.id
                    ? 'bg-amber-500 text-stone-950 font-bold'
                    : 'text-slate-200 hover:bg-white/10'
                )}
              >
                {env.shortLabel}
              </button>
            ))}
          </div>

          {/* Right Utility Controls */}
          <div
            className="flex items-center gap-1 p-1 rounded-xl border border-white/15 pointer-events-auto"
            style={{ backgroundColor: 'rgba(10, 14, 22, 0.84)' }}
          >
            <button
              type="button"
              onClick={() => setInteractionMode((m) => (m === 'orbit' ? 'pan' : 'orbit'))}
              title={interactionMode === 'orbit' ? 'Orbit Mode' : 'Pan Mode'}
              className={cn(
                'px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer',
                interactionMode === 'pan' ? 'bg-sky-500 text-slate-950 font-bold' : 'text-slate-200 hover:bg-white/10'
              )}
            >
              {interactionMode === 'orbit' ? <Move3D size={13} /> : <Hand size={13} />}
              {interactionMode === 'orbit' ? 'Orbit' : 'Pan'}
            </button>
            <button
              type="button"
              onClick={() => handleZoomStep(0.82)}
              title="Zoom In"
              className="p-1.5 rounded-lg text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <ZoomIn size={13} />
            </button>
            <button
              type="button"
              onClick={() => handleZoomStep(1.22)}
              title="Zoom Out"
              className="p-1.5 rounded-lg text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <ZoomOut size={13} />
            </button>
            <button
              type="button"
              onClick={() => setWireframe((w) => !w)}
              title="Toggle Mesh Wireframe"
              className={cn(
                'px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer',
                wireframe ? 'bg-amber-500 text-stone-950 font-bold' : 'text-slate-200 hover:bg-white/10'
              )}
            >
              <Grid size={12} /> Wire
            </button>
            <button
              type="button"
              onClick={handleResetView}
              title="Reset Camera & Turret"
              className="p-1.5 rounded-lg text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <RotateCcw size={13} />
            </button>
            <button
              type="button"
              onClick={handleToggleFullscreen}
              title="Toggle Fullscreen"
              className="p-1.5 rounded-lg text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
            </button>
            <button
              type="button"
              onClick={() => setShowHud(false)}
              title="Hide Controls"
              className="p-1.5 rounded-lg text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <EyeOff size={13} />
            </button>
          </div>
        </div>
      )}

      {!showHud && (
        <button
          type="button"
          onClick={() => setShowHud(true)}
          className="absolute top-3 right-3 z-10 px-2.5 py-1.5 rounded-lg border border-white/20 text-slate-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          style={{ backgroundColor: 'rgba(10, 14, 22, 0.82)' }}
        >
          <Eye size={13} /> Show Exhibit Controls
        </button>
      )}

      {/* Bottom Interactive Dock: Camera Presets + Turret Inspection + Demo Mode + Livery Selector */}
      {showHud && (
        <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-col gap-2 pointer-events-none">
          {/* Expandable Historical Livery Selector Tray */}
          {showLiveryDrawer && (
            <div
              className="p-3 rounded-xl border border-white/15 pointer-events-auto space-y-2.5 max-h-[235px] overflow-y-auto"
              style={{ backgroundColor: 'rgba(10, 14, 22, 0.94)' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <Palette size={13} /> Historical Finish &amp; Camouflage Archive
                  </h4>
                  <p className="text-[11px] text-slate-300">
                    Active: <span className="font-semibold text-white">{currentScheme.name}</span> —{' '}
                    <span className="text-amber-200/90">
                      {isReconstructionScheme ? '[Reconstructed General Pattern]' : '[Verified Preserved Specimen: Bovington Tiger 131]'}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowLiveryDrawer(false)}
                  className="px-2.5 py-1 rounded-lg border border-white/15 text-[11px] text-slate-200 hover:bg-white/10 cursor-pointer"
                >
                  Close
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {equipment.paintSchemes.map((scheme) => {
                  const selected = scheme.id === currentScheme.id;
                  return (
                    <button
                      key={scheme.id}
                      type="button"
                      onClick={() => onSelectPaintScheme && onSelectPaintScheme(scheme)}
                      className={cn(
                        'p-2 rounded-lg border text-left transition-colors flex items-start gap-2.5 cursor-pointer',
                        selected
                          ? 'border-amber-400 bg-amber-500/15'
                          : 'border-white/10 bg-white/[0.03] hover:border-white/30'
                      )}
                    >
                      <img
                        src={liveryThumbs[scheme.id]}
                        alt={`${scheme.name} Tiger I profile preview`}
                        className="w-24 h-11 rounded object-cover shrink-0 border border-white/10"
                      />
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-slate-100 leading-tight truncate">
                          {scheme.name}
                        </div>
                        <div className="text-[10px] font-mono text-amber-300/90 mt-0.5">{scheme.theatre}</div>
                        <div className="text-[10px] text-slate-400 line-clamp-2 mt-0.5 leading-snug">
                          {scheme.notes}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Live Historical Demonstration Commentary Banner (when Demo Mode active) */}
          {demoPlaying && (
            <div
              className="px-3.5 py-2 rounded-xl border border-amber-500/35 pointer-events-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              style={{ backgroundColor: 'rgba(10, 14, 22, 0.90)' }}
            >
              <div className="min-w-0">
                <div className="text-[10px] font-mono uppercase tracking-wider text-amber-300 font-bold">
                  Historical Engineering Demonstration · {currentEnv.terrainSurfaceLabel}
                </div>
                <div className="text-xs font-semibold text-white mt-0.5">{activeChapter.title}</div>
                <p className="text-[11px] text-slate-300 leading-snug mt-0.5">{activeChapter.detail}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {DEMO_COMMENTARY_CHAPTERS.map((ch, idx) => (
                  <button
                    key={ch.title}
                    type="button"
                    onClick={() => setDemoChapterIdx(idx)}
                    className={cn(
                      'w-5 h-5 rounded text-[10px] font-mono font-bold cursor-pointer',
                      idx === demoChapterIdx
                        ? 'bg-amber-500 text-stone-950'
                        : 'bg-white/10 text-slate-300 hover:bg-white/20'
                    )}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Main Compact Bottom Controls Bar */}
          <div
            className="px-3 py-2 rounded-xl border border-white/15 pointer-events-auto flex flex-wrap items-center justify-between gap-2.5"
            style={{ backgroundColor: 'rgba(10, 14, 22, 0.88)' }}
          >
            {/* Camera Angle Presets */}
            <div className="flex flex-wrap items-center gap-1">
              {CAMERA_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectCameraPreset(preset)}
                  className={cn(
                    'px-2 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer',
                    activeView === preset.id
                      ? 'bg-amber-500 text-stone-950 font-bold'
                      : 'text-slate-200 hover:bg-white/10'
                  )}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {/* Turret Inspection + Demo Play + Livery Drawer Toggle */}
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-[11px] font-mono text-slate-200 whitespace-nowrap shrink-0">
                <SlidersHorizontal size={12} className="text-amber-300" />
                <span>Turret {turretYawDeg > 0 ? `+${turretYawDeg}` : turretYawDeg}°</span>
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

              <label className="hidden md:flex items-center gap-1.5 text-[11px] font-mono text-slate-300 whitespace-nowrap shrink-0">
                <span>Elev {barrelElevDeg > 0 ? `+${barrelElevDeg}` : barrelElevDeg}°</span>
                <input
                  type="range"
                  min={-6}
                  max={12}
                  step={0.5}
                  value={barrelElevDeg}
                  aria-label="Barrel elevation inspection angle"
                  onChange={(e) => setBarrelElevDeg(Number(e.target.value))}
                  className="w-16 accent-amber-500 cursor-pointer"
                />
              </label>

              <button
                type="button"
                onClick={() => setDemoPlaying((p) => !p)}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer border transition-colors',
                  demoPlaying
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                    : 'bg-amber-500/15 border-amber-400/60 text-amber-200 hover:bg-amber-500/25'
                )}
              >
                {demoPlaying ? <Pause size={12} /> : <Play size={12} />}
                {demoPlaying ? 'Pause Demo' : 'Track & Drive Demo'}
              </button>

              <button
                type="button"
                onClick={() => setShowLiveryDrawer((s) => !s)}
                className={cn(
                  'px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer border transition-colors',
                  showLiveryDrawer
                    ? 'bg-amber-500 text-stone-950 border-amber-300'
                    : 'border-white/20 text-slate-100 hover:border-amber-400/70'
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
