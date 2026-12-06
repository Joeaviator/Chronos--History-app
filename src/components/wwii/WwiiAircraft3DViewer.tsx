import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  Compass,
  Eye,
  EyeOff,
  Focus,
  Hand,
  Maximize2,
  Minimize2,
  Move3D,
  RotateCcw,
  Sun,
  ZoomIn,
  ZoomOut,
  AlertCircle,
} from 'lucide-react';
import { WwiiEquipment, WwiiEquipmentComponent } from '../../data/wwii/types';
import { cn } from '../../lib/utils';
import { AircraftDiagramSvg } from './AircraftDiagramSvg';

export interface WwiiAircraft3DViewerProps {
  equipment: WwiiEquipment;
  selectedComponentId: string | null;
  onSelectComponent: (componentId: string | null, focusCamera?: boolean) => void;
  focusRequestTick: number;
  isDarkTheme: boolean;
}

type CameraViewId = 'showcase' | 'front' | 'side' | 'top' | 'rear';
type LightingPresetId = 'studio' | 'hangar' | 'dawn';
type InteractionMode = 'orbit' | 'pan';

interface CameraViewPreset {
  id: CameraViewId;
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
}

const CAMERA_VIEWS: CameraViewPreset[] = [
  { id: 'showcase', label: '3/4 Showcase', pos: [8.0, 3.0, 8.4], target: [0, 0.1, 0] },
  { id: 'front', label: 'Front', pos: [0, 1.15, 11.4], target: [0, 0.1, 0] },
  { id: 'side', label: 'Side', pos: [11.8, 1.35, 0], target: [0, 0.1, 0] },
  { id: 'top', label: 'Top', pos: [0, 18.2, 0.06], target: [0, 0, 0] },
  { id: 'rear', label: 'Rear', pos: [0, 2.0, -11.4], target: [0, 0.15, 0] },
];

interface LightingPresetConfig {
  id: LightingPresetId;
  label: string;
  keyColor: string;
  keyIntensity: number;
  keyPos: [number, number, number];
  fillColor: string;
  fillIntensity: number;
  rimColor: string;
  rimIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  exposure: number;
  bgDark: string;
  bgWarm: string;
}

const LIGHTING_PRESETS: Record<LightingPresetId, LightingPresetConfig> = {
  studio: {
    id: 'studio',
    label: 'Studio Key',
    keyColor: '#fff8ed',
    keyIntensity: 2.25,
    keyPos: [9, 12, 8],
    fillColor: '#9cc4f8',
    fillIntensity: 0.72,
    rimColor: '#bae6fd',
    rimIntensity: 1.05,
    hemiSky: '#c7d8ee',
    hemiGround: '#1e2430',
    hemiIntensity: 0.65,
    exposure: 1.08,
    bgDark: '#0a0f18',
    bgWarm: '#14100c',
  },
  hangar: {
    id: 'hangar',
    label: 'Hangar Overhead',
    keyColor: '#f8fafc',
    keyIntensity: 2.55,
    keyPos: [2, 16, 4],
    fillColor: '#94a3b8',
    fillIntensity: 0.9,
    rimColor: '#e2e8f0',
    rimIntensity: 0.75,
    hemiSky: '#e2e8f0',
    hemiGround: '#242933',
    hemiIntensity: 0.85,
    exposure: 1.12,
    bgDark: '#0d131d',
    bgWarm: '#181410',
  },
  dawn: {
    id: 'dawn',
    label: 'Golden Dawn',
    keyColor: '#ffcb8c',
    keyIntensity: 2.5,
    keyPos: [14, 5.5, 9],
    fillColor: '#6082b6',
    fillIntensity: 0.75,
    rimColor: '#fde68a',
    rimIntensity: 1.2,
    hemiSky: '#9fb8de',
    hemiGround: '#231810',
    hemiIntensity: 0.6,
    exposure: 1.04,
    bgDark: '#0e111a',
    bgWarm: '#17110b',
  },
};

interface ProjectedAnnotation {
  id: string;
  index: number;
  name: string;
  role: string;
  x: number;
  y: number;
  visible: boolean;
}

interface ComponentGeometryData {
  meshes: THREE.Mesh[];
  anchor: THREE.Vector3;
  focusCenter: THREE.Vector3;
  focusRadius: number;
}

function createSoftContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 10, 128, 128, 124);
    grad.addColorStop(0, 'rgba(2, 4, 9, 0.72)');
    grad.addColorStop(0.45, 'rgba(2, 4, 9, 0.36)');
    grad.addColorStop(0.78, 'rgba(2, 4, 9, 0.10)');
    grad.addColorStop(1, 'rgba(2, 4, 9, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function resolveComponentGeometry(
  modelRoot: THREE.Object3D,
  components: WwiiEquipmentComponent[]
): Record<string, ComponentGeometryData> {
  const result: Record<string, ComponentGeometryData> = {};
  const allMeshes: { mesh: THREE.Mesh; lowerName: string; box: THREE.Box3; center: THREE.Vector3 }[] = [];

  modelRoot.updateWorldMatrix(true, true);
  modelRoot.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      const box = new THREE.Box3().setFromObject(obj);
      const center = new THREE.Vector3();
      box.getCenter(center);
      allMeshes.push({
        mesh: obj,
        lowerName: (obj.name || '').toLowerCase(),
        box,
        center,
      });
    }
  });

  components.forEach((comp) => {
    const keywords = (comp.meshKeywords || []).map((k) => k.toLowerCase());
    const matched = keywords.length
      ? allMeshes.filter((entry) => keywords.some((kw) => entry.lowerName.includes(kw)))
      : [];

    if (matched.length === 0) {
      const fallbackPos = new THREE.Vector3(
        comp.anchor3D[0] * 1.15,
        comp.anchor3D[1] * 1.15,
        comp.anchor3D[2] * 1.15
      );
      result[comp.id] = {
        meshes: [],
        anchor: fallbackPos.clone(),
        focusCenter: fallbackPos.clone(),
        focusRadius: 1.25,
      };
      return;
    }

    // Bind raycast componentId onto matched meshes (first matching component wins if shared, unless more specific)
    matched.forEach((m) => {
      if (!m.mesh.userData.componentId) {
        m.mesh.userData.componentId = comp.id;
      }
    });

    // For symmetric pairs spanning left/right wings (e.g. engine nacelles, wheels, wings), strictly pick the showcase-side cluster (x > 0.25) so centerline parts (e.g. tailwheel) don't pull the pin back to x=0.
    const positiveCluster = matched.filter((m) => m.center.x > 0.25);
    const anchorSource =
      Math.abs(comp.anchor3D[0]) > 0.35 && positiveCluster.length > 0 ? positiveCluster : matched;

    const clusterBox = new THREE.Box3();
    anchorSource.forEach((m) => clusterBox.union(m.box));

    const focusCenter = new THREE.Vector3();
    clusterBox.getCenter(focusCenter);
    const size = new THREE.Vector3();
    clusterBox.getSize(size);

    const anchor = focusCenter.clone();
    // Slight vertical offset on wide thin surfaces so badge rests cleanly near silhouette surface
    anchor.y += Math.min(size.y * 0.25, 0.18);

    result[comp.id] = {
      meshes: matched.map((m) => m.mesh),
      anchor,
      focusCenter,
      focusRadius: Math.max(size.length() * 0.52, 0.95),
    };
  });

  return result;
}

