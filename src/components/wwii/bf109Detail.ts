import * as THREE from 'three';

export type Bf109LiveryId = 'rlm-1940' | 'winter-ost' | 'med-sicily' | 'late-reich' | 'galland-ace';

export interface Bf109LiveryUniform {
  value: number; // 0 = standard rlm-1940, 1 = winter-ost, 2 = med-sicily, 3 = late-reich, 4 = galland-ace
}

export function bf109LiveryIdToIndex(schemeId: string): number {
  if (schemeId === 'winter-ost') return 1;
  if (schemeId === 'med-sicily') return 2;
  if (schemeId === 'late-reich') return 3;
  if (schemeId === 'galland-ace') return 4;
  return 0;
}

export function createBf109SurfaceMaps(): {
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

  rCtx.fillStyle = '#646464'; // Semi-matte Luftwaffe enamel paint roughness ~0.62
  rCtx.fillRect(0, 0, size, size);

  let s = 1941;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  // Stressed skin panel grid
  const step = 128;
  for (let gx = 0; gx < size; gx += step) {
    for (let gy = 0; gy < size; gy += step) {
      const bVal = 124 + Math.floor((rand() - 0.5) * 8);
      bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.fillRect(gx + 2, gy + 2, step - 4, step - 4);

      const rVal = 152 + Math.floor((rand() - 0.5) * 28);
      rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rCtx.fillRect(gx + 2, gy + 2, step - 4, step - 4);
    }
  }

  // Panel seams & flush riveted lap joints
  bCtx.strokeStyle = 'rgba(38, 42, 38, 0.65)';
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

  bCtx.fillStyle = 'rgba(160, 164, 160, 0.38)';
  for (let line = 0; line < size; line += 64) {
    for (let pos = 4; pos < size; pos += 9) {
      bCtx.fillRect(line + 3.5, pos, 1.4, 1.4);
      bCtx.fillRect(pos, line + 3.5, 1.4, 1.4);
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

const BF109_SHADER_COMMON = /* glsl */ `
  varying vec3 vBfPos;
  varying vec3 vBfNrm;
  uniform float uBfLiveryMode;

  float bfHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  // Analytical 4-pointed Balkenkreuz (Luftwaffe National Insignia)
  vec3 bfBalkenkreuz(vec2 uv, float R, vec3 baseCol, inout float rFac, inout float mFac) {
    vec2 q = uv / R;
    if (abs(q.x) > 1.15 || abs(q.y) > 1.15) return baseCol;

    vec3 black = vec3(0.04, 0.042, 0.045);
    vec3 white = vec3(0.88, 0.87, 0.82);
    vec3 col = black;

    // White outer border cross arms
    bool inArmX = abs(q.x) < 1.0 && abs(q.y) < 0.28;
    bool inArmY = abs(q.y) < 1.0 && abs(q.x) < 0.28;
    bool inCenter = abs(q.x) < 0.28 && abs(q.y) < 0.28;

    if (inArmX || inArmY || inCenter) {
      col = white;
      // Inner black cross core
      if (abs(q.x) < 0.68 && abs(q.y) < 0.16) col = black;
      if (abs(q.y) < 0.68 && abs(q.x) < 0.16) col = black;
      if (abs(q.x) < 0.16 && abs(q.y) < 0.16) col = black;
    } else {
      return baseCol;
    }

    rFac = 0.52;
    mFac = 0.06;
    return mix(baseCol, col, 0.95);
  }

  void bfComputeSurface(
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
    vec2 cell = absX > 0.42 ? vec2(floor(gridX), floor(gridZ)) : vec2(floor(gridZ), floor(gridY));
    float panelRnd = bfHash(cell);

    float fx = fract(absX > 0.42 ? gridX : gridZ);
    float fy = fract(absX > 0.42 ? gridZ : gridY);
    float seamDist = min(min(fx, 1.0 - fx), min(fy, 1.0 - fy));
    float seamLine = 1.0 - smoothstep(0.008, 0.022, seamDist);

    // Default RLM 74/75/76 Luftwaffe camouflage
    vec3 upperCamCol = vec3(0.31, 0.35, 0.32) * (0.92 + panelRnd * 0.14); // RLM 74 Graugrün
    vec3 sideMottleCol = vec3(0.42, 0.46, 0.44); // RLM 75 Grauviolett
    vec3 lowerCol = vec3(0.55, 0.62, 0.68); // RLM 76 Lichtblau

    float rFac = 0.58 + panelRnd * 0.10;
    float mFac = 0.08 + panelRnd * 0.04;

    bool isUpper = p.y > -0.15 || n.y > 0.12;
    vec3 col = isUpper ? upperCamCol : lowerCol;

    // 1. LIVERY MODES
    if (uBfLiveryMode > 0.5 && uBfLiveryMode < 1.5) {
      // LIVERY 1: Winter Whitewash over RLM camo
      if (isUpper) {
        float wash = smoothstep(0.2, 0.8, bfHash(floor(vec2(p.z * 12.0, p.x * 12.0))));
        col = mix(vec3(0.86, 0.86, 0.84), upperCamCol, wash * 0.38);
        rFac = 0.72;
      }
    } else if (uBfLiveryMode > 1.5 && uBfLiveryMode < 2.5) {
      // LIVERY 2: Mediterranean / Sicily (RLM 79 Sandgelb over RLM 65)
      col = isUpper ? vec3(0.62, 0.48, 0.32) * (0.92 + panelRnd * 0.12) : vec3(0.52, 0.60, 0.68);
      rFac = 0.62;
    } else if (uBfLiveryMode > 2.5 && uBfLiveryMode < 3.5) {
      // LIVERY 3: Late-War 1944-45 (RLM 81 Braunviolett / RLM 82 Lichtgrün)
      col = isUpper ? vec3(0.36, 0.32, 0.26) * (0.92 + panelRnd * 0.14) : vec3(0.46, 0.52, 0.50);
      rFac = 0.56;
    } else if (uBfLiveryMode > 3.5) {
      // LIVERY 4: Adolf Galland Ace (Standard RLM 74/75 + Mickey Mouse emblem area & yellow nose)
      if (p.z > 3.4 && p.y > -0.1) {
        col = vec3(0.78, 0.62, 0.08); // Yellow nose band
        rFac = 0.45;
      }
    }

    // 2. Fuselage Mottling & Wing Cross Insignia
    if (absX < 0.42 && p.z > -1.8 && p.z < 1.2 && p.y > -0.1) {
      float mdot = step(0.62, bfHash(floor(vec2(p.z * 8.0, p.y * 8.0))));
      col = mix(col, sideMottleCol, mdot * 0.75);
    }

    // Aft Fuselage Balkenkreuz (Port & Starboard z = -1.8..-2.4)
    if (absX < 0.38 && abs(n.x) > 0.35 && p.z > -2.4 && p.z < -1.7 && p.y > 0.1) {
      float sideSign = p.x >= 0.0 ? 1.0 : -1.0;
      col = bfBalkenkreuz(vec2((p.z + 2.05) * sideSign, p.y - 0.35), 0.28, col, rFac, mFac);
    }

    // Wing Top Cross (+X port, -X starboard)
    if (absX > 2.1 && absX < 3.4 && n.y > 0.35 && p.z > -0.3 && p.z < 0.6) {
      col = bfBalkenkreuz(vec2(absX - 2.75, p.z - 0.15), 0.32, col, rFac, mFac);
    }

    // Exhaust Soot Weathering
    if (absX > 0.22 && absX < 0.42 && p.z > 1.8 && p.z < 3.1 && abs(p.y - 0.32) < 0.16) {
      float soot = smoothstep(1.8, 2.9, p.z) * (1.0 - smoothstep(2.9, 3.12, p.z)) * 0.55;
      col = mix(col, vec3(0.06, 0.06, 0.06), soot);
      rFac = mix(rFac, 0.82, soot);
    }

    // Panel seams
    col = mix(col, col * 0.32, seamLine * 0.45);

    outCol = col;
    outRough = clamp(rFac, 0.18, 0.90);
    outMetal = clamp(mFac, 0.02, 0.35);
  }
`;

export function createBf109AirframeSkinMaterial(
  origMat: THREE.Material | null,
  surfaceMaps: { bumpMap: THREE.Texture; roughnessMap: THREE.Texture },
  liveryUniform: Bf109LiveryUniform,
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
    envMapIntensity: 0.92,
    side: std?.side ?? THREE.FrontSide,
  });

  mat.customProgramCacheKey = () => 'bf109_skin_v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uBfLiveryMode = liveryUniform;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vBfPos;
         varying vec3 vBfNrm;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vBfPos = position;
         vBfNrm = normal;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${BF109_SHADER_COMMON}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec3 bfCol;
         float bfRough;
         float bfMetal;
         bfComputeSurface(vBfPos, normalize(vBfNrm), diffuseColor.rgb, bfCol, bfRough, bfMetal);
         diffuseColor.rgb = bfCol;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         roughnessFactor = clamp(bfRough, 0.15, 0.92);`
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
         metalnessFactor = bfMetal;`
      );
  };

  mat.userData.baseOpacity = 1;
  return mat;
}
