import * as THREE from 'three';

export type MustangLiveryId = 'tuskegee-red' | 'olive-drab' | 'yoxford-checkered';

export interface MustangLiveryUniform {
  value: number; // 0 = tuskegee-red, 1 = olive-drab, 2 = yoxford-checkered
}

export function liveryIdToIndex(schemeId: string): number {
  if (schemeId === 'olive-drab' || schemeId === 'eighth-af') return 1;
  if (schemeId === 'yoxford-checkered') return 2;
  return 0;
}

export function createMustangSurfaceMaps(): {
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

  rCtx.fillStyle = '#5c5c5c';
  rCtx.fillRect(0, 0, size, size);

  let s = 1944;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };

  // Brushed Alclad rolling-mill directional grain
  for (let i = 0; i < 3600; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 14 + rand() * 48;
    const bright = rand() > 0.5;
    bCtx.fillStyle = bright ? 'rgba(145,145,145,0.18)' : 'rgba(110,110,110,0.18)';
    bCtx.fillRect(x, y, len, 1.2);
    rCtx.fillStyle = bright ? 'rgba(118,118,118,0.16)' : 'rgba(74,74,74,0.16)';
    rCtx.fillRect(x, y, len, 1.5);
  }

  // Fine sheet-metal bay grid for bump & roughness micro-variation
  const step = 128;
  for (let gx = 0; gx < size; gx += step) {
    for (let gy = 0; gy < size; gy += step) {
      const rVal = 82 + Math.floor((rand() - 0.5) * 28);
      rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
      rCtx.fillRect(gx + 2, gy + 2, step - 4, step - 4);
    }
  }

  bCtx.strokeStyle = 'rgba(46, 46, 46, 0.55)';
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

  // Flush dimpled rivet rows flanking seams
  bCtx.fillStyle = 'rgba(164, 164, 164, 0.42)';
  for (let line = 0; line < size; line += 64) {
    for (let pos = 5; pos < size; pos += 9) {
      bCtx.fillRect(line + 3.5, pos, 1.5, 1.5);
      bCtx.fillRect(pos, line + 3.5, 1.5, 1.5);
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

const MUSTANG_SHADER_COMMON = /* glsl */ `
  varying vec3 vAirPos;
  varying vec3 vAirNrm;
  uniform float uLiveryMode;
  uniform float uHasCadSeams;
  uniform float uIsInnerDoor;

  float p51Hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  // Analytical 5-pointed USAAF Star + Side Bars (in local 2D coordinates scaled by R)
  vec3 p51StarsAndBars(vec2 uv, float R, vec3 baseCol, inout float rFac, inout float mFac) {
    vec2 q = uv / R;
    // Outer Insignia Blue border enclosing bar + disc
    bool inDiscOuter = length(q) < 1.12;
    bool inBarOuter = abs(q.x) < 2.25 && abs(q.y) < 0.48;
    if (!inDiscOuter && !inBarOuter) return baseCol;

    vec3 insBlue = vec3(0.055, 0.088, 0.195);
    vec3 insWhite = vec3(0.84, 0.83, 0.79);
    vec3 col = insBlue;

    // White horizontal bars (left & right wings of bar)
    if (abs(q.x) > 0.96 && abs(q.x) < 2.13 && abs(q.y) < 0.34) {
      col = insWhite;
    }

    // 5-pointed star inside central disc (point up along +q.y)
    float r = length(q);
    if (r < 0.96) {
      float ang = atan(q.x, q.y);
      float sector = 6.2831853 / 5.0;
      float a = abs(mod(ang + sector * 0.5, sector) - sector * 0.5);
      // Exact polar segment interpolation from tip (0.92 at a=0) to valley (0.352 at a=PI/5)
      float p1x = 0.0; float p1y = 0.92;
      float p2x = 0.352 * sin(0.6283185); float p2y = 0.352 * cos(0.6283185);
      vec2 pt = vec2(sin(a), cos(a)) * r;
      float sideVal = (pt.x - p1x) * (p2y - p1y) - (pt.y - p1y) * (p2x - p1x);
      if (sideVal >= 0.0) {
        col = insWhite;
      }
    }

    rFac = 0.54;
    mFac = 0.08;
    return mix(baseCol, col, 0.94);
  }

  void p51ComputeSurface(
    vec3 p,
    vec3 n,
    vec3 origTexRgb,
    out vec3 outCol,
    out float outRough,
    out float outMetal
  ) {
    float absX = abs(p.x);

    // 1. Structural Panel Grid & Flush Rivets (world-aligned to Mustang skin bays)
    float gridZ = p.z * 2.15;
    float gridX = p.x * 1.45;
    float gridY = p.y * 2.8;
    vec2 cell = absX > 0.48 ? vec2(floor(gridX), floor(gridZ)) : vec2(floor(gridZ), floor(gridY));
    float panelRnd = p51Hash(cell);

    float fx = fract(absX > 0.48 ? gridX : gridZ);
    float fy = fract(absX > 0.48 ? gridZ : gridY);
    float seamX = min(fx, 1.0 - fx);
    float seamY = min(fy, 1.0 - fy);
    float seamDist = min(seamX, seamY);
    float seamLine = 1.0 - smoothstep(0.008, 0.022, seamDist);

    // Subtle flush rivet dot rows flanking panel joints
    float rivetBand = smoothstep(0.06, 0.035, abs(seamDist - 0.045));
    float rivetRepeat = abs(fract((absX > 0.48 ? gridZ : gridX) * 14.0) - 0.5);
    float rivetDot = rivetBand * (1.0 - smoothstep(0.14, 0.28, rivetRepeat));

    // Preserve CAD cowling/fuselage fastener lines baked in tex_2 (neutral dark lines only)
    float texLum = dot(origTexRgb, vec3(0.30, 0.59, 0.11));
    float texNeutral = 1.0 - smoothstep(0.05, 0.14, abs(origTexRgb.g - origTexRgb.b));
    float cadInk = uHasCadSeams * texNeutral * (1.0 - smoothstep(0.08, 0.44, texLum));

    // 2. Base Bare Alclad Stressed-Skin Aluminum (authentic specular panel-to-panel tone/sheen)
    float microGrain = (p51Hash(floor(vec2(p.z * 52.0, p.x * 52.0 + p.y * 40.0))) - 0.5) * 0.036;
    vec3 alcladBase = vec3(0.45, 0.49, 0.54) * (0.85 + panelRnd * 0.25 + microGrain);

    // Slightly warmer stainless-steel cowling shroud panels behind engine nose
    if (p.z > 2.25 && absX < 0.42 && p.y > 0.05) {
      alcladBase *= vec3(0.95, 0.93, 0.89);
    }

    vec3 col = alcladBase;
    float rFac = 0.19 + panelRnd * 0.11;
    float mFac = 0.86 + panelRnd * 0.06;

    bool isTailEmpennage = (p.z < -2.26 && (p.y > 0.42 || absX > 0.08)) || (p.z < -3.32 && p.y > 0.10);
    bool isNoseAntiGlare = p.z > 1.32 && p.y > 0.30 && n.y > 0.18 && absX < mix(0.24, 0.15, clamp((p.z - 1.32) / 2.75, 0.0, 1.0));

    // 3. Apply Historical Livery Paint Coat
    if (uLiveryMode < 0.5) {
      // LIVERY 0: 332nd Fighter Group ("Red Tails", 15th AF) - Natural Metal + Insignia Red Tail & Nose
      if (isTailEmpennage || p.z > 3.68 || absX > 4.62) {
        col = vec3(0.46, 0.035, 0.035) * (0.94 + panelRnd * 0.10);
        rFac = 0.44 + panelRnd * 0.08;
        mFac = 0.16;
      }
      if (isNoseAntiGlare && p.z <= 3.68) {
        col = vec3(0.115, 0.135, 0.075);
        rFac = 0.78;
        mFac = 0.06;
      }
    } else if (uLiveryMode < 1.5) {
      // LIVERY 1: 8th Air Force Olive Drab 41 over Neutral Grey 43
      float camoSplitY = mix(-0.14, 0.04, clamp((p.z + 3.2) / 6.8, 0.0, 1.0));
      bool isUpperCamo = (absX > 0.42) ? (n.y > -0.10) : (p.y > camoSplitY || n.y > 0.25);
      if (isUpperCamo) {
        col = vec3(0.145, 0.168, 0.095) * (0.92 + panelRnd * 0.14);
        rFac = 0.62 + panelRnd * 0.10;
        mFac = 0.11;
      } else {
        col = vec3(0.36, 0.385, 0.405) * (0.94 + panelRnd * 0.10);
        rFac = 0.66 + panelRnd * 0.08;
        mFac = 0.08;
      }
      // 8th AF Yellow cowl nose ring & white theatre identification bands
      if (p.z > 3.82) {
        col = vec3(0.72, 0.50, 0.05);
        rFac = 0.46;
        mFac = 0.14;
      } else if ((p.z < -2.65 && p.z > -2.92 && absX > 0.22) || (p.z < -2.92 && p.z > -3.18 && p.y > 0.72)) {
        col = vec3(0.80, 0.79, 0.75);
        rFac = 0.56;
        mFac = 0.08;
      }
    } else {
      // LIVERY 2: 357th Fighter Group ("Yoxford Boys", RAF Leiston, England)
      if (isNoseAntiGlare && p.z <= 3.34) {
        col = vec3(0.115, 0.135, 0.075);
        rFac = 0.78;
        mFac = 0.06;
      }
      // Iconic 357th FG Red & Yellow Checkered Nose Cowling Band (z = 3.34..4.07)
      if (p.z > 3.34) {
        float ang = atan(p.y - 0.19, p.x);
        float cRow = floor((p.z - 3.34) * 5.5);
        float cCol = floor(((ang + 3.14159265) / 6.2831853) * 16.0);
        float chk = mod(cRow + cCol, 2.0);
        col = chk < 0.5 ? vec3(0.50, 0.038, 0.038) : vec3(0.78, 0.54, 0.045);
        rFac = 0.44;
        mFac = 0.15;
      }
      // Red rudder accent
      if (p.z < -3.35 && p.y > 0.24) {
        col = vec3(0.46, 0.035, 0.035);
        rFac = 0.46;
        mFac = 0.15;
      }
      // D-Day Lower Wing & Lower Belly Identification Stripes
      bool onLowerWingBand = absX > 0.85 && absX < 2.05 && n.y < -0.22 && p.y < 0.0;
      bool onLowerBellyBand = absX < 0.42 && p.z > -1.72 && p.z < -0.58 && p.y < 0.16 && n.y < 0.22;
      if (onLowerWingBand) {
        float stripeIdx = floor(((absX - 0.85) / 1.20) * 5.0);
        bool isBlack = mod(stripeIdx, 2.0) < 0.5;
        col = isBlack ? vec3(0.04, 0.042, 0.045) : vec3(0.78, 0.77, 0.72);
        rFac = 0.60;
        mFac = 0.08;
      } else if (onLowerBellyBand) {
        float stripeIdx = floor(((p.z + 1.72) / 1.14) * 5.0);
        bool isBlack = mod(stripeIdx, 2.0) < 0.5;
        col = isBlack ? vec3(0.04, 0.042, 0.045) : vec3(0.78, 0.77, 0.72);
        rFac = 0.60;
        mFac = 0.08;
      }
    }

    // 4. USAAF National Insignia ("Stars & Bars") - razor-sharp projection!
    // Upper Left Wing (+X)
    if (p.x > 2.55 && p.x < 4.58 && n.y > 0.35 && p.z > 0.55 && p.z < 2.25) {
      col = p51StarsAndBars(vec2(p.x - 3.58, p.z - 1.50), 0.39, col, rFac, mFac);
    }
    // Underside Right Wing (-X)
    if (p.x < -2.55 && p.x > -4.58 && n.y < -0.35 && p.z > 0.55 && p.z < 2.25) {
      col = p51StarsAndBars(vec2(-p.x - 3.58, p.z - 1.50), 0.39, col, rFac, mFac);
    }
    // Port & Starboard Aft Fuselage Sides
    if (absX < 0.42 && abs(n.x) > 0.32 && p.z > -2.65 && p.z < -1.10 && p.y > -0.25 && p.y < 0.55) {
      float sideSign = p.x >= 0.0 ? 1.0 : -1.0;
      col = p51StarsAndBars(vec2((p.z + 1.88) * sideSign, p.y - 0.14), 0.24, col, rFac, mFac);
    }

    // 5. Wing-Root Black Non-Skid Walkway & Merlin Exhaust Soot Weathering
    if (absX > 0.42 && absX < 0.72 && p.z > 0.38 && p.z < 1.08 && n.y > 0.42) {
      col = vec3(0.036, 0.038, 0.042);
      rFac = 0.88;
      mFac = 0.04;
    }

    if (absX > 0.25 && absX < 0.42 && p.z > 1.45 && p.z < 3.05 && abs(p.y - 0.23) < 0.14) {
      float sootLon = smoothstep(1.45, 2.95, p.z) * (1.0 - smoothstep(2.90, 3.12, p.z));
      float sootVert = 1.0 - smoothstep(0.02, 0.13, abs(p.y - 0.23));
      float soot = sootLon * sootVert * 0.46;
      col = mix(col, vec3(0.08, 0.068, 0.056), soot);
      rFac = mix(rFac, 0.78, soot);
      mFac = mix(mFac, 0.18, soot);
    }

    // Inner ribbed face of belly clamshell doors gets USAAF Zinc Chromate green primer
    if (uIsInnerDoor > 0.5 && n.y > 0.15) {
      col = vec3(0.24, 0.28, 0.13) * (0.92 + panelRnd * 0.14);
      rFac = 0.68;
      mFac = 0.16;
    }

    // 6. Recessed Panel Seams, Flush Rivets & Baked CAD Cowling Fasteners
    float totalInk = clamp(seamLine * 0.48 + rivetDot * 0.20 + cadInk * 0.64, 0.0, 0.78);
    col = mix(col, col * 0.26, totalInk);
    rFac = mix(rFac, 0.76, totalInk * 0.75);
    mFac = mix(mFac, 0.35, totalInk * 0.5);

    outCol = col;
    outRough = clamp(rFac, 0.14, 0.94);
    outMetal = clamp(mFac, 0.02, 0.92);
  }
`;

export function createMustangAirframeSkinMaterial(
  origMat: THREE.Material | null,
  surfaceMaps: { bumpMap: THREE.Texture; roughnessMap: THREE.Texture },
  liveryUniform: MustangLiveryUniform,
  hasCadSeams: boolean,
  isSoftwareGl: boolean,
  isInnerDoor = false
): THREE.MeshStandardMaterial {
  const std = origMat instanceof THREE.MeshStandardMaterial ? origMat : null;
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    map: hasCadSeams && std?.map ? std.map : null,
    bumpMap: surfaceMaps.bumpMap,
    bumpScale: isSoftwareGl ? 0.006 : 0.009,
    roughnessMap: surfaceMaps.roughnessMap,
    roughness: 1.0,
    metalness: 1.0,
    envMapIntensity: 1.24,
    side: std?.side ?? THREE.FrontSide,
  });

  mat.customProgramCacheKey = () =>
    `p51_alclad_skin_v2_${hasCadSeams ? 'cad' : 'raw'}_${isInnerDoor ? 'idoor' : 'skin'}`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uLiveryMode = liveryUniform;
    shader.uniforms.uHasCadSeams = { value: hasCadSeams ? 1.0 : 0.0 };
    shader.uniforms.uIsInnerDoor = { value: isInnerDoor ? 1.0 : 0.0 };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vAirPos;
         varying vec3 vAirNrm;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vAirPos = position;
         vAirNrm = normal;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${MUSTANG_SHADER_COMMON}`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         vec3 p51Col;
         float p51Rough;
         float p51Metal;
         p51ComputeSurface(vAirPos, normalize(vAirNrm), diffuseColor.rgb, p51Col, p51Rough, p51Metal);
         diffuseColor.rgb = p51Col;`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         roughnessFactor = clamp(p51Rough * (0.88 + 0.24 * texelRoughness.g), 0.14, 0.95);`
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
         metalnessFactor = p51Metal;`
      );
  };

  mat.userData.baseOpacity = 1;
  return mat;
}

