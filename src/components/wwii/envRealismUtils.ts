import * as THREE from 'three';

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface ProceduralPbrPair {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

/**
 * Generates seamless-feel stone/plaster/brick/mud/concrete canvas PBR maps for
 * grounded environments (zero external URLs, proper SRGBColorSpace & anisotropy).
 */
export function createSurfacePbrMaps(
  kind: 'soil' | 'mud' | 'cobble' | 'concrete' | 'brick' | 'plaster' | 'timber' | 'snow' | 'grass',
  seed = 101,
  size = 512,
  repeat = 1
): ProceduralPbrPair {
  const rand = mulberry32(seed);
  const cCol = document.createElement('canvas');
  const cBmp = document.createElement('canvas');
  const cRgh = document.createElement('canvas');
  cCol.width = cBmp.width = cRgh.width = size;
  cCol.height = cBmp.height = cRgh.height = size;
  const ctxC = cCol.getContext('2d')!;
  const ctxB = cBmp.getContext('2d')!;
  const ctxR = cRgh.getContext('2d')!;

  const defaults: Record<typeof kind, { col: string; rgh: string }> = {
    soil: { col: '#5c4e3b', rgh: '#d8d8d8' },
    mud: { col: '#433728', rgh: '#909090' },
    cobble: { col: '#696660', rgh: '#c0c0c0' },
    concrete: { col: '#848078', rgh: '#d2d2d2' },
    brick: { col: '#7a4533', rgh: '#dcdcdc' },
    plaster: { col: '#c7beab', rgh: '#dadada' },
    timber: { col: '#5d442d', rgh: '#ccCccc' },
    snow: { col: '#dde4ec', rgh: '#d8d8d8' },
    grass: { col: '#4e5d38', rgh: '#dedede' },
  };
  ctxC.fillStyle = defaults[kind].col;
  ctxC.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#808080';
  ctxB.fillRect(0, 0, size, size);
  ctxR.fillStyle = defaults[kind].rgh;
  ctxR.fillRect(0, 0, size, size);

  if (kind === 'cobble') {
    const rows = 14;
    const rh = size / rows;
    for (let r = 0; r < rows; r++) {
      const cols = 10;
      const offset = r % 2 === 0 ? 0 : size / cols / 2;
      for (let c = -1; c <= cols; c++) {
        const w = size / cols - 4;
        const h = rh - 4;
        const x = c * (size / cols) + offset + 2;
        const y = r * rh + 2;
        const v = 88 + Math.floor(rand() * 44);
        ctxC.fillStyle = `rgb(${v + 4},${v + 2},${v - 2})`;
        ctxC.fillRect(x, y, w, h);
        const bv = 145 + Math.floor(rand() * 70);
        ctxB.fillStyle = `rgb(${bv},${bv},${bv})`;
        ctxB.fillRect(x, y, w, h);
        const rv = 135 + Math.floor(rand() * 65);
        ctxR.fillStyle = `rgb(${rv},${rv},${rv})`;
        ctxR.fillRect(x, y, w, h);
      }
    }
  } else if (kind === 'brick') {
    const rows = 16;
    const rh = size / rows;
    ctxC.fillStyle = '#8e8679';
    ctxC.fillRect(0, 0, size, size);
    for (let r = 0; r < rows; r++) {
      const cols = 7;
      const offset = r % 2 === 0 ? 0 : size / cols / 2;
      for (let c = -1; c <= cols; c++) {
        const w = size / cols - 3;
        const h = rh - 3;
        const x = c * (size / cols) + offset + 1.5;
        const y = r * rh + 1.5;
        const red = 104 + Math.floor(rand() * 46);
        const grn = 54 + Math.floor(rand() * 26);
        const blu = 38 + Math.floor(rand() * 20);
        ctxC.fillStyle = `rgb(${red},${grn},${blu})`;
        ctxC.fillRect(x, y, w, h);
        ctxB.fillStyle = '#c8c8c8';
        ctxB.fillRect(x, y, w, h);
      }
    }
  } else if (kind === 'timber') {
    for (let i = 0; i < 240; i++) {
      const y = rand() * size;
      const h = 1 + rand() * 3.5;
      const dark = rand() > 0.5;
      ctxC.fillStyle = dark ? 'rgba(38,24,14,0.22)' : 'rgba(130,98,66,0.16)';
      ctxC.fillRect(0, y, size, h);
      ctxB.fillStyle = dark ? 'rgba(70,70,70,0.3)' : 'rgba(185,185,185,0.25)';
      ctxB.fillRect(0, y, size, h);
    }
    for (let p = 0; p < 8; p++) {
      const py = (p / 8) * size;
      ctxC.fillStyle = 'rgba(20,12,8,0.5)';
      ctxC.fillRect(0, py, size, 2);
      ctxB.fillStyle = '#303030';
      ctxB.fillRect(0, py, size, 2);
    }
  } else {
    // Organic layered speckles & soft patches for soil, mud, grass, concrete, plaster, snow
    const blobCount = kind === 'snow' ? 90 : 160;
    for (let i = 0; i < blobCount; i++) {
      const cx = rand() * size;
      const cy = rand() * size;
      const rad = 16 + rand() * 72;
      const gC = ctxC.createRadialGradient(cx, cy, 1, cx, cy, rad);
      if (kind === 'grass') {
        gC.addColorStop(0, rand() > 0.45 ? 'rgba(98,116,58,0.16)' : 'rgba(54,64,34,0.18)');
      } else if (kind === 'mud') {
        gC.addColorStop(0, rand() > 0.5 ? 'rgba(42,32,22,0.25)' : 'rgba(84,70,52,0.22)');
      } else if (kind === 'snow') {
        gC.addColorStop(0, rand() > 0.5 ? 'rgba(248,252,255,0.28)' : 'rgba(180,192,208,0.20)');
      } else if (kind === 'plaster') {
        gC.addColorStop(0, rand() > 0.5 ? 'rgba(155,142,120,0.16)' : 'rgba(224,216,200,0.16)');
      } else if (kind === 'concrete') {
        gC.addColorStop(0, rand() > 0.5 ? 'rgba(96,94,88,0.16)' : 'rgba(162,158,148,0.14)');
      } else {
        gC.addColorStop(0, rand() > 0.5 ? 'rgba(72,58,42,0.20)' : 'rgba(128,110,82,0.18)');
      }
      gC.addColorStop(1, 'rgba(0,0,0,0)');
      ctxC.fillStyle = gC;
      ctxC.beginPath();
      ctxC.arc(cx, cy, rad, 0, Math.PI * 2);
      ctxC.fill();

      const gB = ctxB.createRadialGradient(cx, cy, 1, cx, cy, rad);
      gB.addColorStop(0, rand() > 0.5 ? 'rgba(210,210,210,0.14)' : 'rgba(60,60,60,0.14)');
      gB.addColorStop(1, 'rgba(128,128,128,0)');
      ctxB.fillStyle = gB;
      ctxB.beginPath();
      ctxB.arc(cx, cy, rad, 0, Math.PI * 2);
      ctxB.fill();

      if (kind === 'mud') {
        const gR = ctxR.createRadialGradient(cx, cy, 1, cx, cy, rad * 0.8);
        gR.addColorStop(0, rand() > 0.52 ? 'rgba(55,55,55,0.34)' : 'rgba(205,205,205,0.22)');
        gR.addColorStop(1, 'rgba(144,144,144,0)');
        ctxR.fillStyle = gR;
        ctxR.beginPath();
        ctxR.arc(cx, cy, rad * 0.8, 0, Math.PI * 2);
        ctxR.fill();
      }
    }
  }

  // Micro grain across all surfaces
  const grit = kind === 'snow' ? 1800 : 4200;
  for (let i = 0; i < grit; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const s = 1 + rand() * 2.2;
    ctxC.fillStyle = rand() > 0.5 ? 'rgba(255,250,240,0.06)' : 'rgba(20,16,12,0.07)';
    ctxC.fillRect(x, y, s, s);
    ctxB.fillStyle = rand() > 0.5 ? 'rgba(235,235,235,0.10)' : 'rgba(40,40,40,0.10)';
    ctxB.fillRect(x, y, s, s);
  }

  const setup = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.anisotropy = 4;
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    map: setup(cCol, true),
    bumpMap: setup(cBmp, false),
    roughnessMap: setup(cRgh, false),
  };
}

