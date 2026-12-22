import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Eye,
  EyeOff,
  RotateCcw,
  Maximize2,
  Minimize2,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Compass,
  Grid3X3,
} from 'lucide-react';
import { WwiiEnvironment } from '../../data/wwii/types';
import { cn } from '../../lib/utils';
import {
  buildBroadleafTree,
  buildLayeredConifer,
  buildRainPuddle,
  createSurfacePbrMaps,
} from './envRealismUtils';

interface WwiiEnvironment3DViewerProps {
  environment: WwiiEnvironment;
  selectedFeatureId: string | null;
  onSelectFeature: (id: string | null) => void;
  isDarkTheme: boolean;
}

function buildEnvironmentDiorama(
  env: WwiiEnvironment,
  roofGroup: THREE.Group,
  baseGroup: THREE.Group,
  disposables: Array<{ dispose: () => void }>
) {
  const track = <T extends { dispose: () => void }>(item: T) => {
    disposables.push(item);
    return item;
  };
  const soilMaps = createSurfacePbrMaps('soil', 11, 256, 3);
  const mudMaps = createSurfacePbrMaps('mud', 12, 256, 3);
  const timberMaps = createSurfacePbrMaps('timber', 13, 256, 2);
  const concreteMaps = createSurfacePbrMaps('concrete', 14, 256, 2);
  const brickMaps = createSurfacePbrMaps('brick', 15, 256, 2);
  const grassMaps = createSurfacePbrMaps('grass', 16, 256, 3);
  const cobbleMaps = createSurfacePbrMaps('cobble', 17, 256, 3);
  [soilMaps, mudMaps, timberMaps, concreteMaps, brickMaps, grassMaps, cobbleMaps].forEach((m) => {
    track(m.map);
    track(m.bumpMap);
    track(m.roughnessMap);
  });

  const earthMat = new THREE.MeshStandardMaterial({
    color: '#8f775d',
    map: soilMaps.map,
    bumpMap: soilMaps.bumpMap,
    bumpScale: 0.08,
    roughnessMap: soilMaps.roughnessMap,
    roughness: 0.94,
  });
  const mudMat = new THREE.MeshStandardMaterial({
    color: '#6b5845',
    map: mudMaps.map,
    bumpMap: mudMaps.bumpMap,
    bumpScale: 0.09,
    roughnessMap: mudMaps.roughnessMap,
    roughness: 0.84,
  });
  const sandMat = new THREE.MeshStandardMaterial({
    color: '#c9b489',
    map: soilMaps.map,
    bumpMap: soilMaps.bumpMap,
    bumpScale: 0.05,
    roughness: 0.92,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: '#8e6d4a',
    map: timberMaps.map,
    bumpMap: timberMaps.bumpMap,
    bumpScale: 0.06,
    roughnessMap: timberMaps.roughnessMap,
    roughness: 0.86,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    color: '#9ea2a4',
    map: concreteMaps.map,
    bumpMap: concreteMaps.bumpMap,
    bumpScale: 0.06,
    roughnessMap: concreteMaps.roughnessMap,
    roughness: 0.86,
    metalness: 0.06,
  });
  const steelMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.42, metalness: 0.78 });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: '#0d4e66',
    roughness: 0.10,
    metalness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.84,
  });

  // Ground strata slab
  const strata = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.48, 5.4), mudMat);
  strata.position.y = -0.66;
  strata.receiveShadow = true;
  baseGroup.add(strata);

  const gType = env.geometryType;

  if (gType === 'infantry-trench' || gType === 'trench-network') {
    const isZigzag = gType === 'trench-network';
    const leftBank = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.78, 5.1), earthMat);
    leftBank.position.set(-1.95, -0.05, 0);
    leftBank.receiveShadow = true;
    leftBank.castShadow = true;
    baseGroup.add(leftBank);

    const rightBank = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.78, 5.1), earthMat);
    rightBank.position.set(1.95, -0.05, 0);
    rightBank.receiveShadow = true;
    rightBank.castShadow = true;
    baseGroup.add(rightBank);

    // Grass sod cap & water puddle at trench bottom sump
    const sodMat = new THREE.MeshStandardMaterial({
      color: '#6e7c52',
      map: grassMaps.map,
      bumpMap: grassMaps.bumpMap,
      bumpScale: 0.05,
      roughness: 0.94,
    });
    for (const sx of [-2.15, 2.15]) {
      const sod = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.06, 5.0), sodMat);
      sod.position.set(sx, 0.36, 0);
      sod.receiveShadow = true;
      baseGroup.add(sod);
    }
    baseGroup.add(buildRainPuddle(0.45, 1.3, 0, 0.6, -0.37));

    if (isZigzag) {
      for (const z of [-1.2, 1.0]) {
        const traverse = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.85, 0.75), earthMat);
        traverse.position.set(-0.45, -0.02, z);
        traverse.castShadow = true;
        baseGroup.add(traverse);
      }
      const commWall = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.65, 0.25), woodMat);
      commWall.position.set(1.4, -0.1, -1.2);
      baseGroup.add(commWall);
    }

    // Timber A-frame revetment & slotted duckboards over drainage sump
    for (let z = -2.1; z <= 2.1; z += 0.55) {
      const duck = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.05, 0.42), woodMat);
      duck.position.set(0, -0.34, z);
      duck.receiveShadow = true;
      baseGroup.add(duck);

      for (const s of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.82, 0.08), woodMat);
        post.position.set(s * 0.66, -0.02, z);
        baseGroup.add(post);
      }
    }

    // Rounded sandbag parapet along front edge
    const bagGeo = new THREE.CapsuleGeometry(0.075, 0.22, 4, 8);
    bagGeo.rotateX(Math.PI / 2);
    for (let z = -2.0; z <= 2.0; z += 0.39) {
      for (let row = 0; row < 2; row++) {
        const bag = new THREE.Mesh(bagGeo, sandMat);
        bag.scale.set(1.25, 0.82, 1.0);
        bag.position.set(0.86, 0.41 + row * 0.13, z + (row % 2) * 0.14);
        bag.castShadow = true;
        baseGroup.add(bag);
      }
    }

    // Shattered dead trunk & low pine framing rear shoulder
    const pine = buildLayeredConifer(41, { height: 1.9, color: 0x364430 });
    pine.position.set(2.4, 0.36, -1.8);
    baseGroup.add(pine);

    // Sub-surface timber dugout roof (liftable in interior cutaway mode!)
    const dugoutRoof = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.22, 1.8), earthMat);
    dugoutRoof.position.set(-1.55, 0.36, -0.5);
    roofGroup.add(dugoutRoof);

    const interiorBunk = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 1.3), woodMat);
    interiorBunk.position.set(-1.45, -0.25, -0.5);
    baseGroup.add(interiorBunk);
  } else if (
    gType === 'concrete-bunker' ||
    gType === 'pillbox' ||
    gType === 'command-post' ||
    gType === 'coastal-defence'
  ) {
    // Terrain base (coastal water + cliff sand for coastal defence)
    const ground = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.2, 5.2), gType === 'coastal-defence' ? sandMat : earthMat);
    ground.position.y = -0.34;
    ground.receiveShadow = true;
    baseGroup.add(ground);

    if (gType === 'coastal-defence') {
      const sea = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.16, 1.9), waterMat);
      sea.position.set(0, -0.26, 1.75);
      baseGroup.add(sea);
    }

    const wallH = gType === 'command-post' ? 1.05 : 0.92;
    const w = gType === 'pillbox' ? 2.1 : 3.2;
    const d = gType === 'pillbox' ? 2.1 : 2.6;

    // Lower interior floor slab + exterior stepped walls
    const floor = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), concreteMat);
    floor.position.set(0, -0.18, 0);
    baseGroup.add(floor);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, 0.28), concreteMat);
    backWall.position.set(0, 0.28, -d / 2 + 0.14);
    backWall.castShadow = true;
    baseGroup.add(backWall);

    for (const s of [-1, 1]) {
      const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, wallH, d), concreteMat);
      sideWall.position.set(s * (w / 2 - 0.14), 0.28, 0);
      sideWall.castShadow = true;
      baseGroup.add(sideWall);
    }

    // Slotted observation/embrasure front wall
    const frontLower = new THREE.Mesh(new THREE.BoxGeometry(w, wallH * 0.55, 0.34), concreteMat);
    frontLower.position.set(0, 0.08, d / 2 - 0.17);
    frontLower.castShadow = true;
    baseGroup.add(frontLower);

    // Interior furniture / plotting table / radio racks revealed in Cutaway mode
    if (gType === 'command-post') {
      const mapTable = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.9), woodMat);
      mapTable.position.set(0, 0.08, 0);
      baseGroup.add(mapTable);
      const radioRack = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.68, 0.25), steelMat);
      radioRack.position.set(-0.95, 0.22, -0.65);
      baseGroup.add(radioRack);
    } else if (gType === 'coastal-defence') {
      const turretMount = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.68, 0.35, 20), steelMat);
      turretMount.position.set(0, 0.08, 0.15);
      baseGroup.add(turretMount);
    } else {
      const ammoRack = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.46, 0.3), woodMat);
      ammoRack.position.set(-0.55, 0.12, -0.6);
      baseGroup.add(ammoRack);
    }

    // Thick reinforced concrete roof slab placed inside roofGroup for Interior Cutaway view!
    const roofSlab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.34, d + 0.35), concreteMat);
    roofSlab.position.set(0, 0.88, 0.05);
    roofSlab.castShadow = true;
    roofGroup.add(roofSlab);

    if (gType === 'coastal-defence') {
      const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.26, 16), steelMat);
      cupola.position.set(0, 1.16, 0.45);
      roofGroup.add(cupola);
    }
  } else if (gType === 'fortification-line') {
    const ground = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.2, 5.2), sandMat);
    ground.position.y = -0.34;
    baseGroup.add(ground);

    // Staggered Dragon's Teeth Concrete Pyramids
    const toothGeo = new THREE.ConeGeometry(0.34, 0.72, 4);
    for (let row = 0; row < 2; row++) {
      for (let col = -2; col <= 2; col++) {
        const tooth = new THREE.Mesh(toothGeo, concreteMat);
        tooth.rotation.y = Math.PI / 4;
        tooth.position.set(col * 0.95 + row * 0.42, 0.08, 0.65 + row * 0.68);
        tooth.castShadow = true;
        baseGroup.add(tooth);
      }
    }

    // Steel Czech Hedgehogs in foreground
    for (const x of [-1.4, 0, 1.4]) {
      const hh = new THREE.Group();
      hh.position.set(x, -0.02, -0.75);
      for (let a = 0; a < 3; a++) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.75, 0.08), steelMat);
        beam.rotation.set(a === 0 ? 0.78 : -0.78, a * 1.04, 0.78);
        hh.add(beam);
      }
      baseGroup.add(hh);
    }

    // Observation guardhouse roof
    const guardRoof = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.2, 1.4), concreteMat);
    guardRoof.position.set(-1.8, 0.62, -1.5);
    roofGroup.add(guardRoof);
    const guardBody = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.76, 1.25), concreteMat);
    guardBody.position.set(-1.8, 0.14, -1.5);
    baseGroup.add(guardBody);
  } else if (gType === 'battlefield-ruins') {
    const brickMat = new THREE.MeshStandardMaterial({
      color: '#a35d4b',
      map: brickMaps.map,
      bumpMap: brickMaps.bumpMap,
      bumpScale: 0.08,
      roughnessMap: brickMaps.roughnessMap,
      roughness: 0.92,
    });
    const ground = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 0.2, 5.2),
      new THREE.MeshStandardMaterial({
        color: '#6e6a64',
        map: cobbleMaps.map,
        bumpMap: cobbleMaps.bumpMap,
        bumpScale: 0.08,
        roughness: 0.90,
      })
    );
    ground.position.y = -0.34;
    ground.receiveShadow = true;
    baseGroup.add(ground);

    // Shattered factory walls with textured brick masonry
    const leftFacade = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.75, 3.6), brickMat);
    leftFacade.position.set(-1.6, 0.6, 0);
    leftFacade.castShadow = true;
    leftFacade.receiveShadow = true;
    baseGroup.add(leftFacade);

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.25, 0.28), brickMat);
    backWall.position.set(0, 0.35, -1.65);
    backWall.castShadow = true;
    backWall.receiveShadow = true;
    baseGroup.add(backWall);

    // Mouse-holed interior brick partition
    const midLeft = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.95, 0.2), brickMat);
    midLeft.position.set(-0.95, 0.2, 0.1);
    baseGroup.add(midLeft);
    const midRight = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.95, 0.2), brickMat);
    midRight.position.set(0.95, 0.2, 0.1);
    baseGroup.add(midRight);

    // Scattered masonry rubble mounds
    const rubbleGeo = new THREE.DodecahedronGeometry(0.18, 0);
    for (let i = 0; i < 16; i++) {
      const rock = new THREE.Mesh(rubbleGeo, i % 2 === 0 ? brickMat : concreteMat);
      rock.position.set(-1.3 + ((i * 0.73) % 3.2), -0.18, -1.2 + ((i * 0.91) % 2.8));
      rock.scale.set(0.8 + (i % 3) * 0.35, 0.45 + (i % 2) * 0.25, 0.8 + (i % 4) * 0.2);
      rock.rotation.set(i * 0.4, i * 0.9, i * 0.3);
      rock.castShadow = true;
      baseGroup.add(rock);
    }

    // Timber-braced cellar roof in roofGroup
    const upperFloor = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.18, 2.2), concreteMat);
    upperFloor.position.set(0, 0.92, -0.55);
    roofGroup.add(upperFloor);
  } else if (gType === 'military-airfield') {
    const tarmacMat = new THREE.MeshStandardMaterial({
      color: '#464a50',
      map: concreteMaps.map,
      bumpMap: concreteMaps.bumpMap,
      bumpScale: 0.04,
      roughness: 0.84,
    });
    const grassMat = new THREE.MeshStandardMaterial({
      color: '#6b7d4e',
      map: grassMaps.map,
      bumpMap: grassMaps.bumpMap,
      bumpScale: 0.05,
      roughness: 0.94,
    });

    const field = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.2, 5.2), grassMat);
    field.position.y = -0.34;
    field.receiveShadow = true;
    baseGroup.add(field);

    const runway = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.04, 5.0), tarmacMat);
    runway.position.set(1.45, -0.22, 0);
    runway.receiveShadow = true;
    baseGroup.add(runway);
    const tree = buildBroadleafTree(77, { height: 1.75 });
    tree.position.set(-2.5, -0.24, 1.8);
    baseGroup.add(tree);

    // Curved steel dispersal hangar arch (liftable in interior view!)
    const hangarFloor = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 2.3), concreteMat);
    hangarFloor.position.set(-1.1, -0.21, -0.4);
    baseGroup.add(hangarFloor);

    const archGeo = new THREE.CylinderGeometry(1.12, 1.12, 2.25, 24, 1, false, 0, Math.PI);
    archGeo.rotateZ(Math.PI / 2);
    archGeo.rotateY(Math.PI / 2);
    const hangarShell = new THREE.Mesh(archGeo, steelMat);
    hangarShell.position.set(-1.1, -0.2, -0.4);
    hangarShell.castShadow = true;
    roofGroup.add(hangarShell);

    // Watch Office / Control Tower
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.35, 0.7), concreteMat);
    tower.position.set(1.4, 0.42, -1.2);
    tower.castShadow = true;
    baseGroup.add(tower);

    // U-shaped earthen dispersal blast pen
    const penBack = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.45, 0.24), earthMat);
    penBack.position.set(-0.1, 0, 1.55);
    baseGroup.add(penBack);
  } else {
    // naval-port
    const sea = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.18, 5.2), waterMat);
    sea.position.y = -0.34;
    baseGroup.add(sea);

    const quay = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.45, 4.9), concreteMat);
    quay.position.set(-1.9, -0.15, 0);
    quay.receiveShadow = true;
    baseGroup.add(quay);

    // Massive concrete U-boat pen roof in roofGroup
    const penWalls = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.9, 2.3), concreteMat);
    penWalls.position.set(-1.8, 0.4, -0.7);
    baseGroup.add(penWalls);

    const penRoof = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.38, 2.5), concreteMat);
    penRoof.position.set(-1.8, 0.98, -0.7);
    roofGroup.add(penRoof);

    // Mulberry breakwater caisson + floating pontoon roadway
    const caisson = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.65, 2.9), concreteMat);
    caisson.position.set(2.2, -0.02, -0.2);
    caisson.castShadow = true;
    baseGroup.add(caisson);

    const pontoon = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.1, 0.45), steelMat);
    pontoon.position.set(0.3, -0.16, 1.1);
    baseGroup.add(pontoon);
  }
}

