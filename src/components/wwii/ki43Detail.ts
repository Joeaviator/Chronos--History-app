import * as THREE from 'three';

export type Ki43LiveryId =
  | 'early-grey-1942'
  | 'late-green-23rd'
  | 'nmf-248th-1944'
  | 'burma-64th-hinoki'
  | 'burma-50th-anabuki';

export interface Ki43LiveryUniform {
  value: number;
}

export function ki43LiveryIdToIndex(schemeId: string): number {
  if (schemeId === 'late-green-23rd') return 1;
  if (schemeId === 'nmf-248th-1944') return 2;
  if (schemeId === 'burma-64th-hinoki') return 3;
  if (schemeId === 'burma-50th-anabuki') return 4;
  return 0;
}

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createKi43SurfaceMaps(): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const rand = seededRand(194302);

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

  rCtx.fillStyle = '#929292';
  rCtx.fillRect(0, 0, size, size);

  const step = 64;
  for (let gx = 0; gx < size; gx += step) {
    for (let gy = 0; gy < size; gy += step) {
      const shade = 122 + Math.floor((rand() - 0.5) * 14);
      bCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
      bCtx.fillRect(gx + 1, gy + 1, step - 2, step - 2);

      const rShade = 126 + Math.floor((rand() - 0.5) * 40);
      rCtx.fillStyle = `rgb(${rShade},${rShade},${rShade})`;
      rCtx.fillRect(gx + 1, gy + 1, step - 2, step - 2);
    }
  }

  // Fine aluminum skin grain
  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 5;
    bCtx.fillStyle = rand() > 0.5 ? 'rgba(210,210,210,0.06)' : 'rgba(50,50,50,0.06)';
    bCtx.fillRect(x, y, w, 1);
  }

  // Subtle vertical oil/rain weathering streaks
  for (let i = 0; i < 360; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 10 + rand() * 34;
    rCtx.fillStyle = `rgba(75,75,75,${0.08 + rand() * 0.14})`;
    rCtx.fillRect(x, y, 2, len);
  }

  // Recessed stressed-skin panel seams + double rivet rows
  bCtx.strokeStyle = 'rgba(34,34,34,0.68)';
  bCtx.lineWidth = 1.6;
  rCtx.strokeStyle = 'rgba(220,220,220,0.34)';
  rCtx.lineWidth = 1.6;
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

    for (let k = 6; k < size; k += 10) {
      bCtx.fillStyle = 'rgba(205,205,205,0.45)';
      bCtx.fillRect(i + 3, k, 1.3, 1.3);
      bCtx.fillRect(i - 4, k, 1.3, 1.3);
      bCtx.fillRect(k, i + 3, 1.3, 1.3);
      bCtx.fillRect(k, i - 4, 1.3, 1.3);
    }
  }

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);
  bumpMap.anisotropy = 8;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);
  roughnessMap.anisotropy = 8;

  return { bumpMap, roughnessMap };
}

