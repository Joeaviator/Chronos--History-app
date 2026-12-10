import * as THREE from 'three';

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
  scene.fog = new THREE.FogExp2(cfg.fogColor, 0.015);

  const ambientLight = new THREE.AmbientLight(cfg.ambientColor, 1.1);
  scene.add(ambientLight);

  const sunLight = new THREE.DirectionalLight(cfg.sunColor, 2.2);
  sunLight.position.set(15, 25, 15);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.width = 2048;
  sunLight.shadow.mapSize.height = 2048;
  scene.add(sunLight);

  // Ground plane
  const groundGeo = new THREE.PlaneGeometry(120, 120);
  const groundMat = new THREE.MeshStandardMaterial({
    color: cfg.groundColor,
    roughness: 0.85,
    metalness: 0.1,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.05;
  ground.receiveShadow = true;
  scene.add(ground);

  // Optional Palm Trees / Terrain markers for Pacific/Malaya environments
  if (cfg.hasPalmTrees) {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4a3b2c, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2b4a23, roughness: 0.7 });

    const treePositions = [
      [-12, -8], [14, -10], [-15, 12], [16, 10], [-8, 15], [10, -15]
    ];

    treePositions.forEach(([x, z]) => {
      const treeGroup = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 6, 8), trunkMat);
      trunk.position.y = 3;
      treeGroup.add(trunk);

      for (let i = 0; i < 5; i++) {
        const frond = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.1, 0.8), leafMat);
        frond.rotation.y = (i * Math.PI * 2) / 5;
        frond.rotation.x = 0.3;
        frond.position.set(0, 5.5, 0);
        treeGroup.add(frond);
      }

      treeGroup.position.set(x, 0, z);
      scene.add(treeGroup);
    });
  }
}
