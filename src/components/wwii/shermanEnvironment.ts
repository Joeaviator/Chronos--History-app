import * as THREE from 'three';
import { buildBroadleafTree, buildLayeredConifer, buildRainPuddle } from './envRealismUtils';

export type ShermanEnvPresetId =
  | 'european-countryside'
  | 'western-village'
  | 'us-staging'
  | 'museum';

export interface ShermanEnvPreset {
  id: ShermanEnvPresetId;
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

export const SHERMAN_ENV_PRESETS: ShermanEnvPreset[] = [
  {
    id: 'european-countryside',
    label: 'European Countryside (1944–45)',
    shortLabel: 'Countryside',
    terrainSurfaceLabel: 'Hedgerow Dirt Lane & Turf Verge',
    description:
      'Northwest European rutted country lane flanked by grass verges, oak trees, and timber hedgerow fencing under temperate daylight.',
    skyHex: '#9ec1df',
    fogHex: '#adc7dc',
    fogNear: 30,
    fogFar: 105,
    sunColor: '#fff8e8',
    sunIntensity: 2.85,
    sunPos: [16, 22, 16],
    hemiSky: '#c6ddf2',
    hemiGround: '#4a5436',
    hemiIntensity: 1.05,
    fillColor: '#b7cde3',
    fillIntensity: 0.54,
    weatheringFactor: 0.58,
    dustTintHex: '#6c624e',
  },
  {
    id: 'western-village',
    label: 'Western European Village',
    shortLabel: 'Village Street',
    terrainSurfaceLabel: 'Worn Normandy Cobblestone',
    description:
      'French or Belgian stone-built village street with pitched-roof limestone cottages, masonry garden walls, and warm afternoon light.',
    skyHex: '#b2c8db',
    fogHex: '#b8c9d8',
    fogNear: 28,
    fogFar: 96,
    sunColor: '#fff1da',
    sunIntensity: 2.75,
    sunPos: [17, 19, 14],
    hemiSky: '#d4e2ef',
    hemiGround: '#565047',
    hemiIntensity: 1.02,
    fillColor: '#c4d2e0',
    fillIntensity: 0.56,
    weatheringFactor: 0.64,
    dustTintHex: '#7d7567',
  },
  {
    id: 'us-staging',
    label: 'American Military Staging Area',
    shortLabel: 'Staging Depot',
    terrainSurfaceLabel: 'Compacted Marshalling Yard & Steel Matting',
    description:
      'US Army forward armoured assembly depot lined with stenciled Ordnance supply crates, 55-gallon fuel drums, steel PSP planking, and maintenance shed.',
    skyHex: '#a9a296',
    fogHex: '#a9a296',
    fogNear: 28,
    fogFar: 92,
    sunColor: '#ffecd2',
    sunIntensity: 2.68,
    sunPos: [16, 17, 13],
    hemiSky: '#d2cabd',
    hemiGround: '#4b4032',
    hemiIntensity: 1.0,
    fillColor: '#d4ba9a',
    fillIntensity: 0.54,
    weatheringFactor: 0.80,
    dustTintHex: '#5e4f3c',
  },
  {
    id: 'museum',
    label: 'Museum Exhibition Environment',
    shortLabel: 'Museum Hall',
    terrainSurfaceLabel: 'Polished Concrete Gallery Plinth',
    description:
      'Curated indoor armoured exhibition gallery with polished concrete floor plinth, brass perimeter stanchions, gallery lighting, and information lectern.',
    skyHex: '#181c23',
    fogHex: '#181c23',
    fogNear: 30,
    fogFar: 75,
    sunColor: '#fff6e8',
    sunIntensity: 2.68,
    sunPos: [9, 14, 10],
    hemiSky: '#9ba9bb',
    hemiGround: '#24272d',
    hemiIntensity: 0.94,
    fillColor: '#9fc5e8',
    fillIntensity: 0.72,
    weatheringFactor: 0.14,
    dustTintHex: '#59595e',
  },
];

export interface ShermanEnvironmentBuild {
  root: THREE.Group;
  groundHeightAt: (x: number, z: number) => number;
  dispose: () => void;
}

function createGroundTexture(envId: ShermanEnvPresetId): {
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

  let seed =
    envId === 'european-countryside'
      ? 1944
      : envId === 'western-village'
        ? 1945
        : envId === 'us-staging'
          ? 761
          : 403;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  if (envId === 'european-countryside') {
    ctx.fillStyle = '#485b34';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#7e7e7e';
    bCtx.fillRect(0, 0, size, size);
    for (let i = 0; i < 4200; i++) {
      const x = rand() * size;
      const y = rand() * size;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(92,114,58,0.34)' : 'rgba(54,68,38,0.32)';
      ctx.fillRect(x, y, 3, 3);
    }
  } else if (envId === 'western-village') {
    ctx.fillStyle = '#5f634f';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#7c7c7c';
    bCtx.fillRect(0, 0, size, size);
    for (let i = 0; i < 3600; i++) {
      const x = rand() * size;
      const y = rand() * size;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(116,112,96,0.28)' : 'rgba(72,74,58,0.3)';
      ctx.fillRect(x, y, 3, 3);
    }
  } else if (envId === 'us-staging') {
    ctx.fillStyle = '#5c4e3d';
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
  map.repeat.set(envId === 'museum' ? 6 : 12, envId === 'museum' ? 6 : 12);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(envId === 'museum' ? 6 : 12, envId === 'museum' ? 6 : 12);

  return { map, bumpMap };
}

function createRoadStripTexture(envId: 'european-countryside' | 'western-village' | 'us-staging'): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  let seed = envId === 'western-village' ? 911 : 733;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  if (envId === 'western-village') {
    ctx.fillStyle = '#706c64';
    ctx.fillRect(0, 0, w, h);
    for (let row = 0; row < 32; row++) {
      const y = row * 16;
      const off = (row % 2) * 8;
      for (let col = 0; col < 16; col++) {
        const x = (col * 16 + off) % w;
        const sh = Math.floor(96 + rand() * 34);
        ctx.fillStyle = `rgb(${sh + 4},${sh},${sh - 6})`;
        ctx.fillRect(x + 1, y + 1, 14, 14);
      }
    }
  } else {
    ctx.fillStyle = envId === 'us-staging' ? '#564736' : '#6c5d48';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      const x = rand() * w;
      const y = rand() * h;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(130,114,90,0.3)' : 'rgba(66,56,42,0.34)';
      ctx.fillRect(x, y, 3, 3);
    }
    // Dual HVSS track ruts along travel axis
    ctx.fillStyle = 'rgba(44,36,28,0.48)';
    ctx.fillRect(w * 0.24, 0, w * 0.14, h);
    ctx.fillRect(w * 0.62, 0, w * 0.14, h);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 18);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildShermanEnvironment(
  envId: ShermanEnvPresetId,
  isSoftwareGl: boolean
): ShermanEnvironmentBuild {
  const root = new THREE.Group();
  root.name = `sherman_env_${envId}`;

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

  // Keep central driving lane [x in -3.5..3.5] flat at y=0 for flush track contact,
  // with subtle outer bank elevation outside the road.
  const posAttr = groundGeo.getAttribute('position');
  for (let i = 0; i < posAttr.count; i++) {
    const gx = posAttr.getX(i);
    const gz = posAttr.getZ(i);
    const edgeDist = Math.max(0, Math.abs(gx) - 4.2);
    let y = 0;
    if (envId !== 'museum' && edgeDist > 0) {
      const undulate =
        Math.sin(gx * 0.14 + gz * 0.09) * 0.65 + Math.cos(gz * 0.11 - gx * 0.07) * 0.45;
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

  let seed =
    envId === 'european-countryside'
      ? 44
      : envId === 'western-village'
        ? 45
        : envId === 'us-staging'
          ? 76
          : 8;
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
      [-4.65, 6.5], [4.65, 6.5],
      [-4.65, -5.6], [-1.5, -5.6], [1.5, -5.6], [4.65, -5.6],
      [-4.65, 2.8], [-4.65, -2.2],
      [4.65, 2.8], [4.65, -2.2],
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

    const plaqueMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2d3a2a, roughness: 0.78 }));
    const plaqueStand = new THREE.Mesh(trackMat(new THREE.BoxGeometry(0.08, 1.05, 0.08)), brassMat);
    plaqueStand.position.set(-3.3, 0.525, 5.0);
    const plaqueBoard = new THREE.Mesh(trackMat(new THREE.BoxGeometry(0.85, 0.48, 0.04)), plaqueMat);
    plaqueBoard.position.set(-3.3, 1.06, 5.0);
    plaqueBoard.rotation.set(-0.55, 0.4, 0);
    root.add(plaqueStand, plaqueBoard);
  } else {
    const dummy = new THREE.Object3D();

    // Dedicated continuous +/-Z road strip directly under the Sherman
    const roadTex = trackMat(createRoadStripTexture(envId));
    const roadGeo = trackMat(new THREE.PlaneGeometry(envId === 'western-village' ? 7.6 : 4.8, 136));
    roadGeo.rotateX(-Math.PI / 2);
    const roadMesh = new THREE.Mesh(
      roadGeo,
      trackMat(new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9, metalness: 0.02 }))
    );
    roadMesh.position.y = 0.002;
    roadMesh.receiveShadow = true;
    root.add(roadMesh);

    if (envId === 'european-countryside') {
      const treeCount = isSoftwareGl ? 22 : 48;
      const trunkGeo = trackMat(new THREE.CylinderGeometry(0.11, 0.21, 3.6, 8));
      const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x574331, roughness: 0.92 }));

      const canopyParts = [
        (() => { const g = new THREE.DodecahedronGeometry(1.45, 1); g.translate(0, 0.2, 0); return g; })(),
        (() => { const g = new THREE.DodecahedronGeometry(1.15, 1); g.translate(0.9, -0.15, 0.4); return g; })(),
        (() => { const g = new THREE.DodecahedronGeometry(1.1, 1); g.translate(-0.85, -0.2, -0.35); return g; })(),
        (() => { const g = new THREE.DodecahedronGeometry(1.05, 1); g.translate(0.1, 0.85, -0.5); return g; })(),
      ].map((g) => trackMat(g));

      const canopyMat = trackMat(
        new THREE.MeshStandardMaterial({ color: 0x3b582c, roughness: 0.9, flatShading: true })
      );

      const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
      const canopyMeshes = canopyParts.map((partGeo) => new THREE.InstancedMesh(partGeo, canopyMat, treeCount));

      for (let i = 0; i < treeCount; i++) {
        const side = rand() > 0.5 ? 1 : -1;
        const tx = side * (8.8 + rand() * 32);
        const tz = (rand() - 0.5) * 84;
        const s = 0.8 + rand() * 0.92;
        const yaw = rand() * Math.PI * 2;

        dummy.position.set(tx, 1.7 * s, tz);
        dummy.scale.set(s, s, s);
        dummy.rotation.set(0, yaw, 0);
        dummy.updateMatrix();
        trunks.setMatrixAt(i, dummy.matrix);

        dummy.position.set(tx, 3.95 * s, tz);
        dummy.scale.set(s * (0.9 + rand() * 0.35), s * (0.9 + rand() * 0.38), s * (0.9 + rand() * 0.35));
        dummy.rotation.set(0, yaw, 0);
        dummy.updateMatrix();
        canopyMeshes.forEach((im) => im.setMatrixAt(i, dummy.matrix));
      }
      trunks.instanceMatrix.needsUpdate = true;
      canopyMeshes.forEach((im) => (im.instanceMatrix.needsUpdate = true));
      root.add(trunks, ...canopyMeshes);

      // Timber fence posts & rails bordering lane
      const postGeo = trackMat(new THREE.CylinderGeometry(0.06, 0.08, 1.05, 6));
      const postMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5c4734, roughness: 0.92 }));
      const fencePosts = new THREE.InstancedMesh(postGeo, postMat, 20);
      for (let i = 0; i < 20; i++) {
        const side = i < 10 ? 1 : -1;
        const idx = i % 10;
        dummy.position.set(side * 5.6, 0.52, -24 + idx * 5.2);
        dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0, (rand() - 0.5) * 0.08, 0);
        dummy.updateMatrix();
        fencePosts.setMatrixAt(i, dummy.matrix);
      }
      fencePosts.instanceMatrix.needsUpdate = true;
      root.add(fencePosts);
    }

    if (envId === 'western-village') {
      // Normandy/Belgian limestone cottages with pitched terracotta/slate roofs + stone yard walls
      const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x9b9282, roughness: 0.92 }));
      const roofSlateMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x484d56, roughness: 0.85 }));
      const roofTileMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x854b38, roughness: 0.84 }));
      const windowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x222830, roughness: 0.45 }));

      const cottages: { x: number; z: number; w: number; h: number; d: number; slate: boolean; rotY: number }[] = [
        { x: -12.5, z: -2.0, w: 6.4, h: 4.6, d: 8.6, slate: true, rotY: 0 },
        { x: -13.2, z: 10.5, w: 5.8, h: 4.1, d: 7.4, slate: false, rotY: 0.04 },
        { x: 13.0, z: -6.5, w: 6.2, h: 4.4, d: 8.2, slate: false, rotY: -0.05 },
        { x: 12.6, z: 8.5, w: 5.4, h: 3.9, d: 7.0, slate: true, rotY: 0.03 },
      ];

      cottages.forEach((cSpec) => {
        const house = new THREE.Group();
        const body = new THREE.Mesh(trackMat(new THREE.BoxGeometry(cSpec.w, cSpec.h, cSpec.d)), stoneMat);
        body.position.y = cSpec.h * 0.5;
        body.castShadow = !isSoftwareGl;
        body.receiveShadow = true;
        house.add(body);

        // Pitched prism roof (4-sided pyramid stretched cleanly along Z)
        const roofGeo = trackMat(new THREE.ConeGeometry(cSpec.w * 0.74, 2.3, 4));
        roofGeo.rotateY(Math.PI / 4);
        roofGeo.scale(1, 1, cSpec.d / cSpec.w);
        const roof = new THREE.Mesh(roofGeo, cSpec.slate ? roofSlateMat : roofTileMat);
        roof.position.y = cSpec.h + 1.15;
        house.add(roof);

        // Facing windows toward the street
        const faceSign = cSpec.x < 0 ? 1 : -1;
        const winGeo = trackMat(new THREE.BoxGeometry(0.12, 1.05, 0.78));
        [-2.0, 2.0].forEach((wz) => {
          [1.6, 3.3].forEach((wy) => {
            const win = new THREE.Mesh(winGeo, windowMat);
            win.position.set(faceSign * (cSpec.w * 0.5 + 0.02), wy, wz);
            house.add(win);
          });
        });

        house.position.set(cSpec.x, 0, cSpec.z);
        house.rotation.y = cSpec.rotY;
        root.add(house);
      });

      // Low masonry street walls
      const wallGeo = trackMat(new THREE.BoxGeometry(0.55, 0.9, 3.6));
      const wallPositions: [number, number][] = [
        [-6.4, -4.0], [-6.4, 2.0], [-6.4, 8.0],
        [6.4, -5.0], [6.4, 1.5], [6.4, 8.0],
      ];
      wallPositions.forEach(([wx, wz]) => {
        const w = new THREE.Mesh(wallGeo, stoneMat);
        w.position.set(wx, 0.45, wz);
        w.receiveShadow = true;
        root.add(w);
      });
    }

    if (envId === 'us-staging') {
      // US Army forward staging area: OD ammo/supply crates, 55-gal fuel drums, Marston PSP strips, depot hangar
      const crateMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5f5139, roughness: 0.88 }));
      const barrelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x424a34, roughness: 0.64, metalness: 0.36 }));
      const shedMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x474a42, roughness: 0.9 }));
      const pspMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x45403b, roughness: 0.75, metalness: 0.45 }));

      // Marson perforated steel planking strips beside marshalling lane
      const pspGeo = trackMat(new THREE.BoxGeometry(0.85, 0.02, 5.2));
      [-2.8, 2.8].forEach((px) => {
        const strip = new THREE.Mesh(pspGeo, pspMat);
        strip.position.set(px, 0.008, 0);
        strip.receiveShadow = true;
        root.add(strip);
      });

      const crateGeo = trackMat(new THREE.BoxGeometry(0.95, 0.65, 0.74));
      const crateCoords: [number, number, number, number][] = [
        [-5.2, 0.325, 2.6, 0.14],
        [-5.3, 0.325, 1.65, -0.09],
        [-5.25, 0.975, 2.1, 0.06],
        [5.4, 0.325, -1.7, -0.22],
        [5.5, 0.325, -2.6, 0.11],
      ];
      crateCoords.forEach(([cx, cy, cz, ry]) => {
        const crate = new THREE.Mesh(crateGeo, crateMat);
        crate.position.set(cx, cy, cz);
        crate.rotation.y = ry;
        crate.castShadow = !isSoftwareGl;
        crate.receiveShadow = true;
        root.add(crate);
      });

      const drumGeo = trackMat(new THREE.CylinderGeometry(0.28, 0.28, 0.88, 16));
      const drumCoords: [number, number][] = [
        [-5.6, -2.1], [-6.25, -2.25], [-5.8, -2.85],
        [5.35, 2.15], [6.0, 2.0],
      ];
      drumCoords.forEach(([dx, dz]) => {
        const drum = new THREE.Mesh(drumGeo, barrelMat);
        drum.position.set(dx, 0.44, dz);
        drum.castShadow = !isSoftwareGl;
        root.add(drum);
      });

      // Background US maintenance hangar with properly oriented Quonset-arch roof
      const hangarBody = new THREE.Mesh(trackMat(new THREE.BoxGeometry(5.2, 3.6, 12.0)), shedMat);
      hangarBody.position.set(-15.5, 1.8, -3.5);
      const hangarRoofGeo = trackMat(new THREE.CylinderGeometry(2.7, 2.7, 12.2, 16, 1, false, 0, Math.PI));
      hangarRoofGeo.rotateX(Math.PI / 2);
      hangarRoofGeo.rotateZ(Math.PI / 2);
      const hangarRoof = new THREE.Mesh(hangarRoofGeo, shedMat);
      hangarRoof.position.set(-15.5, 3.6, -3.5);
      root.add(hangarBody, hangarRoof);
    }

    // Perimeter boulders/rocks
    const rockGeo = trackMat(new THREE.DodecahedronGeometry(0.72, 1));
    const rockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x67655e, roughness: 0.94 }));
    const rockCount = isSoftwareGl ? 14 : 24;
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    for (let i = 0; i < rockCount; i++) {
      const side = rand() > 0.5 ? 1 : -1;
      const rx = side * (6.8 + rand() * 26);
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

    if (envId === 'western-village' || envId === 'european-countryside') {
      for (let i = 0; i < 8; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const tree =
          i % 2 === 0
            ? buildBroadleafTree(3100 + i * 17, { height: 6.1 + (i % 3) * 1.1 })
            : buildLayeredConifer(3200 + i * 23, { height: 6.8 + (i % 3) * 1.0 });
        tree.position.set(side * (16.5 + (i % 3) * 3.5), 0, -24 + i * 7.0);
        root.add(tree);
      }
      root.add(buildRainPuddle(1.2, 2.0, -1.4, 4.8, 0.022));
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
