import * as THREE from 'three';

export interface ProceduralTextureSet {
  travertine: THREE.CanvasTexture;
  warmStone: THREE.CanvasTexture;
  sand: THREE.CanvasTexture;
  wood: THREE.CanvasTexture;
  marbleSteps: THREE.CanvasTexture;
  whiteMarble: THREE.CanvasTexture;
  redSandstone: THREE.CanvasTexture;
  earthDirt: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  water: THREE.CanvasTexture;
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
  if (isColorMap) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const textures: THREE.Texture[] = [];
  const register = (t: THREE.CanvasTexture): THREE.CanvasTexture => {
    textures.push(t);
    return t;
  };

  // 1. Roman Travertine Ashlar Masonry
  const [travC, travCtx] = makeCanvas(512, 512);
  travCtx.fillStyle = '#d7c3a0';
  travCtx.fillRect(0, 0, 512, 512);
  const rows = 8;
  const cols = 4;
  const rowH = 512 / rows;
  const colW = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 205 + ((r * 17 + c * 31) % 24) - 12;
      travCtx.fillStyle = `rgb(${shade + 12}, ${shade - 4}, ${shade - 32})`;
      travCtx.fillRect(c * colW + offset + 2, r * rowH + 2, colW - 4, rowH - 4);
      travCtx.fillStyle = 'rgba(110, 88, 60, 0.14)';
      for (let p = 0; p < 5; p++) {
        const px = c * colW + offset + ((p * 29 + r * 13) % (colW - 14)) + 6;
        const py = r * rowH + ((p * 19 + c * 23) % (rowH - 12)) + 5;
        travCtx.fillRect(px, py, 6, 2);
      }
    }
  }
  travCtx.strokeStyle = 'rgba(92, 74, 52, 0.35)';
  travCtx.lineWidth = 2;
  for (let r = 0; r <= rows; r++) {
    travCtx.beginPath();
    travCtx.moveTo(0, r * rowH);
    travCtx.lineTo(512, r * rowH);
    travCtx.stroke();
  }
  const travertine = register(configureTexture(travC, 2, 2, maxAnisotropy));

  // 2. Warm Tufa & Brick Core Stone
  const [warmC, warmCtx] = makeCanvas(512, 512);
  warmCtx.fillStyle = '#b49872';
  warmCtx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 12; r++) {
    const h = 512 / 12;
    const off = (r % 2) * 32;
    for (let c = -1; c < 9; c++) {
      const v = ((r * 23 + c * 41) % 20) - 10;
      warmCtx.fillStyle = `rgb(${176 + v}, ${148 + v}, ${112 + v})`;
      warmCtx.fillRect(c * 64 + off + 2, r * h + 2, 60, h - 4);
    }
  }
  const warmStone = register(configureTexture(warmC, 2, 2, maxAnisotropy));

  // 3. Arena Harena Sand
  const [sandC, sandCtx] = makeCanvas(512, 512);
  sandCtx.fillStyle = '#dcb97c';
  sandCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4200; i++) {
    const x = (i * 73) % 512;
    const y = (i * 137 + (i % 19) * 11) % 512;
    sandCtx.fillStyle =
      i % 3 === 0 ? 'rgba(255, 240, 200, 0.25)' : 'rgba(148, 108, 55, 0.22)';
    sandCtx.fillRect(x, y, 2, 2);
  }
  sandCtx.strokeStyle = 'rgba(160, 118, 62, 0.16)';
  sandCtx.lineWidth = 3;
  for (let rad = 36; rad < 250; rad += 38) {
    sandCtx.beginPath();
    sandCtx.arc(256, 256, rad, 0, Math.PI * 2);
    sandCtx.stroke();
  }
  const sand = register(configureTexture(sandC, 1, 1, maxAnisotropy));

  // 4. Timber Arena Deck Planks
  const [woodC, woodCtx] = makeCanvas(512, 512);
  woodCtx.fillStyle = '#734b2c';
  woodCtx.fillRect(0, 0, 512, 512);
  const plankCount = 16;
  const plankH = 512 / plankCount;
  for (let p = 0; p < plankCount; p++) {
    const delta = ((p * 17) % 20) - 10;
    woodCtx.fillStyle = `rgb(${112 + delta}, ${72 + Math.floor(delta * 0.7)}, ${42 + Math.floor(delta * 0.5)})`;
    woodCtx.fillRect(0, p * plankH + 1, 512, plankH - 2);
    woodCtx.fillStyle = 'rgba(42, 24, 12, 0.22)';
    woodCtx.fillRect(0, p * plankH, 512, 2);
  }
  const wood = register(configureTexture(woodC, 3, 3, maxAnisotropy));

  // 5. Stepped Marble Cavea Tiers
  const [marbC, marbCtx] = makeCanvas(512, 512);
  marbCtx.fillStyle = '#ddd0b8';
  marbCtx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 16; r++) {
    const y = r * 32;
    marbCtx.fillStyle = r % 2 === 0 ? 'rgba(255,255,255,0.14)' : 'rgba(95,78,58,0.16)';
    marbCtx.fillRect(0, y, 512, 16);
    marbCtx.fillStyle = 'rgba(72, 58, 44, 0.25)';
    marbCtx.fillRect(0, y, 512, 2);
  }
  const marbleSteps = register(configureTexture(marbC, 4, 2, maxAnisotropy));

  // 6. Makrana Veined White Marble (Taj Mahal)
  const [wmC, wmCtx] = makeCanvas(512, 512);
  wmCtx.fillStyle = '#f6f2ea';
  wmCtx.fillRect(0, 0, 512, 512);
  // Subtle marble veins
  wmCtx.strokeStyle = 'rgba(182, 174, 162, 0.26)';
  wmCtx.lineWidth = 2;
  for (let i = 0; i < 18; i++) {
    wmCtx.beginPath();
    const startY = (i * 41) % 512;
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
  // Faint Mughal marble slab seams
  wmCtx.strokeStyle = 'rgba(164, 152, 136, 0.22)';
  wmCtx.lineWidth = 1.5;
  for (let r = 0; r <= 8; r++) {
    const y = r * 64;
    wmCtx.beginPath();
    wmCtx.moveTo(0, y);
    wmCtx.lineTo(512, y);
    wmCtx.stroke();
  }
  const whiteMarble = register(configureTexture(wmC, 2, 2, maxAnisotropy));

  // 7. Agra Red Sandstone (Taj Mahal Terrace & Pavilions)
  const [rsC, rsCtx] = makeCanvas(512, 512);
  rsCtx.fillStyle = '#a34a3a';
  rsCtx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 10; r++) {
    const y = r * 51.2;
    const off = (r % 2) * 32;
    for (let c = -1; c < 9; c++) {
      const v = ((r * 19 + c * 31) % 18) - 9;
      rsCtx.fillStyle = `rgb(${164 + v}, ${74 + Math.floor(v * 0.6)}, ${58 + Math.floor(v * 0.5)})`;
      rsCtx.fillRect(c * 64 + off + 1.5, y + 1.5, 61, 48.2);
    }
  }
  rsCtx.strokeStyle = 'rgba(232, 208, 180, 0.22)';
  rsCtx.lineWidth = 1.5;
  for (let r = 0; r <= 10; r++) {
    rsCtx.beginPath();
    rsCtx.moveTo(0, r * 51.2);
    rsCtx.lineTo(512, r * 51.2);
    rsCtx.stroke();
  }
  const redSandstone = register(configureTexture(rsC, 3, 3, maxAnisotropy));

  // 8. Rich Compacted Earth, Dirt & Pebble Soil
  const [dirtC, dirtCtx] = makeCanvas(512, 512);
  dirtCtx.fillStyle = '#6d5036';
  dirtCtx.fillRect(0, 0, 512, 512);
  // Organic mottled soil patches
  for (let i = 0; i < 65; i++) {
    const x = (i * 89) % 512;
    const y = (i * 149) % 512;
    const rad = 24 + (i % 34);
    const g = dirtCtx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(
      0,
      i % 2 === 0 ? 'rgba(92, 66, 42, 0.36)' : 'rgba(134, 102, 68, 0.28)'
    );
    g.addColorStop(1, 'rgba(109, 80, 54, 0)');
    dirtCtx.fillStyle = g;
    dirtCtx.beginPath();
    dirtCtx.arc(x, y, rad, 0, Math.PI * 2);
    dirtCtx.fill();
  }
  // Fine grit, clay flecks & small stones
  for (let i = 0; i < 6500; i++) {
    const x = (i * 97 + (i % 13) * 7) % 512;
    const y = (i * 193 + (i % 29) * 5) % 512;
    const size = i % 17 === 0 ? 3 : 2;
    dirtCtx.fillStyle =
      i % 5 === 0
        ? 'rgba(176, 146, 108, 0.28)'
        : i % 3 === 0
          ? 'rgba(54, 37, 22, 0.32)'
          : 'rgba(128, 92, 58, 0.22)';
    dirtCtx.fillRect(x, y, size, size);
  }
  const earthDirt = register(configureTexture(dirtC, 8, 8, maxAnisotropy));

  // 9. Sunlit Garden Turf & Meadow Grass
  const [grC, grCtx] = makeCanvas(512, 512);
  grCtx.fillStyle = '#476f34';
  grCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) {
    const x = (i * 113) % 512;
    const y = (i * 179) % 512;
    const rad = 28 + (i % 36);
    const g = grCtx.createRadialGradient(x, y, 4, x, y, rad);
    g.addColorStop(
      0,
      i % 2 === 0 ? 'rgba(92, 138, 62, 0.35)' : 'rgba(48, 82, 34, 0.32)'
    );
    g.addColorStop(1, 'rgba(71, 111, 52, 0)');
    grCtx.fillStyle = g;
    grCtx.beginPath();
    grCtx.arc(x, y, rad, 0, Math.PI * 2);
    grCtx.fill();
  }
  for (let i = 0; i < 5200; i++) {
    const x = (i * 67) % 512;
    const y = (i * 151 + (i % 23) * 9) % 512;
    grCtx.fillStyle =
      i % 2 === 0 ? 'rgba(116, 164, 76, 0.28)' : 'rgba(36, 62, 24, 0.28)';
    grCtx.fillRect(x, y, 2, 4);
  }
  const grass = register(configureTexture(grC, 6, 6, maxAnisotropy));

  // 10. Roman Water & Mughal Reflecting Pool Surface
  const [watC, watCtx] = makeCanvas(512, 512);
  watCtx.fillStyle = '#1b8cb8';
  watCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 48; i++) {
    const x = (i * 97) % 512;
    const y = (i * 53) % 512;
    const g = watCtx.createRadialGradient(x, y, 4, x, y, 52);
    g.addColorStop(0, 'rgba(138, 232, 255, 0.36)');
    g.addColorStop(1, 'rgba(20, 120, 168, 0)');
    watCtx.fillStyle = g;
    watCtx.beginPath();
    watCtx.arc(x, y, 52, 0, Math.PI * 2);
    watCtx.fill();
  }
  const water = register(configureTexture(watC, 3, 3, maxAnisotropy));

  // 11. Soft Radial Contact Shadow Disc (for ground anchoring)
  const [shC, shCtx] = makeCanvas(512, 512);
  shCtx.clearRect(0, 0, 512, 512);
  const grad = shCtx.createRadialGradient(256, 256, 40, 256, 256, 250);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.35)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 512, 512);
  const contactShadow = register(configureTexture(shC, 1, 1, 1, true));
  contactShadow.wrapS = THREE.ClampToEdgeWrapping;
  contactShadow.wrapT = THREE.ClampToEdgeWrapping;

  return {
    travertine,
    warmStone,
    sand,
    wood,
    marbleSteps,
    whiteMarble,
    redSandstone,
    earthDirt,
    grass,
    water,
    contactShadow,
    dispose: () => {
      textures.forEach((t) => t.dispose());
    },
  };
}
