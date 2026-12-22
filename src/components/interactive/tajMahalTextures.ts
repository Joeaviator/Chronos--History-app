import * as THREE from 'three';

export interface TajMahalTextures {
  makranaMarble: THREE.CanvasTexture;
  makranaBump: THREE.CanvasTexture;
  makranaRoughness: THREE.CanvasTexture;
  pishtaqFacade: THREE.CanvasTexture;
  pishtaqBump: THREE.CanvasTexture;
  archInterior: THREE.CanvasTexture;
  jaliWindow: THREE.CanvasTexture;
  agraSandstone: THREE.CanvasTexture;
  agraSandstoneBump: THREE.CanvasTexture;
  chabutraPaving: THREE.CanvasTexture;
  charbaghGrass: THREE.CanvasTexture;
  grassBump: THREE.CanvasTexture;
  riverSand: THREE.CanvasTexture;
  waterNormal: THREE.CanvasTexture;
  marbleTrimInlay: THREE.CanvasTexture;
  domeBandInlay: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function configureTex(
  canvas: HTMLCanvasElement,
  repX: number,
  repY: number,
  maxAniso: number,
  isColor: boolean,
  clamp = false
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = clamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.anisotropy = Math.min(maxAniso || 4, 16);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Draws an ornamental pietra dura lotus/tulip arabesque spray matching the Taj Mahal's
 * famous spandrel inlays (carnelian red, lapis dark blue, jasper green/amber on cream marble).
 */
function drawPietraDuraFloralSpray(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  dirX: number,
  scale: number,
  rand: () => number
) {
  ctx.save();
  ctx.translate(x0, y0);
  ctx.scale(dirX * scale, scale);

  // Main scrolling vine stem (malachite/dark green-charcoal)
  ctx.strokeStyle = '#2d4034';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 200);
  ctx.bezierCurveTo(60, 140, 10, 60, 110, 18);
  ctx.bezierCurveTo(185, -14, 240, 48, 325, -4);
  ctx.stroke();

  // Secondary curling tendrils
  ctx.lineWidth = 2.8;
  const tendrils: Array<[number, number, number, number, number, number]> = [
    [68, 125, 140, 125, 172, 74],
    [128, 22, 160, -35, 228, -28],
    [220, 24, 250, 75, 295, 58],
    [35, 168, 95, 195, 130, 162],
  ];
  tendrils.forEach(([cx1, cy1, cx2, cy2, ex, ey]) => {
    ctx.beginPath();
    ctx.moveTo(cx1 - 24, cy1 + 10);
    ctx.bezierCurveTo(cx1, cy1, cx2, cy2, ex, ey);
    ctx.stroke();
  });

  // Carnelian-red & deep terracotta tulip/rosette blossoms
  const blossoms: Array<{ x: number; y: number; r: number; rot: number; kind: 'tulip' | 'rosette' }> = [
    { x: 112, y: 16, r: 19, rot: -0.55, kind: 'tulip' },
    { x: 176, y: 72, r: 14, rot: 0.4, kind: 'rosette' },
    { x: 230, y: -24, r: 17, rot: 0.25, kind: 'tulip' },
    { x: 325, y: -4, r: 21, rot: -0.2, kind: 'tulip' },
    { x: 130, y: 160, r: 13, rot: 0.7, kind: 'rosette' },
    { x: 294, y: 56, r: 15, rot: 1.0, kind: 'rosette' },
    { x: 48, y: 84, r: 13, rot: -0.8, kind: 'rosette' },
  ];

  blossoms.forEach((b) => {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.rot);
    if (b.kind === 'tulip') {
      // Three-petal Mughal carnelian lily/tulip
      ctx.fillStyle = rand() > 0.35 ? '#8f2920' : '#a83c2b';
      for (const a of [-0.42, 0, 0.42]) {
        ctx.save();
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(0, b.r * 0.45);
        ctx.quadraticCurveTo(-b.r * 0.42, -b.r * 0.3, 0, -b.r * 1.15);
        ctx.quadraticCurveTo(b.r * 0.42, -b.r * 0.3, 0, b.r * 0.45);
        ctx.fill();
        ctx.restore();
      }
      // Small saffron/yellow center highlight
      ctx.fillStyle = '#c9933b';
      ctx.beginPath();
      ctx.arc(0, 0, b.r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Six-petal star rosette
      const petals = 6;
      ctx.fillStyle = rand() > 0.4 ? '#7c241d' : '#1e3554';
      for (let p = 0; p < petals; p++) {
        ctx.save();
        ctx.rotate((p / petals) * Math.PI * 2);
        ctx.beginPath();
        ctx.ellipse(0, -b.r * 0.56, b.r * 0.26, b.r * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = '#d4a64c';
      ctx.beginPath();
      ctx.arc(0, 0, b.r * 0.26, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });

  // Lapis & malachite pointed leaves along stems
  const leaves: Array<[number, number, number, string]> = [
    [42, 152, -0.7, '#34523c'],
    [76, 98, 0.55, '#2b4a3a'],
    [146, 8, -1.1, '#1e3654'],
    [194, 42, 0.75, '#3b593d'],
    [262, 6, -0.55, '#2f4e3c'],
    [275, 42, 1.15, '#8c3b28'],
    [102, 148, -0.35, '#2e4c3a'],
  ];
  leaves.forEach(([lx, ly, rot, col]) => {
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(rot);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-8, -14, 0, -28);
    ctx.quadraticCurveTo(8, -14, 0, 0);
    ctx.fill();
    ctx.restore();
  });

  ctx.restore();
}

/**
 * Generates stylized vertical Thuluth-inspired calligraphic border strokes in inlaid black jasper
 * (respecting authentic visual rhythm seen on the Taj Mahal Pishtaq frame in image_d953488c.png).
 */
function drawCalligraphicBand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  length: number,
  thickness: number,
  vertical: boolean,
  seed: number
) {
  const rand = seededRand(seed);
  ctx.save();
  ctx.translate(x, y);
  if (vertical) {
    ctx.rotate(Math.PI / 2);
  }

  // Subtle recessed border frame
  ctx.fillStyle = '#ede6d8';
  ctx.fillRect(0, 0, length, thickness);
  ctx.strokeStyle = '#3b3228';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, length - 3, thickness - 3);
  ctx.strokeStyle = 'rgba(42,36,30,0.45)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(7, 7, length - 14, thickness - 14);

  // Flowing dark jasper strokes simulating monumental inlaid calligraphy
  ctx.strokeStyle = '#1f1d1a';
  ctx.lineCap = 'round';
  let cursor = 18;
  while (cursor < length - 20) {
    const seg = 14 + rand() * 32;
    const midY = thickness * (0.28 + rand() * 0.44);
    ctx.lineWidth = 2.6 + rand() * 2.2;

    // Horizontal cursive ligature
    ctx.beginPath();
    ctx.moveTo(cursor, midY);
    ctx.quadraticCurveTo(cursor + seg * 0.45, midY + (rand() - 0.5) * 18, cursor + seg, midY + (rand() - 0.5) * 10);
    ctx.stroke();

    // Tall vertical ascender (alif/lam rhythm)
    if (rand() > 0.28) {
      const ax = cursor + seg * (0.2 + rand() * 0.65);
      const topY = 12 + rand() * 14;
      ctx.lineWidth = 2.8 + rand() * 1.4;
      ctx.beginPath();
      ctx.moveTo(ax, topY);
      ctx.quadraticCurveTo(ax + (rand() - 0.5) * 6, (topY + midY) * 0.5, ax + (rand() - 0.5) * 4, Math.min(thickness - 13, midY + 14));
      ctx.stroke();
    }

    // Sub-curve descender bowl
    if (rand() > 0.48) {
      const bx = cursor + seg * 0.5;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(bx, thickness * 0.64, 7 + rand() * 6, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    }

    // Small diacritical dot / vowel tick
    if (rand() > 0.35) {
      ctx.fillStyle = '#24201c';
      const dx = cursor + rand() * seg;
      const dy = 14 + rand() * (thickness - 28);
      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-2.4, -2.4, 4.8, 4.8);
      ctx.restore();
    }

    cursor += seg * (0.55 + rand() * 0.45);
  }

  ctx.restore();
}

export function createTajMahalTextures(maxAnisotropy: number): TajMahalTextures {
  const created: THREE.Texture[] = [];
  const reg = (t: THREE.CanvasTexture) => {
    created.push(t);
    return t;
  };
  const rand = seededRand(16321653);

  // ------------------------------------------------------------------
  // 1. Makrana Veined White-Ivory Marble (Natural Ashlar Blocks!)
  // ------------------------------------------------------------------
  const [mC, mCtx] = makeCanvas(1024, 1024);
  const [mBC, mBCtx] = makeCanvas(1024, 1024);
  const [mRC, mRCtx] = makeCanvas(1024, 1024);

  mCtx.fillStyle = '#e7e0d3';
  mCtx.fillRect(0, 0, 1024, 1024);
  mBCtx.fillStyle = '#d4d4d4';
  mBCtx.fillRect(0, 0, 1024, 1024);
  mRCtx.fillStyle = '#707070';
  mRCtx.fillRect(0, 0, 1024, 1024);

  const rows = 12;
  const cols = 6;
  const rowH = 1024 / rows;
  const colW = 1024 / cols;

  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const bx = c * colW + off;
      const by = r * rowH;
      // Subtle ivory / warm beige / cool dove-grey tonal shift per marble block
      const tone = (rand() - 0.45) * 18;
      const warmth = (rand() - 0.5) * 10;
      const rr = Math.round(Math.min(242, Math.max(204, 229 + tone + warmth * 0.6)));
      const gg = Math.round(Math.min(238, Math.max(198, 223 + tone)));
      const bb = Math.round(Math.min(230, Math.max(185, 211 + tone - warmth * 0.7)));

      mCtx.fillStyle = `rgb(${rr},${gg},${bb})`;
      mCtx.fillRect(bx + 1.5, by + 1.5, colW - 3, rowH - 3);

      // Subtle mineral mottling inside each slab
      const slabGrad = mCtx.createLinearGradient(bx, by, bx + colW, by + rowH);
      slabGrad.addColorStop(0, `rgba(255,252,245,${0.04 + rand() * 0.08})`);
      slabGrad.addColorStop(1, `rgba(148,140,128,${0.04 + rand() * 0.1})`);
      mCtx.fillStyle = slabGrad;
      mCtx.fillRect(bx + 1.5, by + 1.5, colW - 3, rowH - 3);

      // Per-block roughness variation (soft satin stone, never plastic mirror!)
      const roughVal = Math.round(96 + rand() * 58); // 0.37 - 0.60
      mRCtx.fillStyle = `rgb(${roughVal},${roughVal},${roughVal})`;
      mRCtx.fillRect(bx + 1.5, by + 1.5, colW - 3, rowH - 3);

      // Fine diagonal veining unique to each slab
      const veinCount = 2 + Math.floor(rand() * 3);
      for (let v = 0; v < veinCount; v++) {
        mCtx.strokeStyle =
          rand() > 0.35
            ? `rgba(154,148,136,${0.09 + rand() * 0.12})`
            : `rgba(195,180,152,${0.08 + rand() * 0.1})`;
        mCtx.lineWidth = 1.0 + rand() * 2.2;
        mCtx.beginPath();
        const sx = bx + rand() * colW;
        const sy = by + rand() * rowH;
        mCtx.moveTo(sx, sy);
        mCtx.bezierCurveTo(
          bx + rand() * colW,
          by + rand() * rowH,
          bx + rand() * colW,
          by + rand() * rowH,
          bx + rand() * colW,
          by + rand() * rowH
        );
        mCtx.stroke();
      }

      // Soft mortar seam line
      mCtx.strokeStyle = 'rgba(130, 122, 108, 0.32)';
      mCtx.lineWidth = 1.8;
      mCtx.strokeRect(bx, by, colW, rowH);

      mBCtx.strokeStyle = '#5c5c5c';
      mBCtx.lineWidth = 2.6;
      mBCtx.strokeRect(bx, by, colW, rowH);

      mRCtx.strokeStyle = '#d2d2d2';
      mRCtx.lineWidth = 3.2;
      mRCtx.strokeRect(bx, by, colW, rowH);
    }
  }

