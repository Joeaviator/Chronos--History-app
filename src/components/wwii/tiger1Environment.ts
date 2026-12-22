import * as THREE from 'three';
import { buildBroadleafTree, buildLayeredConifer, buildRainPuddle } from './envRealismUtils';

export type TigerEnvPresetId = 'eastern-front' | 'north-africa' | 'european' | 'museum';

export interface TigerEnvPreset {
  id: TigerEnvPresetId;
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

export const TIGER_ENV_PRESETS: TigerEnvPreset[] = [
  {
    id: 'eastern-front',
    label: 'Eastern Front Steppe',
    shortLabel: 'Eastern Front',
    terrainSurfaceLabel: 'Rutted Mud & Frost Track',
    description: 'Muddy unpaved steppe track flanked by birch trees and timber fence posts under cool overcast skies.',
    skyHex: '#8d99a6',
    fogHex: '#8d99a6',
    fogNear: 28,
    fogFar: 95,
    sunColor: '#e9eef2',
    sunIntensity: 2.35,
    sunPos: [14, 18, 12],
    hemiSky: '#c6d2dd',
    hemiGround: '#3d3328',
    hemiIntensity: 1.05,
    fillColor: '#9fb4cc',
    fillIntensity: 0.55,
    weatheringFactor: 0.92,
    dustTintHex: '#4b3f33',
  },
  {
    id: 'north-africa',
    label: 'North African Desert',
    shortLabel: 'North Africa',
    terrainSurfaceLabel: 'Compacted Tunisian Sand',
    description: 'Sun-baked Tunisian wadi sand, limestone boulders, and sparse desert scrub under bright Mediterranean sun.',
    skyHex: '#cfd8df',
    fogHex: '#d9c7a8',
    fogNear: 34,
    fogFar: 110,
    sunColor: '#fff1d6',
    sunIntensity: 3.1,
    sunPos: [18, 24, 14],
    hemiSky: '#e8eef5',
    hemiGround: '#9c7f58',
    hemiIntensity: 1.12,
    fillColor: '#e6caa1',
    fillIntensity: 0.65,
    weatheringFactor: 0.85,
    dustTintHex: '#b3956a',
  },
  {
    id: 'european',
    label: 'European Countryside',
    shortLabel: 'European Lane',
    terrainSurfaceLabel: 'Cobbled Normandy Road',
    description: 'Western European rural stone-bordered lane with lush hedgerows, oak trees, and crisp afternoon light.',
    skyHex: '#9dc0de',
    fogHex: '#aec6db',
    fogNear: 32,
    fogFar: 105,
    sunColor: '#fff8e8',
    sunIntensity: 2.85,
    sunPos: [16, 22, 16],
    hemiSky: '#bfd9f2',
    hemiGround: '#4a5337',
    hemiIntensity: 1.05,
    fillColor: '#b7cde3',
    fillIntensity: 0.52,
    weatheringFactor: 0.58,
    dustTintHex: '#6c634f',
  },
  {
    id: 'museum',
    label: 'Museum Exhibition Hall',
    shortLabel: 'Museum Hall',
    terrainSurfaceLabel: 'Polished Concrete Plinth',
    description: 'Curated indoor tank gallery with concrete floor plinth, brass stanchion barriers, and gallery spotlights.',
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

export interface TigerEnvironmentBuild {
  root: THREE.Group;
  groundHeightAt: (x: number, z: number) => number;
  dispose: () => void;
}

function createGroundTexture(envId: TigerEnvPresetId): {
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

  let seed = envId === 'eastern-front' ? 11 : envId === 'north-africa' ? 22 : envId === 'european' ? 33 : 44;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  if (envId === 'eastern-front') {
    ctx.fillStyle = '#4f463a';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#7c7c7c';
    bCtx.fillRect(0, 0, size, size);
    // Mud patches & light frost/snow flecks
    for (let i = 0; i < 4200; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 1 + rand() * 5;
      const roll = rand();
      ctx.fillStyle = roll > 0.87 ? 'rgba(210,218,225,0.22)' : roll > 0.45 ? 'rgba(56,47,36,0.35)' : 'rgba(92,86,62,0.24)';
      ctx.fillRect(x, y, r, r);
      bCtx.fillStyle = roll > 0.5 ? 'rgba(180,180,180,0.25)' : 'rgba(60,60,60,0.25)';
      bCtx.fillRect(x, y, r, r);
    }
    // Dual tank track ruts running along center Z strip
    ctx.fillStyle = 'rgba(34,27,21,0.55)';
    ctx.fillRect(size * 0.41, 0, size * 0.045, size);
    ctx.fillRect(size * 0.545, 0, size * 0.045, size);
  } else if (envId === 'north-africa') {
    ctx.fillStyle = '#be9d6b';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);
    // Wind-blown sand ripples & small gravel pebbles
    for (let y = 0; y < size; y += 6) {
      ctx.fillStyle = y % 12 === 0 ? 'rgba(218,187,138,0.22)' : 'rgba(155,122,78,0.16)';
      ctx.fillRect(0, y, size, 3);
      bCtx.fillStyle = y % 12 === 0 ? 'rgba(165,165,165,0.22)' : 'rgba(95,95,95,0.22)';
      bCtx.fillRect(0, y, size, 3);
    }
    for (let i = 0; i < 3200; i++) {
      const x = rand() * size;
      const y = rand() * size;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(130,104,69,0.28)' : 'rgba(232,208,168,0.25)';
      ctx.fillRect(x, y, 2, 2);
    }
  } else if (envId === 'european') {
    ctx.fillStyle = '#4e5d3a';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#7e7e7e';
    bCtx.fillRect(0, 0, size, size);
    // Grass variation
    for (let i = 0; i < 4500; i++) {
      const x = rand() * size;
      const y = rand() * size;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(94,112,62,0.3)' : 'rgba(58,72,41,0.3)';
      ctx.fillRect(x, y, 3, 3);
    }
    // Gravel/cobbled country road center strip
    ctx.fillStyle = '#7c7467';
    ctx.fillRect(size * 0.36, 0, size * 0.28, size);
    for (let i = 0; i < 2400; i++) {
      const x = size * 0.36 + rand() * size * 0.28;
      const y = rand() * size;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(150,142,128,0.35)' : 'rgba(84,78,70,0.35)';
      ctx.fillRect(x, y, 3, 3);
    }
  } else {
    // Museum polished concrete gallery floor with expansion joints
    ctx.fillStyle = '#333840';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);
    for (let i = 0; i < 2500; i++) {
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

export function buildTigerEnvironment(
  envId: TigerEnvPresetId,
  isSoftwareGl: boolean
): TigerEnvironmentBuild {
  const root = new THREE.Group();
  root.name = `tiger_env_${envId}`;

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

  // Keep central road lane [x in -3.4..3.4, z in -20..20] dead-flat at y=0 for flush tank track contact!
  const posAttr = groundGeo.getAttribute('position');
  for (let i = 0; i < posAttr.count; i++) {
    const gx = posAttr.getX(i);
    const gz = posAttr.getZ(i);
    const edgeDist = Math.max(0, Math.abs(gx) - 4.2);
    let y = 0;
    if (envId !== 'museum' && edgeDist > 0) {
      const undulate = Math.sin(gx * 0.14 + gz * 0.09) * 0.65 + Math.cos(gz * 0.11 - gx * 0.07) * 0.45;
      y = Math.min(2.6, edgeDist * 0.055) * (0.65 + undulate * 0.4);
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

  let seed = envId === 'eastern-front' ? 502 : envId === 'north-africa' ? 504 : envId === 'european' ? 101 : 131;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  if (envId === 'museum') {
    // Raised subtle bevelled gallery floor apron outline + brass museum stanchions & velvet barrier ropes
    const plinthGeo = trackMat(new THREE.BoxGeometry(7.2, 0.015, 11.4));
    const plinthMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x262a31, roughness: 0.36, metalness: 0.16 }));
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.set(0, -0.006, 0.4);
    plinth.receiveShadow = true;
    root.add(plinth);

    const trimGeo = trackMat(new THREE.BoxGeometry(7.35, 0.012, 11.55));
    const trimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9c8248, roughness: 0.35, metalness: 0.78 }));
    const trim = new THREE.Mesh(trimGeo, trimMat);
    trim.position.set(0, -0.008, 0.4);
    root.add(trim);

    // Stanchion posts around exhibit perimeter (outside camera sweep radius)
    const postGeo = trackMat(new THREE.CylinderGeometry(0.028, 0.028, 0.92, 10));
    const baseGeo = trackMat(new THREE.CylinderGeometry(0.14, 0.16, 0.04, 14));
    const brassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb7944a, roughness: 0.32, metalness: 0.85 }));
    const ropeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b1d1d, roughness: 0.82, metalness: 0.05 }));

    const posts: [number, number][] = [
      [-4.2, 6.4], [-1.4, 6.4], [1.4, 6.4], [4.2, 6.4],
      [-4.2, -5.6], [-1.4, -5.6], [1.4, -5.6], [4.2, -5.6],
      [-4.2, 3.4], [-4.2, 0.4], [-4.2, -2.6],
      [4.2, 3.4], [4.2, 0.4], [4.2, -2.6],
    ];
    posts.forEach(([px, pz]) => {
      const post = new THREE.Mesh(postGeo, brassMat);
      post.position.set(px, 0.46, pz);
      post.castShadow = !isSoftwareGl;
      root.add(post);

      const base = new THREE.Mesh(baseGeo, brassMat);
      base.position.set(px, 0.02, pz);
      root.add(base);
    });

    // Gallery wall backdrop ring & ceiling truss girders
    const wallGeo = trackMat(new THREE.CylinderGeometry(28, 28, 12, 36, 1, true));
    const wallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x20252d, roughness: 0.92, side: THREE.BackSide }));
    const wall = new THREE.Mesh(wallGeo, wallMat);
    wall.position.y = 5.8;
    root.add(wall);

    const beamGeo = trackMat(new THREE.BoxGeometry(44, 0.45, 0.35));
    const beamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x16191f, roughness: 0.7, metalness: 0.5 }));
    for (let bz = -16; bz <= 16; bz += 8) {
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set(0, 10.6, bz);
      root.add(beam);
    }

    // Subtle museum display plaque stand near front-right corner
    const plaqueStand = new THREE.Mesh(trackMat(new THREE.BoxGeometry(0.08, 1.05, 0.08)), brassMat);
    plaqueStand.position.set(-3.45, 0.525, 5.2);
    const plaqueBoard = new THREE.Mesh(trackMat(new THREE.BoxGeometry(0.85, 0.48, 0.04)), ropeMat);
    plaqueBoard.position.set(-3.45, 1.06, 5.2);
    plaqueBoard.rotation.set(-0.55, 0.4, 0);
    root.add(plaqueStand, plaqueBoard);
  } else {
    // Outdoor Props via InstancedMesh (trees/scrub/boulders/fence posts placed cleanly outside central driving lane!)
    const treeCount = isSoftwareGl ? 24 : 56;
    const rockCount = isSoftwareGl ? 14 : 28;

    if (envId === 'eastern-front' || envId === 'european') {
      const trunkGeo = trackMat(new THREE.CylinderGeometry(0.11, 0.21, 3.6, 8));
      const trunkMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: envId === 'eastern-front' ? 0xd9dce0 : 0x574331,
          roughness: 0.92,
        })
      );

      // Build organic multi-tuft foliage geometry (3 tiers for spruce, 4 irregular lobes for oak)
      const makeTieredSpruceCanopy = () => {
        const tier1 = new THREE.ConeGeometry(1.65, 2.3, 9);
        tier1.translate(0, -0.7, 0);
        const tier2 = new THREE.ConeGeometry(1.32, 2.2, 9);
        tier2.translate(0, 0.45, 0);
        const tier3 = new THREE.ConeGeometry(0.9, 1.9, 9);
        tier3.translate(0, 1.5, 0);
        return [tier1, tier2, tier3];
      };

      const makeOrganicOakCrown = () => {
        const lobeA = new THREE.DodecahedronGeometry(1.45, 1);
        lobeA.translate(0, 0.2, 0);
        const lobeB = new THREE.DodecahedronGeometry(1.15, 1);
        lobeB.translate(0.9, -0.15, 0.4);
        const lobeC = new THREE.DodecahedronGeometry(1.1, 1);
        lobeC.translate(-0.85, -0.2, -0.35);
        const lobeD = new THREE.DodecahedronGeometry(1.05, 1);
        lobeD.translate(0.1, 0.85, -0.5);
        return [lobeA, lobeB, lobeC, lobeD];
      };

      const canopyParts = (
        envId === 'eastern-front' ? makeTieredSpruceCanopy() : makeOrganicOakCrown()
      ).map((g) => trackMat(g));

      const canopyMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: envId === 'eastern-front' ? 0x354932 : 0x3d582d,
          roughness: 0.9,
          flatShading: true,
        })
      );

      const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
      const canopyMeshes = canopyParts.map((partGeo) => {
        const im = new THREE.InstancedMesh(partGeo, canopyMat, treeCount);
        im.castShadow = !isSoftwareGl;
        return im;
      });
      trunks.castShadow = !isSoftwareGl;

      const dummy = new THREE.Object3D();
      for (let i = 0; i < treeCount; i++) {
        const side = rand() > 0.5 ? 1 : -1;
        const tx = side * (8.8 + rand() * 32);
        const tz = (rand() - 0.5) * 85;
        const s = 0.78 + rand() * 0.95;
        const yaw = rand() * Math.PI * 2;

        dummy.position.set(tx, 1.7 * s, tz);
        dummy.scale.set(s, s, s);
        dummy.rotation.set(0, yaw, 0);
        dummy.updateMatrix();
        trunks.setMatrixAt(i, dummy.matrix);

        dummy.position.set(tx, (envId === 'eastern-front' ? 4.1 : 3.95) * s, tz);
        dummy.scale.set(s * (0.9 + rand() * 0.35), s * (0.9 + rand() * 0.4), s * (0.9 + rand() * 0.35));
        dummy.rotation.set(0, yaw, 0);
        dummy.updateMatrix();
        canopyMeshes.forEach((im) => im.setMatrixAt(i, dummy.matrix));
      }
      trunks.instanceMatrix.needsUpdate = true;
      canopyMeshes.forEach((im) => {
        im.instanceMatrix.needsUpdate = true;
      });
      root.add(trunks, ...canopyMeshes);

      // Roadside wooden fence posts (Eastern) or low stone wall segments (European)
      const propGeo = trackMat(
        envId === 'eastern-front' ? new THREE.CylinderGeometry(0.06, 0.08, 1.15, 6) : new THREE.BoxGeometry(0.55, 0.78, 2.8)
      );
      const propMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: envId === 'eastern-front' ? 0x624d39 : 0x7e7970,
          roughness: 0.92,
        })
      );
      const fencePosts = new THREE.InstancedMesh(propGeo, propMat, 18);
      for (let i = 0; i < 18; i++) {
        const side = i < 9 ? 1 : -1;
        const idx = i % 9;
        dummy.position.set(side * 5.6, envId === 'eastern-front' ? 0.55 : 0.38, -22 + idx * 5.5);
        dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0, (rand() - 0.5) * 0.08, 0);
        dummy.updateMatrix();
        fencePosts.setMatrixAt(i, dummy.matrix);
      }
      fencePosts.instanceMatrix.needsUpdate = true;
      root.add(fencePosts);
    }

    // Boulders / Limestone outcrops / Scrub bushes
    const rockGeo = trackMat(new THREE.DodecahedronGeometry(0.75, 1));
    const rockMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: envId === 'north-africa' ? 0xb89c72 : 0x67655e,
        roughness: 0.94,
      })
    );
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < rockCount; i++) {
      const side = rand() > 0.5 ? 1 : -1;
      const rx = side * (6.2 + rand() * 26);
      const rz = (rand() - 0.5) * 76;
      const sx = 0.5 + rand() * 1.4;
      const sy = 0.35 + rand() * 0.7;
      const sz = 0.5 + rand() * 1.4;
      dummy.position.set(rx, sy * 0.35, rz);
      dummy.scale.set(sx, sy, sz);
      dummy.rotation.set(rand() * 0.4, rand() * Math.PI * 2, rand() * 0.4);
      dummy.updateMatrix();
      rocks.setMatrixAt(i, dummy.matrix);
    }
    rocks.instanceMatrix.needsUpdate = true;
    root.add(rocks);

    if (envId === 'north-africa') {
      // Sparse arid desert scrub tufts
      const bushGeo = trackMat(new THREE.DodecahedronGeometry(0.48, 0));
      const bushMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6f6e49, roughness: 0.95 }));
      const bushes = new THREE.InstancedMesh(bushGeo, bushMat, 26);
      for (let i = 0; i < 26; i++) {
        const side = rand() > 0.5 ? 1 : -1;
        dummy.position.set(side * (5.4 + rand() * 24), 0.22, (rand() - 0.5) * 72);
        const s = 0.6 + rand() * 0.9;
        dummy.scale.set(s * 1.2, s * 0.65, s * 1.2);
        dummy.rotation.set(0, rand() * 6, 0);
        dummy.updateMatrix();
        bushes.setMatrixAt(i, dummy.matrix);
      }
      bushes.instanceMatrix.needsUpdate = true;
      root.add(bushes);
    } else {
      // Varied multi-branch trees framing outdoor European/winter lanes
      const isWin = envId === 'eastern-front';
      for (let i = 0; i < 8; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const tree =
          i % 2 === 0
            ? buildLayeredConifer(1100 + i * 29, { height: 6.4 + (i % 3) * 1.1, snowDusted: isWin })
            : buildBroadleafTree(1200 + i * 31, { height: 5.8 + (i % 3) * 1.0, winterBare: isWin });
        tree.position.set(side * (10.5 + (i % 4) * 3.8), 0, -24 + i * 7.2);
        root.add(tree);
      }
      if (!isWin) {
        root.add(buildRainPuddle(1.1, 1.9, -1.6, 5.2, 0.022));
      }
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
