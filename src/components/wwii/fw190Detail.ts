import * as THREE from 'three';

export type Fw190LiveryId =
  | 'grau-1944'
  | 'late-reich'
  | 'ostfront-1944'
  | 'jg26-abbeyville';

export interface Fw190LiveryUniform {
  value: number; // 0 = grau-1944, 1 = late-reich, 2 = ostfront-1944, 3 = jg26-abbeyville
}

export function fw190LiveryIdToIndex(schemeId: string): number {
  if (schemeId === 'late-reich') return 1;
  if (schemeId === 'ostfront-1944') return 2;
  if (schemeId === 'jg26-abbeyville') return 3;
  return 0;
}

export function createFw190SurfaceMaps(): {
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

  rCtx.fillStyle = '#626262';
  rCtx.fillRect(0, 0, size, size);

  let s = 1944;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  // Focke-Wulf stressed duralumin panel layout
  const step = 128;
  for (let gx = 0; gx < size; gx += step) {
    for (let gy = 0; gy < size; gy += step) {
      const bVal = 123 + Math.floor((rand() - 0.5) * 9);
      bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.fillRect(gx + 2, gy + 2, step - 4, step - 4);

      const rVal = 144 + Math.floor((rand() - 0.5) * 28);
      rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rCtx.fillRect(gx + 2, gy + 2, step - 4, step - 4);
    }
  }

  // Primary panel seams
  bCtx.strokeStyle = 'rgba(28, 30, 32, 0.72)';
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

  // Gun-bay & engine cowling access hatches
  bCtx.strokeStyle = 'rgba(24, 26, 28, 0.78)';
  bCtx.lineWidth = 1.3;
  for (let gx = 0; gx < size; gx += step * 2) {
    for (let gy = 0; gy < size; gy += step * 2) {
      bCtx.strokeRect(gx + 22, gy + 22, 32, 22);
      rCtx.fillStyle = 'rgb(116, 116, 116)';
      rCtx.fillRect(gx + 22, gy + 22, 32, 22);
    }
  }

  // Flush riveted lap joints & Dzus fastener rows
  bCtx.fillStyle = 'rgba(178, 182, 184, 0.44)';
  for (let line = 0; line < size; line += 64) {
    for (let pos = 4; pos < size; pos += 8) {
      bCtx.fillRect(line + 3.2, pos, 1.4, 1.4);
      bCtx.fillRect(pos, line + 3.2, 1.4, 1.4);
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

const FW190_SHADER_COMMON = /* glsl */ `
  varying vec3 vFwPos;
  varying vec3 vFwNrm;
  uniform float uFwLiveryMode;

  float fwHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float fwNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(fwHash(i + vec2(0.0, 0.0)), fwHash(i + vec2(1.0, 0.0)), u.x),
      mix(fwHash(i + vec2(0.0, 1.0)), fwHash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  // Analytical Luftwaffe Balkenkreuz national insignia
  vec3 fwBalkenkreuz(vec2 uv, float R, vec3 baseCol, inout float rFac, inout float mFac) {
    vec2 q = uv / R;
    if (abs(q.x) > 1.04 || abs(q.y) > 1.04) return baseCol;

    vec3 black = vec3(0.036, 0.038, 0.042);
    vec3 white = vec3(0.90, 0.89, 0.84);

    bool inWhiteX = abs(q.x) < 1.0 && abs(q.y) < 0.30;
    bool inWhiteY = abs(q.y) < 1.0 && abs(q.x) < 0.30;
    if (!inWhiteX && !inWhiteY) return baseCol;

    vec3 col = white;
    bool inInnerX = abs(q.x) < 0.72 && abs(q.y) < 0.17;
    bool inInnerY = abs(q.y) < 0.72 && abs(q.x) < 0.17;
    if (inInnerX || inInnerY) {
      col = black;
    }

    rFac = 0.48;
    mFac = 0.05;
    return mix(baseCol, col, 0.96);
  }

  // Luftwaffe splinter camouflage segmentation mask
  float fwSplinterMask(vec3 p) {
    float ax = abs(p.x);
    float d1 = step(0.0, (p.z - 1.55) * 0.85 + ax * 0.50 - 0.88);
    float d2 = step(0.0, -(p.z - 0.85) * 0.72 + ax * 0.62 - 0.48);
    float d3 = step(0.0, (p.z + 1.25) * 0.92 - ax * 0.46 - 0.28);
    float d4 = step(0.0, (p.z + 2.75) * 0.65 + ax * 0.42);
    return mod(d1 + d2 + d3 + d4, 2.0);
  }

  void fwComputeSurface(
    vec3 p,
    vec3 n,
    out vec3 outCol,
    out float outRough,
    out float outMetal
  ) {
    float absX = abs(p.x);

    // Coordinate-aligned panel grid & stressed-skin rivets
    bool onWing = absX > 0.68;
    float gridA = onWing ? p.x * 1.45 : p.z * 2.05;
    float gridB = onWing ? p.z * 2.15 : p.y * 2.80;
    vec2 cell = vec2(floor(gridA), floor(gridB));
    float panelRnd = fwHash(cell);

    float fx = fract(gridA);
    float fy = fract(gridB);
    float seamDist = min(min(fx, 1.0 - fx), min(fy, 1.0 - fy));
    float seamLine = 1.0 - smoothstep(0.009, 0.023, seamDist);

    float rivetEdge = 1.0 - smoothstep(0.027, 0.047, abs(seamDist - 0.037));
    float rivetSpacing = abs(sin((fx + fy) * 86.0)) > 0.72 ? 1.0 : 0.0;
    float rivetDot = rivetEdge * rivetSpacing;

    // Documented Luftwaffe RLM color palette
    vec3 rlm74 = vec3(0.24, 0.28, 0.25) * (0.93 + panelRnd * 0.12); // Graugrün
    vec3 rlm75 = vec3(0.36, 0.39, 0.40) * (0.93 + panelRnd * 0.12); // Grauviolett
    vec3 rlm76 = vec3(0.56, 0.63, 0.68) * (0.95 + panelRnd * 0.08); // Lichtblau
    vec3 rlm81 = vec3(0.30, 0.24, 0.19) * (0.93 + panelRnd * 0.12); // Braunviolett
    vec3 rlm82 = vec3(0.24, 0.37, 0.20) * (0.93 + panelRnd * 0.12); // Lichtgrün
    vec3 rlm76Late = vec3(0.55, 0.61, 0.56) * (0.95 + panelRnd * 0.08); // Late-war greenish RLM 76
    vec3 rlm04 = vec3(0.84, 0.63, 0.07);                             // Gelb tactical yellow
    vec3 reichRed = vec3(0.68, 0.14, 0.12);
    vec3 bandWhite = vec3(0.90, 0.89, 0.84);

    float rFac = 0.55 + panelRnd * 0.11;
    float mFac = 0.11 + panelRnd * 0.06;

    // Structural regions of Fw 190 A-8 (y=0 sits near canopy sill; fuselage bottom ~ -0.99; wing ~ -0.97..-0.30)
    bool isFuselage = absX < 0.69 && p.z > -3.76 && p.z < 3.74;
    bool isTailFin = isFuselage && p.z < -2.65 && p.y > 0.05;
    bool isUpperWing = onWing && n.y > -0.18;
    bool isUpperSpine = isTailFin || (isFuselage && p.y > -0.04);
    bool isMidFlank = isFuselage && p.y <= -0.04 && p.y > -0.58 && abs(n.x) > 0.35;

    float splinter = fwSplinterMask(p);
    vec3 upperA = rlm74;
    vec3 upperB = rlm75;
    vec3 lowerCol = rlm76;

    if (uFwLiveryMode > 0.5 && uFwLiveryMode < 1.5) {
      // LIVERY 1: Late-War 1944-45 Reich Defence (RLM 81/82 over greenish RLM 76)
      upperA = rlm81;
      upperB = rlm82;
      lowerCol = rlm76Late;
    }

    vec3 upperCamo = mix(upperA, upperB, splinter);
    vec3 col = (isUpperWing || isUpperSpine) ? upperCamo : lowerCol;

    // Classic Fw 190 soft fuselage side mottling (RLM 74/75 or 81/82 spots over RLM 76 flanks)
    if (isMidFlank && p.z > -3.05 && p.z < 2.45) {
      float m1 = fwNoise(vec2(p.z * 3.8 + 1.2, p.y * 4.4));
      float m2 = fwNoise(vec2(p.z * 7.2 - 0.5, p.y * 6.8));
      float mottleMask = smoothstep(0.53, 0.72, m1 * 0.68 + m2 * 0.32);
      vec3 mottleTone = mix(upperA, upperB, smoothstep(0.45, 0.65, m2));
      col = mix(lowerCol, mottleTone, mottleMask * 0.85);
    }

    // Theatre & Unit Markings per documented livery
    if (uFwLiveryMode < 0.5) {
      // LIVERY 0: Standard 1944 Luftwaffe Western Front / Reich Defence (RLM 74/75/76)
      if (isFuselage && p.z > -2.62 && p.z < -2.28 && p.y < 0.25) {
        // Subtle monochrome Reich Defence tail band (grey-white)
        col = bandWhite;
        rFac = 0.52;
      }
      if (isFuselage && p.z > 3.50 && p.y < 0.16) {
        col = mix(col, bandWhite, 0.90); // Narrow white cowling ring accent
        rFac = 0.48;
      }
    } else if (uFwLiveryMode < 1.5) {
      // LIVERY 1: Late-War 1944-45 Reich Defence (RLM 81/82 + Red/White Reich Defence tail band)
      if (isFuselage && p.z > -2.72 && p.z < -2.22 && p.y < 0.25) {
        bool isRedStripe = abs(p.z + 2.47) > 0.085;
        col = isRedStripe ? reichRed : bandWhite;
        rFac = 0.50;
      }
    } else if (uFwLiveryMode < 2.5) {
      // LIVERY 2: Eastern Front Documented Scheme (1944 — Yellow chin, fuselage band & lower wingtips)
      if (isFuselage && p.z > 2.68 && p.y < -0.34) {
        col = rlm04; // Yellow Eastern Front lower engine cowling chin
        rFac = 0.48;
      }
      if (isFuselage && p.z > -2.66 && p.z < -2.24 && p.y < 0.25) {
        col = rlm04; // Yellow Eastern Front fuselage theatre band
        rFac = 0.48;
      }
      if (absX > 4.24 && n.y < -0.15) {
        col = rlm04; // Yellow Eastern Front underwing tactical tips
        rFac = 0.48;
      }
      // Subtle dusty Eastern Front forward airstrip winter/chalky grime along flanks
      if (isUpperSpine || isUpperWing) {
        float dust = smoothstep(0.55, 0.85, fwNoise(vec2(p.z * 2.5, absX * 3.1))) * 0.18;
        col = mix(col, vec3(0.74, 0.72, 0.66), dust);
        rFac = mix(rFac, 0.74, dust);
      }
    } else {
      // LIVERY 3: JG 26 "Schlageter" Operational Reconstruction (Channel / Normandy 1944)
      if (isFuselage && p.z > 2.68 && p.y < -0.34) {
        col = rlm04; // Documented yellow lower cowl chin
        rFac = 0.46;
      }
      if (isFuselage && p.z < -3.62 && p.y > -0.55) {
        col = rlm04; // Yellow rudder trim
        rFac = 0.48;
      }
      // Checkered black/white forward nose ring trim (z: 3.36..3.68)
      if (isFuselage && p.z > 3.38 && p.z < 3.68 && p.y > -0.95) {
        float ang = atan(p.y + 0.416, p.x);
        float chk = mod(floor(ang * 3.82) + floor((p.z - 3.38) * 6.6), 2.0);
        col = chk > 0.5 ? bandWhite : vec3(0.05, 0.055, 0.06);
        rFac = 0.44;
      }
    }

    // 1. Matte Black Non-Slip Wing-Root Walkways (Port & Starboard)
    if (absX > 0.46 && absX < 0.90 && n.y > 0.45 && p.z > 0.42 && p.z < 1.65 && p.y > -0.75) {
      col = vec3(0.055, 0.058, 0.062);
      rFac = 0.86;
      mFac = 0.03;
    }

    // 2. Analytical Luftwaffe Balkenkreuz National Markings
    // Upper Wings
    if (absX > 2.65 && absX < 3.95 && n.y > 0.35 && p.z > 0.88 && p.z < 2.02) {
      col = fwBalkenkreuz(vec2(absX - 3.30, p.z - 1.46), 0.37, col, rFac, mFac);
    }
    // Lower Wings
    if (absX > 2.65 && absX < 3.95 && n.y < -0.35 && p.z > 0.88 && p.z < 2.02) {
      col = fwBalkenkreuz(vec2(absX - 3.30, p.z - 1.46), 0.37, col, rFac, mFac);
    }
    // Aft Fuselage Flanks (Port & Starboard)
    if (isFuselage && abs(n.x) > 0.45 && p.z > -2.14 && p.z < -1.24 && p.y > -0.58 && p.y < 0.04) {
      float sideSign = p.x >= 0.0 ? 1.0 : -1.0;
      col = fwBalkenkreuz(vec2((p.z + 1.69) * sideSign, p.y + 0.27), 0.25, col, rFac, mFac);
    }

    // 3. BMW 801 Lateral Exhaust Soot & Oil Streaks (trailing aft from cooling gills z = 2.58 -> 0.85)
    if (isFuselage && absX > 0.38 && p.z > 0.85 && p.z < 2.60 && p.y > -0.56 && p.y < -0.02) {
      float aftDist = clamp((2.60 - p.z) / 1.75, 0.0, 1.0);
      float plumeHalfH = mix(0.11, 0.22, aftDist);
      float centerY = -0.28 - aftDist * 0.08;
      float vertProfile = 1.0 - smoothstep(plumeHalfH * 0.35, plumeHalfH, abs(p.y - centerY));
      float sootStrength = (1.0 - smoothstep(0.08, 1.0, aftDist)) * vertProfile * 0.74;
      col = mix(col, vec3(0.048, 0.044, 0.040), sootStrength);
      rFac = mix(rFac, 0.88, sootStrength);
    }

    // 4. Bare Duralumin Edge Chipping on Wing Leading Edges & Cowling Fasteners
    if (onWing && p.z > 2.15 && n.z > 0.38) {
      float chip = smoothstep(0.73, 0.88, fwNoise(vec2(p.x * 16.0, p.y * 20.0)));
      col = mix(col, vec3(0.65, 0.68, 0.70), chip * 0.56);
      rFac = mix(rFac, 0.30, chip * 0.56);
      mFac = mix(mFac, 0.72, chip * 0.56);
    }

    // 5. Recessed panel seams & flush rivets
    col = mix(col, col * 0.27, seamLine * 0.50);
    col = mix(col, col * 1.15 + vec3(0.025), rivetDot * 0.24);
    mFac = mix(mFac, 0.38, rivetDot * 0.24);

    outCol = col;
    outRough = clamp(rFac, 0.20, 0.92);
    outMetal = clamp(mFac, 0.02, 0.72);
  }
`;

export function createFw190AirframeSkinMaterial(
  origMat: THREE.Material | null,
  surfaceMaps: { bumpMap: THREE.Texture; roughnessMap: THREE.Texture },
  liveryUniform: Fw190LiveryUniform,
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
    envMapIntensity: 0.92,
    side: doubleSided ? THREE.DoubleSide : (std?.side ?? THREE.FrontSide),
  });

  mat.customProgramCacheKey = () => 'fw190_skin_v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uFwLiveryMode = liveryUniform;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vFwPos;
         varying vec3 vFwNrm;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vFwPos = position;
         vFwNrm = normal;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FW190_SHADER_COMMON}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec3 fwCol;
         float fwRough;
         float fwMetal;
         fwComputeSurface(vFwPos, normalize(vFwNrm), fwCol, fwRough, fwMetal);
         diffuseColor.rgb = fwCol;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         roughnessFactor = clamp(fwRough, 0.20, 0.92);`
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
         metalnessFactor = fwMetal;`
      );
  };

  mat.userData.baseOpacity = 1;
  return mat;
}

