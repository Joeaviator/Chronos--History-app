import * as THREE from 'three';

export type ChihaLiveryId =
  | 'ija-standard-olive'
  | 'ija-multicolour-camo'
  | 'tropical-malaya-camo'
  | 'documented-wwii-vehicle'
  | 'postwar-ex-service';

export function chihaLiveryIdToIndex(schemeId: string): number {
  if (schemeId === 'ija-multicolour-camo') return 1;
  if (schemeId === 'tropical-malaya-camo') return 2;
  if (schemeId === 'documented-wwii-vehicle') return 3;
  if (schemeId === 'postwar-ex-service') return 4;
  return 0; // ija-standard-olive
}

export function isPostWarChihaScheme(schemeId: string): boolean {
  return schemeId === 'postwar-ex-service';
}

export interface ChihaShaderUniforms {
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
 * Generates crisp 512x512 riveted Japanese armour plate and cast steel
 * bump and roughness textures with organic foundry texture and tropical weathering.
 */
export function createChihaArmorSurfaceMaps(): {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;
  const rand = seededRand(193897);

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

  // Riveted plate seams & foundry mottling
  for (let i = 0; i < 110; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rad = 10 + rand() * 38;
    const bShade = rand() > 0.5 ? 'rgba(210,210,210,0.08)' : 'rgba(45,45,45,0.08)';
    const bGrad = bCtx.createRadialGradient(cx, cy, 1, cx, cy, rad);
    bGrad.addColorStop(0, bShade);
    bGrad.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = bGrad;
    bCtx.beginPath();
    bCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    bCtx.fill();

    const rShade = rand() > 0.5 ? 'rgba(220,220,220,0.1)' : 'rgba(60,60,60,0.1)';
    const rGrad = rCtx.createRadialGradient(cx, cy, 1, cx, cy, rad);
    rGrad.addColorStop(0, rShade);
    rGrad.addColorStop(1, 'rgba(152,152,152,0)');
    rCtx.fillStyle = rGrad;
    rCtx.beginPath();
    rCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Fine rivet line bumps
  for (let y = 32; y < size; y += 64) {
    bCtx.fillStyle = 'rgba(230,230,230,0.25)';
    for (let x = 16; x < size; x += 32) {
      bCtx.beginPath();
      bCtx.arc(x, y, 2.5, 0, Math.PI * 2);
      bCtx.fill();
    }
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

export type ChihaMaterialRole = 'armor' | 'turret' | 'gun' | 'wheel' | 'track';

function roleToFloat(role: ChihaMaterialRole): number {
  if (role === 'turret') return 1.0;
  if (role === 'wheel') return 2.0;
  if (role === 'gun') return 3.0;
  if (role === 'track') return 4.0;
  return 0.0; // 'armor'
}

/**
 * Injects historically verified Imperial Japanese Army Type 97 Chi-Ha finishes:
 * - IJA Olive-Green / Earth Brown base
 * - Multi-colour IJA camouflage (Earth brown, dark yellow, willow green bands)
 * - Tropical Malaya / Philippines theatre camouflage with tactical yellow striping
 * - Documented WWII vehicle appearance (11th Tank Regiment)
 * - Post-War ex-service finish
 */
export function patchChihaArmorShader(
  mat: THREE.MeshStandardMaterial,
  uniforms: ChihaShaderUniforms,
  role: ChihaMaterialRole
) {
  const roleId = roleToFloat(role);
  mat.customProgramCacheKey = () => `chiha-pbr-v1`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uLiveryIndex = uniforms.uLiveryIndex;
    shader.uniforms.uWeathering = uniforms.uWeathering;
    shader.uniforms.uDustTint = uniforms.uDustTint;
    shader.uniforms.uVehicleInvMatrix = uniforms.uVehicleInvMatrix;

    shader.vertexShader = `
      attribute vec3 position;
      varying vec3 vWorldPosition;
      varying vec3 vNormal;
      varying vec2 vUv;
      ${shader.vertexShader}
    `.replace(
      `#include <begin_vertex>`,
      `#include <begin_vertex>
       vec4 worldPos = modelMatrix * vec4(position, 1.0);
       vWorldPosition = worldPos.xyz;
       vNormal = normalize(normalMatrix * normal);
       vUv = uv;
      `
    );

    shader.fragmentShader = `
      uniform int uLiveryIndex;
      uniform float uWeathering;
      uniform vec3 uDustTint;
      uniform mat4 uVehicleInvMatrix;
      varying vec3 vWorldPosition;
      varying vec3 vNormal;
      varying vec2 vUv;
      ${shader.fragmentShader}
    `.replace(
      `#include <color_fragment>`,
      `#include <color_fragment>
       vec3 baseCol = diffuseColor.rgb;

       // Base historical IJA palettes
       vec3 colOlive = vec3(0.42, 0.46, 0.32);   // IJA Olive Green
       vec3 colEarth = vec3(0.52, 0.40, 0.28);   // Earth Brown
       vec3 colYellow = vec3(0.72, 0.62, 0.38);  // IJA Yellow Earth / Khaki
       vec3 colGreen = vec3(0.28, 0.36, 0.24);   // Willow Green
       vec3 colRust = vec3(0.35, 0.25, 0.18);
       vec3 colPostwar = vec3(0.32, 0.35, 0.30); // Post-war olive drab

       vec3 finalPaint = colOlive;

       float pat = sin(vWorldPosition.x * 1.8) * cos(vWorldPosition.z * 1.8);
       float pat2 = sin(vWorldPosition.z * 2.2 + vWorldPosition.x * 1.5);

       if (uLiveryIndex == 0) {
         // Standard IJA Olive
         finalPaint = mix(colOlive, colEarth, smoothstep(0.2, 0.8, pat));
       } else if (uLiveryIndex == 1) {
         // Multi-colour camo
         if (pat > 0.3) finalPaint = colEarth;
         else if (pat < -0.3) finalPaint = colYellow;
         else finalPaint = colGreen;
       } else if (uLiveryIndex == 2) {
         // Tropical Malaya scheme with yellow stripe accent
         finalPaint = mix(colEarth, colOlive, 0.5);
         if (abs(vWorldPosition.z) < 0.2 && abs(vWorldPosition.x) < 1.1) {
           finalPaint = colYellow; // tactical stripe
         }
       } else if (uLiveryIndex == 3) {
         // Documented WWII 11th Tank Regiment appearance
         finalPaint = pat2 > 0.0 ? colOlive : colEarth;
         if (vWorldPosition.y > 1.2) finalPaint = colYellow; // turret command flash
       } else if (uLiveryIndex == 4) {
         // Post-war ex-service finish
         finalPaint = colPostwar;
       }

       // Weathering & tropical dust
       float vertFactor = clamp(vWorldPosition.y * 0.4, 0.0, 1.0);
       vec3 weathered = mix(finalPaint * 0.75, finalPaint, vertFactor);
       weathered = mix(weathered, uDustTint, uWeathering * 0.35);

       diffuseColor.rgb = weathered;
      `
    );
  };
}