/**
 * Generates an organic multi-branch broadleaf tree (oak/birch/elm/poplar) with
 * curved limbs and layered foliage puffs so landscapes never look like lone cones or balls.
 */
export function buildBroadleafTree(
  seed: number,
  options: {
    height?: number;
    trunkColor?: number;
    foliageColors?: number[];
    winterBare?: boolean;
  } = {}
): THREE.Group {
  const rand = mulberry32(seed);
  const g = new THREE.Group();
  const h = options.height ?? 5.5 + rand() * 3.8;
  const trunkMat = new THREE.MeshStandardMaterial({
    color: options.trunkColor ?? 0x4b3b2c,
    roughness: 0.94,
    metalness: 0.02,
  });

  // Main tapered slightly curved trunk
  const trunkH = h * 0.48;
  const trunkGeo = new THREE.CylinderGeometry(0.11, 0.24 + rand() * 0.08, trunkH, 8);
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.position.y = trunkH * 0.5;
  trunk.rotation.set((rand() - 0.5) * 0.08, rand() * Math.PI * 2, (rand() - 0.5) * 0.08);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const branchCount = 4 + Math.floor(rand() * 3);
  const palette = options.foliageColors ?? [0x3c542b, 0x4b6533, 0x566f3a, 0x354925];

  for (let i = 0; i < branchCount; i++) {
    const a = (i / branchCount) * Math.PI * 2 + (rand() - 0.5) * 0.5;
    const blen = h * (0.28 + rand() * 0.16);
    const tilt = 0.42 + rand() * 0.46;
    const limb = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.095, blen, 6),
      trunkMat
    );
    const by = trunkH * (0.68 + rand() * 0.28);
    limb.position.set(Math.cos(a) * blen * 0.32, by + Math.cos(tilt) * blen * 0.35, Math.sin(a) * blen * 0.32);
    limb.rotation.set(Math.sin(a) * tilt, 0, -Math.cos(a) * tilt);
    limb.castShadow = true;
    g.add(limb);

    if (!options.winterBare) {
      const fMat = new THREE.MeshStandardMaterial({
        color: palette[Math.floor(rand() * palette.length)],
        roughness: 0.90,
        metalness: 0.01,
      });
      const r = h * (0.18 + rand() * 0.11);
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), fMat);
      puff.scale.set(1.0 + rand() * 0.35, 0.68 + rand() * 0.3, 1.0 + rand() * 0.35);
      puff.position.set(
        Math.cos(a) * blen * 0.62,
        by + Math.cos(tilt) * blen * 0.72,
        Math.sin(a) * blen * 0.62
      );
      puff.rotation.set(rand() * 2, rand() * 2, rand() * 2);
      puff.castShadow = true;
      puff.receiveShadow = true;
      g.add(puff);
    }
  }

  // Crown canopy puffs
  if (!options.winterBare) {
    for (let c = 0; c < 3; c++) {
      const fMat = new THREE.MeshStandardMaterial({
        color: palette[Math.floor(rand() * palette.length)],
        roughness: 0.88,
        metalness: 0.01,
      });
      const r = h * (0.20 + rand() * 0.11);
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), fMat);
      crown.scale.set(1.15, 0.78, 1.08);
      crown.position.set((rand() - 0.5) * h * 0.24, h * (0.72 + c * 0.07), (rand() - 0.5) * h * 0.24);
      crown.castShadow = true;
      crown.receiveShadow = true;
      g.add(crown);
    }
  }

  return g;
}

