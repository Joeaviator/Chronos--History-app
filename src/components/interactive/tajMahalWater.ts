import * as THREE from 'three';

export interface ReflectingPoolSystem {
  mesh: THREE.Mesh;
  update: (
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    elapsedSec: number,
    sunDir: THREE.Vector3,
    sunColor: THREE.Color,
    deepColor: THREE.Color,
    skyTint: THREE.Color,
    rippleStrength: number
  ) => void;
  dispose: () => void;
}

/**
 * Physically grounded planar reflecting pool built with a dedicated WebGLRenderTarget
 * and mirrored virtual camera (matching real Taj Mahal calm pool reflections of the dome,
 * minarets, cypress trees, and drifting clouds — never a fake flat texture or glass mirror).
 */
export function createReflectingPoolWater(
  width: number,
  length: number,
  waterY: number,
  centerZ: number,
  isSoftwareGl: boolean,
  fountainZPositions: number[]
): ReflectingPoolSystem {
  const rtSize = isSoftwareGl ? 384 : 1024;
  const renderTarget = new THREE.WebGLRenderTarget(rtSize, rtSize, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    depthBuffer: true,
    stencilBuffer: false,
  });

  // Pack up to 14 fountain Z coordinates (world space) into uniform array for soft concentric ripples
  const maxFountains = 14;
  const fZArr = new Float32Array(maxFountains);
  for (let i = 0; i < maxFountains; i++) {
    fZArr[i] = i < fountainZPositions.length ? fountainZPositions[i] : 9999.0;
  }

  const texMatrix = new THREE.Matrix4();
  const geometry = new THREE.PlaneGeometry(width, length, 24, 96);
  geometry.rotateX(-Math.PI / 2);

  const material = new THREE.ShaderMaterial({
    uniforms: {
      tReflection: { value: renderTarget.texture },
      uTexMatrix: { value: texMatrix },
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(0.4, 0.5, 0.3).normalize() },
      uSunColor: { value: new THREE.Color('#fff2d2') },
      uDeepColor: { value: new THREE.Color('#273326') }, // Warm olive-slate Mughal pool depth (matches reference!)
      uSkyTint: { value: new THREE.Color('#9ab3c2') },
      uRippleStrength: { value: 1.0 },
      uPoolHalfW: { value: width * 0.5 },
      uPoolCenterZ: { value: centerZ },
      uPoolHalfL: { value: length * 0.5 },
      uFountainZ: { value: fZArr },
      uFountainCount: { value: Math.min(fountainZPositions.length, maxFountains) },
    },
    vertexShader: `
      uniform mat4 uTexMatrix;
      varying vec4 vReflUv;
      varying vec3 vWorldPos;
      varying vec2 vPoolUv;
      void main() {
        vPoolUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vReflUv = uTexMatrix * worldPos;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform sampler2D tReflection;
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uDeepColor;
      uniform vec3 uSkyTint;
      uniform float uRippleStrength;
      uniform float uPoolHalfW;
      uniform float uPoolCenterZ;
      uniform float uPoolHalfL;
      uniform float uFountainZ[14];
      uniform int uFountainCount;

      varying vec4 vReflUv;
      varying vec3 vWorldPos;
      varying vec2 vPoolUv;

      // Subtle continuous multi-directional wave height derivative
      vec2 waveSlope(vec2 p, float t) {
        float sx = 0.0;
        float sz = 0.0;

        // Long gentle breeze ripples moving down the Charbagh pool
        float a1 = p.x * 2.15 + p.y * 0.72 + t * 1.15;
        sx += cos(a1) * 0.0038;
        sz += cos(a1) * 0.0014;

        float a2 = p.x * -1.45 + p.y * 1.95 - t * 0.92;
        sx += cos(a2) * -0.0028;
        sz += cos(a2) * 0.0034;

        float a3 = p.x * 4.3 + p.y * 3.1 + t * 1.78;
        sx += cos(a3) * 0.0018;
        sz += cos(a3) * 0.0015;

        float a4 = p.x * -3.6 + p.y * 5.2 - t * 1.45;
        sx += cos(a4) * -0.0012;
        sz += cos(a4) * 0.0019;

        // Delicate concentric rings from each centerline bronze fountain spout
        for (int i = 0; i < 14; i++) {
          if (i >= uFountainCount) break;
          vec2 d = vec2(p.x, p.y - uFountainZ[i]);
          float dist = length(d);
          if (dist < 2.25) {
            float env = exp(-dist * 1.55) * smoothstep(0.06, 0.25, dist);
            float phase = dist * 16.0 - t * 3.1;
            float ring = cos(phase) * 0.0042 * env;
            vec2 dir = dist > 0.001 ? d / dist : vec2(0.0);
            sx += dir.x * ring;
            sz += dir.y * ring;
          }
        }

        return vec2(sx, sz) * uRippleStrength;
      }

      void main() {
        vec2 slope = waveSlope(vWorldPos.xz, uTime);
        vec3 N = normalize(vec3(-slope.x * 16.0, 1.0, -slope.y * 16.0));
        vec3 V = normalize(cameraPosition - vWorldPos);
        float NdotV = clamp(dot(N, V), 0.001, 1.0);

        // Soft edge dampening right against the marble curb so reflections feel grounded
        float edgeX = 1.0 - smoothstep(uPoolHalfW - 0.55, uPoolHalfW, abs(vWorldPos.x));
        float edgeZ = 1.0 - smoothstep(uPoolHalfL - 0.85, uPoolHalfL, abs(vWorldPos.z - uPoolCenterZ));
        float edgeMask = edgeX * edgeZ;

        // Projective planar reflection UV + subtle wave distortion
        vec4 projUv = vReflUv;
        float distFade = clamp(projUv.w * 0.06, 0.35, 1.6);
        vec2 distort = slope * (1.2 + edgeMask * 1.55) * distFade;
        vec2 reflCoord = clamp(projUv.xy / max(projUv.w, 0.0001) + distort, 0.003, 0.997);

        vec3 reflCol = texture2D(tReflection, reflCoord).rgb;

        // Schlick Fresnel (calm shallow pool: ~0.04 at straight down, ~0.88 at iconic low vista!)
        float fresnel = 0.08 + 0.82 * pow(1.0 - NdotV, 3.2);

        // Subtle underwater stone-bed tonal depth (slightly darker near curbs/contact shadow)
        float curbShadow = 0.62 + 0.38 * edgeMask;
        float subtleDepth = 0.88 + 0.12 * sin(vWorldPos.z * 0.25 + vWorldPos.x * 0.7);
        vec3 waterBody = mix(uDeepColor * 0.78, uDeepColor * 1.18, subtleDepth) * curbShadow;
        waterBody = mix(waterBody, uSkyTint * 0.26, 0.14);

        // Soft stone-wall ambient shadow along outer 0.45 m of the raised marble curb
        vec3 color = mix(waterBody, reflCol * (0.94 + 0.06 * edgeMask), clamp(fresnel * curbShadow, 0.12, 0.90));

        // Gentle sunlight specular glint (restrained — never harsh plastic sparkle!)
        vec3 L = normalize(uSunDir);
        vec3 H = normalize(L + V);
        float spec = pow(max(dot(N, H), 0.0), 190.0) * 0.42;
        float broadSheen = pow(max(dot(N, H), 0.0), 22.0) * 0.065;
        color += uSunColor * (spec + broadSheen) * edgeMask;

        // Crisp subtle meniscus darkening where water meets the marble wall
        color *= 0.90 + 0.10 * smoothstep(0.0, 0.25, edgeX * edgeZ);

        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: false,
    depthWrite: true,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(0, waterY, centerZ);
  mesh.receiveShadow = false;
  mesh.renderOrder = 1;

  // Pre-allocated GC-free math objects for the mirrored reflection camera
  const virtualCamera = new THREE.PerspectiveCamera();
  const reflectorWorldPosition = new THREE.Vector3(0, waterY, centerZ);
  const normal = new THREE.Vector3(0, 1, 0);
  const cameraWorldPosition = new THREE.Vector3();
  const rotationMatrix = new THREE.Matrix4();
  const lookAtPosition = new THREE.Vector3();
  const clipPlane = new THREE.Vector4();
  const view = new THREE.Vector3();
  const target = new THREE.Vector3();
  const q = new THREE.Vector4();
  const reflectorPlane = new THREE.Plane();
  const _biasMatrix = new THREE.Matrix4().set(
    0.5, 0.0, 0.0, 0.5,
    0.0, 0.5, 0.0, 0.5,
    0.0, 0.0, 0.5, 0.5,
    0.0, 0.0, 0.0, 1.0
  );

  const update = (
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    elapsedSec: number,
    sunDir: THREE.Vector3,
    sunColor: THREE.Color,
    deepColor: THREE.Color,
    skyTint: THREE.Color,
    rippleStrength: number
  ) => {
    material.uniforms.uTime.value = elapsedSec;
    material.uniforms.uSunDir.value.copy(sunDir).normalize();
    material.uniforms.uSunColor.value.copy(sunColor);
    material.uniforms.uDeepColor.value.copy(deepColor);
    material.uniforms.uSkyTint.value.copy(skyTint);
    material.uniforms.uRippleStrength.value = rippleStrength;

    // Only render the planar reflection when camera is above water surface
    camera.updateMatrixWorld();
    cameraWorldPosition.setFromMatrixPosition(camera.matrixWorld);
    reflectorWorldPosition.set(0, waterY, centerZ);
    view.subVectors(reflectorWorldPosition, cameraWorldPosition);
    if (view.dot(normal) > 0) return;

    // Mirror camera position & look vector across horizontal plane y = waterY
    view.reflect(normal).negate().add(reflectorWorldPosition);

    rotationMatrix.extractRotation(camera.matrixWorld);
    lookAtPosition.set(0, 0, -1).applyMatrix4(rotationMatrix).add(cameraWorldPosition);

    target.subVectors(reflectorWorldPosition, lookAtPosition);
    target.reflect(normal).negate().add(reflectorWorldPosition);

    virtualCamera.position.copy(view);
    virtualCamera.up.set(0, 1, 0).applyMatrix4(rotationMatrix).reflect(normal);
    virtualCamera.lookAt(target);
    virtualCamera.far = camera.far;
    virtualCamera.near = camera.near;
    virtualCamera.fov = camera.fov;
    virtualCamera.aspect = camera.aspect;
    virtualCamera.updateMatrixWorld();
    virtualCamera.projectionMatrix.copy(camera.projectionMatrix);

    // Build projective texture coordinate matrix for sampling the reflection RT
    texMatrix.copy(_biasMatrix);
    texMatrix.multiply(virtualCamera.projectionMatrix);
    texMatrix.multiply(virtualCamera.matrixWorldInverse);

    // Oblique near-plane clipping so geometry submerged below water never leaks into reflection
    reflectorPlane.setFromNormalAndCoplanarPoint(normal, reflectorWorldPosition);
    reflectorPlane.applyMatrix4(virtualCamera.matrixWorldInverse);
    clipPlane.set(
      reflectorPlane.normal.x,
      reflectorPlane.normal.y,
      reflectorPlane.normal.z,
      reflectorPlane.constant
    );

    const projectionMatrix = virtualCamera.projectionMatrix;
    q.x = (Math.sign(clipPlane.x) + projectionMatrix.elements[8]) / projectionMatrix.elements[0];
    q.y = (Math.sign(clipPlane.y) + projectionMatrix.elements[9]) / projectionMatrix.elements[5];
    q.z = -1.0;
    q.w = (1.0 + projectionMatrix.elements[10]) / projectionMatrix.elements[14];
    clipPlane.multiplyScalar(2.0 / clipPlane.dot(q));
    projectionMatrix.elements[2] = clipPlane.x;
    projectionMatrix.elements[6] = clipPlane.y;
    projectionMatrix.elements[10] = clipPlane.z + 1.0 - 0.003;
    projectionMatrix.elements[14] = clipPlane.w;

    // Render scene into reflection target with the pool surface temporarily hidden
    const prevTarget = renderer.getRenderTarget();
    const prevShadowAutoUpdate = renderer.shadowMap.autoUpdate;
    const prevXrEnabled = renderer.xr.enabled;

    mesh.visible = false;
    renderer.shadowMap.autoUpdate = false;
    renderer.xr.enabled = false;

    renderer.setRenderTarget(renderTarget);
    renderer.clear();
    renderer.render(scene, virtualCamera);

    mesh.visible = true;
    renderer.xr.enabled = prevXrEnabled;
    renderer.shadowMap.autoUpdate = prevShadowAutoUpdate;
    renderer.setRenderTarget(prevTarget);
  };

  const dispose = () => {
    renderTarget.dispose();
    geometry.dispose();
    material.dispose();
  };

  return { mesh, update, dispose };
}