  // Subtle vertical rainwater patina streaks (very faint, realistic Agra weathering)
  for (let s = 0; s < 90; s++) {
    const sx = rand() * 1024;
    const sy = rand() * 1024;
    const len = 45 + rand() * 160;
    const g = mCtx.createLinearGradient(sx, sy, sx, sy + len);
    g.addColorStop(0, 'rgba(128,120,104,0.08)');
    g.addColorStop(1, 'rgba(128,120,104,0)');
    mCtx.fillStyle = g;
    mCtx.fillRect(sx, sy, 2 + rand() * 4, len);
  }

  const makranaMarble = reg(configureTex(mC, 2, 2, maxAnisotropy, true));
  const makranaBump = reg(configureTex(mBC, 2, 2, maxAnisotropy, false));
  const makranaRoughness = reg(configureTex(mRC, 2, 2, maxAnisotropy, false));

  // ------------------------------------------------------------------
  // 2. Pishtaq Ornamental Calligraphic Frame & Pietra Dura Spandrels
  // ------------------------------------------------------------------
  const [pfC, pfCtx] = makeCanvas(1024, 1024);
  const [pbC, pbCtx] = makeCanvas(1024, 1024);

  // Base variegated marble slab canvas
  pfCtx.drawImage(mC, 0, 0);
  pbCtx.fillStyle = '#cfcfcf';
  pbCtx.fillRect(0, 0, 1024, 1024);