// Iconic Luftwaffe RLM 70 spinner with white helical spiral
export function createFw190SpinnerMaterial(
  surfaceMaps: { bumpMap: THREE.Texture; roughnessMap: THREE.Texture },
  liveryUniform: Fw190LiveryUniform
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    bumpMap: surfaceMaps.bumpMap,
    bumpScale: 0.0035,
    roughnessMap: surfaceMaps.roughnessMap,
    roughness: 1.0,
    metalness: 1.0,
    envMapIntensity: 0.98,
  });

  mat.customProgramCacheKey = () => 'fw190_spinner_v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uFwLiveryMode = liveryUniform;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vSpinPos;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vSpinPos = position;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vSpinPos;
         uniform float uFwLiveryMode;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec3 rlm70 = vec3(0.082, 0.105, 0.088);
         vec3 white = vec3(0.91, 0.90, 0.86);
         vec3 yellow = vec3(0.84, 0.63, 0.07);
         vec3 sCol = rlm70;
         float ang = atan(vSpinPos.y + 0.416, vSpinPos.x);
         float t = clamp((vSpinPos.z - 3.64) / 0.60, 0.0, 1.0);
         float spiral = fract((ang / 6.2831853) + t * 1.45);
         if (uFwLiveryMode < 2.5) {
           // Iconic white spiral over RLM 70 Schwarzgrün spinner
           if (spiral < 0.28 && t > 0.08 && t < 0.92) {
             sCol = white;
           }
         } else {
           // JG 26 Western Front: White nose cap with black quartered base
           if (t > 0.56) sCol = white;
           else if (spiral < 0.26) sCol = yellow;
         }
         diffuseColor.rgb = sCol;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         roughnessFactor = 0.34;`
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

export function createFw190PropBladeMaterial(): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.40,
    metalness: 0.34,
    envMapIntensity: 0.90,
  });

  mat.customProgramCacheKey = () => 'fw190_prop_blades_v1';
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vPropPos;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vPropPos = position;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vPropPos;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float radial = length(vec2(vPropPos.x, vPropPos.y + 0.416));
         vec3 bladeCol = vec3(0.08, 0.102, 0.084); // RLM 70 Schwarzgrün VDM metal blade
         if (radial > 1.38) {
           bladeCol = vec3(0.84, 0.64, 0.08); // RLM 04 yellow tip markings
         }
         diffuseColor.rgb = bladeCol;`
      );
  };

  mat.userData.baseOpacity = 1;
  return mat;
}

