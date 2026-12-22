import * as THREE from 'three';

export type Is2LiveryId =
  | 'soviet-4bo-green'
  | 'winter-whitewash'
  | 'late-war-camo'
  | 'berlin-1945'
  | 'guards-432-berlin'
  | 'postwar-service';

export function is2LiveryIdToIndex(schemeId: string): number {
  if (schemeId === 'winter-whitewash') return 1;
  if (schemeId === 'late-war-camo') return 2;
  if (schemeId === 'berlin-1945') return 3;
  if (schemeId === 'guards-432-berlin') return 4;
  if (schemeId === 'postwar-service') return 5;
  return 0;
}

export function isPostWarIs2Scheme(schemeId: string): boolean {
  return schemeId === 'postwar-service';
}

export interface Is2ShaderUniforms {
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
 * Generates high-resolution 1024x1024 cast-steel turret pitting, rolled glacis mill scale,
 * and grime/oil-streak roughness maps.
 */
export function createIs2ArmorSurfaceMaps(): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const rand = seededRand(1944122);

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
  rCtx.fillStyle = '#989898';
  rCtx.fillRect(0, 0, size, size);

  // Organic cast-foundry & rolled-plate mottling (no blocky grid seams)
  for (let i = 0; i < 180; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rad = 26 + rand() * 86;
    const bShade = rand() > 0.5 ? 'rgba(208,208,208,0.065)' : 'rgba(50,50,50,0.065)';
    const bGrad = bCtx.createRadialGradient(cx, cy, 2, cx, cy, rad);
    bGrad.addColorStop(0, bShade);
    bGrad.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = bGrad;
    bCtx.beginPath();
    bCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    bCtx.fill();

    const rShade = rand() > 0.5 ? 'rgba(212,212,212,0.09)' : 'rgba(72,72,72,0.09)';
    const rGrad = rCtx.createRadialGradient(cx, cy, 2, cx, cy, rad);
    rGrad.addColorStop(0, rShade);
    rGrad.addColorStop(1, 'rgba(152,152,152,0)');
    rCtx.fillStyle = rGrad;
    rCtx.beginPath();
    rCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Heavy Chelyabinsk foundry sand-cast steel stipple & weld texture
  for (let i = 0; i < 13000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 3.8;
    const h = 1 + rand() * 2.8;
    bCtx.fillStyle = rand() > 0.45 ? 'rgba(225,225,225,0.085)' : 'rgba(34,34,34,0.085)';
    bCtx.fillRect(x, y, w, h);
  }

  // Vertical rain & diesel oil streaks
  for (let i = 0; i < 460; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 14 + rand() * 48;
    rCtx.fillStyle = `rgba(56,56,56,${0.09 + rand() * 0.14})`;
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
 * Applies historical IS-2 Model 1944 WWII & Post-War paint schemes, winter whitewash wear,
 * Berlin 1945 air-recognition bands, cast weld highlights, exhaust grime, and theatre mud
 * in local vehicle space via `uVehicleInvMatrix`.
 */
export function patchIs2ArmorShader(
  mat: THREE.MeshStandardMaterial,
  uniforms: Is2ShaderUniforms,
  role: 'armor' | 'cast' | 'barrel' | 'wheel' | 'track' | 'iron' | 'timber'
) {
  mat.customProgramCacheKey = () => `is2-1944-pbr-${role}-v1`;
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
        vec4 is2WorldPos4 = modelMatrix * vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          is2WorldPos4 = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
        #endif
        vTankPos = (uVehicleInvMatrix * is2WorldPos4).xyz;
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

        float is2Hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float is2Noise(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(is2Hash(i + vec3(0,0,0)), is2Hash(i + vec3(1,0,0)), f.x),
                mix(is2Hash(i + vec3(0,1,0)), is2Hash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(is2Hash(i + vec3(0,0,1)), is2Hash(i + vec3(1,0,1)), f.x),
                mix(is2Hash(i + vec3(0,1,1)), is2Hash(i + vec3(1,1,1)), f.x), f.y), f.z
          );
        }

        float is2Fbm(vec3 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * is2Noise(p);
            p = p * 2.03 + vec3(1.7, 2.9, 3.3);
            a *= 0.5;
          }
          return v;
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 p = vTankPos;
        float nMacro = is2Fbm(p * 0.88 + vec3(1.1, 0.4, 2.5));
        float nMid = is2Fbm(p * 2.6 + vec3(5.8, 3.1, 4.7));
        float nFine = is2Noise(p * 14.0);
        int liv = int(uLiveryIndex + 0.5);

        // Linearized historical Soviet & post-war palette
        vec3 col4BO          = vec3(0.086, 0.114, 0.056); // WWII Soviet 4BO Protective Green
        vec3 col4BODark      = vec3(0.058, 0.080, 0.039);
        vec3 colWhitewash    = vec3(0.705, 0.698, 0.672); // Field winter lime whitewash
        vec3 colEarthBrown   = vec3(0.155, 0.086, 0.048); // Late-war disruptive brown
        vec3 colFieldOchre   = vec3(0.240, 0.184, 0.092); // Late-war clay ochre
        vec3 colPostWarOlive = vec3(0.064, 0.086, 0.048); // Post-war dark Soviet satin olive
        vec3 colGuardsRed    = vec3(0.460, 0.072, 0.062);

        vec3 baseCol = diffuseColor.rgb;

        if (${role === 'armor' || role === 'cast' || role === 'wheel' ? 'true' : 'false'}) {
          if (liv == 0) {
            // 0: Standard Soviet 4BO Green
            baseCol = mix(col4BODark, col4BO, 0.44 + 0.56 * nMid);
          } else if (liv == 1) {
            // 1: Eastern Front Winter Whitewash
            vec3 under = mix(col4BODark, col4BO, nMid);
            float washMask = smoothstep(0.32, 0.64, nMacro * 0.72 + nMid * 0.36 - (1.0 - abs(vTankNormal.y)) * 0.08);
            float hullHeight = smoothstep(0.38, 0.86, p.y);
            baseCol = mix(under, colWhitewash, clamp(washMask * hullHeight * 1.06, 0.0, 0.92));
          } else if (liv == 2) {
            // 2: Late-War 1944-45 Disruptive Brown & Ochre Camouflage
            float bBrown = smoothstep(0.48, 0.62, is2Fbm(p * 1.15 + vec3(2.1, 0.7, 4.9)));
            float bOchre = smoothstep(0.55, 0.68, is2Fbm(p * 1.30 + vec3(6.9, 1.4, 2.2)));
            baseCol = mix(col4BO, colEarthBrown, bBrown * 0.88);
            baseCol = mix(baseCol, colFieldOchre, bOchre * 0.72);
            baseCol *= (0.92 + 0.16 * nFine);
          } else if (liv == 3) {
            // 3: Berlin 1945 Air-Recognition White Striping over 4BO Green
            baseCol = mix(col4BODark, col4BO, 0.45 + 0.55 * nMid);
            float onTurret = step(1.50, p.y) * (1.0 - step(2.24, p.y));
            float turretBand = smoothstep(0.115, 0.078, abs(p.y - 1.78)) * onTurret;
            float roofCross = step(2.14, p.y) * (1.0 - step(2.34, p.y)) *
              max(smoothstep(0.11, 0.075, abs(p.x)), smoothstep(0.11, 0.075, abs(p.z - 0.32)));
            float stripeWear = 0.75 + 0.25 * nFine;
            float mask = clamp(max(turretBand, roofCross) * stripeWear, 0.0, 0.93);
            baseCol = mix(baseCol, colWhitewash * 0.96, mask);
          } else if (liv == 4) {
            // 4: Individual Vehicle — IS-2 No. 432, 7th Guards Heavy Tank Brigade (Berlin 1945)
            baseCol = mix(col4BODark * 0.92, col4BO * 0.95, 0.42 + 0.58 * nMid);
            float onTurret = step(1.50, p.y) * (1.0 - step(2.24, p.y));
            // Twin thin white 7th Guards turret band + roof recognition cross + tactical glacis band
            float bandMain = smoothstep(0.095, 0.062, abs(p.y - 1.82)) * onTurret;
            float bandLower = smoothstep(0.042, 0.024, abs(p.y - 1.66)) * onTurret;
            float roofCross = step(2.14, p.y) * (1.0 - step(2.34, p.y)) *
              max(smoothstep(0.11, 0.075, abs(p.x)), smoothstep(0.11, 0.075, abs(p.z - 0.32)));
            float flankStripe = step(1.06, p.y) * (1.0 - step(1.38, p.y)) * smoothstep(0.06, 0.035, abs(p.z - 0.55));
            float guardsBadge = smoothstep(0.11, 0.07, length(vec2(p.y - 1.96, p.z - 0.42))) * step(0.68, abs(p.x)) * onTurret;
            float wear = 0.74 + 0.26 * nFine;
            float whiteMask = clamp(max(max(bandMain, bandLower), max(roofCross, flankStripe)) * wear, 0.0, 0.94);
            baseCol = mix(baseCol, colWhitewash * 0.97, whiteMask);
            baseCol = mix(baseCol, colGuardsRed, guardsBadge * 0.85);
          } else {
            // 5: Post-War Soviet Army Olive Drab [Post-War]
            baseCol = colPostWarOlive * (0.93 + 0.14 * nMid);
          }

          if (${role === 'cast' ? 'true' : 'false'}) {
            baseCol *= (0.93 + 0.14 * nFine);
          }
        } else if (${role === 'barrel' ? 'true' : 'false'}) {
          vec3 bCol = liv == 5 ? colPostWarOlive : col4BO;
          vec3 gunMetal = vec3(0.078, 0.084, 0.076);
          float fwd = smoothstep(1.8, 4.3, p.z);
          baseCol = mix(bCol, gunMetal, 0.32 + 0.40 * fwd);
          if (liv == 1) baseCol = mix(baseCol, colWhitewash, 0.36 * (1.0 - fwd) * nMid);
          // Muzzle soot darkening around double-baffle brake
          float muzzleSoot = smoothstep(3.85, 4.45, p.z);
          baseCol = mix(baseCol, vec3(0.025, 0.024, 0.024), muzzleSoot * 0.55);
        } else if (${role === 'track' ? 'true' : 'false'}) {
          vec3 rawManganese = vec3(0.068, 0.064, 0.060);
          vec3 brightWear = vec3(0.245, 0.235, 0.220);
          baseCol = mix(rawManganese, brightWear, smoothstep(0.45, 0.84, nFine) * 0.46);
        } else if (${role === 'iron' ? 'true' : 'false'}) {
          baseCol = vec3(0.062, 0.065, 0.070) * (0.9 + 0.2 * nFine);
        } else if (${role === 'timber' ? 'true' : 'false'}) {
          baseCol = vec3(0.185, 0.128, 0.072) * (0.88 + 0.24 * nMid);
        }

        // Subtle lower-hull ambient occlusion
        float lowerAO = mix(0.66, 1.0, smoothstep(0.06, 0.90, p.y));
        baseCol *= lowerAO;

        // Rear V-2-IS diesel exhaust grime along rear engine transom
        float exhaustSoot = smoothstep(-2.45, -3.20, p.z) * smoothstep(0.72, 1.48, p.y) * (1.0 - smoothstep(0.55, 1.15, abs(p.x)));
        baseCol = mix(baseCol, vec3(0.026, 0.024, 0.022), exhaustSoot * 0.54);

        // Theatre mud & dust spray along tracks, torsion-bar wheels & lower glacis
        float dustHeight = smoothstep(1.30, 0.05, p.y);
        float dustNoise = 0.54 + 0.46 * nMid;
        float dustAmt = dustHeight * dustNoise * uWeathering * ${role === 'track' ? '0.62' : '0.46'};
        baseCol = mix(baseCol, uDustTint, clamp(dustAmt, 0.0, 0.65));

        diffuseColor.rgb = baseCol;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float envDustRough = smoothstep(1.18, 0.05, vTankPos.y) * uWeathering * 0.22;
        roughnessFactor = clamp(roughnessFactor + envDustRough + ${role === 'cast' ? '0.06' : '0.0'}, 0.18, 0.96);`
      );
  };
}

/**
 * Generates a dedicated offline-safe SVG side-profile thumbnail for the Soviet IS-2 Model 1944,
 * clearly showing the 6 dished road wheels, 3 return rollers, continuous sloped 120mm glacis,
 * pear-shaped cast turret, DShK AA gun, and 122 mm D-25T with double-baffle muzzle brake.
 */
export function buildIs2LiveryThumbSvg(
  schemeId: string,
  primaryHex: string,
  secondaryHex: string,
  accentHex: string
): string {
  const isWinter = schemeId === 'winter-whitewash';
  const isBerlin = schemeId === 'berlin-1945';
  const isGuards = schemeId === 'guards-432-berlin';
  const isCamo = schemeId === 'late-war-camo';
  const uid = schemeId.replace(/[^a-z0-9]/gi, '');

  const patternSvg = isWinter
    ? `<path d="M22 44 L154 44 L172 58 L26 62 Z" fill="#f1efe9" fill-opacity="0.78"/>
       <path d="M84 22 C112 20, 134 24, 142 39 L74 39 Z" fill="#f4f2ec" fill-opacity="0.76"/>`
    : isBerlin
      ? `<rect x="76" y="29" width="66" height="4.5" fill="#f8fafc" fill-opacity="0.93"/>
         <rect x="104" y="18" width="5" height="9" fill="#f8fafc" fill-opacity="0.93"/>`
      : isGuards
        ? `<rect x="76" y="27.5" width="66" height="3.8" fill="#f8fafc" fill-opacity="0.95"/>
           <rect x="76" y="33.5" width="66" height="2" fill="#f8fafc" fill-opacity="0.9"/>
           <text x="116" y="37" fill="#f8fafc" font-size="7" font-family="monospace" font-weight="bold">432</text>
           <circle cx="95" cy="30" r="2.8" fill="${accentHex}"/>`
        : isCamo
          ? `<path d="M32 50 C52 44, 72 57, 96 47 C120 39, 144 53, 166 49 L166 64 L28 64 Z" fill="${secondaryHex}" fill-opacity="0.86"/>
             <path d="M86 22 C102 20, 118 32, 136 27 L142 39 L78 39 Z" fill="${secondaryHex}" fill-opacity="0.86"/>`
          : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 216 92">
  <defs>
    <linearGradient id="is2bg-${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#171b22"/>
      <stop offset="100%" stop-color="#0b0e13"/>
    </linearGradient>
    <clipPath id="is2clip-${uid}">
      <!-- Model 1944 IS-2 sloped 120mm glacis + pear-shaped cast turret -->
      <path d="M22 50 L26 43 L144 43 L172 58 L164 64 L26 64 Z M74 40 C78 24, 98 20, 128 21 C140 23, 144 31, 142 40 Z"/>
    </clipPath>
  </defs>
  <rect width="216" height="92" rx="8" fill="url(#is2bg-${uid})"/>
  <line x1="10" y1="79" x2="206" y2="79" stroke="#334155" stroke-width="1.5"/>

  <!-- IS-2 6-Wheel Torsion Bar Track Perimeter + 3 Return Rollers -->
  <path d="M26 64 L32 58 L158 58 L169 64 L154 79 L40 79 Z" fill="#27272a" stroke="#52525b" stroke-width="1.2"/>
  <g fill="${primaryHex}" stroke="#18181b" stroke-width="0.9">
    <circle cx="33" cy="64" r="5"/>
    <circle cx="52" cy="73.5" r="5.2"/><circle cx="69" cy="73.5" r="5.2"/><circle cx="86" cy="73.5" r="5.2"/>
    <circle cx="103" cy="73.5" r="5.2"/><circle cx="120" cy="73.5" r="5.2"/><circle cx="137" cy="73.5" r="5.2"/>
    <circle cx="159" cy="64" r="5"/>
    <!-- 3 Upper Return Rollers -->
    <circle cx="64" cy="60.5" r="2.2"/><circle cx="94" cy="60.5" r="2.2"/><circle cx="124" cy="60.5" r="2.2"/>
  </g>

  <!-- Main Hull & Cast Turret -->
  <g clip-path="url(#is2clip-${uid})">
    <rect x="18" y="16" width="160" height="58" fill="${primaryHex}"/>
    ${patternSvg}
  </g>

  <path d="M22 50 L26 43 L144 43 L172 58 L164 64 L26 64 Z" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1.1"/>
  <!-- External Cylindrical 90L Fuel Drums on Rear Fender -->
  <rect x="34" y="45" width="17" height="6.5" rx="2.5" fill="${primaryHex}" stroke="rgba(255,255,255,0.25)" stroke-width="0.8"/>
  <rect x="55" y="45" width="17" height="6.5" rx="2.5" fill="${primaryHex}" stroke="rgba(255,255,255,0.25)" stroke-width="0.8"/>

  <!-- Cupola & DShK AA Gun -->
  <rect x="92" y="14" width="14" height="6.5" rx="1.5" fill="${primaryHex}" stroke="rgba(255,255,255,0.22)" stroke-width="0.9"/>
  <line x1="90" y1="13" x2="122" y2="13" stroke="#94a3b8" stroke-width="1.2"/>
  <path d="M74 40 C78 24, 98 20, 128 21 C140 23, 144 31, 142 40 Z" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="1.1"/>

  <!-- Heavy 122 mm D-25T Gun + Iconic Double-Baffle T-Muzzle Brake -->
  <rect x="140" y="25" width="12" height="8.5" rx="2" fill="${primaryHex}" stroke="rgba(255,255,255,0.24)" stroke-width="0.8"/>
  <rect x="152" y="27.2" width="46" height="4.0" fill="${primaryHex}" stroke="#1f2937" stroke-width="0.6"/>
  <rect x="197" y="25.2" width="8" height="8.0" rx="1.2" fill="${primaryHex}" stroke="rgba(255,255,255,0.3)" stroke-width="0.8"/>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
