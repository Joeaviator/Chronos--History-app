import * as THREE from 'three';
import { buildBroadleafTree, buildLayeredConifer, buildRainPuddle } from './envRealismUtils';

export type Is2EnvPresetId =
  | 'eastern-winter'
  | 'eastern-countryside'
  | 'berlin-1945'
  | 'museum';

export interface Is2EnvPreset {
  id: Is2EnvPresetId;
  label: string;
  shortLabel: string;
  terrainSurfaceLabel: string;
  subtitle: string;
  skyColor: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  sunColor: string;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  fillColor: string;
  fillIntensity: number;
  weathering: number;
  dustTint: string;
}

export const IS2_ENV_PRESETS: Is2EnvPreset[] = [
  {
    id: 'eastern-winter',
    label: 'Eastern Front Winter',
    shortLabel: 'Winter Front',
    terrainSurfaceLabel: 'Snow-Packed Rutted Track',
    subtitle: 'Frozen Vistula–Oder snowscape & frosted pine shelterbelt (Winter 1944–45)',
    skyColor: '#b7c4d0',
    fogColor: '#b7c4d0',
    fogNear: 28,
    fogFar: 98,
    sunColor: '#f1f5fb',
    sunIntensity: 2.35,
    sunPos: [16, 20, 14],
    hemiSky: '#d4e0ec',
    hemiGround: '#4a4e56',
    hemiIntensity: 1.1,
    fillColor: '#a7bed6',
    fillIntensity: 0.56,
    weathering: 0.86,
    dustTint: '#8e928f',
  },
  {
    id: 'eastern-countryside',
    label: 'Eastern Countryside',
    shortLabel: 'Countryside',
    terrainSurfaceLabel: 'Rutted Steppe Earth & Clay Lane',
    subtitle: 'Operation Bagration birch & pine steppe track (Summer 1944)',
    skyColor: '#96b8d8',
    fogColor: '#a6c2da',
    fogNear: 30,
    fogFar: 105,
    sunColor: '#fff5e2',
    sunIntensity: 2.7,
    sunPos: [17, 22, 14],
    hemiSky: '#c0d9f0',
    hemiGround: '#495238',
    hemiIntensity: 1.08,
    fillColor: '#b5cde2',
    fillIntensity: 0.52,
    weathering: 0.62,
    dustTint: '#6c5f4b',
  },
  {
    id: 'berlin-1945',
    label: 'Berlin 1945 Street',
    shortLabel: 'Berlin 1945',
    terrainSurfaceLabel: 'Cobblestone Avenue & Brick Rubble',
    subtitle: 'Ruined Berlin cobblestone boulevard during April–May 1945 urban assault',
    skyColor: '#7a7874',
    fogColor: '#78746e',
    fogNear: 24,
    fogFar: 86,
    sunColor: '#ffe0bd',
    sunIntensity: 2.45,
    sunPos: [15, 18, 12],
    hemiSky: '#9f9b95',
    hemiGround: '#3d3935',
    hemiIntensity: 1.0,
    fillColor: '#b89f84',
    fillIntensity: 0.52,
    weathering: 0.82,
    dustTint: '#635c55',
  },
  {
    id: 'museum',
    label: 'Museum Hall',
    shortLabel: 'Museum Hall',
    terrainSurfaceLabel: 'Illuminated Kubinka Gallery Plinth',
    subtitle: 'Curated indoor heavy armour gallery with exhibition plinth & brass stanchions',
    skyColor: '#191e26',
    fogColor: '#191e26',
    fogNear: 28,
    fogFar: 80,
    sunColor: '#fff5e6',
    sunIntensity: 2.45,
    sunPos: [10, 18, 12],
    hemiSky: '#c6d2e0',
    hemiGround: '#2b303a',
    hemiIntensity: 1.08,
    fillColor: '#9fc5e8',
    fillIntensity: 0.7,
    weathering: 0.1,
    dustTint: '#55575c',
  },
];

export interface Is2EnvironmentBuild {
  group: THREE.Group;
  scrollGroundTex: THREE.CanvasTexture | null;
  scrollRoadTex: THREE.CanvasTexture | null;
  dispose: () => void;
}

/**
 * Deterministic uneven terrain profile under left/right tracks for torsion-bar wheel articulation.
 */
