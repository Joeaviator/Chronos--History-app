import * as THREE from 'three';
import { buildBroadleafTree, buildLayeredConifer, buildRainPuddle } from './envRealismUtils';

export type T34EnvPresetId = 'eastern-winter' | 'european' | 'soviet-staging' | 'museum';

export interface T34EnvPreset {
  id: T34EnvPresetId;
  label: string;
  shortLabel: string;
  terrainSurfaceLabel: string;
  description: string;
  skyHex: string;
  fogHex: string;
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
  weatheringFactor: number;
  dustTintHex: string;
}

export const T34_ENV_PRESETS: T34EnvPreset[] = [
  {
    id: 'eastern-winter',
    label: 'Eastern Front Winter Landscape',
    shortLabel: 'Winter Front',
    terrainSurfaceLabel: 'Snow-Packed Rutted Track',
    description: 'Frozen snow-blanketed Russian steppe road lined with birch and frosted spruce trees under pale winter overcast.',
    skyHex: '#b8c3cf',
    fogHex: '#b8c3cf',
    fogNear: 28,
    fogFar: 95,
    sunColor: '#eff4fa',
    sunIntensity: 2.3,
    sunPos: [15, 19, 13],
    hemiSky: '#d5e0eb',
    hemiGround: '#4a4e54',
    hemiIntensity: 1.1,
    fillColor: '#a8bfd6',
    fillIntensity: 0.58,
    weatheringFactor: 0.88,
    dustTintHex: '#8d908b',
  },
  {
    id: 'european',
    label: 'European Countryside (1945)',
    shortLabel: 'European Road',
    terrainSurfaceLabel: 'Rural Cobbled Roadway',
    description: 'Central European country lane framed by green verges, stone boundary walls, and mature broadleaf oaks.',
    skyHex: '#9ec0de',
    fogHex: '#adc6dc',
    fogNear: 32,
    fogFar: 105,
    sunColor: '#fff8e8',
    sunIntensity: 2.85,
    sunPos: [16, 22, 16],
    hemiSky: '#c3dbf2',
    hemiGround: '#4c5439',
    hemiIntensity: 1.05,
    fillColor: '#b7cde3',
    fillIntensity: 0.52,
    weatheringFactor: 0.56,
    dustTintHex: '#6a624f',
  },
  {
    id: 'soviet-staging',
    label: 'Soviet Military Staging Area',
    shortLabel: 'Staging Depot',
    terrainSurfaceLabel: 'Compacted Depot Earth & Timber',
    description: 'Rear-area armoured assembly yard with timber corduroy planking, supply crates, fuel drums, and timber depot facade.',
    skyHex: '#a89f92',
    fogHex: '#a89f92',
    fogNear: 28,
    fogFar: 90,
    sunColor: '#ffebd0',
    sunIntensity: 2.65,
    sunPos: [17, 16, 12],
    hemiSky: '#cfc7bc',
    hemiGround: '#4b3f32',
    hemiIntensity: 1.0,
    fillColor: '#d4b898',
    fillIntensity: 0.55,
    weatheringFactor: 0.82,
    dustTintHex: '#5b4b3a',
  },
  {
    id: 'museum',
    label: 'Museum Exhibition Hall',
    shortLabel: 'Museum Hall',
    terrainSurfaceLabel: 'Polished Concrete Gallery',
    description: 'Curated indoor armoured exhibition gallery with polished concrete floor plinth, brass stanchions, and gallery lighting.',
    skyHex: '#191d24',
    fogHex: '#191d24',
    fogNear: 30,
    fogFar: 75,
    sunColor: '#fff6e8',
    sunIntensity: 2.65,
    sunPos: [9, 14, 10],
    hemiSky: '#98a6b8',
    hemiGround: '#24272d',
    hemiIntensity: 0.92,
    fillColor: '#9fc5e8',
    fillIntensity: 0.72,
    weatheringFactor: 0.14,
    dustTintHex: '#59595e',
  },
];

export interface T34EnvironmentBuild {
  root: THREE.Group;
  groundHeightAt: (x: number, z: number) => number;
  dispose: () => void;
}

