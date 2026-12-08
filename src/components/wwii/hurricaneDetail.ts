import * as THREE from 'three';

export type HurricaneLiveryId =
  | 'bob-303'
  | 'early-bef-1940'
  | 'daf-trop-1941'
  | 'sqn-242-bader';

export interface HurricaneLiveryUniform {
  value: number; // 0 = bob-303, 1 = early-bef-1940, 2 = daf-trop-1941, 3 = sqn-242-bader
}

export function hurricaneLiveryIdToIndex(schemeId: string): number {
  if (schemeId === 'early-bef-1940') return 1;
  if (schemeId === 'daf-trop-1941') return 2;
  if (schemeId === 'sqn-242-bader') return 3;
  return 0;
}

export function createHurricaneSurfaceMaps(): {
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

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  rCtx.fillStyle = '#686868';
  rCtx.fillRect(0, 0, size, size);

  let s = 1940;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  // Forward metal panel stress & surface roughness variation
  const step = 128;
  for (let gx = 0; gx < size; gx += step) {
    for (let gy = 0; gy < size; gy += step) {
      const bVal = 123 + Math.floor((rand() - 0.5) * 10);
      bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.fillRect(gx + 2, gy + 2, step - 4, step - 4);

      const rVal = 148 + Math.floor((rand() - 0.5) * 28);
      rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rCtx.fillRect(gx + 2, gy + 2, step - 4, step - 4);
    }
  }

  // Crisp metal panel seams & cowling access hatches
  bCtx.strokeStyle = 'rgba(26, 28, 30, 0.72)';
  bCtx.lineWidth = 1.4;
  for (let i = 0; i <= size; i += step) {
    bCtx.beginPath();
    bCtx.moveTo(i, 0);
    bCtx.lineTo(i, size);
    bCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, i);
    bCtx.lineTo(size, i);
    bCtx.stroke();
  }

  // Fine Irish-linen cross-weave grain
  bCtx.fillStyle = 'rgba(155, 158, 160, 0.12)';
  for (let y = 0; y < size; y += 6) {
    bCtx.fillRect(0, y, size, 1);
  }
  for (let x = 0; x < size; x += 6) {
    bCtx.fillRect(x, 0, 1, size);
  }

  // Flush rivet lines & Dzus fasteners
  bCtx.fillStyle = 'rgba(182, 185, 188, 0.42)';
  for (let line = 0; line < size; line += 64) {
    for (let pos = 4; pos < size; pos += 8) {
      bCtx.fillRect(line + 3, pos, 1.4, 1.4);
      bCtx.fillRect(pos, line + 3, 1.4, 1.4);
    }
  }

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(5, 5);

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(5, 5);

  return { bumpMap, roughnessMap };
}

/**
 * Generates a crisp 2048x1024 typography atlas of historically documented
 * Hawker Hurricane Mk I squadron codes and serial blocks across 4 horizontal bands:
 *   Band 0 (bob-303):        RF · E   | P3700 (No. 303 Polish Sqn, Sept 1940)
 *   Band 1 (early-bef-1940): JX · G   | L1676 (No. 1 Sqn AASF France, 1939-40)
 *   Band 2 (daf-trop-1941):  OS · A   | V7770 (No. 3 Sqn RAAF Libya, Early 1941)
 *   Band 3 (sqn-242-bader):  LE · D   | V7467 (No. 242 Canadian Sqn, Sept 1940)
 */
