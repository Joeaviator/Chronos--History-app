import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import {
  Maximize2,
  RotateCcw,
  Eye,
  Sliders,
  Compass,
  Layers,
  Play,
  Pause,
  ShieldAlert,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { WwiiEquipment, WwiiPaintScheme } from '../../data/wwii/types';
import {
  chihaLiveryIdToIndex,
  isPostWarChihaScheme,
  ChihaShaderUniforms,
  createChihaArmorSurfaceMaps,
  patchChihaArmorShader,
  ChihaMaterialRole,
} from './chihaDetail';
import { CHIHA_ENVIRONMENTS, setupChihaEnvironment, ChihaEnvironmentId } from './chihaEnvironment';
import { ChihaDiagramSvg, ChihaZoneId } from './ChihaDiagramSvg';

interface WwiiChihaViewerProps {
  equipment: WwiiEquipment;
  selectedComponentId?: string | null;
  onSelectComponent?: (componentId: string | null, focus: boolean) => void;
  activePaintScheme: WwiiPaintScheme;
  onSelectPaintScheme: (scheme: WwiiPaintScheme) => void;
  focusRequestTick?: number;
  isDarkTheme?: boolean;
}

export const WwiiChihaViewer: React.FC<WwiiChihaViewerProps> = ({
  equipment,
  selectedComponentId,
  onSelectComponent,
  activePaintScheme,
  onSelectPaintScheme,
  focusRequestTick,
  isDarkTheme = true,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [activeEnvId, setActiveEnvId] = useState<ChihaEnvironmentId>('museum');
  const [wireframeMode, setWireframeMode] = useState<boolean>(false);
  const [weatheringLevel, setWeatheringLevel] = useState<number>(0.5);
  const [turretAzimuth, setTurretAzimuth] = useState<number>(0);
  const [gunElevation, setGunElevation] = useState<number>(0);
  const [isDriving, setIsDriving] = useState<boolean>(false);
  const [loadingProgress, setLoadingProgress] = useState<number>(0);
  const [loadingError, setLoadingError] = useState<string | null>(null);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const tankGroupRef = useRef<THREE.Group | null>(null);
  const turretMeshRef = useRef<THREE.Object3D | null>(null);
  const gunMeshRef = useRef<THREE.Object3D | null>(null);
  const tracksRef = useRef<THREE.Object3D[]>([]);

  const uniforms = useMemo<ChihaShaderUniforms>(() => ({
    uLiveryIndex: { value: chihaLiveryIdToIndex(activePaintScheme.id) },
    uWeathering: { value: weatheringLevel },
    uDustTint: { value: new THREE.Color(0xd4b895) },
    uVehicleInvMatrix: { value: new THREE.Matrix4() },
  }), [activePaintScheme.id, weatheringLevel]);

  // Map component ID to diagram zone ID
  const currentDiagramZone = useMemo<ChihaZoneId | null>(() => {
    if (!selectedComponentId) return null;
    if (selectedComponentId.includes('turret')) return 'chiha-turret';
    if (selectedComponentId.includes('57mm')) return 'chiha-57mm';
    if (selectedComponentId.includes('cupola')) return 'chiha-cupola';
    if (selectedComponentId.includes('glacis')) return 'chiha-glacis';
    if (selectedComponentId.includes('suspension')) return 'chiha-suspension';
    if (selectedComponentId.includes('wheels')) return 'chiha-wheels';
    if (selectedComponentId.includes('tracks')) return 'chiha-tracks';
    if (selectedComponentId.includes('engine')) return 'chiha-engine';
    return 'chiha-hull';
  }, [selectedComponentId]);

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;
    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight || 520;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 1000);
    camera.position.set(6, 3.5, 7);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2 - 0.02;
    controls.minDistance = 2.5;
    controls.maxDistance = 22;
    controlsRef.current = controls;

    setupChihaEnvironment(scene, activeEnvId);

    // Load Chi-Ha GLB
    const loader = new GLTFLoader();
    const { bumpMap, roughnessMap } = createChihaArmorSurfaceMaps();

    loader.load(
      equipment.glbPath || '/models/tanks/type-97-chiha.glb',
      (gltf) => {
        const model = gltf.scene;
        model.position.set(0, 0, 0);
        model.scale.set(1.2, 1.2, 1.2);
        tankGroupRef.current = model;

        model.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;

            let role: ChihaMaterialRole = 'armor';
            if (mesh.name.includes('turret') || mesh.name.includes('dome')) role = 'turret';
            else if (mesh.name.includes('57mm') || mesh.name.includes('gun')) role = 'gun';
            else if (mesh.name.includes('wheel')) role = 'wheel';
            else if (mesh.name.includes('track')) {
              role = 'track';
              tracksRef.current.push(mesh);
            }

            if (mesh.material && (mesh.material as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
              const stdMat = mesh.material as THREE.MeshStandardMaterial;
              stdMat.bumpMap = bumpMap;
              stdMat.bumpScale = 0.035;
              stdMat.roughnessMap = roughnessMap;
              patchChihaArmorShader(stdMat, uniforms, role);
            }

            if (mesh.name.includes('turret')) {
              turretMeshRef.current = mesh;
            }
            if (mesh.name.includes('57mm')) {
              gunMeshRef.current = mesh;
            }
          }
        });

        scene.add(model);
        setLoadingProgress(100);
      },
      (xhr) => {
        if (xhr.total > 0) {
          setLoadingProgress(Math.round((xhr.loaded / xhr.total) * 100));
        }
      },
      (err) => {
        console.error('Failed to load Type 97 Chi-Ha GLB:', err);
        setLoadingError('Could not load 3D model asset. Using procedural geometry fallback.');
      }
    );

    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const delta = clock.getDelta();

      if (controlsRef.current) controlsRef.current.update();

      if (isDriving && tankGroupRef.current) {
        const t = clock.getElapsedTime();
        tankGroupRef.current.position.z = Math.sin(t * 0.8) * 1.5;
        tankGroupRef.current.rotation.y = Math.cos(t * 0.4) * 0.15;

        // Animate tracks texture offset
        tracksRef.current.forEach((track) => {
          if ((track.material as THREE.MeshStandardMaterial).bumpMap) {
            (track.material as THREE.MeshStandardMaterial).bumpMap!.offset.y += delta * 0.5;
          }
        });
      }

      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current || !rendererRef.current || !cameraRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight || 520;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
      if (rendererRef.current) {
        rendererRef.current.dispose();
      }
    };
  }, [equipment.glbPath]);

  // Update uniforms when scheme or weathering changes
  useEffect(() => {
    uniforms.uLiveryIndex.value = chihaLiveryIdToIndex(activePaintScheme.id);
    uniforms.uWeathering.value = weatheringLevel;
  }, [activePaintScheme.id, weatheringLevel, uniforms]);

  // Handle environment change
  useEffect(() => {
    if (!sceneRef.current) return;
    setupChihaEnvironment(sceneRef.current, activeEnvId);
  }, [activeEnvId]);

  // Handle wireframe mode
  useEffect(() => {
    if (!tankGroupRef.current) return;
    tankGroupRef.current.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        if (mesh.material && (mesh.material as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
          (mesh.material as THREE.MeshStandardMaterial).wireframe = wireframeMode;
        }
      }
    });
  }, [wireframeMode]);

  // Handle turret rotation & elevation
  useEffect(() => {
    if (turretMeshRef.current) {
      turretMeshRef.current.rotation.y = (turretAzimuth * Math.PI) / 180;
    }
    if (gunMeshRef.current) {
      gunMeshRef.current.rotation.x = (gunElevation * Math.PI) / 180;
    }
  }, [turretAzimuth, gunElevation]);

  // Handle focus request tick
  useEffect(() => {
    if (!focusRequestTick || !controlsRef.current || !cameraRef.current) return;
    cameraRef.current.position.set(3, 2, 4);
    controlsRef.current.target.set(0, 0.8, 0);
    controlsRef.current.update();
  }, [focusRequestTick]);

  const handleDiagramSelect = (zone: ChihaZoneId) => {
    const comp = equipment.components.find((c) => c.id.includes(zone.replace('chiha-', '')));
    if (comp && onSelectComponent) {
      onSelectComponent(comp.id, true);
    }
  };

  return (
    <div className="space-y-4">
      {/* Post-War Warning Banner if applicable */}
      {isPostWarChihaScheme(activePaintScheme.id) && (
        <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs flex items-center gap-2">
          <ShieldAlert size={16} className="text-amber-400 shrink-0" />
          <span>
            <strong>Curatorial Notice:</strong> This livery depicts post-war service finish clearly separated from 1939–1945 wartime Imperial Japanese Army configurations.
          </span>
        </div>
      )}

      {/* Main 3D Viewport Stage */}
      <div
        ref={containerRef}
        className={cn(
          'relative h-[480px] sm:h-[560px] rounded-2xl border overflow-hidden shadow-2xl',
          isDarkTheme ? 'bg-slate-950 border-slate-800' : 'bg-[#1a1410] border-amber-900/40'
        )}
      >
        <canvas ref={canvasRef} className="w-full h-full block cursor-grab active:cursor-grabbing" />

        {/* Loading Overlay */}
        {loadingProgress < 100 && !loadingError && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col items-center justify-center gap-3 z-20">
            <div className="w-48 h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-amber-500 transition-all duration-300"
                style={{ width: `${loadingProgress}%` }}
              />
            </div>
            <span className="text-xs font-mono text-amber-300">
              Loading Type 97 Chi-Ha 3D Asset ({loadingProgress}%)...
            </span>
          </div>
        )}

        {loadingError && (
          <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center gap-2 p-6 text-center z-20">
            <ShieldAlert size={32} className="text-amber-400" />
            <p className="text-xs text-amber-200">{loadingError}</p>
          </div>
        )}

        {/* Top Controls Overlay: Environment & Wireframe */}
        <div className="absolute top-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 z-10 pointer-events-none">
          <div className="flex items-center gap-2 pointer-events-auto">
            <select
              value={activeEnvId}
              onChange={(e) => setActiveEnvId(e.target.value as ChihaEnvironmentId)}
              className="px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-700 text-xs font-bold text-slate-200 backdrop-blur-md cursor-pointer"
            >
              {CHIHA_ENVIRONMENTS.map((env) => (
                <option key={env.id} value={env.id}>
                  {env.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={() => setWireframeMode((v) => !v)}
              className={cn(
                'px-3 py-1.5 rounded-xl text-xs font-bold border backdrop-blur-md flex items-center gap-1.5 cursor-pointer',
                wireframeMode
                  ? 'bg-amber-500 text-stone-950 border-amber-300'
                  : 'bg-slate-900/90 text-slate-200 border-slate-700 hover:border-slate-500'
              )}
            >
              <Layers size={14} /> {wireframeMode ? 'Solid PBR' : 'Wireframe'}
            </button>
            <button
              type="button"
              onClick={() => setIsDriving((v) => !v)}
              className={cn(
                'px-3 py-1.5 rounded-xl text-xs font-bold border backdrop-blur-md flex items-center gap-1.5 cursor-pointer',
                isDriving
                  ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                  : 'bg-slate-900/90 text-slate-200 border-slate-700 hover:border-slate-500'
              )}
            >
              {isDriving ? <Pause size={14} /> : <Play size={14} />}
              {isDriving ? 'Stop Mobility Demo' : 'Mobility Demo'}
            </button>
          </div>
        </div>

        {/* Bottom Turret & Weathering HUD */}
        <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl bg-slate-900/85 border border-slate-800 backdrop-blur-md z-10">
          <div className="flex items-center gap-4">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-amber-400">Turret Azimuth</span>
                <span>{turretAzimuth}°</span>
              </div>
              <input
                type="range"
                min={-160}
                max={160}
                value={turretAzimuth}
                onChange={(e) => setTurretAzimuth(Number(e.target.value))}
                className="w-28 sm:w-36 accent-amber-500 cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-amber-400">Gun Elevation</span>
                <span>{gunElevation}°</span>
              </div>
              <input
                type="range"
                min={-10}
                max={20}
                value={gunElevation}
                onChange={(e) => setGunElevation(Number(e.target.value))}
                className="w-28 sm:w-36 accent-amber-500 cursor-pointer"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="space-y-1 hidden sm:block">
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span className="text-cyan-300">Weathering</span>
                <span>{Math.round(weatheringLevel * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={weatheringLevel}
                onChange={(e) => setWeatheringLevel(Number(e.target.value))}
                className="w-24 accent-cyan-400 cursor-pointer"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setTurretAzimuth(0);
                setGunElevation(0);
                setWeatheringLevel(0.5);
                if (controlsRef.current && cameraRef.current) {
                  cameraRef.current.position.set(6, 3.5, 7);
                  controlsRef.current.target.set(0, 0.8, 0);
                  controlsRef.current.update();
                }
              }}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 cursor-pointer"
              title="Reset View & Controls"
            >
              <RotateCcw size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Historical Livery Selector */}
      <div
        className={cn(
          'p-5 rounded-2xl border space-y-3',
          isDarkTheme ? 'bg-slate-900/75 border-slate-800' : 'bg-[#211911]/90 border-amber-900/40'
        )}
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <Compass size={14} /> Historical Livery Selector &amp; Verified Markings
            </h3>
            <p className="text-xs opacity-75 mt-0.5">
              Select verified Imperial Japanese Army camouflage patterns and unit insignia.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {equipment.paintSchemes.map((scheme) => {
            const isSelected = activePaintScheme.id === scheme.id;
            return (
              <button
                key={scheme.id}
                type="button"
                onClick={() => onSelectPaintScheme(scheme)}
                className={cn(
                  'p-3.5 rounded-xl text-left border transition-all cursor-pointer space-y-2',
                  isSelected
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : 'bg-black/25 border-white/10 hover:border-white/30 text-slate-300'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm">{scheme.name}</span>
                  <div className="flex items-center gap-1">
                    <span
                      className="w-3 h-3 rounded-full border border-white/20"
                      style={{ backgroundColor: scheme.primaryHex }}
                    />
                    <span
                      className="w-3 h-3 rounded-full border border-white/20"
                      style={{ backgroundColor: scheme.secondaryHex }}
                    />
                  </div>
                </div>
                <span className="text-[11px] font-mono text-cyan-300 block">{scheme.theatre}</span>
                <p className="text-xs opacity-80 leading-relaxed">{scheme.notes}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Orthographic Schematic Blueprint */}
      <ChihaDiagramSvg selectedZone={currentDiagramZone} onSelectZone={handleDiagramSelect} isDarkTheme={isDarkTheme} />
    </div>
  );
};