export function sampleIs2Terrain(zWorld: number, sideSign: number): number {
  const phase = sideSign > 0 ? 0.0 : 1.15;
  return (
    Math.sin(zWorld * 0.85 + phase) * 0.022 +
    Math.cos(zWorld * 1.9 - phase * 0.7) * 0.011
  );
}

function createGroundTexture(presetId: Is2EnvPresetId): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  if (presetId === 'eastern-winter') {
    ctx.fillStyle = '#c8cfd6';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3800; i++) {
      const x = (i * 97) % 512;
      const y = (i * 53) % 512;
      ctx.fillStyle =
        i % 3 === 0 ? 'rgba(238,244,250,0.34)' : 'rgba(138,146,154,0.20)';
      ctx.fillRect(x, y, 5, 5);
    }
  } else if (presetId === 'eastern-countryside') {
    ctx.fillStyle = '#4e613a';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3600; i++) {
      const x = (i * 89) % 512;
      const y = (i * 59) % 512;
      ctx.fillStyle =
        i % 4 === 0
          ? 'rgba(118,136,78,0.22)'
          : i % 3 === 0
            ? 'rgba(42,56,28,0.22)'
            : 'rgba(102,88,62,0.16)';
      ctx.fillRect(x, y, 5, 5);
    }
  } else if (presetId === 'berlin-1945') {
    ctx.fillStyle = '#534e49';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 3800; i++) {
      const x = (i * 107) % 512;
      const y = (i * 61) % 512;
      ctx.fillStyle =
        i % 4 === 0
          ? 'rgba(148,92,72,0.20)'
          : i % 3 === 0
            ? 'rgba(116,110,104,0.24)'
            : 'rgba(42,38,34,0.24)';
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
      const x = (i * 83) % 512;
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
 * Dedicated continuous ±Z track lane texture so ruts or cobblestones run lengthwise along tracks.
 */
function createRoadStripTexture(presetId: Is2EnvPresetId): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  if (presetId === 'eastern-winter') {
    ctx.fillStyle = '#bcc4cc';
    ctx.fillRect(0, 0, 512, 512);
    // Muddy thawed IS-2 650mm track ruts through compacted snow
    ctx.fillStyle = 'rgba(72,62,48,0.62)';
    ctx.fillRect(98, 0, 96, 512);
    ctx.fillRect(318, 0, 96, 512);
    for (let i = 0; i < 2400; i++) {
      const x = (i * 79) % 512;
      const y = (i * 47) % 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(242,246,250,0.28)' : 'rgba(84,78,70,0.16)';
      ctx.fillRect(x, y, 4, 5);
    }
  } else if (presetId === 'berlin-1945') {
    ctx.fillStyle = '#5c5853';
    ctx.fillRect(0, 0, 512, 512);
    // Cobblestone courses
    ctx.strokeStyle = 'rgba(34,31,29,0.52)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 512; row += 24) {
      ctx.beginPath();
      ctx.moveTo(0, row);
      ctx.lineTo(512, row);
      ctx.stroke();
      const offset = (row / 24) % 2 === 0 ? 0 : 16;
      for (let col = offset; col < 512; col += 32) {
        ctx.beginPath();
        ctx.moveTo(col, row);
        ctx.lineTo(col, row + 24);
        ctx.stroke();
      }
    }
    // Brick dust & track scuffing along street lanes
    ctx.fillStyle = 'rgba(138,88,68,0.24)';
    ctx.fillRect(96, 0, 98, 512);
    ctx.fillRect(318, 0, 98, 512);
  } else {
    // Eastern steppe clay & earth lane
    ctx.fillStyle = '#73624a';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = 'rgba(74,60,42,0.46)';
    ctx.fillRect(98, 0, 96, 512);
    ctx.fillRect(318, 0, 96, 512);
    ctx.fillStyle = 'rgba(74,90,46,0.34)';
    ctx.fillRect(214, 0, 84, 512);
    for (let i = 0; i < 2400; i++) {
      const x = (i * 83) % 512;
      const y = (i * 47) % 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(42,34,24,0.16)' : 'rgba(154,134,102,0.14)';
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

export function buildIs2Environment(
  presetId: Is2EnvPresetId,
  maxAnisotropy: number,
  isSoftwareGl: boolean
): Is2EnvironmentBuild {
  const group = new THREE.Group();
  group.name = `is2_env_${presetId}`;
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  let scrollGroundTex: THREE.CanvasTexture | null = null;
  let scrollRoadTex: THREE.CanvasTexture | null = null;

  const groundTex = track(createGroundTexture(presetId));
  groundTex.anisotropy = maxAnisotropy;
  if (presetId !== 'museum') scrollGroundTex = groundTex;

  const groundMat = track(
    new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: presetId === 'museum' ? 0.50 : 0.94,
      metalness: presetId === 'museum' ? 0.14 : 0.02,
    })
  );
  const groundGeo = track(new THREE.PlaneGeometry(140, 140));
  groundGeo.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.y = -0.005;
  ground.receiveShadow = true;
  group.add(ground);

  if (presetId !== 'museum') {
    const roadTex = track(createRoadStripTexture(presetId));
    roadTex.anisotropy = maxAnisotropy;
    scrollRoadTex = roadTex;

    const roadMat = track(
      new THREE.MeshStandardMaterial({
        map: roadTex,
        roughness: presetId === 'berlin-1945' ? 0.82 : 0.92,
        metalness: 0.03,
      })
    );
    const roadGeo = track(new THREE.PlaneGeometry(presetId === 'berlin-1945' ? 7.8 : 5.6, 140));
    roadGeo.rotateX(-Math.PI / 2);
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.position.y = 0.0;
    road.receiveShadow = true;
    group.add(road);
  }

  let seed = presetId === 'eastern-winter' ? 1945 : presetId === 'berlin-1945' ? 4505 : 1944;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  if (presetId === 'eastern-winter' || presetId === 'eastern-countryside') {
    const isWinter = presetId === 'eastern-winter';

    // Distant rolling ridge silhouettes
    const hillMat = track(
      new THREE.MeshStandardMaterial({
        color: isWinter ? 0xc2cad2 : 0x4b603c,
        roughness: 0.95,
      })
    );
    const hillGeo = track(new THREE.SphereGeometry(20, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5));
    [
      [-34, -0.8, -32, 1.6, 0.24, 1.3],
      [35, -0.8, -28, 1.5, 0.28, 1.2],
      [0, -1.0, -50, 2.4, 0.30, 1.2],
    ].forEach(([x, y, z, sx, sy, sz]) => {
      const h = new THREE.Mesh(hillGeo, hillMat);
      h.position.set(x, y, z);
      h.scale.set(sx, sy, sz);
      h.receiveShadow = true;
      group.add(h);
    });

    // Instanced birch/pine shelterbelt trees
    const treeCount = isSoftwareGl ? 20 : 42;
    const dummy = new THREE.Object3D();
    const trunkGeo = track(new THREE.CylinderGeometry(0.11, 0.21, 3.6, 8));
    const trunkMat = track(
      new THREE.MeshStandardMaterial({
        color: isWinter ? 0xd9dce0 : 0x574331,
        roughness: 0.92,
      })
    );
    const canopyMat = track(
      new THREE.MeshStandardMaterial({
        color: isWinter ? 0x4b5f4c : 0x3d582d,
        roughness: 0.9,
        flatShading: true,
      })
    );
    const canopyParts = (
      isWinter
        ? [
            (() => { const g = new THREE.ConeGeometry(1.65, 2.3, 9); g.translate(0, -0.7, 0); return g; })(),
            (() => { const g = new THREE.ConeGeometry(1.32, 2.2, 9); g.translate(0, 0.45, 0); return g; })(),
            (() => { const g = new THREE.ConeGeometry(0.9, 1.9, 9); g.translate(0, 1.5, 0); return g; })(),
          ]
        : [
            (() => { const g = new THREE.DodecahedronGeometry(1.45, 1); g.translate(0, 0.2, 0); return g; })(),
            (() => { const g = new THREE.DodecahedronGeometry(1.12, 1); g.translate(0.85, -0.15, 0.35); return g; })(),
            (() => { const g = new THREE.DodecahedronGeometry(1.08, 1); g.translate(-0.8, -0.2, -0.35); return g; })(),
          ]
    ).map((g) => track(g));

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const canopies = canopyParts.map((pg) => new THREE.InstancedMesh(pg, canopyMat, treeCount));

    for (let i = 0; i < treeCount; i++) {
      const side = rand() > 0.5 ? 1 : -1;
      const tx = side * (8.8 + rand() * 28);
      const tz = (rand() - 0.5) * 80;
      const s = 0.8 + rand() * 0.95;
      const yaw = rand() * Math.PI * 2;
      dummy.position.set(tx, 1.7 * s, tz);
      dummy.scale.setScalar(s);
      dummy.rotation.set(0, yaw, 0);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tx, (isWinter ? 4.1 : 3.85) * s, tz);
      dummy.scale.set(s * (0.9 + rand() * 0.3), s * (0.9 + rand() * 0.35), s * (0.9 + rand() * 0.3));
      dummy.updateMatrix();
      canopies.forEach((cm) => cm.setMatrixAt(i, dummy.matrix));
    }
    trunks.instanceMatrix.needsUpdate = true;
    canopies.forEach((cm) => (cm.instanceMatrix.needsUpdate = true));
    group.add(trunks, ...canopies);

    // Snowdrifts or timber road marker posts
    const postGeo = track(new THREE.CylinderGeometry(0.06, 0.08, 1.15, 7));
    const postMat = track(new THREE.MeshStandardMaterial({ color: 0x5d4a36, roughness: 0.92 }));
    [-6.0, 6.0].forEach((fx) => {
      for (let z = -22; z <= 18; z += 5.5) {
        const p = new THREE.Mesh(postGeo, postMat);
        p.position.set(fx, 0.56, z);
        p.castShadow = !isSoftwareGl;
        group.add(p);
      }
    });
  } else if (presetId === 'berlin-1945') {
    // Ruined Berlin masonry building facades, curbs, brick rubble & iron streetlamps
    const brickMat = track(new THREE.MeshStandardMaterial({ color: 0x764c3d, roughness: 0.92 }));
    const plasterMat = track(new THREE.MeshStandardMaterial({ color: 0x8b847a, roughness: 0.9 }));
    const stoneMat = track(new THREE.MeshStandardMaterial({ color: 0x57544f, roughness: 0.88 }));
    const ironMat = track(new THREE.MeshStandardMaterial({ color: 0x26292e, roughness: 0.58, metalness: 0.6 }));

    // Raised granite sidewalks bordering the cobblestone boulevard
    const curbGeo = track(new THREE.BoxGeometry(3.2, 0.16, 68));
    [-5.5, 5.5].forEach((cx) => {
      const curb = new THREE.Mesh(curbGeo, stoneMat);
      curb.position.set(cx, 0.08, -2);
      curb.receiveShadow = true;
      group.add(curb);
    });

    // Shattered masonry building facades kept safely outside camera orbit lanes
    const buildings: [number, number, number, number, number, number][] = [
      [-11.8, 3.6, -12.0, 5.4, 7.2, 9.5],
      [-12.2, 2.8, 2.5, 5.2, 5.6, 8.2],
      [12.0, 3.4, -10.0, 5.6, 6.8, 9.0],
      [12.4, 2.3, 4.0, 5.0, 4.6, 7.6],
    ];
    buildings.forEach(([bx, by, bz, w, h, d], idx) => {
      const wall = new THREE.Mesh(
        track(new THREE.BoxGeometry(w, h, d)),
        idx % 2 === 0 ? plasterMat : brickMat
      );
      wall.position.set(bx, by, bz);
      wall.castShadow = !isSoftwareGl;
      wall.receiveShadow = true;
      group.add(wall);

      // Broken upper parapet steps
      const parapet = new THREE.Mesh(
        track(new THREE.BoxGeometry(w * 0.92, 1.4, d * 0.48)),
        brickMat
      );
      parapet.position.set(bx, h + 0.6, bz - d * 0.18);
      group.add(parapet);
    });

    // Brick & stone rubble mounds along sidewalks
    const rubbleGeo = track(new THREE.DodecahedronGeometry(0.65, 1));
    const rubble = new THREE.InstancedMesh(rubbleGeo, brickMat, 22);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 22; i++) {
      const side = i < 11 ? 1 : -1;
      dummy.position.set(side * (4.9 + rand() * 3.2), 0.22, -18 + rand() * 32);
      dummy.scale.set(0.6 + rand() * 1.1, 0.35 + rand() * 0.6, 0.6 + rand() * 1.1);
      dummy.rotation.set(rand(), rand() * Math.PI * 2, rand());
      dummy.updateMatrix();
      rubble.setMatrixAt(i, dummy.matrix);
    }
    rubble.instanceMatrix.needsUpdate = true;
    group.add(rubble);

    // Berlin wrought-iron streetlamps
    const poleGeo = track(new THREE.CylinderGeometry(0.06, 0.09, 4.1, 8));
    const armGeo = track(new THREE.BoxGeometry(0.55, 0.08, 0.08));
    [-4.35, 4.35].forEach((lx) => {
      for (const lz of [-10, 6]) {
        const pole = new THREE.Mesh(poleGeo, ironMat);
        pole.position.set(lx, 2.05, lz);
        pole.castShadow = !isSoftwareGl;
        const arm = new THREE.Mesh(armGeo, ironMat);
        arm.position.set(lx - Math.sign(lx) * 0.24, 4.05, lz);
        group.add(pole, arm);
      }
    });
  } else {
    // Illuminated Kubinka-Style Exhibition Gallery
    const plinthMat = track(
      new THREE.MeshStandardMaterial({ color: 0x3b4250, roughness: 0.56, metalness: 0.16 })
    );
    const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(5.8, 0.014, 10.2)), plinthMat);
    plinth.position.set(0, -0.002, 0.35);
    plinth.receiveShadow = true;
    group.add(plinth);

    const brassMat = track(
      new THREE.MeshStandardMaterial({ color: 0xc29e53, roughness: 0.34, metalness: 0.82 })
    );
    const trim = new THREE.Mesh(track(new THREE.BoxGeometry(5.96, 0.010, 10.36)), brassMat);
    trim.position.set(0, -0.004, 0.35);
    group.add(trim);

    const postGeo = track(new THREE.CylinderGeometry(0.032, 0.032, 0.90, 12));
    const baseGeo = track(new THREE.CylinderGeometry(0.14, 0.16, 0.036, 16));
    [
      [-3.8, 5.2],
      [-3.8, -4.6],
      [3.8, -4.6],
      [3.8, 5.2],
    ].forEach(([px, pz]) => {
      const post = new THREE.Mesh(postGeo, brassMat);
      post.position.set(px, 0.45, pz);
      post.castShadow = !isSoftwareGl;
      const base = new THREE.Mesh(baseGeo, brassMat);
      base.position.set(px, 0.018, pz);
      group.add(post, base);
    });

    const standPost = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 1.02, 0.11)), brassMat);
    standPost.position.set(-4.35, 0.51, 3.6);
    const board = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.12, 0.66, 0.05)),
      track(new THREE.MeshStandardMaterial({ color: 0x6b1d1d, roughness: 0.54 }))
    );
    board.position.set(-4.35, 1.05, 3.6);
    board.rotation.set(-0.42, 0.55, 0);
    group.add(standPost, board);

    const trussMat = track(
      new THREE.MeshStandardMaterial({ color: 0x202630, roughness: 0.72, metalness: 0.42 })
    );
    const beamGeo = track(new THREE.BoxGeometry(36, 0.38, 0.42));
    [-12, -2, 8].forEach((bz) => {
      const beam = new THREE.Mesh(beamGeo, trussMat);
      beam.position.set(0, 9.8, bz);
      group.add(beam);
    });
  }

  if (presetId === 'eastern-winter' || presetId === 'eastern-countryside') {
    const isWin = presetId === 'eastern-winter';
    for (let i = 0; i < 8; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const tree =
        i % 3 === 0
          ? buildLayeredConifer(5100 + i * 17, { height: 6.8 + (i % 3) * 1.1, snowDusted: isWin })
          : buildBroadleafTree(5200 + i * 23, {
              height: 6.0 + (i % 3) * 1.0,
              trunkColor: i % 2 === 0 ? 0xcac3b7 : 0x4b3b2c,
              winterBare: isWin,
            });
      tree.position.set(side * (12.2 + (i % 3) * 3.8), 0, -24 + i * 7.2);
      group.add(tree);
    }
    if (!isWin) {
      group.add(buildRainPuddle(1.1, 1.9, -1.5, 5.5, 0.024));
    }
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
