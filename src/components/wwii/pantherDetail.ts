import * as THREE from 'three';

export type PantherLiveryId =
  | 'dunkelgelb-factory'
  | 'panther-tritone'
  | 'panther-ambush'
  | 'panther-late-1945'
  | 'panther-winter'
  | 'panther-reconstructed-field';

export function pantherLiveryIdToIndex(schemeId: string): number {
  if (schemeId === 'panther-tritone') return 1;
  if (schemeId === 'panther-ambush') return 2;
  if (schemeId === 'panther-late-1945') return 3;
  if (schemeId === 'panther-winter') return 4;
  if (schemeId === 'panther-reconstructed-field') return 5;
  return 0;
}

export interface PantherShaderUniforms {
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
 * subtle cast mantlet pitting, weld bead micro-relief, and oil/rain streak roughness maps.
 */
export function createPantherArmorSurfaceMaps(): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const rand = seededRand(1944075);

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
  rCtx.fillStyle = '#9c9c9c';
  rCtx.fillRect(0, 0, size, size);

  // Subtle rolled steel mottling & grime variation
  for (let i = 0; i < 160; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rad = 28 + rand() * 88;
    const bGrad = bCtx.createRadialGradient(cx, cy, 2, cx, cy, rad);
    bGrad.addColorStop(0, rand() > 0.5 ? 'rgba(205,205,205,0.06)' : 'rgba(55,55,55,0.06)');
    bGrad.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = bGrad;
    bCtx.beginPath();
    bCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    bCtx.fill();

    const rGrad = rCtx.createRadialGradient(cx, cy, 2, cx, cy, rad);
    rGrad.addColorStop(0, rand() > 0.5 ? 'rgba(218,218,218,0.09)' : 'rgba(68,68,68,0.09)');
    rGrad.addColorStop(1, 'rgba(156,156,156,0)');
    rCtx.fillStyle = rGrad;
    rCtx.beginPath();
    rCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Fine Krupp/MAN rolled plate texture
  for (let i = 0; i < 11500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 3.4;
    const h = 1 + rand() * 2.2;
    bCtx.fillStyle = rand() > 0.45 ? 'rgba(220,220,220,0.075)' : 'rgba(38,38,38,0.075)';
    bCtx.fillRect(x, y, w, h);
  }

  // Subtle horizontal anti-slip / tool scratches + rain streaks
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 18 + rand() * 54;
    rCtx.fillStyle = `rgba(54,54,54,${0.08 + rand() * 0.14})`;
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
 * Patches Panther Ausf. G PBR materials in local vehicle space (`uVehicleInvMatrix`)
 * with historically documented RAL 7028 Dunkelgelb, RAL 6003 Olivegrün, RAL 8017 Rotbraun,
 * Hinterhalt ambush dots, late-war simplified primer panels, and winter whitewash.
 */
export function patchPantherArmorShader(
  mat: THREE.MeshStandardMaterial,
  uniforms: PantherShaderUniforms,
  role: 'armor' | 'cast' | 'barrel' | 'wheel' | 'track' | 'iron' | 'exhaust' | 'rubber' | 'timber'
) {
  mat.customProgramCacheKey = () => `panther-ausfg-pbr-${role}-v1`;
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
        vec4 pthWorldPos4 = modelMatrix * vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          pthWorldPos4 = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
        #endif
        vTankPos = (uVehicleInvMatrix * pthWorldPos4).xyz;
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

        float pthHash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float pthNoise(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(pthHash(i + vec3(0,0,0)), pthHash(i + vec3(1,0,0)), f.x),
                mix(pthHash(i + vec3(0,1,0)), pthHash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(pthHash(i + vec3(0,0,1)), pthHash(i + vec3(1,0,1)), f.x),
                mix(pthHash(i + vec3(0,1,1)), pthHash(i + vec3(1,1,1)), f.x), f.y), f.z
          );
        }

        float pthFbm(vec3 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * pthNoise(p);
            p = p * 2.04 + vec3(1.6, 2.7, 3.1);
            a *= 0.5;
          }
          return v;
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 p = vTankPos;
        float nMacro = pthFbm(p * 0.90 + vec3(0.8, 0.3, 2.1));
        float nMid = pthFbm(p * 2.8 + vec3(4.3, 1.9, 5.2));
        float nFine = pthNoise(p * 15.0);
        int liv = int(uLiveryIndex + 0.5);

        // Linearized authentic RAL German WWII armour palette
        vec3 colDunkelgelb = vec3(0.395, 0.312, 0.145); // RAL 7028 Dark Yellow
        vec3 colDunkelDark = vec3(0.285, 0.220, 0.098);
        vec3 colOlivegrun  = vec3(0.088, 0.122, 0.056); // RAL 6003 Olive Green
        vec3 colRotbraun   = vec3(0.165, 0.068, 0.044); // RAL 8017 Red Brown
        vec3 colOxideRed   = vec3(0.215, 0.058, 0.036); // Late-war red oxide factory primer
        vec3 colWhitewash  = vec3(0.715, 0.708, 0.680); // Field winter lime wash

        vec3 baseCol = diffuseColor.rgb;

        if (${role === 'armor' || role === 'cast' || role === 'wheel' || role === 'barrel' ? 'true' : 'false'}) {
          if (liv == 0) {
            // 0: Dunkelgelb RAL 7028 Factory Base
            baseCol = mix(colDunkelDark, colDunkelgelb, 0.48 + 0.52 * nMid);
          } else if (liv == 1) {
            // 1: Dunkelgelb + Olivegrün + Rotbraun Tri-Tone Camouflage
            float gBand = smoothstep(0.46, 0.60, pthFbm(p * 1.12 + vec3(2.2, 0.9, 1.4)));
            float bBand = smoothstep(0.54, 0.68, pthFbm(p * 1.24 + vec3(6.4, 1.3, 4.1)));
            baseCol = mix(colDunkelgelb, colOlivegrun, gBand * 0.92);
            baseCol = mix(baseCol, colRotbraun, bBand * 0.88);
          } else if (liv == 2) {
            // 2: 1944 Normandy/Ardennes "Hinterhalt" Ambush Dotted Camouflage
            float gZone = smoothstep(0.45, 0.56, pthFbm(p * 1.05 + vec3(3.1, 0.7, 2.8)));
            float bZone = smoothstep(0.54, 0.64, pthFbm(p * 1.15 + vec3(7.2, 1.2, 5.4)));
            baseCol = mix(colDunkelgelb, colOlivegrun, gZone * 0.94);
            baseCol = mix(baseCol, colRotbraun, bZone * 0.90);
            // Disc / leaf-dapple ambush dots
            float dotGrid = pthNoise(p * 9.5 + vec3(1.1, 2.3, 0.7));
            float dotMask = smoothstep(0.73, 0.78, dotGrid);
            vec3 dotCol = mix(colDunkelgelb * 1.12, colOlivegrun, gZone < 0.5 ? 0.65 : 0.0);
            baseCol = mix(baseCol, dotCol, dotMask * 0.86);
          } else if (liv == 3) {
            // 3: Late-War 1945 Simplified Green & Exposed Rotbraun Oxide Primer
            float panel = smoothstep(0.47, 0.51, pthFbm(p * 0.92 + vec3(0.4, 3.1, 2.6)));
            float yellowStripe = smoothstep(0.62, 0.65, pthFbm(p * 1.55 + vec3(5.0, 0.2, 1.9)));
            baseCol = mix(colOxideRed, colOlivegrun, panel);
            baseCol = mix(baseCol, colDunkelgelb * 0.92, yellowStripe * 0.84);
          } else if (liv == 4) {
            // 4: Eastern Front Winter Whitewash over Dunkelgelb/Green
            float gBand = smoothstep(0.49, 0.62, pthFbm(p * 1.1 + vec3(2.2, 0.9, 1.4)));
            vec3 under = mix(colDunkelgelb, colOlivegrun, gBand * 0.85);
            float washMask = smoothstep(0.28, 0.62, nMacro * 0.72 + nMid * 0.34 - (1.0 - abs(vTankNormal.y)) * 0.08);
            float heightKeep = smoothstep(0.45, 0.98, p.y);
            baseCol = mix(under, colWhitewash, clamp(washMask * heightKeep * 1.05, 0.0, 0.93));
          } else {
            // 5: Documented Late-1944 Field Study (Reconstruction — no invented unit markings)
            float gBand = smoothstep(0.43, 0.55, pthFbm(p * 1.32 + vec3(4.1, 0.6, 1.7)));
            float bBand = smoothstep(0.56, 0.68, pthFbm(p * 1.38 + vec3(8.0, 1.8, 3.4)));
            baseCol = mix(colDunkelgelb * 0.95, colOlivegrun * 0.92, gBand * 0.90);
            baseCol = mix(baseCol, colRotbraun * 0.90, bBand * 0.82);
            // Subtle worn muzzle smoke & dark edge chipping
            float barrelSmoke = smoothstep(4.2, 5.2, p.z) * smoothstep(2.0, 2.7, p.y);
            baseCol = mix(baseCol, vec3(0.05, 0.048, 0.044), barrelSmoke * 0.55);
          }
          baseCol *= (0.91 + 0.17 * nFine);
        } else if (${role === 'exhaust' ? 'true' : 'false'}) {
          baseCol = mix(vec3(0.095, 0.050, 0.032), vec3(0.045, 0.030, 0.024), nMid);
        }

        // Universal subtle barrel soot near double-baffle muzzle brake
        if (${role === 'barrel' ? 'true' : 'false'}) {
          float soot = smoothstep(4.65, 5.26, p.z);
          baseCol = mix(baseCol, vec3(0.035, 0.033, 0.030), soot * 0.62);
        }

        // Lower hull mud/dust buildup weighted by theatre weathering
        float lowFactor = 1.0 - smoothstep(0.05, ${role === 'track' ? '0.68' : '1.45'}, p.y);
        float dustNoise = smoothstep(0.28, 0.78, nMid * 0.75 + nFine * 0.25);
        float mudMask = clamp(lowFactor * dustNoise * uWeathering * ${role === 'wheel' || role === 'track' || role === 'rubber' ? '1.15' : '0.82'}, 0.0, 0.88);
        baseCol = mix(baseCol, uDustTint, mudMask);

        diffuseColor.rgb = baseCol;`
      );
  };
}

/**
 * Generates historically accurate inline SVG thumbnail previews for each Panther Ausf. G livery.
 */
export function buildPantherLiveryThumbSvg(schemeId: string): string {
  const id = `pth-${schemeId}`;
  const isTri = schemeId === 'panther-tritone';
  const isAmb = schemeId === 'panther-ambush';
  const isLate = schemeId === 'panther-late-1945';
  const isWin = schemeId === 'panther-winter';
  const isRec = schemeId === 'panther-reconstructed-field';

  const base = isLate ? '#6e3a28' : isWin ? '#d8dce0' : '#b29862';
  const c1 = isWin ? '#9da292' : '#4f6239';
  const c2 = isWin ? '#b5a277' : '#6c3e2c';

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 64" width="120" height="64">
  <defs>
    <clipPath id="${id}-c">
      <path d="M12 46 L18 35 L32 32 L40 20 L68 20 L74 30 L114 30 L114 34 L76 34 L82 40 L94 46 Z"/>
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
      isTri || isAmb || isLate || isRec
        ? `<path d="M14 24 C28 18 34 38 48 34 C60 30 68 18 82 28 L82 52 L14 52 Z" fill="${c1}" opacity="0.88"/>
           <path d="M34 18 C48 26 52 44 68 38 C76 35 84 44 96 42 L96 52 L34 52 Z" fill="${c2}" opacity="0.82"/>`
        : ''
    }
    ${
      isAmb
        ? `<circle cx="30" cy="38" r="2" fill="#cdb57b"/><circle cx="44" cy="28" r="2" fill="#cdb57b"/>
           <circle cx="56" cy="34" r="1.8" fill="#4f6239"/><circle cx="66" cy="26" r="1.8" fill="#cdb57b"/>
           <circle cx="24" cy="42" r="1.6" fill="#6c3e2c"/><circle cx="72" cy="41" r="2" fill="#cdb57b"/>`
        : ''
    }
    ${
      isWin
        ? `<path d="M18 42 L34 36 L52 40 L74 35 L90 42" stroke="#857c68" stroke-width="3" fill="none" opacity="0.55"/>`
        : ''
    }
  </g>
  <!-- Interleaved roadwheels silhouette -->
  <g fill="#232528" stroke="#111" stroke-width="0.8">
    <circle cx="24" cy="47" r="4.5"/><circle cx="32" cy="47" r="4.5"/><circle cx="40" cy="47" r="4.5"/>
    <circle cx="48" cy="47" r="4.5"/><circle cx="56" cy="47" r="4.5"/><circle cx="64" cy="47" r="4.5"/>
    <circle cx="72" cy="47" r="4.5"/><circle cx="80" cy="47" r="4.5"/>
  </g>
  <rect x="12" y="49" width="84" height="4" rx="2" fill="#181715"/>
  <path d="M74 30 L115 30" stroke="#1f2124" stroke-width="0.7" opacity="0.5"/>
</svg>`;
}
