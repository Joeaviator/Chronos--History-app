import * as THREE from 'three';

export type Panzer4LiveryId =
  | 'pz4-tritone'
  | 'pz4-dunkelgelb'
  | 'pz4-ambush'
  | 'pz4-late-1944'
  | 'pz4-winter'
  | 'pz4-dunkelgrau-ref'
  | 'pz4-museum-study';

export function panzer4LiveryIdToIndex(schemeId: string): number {
  if (schemeId === 'pz4-dunkelgelb') return 1;
  if (schemeId === 'pz4-ambush') return 2;
  if (schemeId === 'pz4-late-1944') return 3;
  if (schemeId === 'pz4-winter') return 4;
  if (schemeId === 'pz4-dunkelgrau-ref') return 5;
  if (schemeId === 'pz4-museum-study') return 6;
  return 0;
}

export interface Panzer4ShaderUniforms {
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
 * Generates high-resolution 1024x1024 rolled-homogeneous-armour steel scale,
 * subtle Zimmerit-free Krupp/Vomag plate texture, weld relief, and grime streaks.
 */
export function createPanzer4ArmorSurfaceMaps(): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const rand = seededRand(1943161);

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
  rCtx.fillStyle = '#a0a0a0';
  rCtx.fillRect(0, 0, size, size);

  // Subtle plate mottling & grime variation
  for (let i = 0; i < 170; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rad = 24 + rand() * 82;
    const bGrad = bCtx.createRadialGradient(cx, cy, 2, cx, cy, rad);
    bGrad.addColorStop(0, rand() > 0.5 ? 'rgba(202,202,202,0.06)' : 'rgba(54,54,54,0.06)');
    bGrad.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = bGrad;
    bCtx.beginPath();
    bCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    bCtx.fill();

    const rGrad = rCtx.createRadialGradient(cx, cy, 2, cx, cy, rad);
    rGrad.addColorStop(0, rand() > 0.5 ? 'rgba(218,218,218,0.09)' : 'rgba(72,72,72,0.09)');
    rGrad.addColorStop(1, 'rgba(160,160,160,0)');
    rCtx.fillStyle = rGrad;
    rCtx.beginPath();
    rCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Fine rolled steel stipple
  for (let i = 0; i < 10500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 3.0;
    const h = 1 + rand() * 2.4;
    bCtx.fillStyle = rand() > 0.45 ? 'rgba(220,220,220,0.07)' : 'rgba(38,38,38,0.07)';
    bCtx.fillRect(x, y, w, h);
  }

  // Light vertical rain & oil streaks
  for (let i = 0; i < 380; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 16 + rand() * 48;
    rCtx.fillStyle = `rgba(56,56,56,${0.08 + rand() * 0.13})`;
    rCtx.fillRect(x, y, 2, len);
  }

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);
  bumpMap.anisotropy = 4;

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 2);
  roughnessMap.anisotropy = 4;

  return { bumpMap, roughnessMap };
}

/**
 * Patches Panzer IV Ausf. H PBR materials in local vehicle space (`uVehicleInvMatrix`)
 * with historically grounded German RAL finishes, winter whitewash, and a clearly labeled
 * Dunkelgrau chronological reference.
 */