function createGroundTexture(envId: T34EnvPresetId): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bCtx = b.getContext('2d')!;

  let seed = envId === 'eastern-winter' ? 1941 : envId === 'european' ? 1945 : envId === 'soviet-staging' ? 112 : 183;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  if (envId === 'eastern-winter') {
    ctx.fillStyle = '#c8ced4';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#828282';
    bCtx.fillRect(0, 0, size, size);
    for (let i = 0; i < 4200; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 1 + rand() * 5;
      ctx.fillStyle = rand() > 0.45 ? 'rgba(232,238,244,0.35)' : 'rgba(130,136,140,0.22)';
      ctx.fillRect(x, y, r, r);
      bCtx.fillStyle = rand() > 0.5 ? 'rgba(175,175,175,0.22)' : 'rgba(70,70,70,0.22)';
      bCtx.fillRect(x, y, r, r);
    }
    // Dark muddy tank track ruts thawed through snow along central Z lane
    ctx.fillStyle = 'rgba(68,58,46,0.68)';
    ctx.fillRect(size * 0.415, 0, size * 0.042, size);
    ctx.fillRect(size * 0.543, 0, size * 0.042, size);
  } else if (envId === 'european') {
    ctx.fillStyle = '#4e5f39';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#7e7e7e';
    bCtx.fillRect(0, 0, size, size);
    for (let i = 0; i < 4200; i++) {
      const x = rand() * size;
      const y = rand() * size;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(92,112,60,0.3)' : 'rgba(56,70,40,0.3)';
      ctx.fillRect(x, y, 3, 3);
    }
    ctx.fillStyle = '#7a7266';
    ctx.fillRect(size * 0.36, 0, size * 0.28, size);
    for (let i = 0; i < 2400; i++) {
      const x = size * 0.36 + rand() * size * 0.28;
      const y = rand() * size;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(148,140,126,0.34)' : 'rgba(84,78,70,0.34)';
      ctx.fillRect(x, y, 3, 3);
    }
  } else if (envId === 'soviet-staging') {
    ctx.fillStyle = '#5e503f';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#7c7c7c';
    bCtx.fillRect(0, 0, size, size);
    for (let i = 0; i < 4800; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 1 + rand() * 4;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(116,98,78,0.28)' : 'rgba(54,44,33,0.32)';
      ctx.fillRect(x, y, r, r);
      bCtx.fillStyle = rand() > 0.5 ? 'rgba(165,165,165,0.22)' : 'rgba(72,72,72,0.22)';
      bCtx.fillRect(x, y, r, r);
    }
    // Oil stains & track ruts in staging lane
    ctx.fillStyle = 'rgba(38,32,26,0.48)';
    ctx.fillRect(size * 0.415, 0, size * 0.042, size);
    ctx.fillRect(size * 0.543, 0, size * 0.042, size);
  } else {
    ctx.fillStyle = '#333840';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);
    for (let i = 0; i < 2400; i++) {
      const x = rand() * size;
      const y = rand() * size;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)';
      ctx.fillRect(x, y, 3, 3);
    }
    ctx.strokeStyle = 'rgba(20,23,28,0.55)';
    ctx.lineWidth = 2;
    for (let k = 0; k <= size; k += 128) {
      ctx.beginPath();
      ctx.moveTo(k, 0);
      ctx.lineTo(k, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, k);
      ctx.lineTo(size, k);
      ctx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(envId === 'museum' ? 6 : 8, envId === 'museum' ? 6 : 8);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(envId === 'museum' ? 6 : 8, envId === 'museum' ? 6 : 8);

  return { map, bumpMap };
}

