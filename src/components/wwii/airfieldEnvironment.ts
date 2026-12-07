import * as THREE from 'three';

export type AirfieldEnvPresetId = 'overcast' | 'clear' | 'sunset' | 'night';

export interface AirfieldEnvConfig {
  id: AirfieldEnvPresetId;
  label: string;
  shortLabel: string;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  fogColor: string;
  fogDensity: number;
  sunColor: string;
  sunIntensity: number;
  sunPos: [number, number, number];
  fillColor: string;
  fillIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  exposure: number;
  envIntensity: number;
  cloudOpacity: number;
  cloudTint: string;
  nightLightsIntensity: number;
  shadowRadius: number;
}

export const AIRFIELD_ENV_PRESETS: Record<AirfieldEnvPresetId, AirfieldEnvConfig> = {
  overcast: {
    id: 'overcast',
    label: 'Overcast British Airfield',
    shortLabel: 'Overcast',
    skyTop: '#6c7a89',
    skyMid: '#8b99a8',
    skyHorizon: '#aeb8c2',
    fogColor: '#a2acb6',
    fogDensity: 0.0082,
    sunColor: '#eef2f6',
    sunIntensity: 1.55,
    sunPos: [18, 26, 16],
    fillColor: '#98a9bc',
    fillIntensity: 0.72,
    hemiSky: '#c6d0db',
    hemiGround: '#3e4637',
    hemiIntensity: 0.95,
    exposure: 1.02,
    envIntensity: 0.78,
    cloudOpacity: 0.88,
    cloudTint: '#c2cbd4',
    nightLightsIntensity: 0,
    shadowRadius: 4.5,
  },
  clear: {
    id: 'clear',
    label: 'Clear Daytime Airfield',
    shortLabel: 'Clear Day',
    skyTop: '#1f5399',
    skyMid: '#4a88cb',
    skyHorizon: '#b4d0ea',
    fogColor: '#b4cee4',
    fogDensity: 0.0042,
    sunColor: '#fff6e3',
    sunIntensity: 2.7,
    sunPos: [26, 30, 20],
    fillColor: '#8db4de',
    fillIntensity: 0.56,
    hemiSky: '#9ec8f2',
    hemiGround: '#485237',
    hemiIntensity: 0.78,
    exposure: 1.04,
    envIntensity: 0.9,
    cloudOpacity: 0.34,
    cloudTint: '#f2f6fa',
    nightLightsIntensity: 0,
    shadowRadius: 2.0,
  },
  sunset: {
    id: 'sunset',
    label: 'Sunset Return Ops',
    shortLabel: 'Sunset',
    skyTop: '#1f2b47',
    skyMid: '#8a5856',
    skyHorizon: '#e08f54',
    fogColor: '#b47858',
    fogDensity: 0.0075,
    sunColor: '#ffb36b',
    sunIntensity: 2.45,
    sunPos: [-36, 8.2, 22],
    fillColor: '#54668f',
    fillIntensity: 0.58,
    hemiSky: '#cc8964',
    hemiGround: '#2b251c',
    hemiIntensity: 0.68,
    exposure: 1.05,
    envIntensity: 0.68,
    cloudOpacity: 0.58,
    cloudTint: '#e39e74',
    nightLightsIntensity: 0.45,
    shadowRadius: 3.0,
  },
  night: {
    id: 'night',
    label: 'Night Blackout Ops',
    shortLabel: 'Night Ops',
    skyTop: '#04070f',
    skyMid: '#0a1120',
    skyHorizon: '#131d30',
    fogColor: '#0c1322',
    fogDensity: 0.013,
    sunColor: '#6985b5',
    sunIntensity: 0.36,
    sunPos: [22, 24, -18],
    fillColor: '#1e2c44',
    fillIntensity: 0.16,
    hemiSky: '#1a2740',
    hemiGround: '#080b09',
    hemiIntensity: 0.22,
    exposure: 1.02,
    envIntensity: 0.08,
    cloudOpacity: 0.26,
    cloudTint: '#1b2538',
    nightLightsIntensity: 3.2,
    shadowRadius: 3.5,
  },
};

export interface DustParticleInput {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  scale: number;
  opacity: number;
}