/**
 * Generates an organic multi-tier conifer (spruce/pine) with irregular whorl skirts.
 */
export function buildLayeredConifer(
  seed: number,
  options: { height?: number; snowDusted?: boolean; color?: number } = {}
): THREE.Group {
  const rand = mulberry32(seed);
  const g = new THREE.Group();
  const h = options.height ?? 6.5 + rand() * 4.2;

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.20, h * 0.45, 7),
    new THREE.MeshStandardMaterial({ color: 0x473526, roughness: 0.94 })
  );
  trunk.position.y = h * 0.225;
  trunk.castShadow = true;
  g.add(trunk);

  const baseColor = new THREE.Color(options.color ?? 0x263a24);
  const tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const tierR = (1 - t * 0.72) * h * 0.26;
    const tierH = h * (0.34 - t * 0.06);
    const col = baseColor.clone().offsetHSL((rand() - 0.5) * 0.03, 0, (rand() - 0.5) * 0.06 + t * 0.04);
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(tierR, tierH, 8),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.92 })
    );
    cone.position.y = h * (0.28 + t * 0.56);
    cone.rotation.y = rand() * Math.PI * 2;
    cone.scale.set(0.92 + rand() * 0.18, 1, 0.92 + rand() * 0.18);
    cone.castShadow = true;
    cone.receiveShadow = true;
    g.add(cone);

    if (options.snowDusted) {
      const snowCap = new THREE.Mesh(
        new THREE.ConeGeometry(tierR * 0.94, tierH * 0.34, 8),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85 })
      );
      snowCap.position.y = cone.position.y + tierH * 0.35;
      snowCap.rotation.y = cone.rotation.y;
      g.add(snowCap);
    }
  }
  return g;
}

