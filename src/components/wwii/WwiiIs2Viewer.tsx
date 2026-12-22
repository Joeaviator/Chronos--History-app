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
  Is2ShaderUniforms,
  buildIs2LiveryThumbSvg,
  createIs2ArmorSurfaceMaps,
  is2LiveryIdToIndex,
  isPostWarIs2Scheme,
  patchIs2ArmorShader,
} from './is2Detail';
import {
  IS2_ENV_PRESETS,
  Is2EnvPresetId,
  Is2EnvironmentBuild,
  buildIs2Environment,
  sampleIs2Terrain,
} from './is2Environment';

THREE.Cache.enabled = true;

export interface WwiiIs2ViewerProps {
  equipment: WwiiEquipment;
  selectedComponentId: string | null;
  onSelectComponent: (componentId: string | null, focusCamera?: boolean) => void;
  activePaintScheme?: WwiiPaintScheme;
  onSelectPaintScheme?: (scheme: WwiiPaintScheme) => void;
  focusRequestTick: number;
  isDarkTheme: boolean;
}

type Is2CameraViewId =
  | 'showcase'
  | 'front'
  | 'left'
  | 'right'
  | 'rear'
  | 'turret-cupola'
  | 'running-gear';

interface CameraPreset {
  id: Is2CameraViewId;
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
}

const CAMERA_PRESETS: CameraPreset[] = [
  { id: 'showcase', label: '3/4 Exhibit', pos: [8.8, 3.25, 9.2], target: [0, 1.25, 0.45] },
  { id: 'front', label: 'Front 120mm Glacis', pos: [0.35, 1.75, 9.2], target: [0, 1.20, 0.65] },
  { id: 'left', label: 'Left Profile', pos: [10.8, 1.85, 0.35], target: [0, 1.20, 0.35] },
  { id: 'right', label: 'Right Fuel Drums', pos: [-10.8, 1.85, 0.35], target: [0, 1.20, 0.35] },
  { id: 'rear', label: 'Rear Engine Deck', pos: [-1.4, 3.4, -7.8], target: [0, 1.25, -0.8] },
  { id: 'turret-cupola', label: 'Turret & 122mm', pos: [3.8, 3.65, 2.55], target: [0, 1.95, 0.40] },
  { id: 'running-gear', label: 'Torsion-Bar Gear', pos: [4.6, 0.72, 1.65], target: [1.24, 0.46, 0.05] },
];

const DEMO_COMMENTARY_CHAPTERS = [
  {
    title: 'Six Torsion-Bar Road Wheels & Three Return Rollers',
    detail:
      'Six pairs of all-steel dished road wheels per side articulate independently on heavy transverse torsion bars, balancing 46 tonnes over craters and frost heaves.',
  },
  {
    title: '650 mm Manganese-Steel Tracks & Rear Drive Sprockets',
    detail:
      'Wide 650 mm cast manganese-steel shoes circulate between raised front tension idlers, three upper return rollers, and 14-tooth rear final-drive sprockets.',
  },
  {
    title: '120 mm Model 1944 Sloped Glacis & Cast Cheek Shoulders',
    detail:
      'Replacing the earlier stepped hull nose, the continuous 60° 120 mm glacis plate and centered driver direct-vision visor sharply increased frontal deflection against 88 mm fire.',
  },
  {
    title: 'Pear-Shaped Cast Turret & 122 mm D-25T Breakthrough Gun',
    detail:
      'The rounded cast turret mounted the long-barrelled 122 mm D-25T with a signature double-baffle muzzle brake and a roof-mounted 12.7 mm DShK anti-aircraft gun.',
  },
];

const TRACK_COUNT = 92;

/**
 * Closed centerline wrapping IS-2 road wheels (y=0.34, r=0.275), raised front idler (z=2.86, y=0.68, r=0.31),
 * 3 upper return rollers (y=0.895, r=0.112), and rear toothed sprocket (z=-2.86, y=0.68, r=0.32).
 */
