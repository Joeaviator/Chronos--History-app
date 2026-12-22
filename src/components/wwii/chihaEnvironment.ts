import * as THREE from 'three';
import { buildBroadleafTree, createSurfacePbrMaps } from './envRealismUtils';

export type ChihaEnvironmentId = 'museum' | 'pacific-jungle' | 'malaya-road' | 'staging-area';

export interface ChihaEnvironmentConfig {
  id: ChihaEnvironmentId;
  name: string;
  description: string;
  groundColor: string;
  skyColor: string;
  fogColor: string;
  ambientColor: string;
  sunColor: string;
  hasPalmTrees?: boolean;
}

export const CHIHA_ENVIRONMENTS: ChihaEnvironmentConfig[] = [
  {
    id: 'museum',
    name: 'Chronos Technical Museum Exhibit',
    description: 'Controlled museum lighting highlighting riveted armour plating and mechanical assemblies.',
    groundColor: '#1e2025',
    skyColor: '#0f1115',
    fogColor: '#0f1115',
    ambientColor: '#ffffff',
    sunColor: '#fff8eb',
  },
  {
    id: 'pacific-jungle',
    name: 'Pacific Island Jungle & Palm Ridge',
    description: 'Dense tropical foliage, volcanic red clay, and humid island air.',
    groundColor: '#3a2e23',
    skyColor: '#5c7a99',
    fogColor: '#4a5e72',
    ambientColor: '#8ca3b8',
    sunColor: '#ffe5a3',
    hasPalmTrees: true,
  },
  {
    id: 'malaya-road',
    name: 'Malayan Rubber Plantation & Dirt Road',
    description: 'Red laterite mud tracks and lush green palm canopy of the 1941 Malayan campaign.',
    groundColor: '#5c3a21',
    skyColor: '#708899',
    fogColor: '#5a6b78',
    ambientColor: '#9bb0c4',
    sunColor: '#fff0cc',
    hasPalmTrees: true,
  },
  {
    id: 'staging-area',
    name: 'IJA Armoured Staging Area',
    description: 'Tactical supply dump and maintenance staging ground.',
    groundColor: '#474238',
    skyColor: '#363d4a',
    fogColor: '#2b303a',
    ambientColor: '#9aa0a6',
    sunColor: '#ffeed1',
  },
];

export function setupChihaEnvironment(scene: THREE.Scene, envId: ChihaEnvironmentId) {
  const cfg = CHIHA_ENVIRONMENTS.find((e) => e.id === envId) || CHIHA_ENVIRONMENTS[0];

  scene.background = new THREE.Color(cfg.skyColor);
  scene.fog = new THREE.FogExp2(cfg.fogColor, 0.014);

  const hemiLight = new THREE.HemisphereLight(cfg.ambientColor, cfg.groundColor, 1.05);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(cfg.sunColor, 2.35);
  sunLight.position.set(16, 24, 15);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 1024;
  sunLight.shadow.mapSize.height = 1024;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.03;
  scene.add(sunLight);

  // Textured procedural ground plane matching theatre
  const groundMaps = createSurfacePbrMaps(cfg.hasPalmTrees ? 'soil' : 'grass', 612, 512, 16);
  const groundGeo = new THREE.PlaneGeometry(140, 140, 24, 24);
  const groundPos = groundGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < groundPos.count; i++) {
    const gx = groundPos.getX(i);
    const gy = groundPos.getY(i);
    const clear = Math.max(0, Math.hypot(gx, gy) - 6.0);
    groundPos.setZ(i, Math.min(1, clear / 14) * (Math.sin(gx * 0.09) * 0.65 + Math.cos(gy * 0.08) * 0.55));
  }
  groundGeo.computeVertexNormals();
  const groundMat = new THREE.MeshStandardMaterial({
    color: cfg.groundColor,
    map: groundMaps.map,
    bumpMap: groundMaps.bumpMap,
    bumpScale: 0.16,
    roughnessMap: groundMaps.roughnessMap,
    roughness: 0.92,
    metalness: 0.02,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.04;
  ground.receiveShadow = true;
  scene.add(ground);

  // Subtle dirt/gravel track under the vehicle
  const trackMaps = createSurfacePbrMaps('mud', 613, 256, 8);
  trackMaps.map.repeat.set(1.4, 14);
  const trackMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 120),
    new THREE.MeshStandardMaterial({
      color: cfg.hasPalmTrees ? 0x7c6850 : 0x695e4c,
      map: trackMaps.map,
      bumpMap: trackMaps.bumpMap,
      bumpScale: 0.1,
      roughness: 0.88,
    })
  );
  trackMesh.rotation.x = -Math.PI / 2;
  trackMesh.position.y = 0.01;
  trackMesh.receiveShadow = true;
  scene.add(trackMesh);

  if (cfg.hasPalmTrees) {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4632, roughness: 0.94 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2d5424, roughness: 0.82, side: THREE.DoubleSide });

    const treePositions = [
      [-12, -8, 6.8, 0.12],
      [14, -10, 7.6, -0.15],
      [-15, 12, 8.2, 0.1],
      [16, 10, 6.4, -0.08],
      [-9, 15, 7.2, 0.14],
      [11, -15, 7.9, -0.11],
      [-19, -2, 7.0, 0.09],
      [19, -1, 7.5, -0.13],
    ];

    treePositions.forEach(([x, z, h, lean]) => {
      const treeGroup = new THREE.Group();
      const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(lean * h * 0.65, h * 0.55, 0),
        new THREE.Vector3(lean * h, h, 0)
      );
      const trunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.22, 8, false), trunkMat);
      trunk.castShadow = true;
      treeGroup.add(trunk);

      const crownPos = curve.getPoint(1);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const frondCurve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(Math.cos(a) * 1.4, 0.85, Math.sin(a) * 1.4),
          new THREE.Vector3(Math.cos(a) * 2.9, -0.55, Math.sin(a) * 2.9)
        );
        const frond = new THREE.Mesh(new THREE.TubeGeometry(frondCurve, 8, 0.16, 4, false), leafMat);
        frond.scale.set(1, 0.25, 1);
        frond.position.copy(crownPos);
        frond.castShadow = true;
        treeGroup.add(frond);
      }

      treeGroup.position.set(x, 0, z);
      scene.add(treeGroup);
    });
  } else {
    for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const tree = buildBroadleafTree(6100 + i * 21, { height: 5.8 + (i % 3) * 1.1 });
      tree.position.set(side * (12.5 + (i % 3) * 3.8), 0, -18 + i * 8);
      scene.add(tree);
    }
  }
}
