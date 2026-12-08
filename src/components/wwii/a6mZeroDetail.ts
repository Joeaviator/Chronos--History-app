import * as THREE from 'three';

export type A6mZeroLiveryId = 'soryu-1941' | 'green-camo-1944' | 'rabau-ace' | 'home-defense' | 'carrier-junyo';

export interface A6mZeroLiveryUniform {
  value: number; // 0 = soryu-1941, 1 = green-camo-1944, 2 = rabau-ace, 3 = home-defense, 4 = carrier-junyo
}

export function a6mZeroLiveryIdToIndex(schemeId: string): number {
  if (schemeId === 'green-camo-1944') return 1;
  if (schemeId === 'rabau-ace') return 2;
  if (schemeId === 'home-defense') return 3;
  if (schemeId === 'carrier-junyo') return 4;
  return 0;
}

export function createA6mZeroSurfaceMaps(): {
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

  rCtx.fillStyle = '#686c70'; // Semi-gloss IJN aircraft enamel finish roughness ~0.58
  rCtx.fillRect(0, 0, size, size);

  let s = 1942;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  const step = 128;
  for (let gx = 0; gx < size; gx += step) {
    for (let gy = 0; gy < size; gy += step) {
      const bVal = 126 + Math.floor((rand() - 0.5) * 7);
      bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.fillRect(gx + 2, gy + 2, step - 4, step - 4);

      const rVal = 148 + Math.floor((rand() - 0.5) * 24);
      rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rCtx.fillRect(gx + 2, gy + 2, step - 4, step - 4);
    }
  }

  // Panel seams & flush riveted lap joints characteristic of Jiro Horikoshi's ESD duralumin skin
  bCtx.strokeStyle = 'rgba(32, 36, 34, 0.62)';
  bCtx.lineWidth = 1.3;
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

  bCtx.fillStyle = 'rgba(152, 158, 152, 0.35)';
  for (let line = 0; line < size; line += 64) {
    for (let pos = 4; pos < size; pos += 9) {
      bCtx.fillRect(line + 3.5, pos, 1.3, 1.3);
      bCtx.fillRect(pos, line + 3.5, 1.3, 1.3);
    }
  }

  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4, 4);

  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(4, 4);

  return { bumpMap, roughnessMap };
}