function buildIs2TrackCurve(): THREE.CatmullRomCurve3 {
  const pts = [
    // Bottom ground-contact tangent run (grousers touch y=0.000, shoe center y=0.039)
    new THREE.Vector3(0, 0.039, -1.85),
    new THREE.Vector3(0, 0.039, -1.11),
    new THREE.Vector3(0, 0.039, -0.37),
    new THREE.Vector3(0, 0.039, 0.37),
    new THREE.Vector3(0, 0.039, 1.11),
    new THREE.Vector3(0, 0.039, 1.85),
    // Front climb up around raised Front Tension Idler (z=+2.86, y=0.68, r=0.31)
    new THREE.Vector3(0, 0.14, 2.24),
    new THREE.Vector3(0, 0.44, 2.98),
    new THREE.Vector3(0, 0.68, 3.195),
    new THREE.Vector3(0, 0.92, 3.06),
    new THREE.Vector3(0, 1.015, 2.80),
    // Top return run resting across 3 Upper Return Rollers (top y=1.007, under fender bottom y=1.074)
    new THREE.Vector3(0, 1.028, 1.95),
    new THREE.Vector3(0, 1.030, 1.25),
    new THREE.Vector3(0, 1.030, 0.0),
    new THREE.Vector3(0, 1.030, -1.25),
    new THREE.Vector3(0, 1.028, -1.95),
    // Rear wrap around Rear Toothed Drive Sprocket (z=-2.86, y=0.68, r=0.32)
    new THREE.Vector3(0, 1.015, -2.80),
    new THREE.Vector3(0, 0.92, -3.08),
    new THREE.Vector3(0, 0.68, -3.20),
    new THREE.Vector3(0, 0.42, -3.06),
    new THREE.Vector3(0, 0.14, -2.35),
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

function resolveIs2ComponentId(obj: THREE.Object3D | null): string | null {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (cur.userData?.componentId) return cur.userData.componentId as string;
    const n = cur.name || '';
    if (
      n === 'mantlet_root' ||
      n.startsWith('gun_122_') ||
      n.startsWith('brake_') ||
      n === 'gun_mantlet' ||
      n === 'mantlet_face_plate' ||
      n === 'coax_mg_barrel'
    ) {
      return 'is2-122mm';
    }
    if (
      n === 'turret_cupola_hatches' ||
      n.startsWith('cupola_') ||
      n.startsWith('loader_hatch') ||
      n.startsWith('ventilator_dome') ||
      n === 'whip_antenna' ||
      n === 'dshk_aa_mount' ||
      n.startsWith('dshk_')
    ) {
      return 'is2-cupola';
    }
    if (
      n === 'turret_root' ||
      n === 'turret_shell' ||
      n === 'turret_ring_collar' ||
      n.startsWith('turret_grab_rail') ||
      n.startsWith('turret_lift_hook') ||
      n === 'turret_rear_dt_mg' ||
      n.startsWith('rear_mg_')
    ) {
      return 'is2-turret';
    }
    if (
      n === 'hull_glacis_visor' ||
      n.startsWith('glacis_') ||
      n === 'driver_visor_hood' ||
      n.startsWith('driver_') ||
      n.startsWith('front_tow_') ||
      n === 'front_headlamp_assembly' ||
      n.startsWith('headlamp_')
    ) {
      return 'is2-glacis';
    }
    if (
      n.startsWith('bogie_unit_') ||
      n.startsWith('swing_arm_') ||
      n.startsWith('torsion_pivot_') ||
      n.startsWith('wheel_') ||
      n.startsWith('return_roller_') ||
      n.startsWith('roller_') ||
      n.startsWith('idler_') ||
      n.startsWith('sprocket_')
    ) {
      return 'is2-wheels';
    }
    if (n.startsWith('track_') || n.startsWith('spare_glacis_track')) return 'is2-tracks';
    if (
      n === 'hull_engine_deck' ||
      n.startsWith('engine_') ||
      n.startsWith('fan_hatch') ||
      n.startsWith('rear_transmission') ||
      n.startsWith('rear_armoured') ||
      n.startsWith('exhaust_') ||
      n.startsWith('rear_tow_')
    ) {
      return 'is2-engine';
    }
    if (
      n === 'hull_group' ||
      n === 'hull_lower_tub' ||
      n.startsWith('hull_sponson') ||
      n === 'hull_fittings_group' ||
      n.startsWith('fender_') ||
      n.startsWith('fuel_drum_') ||
      n.startsWith('drum_') ||
      n === 'right_stowage_box' ||
      n === 'unditching_timber_beam' ||
      n === 'tow_cable_left'
    ) {
      return 'is2-hull';
    }
    cur = cur.parent;
  }
  return null;
}

interface Is2BogieEntry {
  unit: THREE.Object3D;
  wheel: THREE.Object3D;
  restY: number;
  zOffset: number;
  sideSign: number;
}

interface HighlightMeshEntry {
  mesh: THREE.Mesh;
  componentId: string;
  baseMat: THREE.Material;
}

export const WwiiIs2Viewer: React.FC<WwiiIs2ViewerProps> = ({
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

  const [envId, setEnvId] = useState<Is2EnvPresetId>('museum');
  const [activeView, setActiveView] = useState<Is2CameraViewId>('showcase');
  const [interactionMode, setInteractionMode] = useState<'orbit' | 'pan'>('orbit');
  const [wireframe, setWireframe] = useState(false);
  const [showLiveryDrawer, setShowLiveryDrawer] = useState(false);
  const [showHud, setShowHud] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');

  // Non-operational mechanical turret & 122 mm gun inspection angles
  const [turretYawDeg, setTurretYawDeg] = useState(0);
  const [barrelElevDeg, setBarrelElevDeg] = useState(2);
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [demoChapterIdx, setDemoChapterIdx] = useState(0);

  const currentScheme = activePaintScheme || equipment.paintSchemes[0];
  const currentEnv = useMemo(
    () => IS2_ENV_PRESETS.find((e) => e.id === envId) || IS2_ENV_PRESETS[0],
    [envId]
  );

  // Separate WWII schemes vs. Post-War service finishes cleanly
  const { wwiiSchemes, postWarSchemes } = useMemo(() => {
    const wwii: WwiiPaintScheme[] = [];
    const postWar: WwiiPaintScheme[] = [];
    equipment.paintSchemes.forEach((s) => {
      if (isPostWarIs2Scheme(s.id)) postWar.push(s);
      else wwii.push(s);
    });
    return { wwiiSchemes: wwii, postWarSchemes: postWar };
  }, [equipment.paintSchemes]);

  const liveryThumbs = useMemo(() => {
    const map: Record<string, string> = {};
    equipment.paintSchemes.forEach((s) => {
      map[s.id] = buildIs2LiveryThumbSvg(s.id, s.primaryHex, s.secondaryHex, s.accentHex);
    });
    return map;
  }, [equipment.paintSchemes]);

  const turretYawRef = useRef(0);
  const barrelElevRef = useRef(2);
  const demoPlayingRef = useRef(false);
  const userTurretOverrideRef = useRef(false);
  const wireframeRef = useRef(false);
  const envIdRef = useRef<Is2EnvPresetId>(envId);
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
    uniforms: Is2ShaderUniforms;
    vehicleRoot: THREE.Group;
    hullGroup: THREE.Group | null;
    turretRoot: THREE.Group | null;
    mantletRoot: THREE.Group | null;
    bogies: Is2BogieEntry[];
    returnRollers: THREE.Object3D[];
    sprocketL: THREE.Object3D | null;
    sprocketR: THREE.Object3D | null;
    idlerL: THREE.Object3D | null;
    idlerR: THREE.Object3D | null;
    trackInstL: THREE.InstancedMesh | null;
    trackInstR: THREE.InstancedMesh | null;
    trackCurve: THREE.CatmullRomCurve3;
    trackLength: number;
    groundDist: number;
    trackPhase: number;
    envBuild: Is2EnvironmentBuild | null;
    highlightEntries: HighlightMeshEntry[];
    clonedHighlightMats: THREE.Material[];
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
    maxAniso: number;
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
      animateCameraTo(preset.pos, preset.target);
    },
    [animateCameraTo]
  );

  useEffect(() => {
    if (!focusRequestTick || !selectedComponentId) return;
    const comp = equipment.components.find((c) => c.id === selectedComponentId);
    if (!comp) return;
    const [ax, ay, az] = comp.anchor3D;
    const camX = ax >= 0 ? ax + 3.2 : ax - 3.2;
    const camY = Math.max(0.8, ay + 1.15);
    const camZ = az + (az >= 0 ? 2.6 : -2.6);
    animateCameraTo([camX, camY, camZ], [ax, ay, az]);
  }, [focusRequestTick, selectedComponentId, equipment.components, animateCameraTo]);

  useEffect(() => {
    const st = threeRef.current;
    if (!st) return;
    st.controls.mouseButtons.LEFT = interactionMode === 'pan' ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
  }, [interactionMode]);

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

  useEffect(() => {
    const st = threeRef.current;
    if (!st) return;

    // Dispose previously cloned highlight materials
    st.clonedHighlightMats.forEach((m) => m.dispose());
    st.clonedHighlightMats = [];

    st.highlightEntries.forEach(({ mesh, baseMat, componentId }) => {
      if (!selectedComponentId || componentId !== selectedComponentId) {
        mesh.material = baseMat;
      } else {
        const hl = (baseMat as THREE.MeshStandardMaterial).clone();
        hl.emissive = new THREE.Color(0xd97706);
        hl.emissiveIntensity = 0.42;
        hl.wireframe = wireframeRef.current;
        mesh.material = hl;
        st.clonedHighlightMats.push(hl);
      }
    });
    st.requestRender();
  }, [selectedComponentId]);

  useEffect(() => {
    const st = threeRef.current;
    if (!st) return;
    st.uniforms.uLiveryIndex.value = is2LiveryIdToIndex(currentScheme.id);
    st.requestRender();
  }, [currentScheme.id]);

  useEffect(() => {
    const st = threeRef.current;
    if (!st) return;
    if (st.envBuild) {
      st.scene.remove(st.envBuild.group);
      st.envBuild.dispose();
    }
    const nextEnv = buildIs2Environment(envId, st.maxAniso, st.isSoftwareGl);
    st.envBuild = nextEnv;
    st.scene.add(nextEnv.group);

    st.scene.background = new THREE.Color(currentEnv.skyColor);
    st.scene.fog = new THREE.Fog(currentEnv.fogColor, currentEnv.fogNear, currentEnv.fogFar);

    st.sunLight.color.set(currentEnv.sunColor);
    st.sunLight.intensity = currentEnv.sunIntensity;
    st.sunLight.position.set(currentEnv.sunPos[0], currentEnv.sunPos[1], currentEnv.sunPos[2]);

    st.hemiLight.color.set(currentEnv.hemiSky);
    st.hemiLight.groundColor.set(currentEnv.hemiGround);
    st.hemiLight.intensity = currentEnv.hemiIntensity;

    st.fillLight.color.set(currentEnv.fillColor);
    st.fillLight.intensity = currentEnv.fillIntensity;

    st.uniforms.uWeathering.value = currentEnv.weathering;
    st.uniforms.uDustTint.value.set(currentEnv.dustTint);
    st.requestRender();
  }, [envId, currentEnv]);

  useEffect(() => {
    threeRef.current?.requestRender();
  }, [turretYawDeg, barrelElevDeg, demoPlaying]);

  useEffect(() => {
    if (!demoPlaying) return;
    const timer = window.setInterval(() => {
      setDemoChapterIdx((prev) => (prev + 1) % DEMO_COMMENTARY_CHAPTERS.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [demoPlaying]);

  useEffect(() => {
    const mount = canvasWrapRef.current;
    if (!mount) return;

    const ac = new AbortController();
    const width = Math.max(mount.clientWidth, 320);
    const height = Math.max(mount.clientHeight, 320);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });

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

    const maxAniso = isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(currentEnv.skyColor);
    scene.fog = new THREE.Fog(currentEnv.fogColor, currentEnv.fogNear, currentEnv.fogFar);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.56;

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.15, 220);
    camera.position.set(CAMERA_PRESETS[0].pos[0], CAMERA_PRESETS[0].pos[1], CAMERA_PRESETS[0].pos[2]);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.target.set(CAMERA_PRESETS[0].target[0], CAMERA_PRESETS[0].target[1], CAMERA_PRESETS[0].target[2]);
    controls.minDistance = 2.6;
    controls.maxDistance = 26;
    controls.maxPolarAngle = Math.PI * 0.492;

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
    vehicleRoot.name = 'is2_vehicle_root';
    scene.add(vehicleRoot);

    const contactShadowGeo = new THREE.PlaneGeometry(4.9, 9.2);
    contactShadowGeo.rotateX(-Math.PI / 2);
    const contactShadowTex = createContactShadowTexture();
    const contactShadowMat = new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    });
    const contactShadow = new THREE.Mesh(contactShadowGeo, contactShadowMat);
    contactShadow.position.set(0, 0.004, 0.05);
    vehicleRoot.add(contactShadow);

    const uniforms: Is2ShaderUniforms = {
      uLiveryIndex: { value: is2LiveryIdToIndex(liveryIdRef.current) },
      uWeathering: { value: currentEnv.weathering },
      uDustTint: { value: new THREE.Color(currentEnv.dustTint) },
      uVehicleInvMatrix: { value: new THREE.Matrix4() },
    };

    const { bumpMap, roughnessMap } = createIs2ArmorSurfaceMaps();
    const trackCurve = buildIs2TrackCurve();
    const trackLength = trackCurve.getLength();

    const initialEnvBuild = buildIs2Environment(envIdRef.current, maxAniso, isSoftwareGl);
    scene.add(initialEnvBuild.group);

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
      bogies: [] as Is2BogieEntry[],
      returnRollers: [] as THREE.Object3D[],
      sprocketL: null as THREE.Object3D | null,
      sprocketR: null as THREE.Object3D | null,
      idlerL: null as THREE.Object3D | null,
      idlerR: null as THREE.Object3D | null,
      trackInstL: null as THREE.InstancedMesh | null,
      trackInstR: null as THREE.InstancedMesh | null,
      trackCurve,
      trackLength,
      groundDist: 0,
      trackPhase: 0,
      envBuild: initialEnvBuild as Is2EnvironmentBuild | null,
      highlightEntries: [] as HighlightMeshEntry[],
      clonedHighlightMats: [] as THREE.Material[],
      allMaterials: [] as THREE.MeshStandardMaterial[],
      camAnim: {
        active: false,
        fromPos: new THREE.Vector3(),
        fromTarget: new THREE.Vector3(),
        toPos: new THREE.Vector3(),
        toTarget: new THREE.Vector3(),
        t: 0,
      },
      requestRender: () => {},
      isSoftwareGl,
      maxAniso,
    };
    threeRef.current = stateObj;

    const dummy = new THREE.Object3D();
    const pt = new THREE.Vector3();
    const tan = new THREE.Vector3();
    const up = new THREE.Vector3();
    const rotMat = new THREE.Matrix4();
    const rightAxis = new THREE.Vector3(1, 0, 0);

    const positionTrackLinks = (
      inst: THREE.InstancedMesh | null,
      xOffset: number,
      phaseOffset: number
    ) => {
      if (!inst) return;
      const count = inst.count;
      for (let i = 0; i < count; i++) {
        const u = ((i / count + phaseOffset) % 1 + 1) % 1;
        trackCurve.getPointAt(u, pt);
        trackCurve.getTangentAt(u, tan);
        tan.normalize();
        up.crossVectors(tan, rightAxis).normalize();
        rotMat.makeBasis(rightAxis, up, tan);
        dummy.position.set(xOffset, pt.y, pt.z);
        dummy.quaternion.setFromRotationMatrix(rotMat);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
    };

    const advanceKinematics = (dt: number) => {
      if (stateObj.camAnim.active) {
        if (isSoftwareGl) {
          camera.position.copy(stateObj.camAnim.toPos);
          controls.target.copy(stateObj.camAnim.toTarget);
          stateObj.camAnim.active = false;
        } else {
          stateObj.camAnim.t = Math.min(1, stateObj.camAnim.t + dt * 2.8);
          const s = stateObj.camAnim.t * stateObj.camAnim.t * (3 - 2 * stateObj.camAnim.t);
          camera.position.lerpVectors(stateObj.camAnim.fromPos, stateObj.camAnim.toPos, s);
          controls.target.lerpVectors(stateObj.camAnim.fromTarget, stateObj.camAnim.toTarget, s);
          if (stateObj.camAnim.t >= 1) stateObj.camAnim.active = false;
        }
      }

      if (stateObj.turretRoot) {
        let targetYawDeg = turretYawRef.current;
        if (demoPlayingRef.current && !userTurretOverrideRef.current) {
          targetYawDeg = Math.sin(stateObj.groundDist * 0.28) * 20;
        }
        const targetYawRad = THREE.MathUtils.degToRad(targetYawDeg);
        stateObj.turretRoot.rotation.y = isSoftwareGl
          ? targetYawRad
          : THREE.MathUtils.damp(stateObj.turretRoot.rotation.y, targetYawRad, 6.0, dt);
      }

      if (stateObj.mantletRoot) {
        const targetElevRad = THREE.MathUtils.degToRad(-barrelElevRef.current);
        stateObj.mantletRoot.rotation.x = isSoftwareGl
          ? targetElevRad
          : THREE.MathUtils.damp(stateObj.mantletRoot.rotation.x, targetElevRad, 7.0, dt);
      }

      if (demoPlayingRef.current) {
        const speedMps = 1.65; // Heavy tank steady tactical pace
        const ds = speedMps * dt;
        stateObj.groundDist += ds;
        stateObj.trackPhase = (stateObj.trackPhase + ds / stateObj.trackLength) % 1;

        if (stateObj.envBuild?.scrollGroundTex) {
          stateObj.envBuild.scrollGroundTex.offset.y = (stateObj.groundDist * 8) / 140;
        }
        if (stateObj.envBuild?.scrollRoadTex) {
          stateObj.envBuild.scrollRoadTex.offset.y = (stateObj.groundDist * 14) / 140;
        }

        // Articulate 6 torsion-bar bogie units per side + hull heave & pitch
        let avgHeave = 0;
        let frontAvg = 0;
        let rearAvg = 0;
        let frontCnt = 0;
        let rearCnt = 0;
        stateObj.bogies.forEach((b) => {
          const terr = sampleIs2Terrain(stateObj.groundDist + b.zOffset, b.sideSign);
          b.unit.position.y = b.restY + terr * 0.85;
          b.wheel.rotation.x += ds / 0.275;
          avgHeave += terr;
          if (b.zOffset > 0.25) {
            frontAvg += terr;
            frontCnt += 1;
          } else if (b.zOffset < -0.25) {
            rearAvg += terr;
            rearCnt += 1;
          }
        });

        const count = Math.max(1, stateObj.bogies.length);
        const heave = (avgHeave / count) * 0.62;
        const fH = frontCnt ? frontAvg / frontCnt : 0;
        const rH = rearCnt ? rearAvg / rearCnt : 0;
        const pitch = Math.atan2(rH - fH, 3.2) * 0.68;

        if (stateObj.hullGroup) {
          stateObj.hullGroup.position.y = heave;
          stateObj.hullGroup.rotation.x = pitch;
        }
        if (stateObj.turretRoot) {
          stateObj.turretRoot.position.y = 1.46 + heave;
          stateObj.turretRoot.rotation.x = pitch;
        }

        stateObj.returnRollers.forEach((r) => {
          r.rotation.x += ds / 0.112;
        });
        if (stateObj.idlerL) stateObj.idlerL.rotation.x += ds / 0.31;
        if (stateObj.idlerR) stateObj.idlerR.rotation.x += ds / 0.31;
        if (stateObj.sprocketL) stateObj.sprocketL.rotation.x += ds / 0.32;
        if (stateObj.sprocketR) stateObj.sprocketR.rotation.x += ds / 0.32;

        if (stateObj.trackInstL) positionTrackLinks(stateObj.trackInstL, 1.24, stateObj.trackPhase);
        if (stateObj.trackInstR) positionTrackLinks(stateObj.trackInstR, -1.24, stateObj.trackPhase);
      }

      vehicleRoot.updateMatrixWorld(true);
      uniforms.uVehicleInvMatrix.value.copy(vehicleRoot.matrixWorld).invert();
    };

    // Rendering lifecycle: coalesced on-demand for static inspection; paced with afterDraw on software WebGL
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
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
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
        const rawDt = Math.max(0.001, (now - lastTs) / 1000);
        const dt = isSoftwareGl ? 0.08 : Math.min(0.08, rawDt);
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

    const loader = new GLTFLoader();
    fetch('/models/tanks/is-2.glb', { signal: ac.signal })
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

                const matCache = new Map<string, THREE.MeshStandardMaterial>();
                const getPatchedMaterial = (
                  orig: THREE.MeshStandardMaterial
                ): THREE.MeshStandardMaterial => {
                  const key = orig.name || 'default';
                  if (matCache.has(key)) return matCache.get(key)!;

                  const m = orig.clone();
                  m.wireframe = wireframeRef.current;

                  if (key === 'is2_rolled_armor') {
                    m.bumpMap = bumpMap;
                    m.bumpScale = 0.014;
                    m.roughnessMap = roughnessMap;
                    m.roughness = 0.72;
                    m.metalness = 0.24;
                    patchIs2ArmorShader(m, uniforms, 'armor');
                  } else if (key === 'is2_cast_steel') {
                    m.bumpMap = bumpMap;
                    m.bumpScale = 0.024;
                    m.roughnessMap = roughnessMap;
                    m.roughness = 0.78;
                    m.metalness = 0.26;
                    patchIs2ArmorShader(m, uniforms, 'cast');
                  } else if (key === 'is2_122mm_barrel') {
                    m.roughness = 0.44;
                    m.metalness = 0.56;
                    patchIs2ArmorShader(m, uniforms, 'barrel');
                  } else if (key === 'is2_steel_wheel') {
                    m.bumpMap = bumpMap;
                    m.bumpScale = 0.012;
                    m.roughness = 0.68;
                    m.metalness = 0.28;
                    patchIs2ArmorShader(m, uniforms, 'wheel');
                  } else if (key === 'is2_manganese_track') {
                    m.roughness = 0.56;
                    m.metalness = 0.74;
                    patchIs2ArmorShader(m, uniforms, 'track');
                  } else if (key === 'is2_dark_iron') {
                    m.roughness = 0.50;
                    m.metalness = 0.74;
                    patchIs2ArmorShader(m, uniforms, 'iron');
                  } else if (key === 'is2_timber_fittings') {
                    m.roughness = 0.84;
                    m.metalness = 0.08;
                    patchIs2ArmorShader(m, uniforms, 'timber');
                  } else if (key === 'is2_vision_glass') {
                    m.color.setHex(0x183440);
                    m.roughness = 0.14;
                    m.metalness = 0.26;
                  }

                  matCache.set(key, m);
                  stateObj.allMaterials.push(m);
                  return m;
                };

                model.traverse((obj) => {
                  if (obj.name === 'hull_group') stateObj.hullGroup = obj as THREE.Group;
                  if (obj.name === 'turret_root') stateObj.turretRoot = obj as THREE.Group;
                  if (obj.name === 'mantlet_root') stateObj.mantletRoot = obj as THREE.Group;
                  if (obj.name === 'idler_L') stateObj.idlerL = obj;
                  if (obj.name === 'idler_R') stateObj.idlerR = obj;
                  if (obj.name === 'sprocket_L') stateObj.sprocketL = obj;
                  if (obj.name === 'sprocket_R') stateObj.sprocketR = obj;
                  if (obj.name.startsWith('return_roller_')) stateObj.returnRollers.push(obj);

                  if ((obj as THREE.Mesh).isMesh) {
                    const mesh = obj as THREE.Mesh;
                    mesh.castShadow = !isSoftwareGl;
                    mesh.receiveShadow = !isSoftwareGl;
                    const origMat = mesh.material as THREE.MeshStandardMaterial;
                    const patched = getPatchedMaterial(origMat);
                    mesh.material = patched;

                    const compId = resolveIs2ComponentId(mesh);
                    if (compId) {
                      mesh.userData.componentId = compId;
                      stateObj.highlightEntries.push({
                        mesh,
                        componentId: compId,
                        baseMat: patched,
                      });
                    }
                  }
                });

                // Collect 6 torsion-bar bogie units per side
                const bogieList: Is2BogieEntry[] = [];
                for (const [side, sign] of [
                  ['L', 1],
                  ['R', -1],
                ] as const) {
                  for (let i = 0; i < 6; i++) {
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

                // Instance 86 detailed 650 mm manganese track shoes per side
                const masterShoe = model.getObjectByName('track_shoe_master');
                if (masterShoe) {
                  masterShoe.visible = false;
                  const mergedShoeGeo = mergeTrackMasterGeometry(masterShoe);
                  if (mergedShoeGeo) {
                    const trackMat = new THREE.MeshStandardMaterial({
                      color: 0xffffff,
                      roughness: 0.56,
                      metalness: 0.74,
                      bumpMap,
                      bumpScale: 0.008,
                      roughnessMap,
                      wireframe: wireframeRef.current,
                    });
                    patchIs2ArmorShader(trackMat, uniforms, 'track');
                    stateObj.allMaterials.push(trackMat);

                    const instL = new THREE.InstancedMesh(mergedShoeGeo, trackMat, TRACK_COUNT);
                    instL.name = 'is2_track_instanced_L';
                    instL.castShadow = !isSoftwareGl;
                    instL.receiveShadow = !isSoftwareGl;
                    instL.frustumCulled = false;
                    instL.userData.componentId = 'is2-tracks';
                    positionTrackLinks(instL, 1.24, 0);

                    const instR = new THREE.InstancedMesh(mergedShoeGeo, trackMat, TRACK_COUNT);
                    instR.name = 'is2_track_instanced_R';
                    instR.castShadow = !isSoftwareGl;
                    instR.receiveShadow = !isSoftwareGl;
                    instR.frustumCulled = false;
                    instR.userData.componentId = 'is2-tracks';
                    positionTrackLinks(instR, -1.24, 0);

                    vehicleRoot.add(instL, instR);
                    stateObj.trackInstL = instL;
                    stateObj.trackInstR = instR;
                  }
                }

                vehicleRoot.add(model);
                setLoadState('ready');
                requestRender();
                resolve();
              },
              (err) => reject(err)
            );
          })
      )
      .catch((err) => {
        if (ac.signal.aborted) return;
        console.error('Failed to load IS-2 GLB:', err);
        setLoadState('error');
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
      const hits = raycaster.intersectObjects(vehicleRoot.children, true);
      for (const hit of hits) {
        if (!hit.object.visible) continue;
        const compId = resolveIs2ComponentId(hit.object);
        if (compId) {
          onSelectComponent(compId, false);
          return;
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // Trigger initial render pass
    requestRender();

    return () => {
      ac.abort();
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      envTarget.dispose();
      pmrem.dispose();
      bumpMap.dispose();
      roughnessMap.dispose();
      contactShadowTex.dispose();
      contactShadowGeo.dispose();
      contactShadowMat.dispose();
      stateObj.envBuild?.dispose();
      stateObj.clonedHighlightMats.forEach((m) => m.dispose());
      stateObj.allMaterials.forEach((m) => m.dispose());
      if (stateObj.trackInstL) stateObj.trackInstL.geometry.dispose();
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
    const len = THREE.MathUtils.clamp(
      dir.length() * factor,
      st.controls.minDistance,
      st.controls.maxDistance
    );
    dir.setLength(len);
    st.camera.position.copy(st.controls.target).add(dir);
    st.requestRender();
  };

  const handleResetView = () => {
    userTurretOverrideRef.current = false;
    setTurretYawDeg(0);
    setBarrelElevDeg(2);
    setDemoPlaying(false);
    const st = threeRef.current;
    if (st) {
      st.hullGroup && (st.hullGroup.position.y = 0, st.hullGroup.rotation.x = 0);
      if (st.turretRoot) {
        st.turretRoot.position.y = 1.46;
        st.turretRoot.rotation.x = 0;
      }
      st.bogies.forEach((b) => {
        b.unit.position.y = b.restY;
      });
    }
    handleSelectCameraPreset(CAMERA_PRESETS[0]);
  };

  const activeChapter = DEMO_COMMENTARY_CHAPTERS[demoChapterIdx];
  const isPostWar = isPostWarIs2Scheme(currentScheme.id);

  const renderSchemeCard = (scheme: WwiiPaintScheme) => {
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
          alt={`${scheme.name} IS-2 profile preview`}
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
  };

  return (
    <div
      ref={containerRef}
      data-is2-viewer="true"
      className={cn(
        'relative w-full h-[540px] sm:h-[600px] rounded-2xl overflow-hidden border select-none',
        isDarkTheme ? 'border-slate-800 bg-slate-950' : 'border-amber-900/40 bg-[#18130d]'
      )}
    >
      <div ref={canvasWrapRef} className="absolute inset-0 w-full h-full" />

      {loadState === 'loading' && (
        <div
          className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none"
          style={{ backgroundColor: 'rgba(10, 14, 22, 0.72)' }}
        >
          <div className="px-4 py-2.5 rounded-xl border border-amber-500/40 text-amber-200 text-xs font-mono tracking-wider uppercase">
            Assembling Soviet IS-2 Cast Turret, 122 mm D-25T &amp; 650 mm Tracks…
          </div>
        </div>
      )}

      {loadState === 'error' && (
        <div
          className="absolute inset-0 flex items-center justify-center z-20"
          style={{ backgroundColor: 'rgba(15, 23, 42, 0.88)' }}
        >
          <div className="px-5 py-4 rounded-xl border border-rose-500/50 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle size={16} /> Unable to load IS-2 3D archive model.
          </div>
        </div>
      )}

      {showHud && (
        <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          {/* 4-Environment Switcher */}
          <div
            className="flex flex-wrap items-center gap-1 p-1 rounded-xl border border-white/15 pointer-events-auto"
            style={{ backgroundColor: 'rgba(10, 14, 22, 0.84)' }}
          >
            <span className="px-2 text-[10px] font-mono uppercase tracking-wider text-amber-300/90 flex items-center gap-1 whitespace-nowrap shrink-0">
              <Compass size={11} /> Theatre
            </span>
            {IS2_ENV_PRESETS.map((env) => (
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

          {/* Utility Controls */}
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

      {showHud && (
        <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-col gap-2 pointer-events-none">
          {showLiveryDrawer && (
            <div
              className="p-3 rounded-xl border border-white/15 pointer-events-auto space-y-3 max-h-[270px] overflow-y-auto"
              style={{ backgroundColor: 'rgba(10, 14, 22, 0.95)' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <Palette size={13} /> Historical Finish &amp; Camouflage Archive
                  </h4>
                  <p className="text-[11px] text-slate-300">
                    Active: <span className="font-semibold text-white">{currentScheme.name}</span> —{' '}
                    <span className={isPostWar ? 'text-cyan-300' : 'text-amber-200/90'}>
                      {isPostWar
                        ? '[Post-War Service Finish · Non-WWII]'
                        : currentScheme.id === 'berlin-1945' || currentScheme.id === 'guards-432-berlin'
                          ? '[Documented April–May 1945 Berlin Identification]'
                          : '[Wartime Red Army Standard / Reconstructed Scheme]'}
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

              <div className="space-y-1.5">
                <div className="text-[10px] font-mono uppercase tracking-wider text-amber-300/90">
                  World War II Finishes (1944–1945)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {wwiiSchemes.map(renderSchemeCard)}
                </div>
              </div>

              {postWarSchemes.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-white/10">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-cyan-300">
                    Post-War Service Finishes (1946–1950s)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {postWarSchemes.map(renderSchemeCard)}
                  </div>
                </div>
              )}
            </div>
          )}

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

          <div
            className="px-3 py-2 rounded-xl border border-white/15 pointer-events-auto flex flex-wrap items-center justify-between gap-2.5"
            style={{ backgroundColor: 'rgba(10, 14, 22, 0.88)' }}
          >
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
                  min={-3}
                  max={20}
                  step={0.5}
                  value={barrelElevDeg}
                  aria-label="122 mm gun elevation inspection angle"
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
