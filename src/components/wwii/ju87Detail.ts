import * as THREE from 'three';

export type Ju87LiveryId =
  | 'splinter-1940'
  | 'med-tropical'
  | 'winter-ostfront'
  | 'stg2-immelmann';

export interface Ju87LiveryUniform {
  value: number; // 0 = splinter-1940, 1 = med-tropical, 2 = winter-ostfront, 3 = stg2-immelmann
}

export function ju87LiveryIdToIndex(schemeId: string): number {
  if (schemeId === 'med-tropical') return 1;
  if (schemeId === 'winter-ostfront') return 2;
  if (schemeId === 'stg2-immelmann') return 3;
  return 0;
}

export function createJu87SurfaceMaps(): {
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

  let s = 1939;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  // Stressed Junkers sheet-metal panel plating with subtle oil-canning & roughness variation
  const step = 128;
  for (let gx = 0; gx < size; gx += step) {
    for (let gy = 0; gy < size; gy += step) {
      const bVal = 123 + Math.floor((rand() - 0.5) * 9);
      bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.fillRect(gx + 2, gy + 2, step - 4, step - 4);

      const rVal = 148 + Math.floor((rand() - 0.5) * 30);
      rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rCtx.fillRect(gx + 2, gy + 2, step - 4, step - 4);
    }
  }

  // Primary panel seams & inspection access plates
  bCtx.strokeStyle = 'rgba(30, 34, 30, 0.72)';
  bCtx.lineWidth = 1.5;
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

  // Sub-panel stringer ribs
  bCtx.strokeStyle = 'rgba(48, 52, 48, 0.42)';
  bCtx.lineWidth = 0.9;
  for (let i = 64; i < size; i += step) {
    bCtx.beginPath();
    bCtx.moveTo(i, 0);
    bCtx.lineTo(i, size);
    bCtx.stroke();
    bCtx.beginPath();
    bCtx.moveTo(0, i);
    bCtx.lineTo(size, i);
    bCtx.stroke();
  }

  // Inspection hatches
  bCtx.strokeStyle = 'rgba(26, 28, 26, 0.75)';
  bCtx.lineWidth = 1.3;
  for (let gx = 0; gx < size; gx += step * 2) {
    for (let gy = 0; gy < size; gy += step * 2) {
      bCtx.strokeRect(gx + 26, gy + 26, 26, 20);
      rCtx.fillStyle = 'rgb(122, 122, 122)';
      rCtx.fillRect(gx + 26, gy + 26, 26, 20);
    }
  }

  // Junkers domed & flush rivet lines along panel perimeters and ribs
  bCtx.fillStyle = 'rgba(176, 180, 176, 0.46)';
  for (let line = 0; line < size; line += 64) {
    for (let pos = 4; pos < size; pos += 8) {
      bCtx.fillRect(line + 3.2, pos, 1.5, 1.5);
      bCtx.fillRect(pos, line + 3.2, 1.5, 1.5);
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

const JU87_SHADER_COMMON = /* glsl */ `
  varying vec3 vStukaPos;
  varying vec3 vStukaNrm;
  uniform float uJu87LiveryMode;

  float stukaHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float stukaNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(stukaHash(i + vec2(0.0, 0.0)), stukaHash(i + vec2(1.0, 0.0)), u.x),
      mix(stukaHash(i + vec2(0.0, 1.0)), stukaHash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  // Analytical Luftwaffe Balkenkreuz national insignia
  vec3 stukaBalkenkreuz(vec2 uv, float R, vec3 baseCol, inout float rFac, inout float mFac) {
    vec2 q = uv / R;
    if (abs(q.x) > 1.04 || abs(q.y) > 1.04) return baseCol;

    vec3 black = vec3(0.038, 0.040, 0.042);
    vec3 white = vec3(0.89, 0.88, 0.83);

    bool inWhiteX = abs(q.x) < 1.0 && abs(q.y) < 0.30;
    bool inWhiteY = abs(q.y) < 1.0 && abs(q.x) < 0.30;
    if (!inWhiteX && !inWhiteY) return baseCol;

    vec3 col = white;
    bool inInnerX = abs(q.x) < 0.72 && abs(q.y) < 0.17;
    bool inInnerY = abs(q.y) < 0.72 && abs(q.x) < 0.17;
    if (inInnerX || inInnerY) {
      col = black;
    }

    rFac = 0.50;
    mFac = 0.05;
    return mix(baseCol, col, 0.96);
  }

  // Crisp angular Luftwaffe RLM 70/71 geometric splinter mask
  float stukaSplinterMask(vec3 p) {
    float ax = abs(p.x);
    // Sharp straight-edged polygonal transitions across gull wings & fuselage
    float d1 = step(0.0, (p.z - 1.15) * 0.85 + ax * 0.52 - 0.95);
    float d2 = step(0.0, -(p.z - 0.45) * 0.70 + ax * 0.62 - 0.55);
    float d3 = step(0.0, (p.z + 1.40) * 0.92 - ax * 0.48 - 0.32);
    float d4 = step(0.0, (p.z + 2.85) * 0.65 + ax * 0.40);
    return mod(d1 + d2 + d3 + d4, 2.0);
  }

  void stukaComputeSurface(
    vec3 p,
    vec3 n,
    out vec3 outCol,
    out float outRough,
    out float outMetal
  ) {
    float absX = abs(p.x);

    // Coordinate-aligned aircraft panel grid (riveted stressed aluminum skins)
    bool onWing = absX > 0.40 && p.y > -0.45;
    float gridA = onWing ? p.x * 1.45 : p.z * 1.95;
    float gridB = onWing ? p.z * 2.15 : p.y * 2.75;
    vec2 cell = vec2(floor(gridA), floor(gridB));
    float panelRnd = stukaHash(cell);

    float fx = fract(gridA);
    float fy = fract(gridB);
    float seamDist = min(min(fx, 1.0 - fx), min(fy, 1.0 - fy));
    float seamLine = 1.0 - smoothstep(0.009, 0.024, seamDist);

    // Flush & domed rivet dot lines flanking panel seams
    float rivetEdge = 1.0 - smoothstep(0.028, 0.048, abs(seamDist - 0.038));
    float rivetSpacing = abs(sin((fx + fy) * 85.0)) > 0.72 ? 1.0 : 0.0;
    float rivetDot = rivetEdge * rivetSpacing;

    // Classic Luftwaffe RLM palette
    vec3 rlm70 = vec3(0.105, 0.138, 0.108) * (0.93 + panelRnd * 0.12); // Schwarzgrün
    vec3 rlm71 = vec3(0.195, 0.242, 0.172) * (0.93 + panelRnd * 0.12); // Dunkelgrün
    vec3 rlm65 = vec3(0.45, 0.58, 0.67) * (0.95 + panelRnd * 0.08);   // Hellblau
    vec3 rlm79 = vec3(0.62, 0.46, 0.28) * (0.93 + panelRnd * 0.12);   // Sandgelb
    vec3 rlm80 = vec3(0.21, 0.26, 0.16) * (0.93 + panelRnd * 0.12);   // Olivgrün
    vec3 rlm78 = vec3(0.46, 0.60, 0.71) * (0.95 + panelRnd * 0.08);   // Himmelblau
    vec3 rlm04 = vec3(0.84, 0.63, 0.07);                              // Gelb tactical yellow
    vec3 whiteDistemper = vec3(0.86, 0.85, 0.81);
    vec3 bandWhite = vec3(0.90, 0.89, 0.85);

    float rFac = 0.57 + panelRnd * 0.11;
    float mFac = 0.09 + panelRnd * 0.05;

    // Identify major structural regions of Ju 87B-2
    bool isWheelSpat = absX > 0.94 && p.y < -0.44;
    bool isFuselageBody = absX < 0.40 && !isWheelSpat;
    bool isTailFin = isFuselageBody && p.y > 0.54 && p.z < -2.45;
    bool isDiveBrake = p.y < -0.18 && absX > 1.38 && absX < 2.72 && p.z > 1.25 && p.z < 1.54;
    bool isUpperSkin = isTailFin || (isFuselageBody ? p.y > -0.06 : (!isWheelSpat && n.y > -0.22));
    if (isDiveBrake) isUpperSkin = false;

    float splinter = stukaSplinterMask(p);
    vec3 splinterUpper = mix(rlm70, rlm71, splinter);
    vec3 col = isUpperSkin ? splinterUpper : rlm65;

    if (uJu87LiveryMode < 0.5) {
      // LIVERY 0: 1940 Battle of Britain / Channel Front Splinter (RLM 70/71 over RLM 65 + Yellow Tactical)
      if (isFuselageBody && p.z > 2.95) {
        col = rlm04; // Yellow nose cowling
        rFac = 0.46;
      } else if (isFuselageBody && p.z < -3.24 && p.y > -0.02) {
        col = rlm04; // Yellow rudder
        rFac = 0.48;
      } else if (absX > 4.46 && p.y > -0.3) {
        col = rlm04; // Yellow Channel wingtips
        rFac = 0.48;
      } else if (isWheelSpat && p.z > 2.02 && p.y > -0.92) {
        col = mix(rlm65, rlm04, 0.88); // Yellow spat nose cap accent
        rFac = 0.52;
      }
    } else if (uJu87LiveryMode < 1.5) {
      // LIVERY 1: Mediterranean / North Africa Tropical (RLM 79 Sandgelb / RLM 80 Olivgrün over RLM 78)
      if (isUpperSkin) {
        float mottle = smoothstep(0.54, 0.72, stukaNoise(vec2(p.z * 3.1 + absX * 1.4, absX * 2.8 - p.y * 2.1)));
        col = mix(rlm79, rlm80, mottle * 0.82);
        rFac = 0.64 + panelRnd * 0.1;
      } else {
        col = rlm78;
        rFac = 0.60;
      }
      // White Mediterranean theatre rear fuselage band & white wingtips
      if (isFuselageBody && p.z > -2.85 && p.z < -2.42 && p.y < 0.56) {
        col = bandWhite;
        rFac = 0.54;
      }
      if (absX > 4.58 && p.y > -0.3) {
        col = bandWhite;
        rFac = 0.54;
      }
    } else if (uJu87LiveryMode < 2.5) {
      // LIVERY 2: Eastern Front Winter Whitewash (1941-42) over RLM 70/71 Splinter
      if (isUpperSkin) {
        float brushNoise = stukaNoise(vec2(p.z * 4.2 + p.x * 2.4, p.x * 3.8 + p.y * 3.0));
        float panelWear = smoothstep(0.28, 0.78, brushNoise * 0.75 + panelRnd * 0.35);
        col = mix(splinterUpper, whiteDistemper, clamp(0.48 + panelWear * 0.52, 0.0, 0.94));
        rFac = mix(0.60, 0.78, panelWear);
      } else {
        col = rlm65;
      }
      // Eastern Front yellow tactical fuselage band, lower wingtips & chin cowl
      if (isFuselageBody && p.z > -2.85 && p.z < -2.42 && p.y < 0.56) {
        col = rlm04;
        rFac = 0.50;
      }
      if (absX > 4.26 && n.y < -0.15) {
        col = rlm04;
        rFac = 0.50;
      }
      if (isFuselageBody && p.z > 3.08 && p.y < 0.08) {
        col = rlm04;
        rFac = 0.48;
      }
    } else {
      // LIVERY 3: StG 2 "Immelmann" Unit Reconstruction (RLM 70/71 Splinter + Yellow Chin/Tips)
      if (isFuselageBody && p.z > 2.75 && p.y < 0.08) {
        col = rlm04; // Documented StG 2 yellow chin radiator cowl
        rFac = 0.46;
      } else if (isFuselageBody && p.z > -2.85 && p.z < -2.50 && p.y < 0.54) {
        col = mix(rlm04, vec3(0.74, 0.16, 0.12), step(0.5, fract((p.z + 2.85) * 4.5))); // Documented unit tail band trim
        rFac = 0.48;
      } else if (absX > 4.46 && n.y < -0.15) {
        col = rlm04;
        rFac = 0.48;
      }
    }

    // 1. Matte Black Non-Slip Wing-Root Walkways (Port & Starboard gull wing inner chord)
    if (absX > 0.36 && absX < 0.84 && p.z > 0.12 && p.z < 1.32 && n.y > 0.45 && p.y > -0.35) {
      col = vec3(0.06, 0.064, 0.068);
      rFac = 0.86;
      mFac = 0.03;
    }

    // 2. Analytical Luftwaffe Balkenkreuz National Markings
    // Upper Wings
    if (absX > 2.65 && absX < 3.95 && n.y > 0.35 && p.z > 0.52 && p.z < 1.56) {
      col = stukaBalkenkreuz(vec2(absX - 3.30, p.z - 1.04), 0.36, col, rFac, mFac);
    }
    // Lower Wings
    if (absX > 2.65 && absX < 3.95 && n.y < -0.35 && p.z > 0.52 && p.z < 1.56) {
      col = stukaBalkenkreuz(vec2(absX - 3.30, p.z - 1.04), 0.36, col, rFac, mFac);
    }
    // Aft Fuselage Flanks (Port & Starboard)
    if (isFuselageBody && abs(n.x) > 0.45 && p.z > -2.35 && p.z < -1.48 && p.y > -0.05 && p.y < 0.52) {
      float sideSign = p.x >= 0.0 ? 1.0 : -1.0;
      col = stukaBalkenkreuz(vec2((p.z + 1.92) * sideSign, p.y - 0.21), 0.25, col, rFac, mFac);
    }

    // 3. Jumo 211 Inverted V-12 Ejector Exhaust Soot & Oil Streaks (aft of z = 3.18)
    if (isFuselageBody && absX > 0.23 && p.z > 1.05 && p.z < 3.18 && p.y > -0.18 && p.y < 0.16) {
      float aftDist = clamp((3.18 - p.z) / 2.13, 0.0, 1.0);
      float plumeHalfH = mix(0.055, 0.145, aftDist);
      float centerY = -0.01 - aftDist * 0.04;
      float vertProfile = 1.0 - smoothstep(plumeHalfH * 0.35, plumeHalfH, abs(p.y - centerY));
      float sootStrength = (1.0 - smoothstep(0.12, 1.0, aftDist)) * vertProfile * 0.72;
      col = mix(col, vec3(0.05, 0.046, 0.042), sootStrength);
      rFac = mix(rFac, 0.88, sootStrength);
    }

    // 4. Subtle Field Weathering: Gull-wing leading edge paint chipping & wheel spat mud speckling
    if (onWing && p.z > 1.76 && n.z > 0.42) {
      float chip = smoothstep(0.72, 0.86, stukaNoise(vec2(p.x * 16.0, p.y * 22.0)));
      col = mix(col, vec3(0.62, 0.65, 0.67), chip * 0.55);
      rFac = mix(rFac, 0.32, chip * 0.55);
      mFac = mix(mFac, 0.68, chip * 0.55);
    }
    if (isWheelSpat && p.y < -0.95) {
      float mud = smoothstep(0.55, 0.85, stukaNoise(vec2(p.z * 9.0, p.y * 12.0))) * 0.32;
      col = mix(col, vec3(0.26, 0.22, 0.16), mud);
      rFac = mix(rFac, 0.90, mud);
    }

    // 5. Recessed panel seams & metallic rivet highlights
    col = mix(col, col * 0.28, seamLine * 0.52);
    col = mix(col, col * 1.16 + vec3(0.03), rivetDot * 0.26);
    mFac = mix(mFac, 0.36, rivetDot * 0.25);

    outCol = col;
    outRough = clamp(rFac, 0.20, 0.92);
    outMetal = clamp(mFac, 0.02, 0.72);
  }
`;

export function createJu87AirframeSkinMaterial(
  origMat: THREE.Material | null,
  surfaceMaps: { bumpMap: THREE.Texture; roughnessMap: THREE.Texture },
  liveryUniform: Ju87LiveryUniform,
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
    envMapIntensity: 0.9,
    side: doubleSided ? THREE.DoubleSide : (std?.side ?? THREE.FrontSide),
  });

  mat.customProgramCacheKey = () => 'ju87_skin_v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uJu87LiveryMode = liveryUniform;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vStukaPos;
         varying vec3 vStukaNrm;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vStukaPos = position;
         vStukaNrm = normal;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${JU87_SHADER_COMMON}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec3 stukaCol;
         float stukaRough;
         float stukaMetal;
         stukaComputeSurface(vStukaPos, normalize(vStukaNrm), stukaCol, stukaRough, stukaMetal);
         diffuseColor.rgb = stukaCol;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         roughnessFactor = clamp(stukaRough, 0.20, 0.92);`
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
         metalnessFactor = stukaMetal;`
      );
  };

  mat.userData.baseOpacity = 1;
  return mat;
}