export function createHurricaneCodeDecalAtlas(): THREE.CanvasTexture {
  const w = 2048;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  const schemes: {
    sqn: string;
    ind: string;
    serial: string;
    codeColor: string;
  }[] = [
    { sqn: 'RF', ind: 'E', serial: 'P3700', codeColor: '#b7c9bb' }, // Sky Type S / Medium Sea Grey
    { sqn: 'JX', ind: 'G', serial: 'L1676', codeColor: '#9ca8ad' }, // Medium Sea Grey
    { sqn: 'OS', ind: 'A', serial: 'V7770', codeColor: '#b6c2c6' }, // Sky / Medium Sea Grey
    { sqn: 'LE', ind: 'D', serial: 'V7467', codeColor: '#b7c9bb' }, // Sky Type S
  ];

  const bandH = h / 4;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  schemes.forEach((sc, idx) => {
    const cy = idx * bandH + bandH * 0.5;

    // 2-letter squadron code (x: 0..768)
    ctx.font = 'bold 186px "Arial Narrow", "Helvetica Condensed", Arial, sans-serif';
    ctx.fillStyle = sc.codeColor;
    ctx.fillText(sc.sqn, 384, cy);

    // Individual aircraft code letter (x: 768..1280)
    ctx.fillText(sc.ind, 1024, cy);

    // 8-inch black RAF serial block (x: 1280..2048)
    ctx.font = 'bold 116px "Arial Narrow", Arial, sans-serif';
    ctx.fillStyle = '#14171a';
    ctx.fillText(sc.serial, 1664, cy);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Procedural high-contrast RAF Hawker Hurricane Mk I black-crackle instrument panel
 * replacing the low-res 1998 engineering line drawing inside hurricane.glb.
 */
export function createHurricaneInstrumentPanelTex(): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#191c20';
  ctx.fillRect(0, 0, size, size);

  // Subtle crackle lacquer texture
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let i = 0; i < 1200; i++) {
    ctx.fillRect((i * 73) % size, (i * 137) % size, 2, 2);
  }

  // Standard RAF Blind-Flying Six-Pack + Engine Dials
  const drawGauge = (gx: number, gy: number, r: number, needleAng: number, accent?: string) => {
    ctx.beginPath();
    ctx.arc(gx, gy, r + 4, 0, Math.PI * 2);
    ctx.fillStyle = '#383e45';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(gx, gy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#0c0e11';
    ctx.fill();

    // Tick marks
    ctx.strokeStyle = '#d8e0d5';
    ctx.lineWidth = 1.6;
    for (let t = 0; t < 12; t++) {
      const a = (t / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(gx + Math.cos(a) * (r - 6), gy + Math.sin(a) * (r - 6));
      ctx.lineTo(gx + Math.cos(a) * (r - 1.5), gy + Math.sin(a) * (r - 1.5));
      ctx.stroke();
    }
    if (accent) {
      ctx.beginPath();
      ctx.arc(gx, gy, r * 0.62, -0.7, 0.7);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
    // Luminous needle
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + Math.cos(needleAng) * (r - 5), gy + Math.sin(needleAng) * (r - 5));
    ctx.strokeStyle = '#e8f5c8';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(gx, gy, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#9aa3ad';
    ctx.fill();
  };

  // Top & middle blind-flying grid
  drawGauge(150, 170, 42, -1.9, '#38bdf8');
  drawGauge(256, 170, 46, -0.15, '#eab308');
  drawGauge(362, 170, 42, -2.5);
  drawGauge(150, 278, 42, 0.45);
  drawGauge(256, 278, 42, -1.57);
  drawGauge(362, 278, 42, 2.2, '#22c55e');

  // Engine Boost / Merlin RPM / Oil Pressure & Temps
  drawGauge(82, 224, 30, -0.8);
  drawGauge(430, 224, 30, -1.2);
  drawGauge(82, 326, 26, -2.1);
  drawGauge(430, 326, 26, 0.7);
  drawGauge(195, 382, 26, -1.0);
  drawGauge(317, 382, 26, -0.4);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

const HURRICANE_SHADER_COMMON = /* glsl */ `
  varying vec3 vHurrPos;
  varying vec3 vHurrNrm;
  uniform float uHurrLiveryMode;
  uniform sampler2D uHurrCodeAtlas;

  float hurrHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float hurrNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hurrHash(i + vec2(0.0, 0.0)), hurrHash(i + vec2(1.0, 0.0)), u.x),
      mix(hurrHash(i + vec2(0.0, 1.0)), hurrHash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  // Analytical crisp RAF Roundels (type 0=Type A, 1=Type A1 w/ yellow outer ring, 2=Type B)
  vec3 hurrRoundel(vec2 uv, float R, int rType, vec3 baseCol, inout float rFac, inout float mFac) {
    float d = length(uv) / R;
    if (d > 1.02) return baseCol;
    float edge = 0.024;
    vec3 col = baseCol;
    vec3 yellow = vec3(0.79, 0.60, 0.09);
    vec3 blue   = vec3(0.085, 0.17, 0.36);
    vec3 white  = vec3(0.86, 0.85, 0.80);
    vec3 red    = vec3(0.60, 0.13, 0.11);

    if (rType == 2) {
      col = mix(col, blue, 1.0 - smoothstep(1.0 - edge, 1.0 + edge, d));
      col = mix(col, red, 1.0 - smoothstep(0.39 - edge, 0.39 + edge, d));
    } else if (rType == 1) {
      col = mix(col, yellow, 1.0 - smoothstep(1.0 - edge, 1.0 + edge, d));
      col = mix(col, blue, 1.0 - smoothstep(0.81 - edge, 0.81 + edge, d));
      col = mix(col, white, 1.0 - smoothstep(0.50 - edge, 0.50 + edge, d));
      col = mix(col, red, 1.0 - smoothstep(0.21 - edge, 0.21 + edge, d));
    } else {
      col = mix(col, blue, 1.0 - smoothstep(1.0 - edge, 1.0 + edge, d));
      col = mix(col, white, 1.0 - smoothstep(0.61 - edge, 0.61 + edge, d));
      col = mix(col, red, 1.0 - smoothstep(0.22 - edge, 0.22 + edge, d));
    }
    float mask = 1.0 - smoothstep(1.0 - edge, 1.0 + edge, d);
    rFac = mix(rFac, 0.56, mask);
    mFac = mix(mFac, 0.04, mask);
    return col;
  }

  // Analytical RAF Fin Flash (Red forward +Z, White center, Blue aft -Z)
  vec3 hurrFinFlash(float zVal, float zMin, float zMax, float yVal, float yMin, float yMax, vec3 baseCol, inout float rFac, inout float mFac) {
    if (zVal < zMin || zVal > zMax || yVal < yMin || yVal > yMax) return baseCol;
    float t = (zVal - zMin) / (zMax - zMin); // 0 = aft (-Z), 1 = forward (+Z)
    vec3 red = vec3(0.60, 0.13, 0.11);
    vec3 white = vec3(0.86, 0.85, 0.80);
    vec3 blue = vec3(0.085, 0.17, 0.36);
    vec3 fCol = t < 0.333 ? blue : (t < 0.667 ? white : red);
    rFac = 0.62;
    mFac = 0.03;
    return fCol;
  }

  // Soft wavy RAF A/B pattern camouflage curves
  float hurrCamoMask(vec3 p) {
    float waveA = sin(p.z * 0.82 + p.x * 0.48 + 0.55) + 0.45 * cos(p.x * 1.15 - p.z * 0.52);
    float waveB = sin(p.z * 1.45 - p.x * 0.62 + 1.40) * 0.42;
    return smoothstep(-0.08, 0.08, waveA + waveB);
  }

  // Sample crisp Squadron Code / Individual Letter / Serial from the 4-band atlas
  vec4 hurrSampleAtlas(float bandIndex, vec2 boxUv) {
    if (boxUv.x < 0.0 || boxUv.x > 1.0 || boxUv.y < 0.0 || boxUv.y > 1.0) return vec4(0.0);
    // CanvasTexture row 0 (top) corresponds to v in [0.75, 1.0] in WebGL flipY=true UV space
    float vTop = 1.0 - bandIndex * 0.25;
    float vBot = vTop - 0.25;
    float v = mix(vBot, vTop, boxUv.y);
    return texture2D(uHurrCodeAtlas, vec2(boxUv.x, v));
  }

  void hurrComputeSurface(
    vec3 p,
    vec3 n,
    out vec3 outCol,
    out float outRough,
    out float outMetal
  ) {
    float absX = abs(p.x);
    bool onWing = absX > 0.42;
    bool isFuselage = absX < 0.44 && p.z > -4.05 && p.z < 3.56;
    bool isFabricBody = isFuselage && p.z < 0.16 && p.z > -3.45;
    bool isTailUnit = p.z <= -2.42 && absX < 1.40;
    bool isFabricCtrl = (isTailUnit && (p.z < -3.22 || abs(p.x) < 0.09)) || (onWing && absX > 2.65 && p.z < 1.05 && n.y > -0.2);

    // Coordinate-aligned panel / fabric rib grids
    float gridA = onWing ? p.x * 1.35 : p.z * 1.95;
    float gridB = onWing ? p.z * 2.05 : p.y * 2.60;
    vec2 cell = vec2(floor(gridA), floor(gridB));
    float panelRnd = hurrHash(cell);

    float fx = fract(gridA);
    float fy = fract(gridB);
    float seamDist = min(min(fx, 1.0 - fx), min(fy, 1.0 - fy));
    float seamLine = (isFabricBody || isFabricCtrl) ? 0.0 : (1.0 - smoothstep(0.008, 0.022, seamDist));

    float rivetEdge = (isFabricBody || isFabricCtrl) ? 0.0 : (1.0 - smoothstep(0.026, 0.045, abs(seamDist - 0.036)));
    float rivetSpacing = abs(sin((fx + fy) * 84.0)) > 0.72 ? 1.0 : 0.0;
    float rivetDot = rivetEdge * rivetSpacing;

    // Documented RAF color palette
    vec3 darkEarth   = vec3(0.32, 0.25, 0.17) * (0.94 + panelRnd * 0.10);
    vec3 darkGreen   = vec3(0.19, 0.24, 0.17) * (0.94 + panelRnd * 0.10);
    vec3 middleStone = vec3(0.61, 0.49, 0.27) * (0.94 + panelRnd * 0.10);
    vec3 skyTypeS    = vec3(0.62, 0.69, 0.62) * (0.96 + panelRnd * 0.06);
    vec3 azureBlue   = vec3(0.30, 0.46, 0.60) * (0.95 + panelRnd * 0.08);
    vec3 nightBlack  = vec3(0.065, 0.068, 0.074);
    vec3 underWhite  = vec3(0.84, 0.84, 0.81);

    float rFac = (isFabricBody || isFabricCtrl) ? (0.70 + panelRnd * 0.08) : (0.48 + panelRnd * 0.12);
    float mFac = (isFabricBody || isFabricCtrl) ? 0.02 : (0.16 + panelRnd * 0.08);

    float camo = hurrCamoMask(p);
    bool isUpperWing = onWing && n.y > -0.22;
    bool isTailFin = isFuselage && p.z < -2.42 && p.y > 0.28;
    bool isUpperFuselage = isTailFin || (isFuselage && p.y > -0.14);

    vec3 upperA = darkEarth;
    vec3 upperB = darkGreen;
    vec3 lowerCol = skyTypeS;

    if (uHurrLiveryMode > 0.5 && uHurrLiveryMode < 1.5) {
      // LIVERY 1: Early-War 1939-May 1940 RAF Battle of France (Night Port / White Starboard split undersides!)
      lowerCol = p.x >= 0.0 ? nightBlack : underWhite;
      if (absX < 0.015) lowerCol = mix(nightBlack, underWhite, 0.5);
    } else if (uHurrLiveryMode > 1.5 && uHurrLiveryMode < 2.5) {
      // LIVERY 2: North African Desert Air Force (Middle Stone / Dark Earth over Azure Blue)
      upperA = middleStone;
      upperB = darkEarth;
      lowerCol = azureBlue;
    }

    vec3 upperCamo = mix(upperA, upperB, camo);
    vec3 col = (isUpperWing || isUpperFuselage) ? upperCamo : lowerCol;

    // 1. Doped Irish-Linen Fabric Stringer Fluting on Rear Fuselage & Ribbed Control Surfaces
    if (isFabricBody && abs(n.x) > 0.25) {
      float bodyAng = atan(p.y - 0.16, absX);
      float stringerWave = cos(bodyAng * 22.0);
      float ridgeShade = stringerWave * 0.065;
      col *= (1.0 + ridgeShade);
      rFac = clamp(rFac - stringerWave * 0.035, 0.58, 0.84);
    }
    if (isFabricCtrl) {
      float ribAxis = (abs(p.x) < 0.12) ? p.y : p.x;
      float ribTape = 1.0 - smoothstep(0.06, 0.18, abs(fract(ribAxis * 7.5) - 0.5));
      col *= (1.0 - ribTape * 0.075);
    }

    // 2. Sky Type S Rear Fuselage Identification Band (Late-1940 RAF Battle of Britain standard)
    if ((uHurrLiveryMode < 0.5 || uHurrLiveryMode > 2.5) && isFuselage && p.z > -2.58 && p.z < -2.24 && p.y < 0.56) {
      col = skyTypeS;
      rFac = 0.68;
      mFac = 0.02;
    }

    // 3. Wing-Root Non-Slip Walkway Pad (Port Wing Root)
    if (p.x > 0.42 && p.x < 0.78 && n.y > 0.45 && p.z > 0.20 && p.z < 1.35) {
      col = vec3(0.06, 0.062, 0.066);
      rFac = 0.84;
      mFac = 0.04;
    }

    // 4. RAF Roundels & Vertical Fin Flashes
    // Upper Wings: Type B (Blue + Red)
    if (onWing && n.y > 0.35 && absX > 2.35 && absX < 4.10 && p.z > 0.45 && p.z < 2.15) {
      col = hurrRoundel(vec2(absX - 3.22, p.z - 1.26), 0.72, 2, col, rFac, mFac);
    }
    // Lower Wings: Type A (Early-War gets yellow-rimmed Type A1 on black port wing)
    if (onWing && n.y < -0.35 && absX > 2.35 && absX < 4.10 && p.z > 0.45 && p.z < 2.15) {
      int lwType = (uHurrLiveryMode > 0.5 && uHurrLiveryMode < 1.5 && p.x > 0.0) ? 1 : 0;
      col = hurrRoundel(vec2(absX - 3.22, p.z - 1.26), 0.62, lwType, col, rFac, mFac);
    }
    // Fuselage Flanks: Type A1 (Yellow, Blue, White, Red)
    if (isFuselage && abs(n.x) > 0.42 && p.z > -1.72 && p.z < -0.92 && p.y > -0.22 && p.y < 0.54) {
      float sideSign = p.x >= 0.0 ? 1.0 : -1.0;
      col = hurrRoundel(vec2((p.z + 1.32) * sideSign, p.y - 0.16), 0.33, 1, col, rFac, mFac);
    }
    // Vertical Fin Flash vs Early-War Full Rudder Stripes
    if (isFuselage && abs(n.x) > 0.45) {
      if (uHurrLiveryMode > 0.5 && uHurrLiveryMode < 1.5) {
        // 1939-May 1940: Tall Red/White/Blue stripes on Rudder
        col = hurrFinFlash(p.z, -3.96, -3.45, p.y, -0.14, 1.24, col, rFac, mFac);
      } else {
        // 1940-41: Rectangular Fin Flash on Vertical Fin
        col = hurrFinFlash(p.z, -3.32, -2.96, p.y, 0.44, 0.96, col, rFac, mFac);
      }
    }

    // 5. Historically Documented Squadron Codes & Serial Numbers (upright left-to-right on BOTH sides)
    if (isFuselage && abs(n.x) > 0.45 && p.y > -0.14 && p.y < 0.46) {
      float atlasBand = clamp(floor(uHurrLiveryMode + 0.5), 0.0, 3.0);
      bool onPort = p.x >= 0.0;

      // 2-Letter Squadron Code (Port: ahead of roundel; Starboard: aft of roundel?Wait: standard Port [SQN](O)[ID], Starboard [ID](O)[SQN])
      if (onPort) {
        // Port (+X): nose (+Z) is LEFT, tail (-Z) is RIGHT
        vec2 uvSqn = vec2((-0.34 - p.z) / 0.58 * 0.375, (p.y + 0.06) / 0.44);
        if (p.z < -0.34 && p.z > -0.92 && p.y > -0.06 && p.y < 0.38) {
          vec4 tx = hurrSampleAtlas(atlasBand, uvSqn);
          col = mix(col, tx.rgb, tx.a * 0.94);
        }
        vec2 uvInd = vec2(0.375 + (-1.70 - p.z) / 0.38 * 0.25, (p.y + 0.06) / 0.44);
        if (p.z < -1.70 && p.z > -2.08 && p.y > -0.06 && p.y < 0.38) {
          vec4 tx = hurrSampleAtlas(atlasBand, uvInd);
          col = mix(col, tx.rgb, tx.a * 0.94);
        }
        vec2 uvSer = vec2(0.625 + (-2.56 - p.z) / 0.52 * 0.375, (p.y + 0.10) / 0.24);
        if (p.z < -2.56 && p.z > -3.08 && p.y > -0.10 && p.y < 0.14) {
          vec4 tx = hurrSampleAtlas(atlasBand, uvSer);
          col = mix(col, tx.rgb, tx.a * 0.92);
        }
      } else {
        // Starboard (-X): tail (-Z) is LEFT, nose (+Z) is RIGHT
        vec2 uvInd = vec2(0.375 + (p.z + 2.08) / 0.38 * 0.25, (p.y + 0.06) / 0.44);
        if (p.z > -2.08 && p.z < -1.70 && p.y > -0.06 && p.y < 0.38) {
          vec4 tx = hurrSampleAtlas(atlasBand, uvInd);
          col = mix(col, tx.rgb, tx.a * 0.94);
        }
        vec2 uvSqn = vec2((p.z + 0.92) / 0.58 * 0.375, (p.y + 0.06) / 0.44);
        if (p.z > -0.92 && p.z < -0.34 && p.y > -0.06 && p.y < 0.38) {
          vec4 tx = hurrSampleAtlas(atlasBand, uvSqn);
          col = mix(col, tx.rgb, tx.a * 0.94);
        }
        vec2 uvSer = vec2(0.625 + (p.z + 3.08) / 0.52 * 0.375, (p.y + 0.10) / 0.24);
        if (p.z > -3.08 && p.z < -2.56 && p.y > -0.10 && p.y < 0.14) {
          vec4 tx = hurrSampleAtlas(atlasBand, uvSer);
          col = mix(col, tx.rgb, tx.a * 0.92);
        }
      }
    }

    // 6. Feathered Merlin Exhaust Soot Plumes (aft from exhausts z = 2.42 -> 0.55)
    if (isFuselage && absX > 0.24 && p.z > 0.55 && p.z < 2.44 && p.y > -0.08 && p.y < 0.46) {
      float aftDist = clamp((2.44 - p.z) / 1.89, 0.0, 1.0);
      float halfH = mix(0.09, 0.20, aftDist);
      float cy = 0.22 - aftDist * 0.06;
      float vert = 1.0 - smoothstep(halfH * 0.35, halfH, abs(p.y - cy));
      float soot = (1.0 - smoothstep(0.06, 1.0, aftDist)) * vert * 0.72;
      col = mix(col, vec3(0.045, 0.042, 0.038), soot);
      rFac = mix(rFac, 0.88, soot);
    }

    // 7. Subtle Merlin Oil Streak Along Forward Belly Fairing
    if (absX < 0.19 && n.y < -0.45 && p.z > 1.25 && p.z < 2.65) {
      float oil = (1.0 - smoothstep(0.04, 0.18, absX)) * (1.0 - smoothstep(0.0, 1.4, 2.65 - p.z)) * 0.48;
      col = mix(col, vec3(0.07, 0.065, 0.055), oil);
      rFac = mix(rFac, 0.26, oil);
    }

    // 8. Bare Duralumin Edge Chipping on Wing Leading Edges & Forward Cowling Fasteners
    if ((onWing && p.z > 1.72 && n.z > 0.38) || (isFuselage && p.z > 2.38 && abs(n.x) > 0.55)) {
      float chip = smoothstep(0.74, 0.89, hurrNoise(vec2(p.x * 16.0 + p.z * 14.0, p.y * 19.0)));
      col = mix(col, vec3(0.67, 0.70, 0.72), chip * 0.54);
      rFac = mix(rFac, 0.28, chip * 0.54);
      mFac = mix(mFac, 0.72, chip * 0.54);
    }

    // 9. Recessed metal panel seams & flush rivets (skipped on fabric aft fuselage)
    col = mix(col, col * 0.28, seamLine * 0.48);
    col = mix(col, col * 1.14 + vec3(0.02), rivetDot * 0.22);
    mFac = mix(mFac, 0.40, rivetDot * 0.22);

    outCol = col;
    outRough = clamp(rFac, 0.22, 0.90);
    outMetal = clamp(mFac, 0.02, 0.72);
  }
`;

export function createHurricaneAirframeSkinMaterial(
  origMat: THREE.Material | null,
  surfaceMaps: { bumpMap: THREE.Texture; roughnessMap: THREE.Texture },
  codeAtlasTex: THREE.Texture,
  liveryUniform: HurricaneLiveryUniform,
  isSoftwareGl: boolean,
  doubleSided = false
): THREE.MeshStandardMaterial {
  const std = origMat instanceof THREE.MeshStandardMaterial ? origMat : null;
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    bumpMap: surfaceMaps.bumpMap,
    bumpScale: isSoftwareGl ? 0.005 : 0.0085,
    roughnessMap: surfaceMaps.roughnessMap,
    roughness: 1.0,
    metalness: 1.0,
    envMapIntensity: 0.90,
    side: doubleSided ? THREE.DoubleSide : (std?.side ?? THREE.FrontSide),
  });

  mat.customProgramCacheKey = () => 'hurricane_skin_v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uHurrLiveryMode = liveryUniform;
    shader.uniforms.uHurrCodeAtlas = { value: codeAtlasTex };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vHurrPos;
         varying vec3 vHurrNrm;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vHurrPos = position;
         vHurrNrm = normal;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${HURRICANE_SHADER_COMMON}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec3 hurrCol;
         float hurrRough;
         float hurrMetal;
         hurrComputeSurface(vHurrPos, normalize(vHurrNrm), hurrCol, hurrRough, hurrMetal);
         diffuseColor.rgb = hurrCol;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         roughnessFactor = clamp(hurrRough, 0.22, 0.90);`
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
         metalnessFactor = hurrMetal;`
      );
  };

  mat.userData.baseOpacity = 1;
  return mat;
}

export function createHurricaneSpinnerMaterial(
  surfaceMaps: { bumpMap: THREE.Texture; roughnessMap: THREE.Texture },
  liveryUniform: HurricaneLiveryUniform
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    bumpMap: surfaceMaps.bumpMap,
    bumpScale: 0.003,
    roughnessMap: surfaceMaps.roughnessMap,
    roughness: 1.0,
    metalness: 1.0,
    envMapIntensity: 0.96,
  });

  mat.customProgramCacheKey = () => 'hurricane_spinner_v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uHurrLiveryMode = liveryUniform;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vHurrSpinPos;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vHurrSpinPos = position;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vHurrSpinPos;
         uniform float uHurrLiveryMode;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec3 sCol = vec3(0.08, 0.084, 0.09); // Night Black RAF Battle of Britain & Early 1940
         if (uHurrLiveryMode > 1.5 && uHurrLiveryMode < 2.5) {
           sCol = vec3(0.55, 0.15, 0.12); // Desert Air Force Dull Red spinner
         } else if (uHurrLiveryMode > 2.5) {
           sCol = vec3(0.60, 0.68, 0.60); // 242 Sqn Sky Type S spinner
         }
         if (vHurrSpinPos.z < 3.535) {
           sCol *= 0.55;
         }
         diffuseColor.rgb = sCol;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         roughnessFactor = 0.36;`
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
         metalnessFactor = 0.38;`
      );
  };

  mat.userData.baseOpacity = 1;
  return mat;
}