/**
 * Builds detailed BMW 801D-2 14-cylinder twin-row radial engine exterior (tucked behind
 * the 12-blade cooling fan at (0, -0.416, 3.45..3.56)), twin MG 131 upper cowl troughs,
 * four wing-mounted 20mm MG 151/20 cannon barrels, wing pitot probe, and cockpit
 * Revi 16B gunsight + armored pilot restraint details.
 */
export function buildFw190EngineAndCockpitDetails(
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'fw190EngineAndCockpitGroup';

  const crankcaseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#464d54',
      roughness: 0.42,
      metalness: 0.78,
      envMapIntensity: 0.95,
    })
  );
  const cylinderIronMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#25292e',
      roughness: 0.56,
      metalness: 0.72,
      envMapIntensity: 0.85,
    })
  );
  const pushrodChromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#9aa3ac',
      roughness: 0.24,
      metalness: 0.88,
      envMapIntensity: 1.15,
    })
  );
  const gunSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#202428',
      roughness: 0.34,
      metalness: 0.84,
      envMapIntensity: 0.94,
    })
  );
  const rlm66Mat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#262a2f',
      roughness: 0.72,
      metalness: 0.24,
    })
  );
  const harnessMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#766b58',
      roughness: 0.86,
      metalness: 0.04,
    })
  );
  const sightGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#a8d4e0',
      roughness: 0.08,
      metalness: 0.08,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    })
  );

  // 1. BMW 801D-2 14-Cylinder Twin-Row Radial Engine Core (centered at x=0, y=-0.416, z=3.49)
  const hubY = -0.416;
  const crankCase = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.18, 0.21, 0.14, 20)),
    crankcaseMat
  );
  crankCase.rotation.x = Math.PI / 2;
  crankCase.position.set(0, hubY, 3.51);
  crankCase.name = 'fw190_bmw801_crankcase';
  root.add(crankCase);

  const ignitionRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.22, 0.016, 8, 24)),
    pushrodChromeMat
  );
  ignitionRing.position.set(0, hubY, 3.54);
  ignitionRing.name = 'fw190_bmw801_ignition_ring';
  root.add(ignitionRing);

  // Dark cowl baffle ring behind cylinders
  const baffleDisc = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.43, 24)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: '#111417',
        roughness: 0.9,
        metalness: 0.2,
      })
    )
  );
  baffleDisc.position.set(0, hubY, 3.43);
  baffleDisc.name = 'fw190_bmw801_baffle';
  root.add(baffleDisc);

  const cylGeo = trackGeo(new THREE.CylinderGeometry(0.058, 0.054, 0.16, 12));
  const headGeo = trackGeo(new THREE.BoxGeometry(0.085, 0.055, 0.085));
  const rodGeo = trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.15, 6));

  // Front row (7 cylinders) + staggered rear row (7 cylinders)
  for (let row = 0; row < 2; row++) {
    const zPos = row === 0 ? 3.515 : 3.465;
    const angleOffset = row === 0 ? 0 : Math.PI / 7;
    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2 + angleOffset;
      const bank = new THREE.Group();
      bank.position.set(0, hubY, zPos);
      bank.rotation.z = ang;

      const barrel = new THREE.Mesh(cylGeo, cylinderIronMat);
      barrel.position.set(0, 0.29, 0);
      barrel.name = 'fw190_bmw801_cylinder';
      bank.add(barrel);

      const rockerHead = new THREE.Mesh(headGeo, crankcaseMat);
      rockerHead.position.set(0, 0.385, 0);
      rockerHead.name = 'fw190_bmw801_rocker';
      bank.add(rockerHead);

      if (row === 0) {
        for (const rx of [-0.024, 0.024]) {
          const rod = new THREE.Mesh(rodGeo, pushrodChromeMat);
          rod.position.set(rx, 0.295, 0.044);
          rod.name = 'fw190_bmw801_pushrod';
          bank.add(rod);
        }
      }
      root.add(bank);
    }
  }

  // 2. Fw 190 A-8 Armament: Twin MG 131 Nose Barrels + Four 20mm MG 151/20 Wing Cannon Barrels
  const mg131Geo = trackGeo(new THREE.CylinderGeometry(0.014, 0.017, 0.28, 10));
  for (const gx of [-0.115, 0.115]) {
    const mg = new THREE.Mesh(mg131Geo, gunSteelMat);
    mg.rotation.x = Math.PI / 2;
    mg.position.set(gx, 0.195, 2.52);
    mg.name = 'fw190_mg131_nose_gun';
    root.add(mg);
  }

  // Inboard wing-root MG 151/20 cannons (x = ±0.64) & outboard MG 151/20 cannons (x = ±2.04)
  const cannonInboardGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.020, 0.26, 10));
  const cannonOutboardGeo = trackGeo(new THREE.CylinderGeometry(0.015, 0.021, 0.34, 10));
  for (const sx of [-1, 1]) {
    const rootCannon = new THREE.Mesh(cannonInboardGeo, gunSteelMat);
    rootCannon.rotation.x = Math.PI / 2;
    rootCannon.position.set(sx * 0.64, -0.715, 2.89);
    rootCannon.name = 'fw190_mg151_inboard_cannon';
    root.add(rootCannon);

    const outCannon = new THREE.Mesh(cannonOutboardGeo, gunSteelMat);
    outCannon.rotation.x = Math.PI / 2;
    outCannon.position.set(sx * 2.04, -0.695, 2.40);
    outCannon.name = 'fw190_mg151_outboard_cannon';
    root.add(outCannon);
  }

  // Starboard Wing Pitot Probe
  const pitot = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.008, 0.011, 0.42, 8)),
    pushrodChromeMat
  );
  pitot.rotation.x = Math.PI / 2;
  pitot.position.set(-3.72, -0.58, 1.88);
  pitot.name = 'fw190_pitot_tube';
  root.add(pitot);

  // 3. Cockpit Details: Revi 16B Reflector Gunsight & Pilot Seat Harness Straps
  const reviMount = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.055, 0.095)), rlm66Mat);
  reviMount.position.set(0, 0.22, 1.11);
  reviMount.name = 'fw190_cockpit_revi';
  root.add(reviMount);

  const reviGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.068, 0.065, 0.008)), sightGlassMat);
  reviGlass.position.set(0, 0.265, 1.095);
  reviGlass.rotation.x = -0.64;
  reviGlass.name = 'fw190_cockpit_revi_glass';
  root.add(reviGlass);

  // Pilot Seat Restraint Harnesses
  for (const hx of [-0.075, 0.075]) {
    const strap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.035, 0.34, 0.016)), harnessMat);
    strap.position.set(hx, -0.11, 0.56);
    strap.rotation.x = -0.22;
    strap.name = 'fw190_cockpit_harness';
    root.add(strap);
  }

  return root;
}