export interface AirfieldBuildResult {
  group: THREE.Group;
  colliders: THREE.Box3[];
  skyMat: THREE.ShaderMaterial;
  cloudMat: THREE.MeshBasicMaterial;
  cloudMesh: THREE.Mesh;
  nightLights: THREE.PointLight[];
  emissiveWindows: THREE.MeshStandardMaterial[];
  flareMat: THREE.MeshStandardMaterial;
  setWheelChocks: (positions: THREE.Vector3[]) => void;
  emitDust: (events: DustParticleInput[]) => void;
  updateEffects: (dt: number, timeSec: number, camera: THREE.Camera, cloudDriftEnabled: boolean) => void;
  updateAtmosphere: (cfg: AirfieldEnvConfig) => void;
  dispose: () => void;
}

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function createConcreteTextures(maxAniso: number) {
  const rand = seededRand(1943);
  const size = 512;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  cCtx.fillStyle = '#737672';
  cCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d4d4d4';
  rCtx.fillRect(0, 0, size, size);

  // Subtle slab grid (4x4 concrete bays)
  const step = size / 4;
  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      const shade = 108 + Math.floor((rand() - 0.5) * 16);
      cCtx.fillStyle = `rgb(${shade}, ${shade + 1}, ${shade - 3})`;
      cCtx.fillRect(gx * step + 2, gy * step + 2, step - 4, step - 4);
      const rShade = 188 + Math.floor((rand() - 0.5) * 34);
      rCtx.fillStyle = `rgb(${rShade},${rShade},${rShade})`;
      rCtx.fillRect(gx * step + 2, gy * step + 2, step - 4, step - 4);
    }
  }

  // Aggregate grit, weathering patches & hairline cracks
  for (let i = 0; i < 4800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 3;
    const dark = rand() > 0.45;
    cCtx.fillStyle = dark ? 'rgba(48, 50, 47, 0.18)' : 'rgba(175, 178, 172, 0.14)';
    cCtx.fillRect(x, y, w, w);
  }

  // Damp/oil weathering blotches
  for (let i = 0; i < 24; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 14 + rand() * 34;
    const g = cCtx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, 'rgba(46, 48, 44, 0.24)');
    g.addColorStop(1, 'rgba(46, 48, 44, 0)');
    cCtx.fillStyle = g;
    cCtx.beginPath();
    cCtx.arc(x, y, rad, 0, Math.PI * 2);
    cCtx.fill();

    const rg = rCtx.createRadialGradient(x, y, 2, x, y, rad);
    rg.addColorStop(0, 'rgba(110, 110, 110, 0.55)');
    rg.addColorStop(1, 'rgba(210, 210, 210, 0)');
    rCtx.fillStyle = rg;
    rCtx.beginPath();
    rCtx.arc(x, y, rad, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Tarred bitumen expansion seams
  cCtx.strokeStyle = 'rgba(34, 35, 34, 0.72)';
  cCtx.lineWidth = 2.5;
  for (let i = 0; i <= size; i += step) {
    cCtx.beginPath();
    cCtx.moveTo(i, 0);
    cCtx.lineTo(i, size);
    cCtx.stroke();
    cCtx.beginPath();
    cCtx.moveTo(0, i);
    cCtx.lineTo(size, i);
    cCtx.stroke();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(9, 18);
  map.anisotropy = maxAniso;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(9, 18);
  roughnessMap.anisotropy = maxAniso;

  const bumpMap = new THREE.CanvasTexture(roughCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(9, 18);
  bumpMap.anisotropy = maxAniso;

  return { map, roughnessMap, bumpMap };
}

function createGrassTexture(maxAniso: number) {
  const rand = seededRand(409);
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#475436';
  ctx.fillRect(0, 0, size, size);

  // Earthy clover & damp turf mottling
  for (let i = 0; i < 65; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 48;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const tone = rand() > 0.5 ? 'rgba(56, 68, 41, 0.35)' : 'rgba(89, 96, 56, 0.28)';
    g.addColorStop(0, tone);
    g.addColorStop(1, 'rgba(71, 84, 54, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine blade & soil stippling
  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle =
      rand() > 0.65
        ? 'rgba(98, 112, 68, 0.32)'
        : rand() > 0.3
          ? 'rgba(42, 51, 30, 0.35)'
          : 'rgba(84, 72, 52, 0.25)';
    ctx.fillRect(x, y, 1.5, 3.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(34, 34);
  tex.anisotropy = maxAniso;
  return tex;
}

function createCorrugatedTexture(maxAniso: number, baseHex = '#484e47') {
  const rand = seededRand(887);
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle wartime RAF olive/earth disruptive camouflage pattern bands
  ctx.fillStyle = 'rgba(72, 62, 46, 0.34)';
  ctx.beginPath();
  ctx.ellipse(72, 90, 68, 44, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(205, 185, 62, 48, -0.4, 0, Math.PI * 2);
  ctx.fill();

  for (let x = 0; x < size; x += 8) {
    ctx.fillStyle = 'rgba(255,255,255,0.09)';
    ctx.fillRect(x, 0, 3, size);
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.fillRect(x + 4, 0, 3, size);
  }

  // Subtle wartime rust & rainwater streaking
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(78, 55, 38, 0.18)' : 'rgba(20, 22, 21, 0.16)';
    ctx.fillRect(rand() * size, rand() * size, 2, 6 + rand() * 10);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.anisotropy = maxAniso;
  return tex;
}

function createBrickTexture(maxAniso: number) {
  const rand = seededRand(303);
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#6f594c';
  ctx.fillRect(0, 0, size, size);

  const rowH = 12;
  const colW = 28;
  for (let row = 0; row < size / rowH; row++) {
    const offset = row % 2 === 0 ? 0 : colW / 2;
    for (let col = -1; col < size / colW + 1; col++) {
      const r = 104 + Math.floor((rand() - 0.5) * 24);
      const g = 74 + Math.floor((rand() - 0.5) * 18);
      const b = 60 + Math.floor((rand() - 0.5) * 14);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(col * colW + offset + 1, row * rowH + 1, colW - 2, rowH - 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.anisotropy = maxAniso;
  return tex;
}

function createRunwayMarkingsTexture(maxAniso: number) {
  const rand = seededRand(617);
  const w = 512;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  // Subtle dual wheel rubber touchdown streaks along runway centerline
  for (let i = 0; i < 42; i++) {
    const x = w * 0.5 + (rand() - 0.5) * 90;
    const y = rand() * h;
    const len = 35 + rand() * 110;
    ctx.fillStyle = `rgba(22, 23, 22, ${0.06 + rand() * 0.08})`;
    ctx.fillRect(x - 2, y, 4, len);
  }

  // Faded WWII RAF white dashed centerline & side perimeter line (period paint, weathered)
  ctx.fillStyle = 'rgba(222, 220, 208, 0.58)';
  for (let y = 40; y < h - 40; y += 92) {
    ctx.fillRect(w * 0.5 - 4, y, 8, 44);
  }
  ctx.fillStyle = 'rgba(215, 212, 198, 0.42)';
  ctx.fillRect(28, 0, 5, h);
  ctx.fillRect(w - 33, 0, 5, h);

  // Faded threshold piano keys near far approach end
  ctx.fillStyle = 'rgba(220, 218, 205, 0.56)';
  for (let x = 62; x <= w - 82; x += 48) {
    if (Math.abs(x - w * 0.5) < 28) continue;
    ctx.fillRect(x, 38, 18, 86);
  }

  // Wartime RAF Dispersal Yellow Parking Ring & Oil-Stained Hardstanding Zone around center (h*0.5)
  ctx.save();
  ctx.strokeStyle = 'rgba(218, 178, 62, 0.44)';
  ctx.lineWidth = 4;
  ctx.setLineDash([18, 10]);
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.5, 118, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const dripGrad = ctx.createRadialGradient(w * 0.5, h * 0.49, 4, w * 0.5, h * 0.49, 34);
  dripGrad.addColorStop(0, 'rgba(24, 22, 18, 0.34)');
  dripGrad.addColorStop(0.6, 'rgba(32, 30, 26, 0.14)');
  dripGrad.addColorStop(1, 'rgba(32, 30, 26, 0)');
  ctx.fillStyle = dripGrad;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.49, 34, 0, Math.PI * 2);
  ctx.fill();

  // Subtle paint weathering breaks
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = `rgba(0,0,0,${0.12 + rand() * 0.25})`;
    ctx.fillRect(rand() * w, rand() * h, 2 + rand() * 6, 2 + rand() * 8);
  }
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createCloudDomeTexture() {
  const rand = seededRand(1940);
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size / 2;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size / 2);

  for (let i = 0; i < 240; i++) {
    const cx = rand() * size;
    const cy = 20 + rand() * (size * 0.42);
    const rx = 35 + rand() * 110;
    const ry = rx * (0.28 + rand() * 0.25);
    const alpha = 0.08 + rand() * 0.24;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const grad = ctx.createRadialGradient(0, 0, rx * 0.1, 0, 0, rx);
    grad.addColorStop(0, `rgba(255,255,255,${alpha})`);
    grad.addColorStop(0.55, `rgba(235,240,245,${alpha * 0.55})`);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function createDustPuffTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 4, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(214, 206, 188, 0.78)');
  grad.addColorStop(0.42, 'rgba(196, 188, 172, 0.42)');
  grad.addColorStop(1, 'rgba(180, 174, 160, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildRafHangar(
  corrugatedMat: THREE.MeshStandardMaterial,
  roofMat: THREE.MeshStandardMaterial,
  trimMat: THREE.MeshStandardMaterial,
  doorMat: THREE.MeshStandardMaterial,
  windowMat: THREE.MeshStandardMaterial
): THREE.Group {
  const g = new THREE.Group();
  const w = 18.0;
  const d = 23.0;
  const wallH = 3.3;

  // Concrete apron plinth
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.6, 0.14, d + 0.6),
    trimMat
  );
  base.position.y = 0.07;
  base.receiveShadow = true;
  g.add(base);

  // Main corrugated enclosure body
  const walls = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), corrugatedMat);
  walls.position.y = wallH / 2 + 0.08;
  walls.castShadow = true;
  walls.receiveShadow = true;
  g.add(walls);

  // Authentic pitched Belfast-truss / gable roof
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-w / 2 - 0.3, 0);
  roofShape.lineTo(0, 1.55);
  roofShape.lineTo(w / 2 + 0.3, 0);
  roofShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: d + 0.4,
    bevelEnabled: false,
  });
  roofGeo.translate(0, wallH + 0.08, -(d + 0.4) / 2);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  // Massive sliding hangar bay doors (partially parted on front face +X/+Z)
  for (const side of [-1, 1]) {
    const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(6.8, wallH - 0.25, 0.24), doorMat);
    doorLeaf.position.set(side * 5.2, (wallH - 0.25) / 2 + 0.12, d / 2 + 0.08);
    doorLeaf.castShadow = true;
    doorLeaf.receiveShadow = true;
    g.add(doorLeaf);
  }

  // Dark interior bay backing visible through parted hangar doors
  const bayInterior = new THREE.Mesh(
    new THREE.BoxGeometry(8.5, wallH - 0.3, 0.1),
    new THREE.MeshStandardMaterial({ color: '#14171a', roughness: 0.95 })
  );
  bayInterior.position.set(0, (wallH - 0.3) / 2 + 0.12, d / 2 + 0.02);
  g.add(bayInterior);

  // Side blackout-curtained clerestory workshop windows
  for (let z = -8; z <= 8; z += 4) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 2.2), windowMat);
    win.position.set(w / 2 + 0.03, 2.25, z);
    g.add(win);
  }

  // Steel eaves buttresses
  for (let z = -9; z <= 9; z += 4.5) {
    for (const sx of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, wallH + 0.1, 0.28), trimMat);
      post.position.set(sx * (w / 2 + 0.06), wallH / 2 + 0.06, z);
      post.castShadow = true;
      g.add(post);
    }
  }

  return g;
}

