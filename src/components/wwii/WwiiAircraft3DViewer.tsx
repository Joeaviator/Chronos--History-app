import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

THREE.Cache.enabled = true;
import {
  AlertCircle,
  CloudRain,
  Compass,
  Crosshair,
  Eye,
  EyeOff,
  Focus,
  Grid,
  Hand,
  Layers,
  Maximize2,
  Minimize2,
  Moon,
  Move3D,
  Palette,
  Play,
  RotateCcw,
  Settings2,
  SlidersHorizontal,
  Sun,
  Sunset,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { WwiiEquipment, WwiiPaintScheme } from '../../data/wwii/types';
import { cn } from '../../lib/utils';
import { AircraftDiagramSvg } from './AircraftDiagramSvg';
import {
  AIRCRAFT_DEMO_MODES,
  AircraftDemoModeId,
  AircraftPhysicsSimulation,
  DustEmitEvent,
} from './aircraftPhysicsEngine';
import {
  AircraftMechanicalRig,
  ComponentGeometryData,
  buildAircraftMechanicalRig,
} from './aircraftRig';
import {
  AIRFIELD_ENV_PRESETS,
  AirfieldBuildResult,
  AirfieldEnvPresetId,
  buildWartimeAirfield,
} from './airfieldEnvironment';

export interface WwiiAircraft3DViewerProps {
  equipment: WwiiEquipment;
  selectedComponentId: string | null;
  onSelectComponent: (componentId: string | null, focusCamera?: boolean) => void;
  activePaintScheme?: WwiiPaintScheme;
  onSelectPaintScheme?: (scheme: WwiiPaintScheme) => void;
  focusRequestTick: number;
  isDarkTheme: boolean;
}

type DisplayModeId = 'exterior' | 'closeup' | 'highlight' | 'wireframe' | 'livery';
type CameraViewId =
  | 'showcase'
  | 'front'
  | 'left'
  | 'right'
  | 'rear'
  | 'top'
  | 'underside'
  | 'ground'
  | 'elevated';
type InteractionMode = 'orbit' | 'pan';

interface CameraViewPreset {
  id: CameraViewId;
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
  liftY?: number;
}

const CAMERA_VIEWS: CameraViewPreset[] = [
  { id: 'showcase', label: '3/4 Airfield', pos: [6.4, 2.35, 7.2], target: [0, 1.15, 0.25] },
  { id: 'front', label: 'Front', pos: [0, 1.85, 10.6], target: [0, 1.45, 0] },
  { id: 'left', label: 'Left Side', pos: [11.4, 1.65, -0.2], target: [0, 1.38, -0.2] },
  { id: 'right', label: 'Right Side', pos: [-11.4, 1.65, -0.2], target: [0, 1.38, -0.2] },
  { id: 'rear', label: 'Rear', pos: [0, 2.15, -10.2], target: [0, 1.25, 0] },
  { id: 'top', label: 'Overhead', pos: [0, 19.2, 0.08], target: [0, 0.8, -0.35] },
  { id: 'underside', label: 'Underside', pos: [3.6, 0.55, 4.4], target: [0, 2.7, 0.25], liftY: 1.6 },
  { id: 'ground', label: 'Ground Level', pos: [4.8, 0.6, 5.4], target: [0, 1.25, 0.35] },
  { id: 'elevated', label: 'Elevated', pos: [9.4, 4.7, 9.6], target: [-0.8, 1.1, 0] },
];

const DISPLAY_MODES: { id: DisplayModeId; label: string }[] = [
  { id: 'exterior', label: 'Full Exterior' },
  { id: 'closeup', label: 'Close-Up' },
  { id: 'highlight', label: 'Components' },
  { id: 'wireframe', label: 'Wireframe' },
  { id: 'livery', label: 'Paint Schemes' },
];

interface ProjectedAnnotation {
  id: string;
  index: number;
  name: string;
  role: string;
  x: number;
  y: number;
  visible: boolean;
}

function createSoftContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 14, 128, 128, 124);
    grad.addColorStop(0, 'rgba(6, 9, 14, 0.72)');
    grad.addColorStop(0.45, 'rgba(6, 9, 14, 0.35)');
    grad.addColorStop(0.78, 'rgba(6, 9, 14, 0.09)');
    grad.addColorStop(1, 'rgba(6, 9, 14, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function pushCameraOutsideBox(camPos: THREE.Vector3, box: THREE.Box3) {
  if (!box.containsPoint(camPos)) return;
  const dMinX = Math.abs(camPos.x - box.min.x);
  const dMaxX = Math.abs(box.max.x - camPos.x);
  const dMinZ = Math.abs(camPos.z - box.min.z);
  const dMaxZ = Math.abs(box.max.z - camPos.z);
  const dMaxY = Math.abs(box.max.y - camPos.y);
  const minDist = Math.min(dMinX, dMaxX, dMinZ, dMaxZ, dMaxY);
  if (minDist === dMaxY) camPos.y = box.max.y + 0.05;
  else if (minDist === dMinX) camPos.x = box.min.x - 0.05;
  else if (minDist === dMaxX) camPos.x = box.max.x + 0.05;
  else if (minDist === dMinZ) camPos.z = box.min.z - 0.05;
  else camPos.z = box.max.z + 0.05;
}