/**
 * Generates a realistic Mediterranean umbrella pine (Pinus pinea) for Roman landscapes.
 */
export function buildUmbrellaPine(seed: number, height = 10.5): THREE.Group {
  const rand = mulberry32(seed);
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c422f, roughness: 0.94 });
  const leafColors = [0x2d4a26, 0x385a2f, 0x243e20];

  const trunkH = height * 0.72;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.32, trunkH, 8),
    trunkMat
  );
  trunk.position.y = trunkH * 0.5;
  trunk.rotation.set((rand() - 0.5) * 0.09, 0, (rand() - 0.5) * 0.09);
  trunk.castShadow = true;
  g.add(trunk);

  // Forked crown branches
  for (let b = 0; b < 4; b++) {
    const a = (b / 4) * Math.PI * 2 + rand() * 0.4;
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, height * 0.25, 6), trunkMat);
    limb.position.set(Math.cos(a) * 0.9, trunkH * 0.96, Math.sin(a) * 0.9);
    limb.rotation.set(Math.sin(a) * 0.75, 0, -Math.cos(a) * 0.75);
    g.add(limb);
  }

  // Broad layered umbrella canopy
  for (let c = 0; c < 6; c++) {
    const a = (c / 6) * Math.PI * 2;
    const r = c === 0 ? height * 0.34 : height * (0.20 + rand() * 0.09);
    const puff = new THREE.Mesh(
      new THREE.DodecahedronGeometry(r, 1),
      new THREE.MeshStandardMaterial({
        color: leafColors[Math.floor(rand() * leafColors.length)],
        roughness: 0.9,
      })
    );
    puff.scale.set(1.35, 0.42 + rand() * 0.12, 1.35);
    const dist = c === 0 ? 0 : height * 0.18;
    puff.position.set(Math.cos(a) * dist, trunkH + 1.0 + (c === 0 ? 0.5 : rand() * 0.35), Math.sin(a) * dist);
    puff.castShadow = true;
    g.add(puff);
  }
  return g;
}

/**
 * Creates a slender Roman / Italian cypress tree (Cupressus sempervirens).
 */
export function buildCypressTree(seed: number, height = 8.5): THREE.Group {
  const rand = mulberry32(seed);
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.10, 0.16, height * 0.2, 6),
    new THREE.MeshStandardMaterial({ color: 0x4b3828, roughness: 0.94 })
  );
  trunk.position.y = height * 0.1;
  g.add(trunk);

  const col = new THREE.Color(0x233c20).offsetHSL((rand() - 0.5) * 0.03, 0, (rand() - 0.5) * 0.05);
  const fMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.92 });
  for (let i = 0; i < 4; i++) {
    const t = i / 3;
    const seg = new THREE.Mesh(
      new THREE.DodecahedronGeometry(height * (0.11 - t * 0.03), 1),
      fMat
    );
    seg.scale.set(0.85, 2.3 - t * 0.4, 0.85);
    seg.position.y = height * (0.28 + t * 0.22);
    seg.castShadow = true;
    g.add(seg);
  }
  return g;
}

/**
 * Builds a pitched-roof European village house (Norman/Belgian/German style) with
 * plaster/brick walls, timber framing, framed windows, chimney, and recessed door.
 */