function buildRafWatchTower(
  brickMat: THREE.MeshStandardMaterial,
  concreteMat: THREE.MeshStandardMaterial,
  steelMat: THREE.MeshStandardMaterial,
  windowMat: THREE.MeshStandardMaterial
): THREE.Group {
  const tower = new THREE.Group();

  // Lower 2-storey brick block (RAF Watch Office 518/40 pattern)
  const lowerBlock = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.9, 4.0), brickMat);
  lowerBlock.position.y = 1.45;
  lowerBlock.castShadow = true;
  lowerBlock.receiveShadow = true;
  tower.add(lowerBlock);

  // Cantilevered concrete observation deck balcony
  const balconySlab = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.2, 5.2), concreteMat);
  balconySlab.position.y = 2.95;
  balconySlab.castShadow = true;
  balconySlab.receiveShadow = true;
  tower.add(balconySlab);

  // Perimeter balcony safety railing
  const railGeo = new THREE.BoxGeometry(5.75, 0.06, 0.06);
  for (const sz of [-2.55, 2.55]) {
    const rail = new THREE.Mesh(railGeo, steelMat);
    rail.position.set(0, 3.45, sz);
    tower.add(rail);
  }
  const sideRailGeo = new THREE.BoxGeometry(0.06, 0.06, 5.1);
  for (const sx of [-2.85, 2.85]) {
    const rail = new THREE.Mesh(sideRailGeo, steelMat);
    rail.position.set(sx, 3.45, 0);
    tower.add(rail);
  }

  // Glazed upper watchroom control cab
  const cabWall = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.3, 3.1), windowMat);
  cabWall.position.y = 3.68;
  tower.add(cabWall);

  // Flat concrete roof overhang + mast
  const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.22, 3.7), concreteMat);
  cabRoof.position.y = 4.42;
  cabRoof.castShadow = true;
  tower.add(cabRoof);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.2, 8), steelMat);
  mast.position.set(1.1, 5.5, -0.8);
  tower.add(mast);

  // Ground-floor windows
  for (const x of [-1.2, 1.2]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 0.08), windowMat);
    win.position.set(x, 1.7, 2.02);
    tower.add(win);
  }

  return tower;
}

