import * as THREE from 'three';

export type LancasterLiveryId = 'bomber-command-1943' | 'early-daylight-1942' | 'dambusters-617' | 'pathfinder-pff' | 'bbmf-restoration';

export interface LancasterLiveryUniform {
  value: number; // 0 = bomber-command-1943, 1 = early-daylight-1942, 2 = dambusters-617, 3 = pathfinder-pff, 4 = bbmf-restoration
}

export function lancasterLiveryIdToIndex(schemeId: string): number {
  if (schemeId === 'early-daylight-1942') return 1;
  if (schemeId === 'dambusters-617') return 2;
  if (schemeId === 'pathfinder-pff') return 3;
  if (schemeId === 'bbmf-restoration') return 4;
  return 0;
}

export function createLancasterSurfaceMaps(): {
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

  rCtx.fillStyle = '#5c6064'; // Semi-matte RAF Night Bomber / Camouflage enamel finish roughness ~0.65
  rCtx.fillRect(0, 0, size, size);

  let s = 1943;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  const step = 128;
  for (let gx = 0; gx < size; gx += step) {
    for (let gy = 0; gy < size; gy += step) {
      const bVal = 124 + Math.floor((rand() - 0.5) * 8);
      bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.fillRect(gx + 2, gy + 2, step - 4, step - 4);

      const rVal = 155 + Math.floor((rand() - 0.5) * 25);
      rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rCtx.fillRect(gx + 2, gy + 2, step - 4, step - 4);
    }
  }

  // Panel seams & flush riveted lap joints
  bCtx.strokeStyle = 'rgba(28, 32, 30, 0.68)';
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

  bCtx.fillStyle = 'rgba(150, 156, 150, 0.35)';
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

const LANCASTER_SHADER_COMMON = /* glsl */ `
  varying vec3 vLancPos;
  varying vec3 vLancNrm;
  uniform float uLancLiveryMode;

  float lancHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  // Analytical RAF Roundel (Red-White-Blue concentric circles)
  vec3 lancRoundel(vec2 uv, float R, vec3 baseCol, inout float rFac, inout float mFac) {
    float d = length(uv);
    if (d < R) {
      rFac = 0.38;
      mFac = 0.05;
      // Concentric: Outer Blue, Middle White, Inner Red
      if (d > R * 0.72) return vec3(0.12, 0.22, 0.52); // RAF Blue
      if (d > R * 0.35) return vec3(0.92, 0.92, 0.88); // White
      return vec3(0.78, 0.08, 0.08); // Red center
    }
    return baseCol;
  }

  void lancComputeSurface(
    vec3 p,
    vec3 n,
    vec3 origTexRgb,
    out vec3 outCol,
    out float outRough,
    out float outMetal
  ) {
    float absX = abs(p.x);
    float gridZ = p.z * 2.0;
    float gridX = p.x * 1.5;
    float gridY = p.y * 2.5;
    vec2 cell = absX > 0.6 ? vec2(floor(gridX), floor(gridZ)) : vec2(floor(gridZ), floor(gridY));
    float panelRnd = lancHash(cell);

    float fx = fract(absX > 0.6 ? gridX : gridZ);
    float fy = fract(absX > 0.6 ? gridZ : gridY);
    float seamDist = min(min(fx, 1.0 - fx), min(fy, 1.0 - fy));
    float seamLine = 1.0 - smoothstep(0.008, 0.022, seamDist);

    // Default: Bomber Command 1943 (Dark Earth / Dark Green upper over Matte Black undersides)
    vec3 upperGreen = vec3(0.31, 0.38, 0.32) * (0.92 + panelRnd * 0.12);
    vec3 upperBrown = vec3(0.42, 0.35, 0.26) * (0.92 + panelRnd * 0.12);
    vec3 lowerCol = vec3(0.08, 0.08, 0.09); // Matte Night Black

    float rFac = 0.62 + panelRnd * 0.1;
    float mFac = 0.08 + panelRnd * 0.04;

    bool isUpper = p.y > -0.15 || n.y > 0.1;
    vec3 col = isUpper ? (sin(p.x * 3.0 + p.z * 2.0) > 0.0 ? upperGreen : upperBrown) : lowerCol;

    if (uLancLiveryMode > 0.5 && uLancLiveryMode < 1.5) {
      // 1: early-daylight-1942 (Sky Type S undersides)
      lowerCol = vec3(0.62, 0.70, 0.72);
      col = isUpper ? (sin(p.x * 3.0 + p.z * 2.0) > 0.0 ? upperGreen : upperBrown) : lowerCol;
      rFac = 0.58;
    } else if (uLancLiveryMode > 1.5 && uLancLiveryMode < 2.5) {
      // 2: dambusters-617 (Operation Chastise 1943)
      lowerCol = vec3(0.07, 0.07, 0.08);
      col = isUpper ? upperGreen : lowerCol; // Uniform Dark Green upper for night low-level breach
      rFac = 0.65;
    } else if (uLancLiveryMode > 2.5 && uLancLiveryMode < 3.5) {
      // 3: pathfinder-pff (Pathfinder Force with special red/green target indicator markings)
      lowerCol = vec3(0.08, 0.08, 0.09);
      col = isUpper ? upperGreen : lowerCol;
      rFac = 0.6;
    } else if (uLancLiveryMode > 3.5) {
      // 4: bbmf-restoration (Battle of Britain Memorial Flight PA474 museum finish)
      upperGreen = vec3(0.28, 0.35, 0.30);
      upperBrown = vec3(0.38, 0.32, 0.24);
      lowerCol = vec3(0.18, 0.20, 0.22); // Restored dark slate grey undersides
      col = isUpper ? (sin(p.x * 3.0 + p.z * 2.0) > 0.0 ? upperGreen : upperBrown) : lowerCol;
      rFac = 0.48; // Gleaming museum preservation coat
      mFac = 0.22;
    }

    // Fuselage RAF Roundel (Port & Starboard z = -1.0 to -2.0)
    if (absX < 0.5 && abs(n.x) > 0.35 && p.z > -2.2 && p.z < -1.2 && p.y > 0.1) {
      float sideSign = p.x >= 0.0 ? 1.0 : -1.0;
      col = lancRoundel(vec2((p.z + 1.7) * sideSign, p.y - 0.4), 0.32, col, rFac, mFac);
    }

    // Wing Roundels (+X port, -X starboard)
    if (absX > 2.5 && absX < 5.2 && n.y > 0.35 && p.z > -0.5 && p.z < 0.8) {
      col = lancRoundel(vec2(absX - 3.8, p.z - 0.15), 0.38, col, rFac, mFac);
    }

    // Merlin exhaust flame-dampening manifold soot (4 nacelles forward z = 1.8 to 2.8)
    if (absX > 0.8 && absX < 3.8 && p.z > 1.8 && p.z < 2.9 && p.y > 0.1) {
      float soot = smoothstep(1.8, 2.7, p.z) * (1.0 - smoothstep(2.7, 2.95, p.z)) * 0.65;
      col = mix(col, vec3(0.05, 0.05, 0.05), soot);
      rFac = mix(rFac, 0.88, soot);
    }

    // Panel seams
    col = mix(col, col * 0.3, seamLine * 0.45);

    outCol = col;
    outRough = clamp(rFac, 0.15, 0.92);
    outMetal = clamp(mFac, 0.02, 0.35);
  }
`;

export function createLancasterAirframeSkinMaterial(
  origMat: THREE.Material | null,
  surfaceMaps: { bumpMap: THREE.Texture; roughnessMap: THREE.Texture },
  liveryUniform: LancasterLiveryUniform,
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

  mat.customProgramCacheKey = () => 'lancaster_skin_v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uLancLiveryMode = liveryUniform;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vLancPos;
         varying vec3 vLancNrm;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vLancPos = position;
         vLancNrm = normal;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${LANCASTER_SHADER_COMMON}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec3 lancCol;
         float lancRough;
         float lancMetal;
         lancComputeSurface(vLancPos, normalize(vLancNrm), diffuseColor.rgb, lancCol, lancRough, lancMetal);
         diffuseColor.rgb = lancCol;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         roughnessFactor = clamp(lancRough, 0.15, 0.92);`
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
         metalnessFactor = lancMetal;`
      );
  };

  mat.userData.baseOpacity = 1;
  return mat;
}