  // Subtle ivory border band enclosing the calligraphy
  const band = 112;
  // Top calligraphy band
  drawCalligraphicBand(pfCtx, 18, 18, 988, band, false, 101);
  // Left calligraphy band (vertical)
  drawCalligraphicBand(pfCtx, 18 + band, 18 + band, 874, band, true, 202);
  // Right calligraphy band (vertical)
  drawCalligraphicBand(pfCtx, 1006, 18 + band, 874, band, true, 303);

  // Inner carved border molding enclosing spandrel
  const spX = 148;
  const spY = 148;
  const spW = 728;
  const spH = 380;
  pfCtx.fillStyle = '#f1eadc';
  pfCtx.fillRect(spX, spY, spW, spH);
  pfCtx.strokeStyle = '#6f5c45';
  pfCtx.lineWidth = 6;
  pfCtx.strokeRect(spX, spY, spW, spH);
  pfCtx.strokeStyle = '#2d261f';
  pfCtx.lineWidth = 2;
  pfCtx.strokeRect(spX + 8, spY + 8, spW - 16, spH - 16);

  // Bump relief for outer molding
  pbCtx.strokeStyle = '#505050';
  pbCtx.lineWidth = 14;
  pbCtx.strokeRect(spX, spY, spW, spH);

  // Symmetrical Pietra Dura floral arabesque vines on spandrels
  drawPietraDuraFloralSpray(pfCtx, spX + 18, spY + 42, 1, 1.0, rand);
  drawPietraDuraFloralSpray(pfCtx, spX + spW - 18, spY + 42, -1, 1.0, rand);