// Dedicated painted RLM 70/71/65/04 material for the Ju 87B-2 VS 11 propeller spinner & blades
export function createJu87SpinnerMaterial(
  surfaceMaps: { bumpMap: THREE.Texture; roughnessMap: THREE.Texture },
  liveryUniform: Ju87LiveryUniform
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    bumpMap: surfaceMaps.bumpMap,
    bumpScale: 0.004,
    roughnessMap: surfaceMaps.roughnessMap,
    roughness: 1.0,
    metalness: 1.0,
    envMapIntensity: 0.98,
  });

  mat.customProgramCacheKey = () => 'ju87_spinner_v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uJu87LiveryMode = liveryUniform;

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
         uniform float uJu87LiveryMode;`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec3 rlm70 = vec3(0.085, 0.11, 0.088);
         vec3 whiteCap = vec3(0.90, 0.89, 0.85);
         vec3 yellowCap = vec3(0.84, 0.63, 0.07);
         vec3 redCap = vec3(0.72, 0.14, 0.11);
         vec3 sCol = rlm70;
         if (uJu87LiveryMode < 0.5) {
           // 1940 Battle of Britain: RLM 70 with yellow tip
           if (vSpinPos.z > 3.87) sCol = yellowCap;
         } else if (uJu87LiveryMode < 1.5) {
           // Mediterranean: White spinner band
           if (vSpinPos.z > 3.84) sCol = whiteCap;
         } else if (uJu87LiveryMode < 2.5) {
           // Eastern Front: Whitewashed tip
           if (vSpinPos.z > 3.76) sCol = whiteCap;
         } else {
           // StG 2 Immelmann: Split red & yellow nose cone
           if (vSpinPos.z > 3.84) sCol = yellowCap;
           else if (vSpinPos.z > 3.70) sCol = redCap;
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
         metalnessFactor = 0.34;`
      );
  };

  mat.userData.baseOpacity = 1;
  return mat;
}