const A6M_SHADER_COMMON = /* glsl */ `
  varying vec3 vA6mPos;
  varying vec3 vA6mNrm;
  uniform float uA6mLiveryMode;

  float a6mHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  // Analytical Hinomaru (Japanese Red Sun National Insignia)
  vec3 a6mHinomaru(vec2 uv, float R, vec3 baseCol, inout float rFac, inout float mFac) {
    float d = length(uv);
    if (d < R) {
      rFac = 0.35;
      mFac = 0.04;
      return vec3(0.78, 0.06, 0.08); // Insignia Red
    } else if (d < R + 0.04) {
      // Optional white border ring for later-war appearance
      rFac = 0.5;
      mFac = 0.05;
      return vec3(0.92, 0.92, 0.88);
    }
    return baseCol;
  }

  void a6mComputeSurface(
    vec3 p,
    vec3 n,
    vec3 origTexRgb,
    out vec3 outCol,
    out float outRough,
    out float outMetal
  ) {
    float absX = abs(p.x);
    float gridZ = p.z * 2.2;
    float gridX = p.x * 1.5;
    float gridY = p.y * 2.8;
    vec2 cell = absX > 0.45 ? vec2(floor(gridX), floor(gridZ)) : vec2(floor(gridZ), floor(gridY));
    float panelRnd = a6mHash(cell);

    float fx = fract(absX > 0.45 ? gridX : gridZ);
    float fy = fract(absX > 0.45 ? gridZ : gridY);
    float seamDist = min(min(fx, 1.0 - fx), min(fy, 1.0 - fy));
    float seamLine = 1.0 - smoothstep(0.008, 0.022, seamDist);

    // 1. LIVERY PALETTES
    // 0: soryu-1941 (Amber-Grey / Ame-iro)
    // 1: green-camo-1944 (Dark Green upper, light grey-green lower)
    // 2: rabau-ace (Rabaul Dark Green + yellow tail band)
    // 3: home-defense (Tokyo Defense + white fuselage band)
    // 4: carrier-junyo (Weathered carrier IJN grey)

    vec3 upperCol = vec3(0.72, 0.74, 0.68) * (0.92 + panelRnd * 0.14); // Ame-iro amber-grey
    vec3 lowerCol = vec3(0.75, 0.77, 0.72);
    float rFac = 0.56 + panelRnd * 0.08;
    float mFac = 0.12 + panelRnd * 0.04;

    bool isUpper = p.y > -0.12 || n.y > 0.1;

    if (uA6mLiveryMode > 0.5 && uA6mLiveryMode < 1.5) {
      // 1: green-camo-1944
      upperCol = vec3(0.24, 0.32, 0.26) * (0.92 + panelRnd * 0.12); // IJN Dark Green
      lowerCol = vec3(0.64, 0.68, 0.64);
      rFac = 0.52;
    } else if (uA6mLiveryMode > 1.5 && uA6mLiveryMode < 2.5) {
      // 2: rabau-ace
      upperCol = vec3(0.22, 0.30, 0.24) * (0.94 + panelRnd * 0.12);
      lowerCol = vec3(0.60, 0.65, 0.62);
      rFac = 0.48;
    } else if (uA6mLiveryMode > 2.5 && uA6mLiveryMode < 3.5) {
      // 3: home-defense
      upperCol = vec3(0.20, 0.28, 0.22) * (0.92 + panelRnd * 0.12);
      lowerCol = vec3(0.55, 0.58, 0.56);
      rFac = 0.54;
    } else if (uA6mLiveryMode > 3.5) {
      // 4: carrier-junyo
      upperCol = vec3(0.62, 0.65, 0.62) * (0.90 + panelRnd * 0.16); // Weathered carrier grey
      lowerCol = vec3(0.54, 0.58, 0.55);
      rFac = 0.64; // Weathered chalky matte
    }

    vec3 col = isUpper ? upperCol : lowerCol;

    // Fuselage Red Hinomaru (Port & Starboard z = -0.8..-1.4)
    if (absX < 0.4 && abs(n.x) > 0.32 && p.z > -1.5 && p.z < -0.8 && p.y > 0.05) {
      float sideSign = p.x >= 0.0 ? 1.0 : -1.0;
      col = a6mHinomaru(vec2((p.z + 1.15) * sideSign, p.y - 0.25), 0.28, col, rFac, mFac);
    }

    // Wing Upper/Lower Hinomaru (+X port, -X starboard)
    if (absX > 1.6 && absX < 3.2 && abs(n.y) > 0.32 && p.z > -0.4 && p.z < 0.5) {
      col = a6mHinomaru(vec2(absX - 2.4, p.z - 0.05), 0.32, col, rFac, mFac);
    }

    // Rabaul yellow unit tail stripe
    if (uA6mLiveryMode > 1.5 && uA6mLiveryMode < 2.5 && p.z < -2.2 && p.z > -2.6) {
      col = vec3(0.82, 0.68, 0.08); // Yellow identification band
    }

    // 302nd Kokutai white fuselage interception band
    if (uA6mLiveryMode > 2.5 && uA6mLiveryMode < 3.5 && p.z < -1.6 && p.z > -1.9) {
      col = vec3(0.92, 0.92, 0.90);
    }

    // Engine exhaust soot weathering on forward port/starboard cowl
    if (absX > 0.25 && absX < 0.55 && p.z > 1.4 && p.z < 2.3 && p.y > 0.0) {
      float soot = smoothstep(1.4, 2.1, p.z) * (1.0 - smoothstep(2.1, 2.4, p.z)) * 0.52;
      col = mix(col, vec3(0.08, 0.08, 0.08), soot);
      rFac = mix(rFac, 0.85, soot);
    }

    // Panel seams
    col = mix(col, col * 0.35, seamLine * 0.42);

    outCol = col;
    outRough = clamp(rFac, 0.18, 0.92);
    outMetal = clamp(mFac, 0.02, 0.32);
  }
`;

export function createA6mZeroAirframeSkinMaterial(
  origMat: THREE.Material | null,
  surfaceMaps: { bumpMap: THREE.Texture; roughnessMap: THREE.Texture },
  liveryUniform: A6mZeroLiveryUniform,
  isSoftwareGl: boolean
): THREE.MeshStandardMaterial {
  const std = origMat instanceof THREE.MeshStandardMaterial ? origMat : null;
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    bumpMap: surfaceMaps.bumpMap,
    bumpScale: isSoftwareGl ? 0.005 : 0.008,
    roughnessMap: surfaceMaps.roughnessMap,
    roughness: 1.0,
    metalness: 1.0,
    envMapIntensity: 0.9,
    side: std?.side ?? THREE.FrontSide,
  });

  mat.customProgramCacheKey = () => 'a6m_zero_skin_v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uA6mLiveryMode = liveryUniform;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vA6mPos;
         varying vec3 vA6mNrm;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vA6mPos = position;
         vA6mNrm = normal;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${A6M_SHADER_COMMON}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec3 a6mCol;
         float a6mRough;
         float a6mMetal;
         a6mComputeSurface(vA6mPos, normalize(vA6mNrm), diffuseColor.rgb, a6mCol, a6mRough, a6mMetal);
         diffuseColor.rgb = a6mCol;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         roughnessFactor = clamp(a6mRough, 0.15, 0.92);`
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
         metalnessFactor = a6mMetal;`
      );
  };

  mat.userData.baseOpacity = 1;
  return mat;
}