  // Central lotus medallion above arch apex
  pfCtx.save();
  pfCtx.translate(512, spY + 44);
  pfCtx.strokeStyle = '#2b241c';
  pfCtx.lineWidth = 2.6;
  pfCtx.beginPath();
  pfCtx.arc(0, 0, 26, 0, Math.PI * 2);
  pfCtx.fillStyle = '#ede5d5';
  pfCtx.fill();
  pfCtx.stroke();
  pfCtx.fillStyle = '#8b261e';
  pfCtx.beginPath();
  pfCtx.moveTo(0, -20);
  ctxPetal(pfCtx, 0, 0, 18);
  pfCtx.fill();
  pfCtx.restore();

  // Clear transparent pointed arch cutout for front pishtaq face (so real 3D recessed arch shows cleanly behind!)
  pfCtx.save();
  pfCtx.globalCompositeOperation = 'destination-out';
  pfCtx.beginPath();
  pfCtx.moveTo(spX + 20, 1024);
  pfCtx.lineTo(spX + 20, 560);
  pfCtx.quadraticCurveTo(spX + 26, 360, 512, 232);
  pfCtx.quadraticCurveTo(spX + spW - 26, 360, spX + spW - 20, 560);
  pfCtx.lineTo(spX + spW - 20, 1024);
  pfCtx.closePath();
  pfCtx.fill();
  pfCtx.restore();