function buildNissenHut(
  corrugatedMat: THREE.MeshStandardMaterial,
  brickMat: THREE.MeshStandardMaterial,
  steelMat: THREE.MeshStandardMaterial,
  windowMat: THREE.MeshStandardMaterial
): THREE.Group {
  const hut = new THREE.Group();
  const radius = 1.65;
  const length = 6.2;

  const shellGeo = new THREE.CylinderGeometry(radius, radius, length, 20, 1, false, 0, Math.PI);
  shellGeo.rotateZ(Math.PI / 2);
  shellGeo.rotateY(Math.PI / 2);
  const shell = new THREE.Mesh(shellGeo, corrugatedMat);
  shell.position.y = 0.04;
  shell.castShadow = true;
  shell.receiveShadow = true;
  hut.add(shell);

  for (const sz of [-length / 2 + 0.06, length / 2 - 0.06]) {
    const endWall = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.96, radius * 0.96, 0.14, 18, 1, false, 0, Math.PI), brickMat);
    endWall.rotation.z = Math.PI / 2;
    endWall.rotation.y = Math.PI / 2;
    endWall.position.set(0, 0.04, sz);
    hut.add(endWall);
  }

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.15, 0.12), steelMat);
  door.position.set(0, 0.6, length / 2 + 0.04);
  hut.add(door);

  for (const sx of [-0.75, 0.75]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.12), windowMat);
    win.position.set(sx, 0.85, length / 2 + 0.04);
    hut.add(win);
  }

  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.1, 8), steelMat);
  chimney.position.set(0.5, 1.85, -1.2);
  hut.add(chimney);

  return hut;
}

function buildFuelBowserCart(
  paintMat: THREE.MeshStandardMaterial,
  steelMat: THREE.MeshStandardMaterial,
  rubberMat: THREE.MeshStandardMaterial
): THREE.Group {
  const cart = new THREE.Group();

  // Chassis bed
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 2.2), steelMat);
  chassis.position.y = 0.34;
  chassis.castShadow = true;
  cart.add(chassis);

  // Cylindrical aviation fuel tank
  const tankGeo = new THREE.CylinderGeometry(0.42, 0.42, 1.75, 16);
  tankGeo.rotateX(Math.PI / 2);
  const tank = new THREE.Mesh(tankGeo, paintMat);
  tank.position.set(0, 0.78, -0.1);
  tank.castShadow = true;
  cart.add(tank);

  // Pump housing & hose reel at rear
  const pumpBox = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 0.36), steelMat);
  pumpBox.position.set(0, 0.65, 0.94);
  pumpBox.castShadow = true;
  cart.add(pumpBox);

  // 4 rubber tires on axles (resting at y=0)
  const wheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.14, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [
    [-0.58, -0.68],
    [0.58, -0.68],
    [-0.58, 0.68],
    [0.58, 0.68],
  ]) {
    const wheel = new THREE.Mesh(wheelGeo, rubberMat);
    wheel.position.set(wx, 0.24, wz);
    wheel.castShadow = true;
    cart.add(wheel);
  }

  // Tow bar
  const tow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.95), steelMat);
  tow.position.set(0, 0.28, 1.48);
  tow.rotation.x = 0.14;
  cart.add(tow);

  return cart;
}

function buildMaintenanceTrestle(
  steelMat: THREE.MeshStandardMaterial,
  woodMat: THREE.MeshStandardMaterial
): THREE.Group {
  const trestle = new THREE.Group();
  for (const lx of [-0.36, 0.36]) {
    for (const lz of [-0.45, 0.45]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.15, 6), steelMat);
      leg.position.set(lx, 0.575, lz);
      leg.castShadow = true;
      trestle.add(leg);
    }
  }
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.07, 1.05), woodMat);
  deck.position.y = 1.16;
  deck.castShadow = true;
  trestle.add(deck);

  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.04, 0.04), steelMat);
  rail.position.set(0, 1.56, -0.48);
  trestle.add(rail);
  for (const sx of [-0.4, 0.4]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.04), steelMat);
    post.position.set(sx, 1.37, -0.48);
    trestle.add(post);
  }
  return trestle;
}

