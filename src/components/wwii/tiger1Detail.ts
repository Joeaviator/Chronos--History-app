import * as THREE from 'three';

export type TigerLiveryId =
  | 'dunkelgrau-1942'
  | 'tiger-131-tunisia'
  | 'tritone-1943'
  | 'winter-whitewash'
  | 'normandy-ambush'
  | 'mid-kursk-zimmerit';

export function tigerLiveryIdToIndex(schemeId: string): number {
  if (schemeId === 'tiger-131-tunisia') return 1;
  if (schemeId === 'tritone-1943') return 2;
  if (schemeId === 'winter-whitewash') return 3;
  if (schemeId === 'normandy-ambush') return 4;
  if (schemeId === 'mid-kursk-zimmerit') return 5;
  return 0;
}

export interface TigerShaderUniforms {
  uLiveryIndex: { value: number };
  uWeathering: { value: number };
  uDustTint: { value: THREE.Color };
  uVehicleInvMatrix: { value: THREE.Matrix4 };
}

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Generates high-resolution 1024x1024 rolled homogeneous armour (RHA) grain,
 * weld-bead stippling, recessed plate seams, and subtle scratch roughness maps.
 */
export function createTigerArmorSurfaceMaps(): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const rand = seededRand(1943131);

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

  rCtx.fillStyle = '#9a9a9a';
  rCtx.fillRect(0, 0, size, size);

  // Rolled steel grain & subtle factory plate patches
  const patch = 128;
  for (let gx = 0; gx < size; gx += patch) {
    for (let gy = 0; gy < size; gy += patch) {
      const bVal = 124 + Math.floor((rand() - 0.5) * 14);
      bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.fillRect(gx, gy, patch, patch);

      const rVal = 148 + Math.floor((rand() - 0.5) * 32);
      rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rCtx.fillRect(gx, gy, patch, patch);
    }
  }

  // Fine rolled-mill surface pitting & brush marks
  for (let i = 0; i < 8000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 4;
    const h = 1 + rand() * 2;
    bCtx.fillStyle = rand() > 0.45 ? 'rgba(215,215,215,0.07)' : 'rgba(42,42,42,0.08)';
    bCtx.fillRect(x, y, w, h);
  }

  // Interlocking armour weld-seam lines & bolt pits
  bCtx.strokeStyle = 'rgba(40,40,40,0.55)';
  bCtx.lineWidth = 2.2;
  rCtx.strokeStyle = 'rgba(225,225,225,0.38)';
  rCtx.lineWidth = 2.2;
  for (let i = 128; i < size; i += 128) {
    bCtx.beginPath();
    bCtx.moveTo(i, 0);
    bCtx.lineTo(i, size);
    bCtx.stroke();
    rCtx.beginPath();
    rCtx.moveTo(i, 0);
    rCtx.lineTo(i, size);
    rCtx.stroke();
  }

  // Vertical rain & grime streaks for realistic armour plate weathering
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 14 + rand() * 48;
    rCtx.fillStyle = `rgba(65,65,65,${0.09 + rand() * 0.14})`;
    rCtx.fillRect(x, y, 2, len);
  }

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 2);

  return { bumpMap, roughnessMap };
}

/**
 * Generates Tiger 131 turret side numeral canvas texture (used cleanly on Tiger 131 scheme)
 */
