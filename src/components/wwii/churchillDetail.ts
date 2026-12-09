import * as THREE from 'three';

export type ChurchillLiveryId =
  | 'scc2-khaki-brown'
  | 'scc15-nw-europe'
  | 'ardennes-winter-whitewash'
  | 'mediterranean-light-mud'
  | 'guards-79th-documented'
  | 'postwar-korea-olive';

export function churchillLiveryIdToIndex(schemeId: string): number {
  if (schemeId === 'scc15-nw-europe') return 1;
  if (schemeId === 'ardennes-winter-whitewash') return 2;
  if (schemeId === 'mediterranean-light-mud') return 3;
  if (schemeId === 'guards-79th-documented') return 4;
  if (schemeId === 'postwar-korea-olive') return 5;
  return 0; // scc2-khaki-brown
}

export function isPostWarChurchillScheme(schemeId: string): boolean {
  return schemeId === 'postwar-korea-olive';
}

export interface ChurchillShaderUniforms {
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
 * Generates crisp 512x512 rolled British armour plate & heavy cast steel
 * bump and roughness textures with organic foundry texture and rain streaks.
 */
export function createChurchillArmorSurfaceMaps(): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const rand = seededRand(1944227);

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

  // Heavy rolled-plate & cast turret foundry mottling
  for (let i = 0; i < 90; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rad = 12 + rand() * 44;
    const bShade = rand() > 0.5 ? 'rgba(205,205,205,0.07)' : 'rgba(52,52,52,0.07)';
    const bGrad = bCtx.createRadialGradient(cx, cy, 1, cx, cy, rad);
    bGrad.addColorStop(0, bShade);
    bGrad.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = bGrad;
    bCtx.beginPath();
    bCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    bCtx.fill();

    const rShade = rand() > 0.5 ? 'rgba(212,212,212,0.09)' : 'rgba(68,68,68,0.09)';
    const rGrad = rCtx.createRadialGradient(cx, cy, 1, cx, cy, rad);
    rGrad.addColorStop(0, rShade);
    rGrad.addColorStop(1, 'rgba(152,152,152,0)');
    rCtx.fillStyle = rGrad;
    rCtx.beginPath();
    rCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Fine sand-cast pitting & heavy steel plate grain
  for (let i = 0; i < 3800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const w = 1 + rand() * 2.2;
    const h = 1 + rand() * 2.0;
    bCtx.fillStyle = rand() > 0.45 ? 'rgba(225,225,225,0.08)' : 'rgba(36,36,36,0.085)';
    bCtx.fillRect(x, y, w, h);
  }

  // Vertical damp weather & grease sheen streaks
  for (let i = 0; i < 190; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 8 + rand() * 28;
    rCtx.fillStyle = `rgba(54,54,54,${0.09 + rand() * 0.14})`;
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

export type ChurchillMaterialRole = 'armor' | 'cast' | 'barrel' | 'wheel' | 'track';

function roleToFloat(role: ChurchillMaterialRole): number {
  if (role === 'cast') return 1.0;
  if (role === 'wheel') return 2.0;
  if (role === 'barrel') return 3.0;
  if (role === 'track') return 4.0;
  return 0.0; // 'armor'
}

/**
 * Injects historically verified British Churchill Mk VII finishes:
 * - SCC No. 2 Khaki Brown/Green (Early/Training)
 * - SCC No. 15 British Olive Drab (NW Europe 1944-45)
 * - Winter Chalk Whitewash over SCC 15 (1944-45 Ardennes/Reichswald)
 * - Light Mud / Stone (Tunisia Precedent / Gothic Line Italy)
 * - 1944 Normandy Heavy Infantry Brigade (SCC 15 + SCC 14 Blue-Black)
 * - Korean War Deep Bronze Green [Post-War Finish]
 * Plus British 5-pointed Allied recognition stars & yellow bridge classification disc,
 * weld-edge scratches, lower-hull mud/dust, and rear twin-six exhaust soot.
 */
export function patchChurchillArmorShader(
  mat: THREE.MeshStandardMaterial,
  uniforms: ChurchillShaderUniforms,
  role: ChurchillMaterialRole
) {
  const roleId = roleToFloat(role);
  mat.customProgramCacheKey = () => `churchill-mkvii-pbr-v1`;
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
        varying vec3 vChPos;
        varying vec3 vChNormal;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 cWorldPos4 = modelMatrix * vec4(transformed, 1.0);
        vChPos = (uVehicleInvMatrix * cWorldPos4).xyz;
        vChNormal = normalize(mat3(uVehicleInvMatrix) * mat3(modelMatrix) * objectNormal);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uLiveryIndex;
        uniform float uWeathering;
        uniform float uRoleId;
        uniform vec3 uDustTint;
        varying vec3 vChPos;
        varying vec3 vChNormal;

        float chHash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float chNoise(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(chHash(i + vec3(0,0,0)), chHash(i + vec3(1,0,0)), f.x),
                mix(chHash(i + vec3(0,1,0)), chHash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(chHash(i + vec3(0,0,1)), chHash(i + vec3(1,0,1)), f.x),
                mix(chHash(i + vec3(0,1,1)), chHash(i + vec3(1,1,1)), f.x), f.y), f.z
          );
        }

        float chFbm(vec3 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 3; i++) {
            v += a * chNoise(p);
            p = p * 2.04 + vec3(1.9, 2.3, 3.1);
            a *= 0.5;
          }
          return v;
        }

        float chSdStar5(vec2 p, float r, float rf) {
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
        vec3 p = vChPos;
        float nMacro = chFbm(p * 0.88 + vec3(1.4, 0.9, 2.1));
        float nMid = chFbm(p * 2.55 + vec3(4.9, 2.8, 5.2));
        float nFine = chNoise(p * 14.5);
        int liv = int(uLiveryIndex + 0.5);
        int rid = int(uRoleId + 0.5);

        // Historically verified British AFV pigments (linear light approximations)
        vec3 colScc2Khaki    = vec3(0.118, 0.104, 0.068);
        vec3 colScc2Dark     = vec3(0.088, 0.076, 0.049);
        vec3 colScc15Olive   = vec3(0.086, 0.102, 0.062);
        vec3 colScc15Dark    = vec3(0.064, 0.078, 0.045);
        vec3 colScc14BlueBlk = vec3(0.022, 0.025, 0.029);
        vec3 colWhitewash    = vec3(0.735, 0.728, 0.702);
        vec3 colLightMud     = vec3(0.328, 0.278, 0.184);
        vec3 colLightMudSh   = vec3(0.242, 0.198, 0.125);
        vec3 colKoreaBronze  = vec3(0.056, 0.082, 0.049);
        vec3 colAlliedWhite  = vec3(0.845, 0.838, 0.812);
        vec3 colBridgeAmber  = vec3(0.760, 0.560, 0.115);

        vec3 baseCol = diffuseColor.rgb;

        if (rid <= 2) {
          if (liv == 0) {
            // SCC No. 2 Khaki Brown-Green
            baseCol = mix(colScc2Dark, colScc2Khaki, 0.44 + 0.56 * nMid);
          } else if (liv == 1) {
            // SCC No. 15 1944-45 British Olive Drab
            baseCol = mix(colScc15Dark, colScc15Olive, 0.45 + 0.55 * nMid);
          } else if (liv == 2) {
            // Winter chalk whitewash over SCC 15
            vec3 under = mix(colScc15Dark, colScc15Olive, nMid);
            float washMask = smoothstep(0.33, 0.63, nMacro * 0.70 + nMid * 0.35 - (1.0 - abs(vChNormal.y)) * 0.06);
            float wearHeight = smoothstep(0.42, 0.96, p.y);
            baseCol = mix(under, colWhitewash, clamp(washMask * wearHeight * 1.05, 0.0, 0.92));
          } else if (liv == 3) {
            // Mediterranean / Tunisia Light Mud (with subtle dark green-slate disruptive shadow)
            vec3 mudTone = mix(colLightMudSh, colLightMud, 0.46 + 0.54 * nMacro);
            float mickeyPatch = smoothstep(0.58, 0.72, nMacro * 0.75 + nMid * 0.25);
            baseCol = mix(mudTone, colScc14BlueBlk * 1.25, mickeyPatch * 0.52);
          } else if (liv == 4) {
            // Documented 1944 Normandy SCC 15 + SCC 14 Blue-Black overspray
            vec3 under = mix(colScc15Dark, colScc15Olive, 0.48 + 0.52 * nMid);
            float disrupt = smoothstep(0.50, 0.62, nMacro * 0.72 + nMid * 0.28);
            baseCol = mix(under, colScc14BlueBlk, disrupt * 0.84);
          } else {
            // Post-War Korean War Deep Bronze Green
            baseCol = colKoreaBronze * (0.93 + 0.14 * nMid);
          }

          if (rid == 1) {
            // Heavy cast steel turret texture variation
            baseCol *= (0.93 + 0.14 * nFine);
          }

          // Allied White Recognition Star (Engine/Deck & Frontal Glacis/Panniers) + Yellow Bridge Weight Disc (Front Right)
          if (rid == 0) {
            // Roof air-recognition star on engine deck / front deck
            float deckMask = smoothstep(0.76, 0.94, vChNormal.y) * step(1.44, p.y) * (1.0 - step(1.62, p.y));
            vec2 deckUv = vec2(p.x, p.z + 1.96);
            float dDeckStar = chSdStar5(deckUv, 0.35, 0.382);
            float deckStar = smoothstep(0.015, -0.010, dDeckStar) * deckMask;

            // Flank white recognition star on upper front track pannier skirt (+Z side shoulder z=+2.22, y=1.24)
            float sideMask = smoothstep(0.74, 0.92, abs(vChNormal.x)) * step(1.09, p.y) * (1.0 - step(1.39, p.y));
            vec2 sideUv = vec2(p.z - 2.24, p.y - 1.24);
            float dSideStar = chSdStar5(sideUv, 0.115, 0.382);
            float sideStar = smoothstep(0.010, -0.007, dSideStar) * sideMask;

            float starPaint = max(deckStar, sideStar) * (0.86 + 0.14 * nFine);
            if (liv == 2) starPaint *= 0.60;
            if (liv == 5) starPaint *= 0.35; // Subtle faded post-war markings
            baseCol = mix(baseCol, colAlliedWhite, clamp(starPaint, 0.0, 0.92));

            // British Yellow Bridge Classification Disc ("40" class weight disc on front right horn)
            float frontHornMask = smoothstep(0.72, 0.92, vChNormal.z) * step(1.00, -p.x) * step(0.86, p.y) * (1.0 - step(1.24, p.y));
            float discDist = length(vec2(p.x + 1.26, p.y - 1.05));
            float discMask = smoothstep(0.105, 0.095, discDist) * frontHornMask;
            if (liv != 3) {
              baseCol = mix(baseCol, colBridgeAmber, clamp(discMask * 0.90, 0.0, 0.92));
            }
          }
        } else if (rid == 3) {
          // 75 mm ROQF Mk V Barrel + cylindrical counterweight
          vec3 bCol = liv == 0 ? colScc2Khaki : (liv == 3 ? colLightMud : (liv == 5 ? colKoreaBronze : colScc15Olive));
          vec3 gunSteel = vec3(0.088, 0.092, 0.084);
          float fwdMask = smoothstep(1.9, 3.6, p.z);
          baseCol = mix(bCol, gunSteel, 0.24 + 0.36 * fwdMask);
          if (liv == 2) baseCol = mix(baseCol, colWhitewash, 0.32 * (1.0 - fwdMask) * nMid);
        } else {
          // 20.5-inch Cast Manganese-Steel Track Shoes
          vec3 rawTrack = vec3(0.072, 0.068, 0.064);
          vec3 wornSteel = vec3(0.24, 0.225, 0.21);
          baseCol = mix(rawTrack, wornSteel, smoothstep(0.42, 0.82, nFine) * 0.44);
        }

        // Ground-contact AO under tall track sponsons
        float lowerAO = mix(0.65, 1.0, smoothstep(0.05, 0.88, p.y));
        baseCol *= lowerAO;

        // Rear Twin-Six exhaust soot around z < -3.28
        float exhaustSoot = smoothstep(-3.12, -3.55, p.z) * smoothstep(0.60, 1.45, p.y) * (1.0 - smoothstep(0.45, 0.95, abs(p.x)));
        baseCol = mix(baseCol, vec3(0.026, 0.025, 0.023), exhaustSoot * 0.56);

        // Environmental dust & churned mud along 11 bogie wheels and lower tracks
        float dustHeight = smoothstep(1.36, 0.05, p.y);
        float dustNoise = 0.54 + 0.46 * nMid;
        float trackDustBias = (rid == 4) ? 0.64 : 0.46;
        float dustAmt = dustHeight * dustNoise * uWeathering * trackDustBias;
        baseCol = mix(baseCol, uDustTint, clamp(dustAmt, 0.0, 0.66));

        diffuseColor.rgb = baseCol;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float envDustRough = smoothstep(1.25, 0.05, vChPos.y) * uWeathering * 0.20;
        float koreaGlossBias = (abs(uLiveryIndex - 5.0) < 0.25) ? -0.14 : 0.0;
        float castRoughBias = (abs(uRoleId - 1.0) < 0.25) ? 0.08 : 0.0;
        roughnessFactor = clamp(roughnessFactor + envDustRough + koreaGlossBias + castRoughBias, 0.24, 0.96);`
      );
  };
}

/**
 * Generates an accurate offline-safe Churchill Mk VII side-profile SVG thumbnail
 * featuring the long wrap-around track horns, 11 small bogie wheels, circular side escape door,
 * heavy vertical 152mm frontal casemate, cylindrical all-round cupola, and 75mm Mk V barrel.
 */
export function buildChurchillLiveryThumbSvg(
  schemeId: string,
  primaryHex: string,
  secondaryHex: string,
  accentHex: string
): string {
  const isWinter = schemeId === 'ardennes-winter-whitewash';
  const isDisruptive = schemeId === 'guards-79th-documented' || schemeId === 'mediterranean-light-mud';
  const uid = schemeId.replace(/[^a-z0-9]/gi, '');

  const patternSvg = isWinter
    ? `<path d="M18 44 L186 44 L196 58 L16 58 Z" fill="#f1efe9" fill-opacity="0.78"/>
       <path d="M74 21 L126 21 L129 38 L71 38 Z" fill="#f4f2ec" fill-opacity="0.78"/>`
    : isDisruptive
      ? `<path d="M24 44 C46 39, 72 56, 102 44 C132 36, 158 52, 192 46 L192 61 L20 61 Z" fill="${secondaryHex}" fill-opacity="0.82"/>
         <path d="M76 22 C94 20, 108 32, 126 24 L128 38 L72 38 Z" fill="${secondaryHex}" fill-opacity="0.82"/>`
      : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 216 92">
  <defs>
    <linearGradient id="chbg-${uid}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#171b22"/>
      <stop offset="100%" stop-color="#0b0e13"/>
    </linearGradient>
    <clipPath id="chclip-${uid}">
      <!-- Signature long Churchill hull + 152mm vertical nose + wide cylindrical turret -->
      <path d="M18 52 L24 41 L168 41 L176 47 L176 58 L20 58 Z M71 39 L74 22 L126 22 L129 39 Z"/>
    </clipPath>
  </defs>
  <rect width="216" height="92" rx="8" fill="url(#chbg-${uid})"/>
  <line x1="10" y1="79" x2="206" y2="79" stroke="#334155" stroke-width="1.5"/>

  <!-- Long Wrap-Around Track Horns & Loop (z=-3.5..+3.5 equivalent) -->
  <path d="M12 58 L20 44 L188 44 L196 58 L182 78 L26 78 Z" fill="#27272a" stroke="#52525b" stroke-width="1.2"/>

  <!-- Raised Rear Drive Sprocket, 11 Small Bogie Wheels, Raised Front Idler -->
  <g fill="${primaryHex}" stroke="#18181b" stroke-width="0.9">
    <circle cx="20" cy="56" r="5.6"/>
    <circle cx="34" cy="70" r="3.4"/>
    <circle cx="46" cy="73.5" r="3.4"/><circle cx="58" cy="73.5" r="3.4"/>
    <circle cx="70" cy="73.5" r="3.4"/><circle cx="82" cy="73.5" r="3.4"/>
    <circle cx="94" cy="73.5" r="3.4"/><circle cx="106" cy="73.5" r="3.4"/>
    <circle cx="118" cy="73.5" r="3.4"/><circle cx="130" cy="73.5" r="3.4"/>
    <circle cx="142" cy="73.5" r="3.4"/>
    <circle cx="155" cy="70" r="3.4"/>
    <circle cx="186" cy="56" r="5.6"/>
  </g>

  <!-- Central Hull, Mudguard Shelf & Turret -->
  <g clip-path="url(#chclip-${uid})">
    <rect x="14" y="16" width="180" height="50" fill="${primaryHex}"/>
    ${patternSvg}
  </g>

  <!-- Circular Side Escape Door & Side Air Louvre -->
  <circle cx="123" cy="58" r="6.2" fill="${primaryHex}" stroke="rgba(255,255,255,0.28)" stroke-width="1.0"/>
  <rect x="64" y="53" width="22" height="9" rx="1.5" fill="#1e293b" stroke="rgba(255,255,255,0.20)" stroke-width="0.8"/>

  <!-- White Recognition Star on Forward Track Valance -->
  <polygon points="160,47.5 161.1,50.5 164.2,50.5 161.7,52.3 162.7,55.3 160,53.5 157.3,55.3 158.3,52.3 155.8,50.5 158.9,50.5" fill="${accentHex}" fill-opacity="${isWinter ? '0.68' : '0.92'}"/>

  <!-- Hull & Turret Outlines -->
  <path d="M18 52 L24 41 L168 41 L176 47 L176 58 L20 58 Z" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1.0"/>
  <!-- All-Round Cylindrical Cupola & Rear Turret Bin -->
  <rect x="52" y="25" width="18" height="11" rx="1" fill="${primaryHex}" stroke="rgba(255,255,255,0.22)" stroke-width="0.9"/>
  <rect x="85" y="16" width="17" height="5.5" rx="1.2" fill="${primaryHex}" stroke="rgba(255,255,255,0.22)" stroke-width="0.8"/>
  <path d="M71 39 L74 22 L126 22 L129 39 Z" fill="none" stroke="rgba(255,255,255,0.24)" stroke-width="1.0"/>

  <!-- 75 mm ROQF Mk V Gun with Cylindrical Counterweight Collar -->
  <rect x="128" y="27" width="9" height="7" rx="1.5" fill="${primaryHex}" stroke="rgba(255,255,255,0.24)" stroke-width="0.8"/>
  <rect x="137" y="29" width="38" height="3.0" fill="${primaryHex}" stroke="#1f2937" stroke-width="0.6"/>
  <rect x="171" y="27.8" width="7" height="5.4" rx="1" fill="#374151" stroke="#18181b" stroke-width="0.6"/>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
