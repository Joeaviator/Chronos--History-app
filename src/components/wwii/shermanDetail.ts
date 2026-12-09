import * as THREE from 'three';

export type ShermanLiveryId =
  | 'olive-drab-wwii'
  | 'eto-mud-olive'
  | 'ardennes-winter'
  | 'pacific-m4a3'
  | 'postwar-korea-od'
  | 'postwar-export-sand';

export function shermanLiveryIdToIndex(schemeId: string): number {
  if (schemeId === 'eto-mud-olive') return 1;
  if (schemeId === 'ardennes-winter') return 2;
  if (schemeId === 'pacific-m4a3') return 3;
  if (schemeId === 'postwar-korea-od') return 4;
  if (schemeId === 'postwar-export-sand') return 5;
  return 0;
}

export function isPostWarShermanScheme(schemeId: string): boolean {
  return schemeId === 'postwar-korea-od' || schemeId === 'postwar-export-sand';
}

export interface ShermanShaderUniforms {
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
 * Generates crisp 512x512 rolled homogeneous steel & sand-cast steel
 * bump and roughness textures with organic tonal mottling (no blocky grid artifacts).
 */
export function createShermanArmorSurfaceMaps(): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const rand = seededRand(1944768);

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

  // Soft organic rolled-mill & cast foundry mottling
  for (let i = 0; i < 84; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rad = 14 + rand() * 42;
    const bShade = rand() > 0.5 ? 'rgba(202,202,202,0.065)' : 'rgba(56,56,56,0.065)';
    const bGrad = bCtx.createRadialGradient(cx, cy, 1, cx, cy, rad);
    bGrad.addColorStop(0, bShade);
    bGrad.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = bGrad;
    bCtx.beginPath();
    bCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    bCtx.fill();

    const rShade = rand() > 0.5 ? 'rgba(205,205,205,0.09)' : 'rgba(72,72,72,0.09)';
    const rGrad = rCtx.createRadialGradient(cx, cy, 1, cx, cy, rad);
    rGrad.addColorStop(0, rShade);
    rGrad.addColorStop(1, 'rgba(146,146,146,0)');
    rCtx.fillStyle = rGrad;
    rCtx.beginPath();
    rCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Fine sand-cast pitting & rolled plate grain
  for (let i = 0; i < 3600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 2.2;
    const h = 1 + rand() * 1.8;
    bCtx.fillStyle = rand() > 0.45 ? 'rgba(222,222,222,0.075)' : 'rgba(38,38,38,0.08)';
    bCtx.fillRect(x, y, w, h);
  }

  // Rain runoff & engine oil sheen streaks
  for (let i = 0; i < 180; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 8 + rand() * 26;
    rCtx.fillStyle = `rgba(58,58,58,${0.09 + rand() * 0.13})`;
    rCtx.fillRect(x, y, 1.5, len);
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

export type ShermanMaterialRole = 'armor' | 'turret' | 'cast' | 'barrel' | 'wheel' | 'track';

function roleToFloat(role: ShermanMaterialRole): number {
  if (role === 'turret' || role === 'cast') return 1.0;
  if (role === 'wheel') return 2.0;
  if (role === 'barrel') return 3.0;
  if (role === 'track') return 4.0;
  return 0.0; // 'armor' (welded hull + fenders + hatches)
}

/**
 * Injects historically documented WWII & Post-War M4A3E8 Sherman finishes,
 * crisp AR 850-5 white 5-pointed Allied recognition stars, Ardennes winter
 * whitewash wear, ETO disruptive black overspray, exhaust soot, and lower-hull dust.
 * Uses a shared GLSL program parameterized by uRoleId uniform to minimize shader compilations.
 */
export function patchShermanArmorShader(
  mat: THREE.MeshStandardMaterial,
  uniforms: ShermanShaderUniforms,
  role: ShermanMaterialRole
) {
  const roleId = roleToFloat(role);
  mat.customProgramCacheKey = () => `m4a3e8-pbr-unified-v2`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uLiveryIndex = uniforms.uLiveryIndex;
    shader.uniforms.uWeathering = uniforms.uWeathering;
    shader.uniforms.uDustTint = uniforms.uDustTint;
    shader.uniforms.uVehicleInvMatrix = uniforms.uVehicleInvMatrix;
    shader.uniforms.uRoleId = { value: roleId };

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
        vec4 sWorldPos4 = modelMatrix * vec4(transformed, 1.0);
        vTankPos = (uVehicleInvMatrix * sWorldPos4).xyz;
        vTankNormal = normalize(mat3(uVehicleInvMatrix) * mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uLiveryIndex;
        uniform float uWeathering;
        uniform float uRoleId;
        uniform vec3 uDustTint;
        varying vec3 vTankPos;
        varying vec3 vTankNormal;

        float shmHash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float shmNoise(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(shmHash(i + vec3(0,0,0)), shmHash(i + vec3(1,0,0)), f.x),
                mix(shmHash(i + vec3(0,1,0)), shmHash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(shmHash(i + vec3(0,0,1)), shmHash(i + vec3(1,0,1)), f.x),
                mix(shmHash(i + vec3(0,1,1)), shmHash(i + vec3(1,1,1)), f.x), f.y), f.z
          );
        }

        float shmFbm(vec3 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 3; i++) {
            v += a * shmNoise(p);
            p = p * 2.03 + vec3(1.7, 2.5, 3.3);
            a *= 0.5;
          }
          return v;
        }

        float shmSdStar5(vec2 p, float r, float rf) {
          const vec2 k1 = vec2(0.809016994375, -0.587785252292);
          const vec2 k2 = vec2(-k1.x, k1.y);
          p.x = abs(p.x);
          p -= 2.0 * max(dot(k1, p), 0.0) * k1;
          p -= 2.0 * max(dot(k2, p), 0.0) * k2;
          p.x = abs(p.x);
          p.y -= r;
          vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0.0, 1.0);
          float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
          return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 p = vTankPos;
        float nMacro = shmFbm(p * 0.90 + vec3(1.1, 0.7, 2.4));
        float nMid = shmFbm(p * 2.65 + vec3(5.8, 3.1, 4.7));
        float nFine = shmNoise(p * 14.0);
        int liv = int(uLiveryIndex + 0.5);
        int rid = int(uRoleId + 0.5);

        vec3 colOD319        = vec3(0.098, 0.112, 0.068);
        vec3 colODDark       = vec3(0.072, 0.084, 0.049);
        vec3 colETOBlack     = vec3(0.025, 0.025, 0.023);
        vec3 colWhitewash    = vec3(0.715, 0.710, 0.688);
        vec3 colPacificOD    = vec3(0.132, 0.138, 0.092);
        vec3 colKorea24087   = vec3(0.078, 0.104, 0.056);
        vec3 colExportSand   = vec3(0.325, 0.258, 0.146);
        vec3 colExportShade  = vec3(0.245, 0.188, 0.104);
        vec3 colStarWhite    = vec3(0.840, 0.832, 0.805);

        vec3 baseCol = diffuseColor.rgb;

        if (rid <= 2) {
          if (liv == 0) {
            baseCol = mix(colODDark, colOD319, 0.45 + 0.55 * nMid);
          } else if (liv == 1) {
            vec3 under = mix(colODDark, colOD319, 0.48 + 0.52 * nMid);
            float blackPatch = smoothstep(0.49, 0.61, nMacro * 0.72 + nMid * 0.28);
            baseCol = mix(under, colETOBlack, blackPatch * 0.88);
          } else if (liv == 2) {
            vec3 under = mix(colODDark, colOD319, nMid);
            float washMask = smoothstep(0.34, 0.64, nMacro * 0.70 + nMid * 0.36 - (1.0 - abs(vTankNormal.y)) * 0.07);
            float lowerWear = smoothstep(0.45, 0.92, p.y);
            baseCol = mix(under, colWhitewash, clamp(washMask * lowerWear * 1.06, 0.0, 0.92));
          } else if (liv == 3) {
            baseCol = mix(colOD319, colPacificOD, 0.42 + 0.58 * nMacro);
          } else if (liv == 4) {
            baseCol = colKorea24087 * (0.93 + 0.14 * nMid);
          } else {
            float sandVar = smoothstep(0.42, 0.68, nMacro);
            baseCol = mix(colExportShade, colExportSand, sandVar);
          }

          if (rid == 1) {
            baseCol *= (0.93 + 0.14 * nFine);
          }

          if (liv != 5 && rid == 0) {
            float sideMask = smoothstep(0.75, 0.92, abs(vTankNormal.x)) * step(1.24, p.y) * (1.0 - step(1.76, p.y));
            vec2 sideUv = vec2(p.z - 0.42, p.y - 1.50);
            float dSideStar = shmSdStar5(sideUv, 0.165, 0.382);
            float sideStar = smoothstep(0.012, -0.008, dSideStar) * sideMask;

            float topMask = smoothstep(0.78, 0.94, vTankNormal.y) * step(1.70, p.y) * (1.0 - step(1.92, p.y));
            vec2 deckUv = vec2(p.x, p.z + 1.68);
            float dDeckStar = shmSdStar5(deckUv, 0.34, 0.382);
            float deckStar = smoothstep(0.014, -0.010, dDeckStar) * topMask;

            float starPaint = max(sideStar, deckStar) * (0.86 + 0.14 * nFine);
            if (liv == 2) starPaint *= 0.62;
            baseCol = mix(baseCol, colStarWhite, clamp(starPaint, 0.0, 0.94));
          }
        } else if (rid == 3) {
          vec3 bCol = liv == 5 ? colExportSand : (liv == 4 ? colKorea24087 : (liv == 3 ? colPacificOD : colOD319));
          vec3 gunSteel = vec3(0.088, 0.092, 0.082);
          float fwdMask = smoothstep(2.0, 4.4, p.z);
          baseCol = mix(bCol, gunSteel, 0.25 + 0.34 * fwdMask);
          if (liv == 2) baseCol = mix(baseCol, colWhitewash, 0.34 * (1.0 - fwdMask) * nMid);
        } else {
          vec3 rawTrack = vec3(0.068, 0.065, 0.062);
          vec3 wornSteel = vec3(0.22, 0.21, 0.20);
          baseCol = mix(rawTrack, wornSteel, smoothstep(0.45, 0.84, nFine) * 0.42);
        }

        float lowerAO = mix(0.68, 1.0, smoothstep(0.06, 0.88, p.y));
        baseCol *= lowerAO;

        float exhaustSoot = smoothstep(-2.55, -2.98, p.z) * smoothstep(0.65, 1.65, p.y) * (1.0 - smoothstep(0.55, 1.05, abs(p.x)));
        baseCol = mix(baseCol, vec3(0.028, 0.026, 0.024), exhaustSoot * 0.56);

        float dustHeight = smoothstep(1.32, 0.05, p.y);
        float dustNoise = 0.54 + 0.46 * nMid;
        float trackDustBias = (rid == 4) ? 0.62 : 0.46;
        float dustAmt = dustHeight * dustNoise * uWeathering * trackDustBias;
        baseCol = mix(baseCol, uDustTint, clamp(dustAmt, 0.0, 0.65));

        diffuseColor.rgb = baseCol;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float envDustRough = smoothstep(1.22, 0.05, vTankPos.y) * uWeathering * 0.20;
        float finishBias = (abs(uLiveryIndex - 4.0) < 0.25) ? -0.10 : 0.0;
        float castBias = (abs(uRoleId - 1.0) < 0.25) ? 0.07 : 0.0;
        roughnessFactor = clamp(roughnessFactor + envDustRough + finishBias + castBias, 0.22, 0.96);`
      );
  };
}

/**
 * Generates an offline-safe M4A3E8 Sherman ("Easy Eight") side-profile SVG thumbnail
 * matching each livery scheme accurately (HVSS bogies, T23 cast turret, 76 mm muzzle brake).
 */
export function buildShermanLiveryThumbSvg(
  schemeId: string,
  primaryHex: string,
  secondaryHex: string,
  accentHex: string
): string {
  const isWinter = schemeId === 'ardennes-winter';
  const isDisruptive = schemeId === 'eto-mud-olive';
  const isExportSand = schemeId === 'postwar-export-sand';
  const uid = schemeId.replace(/[^a-z0-9]/gi, '');

  const patternSvg = isWinter
    ? `<path d="M26 39 L174 41 L182 56 L26 60 Z" fill="#f1efe9" fill-opacity="0.78"/>
       <path d="M74 20 C98 18, 128 19, 138 37 L68 37 Z" fill="#f4f2ec" fill-opacity="0.76"/>`
    : isDisruptive
      ? `<path d="M36 44 C52 38, 68 54, 96 42 C118 35, 144 50, 174 44 L174 60 L28 60 Z" fill="${secondaryHex}" fill-opacity="0.88"/>
         <path d="M76 20 C92 18, 108 28, 126 22 L136 37 L70 37 Z" fill="${secondaryHex}" fill-opacity="0.86"/>`
      : '';

  const starSvg = !isExportSand
    ? `<polygon points="104,44 105.6,48.3 110.2,48.3 106.5,51 107.9,55.3 104,52.7 100.1,55.3 101.5,51 97.8,48.3 102.4,48.3" fill="${accentHex}" fill-opacity="${isWinter ? '0.68' : '0.95'}"/>`
    : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 216 92">
  <defs>
    <linearGradient id="shmbg-${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#171b22"/>
      <stop offset="100%" stop-color="#0b0e13"/>
    </linearGradient>
    <clipPath id="shmclip-${uid}">
      <!-- Tall welded Sherman hull + rounded cast T23 turret -->
      <path d="M24 53 L26 39 L144 39 L176 52 L172 60 L26 60 Z M69 37 C72 21, 88 18, 124 19 C136 20, 140 29, 138 37 Z"/>
    </clipPath>
  </defs>
  <rect width="216" height="92" rx="8" fill="url(#shmbg-${uid})"/>
  <line x1="12" y1="79" x2="204" y2="79" stroke="#334155" stroke-width="1.5"/>

  <!-- Wide 23-inch T80/T84 Track Perimeter & 3 Dual-Wheel HVSS Bogies -->
  <path d="M26 65 L34 57 L166 56 L176 64 L164 79 L36 79 Z" fill="#27272a" stroke="#52525b" stroke-width="1.2"/>
  <g fill="${primaryHex}" stroke="#18181b" stroke-width="1">
    <circle cx="36" cy="65" r="5.3"/>
    <circle cx="58" cy="72" r="5.3"/><circle cx="71" cy="72" r="5.3"/>
    <circle cx="93" cy="72" r="5.3"/><circle cx="106" cy="72" r="5.3"/>
    <circle cx="128" cy="72" r="5.3"/><circle cx="141" cy="72" r="5.3"/>
    <circle cx="164" cy="64" r="5.6"/>
  </g>
  <!-- Horizontal Volute Spring Canisters above bogie pairs -->
  <g fill="#3f3f46" stroke="#18181b" stroke-width="0.7">
    <rect x="57" y="61" width="15" height="4.5" rx="1.5"/>
    <rect x="92" y="61" width="15" height="4.5" rx="1.5"/>
    <rect x="127" y="61" width="15" height="4.5" rx="1.5"/>
  </g>

  <!-- Welded Tall Hull & Rounded Cast T23 Turret -->
  <g clip-path="url(#shmclip-${uid})">
    <rect x="20" y="15" width="166" height="52" fill="${primaryHex}"/>
    ${patternSvg}
  </g>
  ${starSvg}

  <path d="M24 53 L26 39 L144 39 L176 52 L172 60 L26 60 Z" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1.1"/>
  <!-- M1 Vision-Block Cupola & Cast T23 Turret Outline -->
  <rect x="92" y="13" width="16" height="6" rx="1.5" fill="${primaryHex}" stroke="rgba(255,255,255,0.22)" stroke-width="0.9"/>
  <path d="M69 37 C72 21, 88 18, 124 19 C136 20, 140 29, 138 37 Z" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="1.1"/>

  <!-- Slender 76 mm M1A2 Barrel with Double-Baffle Muzzle Brake -->
  <rect x="136" y="24" width="11" height="8" rx="2" fill="${primaryHex}" stroke="rgba(255,255,255,0.24)" stroke-width="0.8"/>
  <rect x="147" y="26.5" width="49" height="3.0" fill="${primaryHex}" stroke="#1f2937" stroke-width="0.6"/>
  <rect x="195" y="25.2" width="6.5" height="5.6" rx="1" fill="#374151" stroke="#18181b" stroke-width="0.6"/>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
