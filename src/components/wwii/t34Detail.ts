import * as THREE from 'three';

export type T34LiveryId =
  | '4bo-green'
  | 't34-winter'
  | 'berlin-1945-stripes'
  | 'late-war-twotone'
  | 'postwar-warsaw-pact'
  | 'postwar-desert-export';

export function t34LiveryIdToIndex(schemeId: string): number {
  if (schemeId === 't34-winter') return 1;
  if (schemeId === 'berlin-1945-stripes') return 2;
  if (schemeId === 'late-war-twotone') return 3;
  if (schemeId === 'postwar-warsaw-pact') return 4;
  if (schemeId === 'postwar-desert-export') return 5;
  return 0;
}

export function isPostWarT34Scheme(schemeId: string): boolean {
  return schemeId === 'postwar-warsaw-pact' || schemeId === 'postwar-desert-export';
}

export interface T34ShaderUniforms {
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
 * Generates high-resolution 1024x1024 cast-turret & rolled-plate steel grain,
 * weld-bead stippling, and weathering roughness maps.
 */
export function createT34ArmorSurfaceMaps(): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 1024;
  const rand = seededRand(1944085);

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
  rCtx.fillStyle = '#969696';
  rCtx.fillRect(0, 0, size, size);

  // Organic rolled/cast mill mottling (zero boxy grid seams)
  for (let i = 0; i < 160; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rad = 28 + rand() * 88;
    const bShade = rand() > 0.5 ? 'rgba(205,205,205,0.06)' : 'rgba(55,55,55,0.06)';
    const bGrad = bCtx.createRadialGradient(cx, cy, 2, cx, cy, rad);
    bGrad.addColorStop(0, bShade);
    bGrad.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = bGrad;
    bCtx.beginPath();
    bCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    bCtx.fill();

    const rShade = rand() > 0.5 ? 'rgba(210,210,210,0.09)' : 'rgba(78,78,78,0.09)';
    const rGrad = rCtx.createRadialGradient(cx, cy, 2, cx, cy, rad);
    rGrad.addColorStop(0, rShade);
    rGrad.addColorStop(1, 'rgba(150,150,150,0)');
    rCtx.fillStyle = rGrad;
    rCtx.beginPath();
    rCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Rough Soviet factory cast-steel & rolled-mill surface texture
  for (let i = 0; i < 11000; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 3.5;
    const h = 1 + rand() * 2.5;
    bCtx.fillStyle = rand() > 0.45 ? 'rgba(220,220,220,0.075)' : 'rgba(38,38,38,0.08)';
    bCtx.fillRect(x, y, w, h);
  }

  // Rain & fuel/oil streaks
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 14 + rand() * 44;
    rCtx.fillStyle = `rgba(60,60,60,${0.09 + rand() * 0.14})`;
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
 * Injects deterministic WWII and Post-War T-34-85 finishes, winter whitewash wear,
 * Berlin 1945 air-recognition bands, weld highlights, and theatre mud/dust onto PBR materials.
 */
export function patchT34ArmorShader(
  mat: THREE.MeshStandardMaterial,
  uniforms: T34ShaderUniforms,
  role: 'armor' | 'turret' | 'barrel' | 'wheel' | 'track'
) {
  mat.customProgramCacheKey = () => `t34-85-pbr-${role}-v1`;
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

        float t34Hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float t34Noise(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(t34Hash(i + vec3(0,0,0)), t34Hash(i + vec3(1,0,0)), f.x),
                mix(t34Hash(i + vec3(0,1,0)), t34Hash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(t34Hash(i + vec3(0,0,1)), t34Hash(i + vec3(1,0,1)), f.x),
                mix(t34Hash(i + vec3(0,1,1)), t34Hash(i + vec3(1,1,1)), f.x), f.y), f.z
          );
        }

        float t34Fbm(vec3 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 4; i++) {
            v += a * t34Noise(p);
            p = p * 2.03 + vec3(1.9, 2.7, 3.1);
            a *= 0.5;
          }
          return v;
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 p = vTankPos;
        float nMacro = t34Fbm(p * 0.92 + vec3(1.2, 0.5, 2.8));
        float nMid = t34Fbm(p * 2.7 + vec3(6.4, 3.3, 4.9));
        float nFine = t34Noise(p * 13.0);
        int liv = int(uLiveryIndex + 0.5);

        // Linearized historical Soviet & post-war palette
        vec3 col4BO         = vec3(0.088, 0.116, 0.058); // Standard WWII Soviet 4BO Protective Green
        vec3 col4BODark     = vec3(0.062, 0.084, 0.042);
        vec3 colWhitewash   = vec3(0.695, 0.690, 0.665); // Winter distemper / izvest whitewash
        vec3 colRussetBrown = vec3(0.145, 0.082, 0.048); // Late-war disruptive earth brown
        vec3 colOchreClay   = vec3(0.245, 0.188, 0.096); // Field clay ochre
        vec3 colPostWarOD   = vec3(0.068, 0.095, 0.052); // Post-war Warsaw Pact T-34-85M satin olive drab
        vec3 colDesertSand  = vec3(0.355, 0.278, 0.152); // Post-war Middle East desert sand
        vec3 colDesertTan   = vec3(0.265, 0.195, 0.105);

        vec3 baseCol = diffuseColor.rgb;

        if (${role === 'armor' || role === 'turret' || role === 'wheel' ? 'true' : 'false'}) {
          if (liv == 0) {
            // 0: Standard 4BO Protective Green
            baseCol = mix(col4BODark, col4BO, 0.45 + 0.55 * nMid);
          } else if (liv == 1) {
            // 1: Eastern Front Winter Whitewash over 4BO Green
            vec3 under = mix(col4BODark, col4BO, nMid);
            float washMask = smoothstep(0.34, 0.65, nMacro * 0.72 + nMid * 0.36 - (1.0 - abs(vTankNormal.y)) * 0.08);
            float hatchWear = smoothstep(0.42, 0.85, p.y);
            baseCol = mix(under, colWhitewash, clamp(washMask * hatchWear * 1.05, 0.0, 0.91));
          } else if (liv == 2) {
            // 2: Battle of Berlin 1945 Air-Recognition White Bands over 4BO Green
            baseCol = mix(col4BODark, col4BO, 0.48 + 0.52 * nMid);
            // Documented Berlin 1945 turret circumferential white band + roof recognition cross!
            float onTurretHeight = step(1.78, p.y) * (1.0 - step(2.42, p.y));
            float turretBand = smoothstep(0.16, 0.11, abs(p.y - 2.08)) * onTurretHeight;
            float roofCross = step(2.38, p.y) * (1.0 - step(2.58, p.y)) *
              max(smoothstep(0.14, 0.10, abs(p.x)), smoothstep(0.14, 0.10, abs(p.z - 0.38)));
            float stripeRoughness = 0.72 + 0.28 * nFine;
            float bandMask = clamp(max(turretBand, roofCross) * stripeRoughness, 0.0, 0.92);
            baseCol = mix(baseCol, colWhitewash * 0.96, bandMask);
          } else if (liv == 3) {
            // 3: Late-War 1944-45 Disruptive 4BO + Brown/Ochre Camouflage
            float bandB = smoothstep(0.49, 0.62, t34Fbm(p * 1.18 + vec3(2.3, 0.8, 5.1)));
            float bandO = smoothstep(0.56, 0.68, t34Fbm(p * 1.32 + vec3(7.1, 1.5, 1.9)));
            baseCol = mix(col4BO, colRussetBrown, bandB * 0.88);
            baseCol = mix(baseCol, colOchreClay, bandO * 0.72);
            baseCol *= (0.92 + 0.16 * nFine);
          } else if (liv == 4) {
            // 4: Post-War Warsaw Pact / T-34-85M Satin Olive Drab
            baseCol = colPostWarOD * (0.92 + 0.16 * nMid);
          } else {
            // 5: Post-War Middle East Desert Sand & Tan Scheme
            float bandD = smoothstep(0.50, 0.63, t34Fbm(p * 1.05 + vec3(3.1, 1.2, 4.4)));
            baseCol = mix(colDesertSand, colDesertTan, bandD * 0.78);
            baseCol *= (0.93 + 0.14 * nFine);
          }

          // Cast turret steel subtle roughness/micro-pitting contrast
          if (${role === 'turret' ? 'true' : 'false'}) {
            baseCol *= (0.94 + 0.12 * nFine);
          }
        } else if (${role === 'barrel' ? 'true' : 'false'}) {
          vec3 bCol = liv == 5 ? colDesertSand : (liv == 4 ? colPostWarOD : col4BO);
          vec3 gunSteel = vec3(0.082, 0.088, 0.078);
          float fwdMask = smoothstep(2.0, 4.2, p.z);
          baseCol = mix(bCol, gunSteel, 0.28 + 0.35 * fwdMask);
          if (liv == 1) baseCol = mix(baseCol, colWhitewash, 0.35 * (1.0 - fwdMask) * nMid);
        } else if (${role === 'track' ? 'true' : 'false'}) {
          vec3 rawTrack = vec3(0.072, 0.068, 0.064);
          vec3 wornCleat = vec3(0.24, 0.23, 0.22);
          baseCol = mix(rawTrack, wornCleat, smoothstep(0.45, 0.82, nFine) * 0.45);
        }

        // Lower hull & running gear ambient occlusion
        float lowerAO = mix(0.68, 1.0, smoothstep(0.06, 0.85, p.y));
        baseCol *= lowerAO;

        // Rear exhaust grime on rear sloped transom (-2.75 to -3.15 Z)
        float exhaustSoot = smoothstep(-2.68, -3.08, p.z) * smoothstep(0.8, 1.65, p.y) * (1.0 - smoothstep(0.55, 1.0, abs(p.x)));
        baseCol = mix(baseCol, vec3(0.028, 0.026, 0.024), exhaustSoot * 0.56);

        // Theatre road mud & dust accumulation along lower tracks, starfish wheels & nose
        float dustHeight = smoothstep(1.32, 0.05, p.y);
        float dustNoise = 0.55 + 0.45 * nMid;
        float dustAmt = dustHeight * dustNoise * uWeathering * ${role === 'track' ? '0.62' : '0.45'};
        baseCol = mix(baseCol, uDustTint, clamp(dustAmt, 0.0, 0.64));

        diffuseColor.rgb = baseCol;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float envDustRough = smoothstep(1.22, 0.05, vTankPos.y) * uWeathering * 0.20;
        roughnessFactor = clamp(roughnessFactor + envDustRough + ${role === 'turret' ? '0.06' : '0.0'}, 0.20, 0.96);`
      );
  };
}

/**
 * Generates an offline-safe Soviet T-34-85 side-profile SVG thumbnail matching each finish.
 */
export function buildT34LiveryThumbSvg(
  schemeId: string,
  primaryHex: string,
  secondaryHex: string,
  accentHex: string
): string {
  const isWinter = schemeId === 't34-winter';
  const isBerlin = schemeId === 'berlin-1945-stripes';
  const isTwoTone = schemeId === 'late-war-twotone' || schemeId === 'postwar-desert-export';
  const uid = schemeId.replace(/[^a-z0-9]/gi, '');

  const patternSvg = isWinter
    ? `<path d="M26 42 L166 44 L176 58 L32 62 Z" fill="#f1efe9" fill-opacity="0.76"/>
       <path d="M84 22 C110 20, 134 22, 144 38 L78 38 Z" fill="#f4f2ec" fill-opacity="0.74"/>`
    : isBerlin
      ? `<rect x="78" y="29" width="64" height="4.5" fill="#f8fafc" fill-opacity="0.92"/>
         <rect x="106" y="19" width="5" height="9" fill="#f8fafc" fill-opacity="0.92"/>`
      : isTwoTone
        ? `<path d="M36 48 C56 42, 72 56, 98 46 C122 38, 144 52, 166 48 L166 64 L32 64 Z" fill="${secondaryHex}" fill-opacity="0.85"/>
           <path d="M88 22 C104 20, 118 32, 136 26 L144 38 L82 38 Z" fill="${secondaryHex}" fill-opacity="0.85"/>`
        : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 216 92">
  <defs>
    <linearGradient id="t34bg-${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#171b22"/>
      <stop offset="100%" stop-color="#0b0e13"/>
    </linearGradient>
    <clipPath id="t34clip-${uid}">
      <!-- Sloped T-34 hull + bulbous cast turret -->
      <path d="M22 50 L32 42 L134 42 L176 57 L166 64 L26 64 Z M76 39 C80 24, 96 20, 128 21 C140 22, 146 31, 144 39 Z"/>
    </clipPath>
  </defs>
  <rect width="216" height="92" rx="8" fill="url(#t34bg-${uid})"/>
  <line x1="12" y1="79" x2="204" y2="79" stroke="#334155" stroke-width="1.5"/>

  <!-- Christie 5-Wheel Track Perimeter (Raised front idler, 5 large 830mm starfish wheels) -->
  <path d="M31 66 L39 58 L160 56 L172 64 L156 79 L44 79 Z" fill="#27272a" stroke="#52525b" stroke-width="1.2"/>
  <g fill="${primaryHex}" stroke="#18181b" stroke-width="1">
    <circle cx="38" cy="64" r="5.5"/>
    <circle cx="56" cy="71" r="7.2"/><circle cx="77" cy="71" r="7.2"/><circle cx="98" cy="71" r="7.2"/><circle cx="119" cy="71" r="7.2"/><circle cx="140" cy="71" r="7.2"/>
    <circle cx="161" cy="62" r="5.8"/>
  </g>

  <!-- Main Sloped Hull & Enlarged Cast Turret -->
  <g clip-path="url(#t34clip-${uid})">
    <rect x="18" y="16" width="166" height="58" fill="${primaryHex}"/>
    ${patternSvg}
  </g>

  <path d="M22 50 L32 42 L134 42 L176 57 L166 64 L26 64 Z" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1.1"/>
  <!-- External Cylindrical Fuel Drum on Hull Side -->
  <rect x="44" y="45" width="22" height="7" rx="3" fill="${primaryHex}" stroke="rgba(255,255,255,0.25)" stroke-width="0.9"/>
  <!-- Cupola & Turret Outline -->
  <rect x="96" y="14" width="15" height="6.5" rx="1.5" fill="${primaryHex}" stroke="rgba(255,255,255,0.22)" stroke-width="0.9"/>
  <path d="M76 39 C80 24, 96 20, 128 21 C140 22, 146 31, 144 39 Z" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="1.1"/>

  <!-- Smooth 85 mm ZiS-S-53 Barrel (No Muzzle Brake) -->
  <rect x="142" y="25.5" width="12" height="7.5" rx="2" fill="${primaryHex}" stroke="rgba(255,255,255,0.24)" stroke-width="0.8"/>
  <rect x="154" y="27.6" width="49" height="3.4" fill="${accentHex === '#b91c1c' ? primaryHex : '#485040'}" stroke="#1f2937" stroke-width="0.6"/>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