  // Subtle rope-mold outline right along the arch curve
  pfCtx.save();
  pfCtx.strokeStyle = '#998972';
  pfCtx.lineWidth = 10;
  pfCtx.beginPath();
  pfCtx.moveTo(spX + 20, 1024);
  pfCtx.lineTo(spX + 20, 560);
  pfCtx.quadraticCurveTo(spX + 26, 360, 512, 232);
  pfCtx.quadraticCurveTo(spX + spW - 26, 360, spX + spW - 20, 560);
  pfCtx.lineTo(spX + spW - 20, 1024);
  pfCtx.stroke();
  pfCtx.strokeStyle = '#53483a';
  pfCtx.lineWidth = 2.4;
  pfCtx.stroke();
  pfCtx.restore();

  const pishtaqFacade = reg(configureTex(pfC, 1, 1, maxAnisotropy, true, true));
  const pishtaqBump = reg(configureTex(pbC, 1, 1, maxAnisotropy, false, true));

  // ------------------------------------------------------------------
  // 3. Recessed Iwan Interior Marble & Blind Niche Panels (image_d953488c)
  // ------------------------------------------------------------------
  const [aiC, aiCtx] = makeCanvas(512, 512);
  aiCtx.drawImage(mC, 0, 0, 512, 512);
  // Subtle cool interior shadow wash
  const intGrad = aiCtx.createLinearGradient(0, 0, 0, 512);
  intGrad.addColorStop(0, 'rgba(62,64,66,0.28)');
  intGrad.addColorStop(0.55, 'rgba(130,130,126,0.08)');
  intGrad.addColorStop(1, 'rgba(92,88,80,0.18)');
  aiCtx.fillStyle = intGrad;
  aiCtx.fillRect(0, 0, 512, 512);

  // Subtle blind recessed niche arches along inner iwan wall
  for (let i = 0; i < 6; i++) {
    const nx = 18 + i * 80;
    const ny = 240;
    aiCtx.strokeStyle = 'rgba(104,96,84,0.45)';
    aiCtx.lineWidth = 2;
    aiCtx.beginPath();
    aiCtx.moveTo(nx, ny + 210);
    aiCtx.lineTo(nx, ny + 55);
    aiCtx.quadraticCurveTo(nx, ny + 8, nx + 32, ny);
    aiCtx.quadraticCurveTo(nx + 64, ny + 8, nx + 64, ny + 55);
    aiCtx.lineTo(nx + 64, ny + 210);
    aiCtx.stroke();
    aiCtx.fillStyle = 'rgba(110,104,94,0.12)';
    aiCtx.fill();
  }
  const archInterior = reg(configureTex(aiC, 1, 1, maxAnisotropy, true, true));

  // ------------------------------------------------------------------
  // 4. Pierced Marble Jali Lattice Window (Alpha, matches image_d953488c)
  // ------------------------------------------------------------------
  const [jwC, jwCtx] = makeCanvas(512, 512);
  jwCtx.clearRect(0, 0, 512, 512);
  // Soft shaded dark interior depth behind lattice
  jwCtx.fillStyle = '#323438';
  jwCtx.fillRect(0, 0, 512, 512);

