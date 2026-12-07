import * as THREE from 'three';

export type SpitfireLiveryId = 'normandy-stripes' | 'bob-tls' | 'med-sand';

export const SPITFIRE_HIDDEN_NODE_NAMES = new Set([
  'exttipl',
  'exttipr',
  'exttip.l',
  'exttip.r',
  'lftipl',
  'lftipr',
  'lftip.l',
  'lftip.r',
  'aileronl001',
  'aileron.l.001',
  'wheel142l',
  'wheel14.2.l',
  'tailwheel1',
]);

function drawSpitfireInvasionStripes(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
) {
  // Subtle weathered operation Overlord D-Day bands preserving underlying rivets via compositing
  const drawBandGroup = (
    xStart: number,
    yStart: number,
    width: number,
    height: number,
    vertical: boolean
  ) => {
    const colors = ['#18191b', '#e6e5de', '#18191b', '#e6e5de', '#18191b'];
    ctx.save();
    ctx.globalAlpha = 0.88;
    const count = colors.length;
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = colors[i];
      if (vertical) {
        const sx = xStart + (i * width) / count;
        ctx.fillRect(sx, yStart, width / count + 0.5, height);
      } else {
        const sy = yStart + (i * height) / count;
        ctx.fillRect(xStart, sy, width, height / count + 0.5);
      }
    }
    ctx.restore();
  };

  // Upper left wing inner panel (inboard of roundel)
  drawBandGroup(w * 0.275, h * 0.012, w * 0.14, h * 0.228, true);
  // Upper right wing inner panel
  drawBandGroup(w * 0.585, h * 0.012, w * 0.14, h * 0.228, true);
  // Underside left & right wing inner panels
  drawBandGroup(w * 0.365, h * 0.24, w * 0.12, h * 0.175, true);
  drawBandGroup(w * 0.515, h * 0.24, w * 0.12, h * 0.175, true);
  // Rear fuselage bands ahead of Sky tail band (both profiles, clear of GZ code letter)
  drawBandGroup(w * 0.736, h * 0.576, w * 0.072, h * 0.17, true);
  drawBandGroup(w * 0.132, h * 0.77, w * 0.072, h * 0.148, true);
}