export const WwiiAircraft3DViewer: React.FC<WwiiAircraft3DViewerProps> = ({
  equipment,
  selectedComponentId,
  onSelectComponent,
  focusRequestTick,
  isDarkTheme,
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);

  const [activeView, setActiveView] = useState<CameraViewId>('showcase');
  const [lightingPreset, setLightingPreset] = useState<LightingPresetId>('studio');
  const [interactionMode, setInteractionMode] = useState<InteractionMode>('orbit');
  const [showAnnotations, setShowAnnotations] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [hoveredPinId, setHoveredPinId] = useState<string | null>(null);

  const [loadProgress, setLoadProgress] = useState<{ percent: number | null; kbLoaded: number }>(
    { percent: 0, kbLoaded: 0 }
  );
  const [isModelReady, setIsModelReady] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [annotations, setAnnotations] = useState<ProjectedAnnotation[]>([]);

  // Three.js mutable runtime refs
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const lightsRef = useRef<{
    key: THREE.DirectionalLight;
    fill: THREE.DirectionalLight;
    rim: THREE.DirectionalLight;
    hemi: THREE.HemisphereLight;
  } | null>(null);
  const floorMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const compGeoRef = useRef<Record<string, ComponentGeometryData>>({});
  const allModelMeshesRef = useRef<THREE.Mesh[]>([]);
  const animGoalRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  const floorYRef = useRef<number>(-1.1);

  const selectedIdRef = useRef<string | null>(selectedComponentId);
  selectedIdRef.current = selectedComponentId;
  const showAnnotationsRef = useRef<boolean>(showAnnotations);
  showAnnotationsRef.current = showAnnotations;

  const hasGlb = Boolean(equipment.glbPath);

  const activeComponent = useMemo(
    () => equipment.components.find((c) => c.id === selectedComponentId) || null,
    [equipment.components, selectedComponentId]
  );

  // Sync Orbit vs Pan mouse/touch bindings
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    if (interactionMode === 'pan') {
      controls.mouseButtons = {
        LEFT: THREE.MOUSE.PAN,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.ROTATE,
      };
      controls.touches = {
        ONE: THREE.TOUCH.PAN,
        TWO: THREE.TOUCH.DOLLY_ROTATE,
      };
    } else {
      controls.mouseButtons = {
        LEFT: THREE.MOUSE.ROTATE,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.PAN,
      };
      controls.touches = {
        ONE: THREE.TOUCH.ROTATE,
        TWO: THREE.TOUCH.DOLLY_PAN,
      };
    }
  }, [interactionMode, isModelReady]);

  // Apply lighting preset dynamically without reloading the GLB
  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    const lights = lightsRef.current;
    if (!scene || !renderer || !lights) return;

    const cfg = LIGHTING_PRESETS[lightingPreset];
    lights.key.color.set(cfg.keyColor);
    lights.key.intensity = cfg.keyIntensity;
    lights.key.position.set(cfg.keyPos[0], cfg.keyPos[1], cfg.keyPos[2]);

    lights.fill.color.set(cfg.fillColor);
    lights.fill.intensity = cfg.fillIntensity;

    lights.rim.color.set(cfg.rimColor);
    lights.rim.intensity = cfg.rimIntensity;

    lights.hemi.color.set(cfg.hemiSky);
    lights.hemi.groundColor.set(cfg.hemiGround);
    lights.hemi.intensity = cfg.hemiIntensity;

    renderer.toneMappingExposure = cfg.exposure;
    const bgHex = isDarkTheme ? cfg.bgDark : cfg.bgWarm;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.044);
    if (floorMatRef.current) {
      floorMatRef.current.color.set(isDarkTheme ? '#0e141e' : '#18130e');
    }
  }, [lightingPreset, isDarkTheme, isModelReady]);

  // Apply emissive highlight to selected component meshes
  useEffect(() => {
    const meshes = allModelMeshesRef.current;
    if (meshes.length === 0) return;
    const highlighted = new Set<THREE.Mesh>();
    if (selectedComponentId && compGeoRef.current[selectedComponentId]) {
      compGeoRef.current[selectedComponentId].meshes.forEach((m) => highlighted.add(m));
    }

    const highlightHex = isDarkTheme ? '#38bdf8' : '#f59e0b';
    meshes.forEach((mesh) => {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((mat) => {
        if (mat instanceof THREE.MeshStandardMaterial) {
          if (highlighted.has(mesh)) {
            mat.emissive.set(highlightHex);
            mat.emissiveIntensity = 0.48;
          } else {
            mat.emissive.set('#000000');
            mat.emissiveIntensity = 0;
          }
        }
      });
    });
  }, [selectedComponentId, isDarkTheme, isModelReady]);

  const applyCameraView = useCallback((viewId: CameraViewId) => {
    const preset = CAMERA_VIEWS.find((v) => v.id === viewId) || CAMERA_VIEWS[0];
    setActiveView(preset.id);
    animGoalRef.current = {
      pos: new THREE.Vector3(preset.pos[0], preset.pos[1], preset.pos[2]),
      target: new THREE.Vector3(preset.target[0], preset.target[1], preset.target[2]),
    };
  }, []);

  const frameComponentCloseUp = useCallback((compId: string) => {
    const data = compGeoRef.current[compId];
    if (!data) return;

    const target = data.focusCenter.clone();
    const dist = Math.max(data.focusRadius * 2.15, 2.7);
    const offsetDir = new THREE.Vector3(
      data.focusCenter.x >= -0.1 ? 0.62 : -0.62,
      0.34,
      data.focusCenter.z >= 0 ? 0.72 : -0.68
    ).normalize();

    const pos = target.clone().addScaledVector(offsetDir, dist);
    // Prevent camera from dipping under the museum hangar floor
    pos.y = Math.max(pos.y, floorYRef.current + 0.45);

    animGoalRef.current = { pos, target };
  }, []);

  // Zoom directly when inspector explicitly triggers a close-up
  useEffect(() => {
    if (focusRequestTick > 0 && selectedComponentId && isModelReady) {
      frameComponentCloseUp(selectedComponentId);
    }
  }, [focusRequestTick, selectedComponentId, isModelReady, frameComponentCloseUp]);

  const handleZoomStep = useCallback((factor: number) => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    const dir = camera.position.clone().sub(controls.target);
    const nextLen = THREE.MathUtils.clamp(dir.length() * factor, 2.0, 23.0);
    dir.setLength(nextLen);
    animGoalRef.current = {
      pos: controls.target.clone().add(dir),
      target: controls.target.clone(),
    };
  }, []);

  const handleResetView = useCallback(() => {
    onSelectComponent(null, false);
    applyCameraView('showcase');
  }, [onSelectComponent, applyCameraView]);

  const toggleFullscreen = useCallback(() => {
    if (!wrapperRef.current) return;
    if (!document.fullscreenElement) {
      wrapperRef.current.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Main Three.js + GLTFLoader lifecycle
  useEffect(() => {
    const mount = mountRef.current;
    const glbPath = equipment.glbPath;
    if (!mount || !glbPath) {
      setIsModelReady(false);
      setLoadError(null);
      setAnnotations([]);
      return;
    }

    let disposed = false;
    setIsModelReady(false);
    setLoadError(null);
    setLoadProgress({ percent: 0, kbLoaded: 0 });
    setAnnotations([]);
    setActiveView('showcase');
    animGoalRef.current = null;

    const width = Math.max(mount.clientWidth, 320);
    const height = Math.max(mount.clientHeight, 320);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setLoadError('WebGL hardware or software rendering could not be initialized on this browser.');
      return;
    }

    // Detect low-spec / software GL to pick an appropriate shadow resolution
    const gl = renderer.getContext();
    const dbgInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const gpuStr = dbgInfo ? String(gl.getParameter(dbgInfo.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareRenderer = /swiftshader|llvmpipe|software/i.test(gpuStr);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = LIGHTING_PRESETS[lightingPreset].exposure;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    const bgHex = isDarkTheme
      ? LIGHTING_PRESETS[lightingPreset].bgDark
      : LIGHTING_PRESETS[lightingPreset].bgWarm;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.044);
    sceneRef.current = scene;

    // Neutral studio IBL environment for aluminum, matte paint, and canopy glass reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.78;

    const aspect = width / height;
    const camera = new THREE.PerspectiveCamera(
      aspect < 0.85 ? 52 : aspect < 1.1 ? 45 : 40,
      aspect,
      0.1,
      120
    );
    camera.position.set(CAMERA_VIEWS[0].pos[0], CAMERA_VIEWS[0].pos[1], CAMERA_VIEWS[0].pos[2]);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.minDistance = 2.0;
    controls.maxDistance = 23.0;
    controls.maxPolarAngle = Math.PI * 0.495; // keep camera above hangar floor
    controls.target.set(
      CAMERA_VIEWS[0].target[0],
      CAMERA_VIEWS[0].target[1],
      CAMERA_VIEWS[0].target[2]
    );
    controls.update();
    controlsRef.current = controls;

    const stopAutoCam = () => {
      animGoalRef.current = null;
    };
    controls.addEventListener('start', stopAutoCam);

    // Three-point museum lighting + sky/ground bounce
    const cfg = LIGHTING_PRESETS[lightingPreset];
    const hemiLight = new THREE.HemisphereLight(cfg.hemiSky, cfg.hemiGround, cfg.hemiIntensity);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(cfg.keyColor, cfg.keyIntensity);
    keyLight.position.set(cfg.keyPos[0], cfg.keyPos[1], cfg.keyPos[2]);
    keyLight.castShadow = true;
    const shadowSize = isSoftwareRenderer ? 1024 : 2048;
    keyLight.shadow.mapSize.set(shadowSize, shadowSize);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 36;
    keyLight.shadow.camera.left = -6.5;
    keyLight.shadow.camera.right = 6.5;
    keyLight.shadow.camera.top = 6.5;
    keyLight.shadow.camera.bottom = -6.5;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(cfg.fillColor, cfg.fillIntensity);
    fillLight.position.set(-9, 5, -5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(cfg.rimColor, cfg.rimIntensity);
    rimLight.position.set(0, 6, -12);
    scene.add(rimLight);

    lightsRef.current = { key: keyLight, fill: fillLight, rim: rimLight, hemi: hemiLight };

    // Grounded seamless cyclorama hangar floor (height adjusted dynamically to loaded tire base)
    const floorGeo = new THREE.CircleGeometry(52, 64);
    const floorMat = new THREE.MeshStandardMaterial({
      color: isDarkTheme ? '#0e141e' : '#18130e',
      roughness: 0.94,
      metalness: 0.04,
    });
    floorMatRef.current = floorMat;
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -1.1;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const shadowTex = createSoftContactShadowTexture();
    const contactGeo = new THREE.PlaneGeometry(11.6, 9.2);
    const contactMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const contactMesh = new THREE.Mesh(contactGeo, contactMat);
    contactMesh.rotation.x = -Math.PI / 2;
    contactMesh.position.y = -1.095;
    scene.add(contactMesh);

    let loadedRoot: THREE.Group | null = null;
    const loader = new GLTFLoader();
    loader.load(
      glbPath,
      (gltf) => {
        if (disposed) return;
        const root = gltf.scene;
        loadedRoot = root;

        const collectedMeshes: THREE.Mesh[] = [];
        root.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true;
            obj.receiveShadow = true;
            // Clone material so highlight modifications never bleed across shared material slots
            if (Array.isArray(obj.material)) {
              obj.material = obj.material.map((m) => m.clone());
            } else if (obj.material) {
              obj.material = obj.material.clone();
            }
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            mats.forEach((mat) => {
              if (mat instanceof THREE.MeshStandardMaterial) {
                mat.envMapIntensity = 0.85;
                // Preserve glazing clarity on cockpit & nose turrets
                if (mat.transparent && mat.opacity < 0.95) {
                  mat.depthWrite = false;
                  mat.roughness = Math.min(mat.roughness, 0.18);
                  mat.metalness = 0.15;
                }
              }
            });
            collectedMeshes.push(obj);
          }
        });

        scene.add(root);
        allModelMeshesRef.current = collectedMeshes;

        // Seat floor flush below aircraft landing gear tires
        const modelBounds = new THREE.Box3().setFromObject(root);
        const floorY = Number.isFinite(modelBounds.min.y) ? modelBounds.min.y - 0.015 : -1.1;
        floorYRef.current = floorY;
        floorMesh.position.y = floorY;
        contactMesh.position.y = floorY + 0.004;

        compGeoRef.current = resolveComponentGeometry(root, equipment.components);
        setIsModelReady(true);
      },
      (evt) => {
        if (disposed) return;
        const kbLoaded = Math.round(evt.loaded / 1024);
        const percent =
          evt.lengthComputable && evt.total > 0
            ? Math.min(100, Math.round((evt.loaded / evt.total) * 100))
            : null;
        setLoadProgress({ percent, kbLoaded });
      },
      () => {
        if (disposed) return;
        setLoadError(
          `Could not download 3D model asset (${equipment.glbPath}). Switching to temporary technical schematic.`
        );
      }
    );

    // Raycast selection (click without drag)
    const raycaster = new THREE.Raycaster();
    const pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos.x = e.clientX;
      pointerDownPos.y = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 5) return;
      if (!loadedRoot) return;
      const rect = renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(loadedRoot.children, true);
      const hitWithComp = hits.find((h) => Boolean(h.object.userData.componentId));
      if (hitWithComp) {
        const compId = String(hitWithComp.object.userData.componentId);
        onSelectComponent(compId, true);
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setLoadError('WebGL graphics context was interrupted. Showing technical schematic.');
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const ro = new ResizeObserver(() => {
      if (!mountRef.current) return;
      const w = Math.max(mountRef.current.clientWidth, 240);
      const h = Math.max(mountRef.current.clientHeight, 240);
      const asp = w / h;
      camera.fov = asp < 0.85 ? 52 : asp < 1.1 ? 45 : 40;
      camera.aspect = asp;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(mount);

    // Collision-free annotation projection
    let lastPinCheck = 0;
    const tempVec = new THREE.Vector3();
    const clock = new THREE.Clock();
    let rafId = 0;

    const projectAnnotations = (rect: DOMRect) => {
      if (!showAnnotationsRef.current) {
        setAnnotations((prev) => (prev.length === 0 ? prev : []));
        return;
      }

      const margin = 26;
      const minSpacing = 38;
      const candidates: {
        id: string;
        index: number;
        name: string;
        role: string;
        x: number;
        y: number;
        depth: number;
        priority: number;
      }[] = [];

      equipment.components.forEach((comp, idx) => {
        const data = compGeoRef.current[comp.id];
        if (!data) return;
        tempVec.copy(data.anchor).project(camera);
        if (tempVec.z < -1 || tempVec.z > 1) return;

        const sx = ((tempVec.x + 1) / 2) * rect.width;
        const sy = ((-tempVec.y + 1) / 2) * rect.height;
        if (sx < margin || sx > rect.width - margin || sy < margin || sy > rect.height - margin) {
          return;
        }

        const isSelected = selectedIdRef.current === comp.id;
        candidates.push({
          id: comp.id,
          index: idx + 1,
          name: comp.name,
          role: comp.role,
          x: sx,
          y: sy,
          depth: tempVec.z,
          priority: isSelected ? 1000 : 100 - idx,
        });
      });

      // Place highest-priority pins first; gently nudge or suppress overlaps
      candidates.sort((a, b) => b.priority - a.priority || a.depth - b.depth);

      const placed: { x: number; y: number }[] = [];
      const cx = rect.width * 0.5;
      const cy = rect.height * 0.5;

      const resolved: ProjectedAnnotation[] = candidates.map((cand) => {
        let px = cand.x;
        let py = cand.y;
        let overlaps = placed.some((p) => Math.hypot(p.x - px, p.y - py) < minSpacing);

        if (overlaps) {
          // Try radial nudge away from model screen center so label stays legible & non-overlapping
          const outAngle = Math.atan2(py - cy, px - cx);
          const nudgeAngles = [
            outAngle,
            outAngle + 0.7,
            outAngle - 0.7,
            -Math.PI / 2,
            Math.PI / 2,
          ];
          for (const ang of nudgeAngles) {
            const tx = THREE.MathUtils.clamp(
              cand.x + Math.cos(ang) * 30,
              margin,
              rect.width - margin
            );
            const ty = THREE.MathUtils.clamp(
              cand.y + Math.sin(ang) * 30,
              margin,
              rect.height - margin
            );
            if (!placed.some((p) => Math.hypot(p.x - tx, p.y - ty) < minSpacing)) {
              px = tx;
              py = ty;
              overlaps = false;
              break;
            }
          }
        }

        if (!overlaps) {
          placed.push({ x: px, y: py });
        }

        return {
          id: cand.id,
          index: cand.index,
          name: cand.name,
          role: cand.role,
          x: px,
          y: py,
          visible: !overlaps,
        };
      });

      // Keep display order sorted by index for React key stability
      resolved.sort((a, b) => a.index - b.index);
      setAnnotations(resolved);
    };

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);

      if (animGoalRef.current) {
        const goal = animGoalRef.current;
        const speed = 7.5;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, goal.pos.x, speed, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, goal.pos.y, speed, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, goal.pos.z, speed, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, goal.target.x, speed, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, goal.target.y, speed, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, goal.target.z, speed, dt);
        if (
          camera.position.distanceTo(goal.pos) < 0.03 &&
          controls.target.distanceTo(goal.target) < 0.03
        ) {
          animGoalRef.current = null;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      const now = performance.now();
      if (now - lastPinCheck > 70 && Object.keys(compGeoRef.current).length > 0) {
        lastPinCheck = now;
        projectAnnotations(renderer.domElement.getBoundingClientRect());
      }
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.removeEventListener('start', stopAutoCam);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (!m) return;
            for (const val of Object.values(m)) {
              if (val instanceof THREE.Texture) val.dispose();
            }
            m.dispose();
          });
        }
      });

      shadowTex.dispose();
      envTarget.dispose();
      roomEnv.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();

      sceneRef.current = null;
      rendererRef.current = null;
      cameraRef.current = null;
      controlsRef.current = null;
      lightsRef.current = null;
      floorMatRef.current = null;
      compGeoRef.current = {};
      allModelMeshesRef.current = [];
    };
  }, [equipment.id, equipment.glbPath]);

  const showFallbackSchematic = !hasGlb || Boolean(loadError);

  return (
    <div
      ref={wrapperRef}
      className={cn(
        'relative rounded-2xl border overflow-hidden flex flex-col shadow-2xl',
        isFullscreen ? 'h-screen w-screen rounded-none' : 'min-h-[540px] sm:h-[580px] lg:h-[600px]',
        isDarkTheme
          ? 'bg-[#090d14] border-slate-700/80 text-slate-100'
          : 'bg-[#17120c] border-amber-900/50 text-amber-50'
      )}
    >
      {/* Clean Museum Top Header Bar */}
      <div
        className={cn(
          'flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b z-20',
          isDarkTheme ? 'bg-slate-950/95 border-slate-800' : 'bg-[#211810]/95 border-amber-900/40'
        )}
      >
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-400">
            Digital Aviation Hangar · {equipment.country}
          </p>
          <h3 className="text-sm sm:text-base font-black truncate">
            {equipment.name}{' '}
            <span className="font-normal text-xs opacity-75">· {equipment.designation}</span>
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Lighting Preset Selector */}
          {!showFallbackSchematic && (
            <div className="flex items-center rounded-lg border border-slate-700/90 bg-black/40 p-0.5">
              <Sun size={12} className="mx-1.5 text-amber-300 shrink-0" />
              {(Object.keys(LIGHTING_PRESETS) as LightingPresetId[]).map((presetKey) => (
                <button
                  key={presetKey}
                  type="button"
                  onClick={() => setLightingPreset(presetKey)}
                  className={cn(
                    'px-2 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer',
                    lightingPreset === presetKey
                      ? 'bg-amber-500 text-stone-950'
                      : 'text-slate-300 hover:text-white'
                  )}
                >
                  {LIGHTING_PRESETS[presetKey].label}
                </button>
              ))}
            </div>
          )}

          {/* Annotations Toggle */}
          {!showFallbackSchematic && (
            <button
              type="button"
              onClick={() => setShowAnnotations((v) => !v)}
              title="Toggle 3D callout pins"
              className={cn(
                'px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 border cursor-pointer transition-colors',
                showAnnotations
                  ? 'bg-cyan-500/15 border-cyan-400/70 text-cyan-200'
                  : 'border-slate-700 text-slate-300 hover:border-slate-500'
              )}
            >
              {showAnnotations ? <Eye size={13} /> : <EyeOff size={13} />}
              <span>{showAnnotations ? 'Pins On' : 'Pins Off'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen 3D viewport'}
            className="p-1.5 rounded-lg border border-slate-700 hover:border-slate-400 text-slate-200 cursor-pointer"
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
          </button>
        </div>
      </div>

      {/* Central Unobstructed Viewport */}
      <div className="relative flex-1 min-h-[340px] sm:min-h-[420px] overflow-hidden">
        {!showFallbackSchematic ? (
          <div key="webgl-stage" className="relative w-full h-full">
            <div
              ref={mountRef}
              className={cn(
                'w-full h-full touch-none',
                interactionMode === 'pan'
                  ? 'cursor-move'
                  : 'cursor-grab active:cursor-grabbing'
              )}
            />

            {/* Real Determinate Loading Overlay */}
            {!isModelReady && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#090d14]/92 px-6 text-center">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300">
                  Loading Historical CAD Geometry
                </p>
                <p className="text-sm font-semibold text-slate-200 mt-1">{equipment.name}</p>
                <div className="w-64 h-2 bg-slate-800 rounded-full overflow-hidden mt-3 border border-slate-700">
                  <div
                    className="h-full bg-amber-400 transition-all duration-150"
                    style={{
                      width:
                        loadProgress.percent !== null ? `${loadProgress.percent}%` : '65%',
                    }}
                  />
                </div>
                <p className="text-[11px] font-mono text-slate-400 mt-2">
                  {loadProgress.percent !== null
                    ? `${loadProgress.percent}% · ${loadProgress.kbLoaded} KB`
                    : `${loadProgress.kbLoaded} KB downloaded`}
                </p>
              </div>
            )}

            {/* Collision-Free Numbered Museum Markers */}
            {isModelReady &&
              showAnnotations &&
              annotations.map((pin) => {
                if (!pin.visible) return null;
                const isSelected = selectedComponentId === pin.id;
                const isHovered = hoveredPinId === pin.id;
                return (
                  <div
                    key={pin.id}
                    style={{ left: `${pin.x}px`, top: `${pin.y}px` }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 z-10"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectComponent(pin.id, true)}
                      onMouseEnter={() => setHoveredPinId(pin.id)}
                      onMouseLeave={() => setHoveredPinId(null)}
                      aria-label={`${pin.index}. ${pin.name}`}
                      className={cn(
                        'w-7 h-7 rounded-full text-[11px] font-black flex items-center justify-center border-2 transition-transform shadow-lg cursor-pointer',
                        isSelected
                          ? 'bg-amber-400 text-stone-950 border-white scale-110 ring-2 ring-amber-400/60'
                          : 'bg-slate-950/90 text-slate-100 border-cyan-400/80 hover:border-amber-300 hover:scale-110'
                      )}
                    >
                      {pin.index}
                    </button>

                    {(isHovered || isSelected) && (
                      <div className="pointer-events-none absolute left-1/2 -translate-x-1/2 bottom-9 px-2.5 py-1 rounded-md bg-slate-950/95 border border-slate-700 text-[11px] font-semibold text-slate-100 whitespace-nowrap shadow-xl">
                        {pin.name}
                      </div>
                    )}
                  </div>
                );
              })}

            {/* Fullscreen quick component readout so info remains readable inside fullscreen */}
            {isFullscreen && activeComponent && (
              <div className="absolute bottom-3 left-3 max-w-sm p-3.5 rounded-xl bg-slate-950/92 border border-amber-400/60 shadow-2xl z-20">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-amber-300">
                    {activeComponent.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectComponent(null, false)}
                    className="text-[10px] font-semibold text-slate-400 hover:text-white cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
                <p className="text-[11px] text-slate-200 mt-1 leading-relaxed">
                  {activeComponent.detail}
                </p>
              </div>
            )}
          </div>
        ) : (
          /* Honest Temporary Fallback (e.g. Ki-43 Hayabusa or WebGL Error) */
          <div
            key="fallback-stage"
            className="w-full h-full overflow-y-auto p-4 sm:p-6 bg-[#06101c] flex flex-col justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-950/45 border border-amber-600/50 text-amber-100">
              <AlertCircle size={16} className="text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-bold">
                  {loadError
                    ? '3D Viewport Unavailable — Temporary Orthographic Schematic'
                    : 'Verified 3D CAD Scan Pending — Temporary Educational Schematic'}
                </p>
                <p className="opacity-85 mt-0.5">
                  {loadError ||
                    `To uphold curatorial accuracy, ${equipment.name} displays an orthographic schematic until a proportion-verified high-detail GLB scan is archived.`}
                </p>
              </div>
            </div>

            <AircraftDiagramSvg
              equipment={equipment}
              activeZone={activeComponent?.diagramZone}
              onSelectZone={(zone) => {
                const match = equipment.components.find((c) => c.diagramZone === zone);
                if (match) onSelectComponent(match.id, false);
              }}
              compact
            />
          </div>
        )}
      </div>

      {/* Responsive Two-Group Bottom Museum Control Bar */}
      {!showFallbackSchematic && (
        <div
          className={cn(
            'flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-2.5 border-t text-xs z-20',
            isDarkTheme ? 'bg-slate-950/95 border-slate-800' : 'bg-[#211810]/95 border-amber-900/40'
          )}
        >
          {/* Camera Angles */}
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider opacity-65 mr-1 flex items-center gap-1">
              <Compass size={12} /> View:
            </span>
            {CAMERA_VIEWS.map((view) => (
              <button
                key={view.id}
                type="button"
                onClick={() => applyCameraView(view.id)}
                className={cn(
                  'px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer',
                  activeView === view.id
                    ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                    : 'border-slate-700 text-slate-200 hover:border-slate-500'
                )}
              >
                {view.label}
              </button>
            ))}
          </div>

          {/* Manipulation Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center rounded-md border border-slate-700 bg-black/40 p-0.5">
              <button
                type="button"
                onClick={() => setInteractionMode('orbit')}
                className={cn(
                  'px-2 py-0.5 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer',
                  interactionMode === 'orbit'
                    ? 'bg-amber-500 text-stone-950'
                    : 'text-slate-300 hover:text-white'
                )}
              >
                <Move3D size={12} /> Orbit
              </button>
              <button
                type="button"
                onClick={() => setInteractionMode('pan')}
                className={cn(
                  'px-2 py-0.5 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer',
                  interactionMode === 'pan'
                    ? 'bg-amber-500 text-stone-950'
                    : 'text-slate-300 hover:text-white'
                )}
              >
                <Hand size={12} /> Pan
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleZoomStep(0.78)}
              title="Zoom in"
              className="p-1.5 rounded-md border border-slate-700 hover:border-slate-400 text-slate-200 cursor-pointer"
            >
              <ZoomIn size={13} />
            </button>
            <button
              type="button"
              onClick={() => handleZoomStep(1.28)}
              title="Zoom out"
              className="p-1.5 rounded-md border border-slate-700 hover:border-slate-400 text-slate-200 cursor-pointer"
            >
              <ZoomOut size={13} />
            </button>
            {selectedComponentId && (
              <button
                type="button"
                onClick={() => frameComponentCloseUp(selectedComponentId)}
                title="Focus close-up on selected assembly"
                className="px-2 py-1 rounded-md border border-amber-500/60 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Focus size={12} /> Close-Up
              </button>
            )}
            <button
              type="button"
              onClick={handleResetView}
              title="Reset camera & selection"
              className="px-2 py-1 rounded-md border border-slate-700 hover:border-slate-400 text-[11px] font-semibold text-slate-200 flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw size={12} /> Reset
            </button>
          </div>
        </div>
      )}

      {/* Subtle Attribution / Navigation Cue Footer */}
      <div className="px-4 py-1.5 bg-black/60 border-t border-white/5 text-[10px] text-slate-400 flex flex-wrap items-center justify-between gap-2">
        <span>
          {showFallbackSchematic
            ? 'Click schematic zones or Component Explorer buttons below to inspect assemblies'
            : `Drag to ${interactionMode === 'pan' ? 'pan' : 'orbit 360°'} · Scroll/pinch to zoom · Click aircraft assemblies or numbered pins to inspect`}
        </span>
        {equipment.attribution && <span className="opacity-80">{equipment.attribution}</span>}
      </div>
    </div>
  );
};