export function createKi43InstrumentPanelTex(): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#1b1e21';
  ctx.fillRect(0, 0, size, size);

  // Subtle crinkle-finish black lacquer texture
  const rand = seededRand(432);
  for (let i = 0; i < 2400; i++) {
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.22)';
    ctx.fillRect(rand() * size, rand() * size, 2, 2);
  }

  const drawDial = (gx: number, gy: number, r: number, needleAng: number, accent?: string) => {
    ctx.beginPath();
    ctx.arc(gx, gy, r + 4, 0, Math.PI * 2);
    ctx.fillStyle = '#363b40';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(gx, gy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#090b0d';
    ctx.fill();

    ctx.strokeStyle = '#dbe2d4';
    ctx.lineWidth = 1.5;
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
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + Math.cos(needleAng) * (r - 5), gy + Math.sin(needleAng) * (r - 5));
    ctx.strokeStyle = '#ecf7ca';
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(gx, gy, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#9aa3ad';
    ctx.fill();
  };

  // JAAF Ki-43-II main flight & Ha-115 engine instrument grid
  drawDial(155, 165, 42, -1.8, '#38bdf8');
  drawDial(256, 165, 46, -0.1, '#eab308');
  drawDial(357, 165, 42, -2.4);
  drawDial(155, 275, 40, 0.4);
  drawDial(256, 275, 40, -1.55);
  drawDial(357, 275, 40, 2.1, '#22c55e');
  drawDial(82, 225, 28, -0.7);
  drawDial(430, 225, 28, -1.1);
  drawDial(195, 375, 26, -0.9);
  drawDial(317, 375, 26, -0.5);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

const KI43_SHADER_COMMON = /* glsl */ `
  varying vec3 vKiPos;
  varying vec3 vKiNrm;
  uniform float uKi43LiveryMode;

  float kiHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float kiNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(kiHash(i + vec2(0.0, 0.0)), kiHash(i + vec2(1.0, 0.0)), u.x),
      mix(kiHash(i + vec2(0.0, 1.0)), kiHash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float kiFbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * kiNoise(p);
      p = p * 2.07 + vec2(13.1, 7.7);
      a *= 0.5;
    }
    return v;
  }

  // Distance to line segment in 2D
  float kiSegDist(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a;
    vec2 ba = b - a;
    float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
    return length(pa - ba * h);
  }

  // Crisp Hinomaru rising sun insignia (optional white border)
  vec3 kiHinomaru(vec2 uv, float R, bool whiteRim, vec3 baseCol, inout float rFac, inout float mFac) {
    float d = length(uv) / R;
    if (d > 1.24) return baseCol;
    float edge = 0.025;
    vec3 hinomaruRed = vec3(0.42, 0.012, 0.014);
    vec3 offWhite = vec3(0.72, 0.70, 0.62);
    vec3 col = baseCol;
    float totalMask = 0.0;
    if (whiteRim) {
      float wMask = 1.0 - smoothstep(1.15 - edge, 1.15 + edge, d);
      col = mix(col, offWhite, wMask);
      totalMask = max(totalMask, wMask);
    }
    float rMask = 1.0 - smoothstep(1.0 - edge, 1.0 + edge, d);
    col = mix(col, hinomaruRed, rMask);
    totalMask = max(totalMask, rMask);
    rFac = mix(rFac, 0.46, totalMask);
    mFac = mix(mFac, 0.05, totalMask);
    return col;
  }

  void kiComputeSurface(
    vec3 p,
    vec3 n,
    out vec3 outCol,
    out float outRough,
    out float outMetal
  ) {
    float absX = abs(p.x);
    bool onWing = absX > 0.44;
    bool isFuselage = absX < 0.52 && p.z > -4.08 && p.z < 3.60;
    bool isTailFin = absX < 0.10 && p.z < -2.72 && p.y > 0.14;
    bool isHStab = !isTailFin && p.z < -2.55 && absX > 0.06 && absX < 1.70;
    bool isRudderOrCtrl = (p.z < -3.52 && absX < 0.10) || (isHStab && p.z < -3.12) || (onWing && absX > 2.60 && p.z < 1.22);

    // Coordinate-aligned aircraft panel grid & rivets
    float gridA = onWing ? p.x * 1.45 : p.z * 2.05;
    float gridB = onWing ? p.z * 2.20 : p.y * 2.95;
    vec2 cell = vec2(floor(gridA), floor(gridB));
    float panelRnd = kiHash(cell);
    float fx = fract(gridA);
    float fy = fract(gridB);
    float seamDist = min(min(fx, 1.0 - fx), min(fy, 1.0 - fy));
    float seamLine = 1.0 - smoothstep(0.007, 0.020, seamDist);
    float rivetEdge = 1.0 - smoothstep(0.024, 0.042, abs(seamDist - 0.036));
    float rivetDot = rivetEdge * (abs(sin((fx + fy) * 88.0)) > 0.72 ? 1.0 : 0.0);

    // Authentic JAAF color palette (calibrated in linear RGB space so sRGB tone-mapping renders rich, non-washed tones)
    vec3 hairyoku = vec3(0.185, 0.215, 0.140) * (0.94 + panelRnd * 0.10);      // Early JAAF Hairyokushoku Grey-Green
    vec3 jaafDarkGreen = vec3(0.032, 0.052, 0.022) * (0.93 + panelRnd * 0.12); // JAAF #7 Dark Olive-Green
    vec3 jaafUnderside = vec3(0.245, 0.280, 0.225) * (0.95 + panelRnd * 0.08); // Light Grey-Green underside
    vec3 nmfAlum = vec3(0.42, 0.46, 0.50) * (0.90 + panelRnd * 0.15);          // Bare Stressed Alclad Aluminum
    vec3 clothGrey = vec3(0.225, 0.245, 0.180);
    vec3 offWhite = vec3(0.72, 0.70, 0.62);
    vec3 iffYellow = vec3(0.68, 0.32, 0.008);
    vec3 sentaiRed = vec3(0.42, 0.012, 0.014);
    vec3 antiGlare = vec3(0.014, 0.015, 0.017);

    vec3 col = hairyoku;
    float rFac = 0.48 + panelRnd * 0.10;
    float mFac = 0.24 + panelRnd * 0.08;

    bool isGearDoor = absX > 1.40 && p.y < -0.25;
    bool isUpper = isGearDoor ? false : (onWing || isHStab ? (n.y > -0.18) : (isTailFin || p.y > -0.14));

    if (uKi43LiveryMode < 0.5) {
      // LIVERY 0: Early-war JAAF Hairyokushoku (Grey-Green overall, 59th Sentai 1942)
      col = hairyoku;
      if (isRudderOrCtrl && !isTailFin) col = mix(hairyoku, clothGrey, 0.5);
      rFac = 0.48 + panelRnd * 0.10;
      mFac = 0.22 + panelRnd * 0.08;
    } else if (uKi43LiveryMode < 1.5) {
      // LIVERY 1: Later-war JAAF Dark Green Upper / Grey-Green Lower (23rd Sentai Home Defense 1945)
      col = isUpper ? jaafDarkGreen : jaafUnderside;
      rFac = isUpper ? (0.50 + panelRnd * 0.12) : (0.44 + panelRnd * 0.10);
      mFac = isUpper ? (0.18 + panelRnd * 0.08) : (0.28 + panelRnd * 0.08);
    } else if (uKi43LiveryMode < 2.5) {
      // LIVERY 2: Bare Natural-Metal Finish (248th Sentai, New Guinea 1943-44)
      col = nmfAlum;
      rFac = 0.24 + panelRnd * 0.14;
      mFac = 0.78 + panelRnd * 0.12;
    } else if (uKi43LiveryMode < 3.5) {
      // LIVERY 3: 64th Sentai 3rd Chutai — Capt. Yohei Hinoki (Burma 1943: Dark Green over NMF)
      col = isUpper ? jaafDarkGreen : nmfAlum;
      rFac = isUpper ? (0.52 + panelRnd * 0.12) : (0.28 + panelRnd * 0.14);
      mFac = isUpper ? (0.18 + panelRnd * 0.08) : (0.74 + panelRnd * 0.12);
    } else {
      // LIVERY 4: 50th Sentai 3rd Chutai — MSgt. Satoshi Anabuki "Kimikaze" (Burma 1943: Field green mottle over NMF)
      float mottleNoise = kiFbm(vec2(p.z * 2.1 + p.x * 1.4, p.y * 2.6 - p.x * 1.1));
      float mottleMask = isUpper ? smoothstep(0.42, 0.62, mottleNoise) : 0.0;
      col = mix(nmfAlum, jaafDarkGreen * 1.05, mottleMask);
      rFac = mix(0.28 + panelRnd * 0.12, 0.56 + panelRnd * 0.10, mottleMask);
      mFac = mix(0.75 + panelRnd * 0.10, 0.14 + panelRnd * 0.06, mottleMask);
    }

    // Matte Black Anti-Glare Panel on upper nose ahead of windscreen (modes 0, 2)
    if ((uKi43LiveryMode < 0.5 || (uKi43LiveryMode > 1.5 && uKi43LiveryMode < 2.5)) &&
        isFuselage && p.z > 1.38 && p.z < 3.45 && p.y > 0.22 && absX < 0.26) {
      col = antiGlare;
      rFac = 0.72;
      mFac = 0.08;
    }

    // Yellow IFF Leading-Edge Wing Identification Strips (modes 1, 2, 3, 4)
    if (uKi43LiveryMode > 0.5 && onWing && absX > 0.68 && absX < 2.38 && n.z > 0.30) {
      float zLE = 2.15 - 0.074 * absX;
      if (p.z > zLE - 0.16) {
        col = iffYellow;
        rFac = 0.48;
        mFac = 0.08;
      }
    }

    // Port Wing-Root Non-Slip Crew Walkway Strip
    if (p.x > 0.42 && p.x < 0.72 && n.y > 0.45 && p.z > 0.35 && p.z < 1.55) {
      col = vec3(0.06, 0.065, 0.07);
      rFac = 0.85;
      mFac = 0.04;
    }

    // Home Defense "White Bandage" Bands (23rd Sentai Mode 1) & Burma White Combat Band (64th Sentai Mode 3)
    if (uKi43LiveryMode > 0.5 && uKi43LiveryMode < 1.5) {
      // 23rd Sentai Home Defense: crisp white fuselage & wing bandages
      if (isFuselage && !isTailFin && p.z > -1.72 && p.z < -1.36) {
        col = offWhite;
        rFac = 0.52;
        mFac = 0.04;
      }
      if (onWing && absX > 2.20 && absX < 2.50) {
        col = offWhite;
        rFac = 0.52;
        mFac = 0.04;
      }
    } else if (uKi43LiveryMode > 2.5 && uKi43LiveryMode < 3.5) {
      // 64th Sentai Burma Combat Band (Senchi Hiyoshiki) behind fuselage Hinomaru
      if (isFuselage && !isTailFin && p.z > -1.62 && p.z < -1.38) {
        col = offWhite;
        rFac = 0.55;
        mFac = 0.04;
      }
    }

    // Hinomaru National Insignia:
    // Upper & Lower Outer Wings (centered at |x| = 3.22, z = 1.48)
    if (onWing && abs(n.y) > 0.38 && absX > 2.40 && absX < 4.10 && p.z > 0.75 && p.z < 2.25) {
      bool rim = (uKi43LiveryMode > 0.5 && uKi43LiveryMode < 1.5) || (uKi43LiveryMode > 2.5 && uKi43LiveryMode < 3.5);
      col = kiHinomaru(vec2(absX - 3.22, p.z - 1.48), 0.60, rim, col, rFac, mFac);
    }
    // Fuselage Flank Hinomaru (centered at z = -0.88, y = 0.04)
    if (isFuselage && !isTailFin && abs(n.x) > 0.40 && p.z > -1.42 && p.z < -0.34 && p.y > -0.36 && p.y < 0.42) {
      bool rim = (uKi43LiveryMode > 0.5 && uKi43LiveryMode < 1.5) || (uKi43LiveryMode > 2.5 && uKi43LiveryMode < 3.5);
      float rSize = (uKi43LiveryMode > 3.5) ? 0.25 : 0.30; // 50th Sentai famously used smaller Hinomarus!
      col = kiHinomaru(vec2(p.z + 0.88, p.y - 0.04), rSize, rim, col, rFac, mFac);
    }

    // Documented Sentai Tail Markings (Zero Invented Insignia!)
    if (isTailFin && abs(n.x) > 0.35) {
      vec2 tp = vec2(p.z, p.y);
      if (uKi43LiveryMode < 0.5) {
        // 59th Sentai: twin slanted white-edged red tail stripes
        float d1 = kiSegDist(tp, vec2(-3.82, 0.92), vec2(-3.16, 0.58));
        float d2 = kiSegDist(tp, vec2(-3.84, 0.72), vec2(-3.14, 0.38));
        float lineMask = 1.0 - smoothstep(0.035, 0.052, min(d1, d2));
        col = mix(col, sentaiRed, lineMask);
      } else if (uKi43LiveryMode < 1.5) {
        // 23rd Sentai 2nd Chutai: stylized white chevron tail marking
        float d1 = kiSegDist(tp, vec2(-3.26, 0.96), vec2(-3.82, 0.72));
        float d2 = kiSegDist(tp, vec2(-3.82, 0.72), vec2(-3.26, 0.48));
        float mask = 1.0 - smoothstep(0.038, 0.055, min(d1, d2));
        col = mix(col, offWhite, mask);
      } else if (uKi43LiveryMode < 2.5) {
        // 248th Sentai: red stylized triple-sweep / reed-leaf bundle on fin
        float d1 = kiSegDist(tp, vec2(-3.25, 1.05), vec2(-3.76, 0.74));
        float d2 = kiSegDist(tp, vec2(-3.22, 0.86), vec2(-3.82, 0.62));
        float d3 = kiSegDist(tp, vec2(-3.20, 0.66), vec2(-3.86, 0.48));
        float mask = 1.0 - smoothstep(0.032, 0.048, min(d1, min(d2, d3)));
        col = mix(col, sentaiRed, mask);
      } else if (uKi43LiveryMode < 3.5) {
        // 64th Sentai 3rd Chutai (Capt. Yohei Hinoki): iconic downward diagonal white-bordered red arrow!
        float dShaft = kiSegDist(tp, vec2(-3.24, 1.08), vec2(-3.86, 0.46));
        float dHeadA = kiSegDist(tp, vec2(-3.86, 0.46), vec2(-3.66, 0.46));
        float dHeadB = kiSegDist(tp, vec2(-3.86, 0.46), vec2(-3.86, 0.66));
        float dAll = min(dShaft, min(dHeadA, dHeadB));
        float border = 1.0 - smoothstep(0.062, 0.078, dAll);
        float core = 1.0 - smoothstep(0.038, 0.052, dAll);
        col = mix(col, offWhite, border);
        col = mix(col, sentaiRed, core);
      } else {
        // 50th Sentai 3rd Chutai (MSgt. Satoshi Anabuki): crisp white lightning bolt across fin & rudder
        float dBoltA = kiSegDist(tp, vec2(-3.04, 0.34), vec2(-3.55, 0.76));
        float dBoltB = kiSegDist(tp, vec2(-3.55, 0.76), vec2(-3.40, 0.78));
        float dBoltC = kiSegDist(tp, vec2(-3.40, 0.78), vec2(-3.88, 1.16));
        float dBolt = min(dBoltA, min(dBoltB, dBoltC));
        float boltMask = 1.0 - smoothstep(0.042, 0.058, dBolt);
        col = mix(col, offWhite, boltMask);
      }
    }
    // 50th Sentai lightning bolt extension onto rear fuselage flank
    if (uKi43LiveryMode > 3.5 && isFuselage && !isTailFin && abs(n.x) > 0.35 && p.z > -3.10 && p.z < -1.95) {
      float dTailBolt = kiSegDist(vec2(p.z, p.y), vec2(-2.05, -0.08), vec2(-3.04, 0.34));
      float bMask = 1.0 - smoothstep(0.036, 0.052, dTailBolt);
      col = mix(col, offWhite, bMask);
    }

    // Feathered Ha-115 Exhaust Soot Plumes trailing behind staggered ejector stacks (z = 1.45 .. 2.48)
    if (isFuselage && absX > 0.24 && p.z > 1.35 && p.z < 2.48 && p.y > -0.34 && p.y < 0.08) {
      float aftDist = clamp((2.48 - p.z) / 1.13, 0.0, 1.0);
      float cy = -0.14 - aftDist * 0.05;
      float vert = 1.0 - smoothstep(0.06, 0.18, abs(p.y - cy));
      float soot = (1.0 - smoothstep(0.08, 1.0, aftDist)) * vert * 0.62;
      col = mix(col, vec3(0.05, 0.045, 0.04), soot);
      rFac = mix(rFac, 0.88, soot);
      mFac = mix(mFac, 0.05, soot);
    }

    // Subtle Bare Aluminum Edge Wear on Painted Camouflage Schemes (modes 1, 3, 4)
    if (uKi43LiveryMode > 0.5 && (uKi43LiveryMode < 1.5 || uKi43LiveryMode > 2.5)) {
      if ((onWing && n.z > 0.38 && absX > 0.72) || (isFuselage && p.z > 2.52 && abs(n.x) > 0.45)) {
        float chip = smoothstep(0.72, 0.88, kiNoise(vec2(p.x * 16.0 + p.z * 14.0, p.y * 20.0)));
        col = mix(col, vec3(0.70, 0.73, 0.76), chip * 0.58);
        rFac = mix(rFac, 0.26, chip * 0.58);
        mFac = mix(mFac, 0.78, chip * 0.58);
      }
    }

    // Fine Recessed Stressed-Skin Panel Lines & Flush Rivets
    col = mix(col, col * 0.34, seamLine * 0.44);
    col = mix(col, col * 1.12 + vec3(0.02), rivetDot * 0.24);
    mFac = mix(mFac, 0.46, rivetDot * 0.24);

    outCol = col;
    outRough = clamp(rFac, 0.20, 0.90);
    outMetal = clamp(mFac, 0.03, 0.90);
  }
`;

export function createKi43AirframeSkinMaterial(
  origMat: THREE.Material | null,
  surfaceMaps: { bumpMap: THREE.Texture; roughnessMap: THREE.Texture },
  liveryUniform: Ki43LiveryUniform,
  isSoftwareGl: boolean,
  doubleSided = false
): THREE.MeshStandardMaterial {
  const std = origMat instanceof THREE.MeshStandardMaterial ? origMat : null;
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    bumpMap: surfaceMaps.bumpMap,
    bumpScale: isSoftwareGl ? 0.005 : 0.008,
    roughnessMap: surfaceMaps.roughnessMap,
    roughness: 1.0,
    metalness: 1.0,
    envMapIntensity: 0.95,
    side: doubleSided ? THREE.DoubleSide : (std?.side ?? THREE.FrontSide),
  });

  mat.customProgramCacheKey = () => 'ki43_skin_v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uKi43LiveryMode = liveryUniform;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vKiPos;
         varying vec3 vKiNrm;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vKiPos = position;
         vKiNrm = normal;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${KI43_SHADER_COMMON}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec3 kiCol;
         float kiRough;
         float kiMetal;
         kiComputeSurface(vKiPos, normalize(vKiNrm), kiCol, kiRough, kiMetal);
         diffuseColor.rgb = kiCol;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         roughnessFactor = clamp(kiRough, 0.20, 0.90);`
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
         metalnessFactor = clamp(kiMetal, 0.03, 0.90);`
      );
  };
  mat.userData.baseOpacity = 1;
  return mat;
}