export const WwiiEnvironment3DViewer: React.FC<WwiiEnvironment3DViewerProps> = ({
  environment,
  selectedFeatureId,
  onSelectFeature,
  isDarkTheme,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [interiorView, setInteriorView] = useState(false);
  const [showBlueprint, setShowBlueprint] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [projectedPins, setProjectedPins] = useState<
    { id: string; label: string; category: 'documented' | 'reconstruction'; x: number; y: number; visible: boolean }[]
  >([]);

  const interiorRef = useRef(false);
  interiorRef.current = interiorView;

  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (el.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    }
  }, []);

  const panCamera = useCallback((dx: number, dz: number) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    cam.position.x += dx;
    cam.position.z += dz;
    ctrl.target.x += dx;
    ctrl.target.z += dz;
    ctrl.update();
  }, []);

  const resetCamera = useCallback(() => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    cam.position.set(4.5, 3.2, 4.8);
    ctrl.target.set(0, 0.1, 0);
    ctrl.update();
  }, []);

  // Keyboard WASD/Arrow navigation inside 3D stage
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') panCamera(0, -0.35);
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') panCamera(0, 0.35);
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') panCamera(-0.35, 0);
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') panCamera(0.35, 0);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [panCamera]);

  useEffect(() => {
    if (showBlueprint) return;
    const host = mountRef.current;
    if (!host) return;
    setWebglError(null);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setWebglError('3D WebGL unavailable — rendering architectural schematic.');
      return;
    }

    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /swiftshader|llvmpipe|software/i.test(rendererStr);

    const width = Math.max(host.clientWidth, 320);
    const height = Math.max(host.clientHeight, 320);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog('#1f2630', 14, 42);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = pmrem.fromScene(roomEnv, 0.05).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    camera.position.set(4.5, 3.2, 4.8);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2.0;
    controls.maxDistance = 12;
    controls.maxPolarAngle = Math.PI / 2.05;
    controls.target.set(0, 0.1, 0);
    controls.update();
    controlsRef.current = controls;

    const hemi = new THREE.HemisphereLight('#d6e4f0', '#3a342c', 0.92);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight('#fff1dc', 2.25);
    sun.position.set(7, 10, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(isSoftwareGl ? 512 : 1024, isSoftwareGl ? 512 : 1024);
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.025;
    scene.add(sun);

    const fill = new THREE.DirectionalLight('#93b4d4', 0.48);
    fill.position.set(-6, 4, -5);
    scene.add(fill);

    const envDisposables: Array<{ dispose: () => void }> = [];
    const baseGroup = new THREE.Group();
    const roofGroup = new THREE.Group();
    buildEnvironmentDiorama(environment, roofGroup, baseGroup, envDisposables);
    scene.add(baseGroup);
    scene.add(roofGroup);

    const ro = new ResizeObserver(() => {
      if (!host) return;
      const w = Math.max(host.clientWidth, 300);
      const h = Math.max(host.clientHeight, 300);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(host);

    let raf = 0;
    let roofLift = 0;
    let frame = 0;
    const tempVec = new THREE.Vector3();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const targetLift = interiorRef.current ? 1.85 : 0;
      roofLift += (targetLift - roofLift) * 0.1;
      roofGroup.position.y = roofLift;
      roofGroup.visible = roofLift < 1.75;

      controls.update();
      renderer.render(scene, camera);

      frame++;
      if (frame % 3 === 0) {
        const rect = renderer.domElement.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const next = environment.features.map((f) => {
            tempVec.set(f.anchor3D[0], f.anchor3D[1], f.anchor3D[2]);
            tempVec.project(camera);
            return {
              id: f.id,
              label: f.label,
              category: f.category,
              x: ((tempVec.x + 1) / 2) * rect.width,
              y: ((-tempVec.y + 1) / 2) * rect.height,
              visible: tempVec.z < 1 && tempVec.z > -1,
            };
          });
          setProjectedPins(next);
        }
      }
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      envDisposables.forEach((d) => d.dispose());
      envTex.dispose();
      roomEnv.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [environment.id, showBlueprint]);

  const useFallback = showBlueprint || Boolean(webglError);

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative rounded-2xl border overflow-hidden flex flex-col',
        isFullscreen ? 'h-screen w-screen rounded-none' : 'h-[430px] sm:h-[490px]',
        isDarkTheme
          ? 'bg-[#090d14] border-cyan-900/50 text-slate-100'
          : 'bg-[#17120c] border-amber-900/50 text-amber-50'
      )}
    >
      {/* Top Control Header */}
      <div
        className={cn(
          'flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b z-10',
          isDarkTheme ? 'bg-slate-950/90 border-slate-800' : 'bg-[#211810]/95 border-amber-900/40'
        )}
      >
        <div className="flex items-center gap-2">
          <Compass size={15} className={isDarkTheme ? 'text-cyan-400' : 'text-amber-400'} />
          <span className="text-xs font-bold tracking-wider uppercase">{environment.typeLabel}</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setInteriorView((v) => !v)}
            className={cn(
              'px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer',
              interiorView
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                : 'border-slate-700 hover:border-slate-500 text-slate-300'
            )}
          >
            {interiorView ? <EyeOff size={13} /> : <Eye size={13} />}
            {interiorView ? 'Exterior Shell' : 'Interior Cutaway'}
          </button>

          <button
            type="button"
            onClick={() => setShowBlueprint((v) => !v)}
            className="px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1.5 border border-slate-700 hover:border-slate-500 text-slate-300 cursor-pointer"
          >
            <Grid3X3 size={13} />
            {useFallback ? '3D Environment' : 'Schematic'}
          </button>

          <button
            type="button"
            onClick={resetCamera}
            title="Reset camera position"
            className="p-1.5 rounded border border-slate-700 hover:border-slate-500 text-slate-300 cursor-pointer"
          >
            <RotateCcw size={13} />
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            title="Toggle fullscreen"
            className="p-1.5 rounded border border-slate-700 hover:border-slate-500 text-slate-300 cursor-pointer"
          >
            {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
          </button>
        </div>
      </div>

      {/* Viewport Stage */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        {!useFallback ? (
          <>
            <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
            {projectedPins.map((pin, idx) => {
              if (!pin.visible) return null;
              const isSelected = selectedFeatureId === pin.id;
              return (
                <button
                  key={pin.id}
                  type="button"
                  onClick={() => onSelectFeature(isSelected ? null : pin.id)}
                  style={{ left: `${pin.x}px`, top: `${pin.y}px` }}
                  className={cn(
                    'absolute -translate-x-1/2 -translate-y-1/2 z-10 px-2 py-0.5 rounded text-[11px] font-bold border shadow-lg transition-all cursor-pointer whitespace-nowrap',
                    isSelected
                      ? 'bg-amber-400 text-stone-950 border-white scale-105'
                      : pin.category === 'documented'
                        ? 'bg-emerald-950/90 text-emerald-200 border-emerald-500/70 hover:border-white'
                        : 'bg-sky-950/90 text-sky-200 border-sky-500/70 hover:border-white'
                  )}
                >
                  {idx + 1}. {pin.label.split('(')[0].trim()}
                </button>
              );
            })}

            {/* Directional Camera Move Pad */}
            <div className="absolute bottom-3 right-3 z-10 grid grid-cols-3 gap-1 bg-slate-950/80 p-1.5 rounded-lg border border-slate-700/80">
              <div />
              <button
                type="button"
                aria-label="Move forward"
                onClick={() => panCamera(0, -0.45)}
                className="p-1 rounded hover:bg-slate-800 text-slate-200 cursor-pointer"
              >
                <ArrowUp size={13} />
              </button>
              <div />
              <button
                type="button"
                aria-label="Move left"
                onClick={() => panCamera(-0.45, 0)}
                className="p-1 rounded hover:bg-slate-800 text-slate-200 cursor-pointer"
              >
                <ArrowLeft size={13} />
              </button>
              <button
                type="button"
                aria-label="Move backward"
                onClick={() => panCamera(0, 0.45)}
                className="p-1 rounded hover:bg-slate-800 text-slate-200 cursor-pointer"
              >
                <ArrowDown size={13} />
              </button>
              <button
                type="button"
                aria-label="Move right"
                onClick={() => panCamera(0.45, 0)}
                className="p-1 rounded hover:bg-slate-800 text-slate-200 cursor-pointer"
              >
                <ArrowRight size={13} />
              </button>
            </div>
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-slate-950 text-amber-100">
            {webglError && <p className="text-xs text-amber-300 mb-3">{webglError}</p>}
            <svg viewBox="0 0 600 220" className="w-full max-w-xl h-auto border border-amber-700/50 bg-[#14110d] p-3">
              <rect x="20" y="150" width="560" height="45" fill="#3a2e22" />
              <rect x="90" y="85" width="420" height="75" fill="none" stroke="#d97706" strokeWidth="2" />
              <text x="35" y="45" fill="#fbbf24" fontSize="13" fontWeight="bold">
                SCHEMATIC PLAN · {environment.title.toUpperCase()}
              </text>
              <text x="35" y="65" fill="#cbd5e1" fontSize="11">
                Green Pins = Documented Survey · Blue Pins = Artistic Reconstruction
              </text>
            </svg>
          </div>
        )}
      </div>

      {/* Bottom Legend Bar */}
      <div className="px-3.5 py-2 bg-black/60 text-[11px] text-slate-300 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800">
        <div className="flex flex-wrap items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-emerald-500 inline-block" /> Documented Survey Detail
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-sky-500 inline-block" /> Artistic Reconstruction
          </span>
        </div>
        <span className="opacity-75">Drag to rotate · WASD / Pad to pan · Scroll to zoom</span>
      </div>
    </div>
  );
};
