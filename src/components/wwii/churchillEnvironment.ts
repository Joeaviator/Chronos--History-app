import * as THREE from 'three';
import { buildBroadleafTree, buildLayeredConifer, buildRainPuddle } from './envRealismUtils';

export type ChurchillEnvPresetId =
  | 'western-europe'
  | 'british-staging'
  | 'normandy-rural'
  | 'museum';

export interface ChurchillEnvPreset {
  id: ChurchillEnvPresetId;
  label: string;
  subtitle: string;
  skyColor: string;
  fogColor: string;
  fogDensity: number;
  sunColor: string;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  weathering: number;
  dustTint: string;
}

export const CHURCHILL_ENV_PRESETS: ChurchillEnvPreset[] = [
  {
    id: 'western-europe',
    label: 'Countryside',
    subtitle: 'Western European Hedgerow Lane (1944–45)',
    skyColor: '#8da3b8',
    fogColor: '#8da3b8',
    fogDensity: 0.011,
    sunColor: '#ffeccf',
    sunIntensity: 2.35,
    sunPos: [17, 22, 13],
    hemiSky: '#a8c2d8',
    hemiGround: '#434b34',
    hemiIntensity: 1.05,
    weathering: 0.56,
    dustTint: '#655947',
  },
  {
    id: 'british-staging',
    label: 'British Staging',
    subtitle: 'Southern England Marshalling Area (1944)',
    skyColor: '#98a6b5',
    fogColor: '#98a6b5',
    fogDensity: 0.013,
    sunColor: '#fff0d6',
    sunIntensity: 2.25,
    sunPos: [14, 19, 16],
    hemiSky: '#b4c5d6',
    hemiGround: '#4a4c44',
    hemiIntensity: 1.10,
    weathering: 0.34,
    dustTint: '#59554c',
  },
  {
    id: 'normandy-rural',
    label: 'Normandy Bocage',
    subtitle: 'Sunken Earth Banks & Rural Orchard (June 1944)',
    skyColor: '#9fb0ba',
    fogColor: '#9fb0ba',
    fogDensity: 0.012,
    sunColor: '#ffe7c4',
    sunIntensity: 2.45,
    sunPos: [19, 24, 10],
    hemiSky: '#b7c7d2',
    hemiGround: '#544a38',
    hemiIntensity: 1.05,
    weathering: 0.78,
    dustTint: '#7a684f',
  },
  {
    id: 'museum',
    label: 'Museum Hall',
    subtitle: 'Illuminated Bovington-Style Exhibition Gallery',
    skyColor: '#1a2029',
    fogColor: '#1a2029',
    fogDensity: 0.008,
    sunColor: '#fff5e6',
    sunIntensity: 2.25,
    sunPos: [11, 21, 14],
    hemiSky: '#cfd9e6',
    hemiGround: '#323842',
    hemiIntensity: 1.15,
    weathering: 0.08,
    dustTint: '#525252',
  },
];

export interface ChurchillEnvironmentBuild {
  group: THREE.Group;
  scrollGroundTex: THREE.CanvasTexture | null;
  scrollRoadTex: THREE.CanvasTexture | null;
  dispose: () => void;
}