export function createMustangWheelMaterial(
  origTexture: THREE.Texture | null | undefined,
  trackTex: <T extends THREE.Texture>(t: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): THREE.MeshStandardMaterial {
  const size = 1024;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = size;
  cCanvas.height = size;
  const cCtx = cCanvas.getContext('2d')!;

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d')!;

  const mCanvas = document.createElement('canvas');
  mCanvas.width = size;
  mCanvas.height = size;
  const mCtx = mCanvas.getContext('2d')!;

  // Base image if available (diamond tread in x=0.22..0.28, y=0.80..1.00 in glTF flipY=false space)
  if (origTexture?.image) {
    cCtx.drawImage(origTexture.image as CanvasImageSource, 0, 0, size, size);
  } else {
    cCtx.fillStyle = '#8b939b';
    cCtx.fillRect(0, 0, size, size);
  }

  // Default: hub region (u >= 0.278) -> machined brushed Alclad wheel disc & radial brake lug rings
  rCtx.fillStyle = '#585858'; // roughness ~0.34
  rCtx.fillRect(0, 0, size, size);
  mCtx.fillStyle = '#c8c8c8'; // metalness ~0.78
  mCtx.fillRect(0, 0, size, size);

  // Paint machined aluminum hub zone cleanly (u in [0.278..0.33], v in [0.79..1.0])
  const hubX0 = Math.floor(size * 0.278);
  const hubW = Math.ceil(size * 0.055);
  const y0 = Math.floor(size * 0.79);
  const yH = Math.ceil(size * 0.21);
  cCtx.fillStyle = '#9aa3ac';
  cCtx.fillRect(hubX0, y0, hubW, yH);
  // Subtle concentric brake-drum & lug-bolt stripes
  for (let y = y0; y < size; y += 18) {
    cCtx.fillStyle = 'rgba(40,44,48,0.28)';
    cCtx.fillRect(hubX0, y, hubW, 3);
    cCtx.fillStyle = 'rgba(220,226,232,0.22)';
    cCtx.fillRect(hubX0 + 6, y + 6, hubW - 12, 2);
  }

  // Tire tread zone (u < 0.278) -> deep matte vulcanized charcoal rubber
  const tireX0 = Math.floor(size * 0.215);
  const tireW = hubX0 - tireX0;
  cCtx.fillStyle = 'rgba(22, 24, 26, 0.74)';
  cCtx.fillRect(tireX0, y0, tireW, yH);
  rCtx.fillStyle = '#ebebeb'; // roughness ~0.92
  rCtx.fillRect(tireX0, y0, tireW, yH);
  mCtx.fillStyle = '#080808'; // metalness ~0.03 (ZERO chrome tires!)
  mCtx.fillRect(tireX0, y0, tireW, yH);

  const colorTex = trackTex(new THREE.CanvasTexture(cCanvas));
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.flipY = origTexture?.flipY ?? false;
  colorTex.needsUpdate = true;

  const roughTex = trackTex(new THREE.CanvasTexture(rCanvas));
  roughTex.flipY = origTexture?.flipY ?? false;
  roughTex.needsUpdate = true;

  const metalTex = trackTex(new THREE.CanvasTexture(mCanvas));
  metalTex.flipY = origTexture?.flipY ?? false;
  metalTex.needsUpdate = true;

  const wheelMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: colorTex,
      roughnessMap: roughTex,
      metalnessMap: metalTex,
      roughness: 1.0,
      metalness: 1.0,
      envMapIntensity: 0.72,
    })
  );
  wheelMat.userData.baseOpacity = 1;
  return wheelMat;
}

