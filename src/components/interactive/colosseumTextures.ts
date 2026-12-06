import * as THREE from 'three';

export interface ProceduralTextureSet {
  travertine: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  warmStone: THREE.CanvasTexture;
  sand: THREE.CanvasTexture;
  sandBump: THREE.CanvasTexture;
  wood: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  marbleSteps: THREE.CanvasTexture;
  whiteMarble: THREE.CanvasTexture;
  marbleBump: THREE.CanvasTexture;
  redSandstone: THREE.CanvasTexture;
  earthDirt: THREE.CanvasTexture;
  earthBump: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  water: THREE.CanvasTexture;
  waterNormal: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable for procedural textures');
  }
  return [canvas, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
  isColorMap = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  tex.colorSpace = isColorMap ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const textures: THREE.Texture[] = [];
  const register = (t: THREE.CanvasTexture): THREE.CanvasTexture => {
    textures.push(t);
    return t;
  };

  // 1. Roman Travertine Ashlar Masonry + Paired Relief Bump Map
  const [travC, travCtx] = makeCanvas(512, 512);
  const [stoneBC, stoneBCtx] = makeCanvas(512, 512);
  travCtx.fillStyle = '#d8c29e';
  travCtx.fillRect(0, 0, 512, 512);
  stoneBCtx.fillStyle = '#242424';
  stoneBCtx.fillRect(0, 0, 512, 512);

  const rows = 8;
  const cols = 4;
  const rowH = 512 / rows;
  const colW = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + offset;
      const by = r * rowH;
      const shade = 204 + ((r * 17 + c * 31) % 26) - 13;
      travCtx.fillStyle = `rgb(${shade + 13}, ${shade - 3}, ${shade - 30})`;
      travCtx.fillRect(bx + 2.5, by + 2.5, colW - 5, rowH - 5);

      // Subtle bevel edge highlight & recessed mortar shadow in bump map
      const bVal = 190 + ((r * 13 + c * 23) % 35);
      stoneBCtx.fillStyle = `rgb(${bVal}, ${bVal}, ${bVal})`;
      stoneBCtx.fillRect(bx + 3, by + 3, colW - 6, rowH - 6);

      // Travertine natural porous pitting
      for (let p = 0; p < 14; p++) {
        const px = bx + ((p * 29 + r * 13) % (colW - 14)) + 6;
        const py = by + ((p * 19 + c * 23) % (rowH - 12)) + 5;
        const pw = 4 + (p % 6);
        travCtx.fillStyle = p % 2 === 0 ? 'rgba(98, 76, 50, 0.16)' : 'rgba(255, 246, 224, 0.12)';
        travCtx.fillRect(px, py, pw, 2);
        stoneBCtx.fillStyle = 'rgba(40, 40, 40, 0.45)';
        stoneBCtx.fillRect(px, py, pw, 2);
      }
    }
  }
  travCtx.strokeStyle = 'rgba(84, 66, 44, 0.42)';
  travCtx.lineWidth = 2.5;
  for (let r = 0; r <= rows; r++) {
    travCtx.beginPath();
    travCtx.moveTo(0, r * rowH);
    travCtx.lineTo(512, r * rowH);
    travCtx.stroke();
  }
  const travertine = register(configureTexture(travC, 2, 2, maxAnisotropy, true));
  const stoneBump = register(configureTexture(stoneBC, 2, 2, maxAnisotropy, false));

  // 2. Warm Tufa & Roman Brick Core Stone
  const [warmC, warmCtx] = makeCanvas(512, 512);
  warmCtx.fillStyle = '#b4946c';
  warmCtx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 12; r++) {
    const h = 512 / 12;
    const off = (r % 2) * 32;
    for (let c = -1; c < 9; c++) {
      const v = ((r * 23 + c * 41) % 24) - 12;
      warmCtx.fillStyle = `rgb(${178 + v}, ${146 + v}, ${110 + v})`;
      warmCtx.fillRect(c * 64 + off + 2, r * h + 2, 60, h - 4);
      warmCtx.fillStyle = 'rgba(72, 52, 34, 0.15)';
      warmCtx.fillRect(c * 64 + off + 6, r * h + 6, 12, 3);
    }
  }
  const warmStone = register(configureTexture(warmC, 2, 2, maxAnisotropy, true));

  // 3. Arena Harena Sand + Raked Groove Bump Map
  const [sandC, sandCtx] = makeCanvas(512, 512);
  const [sandBC, sandBCtx] = makeCanvas(512, 512);
  sandCtx.fillStyle = '#dcb878';
  sandCtx.fillRect(0, 0, 512, 512);
  sandBCtx.fillStyle = '#808080';
  sandBCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6000; i++) {
    const x = (i * 73) % 512;
    const y = (i * 137 + (i % 19) * 11) % 512;
    sandCtx.fillStyle =
      i % 3 === 0 ? 'rgba(255, 240, 200, 0.28)' : 'rgba(142, 102, 48, 0.24)';
    sandCtx.fillRect(x, y, 2, 2);
    const bv = i % 2 === 0 ? 175 : 90;
    sandBCtx.fillStyle = `rgba(${bv},${bv},${bv},0.45)`;
    sandBCtx.fillRect(x, y, 2, 2);
  }
  sandCtx.strokeStyle = 'rgba(155, 112, 56, 0.18)';
  sandCtx.lineWidth = 3;
  sandBCtx.strokeStyle = 'rgba(215, 215, 215, 0.35)';
  sandBCtx.lineWidth = 3;
  for (let rad = 32; rad < 252; rad += 32) {
    sandCtx.beginPath();
    sandCtx.arc(256, 256, rad, 0, Math.PI * 2);
    sandCtx.stroke();
    sandBCtx.beginPath();
    sandBCtx.arc(256, 256, rad, 0, Math.PI * 2);
    sandBCtx.stroke();
  }
  const sand = register(configureTexture(sandC, 1, 1, maxAnisotropy, true));
  const sandBump = register(configureTexture(sandBC, 1, 1, maxAnisotropy, false));

  // 4. Timber Cedar Planks + Grain Bump Map
  const [woodC, woodCtx] = makeCanvas(512, 512);
  const [woodBC, woodBCtx] = makeCanvas(512, 512);
  woodCtx.fillStyle = '#744c2c';
  woodCtx.fillRect(0, 0, 512, 512);
  woodBCtx.fillStyle = '#303030';
  woodBCtx.fillRect(0, 0, 512, 512);
  const plankCount = 16;
  const plankH = 512 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const delta = ((p * 17) % 22) - 11;
    woodCtx.fillStyle = `rgb(${114 + delta}, ${74 + Math.floor(delta * 0.7)}, ${42 + Math.floor(delta * 0.5)})`;
    woodCtx.fillRect(0, p * plankH + 1.5, 512, plankH - 3);
    woodBCtx.fillStyle = '#d4d4d4';
    woodBCtx.fillRect(0, p * plankH + 2, 512, plankH - 4);
    for (let g = 0; g < 6; g++) {
      const gy = p * plankH + 4 + g * ((plankH - 6) / 6);
      woodCtx.fillStyle = 'rgba(42, 22, 10, 0.16)';
      woodCtx.fillRect(0, gy, 512, 1.2);
      woodBCtx.fillStyle = 'rgba(95, 95, 95, 0.4)';
      woodBCtx.fillRect(0, gy, 512, 1.2);
    }
  }
  const wood = register(configureTexture(woodC, 3, 3, maxAnisotropy, true));
  const woodBump = register(configureTexture(woodBC, 3, 3, maxAnisotropy, false));

  // 5. Stepped Marble Cavea Tiers
  const [marbC, marbCtx] = makeCanvas(512, 512);
  marbCtx.fillStyle = '#e0d2b8';
  marbCtx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 16; r++) {
    const y = r * 32;
    marbCtx.fillStyle = r % 2 === 0 ? 'rgba(255,255,255,0.16)' : 'rgba(95,78,58,0.16)';
    marbCtx.fillRect(0, y, 512, 16);
    marbCtx.fillStyle = 'rgba(72, 58, 44, 0.28)';
    marbCtx.fillRect(0, y, 512, 2);
  }
  const marbleSteps = register(configureTexture(marbC, 4, 2, maxAnisotropy, true));

  // 6. Makrana Veined White Marble + Paired Slab Bump Map (Taj Mahal)
  const [wmC, wmCtx] = makeCanvas(512, 512);
  const [mBC, mBCtx] = makeCanvas(512, 512);
  wmCtx.fillStyle = '#f8f4ec';
  wmCtx.fillRect(0, 0, 512, 512);
  mBCtx.fillStyle = '#e2e2e2';
  mBCtx.fillRect(0, 0, 512, 512);

  wmCtx.strokeStyle = 'rgba(176, 166, 152, 0.28)';
  wmCtx.lineWidth = 2;
  for (let i = 0; i < 22; i++) {
    wmCtx.beginPath();
    const startY = (i * 37) % 512;
    wmCtx.moveTo(0, startY);
    wmCtx.bezierCurveTo(
      170,
      startY + ((i % 2 === 0 ? 1 : -1) * 28),
      340,
      startY - ((i % 3 === 0 ? 1 : -1) * 24),
      512,
      (startY + 34) % 512
    );
    wmCtx.stroke();
  }
  wmCtx.strokeStyle = 'rgba(154, 140, 124, 0.24)';
  wmCtx.lineWidth = 1.6;
  mBCtx.strokeStyle = '#686868';
  mBCtx.lineWidth = 2.5;
  for (let r = 0; r <= 8; r++) {
    const y = r * 64;
    wmCtx.beginPath();
    wmCtx.moveTo(0, y);
    wmCtx.lineTo(512, y);
    wmCtx.stroke();
    mBCtx.beginPath();
    mBCtx.moveTo(0, y);
    mBCtx.lineTo(512, y);
    mBCtx.stroke();
  }
  for (let c = 0; c <= 8; c++) {
    const x = c * 64;
    mBCtx.beginPath();
    mBCtx.moveTo(x, 0);
    mBCtx.lineTo(x, 512);
    mBCtx.stroke();
  }
  const whiteMarble = register(configureTexture(wmC, 2, 2, maxAnisotropy, true));
  const marbleBump = register(configureTexture(mBC, 2, 2, maxAnisotropy, false));

  // 7. Agra Red Sandstone (Taj Mahal Terrace & Corner Towers)
  const [rsC, rsCtx] = makeCanvas(512, 512);
  rsCtx.fillStyle = '#a44a3a';
  rsCtx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 10; r++) {
    const y = r * 51.2;
    const off = (r % 2) * 32;
    for (let c = -1; c < 9; c++) {
      const v = ((r * 19 + c * 31) % 20) - 10;
      rsCtx.fillStyle = `rgb(${166 + v}, ${74 + Math.floor(v * 0.6)}, ${58 + Math.floor(v * 0.5)})`;
      rsCtx.fillRect(c * 64 + off + 1.5, y + 1.5, 61, 48.2);
    }
  }
  rsCtx.strokeStyle = 'rgba(232, 208, 180, 0.24)';
  rsCtx.lineWidth = 1.5;
  for (let r = 0; r <= 10; r++) {
    rsCtx.beginPath();
    rsCtx.moveTo(0, r * 51.2);
    rsCtx.lineTo(512, r * 51.2);
    rsCtx.stroke();
  }
  const redSandstone = register(configureTexture(rsC, 3, 3, maxAnisotropy, true));

  // 8. Rich Compacted Earth, Dirt & Pebble Soil + Soil Bump Map
  const [dirtC, dirtCtx] = makeCanvas(512, 512);
  const [dirtBC, dirtBCtx] = makeCanvas(512, 512);
  dirtCtx.fillStyle = '#6c4f35';
  dirtCtx.fillRect(0, 0, 512, 512);
  dirtBCtx.fillStyle = '#808080';
  dirtBCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 72; i++) {
    const x = (i * 89) % 512;
    const y = (i * 149) % 512;
    const rad = 24 + (i % 36);
    const g = dirtCtx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(
      0,
      i % 2 === 0 ? 'rgba(92, 66, 42, 0.38)' : 'rgba(136, 104, 68, 0.3)'
    );
    g.addColorStop(1, 'rgba(108, 79, 53, 0)');
    dirtCtx.fillStyle = g;
    dirtCtx.beginPath();
    dirtCtx.arc(x, y, rad, 0, Math.PI * 2);
    dirtCtx.fill();

    const bg = dirtBCtx.createRadialGradient(x, y, 2, x, y, rad);
    bg.addColorStop(0, i % 2 === 0 ? 'rgba(210,210,210,0.4)' : 'rgba(55,55,55,0.4)');
    bg.addColorStop(1, 'rgba(128,128,128,0)');
    dirtBCtx.fillStyle = bg;
    dirtBCtx.beginPath();
    dirtBCtx.arc(x, y, rad, 0, Math.PI * 2);
    dirtBCtx.fill();
  }
  for (let i = 0; i < 7500; i++) {
    const x = (i * 97 + (i % 13) * 7) % 512;
    const y = (i * 193 + (i % 29) * 5) % 512;
    const size = i % 17 === 0 ? 3 : 2;
    dirtCtx.fillStyle =
      i % 5 === 0
        ? 'rgba(176, 146, 108, 0.3)'
        : i % 3 === 0
          ? 'rgba(54, 37, 22, 0.34)'
          : 'rgba(128, 92, 58, 0.24)';
    dirtCtx.fillRect(x, y, size, size);
    const bv = i % 4 === 0 ? 220 : 60;
    dirtBCtx.fillStyle = `rgba(${bv},${bv},${bv},0.35)`;
    dirtBCtx.fillRect(x, y, size, size);
  }
  const earthDirt = register(configureTexture(dirtC, 9, 9, maxAnisotropy, true));
  const earthBump = register(configureTexture(dirtBC, 9, 9, maxAnisotropy, false));

  // 9. Sunlit Garden Turf & Meadow Grass
  const [grC, grCtx] = makeCanvas(512, 512);
  grCtx.fillStyle = '#476f34';
  grCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 45; i++) {
    const x = (i * 113) % 512;
    const y = (i * 179) % 512;
    const rad = 28 + (i % 36);
    const g = grCtx.createRadialGradient(x, y, 4, x, y, rad);
    g.addColorStop(
      0,
      i % 2 === 0 ? 'rgba(94, 142, 62, 0.38)' : 'rgba(46, 80, 32, 0.34)'
    );
    g.addColorStop(1, 'rgba(71, 111, 52, 0)');
    grCtx.fillStyle = g;
    grCtx.beginPath();
    grCtx.arc(x, y, rad, 0, Math.PI * 2);
    grCtx.fill();
  }
  for (let i = 0; i < 6200; i++) {
    const x = (i * 67) % 512;
    const y = (i * 151 + (i % 23) * 9) % 512;
    grCtx.fillStyle =
      i % 2 === 0 ? 'rgba(118, 168, 78, 0.3)' : 'rgba(34, 60, 22, 0.28)';
    grCtx.fillRect(x, y, 2, 4);
  }
  const grass = register(configureTexture(grC, 7, 7, maxAnisotropy, true));

  // 10. Water Surface + Procedural Wave Normal Map (Linear Space)
  const [watC, watCtx] = makeCanvas(512, 512);
  watCtx.fillStyle = '#177da6';
  watCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 64; i++) {
    const x = (i * 97) % 512;
    const y = (i * 53) % 512;
    const g = watCtx.createRadialGradient(x, y, 4, x, y, 46);
    g.addColorStop(0, 'rgba(155, 238, 255, 0.36)');
    g.addColorStop(1, 'rgba(18, 112, 158, 0)');
    watCtx.fillStyle = g;
    watCtx.beginPath();
    watCtx.arc(x, y, 46, 0, Math.PI * 2);
    watCtx.fill();
  }
  const water = register(configureTexture(watC, 3, 3, maxAnisotropy, true));

  // Normal map for water wave facets
  const normSize = 256;
  const [wnC, wnCtx] = makeCanvas(normSize, normSize);
  const imgData = wnCtx.createImageData(normSize, normSize);
  const data = imgData.data;
  const TAU = Math.PI * 2;
  for (let y = 0; y < normSize; y++) {
    for (let x = 0; x < normSize; x++) {
      const u = (x / normSize) * TAU;
      const v = (y / normSize) * TAU;
      const dx =
        Math.cos(u * 4 + v * 2) * 0.45 +
        Math.cos(u * 7 - v * 5) * 0.28 +
        Math.cos(u * 11 + v * 9) * 0.16;
      const dy =
        Math.sin(v * 5 - u * 2) * 0.45 +
        Math.sin(v * 8 + u * 4) * 0.28 +
        Math.cos(v * 10 - u * 7) * 0.16;
      const nz = 1.85;
      const len = Math.hypot(dx, dy, nz);
      const idx = (y * normSize + x) * 4;
      data[idx] = Math.round(((dx / len) * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  wnCtx.putImageData(imgData, 0, 0);
  const waterNormal = register(configureTexture(wnC, 4, 4, maxAnisotropy, false));

  // 11. Soft Radial Contact Shadow Disc
  const [shC, shCtx] = makeCanvas(512, 512);
  shCtx.clearRect(0, 0, 512, 512);
  const grad = shCtx.createRadialGradient(256, 256, 40, 256, 256, 250);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.64)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.36)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 512, 512);
  const contactShadow = register(configureTexture(shC, 1, 1, 1, true));
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  return {
    travertine,
    stoneBump,
    warmStone,
    sand,
    sandBump,
    wood,
    woodBump,
    marbleSteps,
    whiteMarble,
    marbleBump,
    redSandstone,
    earthDirt,
    earthBump,
    grass,
    water,
    waterNormal,
    contactShadow,
    dispose: () => {
      textures.forEach((t) => t.dispose());
    },
  };
}