export function createTiger131DecalTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 128);

  // Historical Tiger 131 white-outlined brick-red tactical turret number
  ctx.font = '900 76px "Arial Narrow", "Impact", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#f2ece0';
  ctx.lineWidth = 10;
  ctx.strokeText('131', 128, 66);
  ctx.fillStyle = '#8b261d';
  ctx.fillText('131', 128, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Injects deterministic 3D camouflage patterns, Zimmerit ridge shading,
 * lower-hull road dust/mud gradient, and subtle bare-steel edge polish
 * onto standard PBR materials in tank-local coordinates.
 */
export function patchTigerArmorShader(
  mat: THREE.MeshStandardMaterial,
  uniforms: TigerShaderUniforms,
  role: 'armor' | 'barrel' | 'wheel' | 'track'
) {
  mat.customProgramCacheKey = () => `tiger1-pbr-${role}-v1`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uLiveryIndex = uniforms.uLiveryIndex;
    shader.uniforms.uWeathering = uniforms.uWeathering;
    shader.uniforms.uDustTint = uniforms.uDustTint;
    shader.uniforms.uVehicleInvMatrix = uniforms.uVehicleInvMatrix;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform mat4 uVehicleInvMatrix;
        varying vec3 vTankPos;
        varying vec3 vTankNormal;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 tWorldPos4 = modelMatrix * vec4(transformed, 1.0);
        vTankPos = (uVehicleInvMatrix * tWorldPos4).xyz;
        vTankNormal = normalize(mat3(uVehicleInvMatrix) * mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uLiveryIndex;
        uniform float uWeathering;
        uniform vec3 uDustTint;
        varying vec3 vTankPos;
        varying vec3 vTankNormal;

        float tHash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float tNoise(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(tHash(i + vec3(0,0,0)), tHash(i + vec3(1,0,0)), f.x),
                mix(tHash(i + vec3(0,1,0)), tHash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(tHash(i + vec3(0,0,1)), tHash(i + vec3(1,0,1)), f.x),
                mix(tHash(i + vec3(0,1,1)), tHash(i + vec3(1,1,1)), f.x), f.y), f.z
          );
        }

        float tFbm(vec3 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * tNoise(p);
            p = p * 2.03 + vec3(1.7, 3.1, 2.3);
            a *= 0.5;
          }
          return v;
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 p = vTankPos;
        float nMacro = tFbm(p * 0.95 + vec3(2.4, 0.7, 1.3));
        float nMid = tFbm(p * 2.6 + vec3(8.1, 4.2, 5.9));
        float nFine = tNoise(p * 11.5);
        int liv = int(uLiveryIndex + 0.5);

        // Historical RAL Linearized Palette (approximate sRGB->linear)
        vec3 colDunkelgrau = vec3(0.068, 0.074, 0.082); // RAL 7021 Anthracite Grey
        vec3 colDunkelgelb = vec3(0.365, 0.285, 0.135); // RAL 7028 Dark Yellow
        vec3 colOlivgruen  = vec3(0.082, 0.118, 0.056); // RAL 6003 Olive Green
        vec3 colRotbraun   = vec3(0.165, 0.064, 0.044); // RAL 8017 Red-Brown
        vec3 colGelbbraun  = vec3(0.285, 0.228, 0.105); // RAL 8000 Tunisia Yellow-Brown
        vec3 colGraugruen  = vec3(0.115, 0.125, 0.086); // RAL 7008 Tropical Grey-Green
        vec3 colWhitewash  = vec3(0.680, 0.675, 0.640); // Schlaemmkreide chalk whitewash

        vec3 baseCol = diffuseColor.rgb;

        if (${role === 'armor' || role === 'wheel' ? 'true' : 'false'}) {
          if (liv == 0) {
            // 0: Early-war RAL 7021 Dunkelgrau
            baseCol = colDunkelgrau * (0.88 + 0.24 * nMid);
          } else if (liv == 1) {
            // 1: Tiger 131 Tunisia (RAL 8000 Gelbbraun + soft RAL 7008 Graugrün)
            float band = smoothstep(0.49, 0.61, nMacro + 0.12 * sin(p.z * 1.4 + p.x * 1.1));
            baseCol = mix(colGelbbraun, colGraugruen, band * 0.85);
            baseCol *= (0.93 + 0.15 * nFine);
          } else if (liv == 2) {
            // 2: Standard 1943-44 Three-Colour Camouflage (Dunkelgelb + Olivgrün + Rotbraun)
            float bandG = smoothstep(0.48, 0.60, tFbm(p * 1.15 + vec3(0.5, 0.2, 4.1)));
            float bandB = smoothstep(0.54, 0.65, tFbm(p * 1.25 + vec3(6.2, 1.8, 2.0)));
            baseCol = mix(colDunkelgelb, colOlivgruen, bandG * 0.92);
            baseCol = mix(baseCol, colRotbraun, bandB * 0.86);
            baseCol *= (0.92 + 0.16 * nFine);
          } else if (liv == 3) {
            // 3: Eastern Front Winter Whitewash over Dunkelgrau/Dunkelgelb
            vec3 under = mix(colDunkelgrau, colDunkelgelb * 0.72, 0.35);
            float washMask = smoothstep(0.32, 0.64, nMacro * 0.72 + nMid * 0.38 - (1.0 - abs(vTankNormal.y)) * 0.08);
            // Worn off near gun barrel & lower fenders
            float wearEdge = smoothstep(0.6, 1.3, p.y) * (1.0 - smoothstep(1.8, 3.8, p.z) * 0.25);
            baseCol = mix(under, colWhitewash, clamp(washMask * wearEdge * 1.08, 0.0, 0.92));
          } else if (liv == 4) {
            // 4: Late-War 1944-45 Hinterhalt (Ambush) Camouflage with foliage dots
            float zG = step(0.52, tFbm(p * 1.35 + vec3(1.1, 2.4, 3.7)));
            float zB = step(0.58, tFbm(p * 1.45 + vec3(5.3, 0.9, 7.2)));
            baseCol = mix(colDunkelgelb, colOlivgruen, zG);
            baseCol = mix(baseCol, colRotbraun, zB);
            // Contrasting light/dark sun-dappled ambush dots
            float dotCell = tNoise(floor(p * 13.0) * 1.7 + 0.5);
            vec3 localCell = fract(p * 13.0) - 0.5;
            float dotMask = smoothstep(0.30, 0.22, length(localCell)) * step(0.76, dotCell);
            vec3 dotCol = (zG + zB) > 0.5 ? colDunkelgelb * 1.12 : colOlivgruen * 0.82;
            baseCol = mix(baseCol, dotCol, dotMask * 0.85);
          } else {
            // 5: Mid-Production Zimmerit Anti-Magnetic Paste + Dunkelgelb/Rotbraun
            float bandR = smoothstep(0.49, 0.62, tFbm(p * 1.15 + vec3(3.7, 1.4, 2.9)));
            baseCol = mix(colDunkelgelb, colRotbraun, bandR * 0.75);
            // Zimmerit vertical waffle/ridge texture on vertical hull & turret armour above tracks
            float vertFace = (1.0 - abs(vTankNormal.y)) * smoothstep(0.72, 1.0, p.y);
            float zimmRidge = 0.5 + 0.5 * sin((p.x + p.z) * 185.0);
            float zimmGrid = 0.5 + 0.5 * sin(p.y * 52.0);
            float zimmVal = mix(1.0, 0.84 + 0.24 * zimmRidge * (0.75 + 0.25 * zimmGrid), vertFace * 0.88);
            baseCol *= zimmVal;
          }
        } else if (${role === 'barrel' ? 'true' : 'false'}) {
          // Gun barrel inherits base livery coat on rear sleeve, dark heat-resistant grey-green primer forward
          vec3 barrelBase = liv == 0 ? colDunkelgrau : (liv == 1 ? colGelbbraun : colDunkelgelb);
          vec3 heatPrimer = vec3(0.085, 0.088, 0.082);
          float fwdMask = smoothstep(2.1, 3.6, p.z);
          baseCol = mix(barrelBase, heatPrimer, 0.45 + 0.42 * fwdMask);
          if (liv == 3) {
            baseCol = mix(baseCol, colWhitewash, 0.45 * (1.0 - fwdMask) * nMid);
          }
        } else if (${role === 'track' ? 'true' : 'false'}) {
          // Manganese steel links with polished silver-steel cleat/horn highlights & mud in recesses
          vec3 cleanSteel = vec3(0.075, 0.070, 0.065);
          vec3 polishSteel = vec3(0.24, 0.23, 0.22);
          float edgeWear = smoothstep(0.45, 0.82, nFine);
          baseCol = mix(cleanSteel, polishSteel, edgeWear * 0.48);
        }

        // Subtle crevice darkening near lower suspension & rear exhaust soot
        float lowerAO = mix(0.68, 1.0, smoothstep(0.08, 0.85, p.y));
        baseCol *= lowerAO;

        // Exhaust heat soot near rear bulkhead (-2.95 to -3.35 Z)
        float exhaustSoot = smoothstep(-2.85, -3.28, p.z) * smoothstep(0.6, 1.9, p.y) * (1.0 - smoothstep(0.65, 1.15, abs(p.x)));
        baseCol = mix(baseCol, vec3(0.03, 0.028, 0.026), exhaustSoot * 0.55);

        // Road dust & theatre mud accumulation along lower tracks, road wheels & lower glacis
        float dustHeight = smoothstep(1.38, 0.05, p.y);
        float dustNoise = 0.55 + 0.45 * nMid;
        float dustAmt = dustHeight * dustNoise * uWeathering * ${role === 'track' ? '0.62' : '0.46'};
        baseCol = mix(baseCol, uDustTint, clamp(dustAmt, 0.0, 0.65));

        diffuseColor.rgb = baseCol;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float envDustRough = smoothstep(1.25, 0.05, vTankPos.y) * uWeathering * 0.22;
        roughnessFactor = clamp(roughnessFactor + envDustRough, 0.18, 0.96);`
      );
  };
}

/**
 * Generates an offline-safe Tiger I Ausf. E side-profile SVG thumbnail matching each livery!
 */
export function buildTigerLiveryThumbSvg(
  schemeId: string,
  primaryHex: string,
  secondaryHex: string,
  accentHex: string
): string {
  const is131 = schemeId === 'tiger-131-tunisia';
  const isWinter = schemeId === 'winter-whitewash';
  const isAmbush = schemeId === 'normandy-ambush';
  const isZimmerit = schemeId === 'mid-kursk-zimmerit';
  const isGrey = schemeId === 'dunkelgrau-1942';

  const uid = schemeId.replace(/[^a-z0-9]/gi, '');
  const camoOverlay = isGrey
    ? ''
    : isWinter
      ? `<path d="M22 44 C48 40, 74 52, 108 42 C132 36, 152 48, 174 44 L174 68 L22 68 Z" fill="#f1efe9" fill-opacity="0.72"/>
         <path d="M58 18 L122 18 L128 38 L52 38 Z" fill="#f4f2ec" fill-opacity="0.68"/>`
      : `<path d="M25 46 C44 40, 56 58, 78 52 C98 46, 118 58, 140 44 L148 66 L24 66 Z" fill="${secondaryHex}" fill-opacity="0.88"/>
         <path d="M62 20 C76 16, 86 32, 104 26 C115 22, 122 30, 126 38 L56 38 Z" fill="${secondaryHex}" fill-opacity="0.88"/>
         ${!is131 ? `<path d="M90 48 C108 42, 124 58, 148 50 L170 46 L172 64 L88 64 Z" fill="${accentHex}" fill-opacity="0.78"/>` : ''}`;

  const ambushDots = isAmbush
    ? `<g fill="#d8c47a" opacity="0.9">
         <circle cx="48" cy="54" r="1.5"/><circle cx="72" cy="50" r="1.5"/><circle cx="96" cy="56" r="1.4"/>
         <circle cx="118" cy="49" r="1.5"/><circle cx="145" cy="53" r="1.5"/><circle cx="84" cy="29" r="1.4"/>
       </g>
       <g fill="#455136" opacity="0.9">
         <circle cx="36" cy="49" r="1.4"/><circle cx="62" cy="57" r="1.4"/><circle cx="106" cy="48" r="1.4"/>
         <circle cx="132" cy="56" r="1.5"/><circle cx="69" cy="28" r="1.4"/>
       </g>`
    : '';

  const zimmeritLines = isZimmerit
    ? `<g stroke="#29241a" stroke-opacity="0.28" stroke-width="1">
         <line x1="36" y1="44" x2="36" y2="62"/><line x1="44" y1="44" x2="44" y2="62"/><line x1="52" y1="44" x2="52" y2="62"/>
         <line x1="60" y1="44" x2="60" y2="62"/><line x1="68" y1="44" x2="68" y2="62"/><line x1="76" y1="44" x2="76" y2="62"/>
         <line x1="84" y1="44" x2="84" y2="62"/><line x1="92" y1="44" x2="92" y2="62"/><line x1="100" y1="44" x2="100" y2="62"/>
       </g>`
    : '';

  const turretMark = is131
    ? `<text x="88" y="32" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="10" fill="#8b261d" stroke="#f2ece0" stroke-width="1.2" paint-order="stroke">131</text>`
    : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 216 92">
  <defs>
    <linearGradient id="bg-${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#171b22"/>
      <stop offset="100%" stop-color="#0b0e13"/>
    </linearGradient>
    <clipPath id="hull-${uid}">
      <path d="M22 44 L168 44 L175 56 L170 67 L22 67 Z M54 20 L122 20 L128 38 L52 38 Z"/>
    </clipPath>
  </defs>
  <rect width="216" height="92" rx="8" fill="url(#bg-${uid})"/>
  <line x1="12" y1="79" x2="204" y2="79" stroke="#334155" stroke-width="1.5"/>

  <!-- Tracks & Running Gear -->
  <rect x="24" y="65" width="144" height="14" rx="6" fill="#27272a" stroke="#52525b" stroke-width="1.2"/>
  <g fill="${primaryHex}" stroke="#18181b" stroke-width="1">
    <circle cx="33" cy="70" r="5.5"/>
    <circle cx="48" cy="72" r="6"/><circle cx="62" cy="72" r="6"/><circle cx="76" cy="72" r="6"/><circle cx="90" cy="72" r="6"/>
    <circle cx="104" cy="72" r="6"/><circle cx="118" cy="72" r="6"/><circle cx="132" cy="72" r="6"/><circle cx="146" cy="72" r="6"/>
    <circle cx="159" cy="70" r="5"/>
  </g>
  <!-- Interleaved outer wheel caps -->
  <g fill="${primaryHex}" stroke="#09090b" stroke-width="0.9">
    <circle cx="55" cy="72" r="5.6"/><circle cx="83" cy="72" r="5.6"/><circle cx="111" cy="72" r="5.6"/><circle cx="139" cy="72" r="5.6"/>
  </g>

  <!-- Main Hull & Turret -->
  <g clip-path="url(#hull-${uid})">
    <rect x="18" y="16" width="166" height="58" fill="${primaryHex}"/>
    ${camoOverlay}
    ${ambushDots}
    ${zimmeritLines}
  </g>

  <!-- Hull & Turret Outlines + Details -->
  <path d="M22 44 L168 44 L175 56 L170 67 L22 67 Z" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1.1"/>
  <!-- Cupola & Rommelkiste -->
  <rect x="74" y="13" width="17" height="7" rx="1.5" fill="${primaryHex}" stroke="rgba(255,255,255,0.22)" stroke-width="0.9"/>
  <rect x="38" y="24" width="14" height="12" rx="1" fill="${primaryHex}" stroke="rgba(255,255,255,0.22)" stroke-width="0.9"/>
  <path d="M54 20 L122 20 L128 38 L52 38 Z" fill="none" stroke="rgba(255,255,255,0.26)" stroke-width="1.1"/>

  <!-- 8.8 cm KwK 36 L/56 Barrel & Double-Baffle Muzzle Brake -->
  <rect x="126" y="25" width="14" height="8" rx="1.5" fill="${primaryHex}" stroke="rgba(255,255,255,0.25)" stroke-width="0.9"/>
  <rect x="140" y="27.2" width="52" height="3.6" fill="#474742" stroke="#1f2937" stroke-width="0.6"/>
  <rect x="191" y="25.6" width="9" height="6.8" rx="1" fill="#3f3f3a" stroke="#18181b" stroke-width="0.7"/>
  ${turretMark}
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