export function buildMustangHamiltonStandardProp(
  radius: number,
  liveryUniform: MustangLiveryUniform,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): { group: THREE.Group; updateSpinnerLivery: (schemeId: string) => void } {
  const g = new THREE.Group();
  g.name = 'mustang_prop_assembly';

  const spinnerRadius = 0.316;
  const spinnerLen = 0.56;

  // Metallic aluminum backplate ring seating flush against cowlRing (z=4.07)
  const backplateMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#9ca4ac',
      roughness: 0.32,
      metalness: 0.84,
      envMapIntensity: 1.0,
    })
  );
  const backplateGeo = trackGeo(new THREE.CylinderGeometry(spinnerRadius + 0.005, spinnerRadius + 0.005, 0.028, 32));
  backplateGeo.rotateX(Math.PI / 2);
  const backplate = new THREE.Mesh(backplateGeo, backplateMat);
  backplate.name = 'mustang_prop_backplate';
  backplate.position.z = 0.005;
  backplate.castShadow = true;
  backplate.userData.componentId = 'propeller';
  g.add(backplate);

  // Sculpted Parabolic Hamilton Standard Spinner Nose Cone (front & rear bands for authentic 2-tone schemes)

  const spinnerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#a31b1b',
      roughness: 0.36,
      metalness: 0.32,
      envMapIntensity: 0.92,
    })
  );
  const spinnerTipMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#a31b1b',
      roughness: 0.36,
      metalness: 0.32,
      envMapIntensity: 0.92,
    })
  );

  // Rear half (t = 0..0.55)
  const rearPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 8; i++) {
    const t = (i / 8) * 0.54;
    const r = spinnerRadius * Math.pow(1 - t, 0.68);
    rearPts.push(new THREE.Vector2(Math.max(r, 0.004), t * spinnerLen));
  }
  const rearSpinGeo = trackGeo(new THREE.LatheGeometry(rearPts, 32));
  rearSpinGeo.rotateX(Math.PI / 2);
  const rearSpin = new THREE.Mesh(rearSpinGeo, spinnerMat);
  rearSpin.name = 'mustang_prop_spinner_base';
  rearSpin.position.z = 0.014;
  rearSpin.castShadow = true;
  rearSpin.receiveShadow = true;
  rearSpin.userData.componentId = 'propeller';
  g.add(rearSpin);

  // Forward half (t = 0.54..1.0)
  const tipPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 8; i++) {
    const t = 0.54 + (i / 8) * 0.46;
    const r = spinnerRadius * Math.pow(1 - t, 0.68);
    tipPts.push(new THREE.Vector2(Math.max(r, 0.003), t * spinnerLen));
  }
  const tipSpinGeo = trackGeo(new THREE.LatheGeometry(tipPts, 32));
  tipSpinGeo.rotateX(Math.PI / 2);
  const tipSpin = new THREE.Mesh(tipSpinGeo, spinnerTipMat);
  tipSpin.name = 'mustang_prop_spinner_tip';
  tipSpin.position.z = 0.014;
  tipSpin.castShadow = true;
  tipSpin.receiveShadow = true;
  tipSpin.userData.componentId = 'propeller';
  g.add(tipSpin);

  // Black Neoprene Flared Root Cuffs + Metallic Ferrule Collar + Paddle Blades + Yellow Safety Tips
  const collarMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#6b737b', roughness: 0.34, metalness: 0.78 })
  );
  const cuffMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.56, metalness: 0.14 })
  );
  const bladeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#181a1d', roughness: 0.42, metalness: 0.24, envMapIntensity: 0.85 })
  );
  const tipMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.48, metalness: 0.10 })
  );

  // Blade geometry (square-tipped wide-chord Hamilton Standard Hydromatic paddle)
  const rootStart = 0.24;
  const cuffEnd = 0.44;
  const tipBreak = radius * 0.90;
  const maxW = 0.175;

  // Flared root cuff profile
  const cuffShape = new THREE.Shape();
  cuffShape.moveTo(-0.044, rootStart - 0.03);
  cuffShape.bezierCurveTo(-0.072, rootStart + 0.06, -maxW * 0.48, cuffEnd - 0.05, -maxW * 0.46, cuffEnd);
  cuffShape.lineTo(maxW * 0.46, cuffEnd);
  cuffShape.bezierCurveTo(maxW * 0.48, cuffEnd - 0.05, 0.072, rootStart + 0.06, 0.044, rootStart - 0.03);
  cuffShape.closePath();

  const cuffGeo = trackGeo(
    new THREE.ExtrudeGeometry(cuffShape, {
      depth: 0.042,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.008,
      bevelSegments: 2,
    })
  );
  cuffGeo.translate(0, 0, -0.021);

  // Main black paddle airfoil body (cuffEnd -> tipBreak)
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-maxW * 0.45, cuffEnd - 0.01);
  bladeShape.bezierCurveTo(-maxW * 0.53, cuffEnd + (tipBreak - cuffEnd) * 0.35, -maxW * 0.48, tipBreak - 0.16, -maxW * 0.35, tipBreak);
  bladeShape.lineTo(maxW * 0.35, tipBreak);
  bladeShape.bezierCurveTo(maxW * 0.48, tipBreak - 0.16, maxW * 0.53, cuffEnd + (tipBreak - cuffEnd) * 0.35, maxW * 0.45, cuffEnd - 0.01);
  bladeShape.closePath();

  const bladeGeo = trackGeo(
    new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 2,
    })
  );
  bladeGeo.translate(0, 0, -0.011);

  // Rounded-square Hamilton Standard yellow tip cap
  const tipEnd = radius * 0.99;
  const tipShape = new THREE.Shape();
  tipShape.moveTo(-maxW * 0.35, tipBreak - 0.002);
  tipShape.bezierCurveTo(-maxW * 0.32, tipEnd - 0.015, -maxW * 0.16, tipEnd, 0, tipEnd);
  tipShape.bezierCurveTo(maxW * 0.16, tipEnd, maxW * 0.32, tipEnd - 0.015, maxW * 0.35, tipBreak - 0.002);
  tipShape.closePath();

  const tipGeo = trackGeo(
    new THREE.ExtrudeGeometry(tipShape, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
    })
  );
  tipGeo.translate(0, 0, -0.009);

  const collarGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.058, 0.08, 12));

  for (let i = 0; i < 4; i++) {
    const holder = new THREE.Group();
    holder.position.z = 0.21;
    holder.rotation.z = (i * Math.PI) / 2;

    const collar = new THREE.Mesh(collarGeo, collarMat);
    collar.name = `mustang_prop_collar_${i}`;
    collar.position.y = rootStart - 0.03;
    collar.castShadow = true;
    collar.userData.componentId = 'propeller';
    holder.add(collar);

    const pitch = new THREE.Group();
    pitch.rotation.y = 0.42; // Constant-speed coarse pitch angle

    const cuff = new THREE.Mesh(cuffGeo, cuffMat);
    cuff.name = `mustang_prop_cuff_${i}`;
    cuff.castShadow = true;
    cuff.userData.componentId = 'propeller';
    pitch.add(cuff);

    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.name = `mustang_prop_blade_${i}`;
    blade.castShadow = true;
    blade.receiveShadow = true;
    blade.userData.componentId = 'propeller';
    pitch.add(blade);

    const tip = new THREE.Mesh(tipGeo, tipMat);
    tip.name = `mustang_prop_tip_${i}`;
    tip.castShadow = true;
    tip.userData.componentId = 'propeller';
    pitch.add(tip);

    holder.add(pitch);
    g.add(holder);
  }

  const updateSpinnerLivery = (schemeId: string) => {
    const idx = liveryIdToIndex(schemeId);
    liveryUniform.value = idx;
    if (idx === 0) {
      // 332nd Red Tails: solid Insignia Red spinner
      spinnerMat.color.set('#9e1b1b');
      spinnerTipMat.color.set('#9e1b1b');
    } else if (idx === 1) {
      // 8th AF Olive Drab: Yellow tip + Olive base
      spinnerMat.color.set('#3e4630');
      spinnerTipMat.color.set('#d4a21c');
    } else {
      // 357th FG Yoxford Boys: Red base + Chrome Yellow forward spinner
      spinnerMat.color.set('#a81d1d');
      spinnerTipMat.color.set('#eab308');
    }
    spinnerMat.needsUpdate = true;
    spinnerTipMat.needsUpdate = true;
  };

  return { group: g, updateSpinnerLivery };
}