export function createKi43SpinnerMaterial(
  surfaceMaps: { bumpMap: THREE.Texture; roughnessMap: THREE.Texture },
  liveryUniform: Ki43LiveryUniform
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    bumpMap: surfaceMaps.bumpMap,
    bumpScale: 0.004,
    roughness: 1.0,
    metalness: 1.0,
    envMapIntensity: 1.05,
  });
  mat.customProgramCacheKey = () => 'ki43_spinner_v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uKi43LiveryMode = liveryUniform;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uKi43LiveryMode;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         if (uKi43LiveryMode > 0.5 && uKi43LiveryMode < 1.5) {
           diffuseColor.rgb = vec3(0.18, 0.14, 0.12); // Late-war dark prop-lacquer spinner
         } else {
           diffuseColor.rgb = vec3(0.68, 0.71, 0.74); // Brushed bare duralumin Ki-43 spinner
         }`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         roughnessFactor = (uKi43LiveryMode > 0.5 && uKi43LiveryMode < 1.5) ? 0.36 : 0.24;`
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
         metalnessFactor = (uKi43LiveryMode > 0.5 && uKi43LiveryMode < 1.5) ? 0.35 : 0.86;`
      );
  };
  mat.userData.baseOpacity = 1;
  return mat;
}

export function createKi43PropBladeMaterial(): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: '#2b201c', // Authentic Japanese Army Sumitomo propeller red-brown lacquer
    roughness: 0.38,
    metalness: 0.44,
    envMapIntensity: 0.9,
  });
  mat.userData.baseOpacity = 1;
  return mat;
}