  // Subtle stone frame dividers
  jwCtx.fillStyle = '#dfd8ca';
  const gridCols = 6;
  const gridRows = 8;
  for (let gx = 0; gx <= gridCols; gx++) {
    const x = gx * (512 / gridCols);
    jwCtx.fillRect(x - 6, 0, 12, 512);
  }
  for (let gy = 0; gy <= gridRows; gy++) {
    const y = gy * (512 / gridRows);
    jwCtx.fillRect(0, y - 6, 512, 12);
  }
  // Fine jali honeycomb cross-screen inside each pane
  jwCtx.strokeStyle = 'rgba(220,213,200,0.75)';
  jwCtx.lineWidth = 2.0;
  for (let gx = 0; gx < gridCols; gx++) {
    for (let gy = 0; gy < gridRows; gy++) {
      const px = gx * (512 / gridCols);
      const py = gy * (512 / gridRows);
      const pw = 512 / gridCols;
      const ph = 512 / gridRows;
      for (let d = 1; d < 4; d++) {
        jwCtx.beginPath();
        jwCtx.moveTo(px + (pw * d) / 4, py);
        jwCtx.lineTo(px + (pw * d) / 4, py + ph);
        jwCtx.moveTo(px, py + (ph * d) / 4);
        jwCtx.lineTo(px + pw, py + (ph * d) / 4);
        jwCtx.stroke();
      }
    }
  }
  const jaliWindow = reg(configureTex(jwC, 1, 1, maxAnisotropy, true, true));

  // ------------------------------------------------------------------
  // 5. Agra Red Sandstone with White Marble Inlay Bands
  // ------------------------------------------------------------------
  const [rsC, rsCtx] = makeCanvas(512, 512);
  const [rsBC, rsBCtx] = makeCanvas(512, 512);
  rsCtx.fillStyle = '#9f4b3c';
  rsCtx.fillRect(0, 0, 512, 512);
  rsBCtx.fillStyle = '#b4b4b4';
  rsBCtx.fillRect(0, 0, 512, 512);

  for (let r = 0; r < 10; r++) {
    const y = r * 51.2;
    const off = (r % 2) * 32;
    for (let c = -1; c < 9; c++) {
      const x = c * 64 + off;
      const delta = (rand() - 0.5) * 28;
      const rr = Math.round(158 + delta);
      const gg = Math.round(78 + delta * 0.55);
      const bb = Math.round(62 + delta * 0.45);
      rsCtx.fillStyle = `rgb(${rr},${gg},${bb})`;
      rsCtx.fillRect(x + 1.5, y + 1.5, 61, 48.2);
      // Fine sandstone grit
      for (let k = 0; k < 22; k++) {
        rsCtx.fillStyle = rand() > 0.5 ? 'rgba(218,162,132,0.12)' : 'rgba(84,34,26,0.14)';
        rsCtx.fillRect(x + rand() * 60, y + rand() * 48, 2.5, 2.5);
      }
      rsBCtx.strokeStyle = '#555555';
      rsBCtx.lineWidth = 2.2;
      rsBCtx.strokeRect(x, y, 64, 51.2);
    }
  }
  // Faint pale mortar joints
  rsCtx.strokeStyle = 'rgba(224,208,186,0.22)';
  rsCtx.lineWidth = 1.4;
  for (let r = 0; r <= 10; r++) {
    rsCtx.beginPath();
    rsCtx.moveTo(0, r * 51.2);
    rsCtx.lineTo(512, r * 51.2);
    rsCtx.stroke();
  }
  const agraSandstone = reg(configureTex(rsC, 3, 2, maxAnisotropy, true));
  const agraSandstoneBump = reg(configureTex(rsBC, 3, 2, maxAnisotropy, false));