export function buildT34Environment(
  envId: T34EnvPresetId,
  isSoftwareGl: boolean
): T34EnvironmentBuild {
  const root = new THREE.Group();
  root.name = `t34_env_${envId}`;

  const disposables: { dispose: () => void }[] = [];
  const trackMat = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const { map, bumpMap } = createGroundTexture(envId);
  trackMat(map);
  trackMat(bumpMap);

  const groundGeo = trackMat(new THREE.PlaneGeometry(140, 140, 48, 48));
  groundGeo.rotateX(-Math.PI / 2);

  // Keep central road lane [x in -3.4..3.4] dead-flat at y=0 for flush track ground contact!
  const posAttr = groundGeo.getAttribute('position');
  for (let i = 0; i < posAttr.count; i++) {
    const gx = posAttr.getX(i);
    const gz = posAttr.getZ(i);
    const edgeDist = Math.max(0, Math.abs(gx) - 4.2);
    let y = 0;
    if (envId !== 'museum' && edgeDist > 0) {
      const undulate = Math.sin(gx * 0.14 + gz * 0.09) * 0.65 + Math.cos(gz * 0.11 - gx * 0.07) * 0.45;
      y = Math.min(2.5, edgeDist * 0.055) * (0.65 + undulate * 0.4);
    }
    posAttr.setY(i, y);
  }
  groundGeo.computeVertexNormals();

  const groundMat = trackMat(
    new THREE.MeshStandardMaterial({
      map,
      bumpMap,
      bumpScale: envId === 'museum' ? 0.008 : 0.04,
      roughness: envId === 'museum' ? 0.42 : 0.88,
      metalness: envId === 'museum' ? 0.12 : 0.02,
    })
  );
  const groundMesh = new THREE.Mesh(groundGeo, groundMat);
  groundMesh.receiveShadow = true;
  root.add(groundMesh);

  let seed = envId === 'eastern-winter' ? 41 : envId === 'european' ? 45 : envId === 'soviet-staging' ? 85 : 34;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  if (envId === 'museum') {
    const plinth = new THREE.Mesh(
      trackMat(new THREE.BoxGeometry(6.8, 0.015, 10.8)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x262a31, roughness: 0.36, metalness: 0.16 }))
    );
    plinth.position.set(0, -0.006, 0.4);
    plinth.receiveShadow = true;
    root.add(plinth);

    const brassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb7944a, roughness: 0.32, metalness: 0.85 }));
    const trim = new THREE.Mesh(trackMat(new THREE.BoxGeometry(6.95, 0.012, 10.95)), brassMat);
    trim.position.set(0, -0.008, 0.4);
    root.add(trim);

    const postGeo = trackMat(new THREE.CylinderGeometry(0.028, 0.028, 0.92, 10));
    const baseGeo = trackMat(new THREE.CylinderGeometry(0.14, 0.16, 0.04, 14));
    const posts: [number, number][] = [
      [-4.45, 6.2], [-1.5, 6.2], [1.5, 6.2], [4.45, 6.2],
      [-4.45, -5.4], [-1.5, -5.4], [1.5, -5.4], [4.45, -5.4],
      [-4.45, 2.8], [-4.45, -2.2],
      [4.45, 2.8], [4.45, -2.2],
    ];
    posts.forEach(([px, pz]) => {
      const post = new THREE.Mesh(postGeo, brassMat);
      post.position.set(px, 0.46, pz);
      const base = new THREE.Mesh(baseGeo, brassMat);
      base.position.set(px, 0.02, pz);
      root.add(post, base);
    });

    const wall = new THREE.Mesh(
      trackMat(new THREE.CylinderGeometry(28, 28, 12, 36, 1, true)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x20252d, roughness: 0.92, side: THREE.BackSide }))
    );
    wall.position.y = 5.8;
    root.add(wall);

    const beamGeo = trackMat(new THREE.BoxGeometry(44, 0.45, 0.35));
    const beamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x16191f, roughness: 0.7, metalness: 0.5 }));
    for (let bz = -16; bz <= 16; bz += 8) {
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set(0, 10.6, bz);
      root.add(beam);
    }

    const plaqueMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7a1c1c, roughness: 0.78 }));
    const plaqueStand = new THREE.Mesh(trackMat(new THREE.BoxGeometry(0.08, 1.05, 0.08)), brassMat);
    plaqueStand.position.set(-3.3, 0.525, 5.0);
    const plaqueBoard = new THREE.Mesh(trackMat(new THREE.BoxGeometry(0.85, 0.48, 0.04)), plaqueMat);
    plaqueBoard.position.set(-3.3, 1.06, 5.0);
    plaqueBoard.rotation.set(-0.55, 0.4, 0);
    root.add(plaqueStand, plaqueBoard);
  } else {
    const treeCount = isSoftwareGl ? 22 : 50;
    const dummy = new THREE.Object3D();

    if (envId === 'eastern-winter' || envId === 'european') {
      const trunkGeo = trackMat(new THREE.CylinderGeometry(0.11, 0.21, 3.6, 8));
      const trunkMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: envId === 'eastern-winter' ? 0xd9dce0 : 0x574331,
          roughness: 0.92,
        })
      );

      const canopyParts = (
        envId === 'eastern-winter'
          ? [
              (() => { const g = new THREE.ConeGeometry(1.65, 2.3, 9); g.translate(0, -0.7, 0); return g; })(),
              (() => { const g = new THREE.ConeGeometry(1.32, 2.2, 9); g.translate(0, 0.45, 0); return g; })(),
              (() => { const g = new THREE.ConeGeometry(0.9, 1.9, 9); g.translate(0, 1.5, 0); return g; })(),
            ]
          : [
              (() => { const g = new THREE.DodecahedronGeometry(1.45, 1); g.translate(0, 0.2, 0); return g; })(),
              (() => { const g = new THREE.DodecahedronGeometry(1.15, 1); g.translate(0.9, -0.15, 0.4); return g; })(),
              (() => { const g = new THREE.DodecahedronGeometry(1.1, 1); g.translate(-0.85, -0.2, -0.35); return g; })(),
              (() => { const g = new THREE.DodecahedronGeometry(1.05, 1); g.translate(0.1, 0.85, -0.5); return g; })(),
            ]
      ).map((g) => trackMat(g));

      const canopyMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: envId === 'eastern-winter' ? 0x4b5f4c : 0x3d582d,
          roughness: 0.9,
          flatShading: true,
        })
      );

      const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
      const canopyMeshes = canopyParts.map((partGeo) => new THREE.InstancedMesh(partGeo, canopyMat, treeCount));

      for (let i = 0; i < treeCount; i++) {
        const side = rand() > 0.5 ? 1 : -1;
        const tx = side * (8.6 + rand() * 32);
        const tz = (rand() - 0.5) * 84;
        const s = 0.78 + rand() * 0.95;
        const yaw = rand() * Math.PI * 2;

        dummy.position.set(tx, 1.7 * s, tz);
        dummy.scale.set(s, s, s);
        dummy.rotation.set(0, yaw, 0);
        dummy.updateMatrix();
        trunks.setMatrixAt(i, dummy.matrix);

        dummy.position.set(tx, (envId === 'eastern-winter' ? 4.1 : 3.95) * s, tz);
        dummy.scale.set(s * (0.9 + rand() * 0.35), s * (0.9 + rand() * 0.4), s * (0.9 + rand() * 0.35));
        dummy.rotation.set(0, yaw, 0);
        dummy.updateMatrix();
        canopyMeshes.forEach((im) => im.setMatrixAt(i, dummy.matrix));
      }
      trunks.instanceMatrix.needsUpdate = true;
      canopyMeshes.forEach((im) => (im.instanceMatrix.needsUpdate = true));
      root.add(trunks, ...canopyMeshes);

      // Roadside winter fence posts or European stone walls
      const propGeo = trackMat(
        envId === 'eastern-winter' ? new THREE.CylinderGeometry(0.06, 0.08, 1.1, 6) : new THREE.BoxGeometry(0.55, 0.76, 2.8)
      );
      const propMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: envId === 'eastern-winter' ? 0x624d39 : 0x7e7970,
          roughness: 0.92,
        })
      );
      const roadside = new THREE.InstancedMesh(propGeo, propMat, 18);
      for (let i = 0; i < 18; i++) {
        const side = i < 9 ? 1 : -1;
        const idx = i % 9;
        dummy.position.set(side * 5.6, envId === 'eastern-winter' ? 0.54 : 0.38, -22 + idx * 5.5);
        dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0, (rand() - 0.5) * 0.08, 0);
        dummy.updateMatrix();
        roadside.setMatrixAt(i, dummy.matrix);
      }
      roadside.instanceMatrix.needsUpdate = true;
      root.add(roadside);
    }

    if (envId === 'soviet-staging') {
      // Soviet field depot supply crates, oil barrels, timber sheds & boundary pine trees
      const woodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6c5338, roughness: 0.9 }));
      const barrelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4833, roughness: 0.68, metalness: 0.35 }));
      const shedWallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4f4335, roughness: 0.92 }));

      // Wooden supply crates beside staging lane
      const crateGeo = trackMat(new THREE.BoxGeometry(0.95, 0.65, 0.72));
      const crateCoords: [number, number, number, number][] = [
        [-5.2, 0.325, 2.5, 0.15],
        [-5.3, 0.325, 1.55, -0.08],
        [-5.25, 0.975, 2.0, 0.05],
        [5.4, 0.325, -1.8, -0.22],
        [5.5, 0.325, -2.7, 0.12],
      ];
      crateCoords.forEach(([cx, cy, cz, ry]) => {
        const crate = new THREE.Mesh(crateGeo, woodMat);
        crate.position.set(cx, cy, cz);
        crate.rotation.y = ry;
        crate.castShadow = !isSoftwareGl;
        crate.receiveShadow = true;
        root.add(crate);
      });

      // Fuel drums grouped near depot
      const drumGeo = trackMat(new THREE.CylinderGeometry(0.28, 0.28, 0.88, 16));
      const drumCoords: [number, number][] = [
        [-5.6, -2.2], [-6.25, -2.35], [-5.8, -2.95],
        [5.3, 2.2], [5.95, 2.05],
      ];
      drumCoords.forEach(([dx, dz]) => {
        const drum = new THREE.Mesh(drumGeo, barrelMat);
        drum.position.set(dx, 0.44, dz);
        drum.castShadow = !isSoftwareGl;
        root.add(drum);
      });

      // Background timber depot warehouse structure on far left (-X)
      const shedBody = new THREE.Mesh(trackMat(new THREE.BoxGeometry(4.8, 3.6, 11.5)), shedWallMat);
      shedBody.position.set(-14.5, 1.8, -3.5);
      const shedRoof = new THREE.Mesh(trackMat(new THREE.ConeGeometry(4.2, 1.8, 4)), woodMat);
      shedRoof.rotation.y = Math.PI / 4;
      shedRoof.scale.set(1.0, 1.0, 2.3);
      shedRoof.position.set(-14.5, 4.45, -3.5);
      root.add(shedBody, shedRoof);
    }

    // Perimeter boulders/rocks
    const rockGeo = trackMat(new THREE.DodecahedronGeometry(0.75, 1));
    const rockMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: envId === 'eastern-winter' ? 0x848b92 : 0x67655e,
        roughness: 0.94,
      })
    );
    const rockCount = isSoftwareGl ? 14 : 26;
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    for (let i = 0; i < rockCount; i++) {
      const side = rand() > 0.5 ? 1 : -1;
      const rx = side * (6.6 + rand() * 26);
      const rz = (rand() - 0.5) * 74;
      const sx = 0.5 + rand() * 1.3;
      const sy = 0.35 + rand() * 0.65;
      const sz = 0.5 + rand() * 1.3;
      dummy.position.set(rx, sy * 0.35, rz);
      dummy.scale.set(sx, sy, sz);
      dummy.rotation.set(rand() * 0.4, rand() * Math.PI * 2, rand() * 0.4);
      dummy.updateMatrix();
      rocks.setMatrixAt(i, dummy.matrix);
    }
    rocks.instanceMatrix.needsUpdate = true;
    root.add(rocks);

    // Varied birch & conifer groves flanking outdoor lanes
    const isWin = envId === 'eastern-winter';
    for (let i = 0; i < 8; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const tree =
        i % 3 === 0
          ? buildLayeredConifer(2100 + i * 19, { height: 6.6 + (i % 3) * 1.1, snowDusted: isWin })
          : buildBroadleafTree(2200 + i * 23, {
              height: 6.0 + (i % 3) * 0.9,
              trunkColor: i % 2 === 0 ? 0xcac3b7 : 0x4b3b2c,
              winterBare: isWin,
            });
      tree.position.set(side * (11.2 + (i % 3) * 4.2), 0, -25 + i * 7.4);
      root.add(tree);
    }
    if (!isWin) {
      root.add(buildRainPuddle(1.05, 1.85, 1.5, -6.2, 0.022));
    }
  }

  return {
    root,
    groundHeightAt: () => 0,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