export function createJu87PropBladeMaterial(): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.42,
    metalness: 0.24,
    envMapIntensity: 0.86,
  });

  mat.customProgramCacheKey = () => 'ju87_prop_blades_v1';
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
         float radial = length(vec2(vPropPos.x, vPropPos.y - 0.133));
         vec3 bladeCol = vec3(0.085, 0.112, 0.086); // RLM 70 Schwarzgrün wooden VS 11 paddle blade
         if (radial > 0.78) {
           bladeCol = vec3(0.84, 0.64, 0.08); // High-visibility RLM 04 yellow blade tips
         }
         diffuseColor.rgb = bladeCol;`
      );
  };

  mat.userData.baseOpacity = 1;
  return mat;
}

function createInstrumentDialTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Matte RLM 66 Schwarzgrau Luftwaffe cockpit panel
  ctx.fillStyle = '#24282b';
  ctx.fillRect(0, 0, 512, 256);

  const dials = [
    { x: 96, y: 84, r: 44, label: 'km/h', needle: -0.7 },
    { x: 204, y: 78, r: 48, label: 'HORIZ', needle: 0.12 },
    { x: 312, y: 78, r: 46, label: 'ALT m', needle: 1.1 },
    { x: 416, y: 84, r: 42, label: 'U/min', needle: -0.2 },
    { x: 148, y: 186, r: 36, label: 'VARIO', needle: 0.4 },
    { x: 256, y: 186, r: 40, label: 'KURS', needle: -1.4 },
    { x: 364, y: 186, r: 36, label: 'ATA', needle: 0.8 },
  ];

  dials.forEach((d) => {
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fillStyle = '#0e1114';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#5b6268';
    ctx.stroke();

    // Tick marks
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(d.x + Math.cos(a) * (d.r - 9), d.y + Math.sin(a) * (d.r - 9));
      ctx.lineTo(d.x + Math.cos(a) * (d.r - 3), d.y + Math.sin(a) * (d.r - 3));
      ctx.strokeStyle = i % 3 === 0 ? '#e5e7eb' : '#9ca3af';
      ctx.lineWidth = i % 3 === 0 ? 2 : 1;
      ctx.stroke();
    }

    // Indicator needle
    ctx.beginPath();
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(
      d.x + Math.cos(d.needle) * (d.r - 10),
      d.y + Math.sin(d.needle) * (d.r - 10)
    );
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#d1d5db';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(d.label, d.x, d.y + 18);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the detailed Ju 87B-2 two-seat greenhouse cockpit interior (strictly bounded within
 * fuselage cavity |x| <= 0.22, y in [0.18..0.82], z in [0.02..1.44]) plus recessed Jumo 211
 * chin radiator louver slats (z = 3.28..3.46, y = -0.32..-0.05).
 */
export function buildJu87InteriorAndDetails(
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'ju87InteriorAndDetailsGroup';

  const rlm02Mat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#4e544a', // RLM 02 Grau interior structure
      roughness: 0.68,
      metalness: 0.25,
    })
  );
  const rlm66Mat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#25292d', // RLM 66 Schwarzgrau instrument shroud & console
      roughness: 0.72,
      metalness: 0.22,
    })
  );
  const leatherMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#3a281d', // Saddle-brown leather seat pad & headrest
      roughness: 0.82,
      metalness: 0.05,
    })
  );
  const steelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#22262b',
      roughness: 0.42,
      metalness: 0.75,
    })
  );
  const dialTex = trackTex(createInstrumentDialTexture());
  const dialFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: dialTex,
      roughness: 0.38,
      metalness: 0.14,
      emissive: '#1e293b',
      emissiveIntensity: 0.12,
    })
  );
  const diveWindowMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#a8cad8',
      roughness: 0.12,
      metalness: 0.08,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
  );

  // 1. Cockpit Tub Floor & Side Consoles (z: 0.04 .. 1.42)
  const floorDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.41, 0.03, 1.32)), rlm02Mat);
  floorDeck.position.set(0, 0.20, 0.72);
  floorDeck.name = 'ju87_cockpit_floor';
  root.add(floorDeck);

  // Glazed ventral dive-aiming floor window ahead of rudder bar
  const floorWindow = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.18, 0.24)), diveWindowMat);
  floorWindow.rotation.x = -Math.PI / 2;
  floorWindow.position.set(0, 0.22, 1.24);
  floorWindow.name = 'ju87_cockpit_dive_window';
  root.add(floorWindow);

  for (const sx of [-0.205, 0.205]) {
    const consoleSide = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.24, 1.26)), rlm66Mat);
    consoleSide.position.set(sx, 0.34, 0.72);
    consoleSide.name = 'ju87_cockpit_console';
    root.add(consoleSide);
  }

  // Port throttle quadrant lever
  const throttleBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.06, 0.14)), steelMat);
  throttleBox.position.set(0.17, 0.46, 1.06);
  throttleBox.name = 'ju87_cockpit_throttle';
  root.add(throttleBox);

  // 2. Forward Pilot Armored Bucket Seat & Harness (z = 0.74)
  const pilotCushion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.05, 0.26)), leatherMat);
  pilotCushion.position.set(0, 0.26, 0.84);
  pilotCushion.name = 'ju87_cockpit_pilot_seat';
  root.add(pilotCushion);

  const pilotBackrest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.36, 0.045)), rlm02Mat);
  pilotBackrest.position.set(0, 0.44, 0.71);
  pilotBackrest.rotation.x = -0.16;
  pilotBackrest.name = 'ju87_cockpit_pilot_armor';
  root.add(pilotBackrest);

  const pilotHeadrest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.12, 0.05)), leatherMat);
  pilotHeadrest.position.set(0, 0.65, 0.68);
  pilotHeadrest.name = 'ju87_cockpit_headrest';
  root.add(pilotHeadrest);

  // Control Column (Stick) & Grip
  const stickShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.015, 0.28, 10)), steelMat);
  stickShaft.position.set(0, 0.34, 1.08);
  stickShaft.rotation.x = 0.14;
  stickShaft.name = 'ju87_cockpit_stick';
  root.add(stickShaft);

  // 3. Forward Instrument Panel & Revi C/12D Reflector Sight (z = 1.32)
  const instShroud = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.40, 0.22, 0.08)), rlm66Mat);
  instShroud.position.set(0, 0.56, 1.33);
  instShroud.name = 'ju87_cockpit_panel';
  root.add(instShroud);

  const instFace = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.36, 0.18)), dialFaceMat);
  instFace.position.set(0, 0.56, 1.289);
  instFace.rotation.y = Math.PI; // Face aft (-Z) toward pilot!
  instFace.name = 'ju87_cockpit_dials';
  root.add(instFace);

  // Revi C/12D Reflector Gunsight
  const reviBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.045, 0.08)), steelMat);
  reviBody.position.set(0, 0.70, 1.32);
  reviBody.name = 'ju87_cockpit_revi';
  root.add(reviBody);

  const reviGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.055, 0.055, 0.008)), diveWindowMat);
  reviGlass.position.set(0, 0.74, 1.31);
  reviGlass.rotation.x = -0.62;
  reviGlass.name = 'ju87_cockpit_revi_glass';
  root.add(reviGlass);

  // 4. Tubular Turnover Rollover Pylon between Pilot & Rear Gunner (z = 0.56)
  for (const sx of [-0.15, 0.15]) {
    const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.017, 0.48, 8)), rlm02Mat);
    leg.position.set(sx * 0.65, 0.54, 0.56);
    leg.rotation.z = sx > 0 ? 0.32 : -0.32;
    leg.name = 'ju87_cockpit_rollbar';
    root.add(leg);
  }
  const crashCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.10, 0.05, 0.09)), rlm66Mat);
  crashCap.position.set(0, 0.76, 0.56);
  crashCap.name = 'ju87_cockpit_rollcap';
  root.add(crashCap);

  // 5. Rear Observer / Radio Operator Station & FuG Radio Rack (z = 0.08..0.48)
  const radioRack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.24, 0.10)), rlm66Mat);
  radioRack.position.set(0, 0.38, 0.46);
  radioRack.name = 'ju87_cockpit_radio';
  root.add(radioRack);

  const rearSeat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.04, 0.22)), leatherMat);
  rearSeat.position.set(0, 0.26, 0.26);
  rearSeat.name = 'ju87_cockpit_gunner_seat';
  root.add(rearSeat);

  // Twin side MG 15 saddle-drum ammunition racks
  for (const sx of [-0.16, 0.16]) {
    const drum = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 14)), steelMat);
    drum.rotation.z = Math.PI / 2;
    drum.position.set(sx, 0.42, 0.22);
    drum.name = 'ju87_cockpit_ammo_drum';
    root.add(drum);
  }

  // Rear MG 15 defensive machine gun barrel & twin drum receiver inside rear greenhouse
  const mgReceiver = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.055, 0.18)), steelMat);
  mgReceiver.position.set(0, 0.56, 0.14);
  mgReceiver.rotation.x = 0.18;
  mgReceiver.name = 'ju87_cockpit_mg15';
  root.add(mgReceiver);

  const mgBarrel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.010, 0.012, 0.30, 8)), steelMat);
  mgBarrel.rotation.x = Math.PI / 2 + 0.18;
  mgBarrel.position.set(0, 0.59, -0.05);
  mgBarrel.name = 'ju87_cockpit_mg15_barrel';
  root.add(mgBarrel);

  // 6. Signature Chin Radiator Louver Shutters & Core (z = 3.28..3.46, y = -0.31..-0.05)
  const radCoreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#1b1f24',
      roughness: 0.72,
      metalness: 0.62,
    })
  );
  const radBacking = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.22, 0.06)), radCoreMat);
  radBacking.position.set(0, -0.17, 3.29);
  radBacking.name = 'ju87_chin_radiator_core';
  root.add(radBacking);

  const louverMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#343b42',
      roughness: 0.45,
      metalness: 0.72,
    })
  );
  for (let i = 0; i < 5; i++) {
    const slat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.40, 0.012, 0.08)), louverMat);
    slat.position.set(0, -0.26 + i * 0.044, 3.37);
    slat.rotation.x = 0.22;
    slat.name = 'ju87_chin_radiator_louver';
    root.add(slat);
  }

  return root;
}