function createTurfOrFloorTexture(kind: 'countryside' | 'staging' | 'bocage' | 'museum'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  if (kind === 'countryside' || kind === 'bocage') {
    ctx.fillStyle = kind === 'bocage' ? '#4a5c36' : '#4d613a';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3600; i++) {
      const x = (i * 97) % 512;
      const y = (i * 53) % 512;
      ctx.fillStyle =
        i % 4 === 0
          ? 'rgba(116,136,78,0.22)'
          : i % 3 === 0
            ? 'rgba(42,56,28,0.22)'
            : 'rgba(102,88,62,0.16)';
      ctx.fillRect(x, y, 5, 5);
    }
  } else if (kind === 'staging') {
    ctx.fillStyle = '#5c584e';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3200; i++) {
      const x = (i * 113) % 512;
      const y = (i * 61) % 512;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(128,120,104,0.20)' : 'rgba(54,50,45,0.22)';
      ctx.fillRect(x, y, 4, 4);
    }
  } else {
    ctx.fillStyle = '#313741';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(18,22,29,0.52)';
    ctx.lineWidth = 2;
    for (let g = 0; g <= 512; g += 128) {
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, g);
      ctx.lineTo(512, g);
      ctx.stroke();
    }
    for (let i = 0; i < 1600; i++) {
      const x = (i * 89) % 512;
      const y = (i * 41) % 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect(x, y, 3, 3);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

/**
 * Dedicated continuous ±Z track lane texture so ruts run cleanly lengthwise along the tank tracks.
 */
function createChurchillRoadStripTexture(kind: 'countryside' | 'staging' | 'bocage'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  if (kind === 'staging') {
    ctx.fillStyle = '#4e4c47';
    ctx.fillRect(0, 0, 512, 512);
    // Steel PSP pierced plank texture sheen + tire/track paths
    ctx.fillStyle = 'rgba(34,32,29,0.34)';
    ctx.fillRect(108, 0, 88, 512);
    ctx.fillRect(316, 0, 88, 512);
    ctx.strokeStyle = 'rgba(205,202,190,0.45)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(28, 0);
    ctx.lineTo(28, 512);
    ctx.moveTo(484, 0);
    ctx.lineTo(484, 512);
    ctx.stroke();
  } else {
    // Country earth / mud-rutted Normandy lane
    ctx.fillStyle = kind === 'bocage' ? '#6c5c46' : '#78664e';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = kind === 'bocage' ? 'rgba(68,54,38,0.48)' : 'rgba(84,68,48,0.40)';
    ctx.fillRect(105, 0, 86, 512);
    ctx.fillRect(321, 0, 86, 512);
    // Central grass verge crown
    ctx.fillStyle = 'rgba(72,88,46,0.38)';
    ctx.fillRect(216, 0, 80, 512);
    for (let i = 0; i < 2400; i++) {
      const x = (i * 83) % 512;
      const y = (i * 47) % 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(44,36,26,0.16)' : 'rgba(155,136,105,0.15)';
      ctx.fillRect(x, y, 4, 5);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 14);
  return tex;
}

export function buildChurchillEnvironment(
  presetId: ChurchillEnvPresetId,
  maxAnisotropy: number
): ChurchillEnvironmentBuild {
  const group = new THREE.Group();
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  let scrollGroundTex: THREE.CanvasTexture | null = null;
  let scrollRoadTex: THREE.CanvasTexture | null = null;

  const groundTex = track(
    createTurfOrFloorTexture(
      presetId === 'british-staging'
        ? 'staging'
        : presetId === 'normandy-rural'
          ? 'bocage'
          : presetId === 'museum'
            ? 'museum'
            : 'countryside'
    )
  );
  groundTex.anisotropy = maxAnisotropy;
  if (presetId !== 'museum') scrollGroundTex = groundTex;

  const groundMat = track(
    new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: presetId === 'museum' ? 0.54 : 0.94,
      metalness: presetId === 'museum' ? 0.14 : 0.02,
    })
  );
  const groundGeo = track(new THREE.PlaneGeometry(140, 140));
  groundGeo.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.y = -0.005;
  ground.receiveShadow = true;
  group.add(ground);

  // Road strip for outdoor theatres aligned cleanly along ±Z
  if (presetId !== 'museum') {
    const roadKind =
      presetId === 'british-staging' ? 'staging' : presetId === 'normandy-rural' ? 'bocage' : 'countryside';
    const roadTex = track(createChurchillRoadStripTexture(roadKind));
    roadTex.anisotropy = maxAnisotropy;
    scrollRoadTex = roadTex;

    const roadMat = track(
      new THREE.MeshStandardMaterial({
        map: roadTex,
        roughness: 0.90,
        metalness: 0.03,
      })
    );
    const roadGeo = track(new THREE.PlaneGeometry(presetId === 'british-staging' ? 7.6 : 5.4, 140));
    roadGeo.rotateX(-Math.PI / 2);
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.position.y = 0.0;
    road.receiveShadow = true;
    group.add(road);
  }

  if (presetId === 'western-europe' || presetId === 'normandy-rural') {
    const isBocage = presetId === 'normandy-rural';
    const hillMat = track(
      new THREE.MeshStandardMaterial({
        color: isBocage ? 0x455834 : 0x4b603c,
        roughness: 0.95,
      })
    );
    const hillGeo = track(new THREE.SphereGeometry(20, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5));
    [
      [-32, -0.8, -30, 1.5, 0.25, 1.3],
      [34, -0.8, -28, 1.6, 0.28, 1.2],
      [0, -1.0, -48, 2.4, 0.30, 1.2],
    ].forEach(([x, y, z, sx, sy, sz]) => {
      const h = new THREE.Mesh(hillGeo, hillMat);
      h.position.set(x, y, z);
      h.scale.set(sx, sy, sz);
      h.receiveShadow = true;
      group.add(h);
    });

    const trunkMat = track(new THREE.MeshStandardMaterial({ color: 0x4f3e2e, roughness: 0.9 }));
    const leafMat = track(
      new THREE.MeshStandardMaterial({
        color: isBocage ? 0x3b4d2b : 0x445d31,
        roughness: 0.88,
      })
    );
    const trunkGeo = track(new THREE.CylinderGeometry(0.16, 0.25, 2.5, 8));
    const canopyGeo = track(new THREE.DodecahedronGeometry(1.75, 1));

    const trees = [
      [-11.5, -9.5, 1.25],
      [11.8, -11.0, 1.35],
      [-14.0, 7.5, 1.15],
      [13.5, 8.2, 1.10],
      [-8.5, -24.0, 1.45],
      [10.2, -25.0, 1.30],
    ];
    trees.forEach(([x, z, sc]) => {
      const tGrp = new THREE.Group();
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 1.25;
      trunk.castShadow = true;
      tGrp.add(trunk);
      const canopy = new THREE.Mesh(canopyGeo, leafMat);
      canopy.position.y = 3.2;
      canopy.castShadow = true;
      tGrp.add(canopy);
      tGrp.position.set(x, 0, z);
      tGrp.scale.setScalar(sc);
      group.add(tGrp);
    });

    if (isBocage) {
      // Sunken Normandy bocage earth banks + dense hedge bushes + stone farmhouse wall
      const bankMat = track(new THREE.MeshStandardMaterial({ color: 0x5c4c37, roughness: 0.94 }));
      const hedgeMat = track(new THREE.MeshStandardMaterial({ color: 0x354725, roughness: 0.92 }));
      const bankGeo = track(new THREE.BoxGeometry(1.9, 1.05, 58));
      const bushGeo = track(new THREE.DodecahedronGeometry(0.95, 1));
      for (const sx of [-5.2, 5.2]) {
        const bank = new THREE.Mesh(bankGeo, bankMat);
        bank.position.set(sx, 0.50, -4);
        bank.castShadow = true;
        bank.receiveShadow = true;
        group.add(bank);
        for (let hz = -28; hz <= 20; hz += 2.6) {
          const bush = new THREE.Mesh(bushGeo, hedgeMat);
          bush.position.set(sx + (hz % 2 === 0 ? 0.15 : -0.15), 1.35, hz);
          bush.scale.set(1.05, 0.85, 1.35);
          bush.castShadow = true;
          group.add(bush);
        }
      }
      // Weathered Norman limestone wall corner
      const stoneMat = track(new THREE.MeshStandardMaterial({ color: 0x9b9282, roughness: 0.88 }));
      const barnWall = new THREE.Mesh(track(new THREE.BoxGeometry(5.6, 3.8, 7.2)), stoneMat);
      barnWall.position.set(-13.8, 1.9, -15.5);
      barnWall.castShadow = true;
      barnWall.receiveShadow = true;
      group.add(barnWall);
      const slateMat = track(new THREE.MeshStandardMaterial({ color: 0x454952, roughness: 0.78 }));
      const roof = new THREE.Mesh(track(new THREE.ConeGeometry(4.8, 2.2, 4)), slateMat);
      roof.position.set(-13.8, 4.9, -15.5);
      roof.rotation.y = Math.PI / 4;
      group.add(roof);
    } else {
      // Countryside timber rail fence along lane
      const postMat = track(new THREE.MeshStandardMaterial({ color: 0x624d38, roughness: 0.9 }));
      const postGeo = track(new THREE.CylinderGeometry(0.06, 0.075, 1.15, 7));
      [-7.5, 7.5].forEach((fx) => {
        for (let z = -22; z <= 18; z += 4.5) {
          const post = new THREE.Mesh(postGeo, postMat);
          post.position.set(fx, 0.57, z);
          post.castShadow = true;
          group.add(post);
        }
      });
    }
  } else if (presetId === 'british-staging') {
    // Corrugated steel British Nissen Hut (roof arched lengthwise cleanly along ±Z!)
    const wallMat = track(new THREE.MeshStandardMaterial({ color: 0x4e5445, roughness: 0.64, metalness: 0.34 }));
    const rustDoorMat = track(new THREE.MeshStandardMaterial({ color: 0x3b4036, roughness: 0.72 }));

    const nissenBodyGeo = track(
      new THREE.CylinderGeometry(3.2, 3.2, 11.5, 22, 1, false, 0, Math.PI)
    );
    nissenBodyGeo.rotateZ(Math.PI / 2);
    nissenBodyGeo.rotateY(Math.PI / 2);
    const nissen = new THREE.Mesh(nissenBodyGeo, wallMat);
    nissen.position.set(-10.5, 0.0, -10.0);
    nissen.castShadow = true;
    nissen.receiveShadow = true;
    group.add(nissen);

    const endWall = new THREE.Mesh(track(new THREE.BoxGeometry(6.2, 2.8, 0.25)), rustDoorMat);
    endWall.position.set(-10.5, 1.4, -4.25);
    group.add(endWall);

    // Timber duckboards & logistics fuel drums
    const woodMat = track(new THREE.MeshStandardMaterial({ color: 0x7e6645, roughness: 0.85 }));
    const drumMat = track(new THREE.MeshStandardMaterial({ color: 0x4d5841, roughness: 0.56, metalness: 0.22 }));
    const crateGeo = track(new THREE.BoxGeometry(0.95, 0.82, 0.95));
    [
      [-6.8, 0.41, 4.6],
      [-5.75, 0.41, 4.7],
      [-6.3, 1.23, 4.65],
    ].forEach(([cx, cy, cz]) => {
      const crate = new THREE.Mesh(crateGeo, woodMat);
      crate.position.set(cx, cy, cz);
      crate.castShadow = true;
      group.add(crate);
    });

    const drumGeo = track(new THREE.CylinderGeometry(0.28, 0.28, 0.88, 16));
    [
      [6.4, 0.44, -4.8],
      [7.1, 0.44, -5.2],
      [6.8, 0.44, -4.1],
    ].forEach(([dx, dy, dz]) => {
      const d = new THREE.Mesh(drumGeo, drumMat);
      d.position.set(dx, dy, dz);
      d.castShadow = true;
      group.add(d);
    });
  } else {
    // Illuminated Bovington-style Museum Hall
    const plinthMat = track(new THREE.MeshStandardMaterial({ color: 0x3f4654, roughness: 0.58, metalness: 0.14 }));
    const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(5.6, 0.012, 9.6)), plinthMat);
    plinth.position.y = -0.002;
    plinth.receiveShadow = true;
    group.add(plinth);

    const brassMat = track(new THREE.MeshStandardMaterial({ color: 0xc29e53, roughness: 0.34, metalness: 0.80 }));
    const postGeo = track(new THREE.CylinderGeometry(0.032, 0.032, 0.90, 12));
    const baseGeo = track(new THREE.CylinderGeometry(0.14, 0.16, 0.036, 16));
    // Keep foreground camera corridors unobstructed
    [
      [-3.5, 4.4],
      [-3.5, -4.4],
      [3.5, -4.4],
      [3.5, 4.4],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(postGeo, brassMat);
      post.position.set(px, 0.45, pz);
      post.castShadow = true;
      group.add(post);
      const base = new THREE.Mesh(baseGeo, brassMat);
      base.position.set(px, 0.018, pz);
      group.add(base);
    });

    // Architectural museum lectern plaque
    const standPost = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 1.02, 0.12)), brassMat);
    standPost.position.set(-4.35, 0.51, 3.15);
    group.add(standPost);
    const board = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.10, 0.68, 0.06)),
      track(new THREE.MeshStandardMaterial({ color: 0x2f3b31, roughness: 0.52 }))
    );
    board.position.set(-4.35, 1.05, 3.15);
    board.rotation.set(-0.42, 0.55, 0);
    group.add(board);

    // Overhead skylight ceiling trusses (high clear above tank)
    const trussMat = track(new THREE.MeshStandardMaterial({ color: 0x202630, roughness: 0.72, metalness: 0.42 }));
    const beamGeo = track(new THREE.BoxGeometry(36, 0.38, 0.42));
    [-12, -2, 8].forEach((bz) => {
      const beam = new THREE.Mesh(beamGeo, trussMat);
      beam.position.set(0, 9.6, bz);
      group.add(beam);
    });
  }

  if (presetId !== 'museum') {
    for (let i = 0; i < 8; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const tree =
        i % 2 === 0
          ? buildBroadleafTree(4100 + i * 19, { height: 6.2 + (i % 3) * 1.0 })
          : buildLayeredConifer(4200 + i * 29, { height: 6.8 + (i % 3) * 1.1 });
      tree.position.set(side * (12.0 + (i % 3) * 3.8), 0, -24 + i * 7.0);
      group.add(tree);
    }
    group.add(buildRainPuddle(1.15, 2.1, 1.5, 6.2, 0.024));
  }

  return {
    group,
    scrollGroundTex,
    scrollRoadTex,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