export function patchPanzer4ArmorShader(
  mat: THREE.MeshStandardMaterial,
  uniforms: Panzer4ShaderUniforms,
  role: 'armor' | 'cast' | 'barrel' | 'wheel' | 'track' | 'iron' | 'exhaust' | 'rubber' | 'timber'
) {
  mat.customProgramCacheKey = () => `pz4-ausfh-pbr-${role}-v1`;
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
        vec4 pz4WorldPos4 = modelMatrix * vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          pz4WorldPos4 = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
        #endif
        vTankPos = (uVehicleInvMatrix * pz4WorldPos4).xyz;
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

        float pz4Hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float pz4Noise(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(pz4Hash(i + vec3(0,0,0)), pz4Hash(i + vec3(1,0,0)), f.x),
                mix(pz4Hash(i + vec3(0,1,0)), pz4Hash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(pz4Hash(i + vec3(0,0,1)), pz4Hash(i + vec3(1,0,1)), f.x),
                mix(pz4Hash(i + vec3(0,1,1)), pz4Hash(i + vec3(1,1,1)), f.x), f.y), f.z
          );
        }

        float pz4Fbm(vec3 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * pz4Noise(p);
            p = p * 2.05 + vec3(1.5, 2.8, 3.2);
            a *= 0.5;
          }
          return v;
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 p = vTankPos;
        float nMacro = pz4Fbm(p * 0.92 + vec3(0.6, 0.4, 2.3));
        float nMid = pz4Fbm(p * 2.9 + vec3(4.1, 1.7, 5.0));
        float nFine = pz4Noise(p * 16.0);
        int liv = int(uLiveryIndex + 0.5);

        // Linearized authentic RAL German armour palette
        vec3 colDunkelgelb = vec3(0.398, 0.315, 0.148); // RAL 7028 Dark Yellow
        vec3 colDunkelDark = vec3(0.285, 0.222, 0.100);
        vec3 colOlivegrun  = vec3(0.088, 0.124, 0.056); // RAL 6003 Olive Green
        vec3 colRotbraun   = vec3(0.165, 0.068, 0.044); // RAL 8017 Red Brown
        vec3 colOxideRed   = vec3(0.205, 0.056, 0.036); // Late-war red oxide primer
        vec3 colDunkelgrau = vec3(0.064, 0.072, 0.082); // RAL 7021 Dark Grey (ref)
        vec3 colWhitewash  = vec3(0.715, 0.708, 0.680); // Field winter lime wash

        vec3 baseCol = diffuseColor.rgb;

        if (${role === 'armor' || role === 'cast' || role === 'wheel' || role === 'barrel' ? 'true' : 'false'}) {
          if (liv == 0) {
            // 0: Dunkelgelb Tri-Tone Camouflage (1943-44 standard Ausf. H)
            float gBand = smoothstep(0.45, 0.60, pz4Fbm(p * 1.18 + vec3(1.8, 0.6, 2.2)));
            float bBand = smoothstep(0.54, 0.68, pz4Fbm(p * 1.28 + vec3(5.8, 1.4, 3.6)));
            baseCol = mix(colDunkelgelb, colOlivegrun, gBand * 0.90);
            baseCol = mix(baseCol, colRotbraun, bBand * 0.86);
          } else if (liv == 1) {
            // 1: Dunkelgelb RAL 7028 Factory Base
            baseCol = mix(colDunkelDark, colDunkelgelb, 0.46 + 0.54 * nMid);
          } else if (liv == 2) {
            // 2: 1944 Western Front Mottled Foliage Camouflage
            float gZone = smoothstep(0.44, 0.58, pz4Fbm(p * 1.35 + vec3(2.9, 0.8, 1.6)));
            float bZone = smoothstep(0.56, 0.69, pz4Fbm(p * 1.45 + vec3(6.8, 1.1, 4.9)));
            baseCol = mix(colDunkelgelb, colOlivegrun, gZone * 0.92);
            baseCol = mix(baseCol, colRotbraun, bZone * 0.86);
            float mottle = smoothstep(0.70, 0.76, pz4Noise(p * 8.8));
            baseCol = mix(baseCol, colDunkelgelb * 1.12, mottle * 0.65);
          } else if (liv == 3) {
            // 3: Late-War 1944-45 Simplified Olivegrün & Rotbraun
            float panel = smoothstep(0.46, 0.52, pz4Fbm(p * 0.98 + vec3(0.5, 2.9, 2.4)));
            float yellowStripe = smoothstep(0.60, 0.64, pz4Fbm(p * 1.62 + vec3(4.9, 0.2, 1.8)));
            baseCol = mix(colOxideRed, colOlivegrun, panel);
            baseCol = mix(baseCol, colDunkelgelb * 0.92, yellowStripe * 0.82);
          } else if (liv == 4) {
            // 4: Eastern Front Winter Whitewash
            vec3 under = mix(colDunkelDark, colDunkelgelb, nMid);
            float washMask = smoothstep(0.28, 0.62, nMacro * 0.72 + nMid * 0.34 - (1.0 - abs(vTankNormal.y)) * 0.08);
            float heightKeep = smoothstep(0.32, 0.86, p.y);
            baseCol = mix(under, colWhitewash, clamp(washMask * heightKeep * 1.05, 0.0, 0.93));
          } else if (liv == 5) {
            // 5: Dunkelgrau RAL 7021 Chronological Reference (Early F2/G finish, pre-Feb 1943)
            baseCol = mix(colDunkelgrau * 0.78, colDunkelgrau * 1.12, 0.42 + 0.58 * nMid);
          } else {
            // 6: Museum / Documented Field Vehicle Study (Reconstruction, no fabricated markings)
            float gBand = smoothstep(0.44, 0.56, pz4Fbm(p * 1.24 + vec3(3.8, 0.5, 1.9)));
            float bBand = smoothstep(0.56, 0.68, pz4Fbm(p * 1.32 + vec3(7.6, 1.6, 3.1)));
            baseCol = mix(colDunkelgelb * 0.96, colOlivegrun * 0.90, gBand * 0.88);
            baseCol = mix(baseCol, colRotbraun * 0.88, bBand * 0.78);
          }
          baseCol *= (0.91 + 0.17 * nFine);
        } else if (${role === 'exhaust' ? 'true' : 'false'}) {
          baseCol = mix(vec3(0.095, 0.050, 0.032), vec3(0.045, 0.030, 0.024), nMid);
        }

        // Subtle cordite soot near KwK 40 double-baffle muzzle brake
        if (${role === 'barrel' ? 'true' : 'false'}) {
          float soot = smoothstep(3.62, 4.18, p.z);
          baseCol = mix(baseCol, vec3(0.035, 0.033, 0.030), soot * 0.60);
        }

        // Lower hull mud/dust buildup weighted by theatre weathering
        float lowFactor = 1.0 - smoothstep(0.04, ${role === 'track' ? '0.62' : '1.35'}, p.y);
        float dustNoise = smoothstep(0.28, 0.78, nMid * 0.75 + nFine * 0.25);
        float mudMask = clamp(lowFactor * dustNoise * uWeathering * ${role === 'wheel' || role === 'track' || role === 'rubber' ? '1.12' : '0.78'}, 0.0, 0.86);
        baseCol = mix(baseCol, uDustTint, mudMask);

        diffuseColor.rgb = baseCol;`
      );
  };
}

/**
 * Generates crisp inline SVG profile thumbnails for each Panzer IV Ausf. H livery.
 */
export function buildPanzer4LiveryThumbSvg(schemeId: string): string {
  const id = `pz4-${schemeId}`;
  const isBase = schemeId === 'pz4-dunkelgelb';
  const isGrey = schemeId === 'pz4-dunkelgrau-ref';
  const isWin = schemeId === 'pz4-winter';
  const isLate = schemeId === 'pz4-late-1944';
  const isAmb = schemeId === 'pz4-ambush';

  const base = isGrey ? '#454c54' : isWin ? '#d8dce0' : isLate ? '#6e3a28' : '#b29862';
  const c1 = isWin ? '#9da292' : '#4f6239';
  const c2 = isWin ? '#b5a277' : '#6c3e2c';
  const hasCamo = !isBase && !isGrey;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 64" width="120" height="64">
  <defs>
    <clipPath id="${id}-c">
      <path d="M14 47 L16 33 L36 31 L38 19 L72 19 L74 28 L112 28 L112 32 L74 32 L76 39 L94 40 L94 47 Z"/>
    </clipPath>
    <linearGradient id="${id}-bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${isWin ? '#647280' : '#3a4149'}"/>
      <stop offset="100%" stop-color="${isWin ? '#404850' : '#1e2124'}"/>
    </linearGradient>
  </defs>
  <rect width="120" height="64" fill="url(#${id}-bg)"/>
  <g clip-path="url(#${id}-c)">
    <rect width="120" height="64" fill="${base}"/>
    ${
      hasCamo
        ? `<path d="M14 22 C28 16 36 36 52 32 C64 28 70 18 88 28 L88 52 L14 52 Z" fill="${c1}" opacity="0.88"/>
           <path d="M34 18 C48 26 52 44 68 38 C76 35 84 44 96 42 L96 52 L34 52 Z" fill="${c2}" opacity="0.82"/>`
        : ''
    }
    ${
      isAmb
        ? `<circle cx="32" cy="36" r="1.9" fill="#cdb57b"/><circle cx="48" cy="28" r="1.8" fill="#cdb57b"/>
           <circle cx="60" cy="35" r="1.7" fill="#4f6239"/><circle cx="70" cy="26" r="1.7" fill="#cdb57b"/>`
        : ''
    }
    <!-- Turret Schürzen collar seam -->
    <line x1="37" y1="19" x2="37" y2="33" stroke="#18191b" stroke-width="0.9" opacity="0.6"/>
    <line x1="72" y1="19" x2="72" y2="33" stroke="#18191b" stroke-width="0.9" opacity="0.6"/>
    <!-- Hull Schürzen seams -->
    <line x1="32" y1="33" x2="32" y2="47" stroke="#18191b" stroke-width="0.8" opacity="0.55"/>
    <line x1="48" y1="33" x2="48" y2="47" stroke="#18191b" stroke-width="0.8" opacity="0.55"/>
    <line x1="64" y1="33" x2="64" y2="47" stroke="#18191b" stroke-width="0.8" opacity="0.55"/>
    <line x1="80" y1="33" x2="80" y2="47" stroke="#18191b" stroke-width="0.8" opacity="0.55"/>
  </g>
  <rect x="14" y="48" width="80" height="4" rx="1.5" fill="#181715"/>
  <g fill="#26282b">
    <circle cx="24" cy="48" r="3"/><circle cx="32" cy="48" r="3"/>
    <circle cx="42" cy="48" r="3"/><circle cx="50" cy="48" r="3"/>
    <circle cx="60" cy="48" r="3"/><circle cx="68" cy="48" r="3"/>
    <circle cx="78" cy="48" r="3"/><circle cx="86" cy="48" r="3"/>
  </g>
</svg>`;
}