  // ------------------------------------------------------------------
  // 6. Marble Chabutra Terrace Geometric Paving (Dark slate & Ivory)
  // ------------------------------------------------------------------
  const [cpC, cpCtx] = makeCanvas(512, 512);
  cpCtx.fillStyle = '#ddd6c7';
  cpCtx.fillRect(0, 0, 512, 512);
  const tile = 64;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const tx = c * tile;
      const ty = r * tile;
      const isAlt = (r + c) % 2 === 0;
      cpCtx.fillStyle = isAlt ? '#e7e0d2' : '#d2cab8';
      cpCtx.fillRect(tx + 2, ty + 2, tile - 4, tile - 4);
      cpCtx.strokeStyle = 'rgba(92,84,74,0.42)';
      cpCtx.lineWidth = 2;
      cpCtx.strokeRect(tx, ty, tile, tile);
      // Small diagonal diamond inlay at intersections
      cpCtx.fillStyle = 'rgba(72,66,58,0.34)';
      cpCtx.save();
      cpCtx.translate(tx, ty);
      cpCtx.rotate(Math.PI / 4);
      cpCtx.fillRect(-4, -4, 8, 8);
      cpCtx.restore();
    }
  }
  const chabutraPaving = reg(configureTex(cpC, 12, 12, maxAnisotropy, true));

  // ------------------------------------------------------------------
  // 7. Charbagh Carpet Lawn & Subtle Blade Texture
  // ------------------------------------------------------------------
  const [gC, gCtx] = makeCanvas(512, 512);
  const [gBC, gBCtx] = makeCanvas(512, 512);
  gCtx.fillStyle = '#47722c';
  gCtx.fillRect(0, 0, 512, 512);
  gBCtx.fillStyle = '#808080';
  gBCtx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 65; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const rad = 28 + rand() * 64;
    const g = gCtx.createRadialGradient(x, y, 4, x, y, rad);
    g.addColorStop(0, rand() > 0.45 ? 'rgba(96,142,50,0.34)' : 'rgba(52,84,32,0.3)');
    g.addColorStop(1, 'rgba(71,114,44,0)');
    gCtx.fillStyle = g;
    gCtx.beginPath();
    gCtx.arc(x, y, rad, 0, Math.PI * 2);
    gCtx.fill();
  }
  for (let i = 0; i < 6800; i++) {
    const bx = rand() * 512;
    const by = rand() * 512;
    const h = 3 + rand() * 6;
    gCtx.fillStyle =
      rand() > 0.45
        ? `rgba(${90 + Math.floor(rand() * 34)},${138 + Math.floor(rand() * 38)},${46 + Math.floor(rand() * 20)},0.5)`
        : 'rgba(38,66,24,0.45)';
    gCtx.fillRect(bx, by, 1.5, h);
    gBCtx.fillStyle = rand() > 0.5 ? '#9f9f9f' : '#656565';
    gBCtx.fillRect(bx, by, 1.5, h);
  }
  const charbaghGrass = reg(configureTex(gC, 6, 8, maxAnisotropy, true));
  const grassBump = reg(configureTex(gBC, 6, 8, maxAnisotropy, false));

  // ------------------------------------------------------------------
  // 8. Yamuna Riverbank Alluvial Sand & Silt
  // ------------------------------------------------------------------
  const [sC, sCtx] = makeCanvas(512, 512);
  sCtx.fillStyle = '#c4ab86';
  sCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3200; i++) {
    const sx = rand() * 512;
    const sy = rand() * 512;
    sCtx.fillStyle = rand() > 0.5 ? 'rgba(218,196,158,0.28)' : 'rgba(138,112,78,0.24)';
    sCtx.fillRect(sx, sy, 2 + rand() * 6, 1.5 + rand() * 3);
  }
  const riverSand = reg(configureTex(sC, 14, 14, maxAnisotropy, true));

  // ------------------------------------------------------------------
  // 9. Gentle Water Normal Map (Seamless Multi-Frequency Ripples)
  // ------------------------------------------------------------------
  const [wnC, wnCtx] = makeCanvas(256, 256);
  const img = wnCtx.createImageData(256, 256);
  for (let y = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++) {
      const u = (x / 256) * Math.PI * 2;
      const v = (y / 256) * Math.PI * 2;
      const dx =
        Math.cos(u * 2 + v * 1) * 0.35 +
        Math.cos(u * 5 - v * 3) * 0.25 +
        Math.sin(u * 9 + v * 7) * 0.14;
      const dy =
        Math.sin(u * 1 + v * 3) * 0.35 +
        Math.sin(u * 4 + v * 6) * 0.24 +
        Math.cos(u * 8 - v * 5) * 0.14;
      const idx = (y * 256 + x) * 4;
      img.data[idx] = Math.round(128 + dx * 48);
      img.data[idx + 1] = Math.round(128 + dy * 48);
      img.data[idx + 2] = 248;
      img.data[idx + 3] = 255;
    }
  }
  wnCtx.putImageData(img, 0, 0);
  const waterNormal = reg(configureTex(wnC, 4, 14, maxAnisotropy, false));

  // ------------------------------------------------------------------
  // 10. Subtle Pietra Dura Parapet / Minaret Chevron Inlay Band
  // ------------------------------------------------------------------
  const [tiC, tiCtx] = makeCanvas(512, 128);
  tiCtx.fillStyle = '#ece5d6';
  tiCtx.fillRect(0, 0, 512, 128);
  tiCtx.fillStyle = '#2d2823';
  tiCtx.fillRect(0, 14, 512, 8);
  tiCtx.fillRect(0, 106, 512, 8);
  for (let i = 0; i < 16; i++) {
    const cx = i * 32 + 16;
    tiCtx.strokeStyle = '#363029';
    tiCtx.lineWidth = 2.5;
    tiCtx.beginPath();
    tiCtx.moveTo(cx - 12, 64);
    tiCtx.lineTo(cx, 36);
    tiCtx.lineTo(cx + 12, 64);
    tiCtx.lineTo(cx, 92);
    tiCtx.closePath();
    tiCtx.stroke();
    tiCtx.fillStyle = i % 2 === 0 ? '#8c3124' : '#314b3c';
    tiCtx.beginPath();
    tiCtx.arc(cx, 64, 7, 0, Math.PI * 2);
    tiCtx.fill();
  }
  const marbleTrimInlay = reg(configureTex(tiC, 6, 1, maxAnisotropy, true));

  // ------------------------------------------------------------------
  // 11. Drum Chevron Band Inlay (subtle dark-and-ivory zigzag under dome)
  // ------------------------------------------------------------------
  const [dbC, dbCtx] = makeCanvas(512, 96);
  dbCtx.fillStyle = '#e7dfd0';
  dbCtx.fillRect(0, 0, 512, 96);
  dbCtx.fillStyle = '#2a2621';
  dbCtx.fillRect(0, 6, 512, 5);
  dbCtx.fillRect(0, 85, 512, 5);
  dbCtx.strokeStyle = '#332e27';
  dbCtx.lineWidth = 4;
  dbCtx.beginPath();
  for (let x = 0; x <= 512; x += 32) {
    if (x === 0) dbCtx.moveTo(x, 66);
    else dbCtx.lineTo(x, (x / 32) % 2 === 0 ? 66 : 30);
  }
  dbCtx.stroke();
  // Subtle red/gold floral dots between zigzags
  for (let x = 16; x < 512; x += 32) {
    dbCtx.fillStyle = (x / 32) % 2 === 0 ? '#7e3024' : '#3f4f3c';
    dbCtx.beginPath();
    dbCtx.arc(x, 48, 5, 0, Math.PI * 2);
    dbCtx.fill();
  }
  const domeBandInlay = reg(configureTex(dbC, 6, 1, maxAnisotropy, true));

  return {
    makranaMarble,
    makranaBump,
    makranaRoughness,
    pishtaqFacade,
    pishtaqBump,
    archInterior,
    jaliWindow,
    agraSandstone,
    agraSandstoneBump,
    chabutraPaving,
    charbaghGrass,
    grassBump,
    riverSand,
    waterNormal,
    marbleTrimInlay,
    domeBandInlay,
    dispose: () => {
      created.forEach((t) => t.dispose());
    },
  };
}

function ctxPetal(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.moveTo(cx, cy + r * 0.4);
  ctx.quadraticCurveTo(cx - r * 0.7, cy, cx, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.7, cy, cx, cy + r * 0.4);
}