export function createHurricanePropBladeMaterial(): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.40,
    metalness: 0.34,
    envMapIntensity: 0.90,
  });

  mat.customProgramCacheKey = () => 'hurricane_prop_blades_v1';
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vHurrPropPos;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vHurrPropPos = position;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vHurrPropPos;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float radial = length(vec2(vHurrPropPos.x, vHurrPropPos.y - 0.168));
         vec3 bCol = vec3(0.075, 0.08, 0.086); // Satin black Rotol / de Havilland blades
         if (radial < 0.29) {
           bCol = vec3(0.46, 0.49, 0.52); // Brushed duralumin blade root ferrule
         } else if (radial > 1.24) {
           bCol = vec3(0.84, 0.64, 0.08); // Identification yellow tips
         }
         diffuseColor.rgb = bCol;`
      );
  };

  mat.userData.baseOpacity = 1;
  return mat;
}

/**
 * Builds Hawker Hurricane Mk I Merlin III exterior cooling/induction details,
 * toggleable Vokes desert tropical dust filter, ventral glycol radiator core,
 * 4 inboard .303 Browning wing guns (completing the 8-gun battery), wing pitot tube,
 * and cockpit spade-grip stick, Sutton harnesses, and Mk II reflector sight.
 */
export function buildHurricaneMerlinAndCockpitDetails(
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): { detailGroup: THREE.Group; vokesFilterGroup: THREE.Group } {
  const detailGroup = new THREE.Group();
  detailGroup.name = 'hurricaneMerlinAndCockpitGroup';

  const darkSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#22272c',
      roughness: 0.36,
      metalness: 0.82,
      envMapIntensity: 0.94,
    })
  );
  const alloyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#767e86',
      roughness: 0.34,
      metalness: 0.78,
      envMapIntensity: 1.0,
    })
  );
  const radiatorMatrixMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#46372b',
      roughness: 0.58,
      metalness: 0.62,
      envMapIntensity: 0.78,
    })
  );
  const desertFilterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#8f7443', // Middle Stone desert sand filter casing
      roughness: 0.58,
      metalness: 0.24,
      envMapIntensity: 0.78,
    })
  );
  const rafGreyGreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#5a6854',
      roughness: 0.66,
      metalness: 0.18,
    })
  );
  const harnessMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#8e846c',
      roughness: 0.86,
      metalness: 0.04,
    })
  );
  const sightGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#b0dce8',
      roughness: 0.08,
      metalness: 0.08,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    })
  );

  // 1. Merlin III Carburettor Intake Scoop (chin cowl z: 2.38..2.98, y: -0.45)
  const carbScoop = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.14, 0.08, 0.52)),
    alloyMat
  );
  carbScoop.position.set(0, -0.44, 2.74);
  carbScoop.name = 'hurricane_merlin_carb_intake';
  detailGroup.add(carbScoop);

  const carbGrill = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.11, 0.055, 0.03)),
    darkSteelMat
  );
  carbGrill.position.set(0, -0.44, 3.00);
  carbGrill.name = 'hurricane_merlin_carb_grill';
  detailGroup.add(carbGrill);

  // 2. Ventral Glycol Radiator Core Matrix & Exit Flap inside belly duct (z: 0.30..1.16, y: -0.73..-0.51)
  const radCore = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.46, 0.17, 0.26)),
    radiatorMatrixMat
  );
  radCore.position.set(0, -0.62, 0.96);
  radCore.name = 'hurricane_merlin_radiator_core';
  detailGroup.add(radCore);

  for (let i = -3; i <= 3; i++) {
    const fin = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.012, 0.175, 0.04)),
      darkSteelMat
    );
    fin.position.set(i * 0.062, -0.62, 1.09);
    fin.name = 'hurricane_merlin_radiator_vane';
    detailGroup.add(fin);
  }

  // 3. Toggleable Vokes Tropical Chin Dust Filter (shown ONLY on Desert Air Force scheme)
  const vokesFilterGroup = new THREE.Group();
  vokesFilterGroup.name = 'hurricane_vokes_filter_group';
  vokesFilterGroup.visible = false;

  const vokesBody = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.26, 0.18, 0.88)),
    desertFilterMat
  );
  vokesBody.position.set(0, -0.44, 2.86);
  vokesBody.name = 'hurricane_vokes_filter';
  vokesFilterGroup.add(vokesBody);

  const vokesNose = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.085, 0.11, 0.16, 12)),
    desertFilterMat
  );
  vokesNose.rotation.x = Math.PI / 2;
  vokesNose.position.set(0, -0.43, 3.34);
  vokesNose.name = 'hurricane_vokes_filter_nose';
  vokesFilterGroup.add(vokesNose);

  for (let l = 0; l < 5; l++) {
    const louver = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.22, 0.016, 0.03)),
      darkSteelMat
    );
    louver.position.set(0, -0.49 + l * 0.028, 3.41);
    louver.name = 'hurricane_vokes_filter_grille';
    vokesFilterGroup.add(louver);
  }
  detailGroup.add(vokesFilterGroup);

  // 4. Four Inboard .303 Browning Wing Machine Gun Barrels (completing 8-gun battery)
  const browningGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.014, 0.22, 10));
  for (const sx of [-1, 1]) {
    for (const bx of [2.06, 2.27]) {
      const barrel = new THREE.Mesh(browningGeo, darkSteelMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(sx * bx, -0.225, 2.13);
      barrel.name = 'hurricane_browning_gun_barrel';
      detailGroup.add(barrel);
    }
  }

  // Port Wing Pitot Probe
  const pitot = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.008, 0.011, 0.44, 8)),
    alloyMat
  );
  pitot.rotation.x = Math.PI / 2;
  pitot.position.set(3.64, -0.36, 1.98);
  pitot.name = 'hurricane_wing_pitot';
  detailGroup.add(pitot);

  // 5. Cockpit Interior: Spade-Grip Control Column, Mk II Reflector Sight & Sutton Harnesses
  const stickShaft = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.014, 0.016, 0.42, 10)),
    darkSteelMat
  );
  stickShaft.position.set(0, 0.21, 1.24);
  stickShaft.rotation.x = 0.08;
  stickShaft.name = 'hurricane_cockpit_stick';
  detailGroup.add(stickShaft);

  const spadeGrip = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.044, 0.011, 8, 18)),
    darkSteelMat
  );
  spadeGrip.position.set(0, 0.43, 1.26);
  spadeGrip.name = 'hurricane_cockpit_spade_grip';
  detailGroup.add(spadeGrip);

  const sightMount = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.055, 0.06, 0.095)),
    rafGreyGreenMat
  );
  sightMount.position.set(0, 0.64, 1.40);
  sightMount.name = 'hurricane_cockpit_gunsight';
  detailGroup.add(sightMount);

  const sightGlass = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.065, 0.062, 0.008)),
    sightGlassMat
  );
  sightGlass.position.set(0, 0.685, 1.385);
  sightGlass.rotation.x = -0.62;
  sightGlass.name = 'hurricane_cockpit_sight_glass';
  detailGroup.add(sightGlass);

  for (const hx of [-0.072, 0.072]) {
    const strap = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.036, 0.34, 0.016)),
      harnessMat
    );
    strap.position.set(hx, 0.31, 0.80);
    strap.rotation.x = -0.18;
    strap.name = 'hurricane_cockpit_harness';
    detailGroup.add(strap);
  }

  return { detailGroup, vokesFilterGroup };
}