export function buildWartimeAirfield(maxAniso: number): AirfieldBuildResult {
  const group = new THREE.Group();
  const colliders: THREE.Box3[] = [];
  const disposableTex: THREE.Texture[] = [];
  const disposableGeo: THREE.BufferGeometry[] = [];
  const disposableMat: THREE.Material[] = [];

  const track = <T extends THREE.BufferGeometry>(g: T) => {
    disposableGeo.push(g);
    return g;
  };

  // Textures
  const concrete = createConcreteTextures(maxAniso);
  const grassTex = createGrassTexture(maxAniso);
  const hangarWallTex = createCorrugatedTexture(maxAniso, '#454a42');
  const hangarRoofTex = createCorrugatedTexture(maxAniso, '#363b38');
  const brickTex = createBrickTexture(maxAniso);
  const runwayMarkingsTex = createRunwayMarkingsTexture(maxAniso);
  const cloudTex = createCloudDomeTexture();
  const dustTex = createDustPuffTexture();
  disposableTex.push(
    concrete.map,
    concrete.roughnessMap,
    concrete.bumpMap,
    grassTex,
    hangarWallTex,
    hangarRoofTex,
    brickTex,
    runwayMarkingsTex,
    cloudTex,
    dustTex
  );

  const windTimeUniform = { value: 0 };

  // Materials
  const grassMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    roughness: 0.95,
    metalness: 0.02,
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    map: concrete.map,
    roughnessMap: concrete.roughnessMap,
    bumpMap: concrete.bumpMap,
    bumpScale: 0.024,
    roughness: 0.9,
    metalness: 0.04,
  });
  const markingsMat = new THREE.MeshStandardMaterial({
    map: runwayMarkingsTex,
    transparent: true,
    roughness: 0.85,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const hangarWallMat = new THREE.MeshStandardMaterial({
    map: hangarWallTex,
    roughness: 0.82,
    metalness: 0.25,
  });
  const hangarRoofMat = new THREE.MeshStandardMaterial({
    map: hangarRoofTex,
    roughness: 0.78,
    metalness: 0.35,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: '#343a40',
    roughness: 0.58,
    metalness: 0.65,
  });
  const doorMat = new THREE.MeshStandardMaterial({
    color: '#3f453f',
    roughness: 0.74,
    metalness: 0.38,
  });
  const brickMat = new THREE.MeshStandardMaterial({
    map: brickTex,
    roughness: 0.88,
    metalness: 0.04,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    color: '#1b2633',
    roughness: 0.22,
    metalness: 0.4,
    emissive: new THREE.Color('#ffaa44'),
    emissiveIntensity: 0,
  });
  const oliveCartMat = new THREE.MeshStandardMaterial({
    color: '#4b553b',
    roughness: 0.72,
    metalness: 0.18,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: '#1f2123',
    roughness: 0.9,
    metalness: 0.05,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: '#7c5d3b',
    roughness: 0.86,
    metalness: 0.02,
  });
  const flareMat = new THREE.MeshStandardMaterial({
    color: '#252627',
    roughness: 0.7,
    metalness: 0.4,
    emissive: new THREE.Color('#ff8a1f'),
    emissiveIntensity: 0,
  });

  disposableMat.push(
    grassMat,
    concreteMat,
    markingsMat,
    hangarWallMat,
    hangarRoofMat,
    steelMat,
    doorMat,
    brickMat,
    windowMat,
    oliveCartMat,
    rubberMat,
    woodMat,
    flareMat
  );

  // 1. Atmospheric Sky Dome (Rayleigh-inspired vertical gradient shader)
  const skyGeo = track(new THREE.SphereGeometry(240, 32, 20));
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color(AIRFIELD_ENV_PRESETS.overcast.skyTop) },
      uMidColor: { value: new THREE.Color(AIRFIELD_ENV_PRESETS.overcast.skyMid) },
      uHorizonColor: { value: new THREE.Color(AIRFIELD_ENV_PRESETS.overcast.skyHorizon) },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = clamp(normalize(vWorldPos).y, 0.0, 1.0);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.14, h));
        col = mix(col, uTopColor, smoothstep(0.11, 0.42, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  disposableMat.push(skyMat);
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyDome);

  // Soft procedural atmospheric cloud layer inside upper sky hemisphere
  const cloudGeo = track(new THREE.SphereGeometry(210, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.48));
  const cloudMat = new THREE.MeshBasicMaterial({
    map: cloudTex,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    opacity: AIRFIELD_ENV_PRESETS.overcast.cloudOpacity,
    color: new THREE.Color(AIRFIELD_ENV_PRESETS.overcast.cloudTint),
  });
  disposableMat.push(cloudMat);
  const cloudMesh = new THREE.Mesh(cloudGeo, cloudMat);
  group.add(cloudMesh);

  // 2. Rolling English Countryside Meadow Ground (flat airfield center, rolling distant hills)
  const terrainGeo = track(new THREE.PlaneGeometry(360, 360, 56, 56));
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const dist = Math.hypot(x, z);
    // Keep airfield center completely flat up to radius 48, gently rolling hills beyond 55
    const hillWeight = THREE.MathUtils.smoothstep(dist, 52, 130);
    const hillH =
      (Math.sin(x * 0.035) * Math.cos(z * 0.03) * 3.8 +
        Math.sin(x * 0.075 + z * 0.05) * 1.4) *
      hillWeight;
    posAttr.setY(i, -0.025 + Math.max(0, hillH));
  }
  terrainGeo.computeVertexNormals();
  const grassGround = new THREE.Mesh(terrainGeo, grassMat);
  grassGround.receiveShadow = true;
  group.add(grassGround);

  // 3. Detailed Concrete Runway & Dispersal Apron (y = 0.00)
  const mainRunway = new THREE.Mesh(track(new THREE.PlaneGeometry(16, 160)), concreteMat);
  mainRunway.rotation.x = -Math.PI / 2;
  mainRunway.position.y = 0;
  mainRunway.receiveShadow = true;
  group.add(mainRunway);

  const markingsMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(16, 160)), markingsMat);
  markingsMesh.rotation.x = -Math.PI / 2;
  markingsMesh.position.y = 0.004;
  markingsMesh.receiveShadow = true;
  group.add(markingsMesh);

  // Taxiway Spur & Hardstanding Concrete Apron linking runway to Hangars (-X side)
  const dispersalApron = new THREE.Mesh(track(new THREE.PlaneGeometry(24, 52)), concreteMat);
  dispersalApron.rotation.x = -Math.PI / 2;
  dispersalApron.position.set(-19, -0.002, 0);
  dispersalApron.receiveShadow = true;
  group.add(dispersalApron);

  // Graveled soil verge transition strips framing the concrete edges
  const vergeMat = new THREE.MeshStandardMaterial({
    color: '#5a5547',
    roughness: 0.96,
    metalness: 0.02,
  });
  disposableMat.push(vergeMat);
  for (const sx of [-8.4, 8.4]) {
    const verge = new THREE.Mesh(track(new THREE.PlaneGeometry(0.9, 160)), vergeMat);
    verge.rotation.x = -Math.PI / 2;
    verge.position.set(sx, -0.008, 0);
    verge.receiveShadow = true;
    group.add(verge);
  }

  // 4. Period RAF Airfield Structures (Hangars, Watch Office Tower, Nissen Huts)
  const registerCollider = (obj: THREE.Object3D, pad = 0.7) => {
    obj.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(obj);
    box.expandByScalar(pad);
    colliders.push(box);
  };

  const hangar1 = buildRafHangar(hangarWallMat, hangarRoofMat, steelMat, doorMat, windowMat);
  hangar1.position.set(-34, 0, -14);
  hangar1.rotation.y = Math.PI / 2;
  group.add(hangar1);
  registerCollider(hangar1);

  const hangar2 = buildRafHangar(hangarWallMat, hangarRoofMat, steelMat, doorMat, windowMat);
  hangar2.position.set(-34, 0, 14);
  hangar2.rotation.y = Math.PI / 2;
  group.add(hangar2);
  registerCollider(hangar2);

  const watchTower = buildRafWatchTower(brickMat, concreteMat, steelMat, windowMat);
  watchTower.position.set(-22.5, 0, -31);
  watchTower.rotation.y = Math.PI * 0.25;
  group.add(watchTower);
  registerCollider(watchTower);

  // Two Nissen dispersal crew huts & brick blast revetment wall
  const nissen1 = buildNissenHut(hangarWallMat, brickMat, steelMat, windowMat);
  nissen1.position.set(-23, 0, 31);
  nissen1.rotation.y = Math.PI * 0.5;
  group.add(nissen1);
  registerCollider(nissen1);

  const nissen2 = buildNissenHut(hangarWallMat, brickMat, steelMat, windowMat);
  nissen2.position.set(-23, 0, 36.5);
  nissen2.rotation.y = Math.PI * 0.5;
  group.add(nissen2);
  registerCollider(nissen2);

  // Wartime brick blast wall near dispersal apron
  const blastWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 1.35, 7.2)), brickMat);
  blastWall.position.set(-14.5, 0.675, -24);
  blastWall.castShadow = true;
  blastWall.receiveShadow = true;
  group.add(blastWall);
  registerCollider(blastWall);

  // 5. Historically Appropriate Ground Equipment (cleared well outside runway wingspan reach)
  const bowser = buildFuelBowserCart(oliveCartMat, steelMat, rubberMat);
  bowser.scale.setScalar(0.46);
  bowser.position.set(-11.4, 0, 6.2);
  bowser.rotation.y = 0.68;
  group.add(bowser);

  const trestle = buildMaintenanceTrestle(steelMat, woodMat);
  trestle.scale.setScalar(0.54);
  trestle.position.set(11.2, 0, -4.5);
  trestle.rotation.y = 0.45;
  group.add(trestle);

  // Oil drums near dispersal verge
  for (const [dx, dz] of [
    [-11.8, -7.2],
    [-11.5, -7.5],
    [-11.65, -6.9],
  ]) {
    const drum = new THREE.Mesh(track(new THREE.CylinderGeometry(0.12, 0.12, 0.34, 12)), oliveCartMat);
    drum.position.set(dx, 0.17, dz);
    drum.castShadow = true;
    group.add(drum);
  }

  // Windsock pole near Watch Tower edge with animated pivot
  const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.07, 4.2, 8)), steelMat);
  pole.position.set(-12.5, 2.1, -21);
  pole.castShadow = true;
  group.add(pole);
  const windsockPivot = new THREE.Group();
  windsockPivot.position.set(-12.5, 4.02, -21);
  const sockMat = new THREE.MeshStandardMaterial({ color: '#c95b3c', roughness: 0.85, side: THREE.DoubleSide });
  disposableMat.push(sockMat);
  const windsock = new THREE.Mesh(track(new THREE.ConeGeometry(0.22, 1.35, 10, 1, true)), sockMat);
  windsock.rotation.z = Math.PI * 0.46;
  windsock.position.set(0.65, 0, 0);
  windsockPivot.add(windsock);
  group.add(windsockPivot);

  // Period Wooden Wedge Wheel Chocks (tucked tightly against main undercarriage tires)
  const chocksGroup = new THREE.Group();
  const wedgeShape = new THREE.Shape();
  wedgeShape.moveTo(-0.07, 0);
  wedgeShape.lineTo(0.07, 0);
  wedgeShape.lineTo(0, 0.085);
  wedgeShape.closePath();
  const chockGeo = track(
    new THREE.ExtrudeGeometry(wedgeShape, { depth: 0.16, bevelEnabled: false })
  );
  chockGeo.translate(0, 0, -0.08);
  chockGeo.rotateY(Math.PI / 2);
  const chockMat = new THREE.MeshStandardMaterial({ color: '#b48228', roughness: 0.88 });
  disposableMat.push(chockMat);
  const chockMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const cm = new THREE.Mesh(chockGeo, chockMat);
    cm.castShadow = true;
    cm.visible = false;
    chocksGroup.add(cm);
    chockMeshes.push(cm);
  }
  group.add(chocksGroup);

  const setWheelChocks = (positions: THREE.Vector3[]) => {
    chockMeshes.forEach((m) => (m.visible = false));
    let idx = 0;
    positions.slice(0, 2).forEach((wp) => {
      for (const zDir of [-0.19, 0.19]) {
        if (idx >= chockMeshes.length) break;
        const m = chockMeshes[idx++];
        m.position.set(wp.x, 0.002, wp.z + zDir);
        m.visible = true;
      }
    });
  };

  // Period Paraffin Gooseneck Runway Flare Pots & Night Illumination
  const nightLights: THREE.PointLight[] = [];
  const flareGeo = track(new THREE.CylinderGeometry(0.06, 0.1, 0.16, 8));
  for (let z = -60; z <= 60; z += 18) {
    for (const fx of [-8.25, 8.25]) {
      const pot = new THREE.Mesh(flareGeo, flareMat);
      pot.position.set(fx, 0.08, z);
      group.add(pot);
    }
  }
  // Key flare & blackout dispersal warm pool lights near aircraft apron & Watch Tower
  const towerLight = new THREE.PointLight('#ffaa44', 0, 26, 1.5);
  towerLight.position.set(-21.5, 4.0, -29.5);
  group.add(towerLight);
  nightLights.push(towerLight);

  const hangarBayLight1 = new THREE.PointLight('#ffbb66', 0, 28, 1.5);
  hangarBayLight1.position.set(-24, 2.8, -14);
  group.add(hangarBayLight1);
  nightLights.push(hangarBayLight1);

  const flareGlowRight = new THREE.PointLight('#ff8b2b', 0, 20, 1.6);
  flareGlowRight.position.set(8.2, 0.55, 0);
  group.add(flareGlowRight);
  nightLights.push(flareGlowRight);

  const flareGlowLeft = new THREE.PointLight('#ff8b2b', 0, 20, 1.6);
  flareGlowLeft.position.set(-8.2, 0.55, 0);
  group.add(flareGlowLeft);
  nightLights.push(flareGlowLeft);

  // 6. Distant British Hedgerow Trees (multi-cluster organic broadleaf silhouettes, zero lollipops)
  const treeRand = seededRand(1945);
  const treeCoords: { x: number; z: number; s: number; rot: number }[] = [];
  for (let i = 0; i < 210; i++) {
    const angle = treeRand() * Math.PI * 2;
    const radius = 44 + treeRand() * 98;
    const tx = Math.cos(angle) * radius;
    const tz = Math.sin(angle) * radius;
    if (Math.abs(tx) < 16 && Math.abs(tz) < 92) continue;
    if (tx < -10 && tx > -48 && Math.abs(tz) < 42) continue;
    treeCoords.push({
      x: tx,
      z: tz,
      s: 0.72 + treeRand() * 0.58,
      rot: treeRand() * Math.PI * 2,
    });
  }

  const trunkGeo = track(new THREE.CylinderGeometry(0.11, 0.22, 1.7, 6));
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#3b2e21', roughness: 0.95 });
  const crownGeo = track(new THREE.IcosahedronGeometry(1.05, 1));
  const crownMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.94, metalness: 0.01 });
  crownMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windTimeUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uWindTime;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float windWave = sin(uWindTime * 1.45 + position.x * 1.1 + position.z * 0.85) * 0.055;
         transformed.x += windWave * max(0.0, position.y + 0.4);`
      );
  };
  disposableMat.push(trunkMat, crownMat);

  if (treeCoords.length > 0) {
    const clusterPerTree = 3;
    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
    const crownInst = new THREE.InstancedMesh(crownGeo, crownMat, treeCoords.length * clusterPerTree);
    crownInst.castShadow = true;
    crownInst.receiveShadow = true;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const offsets = [
      [0, 1.65, 0, 1.15, 0.72, 1.05],
      [-0.55, 1.38, 0.35, 0.85, 0.62, 0.82],
      [0.52, 1.42, -0.32, 0.88, 0.64, 0.85],
    ];

    treeCoords.forEach((tc, idx) => {
      const dist = Math.hypot(tc.x, tc.z);
      const hillWeight = THREE.MathUtils.smoothstep(dist, 52, 130);
      const hillH =
        (Math.sin(tc.x * 0.035) * Math.cos(tc.z * 0.03) * 3.8 +
          Math.sin(tc.x * 0.075 + tc.z * 0.05) * 1.4) *
        hillWeight;
      const groundY = -0.025 + Math.max(0, hillH);

      dummy.position.set(tc.x, groundY + 0.8 * tc.s, tc.z);
      dummy.rotation.set(0, tc.rot, 0);
      dummy.scale.set(tc.s, tc.s, tc.s);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);

      offsets.forEach(([ox, oy, oz, sx, sy, sz], cIdx) => {
        const cosR = Math.cos(tc.rot);
        const sinR = Math.sin(tc.rot);
        const wx = tc.x + (ox * cosR - oz * sinR) * tc.s;
        const wz = tc.z + (ox * sinR + oz * cosR) * tc.s;
        dummy.position.set(wx, groundY + oy * tc.s, wz);
        dummy.rotation.set(0.1 * cIdx, tc.rot + cIdx * 1.1, 0.08);
        dummy.scale.set(tc.s * sx, tc.s * sy, tc.s * sz);
        dummy.updateMatrix();
        const instIdx = idx * clusterPerTree + cIdx;
        crownInst.setMatrixAt(instIdx, dummy.matrix);

        // Rich deep muted documentary English countryside oak/hawthorn greens
        color.setHSL(0.26 + (treeRand() - 0.5) * 0.05, 0.26 + treeRand() * 0.1, 0.08 + treeRand() * 0.045);
        crownInst.setColorAt(instIdx, color);
      });
    });

    trunkInst.instanceMatrix.needsUpdate = true;
    crownInst.instanceMatrix.needsUpdate = true;
    if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
    trunkInst.computeBoundingSphere();
    crownInst.computeBoundingSphere();
    group.add(trunkInst);
    group.add(crownInst);
  }

  // 7. Swaying Runway Verge Grass Tufts (GPU vertex wind)
  const tuftRand = seededRand(1941);
  const tuftCount = 320;
  const tuftGeo = track(new THREE.ConeGeometry(0.09, 0.28, 4, 1, true));
  tuftGeo.translate(0, 0.14, 0);
  const tuftMat = new THREE.MeshStandardMaterial({
    color: '#5a6642',
    roughness: 0.94,
    metalness: 0.01,
    side: THREE.DoubleSide,
  });
  tuftMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windTimeUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uWindTime;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float sway = sin(uWindTime * 2.4 + position.x * 2.0) * 0.12 + 0.06;
         transformed.x += sway * smoothstep(0.02, 0.26, position.y);`
      );
  };
  disposableMat.push(tuftMat);
  const tuftInst = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
  {
    const td = new THREE.Object3D();
    for (let i = 0; i < tuftCount; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const gx = side * (8.95 + tuftRand() * 11.5);
      const gz = (tuftRand() - 0.5) * 125;
      // Avoid dispersal concrete pad on -X side
      if (gx < -8.0 && Math.abs(gz) < 26.5) {
        td.position.set(9.1 + tuftRand() * 10, -0.01, gz);
      } else {
        td.position.set(gx, -0.01, gz);
      }
      td.rotation.y = tuftRand() * Math.PI * 2;
      const sc = 0.75 + tuftRand() * 0.7;
      td.scale.set(sc, sc * (0.85 + tuftRand() * 0.45), sc);
      td.updateMatrix();
      tuftInst.setMatrixAt(i, td.matrix);
    }
    tuftInst.instanceMatrix.needsUpdate = true;
    tuftInst.computeBoundingSphere();
    group.add(tuftInst);
  }

  // 8. Pooled Propwash & Touchdown Dust Particle System (InstancedMesh, zero GC)
  const MAX_DUST = 84;
  const dustGeo = track(new THREE.PlaneGeometry(1, 1));
  const dustMat = new THREE.MeshBasicMaterial({
    map: dustTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
    color: new THREE.Color('#d2c8b4'),
  });
  disposableMat.push(dustMat);
  const dustInst = new THREE.InstancedMesh(dustGeo, dustMat, MAX_DUST);
  dustInst.frustumCulled = false;
  dustInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(dustInst);

  interface DustParticleState {
    active: boolean;
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    age: number;
    life: number;
    startScale: number;
    opacity: number;
  }
  const dustPool: DustParticleState[] = Array.from({ length: MAX_DUST }, () => ({
    active: false,
    x: 0,
    y: -10,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    age: 0,
    life: 1,
    startScale: 0.2,
    opacity: 0,
  }));
  let dustCursor = 0;
  const dustDummy = new THREE.Object3D();
  const dustColor = new THREE.Color();

  // Initialize hidden matrices cleanly
  for (let i = 0; i < MAX_DUST; i++) {
    dustDummy.position.set(0, -100, 0);
    dustDummy.scale.set(0.001, 0.001, 0.001);
    dustDummy.updateMatrix();
    dustInst.setMatrixAt(i, dustDummy.matrix);
    dustInst.setColorAt(i, dustColor.setRGB(1, 1, 1));
  }
  dustInst.instanceMatrix.needsUpdate = true;

  const emitDust = (events: DustParticleInput[]) => {
    for (let k = 0; k < events.length; k++) {
      const ev = events[k];
      const slot = dustPool[dustCursor];
      dustCursor = (dustCursor + 1) % MAX_DUST;
      slot.active = true;
      slot.x = ev.x;
      slot.y = ev.y;
      slot.z = ev.z;
      slot.vx = ev.vx;
      slot.vy = ev.vy;
      slot.vz = ev.vz;
      slot.age = 0;
      slot.life = 0.75 + Math.random() * 0.55;
      slot.startScale = ev.scale;
      slot.opacity = ev.opacity;
    }
  };

  const updateEffects = (
    dt: number,
    timeSec: number,
    camera: THREE.Camera,
    cloudDriftEnabled: boolean
  ) => {
    windTimeUniform.value = timeSec;
    if (cloudDriftEnabled) {
      cloudMesh.rotation.y += dt * 0.0045;
    }

    // Subtle windsock gust alignment & tail flutter
    windsockPivot.rotation.y = Math.sin(timeSec * 0.55) * 0.14 - 0.18;
    windsock.rotation.z = Math.PI * (0.45 + Math.sin(timeSec * 4.8) * 0.035);

    let activeAny = false;
    for (let i = 0; i < MAX_DUST; i++) {
      const p = dustPool[i];
      if (!p.active) {
        dustDummy.position.set(0, -100, 0);
        dustDummy.scale.set(0.0001, 0.0001, 0.0001);
        dustDummy.updateMatrix();
        dustInst.setMatrixAt(i, dustDummy.matrix);
        continue;
      }

      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        dustDummy.position.set(0, -100, 0);
        dustDummy.scale.set(0.0001, 0.0001, 0.0001);
        dustDummy.updateMatrix();
        dustInst.setMatrixAt(i, dustDummy.matrix);
        continue;
      }

      activeAny = true;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vx *= Math.max(0, 1 - dt * 1.9);
      p.vz *= Math.max(0, 1 - dt * 1.9);
      p.vy *= Math.max(0, 1 - dt * 1.1);

      const u = p.age / p.life;
      const s = p.startScale * (1 + u * 2.2) * (1 - u * 0.15);
      const fade = Math.sin((1 - u) * Math.PI * 0.5) * p.opacity;

      dustDummy.position.set(p.x, p.y, p.z);
      dustDummy.quaternion.copy(camera.quaternion);
      dustDummy.scale.set(s * fade * 2.4, s * fade * 2.4, 1);
      dustDummy.updateMatrix();
      dustInst.setMatrixAt(i, dustDummy.matrix);
    }
    if (activeAny || dustCursor >= 0) {
      dustInst.instanceMatrix.needsUpdate = true;
    }
  };

  const updateAtmosphere = (cfg: AirfieldEnvConfig) => {
    skyMat.uniforms.uTopColor.value.set(cfg.skyTop);
    skyMat.uniforms.uMidColor.value.set(cfg.skyMid);
    skyMat.uniforms.uHorizonColor.value.set(cfg.skyHorizon);
    cloudMat.opacity = cfg.cloudOpacity;
    cloudMat.color.set(cfg.cloudTint);
    windowMat.emissiveIntensity = cfg.nightLightsIntensity > 0 ? Math.min(1.1, cfg.nightLightsIntensity * 0.45) : 0;
    flareMat.emissiveIntensity = cfg.nightLightsIntensity > 0 ? cfg.nightLightsIntensity * 0.9 : 0;
    nightLights.forEach((lt) => {
      lt.intensity = cfg.nightLightsIntensity;
    });
  };

  const dispose = () => {
    disposableGeo.forEach((g) => g.dispose());
    disposableMat.forEach((m) => m.dispose());
    disposableTex.forEach((t) => t.dispose());
  };

  return {
    group,
    colliders,
    skyMat,
    cloudMat,
    cloudMesh,
    nightLights,
    emissiveWindows: [windowMat],
    flareMat,
    setWheelChocks,
    emitDust,
    updateEffects,
    updateAtmosphere,
    dispose,
  };
}