export function buildVillageHouse(options: {
  width: number;
  depth: number;
  height: number;
  wallMaps: ProceduralPbrPair;
  roofColor?: number;
  halfTimbered?: boolean;
  damaged?: boolean;
}): THREE.Group {
  const g = new THREE.Group();
  const { width: w, depth: d, height: h, wallMaps } = options;

  const wallMat = new THREE.MeshStandardMaterial({
    map: wallMaps.map,
    bumpMap: wallMaps.bumpMap,
    bumpScale: 0.05,
    roughnessMap: wallMaps.roughnessMap,
    roughness: 0.92,
  });
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
  body.position.y = h * 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Stone foundation plinth
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x5c574f, roughness: 0.94 });
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.65, d + 0.14), baseMat);
  plinth.position.y = 0.325;
  plinth.receiveShadow = true;
  g.add(plinth);

  // Half-timber oak beams
  if (options.halfTimbered) {
    const beamMat = new THREE.MeshStandardMaterial({ color: 0x3b2c1e, roughness: 0.9 });
    for (const fy of [0.5, 0.96]) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.16, d + 0.06), beamMat);
      band.position.y = h * fy;
      g.add(band);
    }
    for (const sx of [-w * 0.48, 0, w * 0.48]) {
      for (const sz of [-d * 0.49, d * 0.49]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, h, 0.14), beamMat);
        post.position.set(sx, h * 0.5, sz);
        g.add(post);
      }
    }
  }

  // Pitched gabled roof (triangular prism)
  const roofH = Math.max(1.8, Math.min(3.4, d * 0.48));
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-d * 0.56, 0);
  roofShape.lineTo(0, roofH);
  roofShape.lineTo(d * 0.56, 0);
  roofShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: w + 0.5,
    bevelEnabled: false,
  });
  roofGeo.translate(0, 0, -(w + 0.5) * 0.5);
  roofGeo.rotateY(Math.PI / 2);
  const roofMat = new THREE.MeshStandardMaterial({
    color: options.roofColor ?? 0x6b3a2b,
    roughness: 0.88,
  });
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = h - 0.05;
  if (options.damaged) {
    roof.scale.set(0.68, 0.82, 0.85);
    roof.position.x = -w * 0.14;
    roof.rotation.z = -0.08;
  }
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  // Brick chimney
  const chim = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, roofH * 0.85, 0.68),
    new THREE.MeshStandardMaterial({ color: 0x6e4a3d, roughness: 0.92 })
  );
  chim.position.set(w * 0.24, h + roofH * 0.55, -d * 0.16);
  chim.castShadow = true;
  g.add(chim);

  // Recessed dark windows + wooden shutters + front doorway
  const winMat = new THREE.MeshStandardMaterial({ color: 0x1c2329, roughness: 0.35, metalness: 0.2 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x453526, roughness: 0.88 });
  const cols = Math.max(2, Math.floor(w / 2.6));
  const floors = h > 5.0 ? 2 : 1;
  for (let f = 0; f < floors; f++) {
    const wy = f === 0 ? 1.85 : 4.25;
    for (let c = 0; c < cols; c++) {
      const wx = ((c + 0.5) / cols - 0.5) * (w - 1.2);
      if (f === 0 && Math.abs(wx) < 0.7) {
        // Wooden doorway
        const door = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.05, 0.12), frameMat);
        door.position.set(wx, 1.05, d * 0.5 + 0.02);
        g.add(door);
        continue;
      }
      for (const sz of [1, -1]) {
        const glass = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.15, 0.08), winMat);
        glass.position.set(wx, wy, sz * (d * 0.5 + 0.02));
        g.add(glass);
        const sill = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.10, 0.16), frameMat);
        sill.position.set(wx, wy - 0.60, sz * (d * 0.5 + 0.05));
        g.add(sill);
      }
    }
  }

  return g;
}

/**
 * Adds a glossy rainwater puddle decal just above the ground plane to break up matte roads.
 */
export function buildRainPuddle(radiusX: number, radiusZ: number, x: number, z: number, y = 0.026): THREE.Mesh {
  const mat = new THREE.MeshPhysicalMaterial({
    color: 0x2c3438,
    roughness: 0.08,
    metalness: 0.12,
    reflectivity: 0.9,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.68,
  });
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(1, 20), mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.scale.set(radiusX, radiusZ, 1);
  mesh.position.set(x, y, z);
  return mesh;
}