export function buildMustangCockpitAndCanopy(
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  isSoftwareGl: boolean
): { interiorGroup: THREE.Group; canopyGroup: THREE.Group } {
  const interiorGroup = new THREE.Group();
  interiorGroup.name = 'mustang_cockpit_interior';

  const interiorGreenMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#4c5e3c', roughness: 0.72, metalness: 0.22 })
  );
  const armorPlateMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#2b312d', roughness: 0.58, metalness: 0.52 })
  );
  const cushionMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#5c533b', roughness: 0.84, metalness: 0.04 })
  );
  const leatherMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#221814', roughness: 0.78, metalness: 0.06 })
  );
  const blackMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.44, metalness: 0.62 })
  );
  const sightGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#fbbf24',
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  // Pilot aluminum & olive seat assembly inside cockpit opening (z=0.58..1.20)
  const seatPan = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.045, 0.28)), interiorGreenMat);
  seatPan.name = 'mustang_cockpit_seat';
  seatPan.position.set(0, 0.14, 0.84);
  seatPan.userData.componentId = 'bubble-canopy';
  interiorGroup.add(seatPan);

  const seatCushion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.04, 0.24)), cushionMat);
  seatCushion.name = 'mustang_cockpit_cushion';
  seatCushion.position.set(0, 0.17, 0.84);
  seatCushion.userData.componentId = 'bubble-canopy';
  interiorGroup.add(seatCushion);

  const seatBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.36, 0.035)), interiorGreenMat);
  seatBack.name = 'mustang_cockpit_seatback';
  seatBack.position.set(0, 0.34, 0.69);
  seatBack.rotation.x = 0.18;
  seatBack.userData.componentId = 'bubble-canopy';
  interiorGroup.add(seatBack);

  // Pilot armor plate & black padded headrest
  const armorBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 0.44, 0.024)), armorPlateMat);
  armorBack.name = 'mustang_cockpit_armor';
  armorBack.position.set(0, 0.44, 0.65);
  armorBack.rotation.x = 0.18;
  armorBack.userData.componentId = 'bubble-canopy';
  interiorGroup.add(armorBack);

  const headrest = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.068, 0.075, 14)), leatherMat);
  headrest.name = 'mustang_cockpit_headrest';
  headrest.rotation.x = Math.PI / 2;
  headrest.position.set(0, 0.61, 0.65);
  headrest.userData.componentId = 'bubble-canopy';
  interiorGroup.add(headrest);

  // Control stick & throttle quadrant grip
  const stickShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.013, 0.016, 0.30, 8)), blackMetalMat);
  stickShaft.name = 'mustang_cockpit_stick';
  stickShaft.position.set(0, 0.27, 1.04);
  stickShaft.rotation.x = -0.1;
  stickShaft.userData.componentId = 'bubble-canopy';
  interiorGroup.add(stickShaft);

  const stickGrip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 0.075, 0.038)), leatherMat);
  stickGrip.name = 'mustang_cockpit_grip';
  stickGrip.position.set(0, 0.42, 1.02);
  stickGrip.rotation.x = 0.22;
  stickGrip.userData.componentId = 'bubble-canopy';
  interiorGroup.add(stickGrip);

  // K-14 Gyroscopic Lead-Computing Gunsight on top of instrument shroud (z=1.34..1.52)
  const k14Body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.085, 0.12)), blackMetalMat);
  k14Body.name = 'mustang_cockpit_k14';
  k14Body.position.set(0, 0.69, 1.40);
  k14Body.userData.componentId = 'bubble-canopy';
  interiorGroup.add(k14Body);

  const k14Lens = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.082, 0.068)), sightGlassMat);
  k14Lens.name = 'mustang_cockpit_k14_glass';
  k14Lens.position.set(0, 0.765, 1.38);
  k14Lens.rotation.x = -Math.PI * 0.25;
  k14Lens.userData.componentId = 'bubble-canopy';
  interiorGroup.add(k14Lens);

  // Rear radio shelf & SCR-522 / fuselage tank deck behind armor plate (z=0.10..0.60)
  const radioDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.09, 0.44)), blackMetalMat);
  radioDeck.name = 'mustang_cockpit_radio';
  radioDeck.position.set(0, 0.50, 0.34);
  radioDeck.userData.componentId = 'bubble-canopy';
  interiorGroup.add(radioDeck);

  // ---------------------------------------------------------------------------
  // LOFTED BLOWN TEARDROP BUBBLE CANOPY + METALLIC SLIDING FRAME
  // Exact cross-section profile mating frontCanopySeal (z=1.25) -> aft spine (z=-0.20)
  // ---------------------------------------------------------------------------
  const canopyGroup = new THREE.Group();
  canopyGroup.name = 'mustang_canopy_hood';

  const zSlices = 22;
  const arcSegs = 20;
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const profileAt = (u: number) => {
    // u=0 is aft tail tip (z=-0.20), u=1 is front windshield hoop (z=1.255)
    const z = THREE.MathUtils.lerp(-0.20, 1.255, u);
    // Fuselage spine sill rises slightly aft while narrowing cleanly
    const sillY = THREE.MathUtils.lerp(0.71, 0.488, Math.pow(u, 0.78));
    const halfW = Math.sin(Math.pow(u, 0.62) * (Math.PI * 0.5)) * 0.332;
    // Blown teardrop bulge reaches peak height (~0.97) behind pilot's head (u ~ 0.72)
    const domeH = Math.sin(Math.pow(u, 0.55) * Math.PI * 0.62) * 0.475;
    return { z, sillY, halfW: Math.max(0.025, halfW), domeH: Math.max(0.015, domeH) };
  };

  for (let i = 0; i <= zSlices; i++) {
    const u = i / zSlices;
    const { z, sillY, halfW, domeH } = profileAt(u);
    for (let j = 0; j <= arcSegs; j++) {
      const v = j / arcSegs; // 0 = starboard bottom sill, 0.5 = crown, 1 = port bottom sill
      const theta = v * Math.PI;
      const x = -Math.cos(theta) * halfW;
      const y = sillY + Math.pow(Math.sin(theta), 0.86) * domeH;
      positions.push(x, y, z);

      const nx = -Math.cos(theta) / Math.max(halfW, 0.05);
      const ny = Math.sin(theta) / Math.max(domeH, 0.05);
      const len = Math.hypot(nx, ny) || 1;
      normals.push(nx / len, ny / len, 0);
      uvs.push(v, u);
    }
  }

  for (let i = 0; i < zSlices; i++) {
    for (let j = 0; j < arcSegs; j++) {
      const a = i * (arcSegs + 1) + j;
      const b = a + 1;
      const c = (i + 1) * (arcSegs + 1) + j;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const glassGeo = trackGeo(new THREE.BufferGeometry());
  glassGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  glassGeo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  glassGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  glassGeo.setIndex(indices);
  glassGeo.computeVertexNormals();

  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#d4e6f1',
      roughness: isSoftwareGl ? 0.09 : 0.045,
      metalness: 0.04,
      clearcoat: isSoftwareGl ? 0.45 : 0.96,
      clearcoatRoughness: 0.05,
      reflectivity: 0.92,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      envMapIntensity: 1.55,
      side: THREE.DoubleSide,
    })
  );
  glassMat.userData.baseOpacity = glassMat.opacity;
  glassMat.userData.isGlass = true;

  const bubbleMesh = new THREE.Mesh(glassGeo, glassMat);
  bubbleMesh.name = 'mustang_canopy_glass';
  bubbleMesh.castShadow = false;
  bubbleMesh.userData.componentId = 'bubble-canopy';
  canopyGroup.add(bubbleMesh);

  // Extruded Metallic Lower Sliding Rail + Forward Sealing Hoop (matches windshieldFrame!)
  const frameMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#4e565e',
      roughness: 0.42,
      metalness: 0.72,
      envMapIntensity: 1.05,
    })
  );

  for (const side of [-1, 1]) {
    const railPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i++) {
      const { z, sillY, halfW } = profileAt(i / 16);
      railPts.push(new THREE.Vector3(side * halfW, sillY + 0.004, z));
    }
    const railCurve = new THREE.CatmullRomCurve3(railPts);
    const railGeo = trackGeo(new THREE.TubeGeometry(railCurve, 18, 0.014, 8, false));
    const rail = new THREE.Mesh(railGeo, frameMat);
    rail.name = side > 0 ? 'mustang_canopy_rail_l' : 'mustang_canopy_rail_r';
    rail.castShadow = true;
    rail.userData.componentId = 'bubble-canopy';
    canopyGroup.add(rail);
  }

  // Forward hoop arch mating frontCanopySeal
  const hoopPts: THREE.Vector3[] = [];
  const pFront = profileAt(0.995);
  for (let j = 0; j <= 16; j++) {
    const theta = (j / 16) * Math.PI;
    hoopPts.push(
      new THREE.Vector3(
        -Math.cos(theta) * pFront.halfW,
        pFront.sillY + Math.pow(Math.sin(theta), 0.86) * pFront.domeH,
        pFront.z
      )
    );
  }
  const hoopGeo = trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hoopPts), 18, 0.016, 8, false));
  const hoopMesh = new THREE.Mesh(hoopGeo, frameMat);
  hoopMesh.name = 'mustang_canopy_front_arch';
  hoopMesh.castShadow = true;
  hoopMesh.userData.componentId = 'bubble-canopy';
  canopyGroup.add(hoopMesh);

  return { interiorGroup, canopyGroup };
}