function patchSquadronCodeAndWeathering(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  codeLetter = 'B'
) {
  // Exact pixel regions measured from tex_0.png where FlightGear "?" placeholder sits:
  // Upper profile "?": x 0.699..0.727, y 0.651..0.715 (clean adjacent skin immediately at x +0.036)
  // Lower profile "?": x 0.435..0.463, y 0.826..0.888 (clean adjacent skin immediately at x +0.036)
  const patchGlyph = (
    x: number,
    y: number,
    boxW: number,
    boxH: number,
    sampleOffsetX: number,
    textX: number,
    textY: number
  ) => {
    ctx.save();
    ctx.drawImage(
      ctx.canvas,
      x + sampleOffsetX,
      y,
      boxW,
      boxH,
      x,
      y,
      boxW,
      boxH
    );
    ctx.fillStyle = '#bcc4c1';
    ctx.font = `700 ${Math.round(h * 0.072)}px "Arial Narrow", "Liberation Sans", sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.fillText(codeLetter, textX, textY);
    ctx.restore();
  };

  patchGlyph(
    w * 0.695,
    h * 0.646,
    w * 0.037,
    h * 0.074,
    w * 0.038,
    w * 0.696,
    h * 0.684
  );
  patchGlyph(
    w * 0.432,
    h * 0.821,
    w * 0.037,
    h * 0.074,
    w * 0.038,
    w * 0.434,
    h * 0.858
  );

  // Subtle Merlin exhaust soot streaks aft of cowl banks
  const sootLeft = ctx.createLinearGradient(w * 0.78, h * 0.68, w * 0.67, h * 0.69);
  sootLeft.addColorStop(0, 'rgba(24, 22, 20, 0.24)');
  sootLeft.addColorStop(1, 'rgba(24, 22, 20, 0)');
  ctx.fillStyle = sootLeft;
  ctx.fillRect(w * 0.65, h * 0.66, w * 0.15, h * 0.04);

  const sootRight = ctx.createLinearGradient(w * 0.68, h * 0.85, w * 0.56, h * 0.86);
  sootRight.addColorStop(0, 'rgba(24, 22, 20, 0.24)');
  sootRight.addColorStop(1, 'rgba(24, 22, 20, 0)');
  ctx.fillStyle = sootRight;
  ctx.fillRect(w * 0.55, h * 0.83, w * 0.15, h * 0.04);
}

export function createSpitfireSurfaceMaps(): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  // Base smooth painted aluminum skin + subtle sheet-metal roughness
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#9c9c9c'; // ~0.61 calibrated semi-matte wartime lacquer
  rCtx.fillRect(0, 0, size, size);

  let s = 1940;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  // Subtle stressed-skin panel shade & gloss variation per aircraft panel bay
  const step = 128;
  for (let gx = 0; gx < size; gx += step) {
    for (let gy = 0; gy < size; gy += step) {
      const bVal = 126 + Math.floor((rand() - 0.5) * 6);
      bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.fillRect(gx + 2, gy + 2, step - 4, step - 4);

      const rVal = 148 + Math.floor((rand() - 0.5) * 32);
      rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rCtx.fillRect(gx + 2, gy + 2, step - 4, step - 4);
    }
  }

  // Crisp recessed panel seam lines
  bCtx.strokeStyle = 'rgba(42, 42, 42, 0.72)';
  bCtx.lineWidth = 1.5;
  rCtx.strokeStyle = 'rgba(200, 200, 200, 0.55)';
  rCtx.lineWidth = 2.0;

  for (let i = 0; i <= size; i += step) {
    bCtx.beginPath();
    bCtx.moveTo(i, 0);
    bCtx.lineTo(i, size);
    bCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, i);
    bCtx.lineTo(size, i);
    bCtx.stroke();

    rCtx.beginPath();
    rCtx.moveTo(i, 0);
    rCtx.lineTo(i, size);
    rCtx.stroke();
    rCtx.beginPath();
    rCtx.moveTo(0, i);
    rCtx.lineTo(size, i);
    rCtx.stroke();
  }

  // Secondary sub-panel access hatches
  bCtx.strokeStyle = 'rgba(58, 58, 58, 0.5)';
  bCtx.lineWidth = 1;
  for (let i = 64; i < size; i += 128) {
    bCtx.beginPath();
    bCtx.moveTo(i, 0);
    bCtx.lineTo(i, size);
    bCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, i);
    bCtx.lineTo(size, i);
    bCtx.stroke();
  }

  // Subtle flush rivet rows flanking panel joints
  bCtx.fillStyle = 'rgba(155, 155, 155, 0.45)';
  for (let line = 0; line < size; line += 64) {
    for (let pos = 6; pos < size; pos += 10) {
      bCtx.fillRect(line + 4, pos, 1.5, 1.5);
      bCtx.fillRect(pos, line + 4, 1.5, 1.5);
    }
  }

  // Subtle weathered surface micro-grain
  for (let i = 0; i < 3200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    rCtx.fillStyle = rand() > 0.5 ? 'rgba(215,215,215,0.16)' : 'rgba(105,105,105,0.14)';
    rCtx.fillRect(x, y, 2, 2);
  }

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);

  return { bumpMap, roughnessMap };
}

export function buildSpitfireLiveryTexture(
  sourceTexture: THREE.Texture | null | undefined,
  schemeId: SpitfireLiveryId
): THREE.CanvasTexture | null {
  const img = sourceTexture?.image as CanvasImageSource & { width?: number; height?: number };
  if (!img || !img.width || !img.height) return null;

  // Work at 1024x1024 for snappy dynamic livery switching without blocking UI
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, size, size);

  if (schemeId === 'bob-tls' || schemeId === 'med-sand') {
    const imgData = ctx.getImageData(0, 0, size, size);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const satDiff = maxC - minC;
      const lum = (r * 0.3 + g * 0.59 + b * 0.11) / 255;

      // Preserve vivid RAF Roundels (blue/red), yellow wing leading stripes, and white codes
      if (satDiff > 32 && !(b >= r && b - r <= 26 && maxC < 145)) {
        continue;
      }

      if (schemeId === 'bob-tls') {
        // Ocean Grey -> Warm Dark Earth; Medium Sea Grey underside -> pale Sky Type S
        if (b >= r - 2 && b - r <= 28 && r >= 52 && r <= 122 && Math.abs(r - g) <= 22) {
          const factor = lum / 0.36;
          d[i] = Math.min(255, Math.round(98 * factor));
          d[i + 1] = Math.min(255, Math.round(78 * factor));
          d[i + 2] = Math.min(255, Math.round(52 * factor));
        } else if (lum > 0.5 && satDiff < 20) {
          const factor = lum / 0.62;
          d[i] = Math.min(255, Math.round(166 * factor));
          d[i + 1] = Math.min(255, Math.round(182 * factor));
          d[i + 2] = Math.min(255, Math.round(158 * factor));
        }
      } else if (schemeId === 'med-sand') {
        // Dark Green -> Dark Earth; Ocean Grey -> Middle Stone; Underside -> Azure Blue
        if (g >= r && r < 74 && b < 60 && lum < 0.32) {
          const factor = Math.max(0.45, lum / 0.21);
          d[i] = Math.min(255, Math.round(108 * factor));
          d[i + 1] = Math.min(255, Math.round(78 * factor));
          d[i + 2] = Math.min(255, Math.round(49 * factor));
        } else if (b >= r - 2 && b - r <= 28 && r >= 52 && r <= 122 && Math.abs(r - g) <= 22) {
          const factor = lum / 0.36;
          d[i] = Math.min(255, Math.round(186 * factor));
          d[i + 1] = Math.min(255, Math.round(148 * factor));
          d[i + 2] = Math.min(255, Math.round(88 * factor));
        } else if (lum > 0.5 && satDiff < 20) {
          const factor = lum / 0.62;
          d[i] = Math.min(255, Math.round(96 * factor));
          d[i + 1] = Math.min(255, Math.round(148 * factor));
          d[i + 2] = Math.min(255, Math.round(196 * factor));
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  patchSquadronCodeAndWeathering(
    ctx,
    size,
    size,
    schemeId === 'normandy-stripes' ? 'L' : schemeId === 'bob-tls' ? 'B' : 'M'
  );

  if (schemeId === 'normandy-stripes') {
    drawSpitfireInvasionStripes(ctx, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = sourceTexture?.flipY ?? false;
  tex.wrapS = sourceTexture?.wrapS ?? THREE.ClampToEdgeWrapping;
  tex.wrapT = sourceTexture?.wrapT ?? THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function buildSpitfireCockpitInteriorDetails(
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'spitfire_cockpit_detail';

  const cockpitGreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#4f624e', // Authentic RAF Interior Grey-Green BS.283
      roughness: 0.72,
      metalness: 0.24,
    })
  );
  const bakeliteSeatMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#4e271c', // Spitfire Mk IX Brown-Red Bakelite Seat
      roughness: 0.58,
      metalness: 0.08,
    })
  );
  const darkMetalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1f2326',
      roughness: 0.44,
      metalness: 0.62,
    })
  );
  const leatherMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2c1e16',
      roughness: 0.82,
      metalness: 0.04,
    })
  );
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#f59e0b',
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  // Pilot bucket seat pan & Bakelite backrest (centered directly inside cockpitdoor/canopyglass z=[0.13..0.63])
  const seatPan = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.04, 0.25)), bakeliteSeatMat);
  seatPan.position.set(0, 0.09, 0.28);
  seatPan.userData.componentId = 'cockpit';
  g.add(seatPan);

  const seatBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.25, 0.28, 0.032)), bakeliteSeatMat);
  seatBack.position.set(0, 0.22, 0.16);
  seatBack.rotation.x = 0.14;
  seatBack.userData.componentId = 'cockpit';
  g.add(seatBack);

  // Steel armour headplate & leather headrest pad
  const armourPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.17, 0.02)), cockpitGreenMat);
  armourPlate.position.set(0, 0.31, 0.135);
  armourPlate.rotation.x = 0.14;
  armourPlate.userData.componentId = 'cockpit';
  g.add(armourPlate);

  const headrest = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.052, 0.058, 0.07, 12)), leatherMat);
  headrest.rotation.x = Math.PI / 2;
  headrest.position.set(0, 0.36, 0.165);
  headrest.userData.componentId = 'cockpit';
  g.add(headrest);

  // Control stick & spade grip
  const stick = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.015, 0.24, 8)), darkMetalMat);
  stick.position.set(0, 0.16, 0.45);
  stick.rotation.x = -0.08;
  stick.userData.componentId = 'cockpit';
  g.add(stick);

  const grip = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.028, 0.007, 6, 14)), darkMetalMat);
  grip.position.set(0, 0.28, 0.44);
  grip.userData.componentId = 'cockpit';
  g.add(grip);

  // Instrument panel board & dial cluster
  const instBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.19, 0.03)), darkMetalMat);
  instBoard.position.set(0, 0.21, 0.64);
  instBoard.userData.componentId = 'cockpit';
  g.add(instBoard);

  // Reflector Gunsight pedestal & amber combiner lens inside armoured windscreen
  const sightBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.024, 0.08, 10)), darkMetalMat);
  sightBase.position.set(0, 0.31, 0.67);
  sightBase.userData.componentId = 'cockpit';
  g.add(sightBase);

  const sightGlass = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.065, 0.055)), glassMat);
  sightGlass.position.set(0, 0.36, 0.67);
  sightGlass.rotation.x = -Math.PI * 0.25;
  sightGlass.userData.componentId = 'cockpit';
  g.add(sightGlass);

  return g;
}

export function buildSculptedRotolFourBladeProp(
  radius: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'spitfire_rotol_blades';

  const cuffMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#5b6268',
      roughness: 0.32,
      metalness: 0.78,
    })
  );
  const bladeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1b1d20',
      roughness: 0.44,
      metalness: 0.22,
    })
  );
  const yellowTipMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#eab308',
      roughness: 0.48,
      metalness: 0.1,
    })
  );

  // Metallic spinner rear backplate disk sealing gap cleanly ahead of Merlin cowling
  const backplateGeo = trackGeo(new THREE.CylinderGeometry(0.238, 0.238, 0.022, 28));
  backplateGeo.rotateX(Math.PI / 2);
  const backplate = new THREE.Mesh(backplateGeo, cuffMat);
  backplate.position.z = -0.132;
  backplate.castShadow = true;
  g.add(backplate);

  // Tapered Rotol blade main body (from root collar r=0.19 up to 0.89*R)
  const rootStart = 0.17;
  const tipBreak = radius * 0.89;
  const maxW = 0.145;

  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-maxW * 0.16, rootStart);
  bodyShape.bezierCurveTo(
    -maxW * 0.52,
    rootStart + (tipBreak - rootStart) * 0.34,
    -maxW * 0.46,
    tipBreak - 0.14,
    -maxW * 0.31,
    tipBreak
  );
  bodyShape.lineTo(maxW * 0.31, tipBreak);
  bodyShape.bezierCurveTo(
    maxW * 0.48,
    tipBreak - 0.14,
    maxW * 0.5,
    rootStart + (tipBreak - rootStart) * 0.34,
    maxW * 0.16,
    rootStart
  );
  bodyShape.closePath();

  const bladeGeo = trackGeo(
    new THREE.ExtrudeGeometry(bodyShape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 2,
    })
  );
  bladeGeo.translate(0, 0, -0.009);

  // Seamless rounded yellow tip cap (matches blade contour instead of boxy rectangle)
  const tipEnd = radius * 0.99;
  const tipShape = new THREE.Shape();
  tipShape.moveTo(-maxW * 0.31, tipBreak - 0.002);
  tipShape.bezierCurveTo(-maxW * 0.26, tipEnd - 0.02, -maxW * 0.09, tipEnd, 0, tipEnd);
  tipShape.bezierCurveTo(maxW * 0.09, tipEnd, maxW * 0.26, tipEnd - 0.02, maxW * 0.31, tipBreak - 0.002);
  tipShape.closePath();

  const tipGeo = trackGeo(
    new THREE.ExtrudeGeometry(tipShape, {
      depth: 0.015,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    })
  );
  tipGeo.translate(0, 0, -0.0075);

  // Cylindrical aluminum blade-root pitch ferrule collar
  const cuffGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.044, 0.095, 12));

  for (let i = 0; i < 4; i++) {
    const holder = new THREE.Group();
    holder.rotation.z = (i * Math.PI) / 2;

    const cuff = new THREE.Mesh(cuffGeo, cuffMat);
    cuff.position.y = rootStart - 0.015;
    cuff.castShadow = true;
    cuff.userData.componentId = 'prophub';
    holder.add(cuff);

    const pitchGroup = new THREE.Group();
    pitchGroup.rotation.y = 0.38;

    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.castShadow = true;
    blade.receiveShadow = true;
    blade.userData.componentId = 'prophub';
    pitchGroup.add(blade);

    const tip = new THREE.Mesh(tipGeo, yellowTipMat);
    tip.castShadow = true;
    tip.userData.componentId = 'prophub';
    pitchGroup.add(tip);

    holder.add(pitchGroup);
    g.add(holder);
  }

  return g;
}

export interface SpitfireGroundAudit {
  restHeightY: number;
  restPitchDeg: number;
  leftWheelMinY: number;
  rightWheelMinY: number;
  tailWheelMinY: number;
  lowestNonWheelAirframeY: number;
  propTipMinY: number;
  isGroundedValid: boolean;
}