export const WwiiAircraft3DViewer: React.FC<WwiiAircraft3DViewerProps> = ({
  equipment,
  selectedComponentId,
  onSelectComponent,
  activePaintScheme,
  onSelectPaintScheme,
  focusRequestTick,
  isDarkTheme,
}) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);

  const [displayMode, setDisplayMode] = useState<DisplayModeId>('exterior');
  const [activeView, setActiveView] = useState<CameraViewId>('showcase');
  const [envPreset, setEnvPreset] = useState<AirfieldEnvPresetId>('overcast');
  const [interactionMode, setInteractionMode] = useState<InteractionMode>('orbit');
  const [showAnnotations, setShowAnnotations] = useState<boolean>(false);
  const [hudHidden, setHudHidden] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [hoveredPinId, setHoveredPinId] = useState<string | null>(null);
  const [localPaintId, setLocalPaintId] = useState<string>(
    activePaintScheme?.id || equipment.paintSchemes[0]?.id || 'bob-tls'
  );
  const effectivePaintId = activePaintScheme?.id || localPaintId;
  const effectivePaintIdRef = useRef<string>(effectivePaintId);
  effectivePaintIdRef.current = effectivePaintId;

  useEffect(() => {
    setLocalPaintId(activePaintScheme?.id || equipment.paintSchemes[0]?.id || 'bob-tls');
  }, [equipment.id, equipment.paintSchemes, activePaintScheme?.id]);

  // Interactive Physics & Mechanical States
  const [demoMode, setDemoMode] = useState<AircraftDemoModeId>('stationary');
  const [gearDeployed, setGearDeployed] = useState<boolean>(true);
  const [canopyOpen, setCanopyOpen] = useState<boolean>(false);
  const [followAircraft, setFollowAircraft] = useState<boolean>(true);
  const [mechCapabilities, setMechCapabilities] = useState<{
    hasRetractableGear: boolean;
    fixedGearNote?: string;
    hasSlidingCanopy: boolean;
    canopyLabel: string;
    canopyNote?: string;
  }>({
    hasRetractableGear: equipment.id !== 'ju87-stuka',
    hasSlidingCanopy: equipment.id !== 'avro-lancaster' && equipment.id !== 'b17',
    canopyLabel:
      equipment.id === 'avro-lancaster' || equipment.id === 'b17'
        ? 'Canopy (Fixed)'
        : equipment.id === 'bf109'
          ? 'Canopy (Hinged)'
          : 'Canopy',
  });

  const [loadProgress, setLoadProgress] = useState<{ percent: number | null; kbLoaded: number }>(
    { percent: 0, kbLoaded: 0 }
  );
  const [isModelReady, setIsModelReady] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [annotations, setAnnotations] = useState<ProjectedAnnotation[]>([]);

  // Three.js & Simulation runtime refs
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const airfieldRef = useRef<AirfieldBuildResult | null>(null);
  const contactMeshRef = useRef<THREE.Mesh | null>(null);
  const contactMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const rigRef = useRef<AircraftMechanicalRig | null>(null);
  const simRef = useRef<AircraftPhysicsSimulation | null>(null);
  const lightsRef = useRef<{
    sun: THREE.DirectionalLight;
    fill: THREE.DirectionalLight;
    hemi: THREE.HemisphereLight;
  } | null>(null);
  const compGeoRef = useRef<Record<string, ComponentGeometryData>>({});
  const allModelMeshesRef = useRef<THREE.Mesh[]>([]);
  const animGoalRef = useRef<{
    startPos: THREE.Vector3;
    startTarget: THREE.Vector3;
    pos: THREE.Vector3;
    target: THREE.Vector3;
    startTime: number;
    durationMs: number;
  } | null>(null);

  const isSoftwareGlRef = useRef<boolean>(false);
  const scheduleRenderRef = useRef<(() => void) | null>(null);
  const transientAnimUntilRef = useRef<number>(0);

  const selectedIdRef = useRef<string | null>(selectedComponentId);
  selectedIdRef.current = selectedComponentId;
  const showAnnotationsRef = useRef<boolean>(showAnnotations);
  showAnnotationsRef.current = showAnnotations;
  const demoModeRef = useRef<AircraftDemoModeId>(demoMode);
  demoModeRef.current = demoMode;
  const envPresetRef = useRef<AirfieldEnvPresetId>(envPreset);
  envPresetRef.current = envPreset;
  const followAircraftRef = useRef<boolean>(followAircraft);
  followAircraftRef.current = followAircraft;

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

  // Apply real historical airfield environment preset dynamically without reloading the GLB
  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    const lights = lightsRef.current;
    const airfield = airfieldRef.current;
    if (!scene || !renderer || !lights || !airfield) return;

    const cfg = AIRFIELD_ENV_PRESETS[envPreset];
    lights.sun.color.set(cfg.sunColor);
    lights.sun.intensity = cfg.sunIntensity;
    lights.sun.shadow.radius = cfg.shadowRadius;

    lights.fill.color.set(cfg.fillColor);
    lights.fill.intensity = cfg.fillIntensity;

    lights.hemi.color.set(cfg.hemiSky);
    lights.hemi.groundColor.set(cfg.hemiGround);
    lights.hemi.intensity = cfg.hemiIntensity;

    renderer.toneMappingExposure = cfg.exposure;
    scene.environmentIntensity = cfg.envIntensity;
    scene.background = new THREE.Color(cfg.skyHorizon);
    scene.fog = new THREE.FogExp2(cfg.fogColor, cfg.fogDensity);
    airfield.updateAtmosphere(cfg);

    if (contactMatRef.current) {
      contactMatRef.current.opacity =
        envPreset === 'night' ? 0.56 : envPreset === 'overcast' ? 0.44 : 0.34;
    }
    scheduleRenderRef.current?.();
  }, [envPreset, isModelReady]);

  // Apply highlight to selected component meshes (preserving true PBR materials in Close-Up mode)
  useEffect(() => {
    const meshes = allModelMeshesRef.current;
    if (meshes.length === 0) return;
    const highlighted = new Set<THREE.Mesh>();
    if (displayMode !== 'closeup' && selectedComponentId && compGeoRef.current[selectedComponentId]) {
      compGeoRef.current[selectedComponentId].meshes.forEach((m) => highlighted.add(m));
    }

    const highlightHex = envPreset === 'clear' || envPreset === 'overcast' ? '#d97706' : '#38bdf8';
    meshes.forEach((mesh) => {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((mat) => {
        if (mat instanceof THREE.MeshStandardMaterial) {
          const isGlass = Boolean(mat.userData.isGlass);
          if (highlighted.has(mesh)) {
            mat.emissive.set(highlightHex);
            mat.emissiveIntensity = isGlass ? 0.24 : 0.48;
          } else {
            mat.emissive.set('#000000');
            mat.emissiveIntensity = 0;
          }
        }
      });
    });
    scheduleRenderRef.current?.();
  }, [selectedComponentId, envPreset, isModelReady, displayMode]);

  useEffect(() => {
    scheduleRenderRef.current?.();
  }, [showAnnotations]);

  // Sync historical livery paint scheme & wireframe display mode dynamically
  useEffect(() => {
    const rig = rigRef.current;
    if (!rig || !isModelReady) return;
    rig.setPaintScheme(effectivePaintId);
    scheduleRenderRef.current?.();
  }, [effectivePaintId, isModelReady]);

  useEffect(() => {
    const rig = rigRef.current;
    if (!rig || !isModelReady) return;
    rig.setWireframeMode(displayMode === 'wireframe');
    scheduleRenderRef.current?.();
  }, [displayMode, isModelReady]);

  const startCameraTween = useCallback(
    (nextPos: THREE.Vector3, nextTarget: THREE.Vector3, durationMs = 520) => {
      const camera = cameraRef.current;
      const controls = controlsRef.current;
      if (!camera || !controls) return;
      if (isSoftwareGlRef.current || durationMs <= 0) {
        animGoalRef.current = null;
        camera.position.copy(nextPos);
        controls.target.copy(nextTarget);
        controls.update();
        scheduleRenderRef.current?.();
        return;
      }
      animGoalRef.current = {
        startPos: camera.position.clone(),
        startTarget: controls.target.clone(),
        pos: nextPos,
        target: nextTarget,
        startTime: performance.now(),
        durationMs,
      };
      scheduleRenderRef.current?.();
    },
    []
  );

  const applyCameraView = useCallback(
    (viewId: CameraViewId) => {
      const preset = CAMERA_VIEWS.find((v) => v.id === viewId) || CAMERA_VIEWS[0];
      setActiveView(preset.id);

      const rig = rigRef.current;
      if (rig) {
        rig.setInspectionLift(preset.liftY ?? 0);
        simRef.current?.applyRigVisuals();
      }

      const offsetPos = new THREE.Vector3(preset.pos[0], preset.pos[1], preset.pos[2]);
      const offsetTarget = new THREE.Vector3(
        preset.target[0],
        preset.target[1],
        preset.target[2]
      );
      if (simRef.current && followAircraftRef.current && !preset.liftY) {
        const acPos = new THREE.Vector3();
        simRef.current.getVisualPosition(acPos);
        offsetPos.add(acPos);
        offsetTarget.add(acPos);
      }
      startCameraTween(offsetPos, offsetTarget, 520);
    },
    [startCameraTween]
  );

  const handleSelectDemoMode = useCallback(
    (nextMode: AircraftDemoModeId) => {
      setDemoMode(nextMode);
      demoModeRef.current = nextMode;
      rigRef.current?.setInspectionLift(0);
      const sim = simRef.current;
      const airfield = airfieldRef.current;
      if (sim) {
        sim.setMode(nextMode);
        setGearDeployed(sim.getGearDeployed());
        setCanopyOpen(sim.getCanopyOpen());
        if (airfield) {
          airfield.setWheelChocks(sim.getChockPositions());
        }

        // Position camera cleanly onto aircraft starting frame
        const descriptor = AIRCRAFT_DEMO_MODES.find((d) => d.id === nextMode);
        const acPos = new THREE.Vector3();
        sim.getVisualPosition(acPos);
        if (descriptor?.isMoving) {
          setFollowAircraft(true);
          followAircraftRef.current = true;
          const camOffset =
            nextMode === 'landing'
              ? new THREE.Vector3(9.5, 2.2, 8.8)
              : nextMode === 'takeoff'
                ? new THREE.Vector3(9.8, 2.4, 8.2)
                : new THREE.Vector3(8.5, 2.5, 9.0);
          startCameraTween(
            acPos.clone().add(camOffset),
            acPos.clone().add(new THREE.Vector3(0, 0.9, 0)),
            420
          );
        } else {
          const view = CAMERA_VIEWS.find((v) => v.id === activeView) || CAMERA_VIEWS[0];
          startCameraTween(
            new THREE.Vector3(view.pos[0], view.pos[1], view.pos[2]),
            new THREE.Vector3(view.target[0], view.target[1], view.target[2]),
            420
          );
        }
      }
      transientAnimUntilRef.current = performance.now() + 2600;
      scheduleRenderRef.current?.();
    },
    [activeView, startCameraTween]
  );

  const handleToggleGear = useCallback(() => {
    const sim = simRef.current;
    const rig = rigRef.current;
    if (!sim || !rig) return;
    sim.toggleGear();
    if (rig.spec.hasRetractableGear) {
      setGearDeployed(sim.getGearDeployed());
    }
    if (airfieldRef.current) {
      airfieldRef.current.setWheelChocks(sim.getChockPositions());
    }
    transientAnimUntilRef.current = performance.now() + 2200;
    scheduleRenderRef.current?.();
  }, []);

  const handleToggleCanopy = useCallback(() => {
    const sim = simRef.current;
    const rig = rigRef.current;
    if (!sim || !rig || !rig.spec.hasSlidingCanopy) return;
    sim.toggleCanopy();
    setCanopyOpen(sim.getCanopyOpen());
    transientAnimUntilRef.current = performance.now() + 1800;
    scheduleRenderRef.current?.();
  }, []);

  const frameComponentCloseUp = useCallback(
    (compId: string) => {
      if (rigRef.current) {
        rigRef.current.setInspectionLift(0);
        simRef.current?.applyRigVisuals();
        rigRef.current.physicsRoot.updateMatrixWorld(true);
      }
      const data = compGeoRef.current[compId];
      if (!data) return;

      const worldCenter = new THREE.Vector3();
      data.anchorObj.getWorldPosition(worldCenter);

      // Tailored aviation-museum close-up angles per Spitfire assembly
      let offset = new THREE.Vector3(
        worldCenter.x >= -0.1 ? 1.85 : -1.85,
        0.95,
        worldCenter.z >= 0 ? 2.1 : -1.95
      );
      if (compId === 'cockpit' || compId === 'cockpit-canopy' || compId === 'bubble-canopy' || compId === 'canopy' || compId === 'humpback') {
        offset = new THREE.Vector3(1.52, 0.88, 0.88);
      } else if (compId === 'chin-rad' || compId === 'bmw801' || compId === 'merlin-engine' || compId === 'ha115') {
        offset = new THREE.Vector3(1.58, 0.16, 1.50);
      } else if (compId === 'merlin' || compId === 'engine-nacelles' || compId === 'packard-merlin') {
        offset = new THREE.Vector3(1.95, 0.45, 1.48);
      } else if (compId === 'prophub' || compId === 'propellers' || compId === 'propeller' || compId === 'prop') {
        offset = new THREE.Vector3(1.68, 0.42, 2.38);
      } else if (compId === 'elliptical-wing' || compId === 'main-wings' || compId === 'laminar-wing' || compId === 'gull-wing' || compId === 'wide-wing' || compId === 'thick-wing' || compId === 'butterfly-flaps') {
        offset = new THREE.Vector3(1.65, 2.35, 2.25);
      } else if (compId === 'gear' || compId === 'landing-gear') {
        offset = new THREE.Vector3(1.65, 0.15, 1.75);
      } else if (compId === 'empennage' || compId === 'tail-assembly' || compId === 'tail') {
        offset = new THREE.Vector3(2.25, 0.72, -1.65);
      } else if (compId === 'radiator-intake' || compId === 'fuselage') {
        offset = new THREE.Vector3(2.25, -0.15, 0.65);
      } else {
        const dist = Math.max(data.focusRadius * 2.1, 2.55);
        offset.setLength(dist);
      }

      const pos = worldCenter.clone().add(offset);
      pos.y = Math.max(pos.y, 0.42);
      startCameraTween(pos, worldCenter, 480);
    },
    [startCameraTween]
  );

  const handleSelectDisplayMode = useCallback(
    (nextMode: DisplayModeId) => {
      setDisplayMode(nextMode);
      if (nextMode === 'highlight') {
        setShowAnnotations(true);
      } else if (nextMode === 'exterior' || nextMode === 'wireframe' || nextMode === 'livery') {
        setShowAnnotations(false);
        if (nextMode === 'exterior') {
          onSelectComponent(null, false);
        }
      } else if (nextMode === 'closeup') {
        setShowAnnotations(false);
        const defaultTarget =
          selectedComponentId ||
          equipment.components.find((c) => c.id === 'cockpit')?.id ||
          equipment.components[0]?.id;
        if (defaultTarget) {
          onSelectComponent(defaultTarget, false);
          frameComponentCloseUp(defaultTarget);
        }
      }
    },
    [equipment.components, frameComponentCloseUp, onSelectComponent, selectedComponentId]
  );

  const handlePickPaintScheme = useCallback(
    (scheme: WwiiPaintScheme) => {
      setLocalPaintId(scheme.id);
      onSelectPaintScheme?.(scheme);
    },
    [onSelectPaintScheme]
  );

  useEffect(() => {
    if (focusRequestTick > 0 && selectedComponentId && isModelReady) {
      frameComponentCloseUp(selectedComponentId);
    }
  }, [focusRequestTick, selectedComponentId, isModelReady, frameComponentCloseUp]);

  const handleZoomStep = useCallback(
    (factor: number) => {
      const camera = cameraRef.current;
      const controls = controlsRef.current;
      if (!camera || !controls) return;
      const dir = camera.position.clone().sub(controls.target);
      const nextLen = THREE.MathUtils.clamp(dir.length() * factor, 1.85, 34.0);
      dir.setLength(nextLen);
      const nextPos = controls.target.clone().add(dir);
      nextPos.y = Math.max(nextPos.y, 0.34);
      startCameraTween(nextPos, controls.target.clone(), 280);
    },
    [startCameraTween]
  );

  const handleResetView = useCallback(() => {
    onSelectComponent(null, false);
    setDisplayMode('exterior');
    setShowAnnotations(false);
    setDemoMode('stationary');
    demoModeRef.current = 'stationary';
    rigRef.current?.setInspectionLift(0);
    if (simRef.current) {
      simRef.current.setMode('stationary');
      setGearDeployed(true);
      setCanopyOpen(false);
      airfieldRef.current?.setWheelChocks(simRef.current.getChockPositions());
    }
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

  // Main Three.js + GLTFLoader + cannon-es Aircraft Physics Scene Lifecycle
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
    setDemoMode('stationary');
    demoModeRef.current = 'stationary';
    setGearDeployed(true);
    setCanopyOpen(false);
    animGoalRef.current = null;

    const width = Math.max(mount.clientWidth, 320);
    const height = Math.max(mount.clientHeight, 320);

    // Probe software WebGL (SwiftShader / llvmpipe) to adapt render scheduling cleanly
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const gpu = String(probe.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();
    isSoftwareGlRef.current = isSoftwareGl;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        preserveDrawingBuffer: isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setLoadError('WebGL rendering could not be initialized on this browser.');
      return;
    }

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const initialCfg = AIRFIELD_ENV_PRESETS[envPresetRef.current];
    renderer.toneMappingExposure = initialCfg.exposure;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(initialCfg.skyHorizon);
    scene.fog = new THREE.FogExp2(initialCfg.fogColor, initialCfg.fogDensity);
    sceneRef.current = scene;

    // Neutral studio/outdoor IBL reflection map for aluminum skin, steel props & cockpit Perspex
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = initialCfg.envIntensity;

    const aspect = width / height;
    const camera = new THREE.PerspectiveCamera(
      aspect < 0.85 ? 52 : aspect < 1.1 ? 45 : 40,
      aspect,
      0.12,
      360
    );
    camera.position.set(CAMERA_VIEWS[0].pos[0], CAMERA_VIEWS[0].pos[1], CAMERA_VIEWS[0].pos[2]);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.075;
    controls.minDistance = 1.85;
    controls.maxDistance = 36.0;
    controls.maxPolarAngle = Math.PI * 0.496;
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

    // Outdoor Environmental Lighting (Sun + Sky/Grass Hemisphere + Atmosphere Fill)
    const hemiLight = new THREE.HemisphereLight(
      initialCfg.hemiSky,
      initialCfg.hemiGround,
      initialCfg.hemiIntensity
    );
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(initialCfg.sunColor, initialCfg.sunIntensity);
    sunLight.position.set(initialCfg.sunPos[0], initialCfg.sunPos[1], initialCfg.sunPos[2]);
    sunLight.castShadow = true;
    const shadowSize = isSoftwareGl ? 512 : 2048;
    sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 110;
    sunLight.shadow.camera.left = -16;
    sunLight.shadow.camera.right = 16;
    sunLight.shadow.camera.top = 16;
    sunLight.shadow.camera.bottom = -16;
    sunLight.shadow.bias = -0.00035;
    sunLight.shadow.normalBias = 0.02;
    sunLight.shadow.radius = initialCfg.shadowRadius;
    scene.add(sunLight);
    scene.add(sunLight.target);

    const fillLight = new THREE.DirectionalLight(initialCfg.fillColor, initialCfg.fillIntensity);
    fillLight.position.set(-16, 10, -12);
    scene.add(fillLight);

    lightsRef.current = { sun: sunLight, fill: fillLight, hemi: hemiLight };

    // Build Historical Wartime RAF Airfield Environment (y = 0 runway level)
    const maxAniso = isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const airfield = buildWartimeAirfield(maxAniso);
    airfield.updateAtmosphere(initialCfg);
    scene.add(airfield.group);
    airfieldRef.current = airfield;

    // Ground contact AO shadow oval on the concrete runway surface (tracks aircraft position & altitude)
    const shadowTex = createSoftContactShadowTexture();
    const contactGeo = new THREE.PlaneGeometry(11.0, 8.8);
    const contactMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity:
        envPresetRef.current === 'night' ? 0.56 : envPresetRef.current === 'overcast' ? 0.44 : 0.34,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    contactMatRef.current = contactMat;
    const contactMesh = new THREE.Mesh(contactGeo, contactMat);
    contactMesh.rotation.x = -Math.PI / 2;
    contactMesh.position.y = 0.007;
    contactMeshRef.current = contactMesh;
    scene.add(contactMesh);

    const loader = new GLTFLoader();
    loader.load(
      glbPath,
      (gltf) => {
        if (disposed) return;
        const root = gltf.scene;
        const rig = buildAircraftMechanicalRig(root, equipment, isSoftwareGl);
        const sim = new AircraftPhysicsSimulation(rig);

        rigRef.current = rig;
        simRef.current = sim;
        compGeoRef.current = rig.componentMap;
        allModelMeshesRef.current = rig.allMeshes;

        rig.setPaintScheme(effectivePaintIdRef.current);

        if (typeof window !== 'undefined') {
          (window as unknown as Record<string, unknown>).__chronosSpitfireDebug = {
            getGroundAudit: () => rig.getGroundAudit(),
            getVisibleMeshesCount: () => rig.allMeshes.filter((m) => m.visible).length,
          };
        }

        setMechCapabilities({
          hasRetractableGear: rig.spec.hasRetractableGear,
          fixedGearNote: rig.spec.fixedGearNote,
          hasSlidingCanopy: rig.spec.hasSlidingCanopy,
          canopyLabel: rig.spec.canopyLabel,
          canopyNote: rig.spec.canopyNote,
        });

        scene.add(rig.physicsRoot);
        airfield.setWheelChocks(sim.getChockPositions());

        if (!isSoftwareGl) {
          renderer.compile(scene, camera);
        }
        setIsModelReady(true);
        scheduleRenderRef.current?.();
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
          `Could not download 3D model asset (${glbPath}). Switching to temporary technical schematic.`
        );
      }
    );

    // Raycast component selection on click without drag
    const raycaster = new THREE.Raycaster();
    const pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos.x = e.clientX;
      pointerDownPos.y = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 5) return;
      const rig = rigRef.current;
      if (!rig) return;
      const rect = renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(rig.physicsRoot.children, true);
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

    let lastCanvasW = width;
    let lastCanvasH = height;
    const ro = new ResizeObserver(() => {
      if (!mountRef.current) return;
      const w = Math.max(mountRef.current.clientWidth, 240);
      const h = Math.max(mountRef.current.clientHeight, 240);
      if (w === lastCanvasW && h === lastCanvasH) return;
      lastCanvasW = w;
      lastCanvasH = h;
      const asp = w / h;
      camera.fov = asp < 0.85 ? 52 : asp < 1.1 ? 45 : 40;
      camera.aspect = asp;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderFrame();
    });
    ro.observe(mount);

    let lastPinCheck = 0;
    let totalTimeSec = 0;
    let lastFrameMs = performance.now();
    const tempVec = new THREE.Vector3();
    const prevAircraftPos = new THREE.Vector3();
    const curAircraftPos = new THREE.Vector3();
    const deltaAircraftPos = new THREE.Vector3();
    const coreBoxTemp = new THREE.Box3();
    const dustBuffer: DustEmitEvent[] = [];
    let frameId = 0;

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
        data.anchorObj.getWorldPosition(tempVec);
        tempVec.project(camera);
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

      candidates.sort((a, b) => b.priority - a.priority || a.depth - b.depth);

      const placed: { x: number; y: number }[] = [];
      const cx = rect.width * 0.5;
      const cy = rect.height * 0.5;

      const resolved: ProjectedAnnotation[] = candidates.map((cand) => {
        let px = cand.x;
        let py = cand.y;
        let overlaps = placed.some((p) => Math.hypot(p.x - px, p.y - py) < minSpacing);

        if (overlaps) {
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

      resolved.sort((a, b) => a.index - b.index);
      setAnnotations(resolved);
    };

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 30);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          cb();
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const isContinuousAnimationActive = () => {
      if (demoModeRef.current !== 'stationary') return true;
      if (performance.now() < transientAnimUntilRef.current) return true;
      return Boolean(animGoalRef.current);
    };

    const renderFrame = () => {
      const nowMs = performance.now();
      const dt = Math.min(Math.max((nowMs - lastFrameMs) / 1000, 0.001), 0.05);
      lastFrameMs = nowMs;
      totalTimeSec += dt;

      const sim = simRef.current;
      const rig = rigRef.current;
      const cfg = AIRFIELD_ENV_PRESETS[envPresetRef.current];

      if (sim && rig) {
        sim.getVisualPosition(prevAircraftPos);
        sim.step(dt);
        sim.getVisualPosition(curAircraftPos);

        // Drain queued propwash/touchdown dust events cleanly
        sim.consumeDustEvents(dustBuffer);
        if (dustBuffer.length > 0) {
          airfield.emitDust(dustBuffer);
          dustBuffer.length = 0;
        }

        // Dynamic follow camera shift (preserves user free orbit around moving aircraft!)
        deltaAircraftPos.copy(curAircraftPos).sub(prevAircraftPos);
        if (
          followAircraftRef.current &&
          !animGoalRef.current &&
          deltaAircraftPos.lengthSq() > 1e-8
        ) {
          camera.position.add(deltaAircraftPos);
          controls.target.add(deltaAircraftPos);
        }

        // Dynamic ground contact shadow altitude response (including inspection lift height)
        const alt = rig.physicsRoot.position.y;
        contactMesh.position.set(curAircraftPos.x, 0.007, curAircraftPos.z);
        const altScale = 1 + alt * 0.11;
        contactMesh.scale.set(altScale, altScale, 1);
        const baseOp =
          envPresetRef.current === 'night'
            ? 0.56
            : envPresetRef.current === 'overcast'
              ? 0.44
              : 0.34;
        contactMat.opacity = baseOp / (1 + alt * 0.36);

        // Keep directional shadow frustum tracking aircraft seamlessly across the airfield & sky
        sunLight.target.position.set(curAircraftPos.x, 0, curAircraftPos.z);
        sunLight.position.set(
          curAircraftPos.x + cfg.sunPos[0],
          cfg.sunPos[1] + alt * 0.5,
          curAircraftPos.z + cfg.sunPos[2]
        );
      }

      airfield.updateEffects(dt, totalTimeSec, camera, !isSoftwareGl || isContinuousAnimationActive());

      const wasAnimating = Boolean(animGoalRef.current);
      if (animGoalRef.current) {
        const goal = animGoalRef.current;
        const u =
          goal.durationMs <= 0
            ? 1
            : THREE.MathUtils.clamp((performance.now() - goal.startTime) / goal.durationMs, 0, 1);
        const eased = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
        camera.position.lerpVectors(goal.startPos, goal.pos, eased);
        controls.target.lerpVectors(goal.startTarget, goal.target, eased);
        if (u >= 1) {
          camera.position.copy(goal.pos);
          controls.target.copy(goal.target);
          animGoalRef.current = null;
        }
      }

      controls.update();

      // Hard Camera Collision Enforcement: keep camera above concrete & outside hangars/tower/aircraft core
      if (camera.position.y < 0.34) camera.position.y = 0.34;
      if (controls.target.y < 0.15) controls.target.y = 0.15;
      const lateralDist = Math.hypot(camera.position.x, camera.position.z);
      if (lateralDist > 115) {
        const scale = 115 / lateralDist;
        camera.position.x *= scale;
        camera.position.z *= scale;
      }
      airfield.colliders.forEach((box) => pushCameraOutsideBox(camera.position, box));
      if (rig) {
        rig.getCoreColliderBox(coreBoxTemp);
        pushCameraOutsideBox(camera.position, coreBoxTemp);
      }

      renderer.render(scene, camera);

      const now = performance.now();
      const justFinished = wasAnimating && !animGoalRef.current;
      if (
        Object.keys(compGeoRef.current).length > 0 &&
        (isSoftwareGl || justFinished || now - lastPinCheck > 70)
      ) {
        lastPinCheck = now;
        projectAnnotations(renderer.domElement.getBoundingClientRect());
      }
    };

    let softwareRendering = false;
    let softwareDirty = false;
    const requestSoftwareRender = () => {
      if (disposed || !isSoftwareGl) return;
      if (softwareRendering) {
        softwareDirty = true;
        return;
      }
      softwareRendering = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderFrame();
        if (isContinuousAnimationActive()) {
          afterDraw(() => {
            softwareRendering = false;
            if (!disposed && (softwareDirty || isContinuousAnimationActive())) {
              softwareDirty = false;
              requestSoftwareRender();
            }
          });
        } else {
          softwareRendering = false;
          if (!disposed && softwareDirty) {
            softwareDirty = false;
            requestSoftwareRender();
          }
        }
      });
    };

    const tick = () => {
      if (disposed) return;
      renderFrame();
      frameId = requestAnimationFrame(tick);
    };

    if (isSoftwareGl) {
      scheduleRenderRef.current = requestSoftwareRender;
      controls.addEventListener('change', requestSoftwareRender);
      requestSoftwareRender();
    } else {
      scheduleRenderRef.current = null;
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      scheduleRenderRef.current = null;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', stopAutoCam);
      controls.removeEventListener('change', requestSoftwareRender);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();

      rigRef.current?.dispose();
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

      airfield.dispose();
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
      airfieldRef.current = null;
      contactMeshRef.current = null;
      contactMatRef.current = null;
      rigRef.current = null;
      simRef.current = null;
      lightsRef.current = null;
      compGeoRef.current = {};
      allModelMeshesRef.current = [];
    };
  }, [equipment.id, equipment.glbPath]);

  const showFallbackSchematic = !hasGlb || Boolean(loadError);
  const activeDemoDescriptor = useMemo(
    () => AIRCRAFT_DEMO_MODES.find((d) => d.id === demoMode) || AIRCRAFT_DEMO_MODES[0],
    [demoMode]
  );

  const envPresetIcon = (id: AirfieldEnvPresetId) => {
    if (id === 'overcast') return <CloudRain size={12} />;
    if (id === 'clear') return <Sun size={12} />;
    if (id === 'sunset') return <Sunset size={12} />;
    return <Moon size={12} />;
  };

  return (
    <div
      ref={wrapperRef}
      className={cn(
        'relative rounded-2xl border overflow-hidden flex flex-col shadow-2xl',
        isFullscreen ? 'h-screen w-screen rounded-none' : 'min-h-[620px] sm:h-[680px] lg:h-[710px]',
        isDarkTheme
          ? 'bg-[#0b1018] border-slate-700/80 text-slate-100'
          : 'bg-[#17120c] border-amber-900/50 text-amber-50'
      )}
    >
      {/* Clean Museum Top Header Bar + Historical Atmosphere Switcher */}
      <div
        className={cn(
          'flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b z-20',
          isDarkTheme ? 'bg-slate-950/95 border-slate-800' : 'bg-[#211810]/95 border-amber-900/40'
        )}
      >
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-400">
            {equipment.country === 'United States'
              ? 'USAAF Wartime Station (Britain)'
              : equipment.country === 'Germany'
                ? 'Luftwaffe Forward Airfield Station'
                : equipment.country === 'Japan'
                  ? equipment.id === 'ki43-hayabusa'
                    ? 'Imperial Japanese Army Airfield'
                    : 'IJNAS Naval Air Station'
                  : 'RAF Wartime Airfield Station'}{' '}
            · {equipment.country}
          </p>
          <h3 className="text-sm sm:text-base font-black truncate">
            {equipment.name}{' '}
            <span className="font-normal text-xs opacity-75">· {equipment.designation}</span>
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* 5 Required Museum Display Modes */}
          {!showFallbackSchematic && isModelReady && (
            <div className="flex flex-wrap items-center rounded-lg border border-slate-700/90 bg-black/55 p-0.5 gap-0.5">
              {DISPLAY_MODES.map((dm) => {
                const active = displayMode === dm.id;
                const icon =
                  dm.id === 'exterior' ? (
                    <Layers size={11} />
                  ) : dm.id === 'closeup' ? (
                    <Focus size={11} />
                  ) : dm.id === 'highlight' ? (
                    <Eye size={11} />
                  ) : dm.id === 'wireframe' ? (
                    <Grid size={11} />
                  ) : (
                    <Palette size={11} />
                  );
                return (
                  <button
                    key={dm.id}
                    type="button"
                    onClick={() => handleSelectDisplayMode(dm.id)}
                    className={cn(
                      'px-2 py-1 rounded text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer',
                      active
                        ? 'bg-cyan-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    )}
                  >
                    {icon}
                    <span>{dm.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Historical Airfield Atmosphere Presets */}
          {!showFallbackSchematic && (
            <div className="flex flex-wrap items-center rounded-lg border border-slate-700/90 bg-black/45 p-0.5 gap-0.5">
              {(Object.keys(AIRFIELD_ENV_PRESETS) as AirfieldEnvPresetId[]).map((presetKey) => {
                const cfg = AIRFIELD_ENV_PRESETS[presetKey];
                const active = envPreset === presetKey;
                return (
                  <button
                    key={presetKey}
                    type="button"
                    onClick={() => setEnvPreset(presetKey)}
                    title={cfg.label}
                    className={cn(
                      'px-2 py-1 rounded text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer',
                      active
                        ? 'bg-amber-500 text-stone-950'
                        : 'text-slate-300 hover:text-white'
                    )}
                  >
                    {envPresetIcon(presetKey)}
                    <span>{cfg.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* HUD Collapse Toggle */}
          {!showFallbackSchematic && (
            <button
              type="button"
              onClick={() => setHudHidden((v) => !v)}
              title={hudHidden ? 'Show viewer controls' : 'Hide HUD for clean aircraft inspection'}
              className={cn(
                'px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 border cursor-pointer transition-colors',
                hudHidden
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                  : 'border-slate-700 text-slate-300 hover:border-slate-500'
              )}
            >
              {hudHidden ? <SlidersHorizontal size={13} /> : <EyeOff size={13} />}
              <span>{hudHidden ? 'Show HUD' : 'Clean View'}</span>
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

      {/* Central Unobstructed Airfield Viewport */}
      <div className="relative flex-1 min-h-[300px] sm:min-h-[360px] overflow-hidden">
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
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#0b1018]/92 px-6 text-center">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-300">
                  {equipment.country === 'United States'
                    ? 'Preparing USAAF Airfield & Physics Airframe'
                    : equipment.country === 'Germany'
                      ? 'Preparing Luftwaffe Field Airfield & Airframe'
                      : equipment.country === 'Japan'
                        ? equipment.id === 'ki43-hayabusa'
                          ? 'Preparing JAAF Field Airfield & Airframe'
                          : 'Preparing IJNAS Airfield & Airframe'
                        : 'Preparing RAF Airfield & Physics Airframe'}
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
                          : 'bg-slate-950/90 text-slate-100 border-amber-300/80 hover:border-cyan-300 hover:scale-110'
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

            {/* Fullscreen quick component readout */}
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
          <div
            key="fallback-stage"
            className="w-full h-full overflow-y-auto p-4 sm:p-6 bg-[#06101c] flex flex-col justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-950/45 border border-amber-600/50 text-amber-100">
              <AlertCircle size={16} className="text-amber-400 shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-bold">
                  {loadError
                    ? '3D Airfield Viewport Unavailable — Temporary Orthographic Schematic'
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

      {/* Mode-Contextual Sub-Bar: Paint Schemes / Close-Up Assemblies / Underside Inspection Notice */}
      {!showFallbackSchematic && isModelReady && !hudHidden && displayMode === 'livery' && (
        <div
          className={cn(
            'flex flex-col gap-2 px-3.5 py-2.5 border-t text-xs z-20',
            isDarkTheme ? 'bg-slate-900/95 border-slate-800' : 'bg-[#1a130c]/95 border-amber-900/40'
          )}
        >
          {equipment.id === 'ju87-stuka' ? (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1 shrink-0">
                  <Palette size={12} /> Documented Historical Liveries:
                </span>
                <span className="text-[11px] text-slate-300 leading-snug">
                  {equipment.paintSchemes.find((s) => s.id === effectivePaintId)?.notes}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {equipment.paintSchemes.map((scheme) => {
                  const active = effectivePaintId === scheme.id;
                  const underHex =
                    scheme.id === 'med-tropical' ? '#759ab5' : '#7395ab';
                  return (
                    <button
                      key={scheme.id}
                      type="button"
                      onClick={() => handlePickPaintScheme(scheme)}
                      className={cn(
                        'p-2 rounded-lg border text-left flex items-center gap-2.5 cursor-pointer transition-colors',
                        active
                          ? 'bg-amber-500/20 border-amber-400 text-amber-50'
                          : 'bg-black/35 border-slate-700/80 text-slate-200 hover:border-slate-500'
                      )}
                    >
                      {/* Thumbnail Livery Preview: Ju 87B-2 Profile & Wing Camouflage Swatch */}
                      <svg
                        viewBox="0 0 68 38"
                        className="w-16 h-9 shrink-0 rounded border border-white/15 bg-slate-950"
                        aria-hidden="true"
                      >
                        <rect width="68" height="24" fill={scheme.primaryHex} />
                        <polygon points="0,0 28,0 18,24 0,24" fill={scheme.secondaryHex} opacity="0.72" />
                        <rect y="24" width="68" height="14" fill={underHex} />
                        {/* Stuka silhouette profile */}
                        <path
                          d="M 8 22 L 26 20 L 31 15 L 43 15 L 48 19 L 60 19 L 62 22 L 56 26 L 34 26 L 28 31 L 24 31 L 25 25 L 11 24 L 8 13 L 13 13 L 16 20 Z"
                          fill={scheme.primaryHex}
                          stroke="rgba(255,255,255,0.45)"
                          strokeWidth="0.9"
                        />
                        {/* Theatre accent band / nose / wingtip */}
                        <rect x="53" y="19" width="7" height="5" fill={scheme.accentHex} />
                        <rect x="17" y="19.5" width="3" height="5" fill={scheme.accentHex} />
                        {/* Mini Balkenkreuz mark */}
                        <path
                          d="M 22 20.5 H 26 V 24.5 H 22 Z"
                          fill="none"
                          stroke="#f8fafc"
                          strokeWidth="1.2"
                        />
                        <path d="M 24 20.8 V 24.2 M 22.3 22.5 H 25.7" stroke="#0f172a" strokeWidth="1.1" />
                      </svg>
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold leading-tight truncate">{scheme.name}</p>
                        <p className="text-[10px] text-amber-300/90 leading-tight mt-0.5 truncate">
                          {scheme.theatre}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : equipment.id === 'fw190' ? (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1 shrink-0">
                  <Palette size={12} /> Documented Historical Liveries:
                </span>
                <span className="text-[11px] text-slate-300 leading-snug">
                  {equipment.paintSchemes.find((s) => s.id === effectivePaintId)?.notes}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {equipment.paintSchemes.map((scheme) => {
                  const active = effectivePaintId === scheme.id;
                  const underHex =
                    scheme.id === 'late-reich' ? '#92a194' : '#8598a6';
                  return (
                    <button
                      key={scheme.id}
                      type="button"
                      onClick={() => handlePickPaintScheme(scheme)}
                      className={cn(
                        'p-2 rounded-lg border text-left flex items-center gap-2.5 cursor-pointer transition-colors',
                        active
                          ? 'bg-amber-500/20 border-amber-400 text-amber-50'
                          : 'bg-black/35 border-slate-700/80 text-slate-200 hover:border-slate-500'
                      )}
                    >
                      {/* Thumbnail Livery Preview: Fw 190 A-8 Profile & BMW 801 Camouflage Swatch */}
                      <svg
                        viewBox="0 0 68 38"
                        className="w-16 h-9 shrink-0 rounded border border-white/15 bg-slate-950"
                        aria-hidden="true"
                      >
                        <rect width="68" height="22" fill={scheme.primaryHex} />
                        <polygon points="0,0 31,0 20,22 0,22" fill={scheme.secondaryHex} opacity="0.78" />
                        <rect y="22" width="68" height="16" fill={underHex} />
                        {/* Soft flank mottling preview */}
                        <circle cx="24" cy="24.5" r="1.3" fill={scheme.primaryHex} opacity="0.65" />
                        <circle cx="31" cy="24.8" r="1.4" fill={scheme.secondaryHex} opacity="0.65" />
                        <circle cx="38" cy="24.4" r="1.2" fill={scheme.primaryHex} opacity="0.6" />
                        {/* Fw 190 A-8 compact radial fuselage + cantilever tail + bubble canopy */}
                        <path
                          d="M 8 22 L 10 10 L 16 10 L 18 18 L 28 18 L 32 14.5 L 40 14.5 L 44 17.5 L 57 17.5 L 59 19 L 62 21.5 L 59 25 L 56 26.5 L 25 26 L 14 25 L 11 28 L 8 28 L 9.5 23 Z"
                          fill={scheme.primaryHex}
                          stroke="rgba(255,255,255,0.45)"
                          strokeWidth="0.9"
                        />
                        {/* RLM 76 underside hull & spinner nose cone */}
                        <path
                          d="M 18 22.5 L 57 22.5 L 56 26.3 L 25 25.8 L 14 24.7 Z"
                          fill={underHex}
                          opacity="0.92"
                        />
                        <polygon points="59,19.2 64.5,22 59,24.8" fill="#232925" />
                        <line x1="60" y1="20.6" x2="63" y2="23.1" stroke="#f8fafc" strokeWidth="0.9" />
                        {/* Scheme-specific theatre bands & trim */}
                        {scheme.id === 'late-reich' && (
                          <>
                            <rect x="19" y="18.2" width="2" height="7" fill="#dc2626" />
                            <rect x="21" y="18.2" width="2" height="7" fill="#f8fafc" />
                            <rect x="23" y="18.2" width="2" height="7" fill="#dc2626" />
                          </>
                        )}
                        {scheme.id === 'grau-1944' && (
                          <rect x="20" y="18.2" width="4" height="7" fill="#dce3e8" opacity="0.85" />
                        )}
                        {scheme.id === 'ostfront-1944' && (
                          <>
                            <rect x="20" y="18.2" width="4.2" height="7" fill="#eab308" />
                            <polygon points="50,23.2 58.5,23.2 57.5,26.4 50,26.2" fill="#eab308" />
                          </>
                        )}
                        {scheme.id === 'jg26-abbeyville' && (
                          <>
                            <rect x="55" y="17.8" width="2.5" height="4.5" fill="#111827" />
                            <rect x="55" y="19.5" width="2.5" height="2" fill="#f8fafc" />
                            <polygon points="50,23.2 58.5,23.2 57.5,26.4 50,26.2" fill="#f59e0b" />
                            <rect x="9.8" y="11" width="3.5" height="7" fill="#f59e0b" />
                          </>
                        )}
                        {/* Mini Balkenkreuz mark */}
                        <path
                          d="M 27 19.8 H 31.5 V 24.3 H 27 Z"
                          fill="none"
                          stroke="#f8fafc"
                          strokeWidth="1.2"
                        />
                        <path d="M 29.25 20.1 V 24 M 27.3 22.05 H 31.2" stroke="#0f172a" strokeWidth="1.15" />
                      </svg>
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold leading-tight truncate">{scheme.name}</p>
                        <p className="text-[10px] text-amber-300/90 leading-tight mt-0.5 truncate">
                          {scheme.theatre}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : equipment.id === 'hurricane' ? (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1 shrink-0">
                  <Palette size={12} /> Documented Historical Liveries:
                </span>
                <span className="text-[11px] text-slate-300 leading-snug">
                  {equipment.paintSchemes.find((s) => s.id === effectivePaintId)?.notes}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {equipment.paintSchemes.map((scheme) => {
                  const active = effectivePaintId === scheme.id;
                  const underHex =
                    scheme.id === 'early-bef-1940'
                      ? '#15181b'
                      : scheme.id === 'daf-trop-1941'
                        ? '#4d7599'
                        : '#9eb3a0';
                  const spinHex =
                    scheme.id === 'daf-trop-1941'
                      ? '#8c2822'
                      : scheme.id === 'sqn-242-bader'
                        ? '#9eb3a0'
                        : '#181a1d';
                  const sqnCode =
                    scheme.id === 'early-bef-1940'
                      ? 'JX'
                      : scheme.id === 'daf-trop-1941'
                        ? 'OS'
                        : scheme.id === 'sqn-242-bader'
                          ? 'LE'
                          : 'RF';
                  return (
                    <button
                      key={scheme.id}
                      type="button"
                      onClick={() => handlePickPaintScheme(scheme)}
                      className={cn(
                        'p-2 rounded-lg border text-left flex items-center gap-2.5 cursor-pointer transition-colors',
                        active
                          ? 'bg-amber-500/20 border-amber-400 text-amber-50'
                          : 'bg-black/35 border-slate-700/80 text-slate-200 hover:border-slate-500'
                      )}
                    >
                      {/* Thumbnail Livery Preview: Hawker Hurricane Mk I Profile, Roundel & Fin Flash */}
                      <svg
                        viewBox="0 0 68 38"
                        className="w-16 h-9 shrink-0 rounded border border-white/15 bg-slate-950"
                        aria-hidden="true"
                      >
                        <rect width="68" height="23" fill={scheme.primaryHex} />
                        <polygon points="0,0 32,0 22,23 0,23" fill={scheme.secondaryHex} opacity="0.82" />
                        <rect y="23" width="68" height="15" fill={underHex} />
                        {scheme.id === 'early-bef-1940' && (
                          <rect x="34" y="23" width="34" height="15" fill="#d8dad5" />
                        )}
                        {/* Hurricane Mk I humped canopy + Merlin nose + rounded tail silhouette */}
                        <path
                          d="M 7 22 L 9 11 Q 12 9 15 11 L 17 17.5 L 27 17.5 L 31 13.5 L 40 13.5 L 44 17 L 58 17.8 L 62 20.5 L 59 24.5 L 43 26.2 L 33 26.2 L 30 24.8 L 12 24.2 L 7 23 Z"
                          fill={scheme.primaryHex}
                          stroke="rgba(255,255,255,0.45)"
                          strokeWidth="0.9"
                        />
                        {/* Underside belly + radiator bath */}
                        <path
                          d="M 12 22.8 L 58 22.5 L 57 24.6 L 42 26 L 33 26 L 30 24.2 L 12 24 Z"
                          fill={underHex}
                          opacity="0.95"
                        />
                        {/* Optional Vokes Desert Chin Filter on DAF Trop */}
                        {scheme.id === 'daf-trop-1941' && (
                          <path d="M 48 24.2 L 58.5 24.2 L 58.5 26.4 L 49.5 26.2 Z" fill="#9b7d46" />
                        )}
                        {/* Spinner cone */}
                        <polygon points="59,18.2 64.5,20.8 59,23.8" fill={spinHex} />
                        {/* Sky rear fuselage band (1940 BoB standard) */}
                        {(scheme.id === 'bob-303' || scheme.id === 'sqn-242-bader') && (
                          <rect x="17.5" y="17.7" width="3.5" height="6.2" fill="#9eb3a0" />
                        )}
                        {/* Fin flash or full-rudder stripes */}
                        {scheme.id === 'early-bef-1940' ? (
                          <>
                            <rect x="8.2" y="11.2" width="1.4" height="10.5" fill="#1d4ed8" />
                            <rect x="9.6" y="11.2" width="1.4" height="10.5" fill="#f8fafc" />
                            <rect x="11.0" y="11.2" width="1.4" height="10.5" fill="#dc2626" />
                          </>
                        ) : (
                          <>
                            <rect x="11.4" y="12.2" width="1.2" height="4.8" fill="#1d4ed8" />
                            <rect x="12.6" y="12.2" width="1.2" height="4.8" fill="#f8fafc" />
                            <rect x="13.8" y="12.2" width="1.2" height="4.8" fill="#dc2626" />
                          </>
                        )}
                        {/* RAF Type A1 Roundel */}
                        <circle cx="28" cy="20.8" r="3.1" fill="#eab308" />
                        <circle cx="28" cy="20.8" r="2.5" fill="#1e3a8a" />
                        <circle cx="28" cy="20.8" r="1.5" fill="#f8fafc" />
                        <circle cx="28" cy="20.8" r="0.7" fill="#dc2626" />
                        <text
                          x="36"
                          y="22.1"
                          fontSize="4.2"
                          fontWeight="bold"
                          fill="#cbd5e1"
                          textAnchor="middle"
                        >
                          {sqnCode}
                        </text>
                      </svg>
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold leading-tight truncate">{scheme.name}</p>
                        <p className="text-[10px] text-amber-300/90 leading-tight mt-0.5 truncate">
                          {scheme.theatre}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : equipment.id === 'ki43-hayabusa' ? (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1 shrink-0">
                  <Palette size={12} /> Documented Historical Liveries:
                </span>
                <span className="text-[11px] text-slate-300 leading-snug">
                  {equipment.paintSchemes.find((s) => s.id === effectivePaintId)?.notes}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5 gap-2">
                {equipment.paintSchemes.map((scheme) => {
                  const active = effectivePaintId === scheme.id;
                  const underHex =
                    scheme.id === 'early-grey-1942'
                      ? '#7d8570'
                      : scheme.id === 'late-green-23rd'
                        ? '#8c9485'
                        : '#abb3ba';
                  const spinHex =
                    scheme.id === 'late-green-23rd' ? '#2e2420' : '#b2b9c0';
                  const hasWhiteRim =
                    scheme.id === 'late-green-23rd' || scheme.id === 'burma-64th-hinoki';
                  return (
                    <button
                      key={scheme.id}
                      type="button"
                      onClick={() => handlePickPaintScheme(scheme)}
                      className={cn(
                        'p-2 rounded-lg border text-left flex items-center gap-2 cursor-pointer transition-colors',
                        active
                          ? 'bg-amber-500/20 border-amber-400 text-amber-50'
                          : 'bg-black/35 border-slate-700/80 text-slate-200 hover:border-slate-500'
                      )}
                    >
                      {/* Thumbnail Livery Preview: Nakajima Ki-43-II Hayabusa Profile & Sentai Markings */}
                      <svg
                        viewBox="0 0 68 38"
                        className="w-16 h-9 shrink-0 rounded border border-white/15 bg-slate-950"
                        aria-hidden="true"
                      >
                        <rect width="68" height="22.5" fill={scheme.primaryHex} />
                        {scheme.id === 'burma-50th-anabuki' && (
                          <>
                            <rect width="68" height="22.5" fill="#abb3ba" />
                            <ellipse cx="14" cy="11" rx="9" ry="5.5" fill="#32422a" opacity="0.88" />
                            <ellipse cx="34" cy="12" rx="11" ry="6" fill="#32422a" opacity="0.88" />
                            <ellipse cx="55" cy="11" rx="9" ry="5.5" fill="#32422a" opacity="0.88" />
                          </>
                        )}
                        <rect y="22.5" width="68" height="15.5" fill={underHex} />
                        {/* Slender Ki-43-II fuselage + tall rounded aft fin + raised semi-bubble canopy + Ha-115 cowl */}
                        <path
                          d="M 6 22 Q 7 11 11.5 11 Q 15 11 16 18 L 28.5 18 L 32 14.2 L 40.5 14.2 L 44.5 17.5 L 58 17.8 L 60.5 21 L 58 24.5 L 44 25 L 13 24.4 L 9 28.5 L 7 28.5 L 8.2 24 Z"
                          fill={scheme.id === 'burma-50th-anabuki' ? '#abb3ba' : scheme.primaryHex}
                          stroke="rgba(255,255,255,0.45)"
                          strokeWidth="0.85"
                        />
                        {scheme.id === 'burma-50th-anabuki' && (
                          <>
                            <circle cx="24" cy="19.8" r="2.2" fill="#32422a" opacity="0.85" />
                            <circle cx="31" cy="20.4" r="2.0" fill="#32422a" opacity="0.85" />
                            <circle cx="48" cy="20.1" r="2.6" fill="#32422a" opacity="0.85" />
                            <circle cx="54" cy="20.5" r="2.2" fill="#32422a" opacity="0.85" />
                          </>
                        )}
                        {/* Lower fuselage half */}
                        <path
                          d="M 13 22 L 58 22.2 L 57.5 24.4 L 44 24.8 L 13 24.2 Z"
                          fill={underHex}
                          opacity="0.94"
                        />
                        {/* Matte black nose anti-glare strip */}
                        {(scheme.id === 'early-grey-1942' || scheme.id === 'nmf-248th-1944') && (
                          <path d="M 44.5 17.6 L 57.5 17.9 L 57.5 19.3 L 44.5 19 Z" fill="#17191c" />
                        )}
                        {/* Yellow leading-edge IFF strip marker */}
                        {scheme.id !== 'early-grey-1942' && (
                          <rect x="42" y="22.8" width="6.5" height="1.8" fill="#eab308" />
                        )}
                        {/* Spinner cone */}
                        <polygon points="58.5,18.4 64.2,21.1 58.5,23.8" fill={spinHex} />
                        {/* Home-Defense / Burma White Fuselage Band */}
                        {(scheme.id === 'late-green-23rd' || scheme.id === 'burma-64th-hinoki') && (
                          <rect x="19.5" y="18.1" width="3.2" height="6.1" fill="#e5e3d6" />
                        )}
                        {/* Sentai Tail Markings */}
                        {scheme.id === 'early-grey-1942' && (
                          <>
                            <line x1="8.2" y1="14" x2="14.5" y2="17" stroke="#b91c1c" strokeWidth="1.3" />
                            <line x1="8.2" y1="16.8" x2="14.5" y2="19.8" stroke="#b91c1c" strokeWidth="1.3" />
                          </>
                        )}
                        {scheme.id === 'late-green-23rd' && (
                          <polyline
                            points="13.5,13.2 8.8,15.8 13.5,18.4"
                            fill="none"
                            stroke="#f1efe6"
                            strokeWidth="1.25"
                          />
                        )}
                        {scheme.id === 'nmf-248th-1944' && (
                          <>
                            <line x1="14" y1="12.6" x2="8.8" y2="15.2" stroke="#b91c1c" strokeWidth="1.15" />
                            <line x1="14.2" y1="14.8" x2="8.4" y2="16.9" stroke="#b91c1c" strokeWidth="1.15" />
                            <line x1="14.4" y1="17" x2="8.2" y2="18.6" stroke="#b91c1c" strokeWidth="1.15" />
                          </>
                        )}
                        {scheme.id === 'burma-64th-hinoki' && (
                          <>
                            <polyline
                              points="13.6,12.5 8.4,17.7 11.2,17.7 8.4,17.7 8.4,14.9"
                              fill="none"
                              stroke="#f1efe6"
                              strokeWidth="2.1"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                            <polyline
                              points="13.6,12.5 8.4,17.7 11.2,17.7 8.4,17.7 8.4,14.9"
                              fill="none"
                              stroke="#b91c1c"
                              strokeWidth="1.15"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </>
                        )}
                        {scheme.id === 'burma-50th-anabuki' && (
                          <polyline
                            points="18.2,21.5 14,19.4 11,16.4 12.6,16.1 8.4,12.2"
                            fill="none"
                            stroke="#f8fafc"
                            strokeWidth="1.35"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        )}
                        {/* Fuselage Hinomaru */}
                        {hasWhiteRim && <circle cx="27.2" cy="21" r="2.75" fill="#e5e3d6" />}
                        <circle
                          cx="27.2"
                          cy="21"
                          r={scheme.id === 'burma-50th-anabuki' ? 1.85 : 2.3}
                          fill="#b91c1c"
                        />
                      </svg>
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold leading-tight truncate">{scheme.name}</p>
                        <p className="text-[10px] text-amber-300/90 leading-tight mt-0.5 truncate">
                          {scheme.theatre}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 mr-1 flex items-center gap-1">
                  <Palette size={12} /> Historical Paint Schemes:
                </span>
                {equipment.paintSchemes.map((scheme) => {
                  const active = effectivePaintId === scheme.id;
                  return (
                    <button
                      key={scheme.id}
                      type="button"
                      onClick={() => handlePickPaintScheme(scheme)}
                      className={cn(
                        'px-2.5 py-1 rounded-md text-[11px] font-semibold border flex items-center gap-1.5 cursor-pointer transition-colors',
                        active
                          ? 'bg-amber-500 text-stone-950 border-amber-300'
                          : 'border-slate-700 text-slate-200 hover:border-slate-500'
                      )}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-white/40 inline-block"
                        style={{ backgroundColor: scheme.primaryHex }}
                      />
                      <span>{scheme.name}</span>
                    </button>
                  );
                })}
              </div>
              <span className="text-[11px] text-slate-400">
                {equipment.paintSchemes.find((s) => s.id === effectivePaintId)?.notes}
              </span>
            </div>
          )}
        </div>
      )}

      {!showFallbackSchematic && isModelReady && !hudHidden && displayMode === 'closeup' && (
        <div
          className={cn(
            'flex flex-wrap items-center gap-1.5 px-3.5 py-2 border-t text-xs z-20',
            isDarkTheme ? 'bg-slate-900/95 border-slate-800' : 'bg-[#1a130c]/95 border-amber-900/40'
          )}
        >
          <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300 mr-1 flex items-center gap-1">
            <Focus size={12} /> Inspect Detail:
          </span>
          {equipment.components.map((comp) => {
            const active = selectedComponentId === comp.id;
            return (
              <button
                key={comp.id}
                type="button"
                onClick={() => {
                  onSelectComponent(comp.id, false);
                  frameComponentCloseUp(comp.id);
                }}
                className={cn(
                  'px-2.5 py-1 rounded-md text-[11px] font-semibold border cursor-pointer transition-colors',
                  active
                    ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                    : 'border-slate-700 text-slate-200 hover:border-slate-500'
                )}
              >
                {comp.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Historical Demonstration Sequence & Mechanical Systems Bar */}
      {!showFallbackSchematic && isModelReady && !hudHidden && (
        <div
          className={cn(
            'flex flex-col lg:flex-row lg:items-center justify-between gap-2 px-3.5 py-2 border-t text-xs z-20',
            isDarkTheme ? 'bg-slate-900/95 border-slate-800' : 'bg-[#1a130c]/95 border-amber-900/40'
          )}
        >
          {/* 6 Physics Demonstrations */}
          <div className="flex flex-wrap items-center gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300/90 mr-1 flex items-center gap-1">
              <Play size={11} /> Ops Demo:
            </span>
            {AIRCRAFT_DEMO_MODES.map((dm) => {
              const active = demoMode === dm.id;
              return (
                <button
                  key={dm.id}
                  type="button"
                  onClick={() => handleSelectDemoMode(dm.id)}
                  title={dm.description}
                  className={cn(
                    'px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer',
                    active
                      ? 'bg-amber-500 text-stone-950 border-amber-300'
                      : 'border-slate-700 text-slate-200 hover:border-slate-500'
                  )}
                >
                  {dm.shortLabel}
                </button>
              );
            })}
          </div>

          {/* Direct Mechanical Systems Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider opacity-60 mr-0.5 flex items-center gap-1">
              <Settings2 size={11} /> Systems:
            </span>
            <button
              type="button"
              onClick={handleToggleGear}
              disabled={demoMode === 'takeoff' || demoMode === 'landing'}
              title={
                mechCapabilities.hasRetractableGear
                  ? 'Actuate hydraulic/electric landing gear retraction cycle'
                  : mechCapabilities.fixedGearNote
              }
              className={cn(
                'px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed',
                !mechCapabilities.hasRetractableGear
                  ? 'border-slate-700 text-amber-200 hover:border-amber-400'
                  : gearDeployed
                    ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-200 hover:bg-emerald-500/25'
                    : 'bg-cyan-500/15 border-cyan-400/60 text-cyan-200 hover:bg-cyan-500/25'
              )}
            >
              {!mechCapabilities.hasRetractableGear
                ? 'Strut Bounce Test'
                : gearDeployed
                  ? 'Gear: Extended'
                  : 'Gear: Retracted'}
            </button>

            <button
              type="button"
              onClick={handleToggleCanopy}
              disabled={!mechCapabilities.hasSlidingCanopy}
              title={
                mechCapabilities.hasSlidingCanopy
                  ? 'Slide or hinge cockpit canopy enclosure'
                  : mechCapabilities.canopyNote
              }
              className={cn(
                'px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed',
                !mechCapabilities.hasSlidingCanopy
                  ? 'border-slate-800 text-slate-400'
                  : canopyOpen
                    ? 'bg-amber-500/20 border-amber-400/70 text-amber-200 hover:bg-amber-500/30'
                    : 'border-slate-700 text-slate-200 hover:border-slate-500'
              )}
            >
              {!mechCapabilities.hasSlidingCanopy
                ? mechCapabilities.canopyLabel
                : canopyOpen
                  ? `${mechCapabilities.canopyLabel}: Open`
                  : `${mechCapabilities.canopyLabel}: Closed`}
            </button>

            {activeDemoDescriptor.isMoving && (
              <button
                type="button"
                onClick={() => setFollowAircraft((f) => !f)}
                title="Track moving aircraft with camera while preserving manual orbit"
                className={cn(
                  'px-2 py-1 rounded-md text-[11px] font-semibold border flex items-center gap-1 cursor-pointer transition-colors',
                  followAircraft
                    ? 'bg-cyan-500/20 border-cyan-400/70 text-cyan-200'
                    : 'border-slate-700 text-slate-300 hover:border-slate-500'
                )}
              >
                <Crosshair size={11} />
                <span>{followAircraft ? 'Track On' : 'Track Off'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Responsive Two-Group Bottom Camera & Exploration Bar */}
      {!showFallbackSchematic && !hudHidden && (
        <div
          className={cn(
            'flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-2 border-t text-xs z-20',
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
              title="Reset camera, demo & selection"
              className="px-2 py-1 rounded-md border border-slate-700 hover:border-slate-400 text-[11px] font-semibold text-slate-200 flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw size={12} /> Reset
            </button>
          </div>
        </div>
      )}

      {/* Subtle Attribution / Airfield Exploration Cue Footer */}
      <div className="px-4 py-1.5 bg-black/60 border-t border-white/5 text-[10px] text-slate-400 flex flex-wrap items-center justify-between gap-2">
        <span>
          {showFallbackSchematic
            ? 'Click schematic zones or Component Explorer buttons below to inspect assemblies'
            : `${
                equipment.country === 'Germany' && envPreset === 'overcast'
                  ? 'Overcast German Forward Airfield'
                  : equipment.id === 'ki43-hayabusa' && envPreset === 'overcast'
                    ? 'Overcast JAAF Forward Airfield'
                    : AIRFIELD_ENV_PRESETS[envPreset].label
              } · ${activeDemoDescriptor.description}`}
        </span>
        {equipment.attribution && <span className="opacity-80">{equipment.attribution}</span>}
      </div>
    </div>
  );
};
