import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class {
    onload = null;
    onloadend = null;
    onerror = null;
    result = null;
    readAsArrayBuffer(blob) {
      blob.arrayBuffer().then((buf) => {
        this.result = buf;
        if (this.onload) this.onload({ target: this });
        if (this.onloadend) this.onloadend({ target: this });
      });
    }
    readAsDataURL(blob) {
      blob.arrayBuffer().then((buf) => {
        const b64 = Buffer.from(buf).toString('base64');
        this.result = `data:${blob.type || 'application/octet-stream'};base64,${b64}`;
        if (this.onload) this.onload({ target: this });
        if (this.onloadend) this.onloadend({ target: this });
      });
    }
  };
}

/**
 * Historical Dimensions of German Panzerkampfwagen V Panther Ausf. G (Sd.Kfz. 171):
 * - Hull length: ~6.87 m (z = -3.42 .. +3.45 m), overall w/ 7.5 cm KwK 42 L/70: ~8.66 m
 * - Width over fenders/Schürzen: ~3.27 m (|x| <= 1.635 m)
 * - Track width: 0.66 m (660 mm), track centerlines: |x| = 1.31 m
 * - Height to commander's cupola top: ~2.99 m (ground contact y = 0.000)
 *
 * Coordinate convention:
 *   +Z = Forward (55° frontal glacis, front drive sprocket, 7.5 cm KwK 42 L/70)
 *   -Z = Rear (Maybach HL 230 engine deck, Flammvernichter exhausts, rear idler)
 *   +Y = Up (ground y = 0.000)
 *   +X = Left / Port (driver & commander cupola side)
 *   -X = Right / Starboard (radio operator & Kugelblende bow MG side)
 */

const matArmor = new THREE.MeshStandardMaterial({
  name: 'panther_rolled_armor',
  color: 0xa89264,
  roughness: 0.68,
  metalness: 0.14,
});

const matCast = new THREE.MeshStandardMaterial({
  name: 'panther_cast_steel',
  color: 0x9f8a5e,
  roughness: 0.74,
  metalness: 0.18,
});

const matBarrel = new THREE.MeshStandardMaterial({
  name: 'panther_kwk42_barrel',
  color: 0x8f7c54,
  roughness: 0.56,
  metalness: 0.28,
});

const matWheel = new THREE.MeshStandardMaterial({
  name: 'panther_roadwheel',
  color: 0x968258,
  roughness: 0.66,
  metalness: 0.20,
});

const matRubber = new THREE.MeshStandardMaterial({
  name: 'panther_rubber_rim',
  color: 0x1f2022,
  roughness: 0.88,
  metalness: 0.06,
});

const matDarkIron = new THREE.MeshStandardMaterial({
  name: 'panther_dark_iron',
  color: 0x26292d,
  roughness: 0.54,
  metalness: 0.72,
});

const matExhaust = new THREE.MeshStandardMaterial({
  name: 'panther_exhaust_rust',
  color: 0x4b3226,
  roughness: 0.86,
  metalness: 0.34,
});

const matTrack = new THREE.MeshStandardMaterial({
  name: 'panther_steel_track',
  color: 0x332d28,
  roughness: 0.64,
  metalness: 0.62,
});

const matLens = new THREE.MeshStandardMaterial({
  name: 'panther_vision_glass',
  color: 0x152534,
  roughness: 0.14,
  metalness: 0.30,
});

const matTimber = new THREE.MeshStandardMaterial({
  name: 'panther_timber_block',
  color: 0x6b5234,
  roughness: 0.82,
  metalness: 0.06,
});

function addMesh(parent, name, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  parent.add(m);
  return m;
}

function extrudeYZ(pts, widthX, bevel = 0.014) {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();
  const innerDepth = Math.max(0.01, widthX - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerDepth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -innerDepth * 0.5);
  // Map Shape X -> +Z, Shape Y -> +Y, Extrusion depth -> X
  geo.rotateY(-Math.PI / 2);
  return geo;
}

/**
 * Builds the iconic Panther Ausf. G hexagonal-sloped turret by lofting horizontal rings
 * from the turret ring base up to the roof with authentic bevels and bustle taper.
 */
function buildPantherTurretGeometry() {
  const ringPts = (scaleX, zFront, zRear, shoulderZ, rearPinch, y) => [
    [scaleX * 0.68, y, zFront],
    [scaleX * 0.96, y, shoulderZ],
    [scaleX * 0.98, y, -0.35],
    [scaleX * rearPinch, y, zRear],
    [-scaleX * rearPinch, y, zRear],
    [-scaleX * 0.98, y, -0.35],
    [-scaleX * 0.96, y, shoulderZ],
    [-scaleX * 0.68, y, zFront],
  ];

  const rings = [
    ringPts(0.95, 1.24, -1.36, 0.72, 0.62, 0.00),
    ringPts(0.96, 1.22, -1.34, 0.70, 0.62, 0.08),
    ringPts(0.84, 1.06, -1.24, 0.62, 0.56, 0.44),
    ringPts(0.71, 0.92, -1.16, 0.54, 0.50, 0.80),
    ringPts(0.66, 0.88, -1.12, 0.50, 0.47, 0.86),
  ];

  const positions = [];
  const uvs = [];
  const indices = [];
  const segCount = rings[0].length;
  const stride = segCount + 1;

  for (let ri = 0; ri < rings.length; ri++) {
    const r = rings[ri];
    const v = ri / (rings.length - 1);
    for (let si = 0; si <= segCount; si++) {
      const p = r[si % segCount];
      positions.push(p[0], p[1], p[2]);
      uvs.push(si / segCount, v);
    }
  }

  // Side walls
  for (let ri = 0; ri < rings.length - 1; ri++) {
    for (let si = 0; si < segCount; si++) {
      const a = ri * stride + si;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  // Top roof cap
  const topRingStart = (rings.length - 1) * stride;
  const topCenterIdx = positions.length / 3;
  positions.push(0, 0.875, -0.10);
  uvs.push(0.5, 0.5);
  for (let si = 0; si < segCount; si++) {
    indices.push(topCenterIdx, topRingStart + si + 1, topRingStart + si);
  }

  // Bottom cap
  const botCenterIdx = positions.length / 3;
  positions.push(0, 0.0, -0.10);
  uvs.push(0.5, 0.5);
  for (let si = 0; si < segCount; si++) {
    indices.push(botCenterIdx, si, si + 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds one interleaved road wheel (large steel dish + rubber tire + bolted hub).
 */
function createInterleavedWheel(name, isOuter) {
  const g = new THREE.Group();
  g.name = name;

  const rOuter = 0.43;
  const rimWidth = 0.095;
  // Rubber tire band
  addMesh(
    g,
    `${name}_tire`,
    new THREE.CylinderGeometry(rOuter, rOuter, rimWidth, 28),
    matRubber,
    [0, 0, 0],
    [0, 0, Math.PI / 2]
  );
  // Steel wheel rim & outer ring
  addMesh(
    g,
    `${name}_rim`,
    new THREE.CylinderGeometry(rOuter - 0.036, rOuter - 0.036, rimWidth + 0.008, 28),
    matWheel,
    [0, 0, 0],
    [0, 0, Math.PI / 2]
  );
  // Slight dish recess ring for realistic lighting
  const faceSign = isOuter ? 1 : -1;
  addMesh(
    g,
    `${name}_dish_recess`,
    new THREE.CylinderGeometry(rOuter - 0.095, rOuter - 0.135, 0.025, 24),
    matWheel,
    [faceSign * 0.044, 0, 0],
    [0, 0, Math.PI / 2]
  );
  // Central hub cap + 16 perimeter wheel bolts (simplified to 8 visible high-relief lugs for crisp silhouette)
  addMesh(
    g,
    `${name}_hub`,
    new THREE.CylinderGeometry(0.11, 0.125, 0.14, 16),
    matDarkIron,
    [0, 0, 0],
    [0, 0, Math.PI / 2]
  );
  const boltGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.035, 6);
  for (let bi = 0; bi < 8; bi++) {
    const a = (bi / 8) * Math.PI * 2;
    const by = Math.sin(a) * 0.31;
    const bz = Math.cos(a) * 0.31;
    addMesh(g, `${name}_bolt_${bi}`, boltGeo, matDarkIron, [0, by, bz], [0, 0, Math.PI / 2]);
  }
  return g;
}

/**
 * Builds the 17-tooth front drive sprocket (Panther Ausf. G dual-ring toothed wheel).
 */
function createDriveSprocket(name, sideSign) {
  const g = new THREE.Group();
  g.name = name;
  const ringR = 0.39;
  const teeth = 17;

  // Inner final-drive collar
  addMesh(
    g,
    `${name}_hub`,
    new THREE.CylinderGeometry(0.24, 0.27, 0.44, 20),
    matWheel,
    [0, 0, 0],
    [0, 0, Math.PI / 2]
  );
  addMesh(
    g,
    `${name}_cap`,
    new THREE.CylinderGeometry(0.14, 0.16, 0.50, 14),
    matDarkIron,
    [sideSign * 0.04, 0, 0],
    [0, 0, Math.PI / 2]
  );

  // Dual toothed rings flanking the central guide horn gap
  const toothGeo = new THREE.BoxGeometry(0.042, 0.095, 0.056);
  for (const dx of [-0.19, 0.19]) {
    addMesh(
      g,
      `${name}_ring_${dx > 0 ? 'L' : 'R'}`,
      new THREE.CylinderGeometry(ringR, ringR, 0.048, 28),
      matWheel,
      [dx, 0, 0],
      [0, 0, Math.PI / 2]
    );
    for (let t = 0; t < teeth; t++) {
      const a = (t / teeth) * Math.PI * 2;
      const tooth = addMesh(
        g,
        `${name}_tooth_${dx > 0 ? 'L' : 'R'}_${t}`,
        toothGeo,
        matDarkIron,
        [dx, Math.sin(a) * (ringR + 0.036), Math.cos(a) * (ringR + 0.036)],
        [-a, 0, 0]
      );
      tooth.castShadow = false;
    }
  }
  return g;
}

/**
 * Builds the spoked rear idler wheel.
 */
function createRearIdler(name) {
  const g = new THREE.Group();
  g.name = name;
  const r = 0.35;
  for (const dx of [-0.13, 0.13]) {
    addMesh(
      g,
      `${name}_ring_${dx > 0 ? 'L' : 'R'}`,
      new THREE.CylinderGeometry(r, r, 0.085, 24),
      matWheel,
      [dx, 0, 0],
      [0, 0, Math.PI / 2]
    );
  }
  addMesh(
    g,
    `${name}_core`,
    new THREE.CylinderGeometry(0.14, 0.14, 0.38, 16),
    matDarkIron,
    [0, 0, 0],
    [0, 0, Math.PI / 2]
  );
  // 6 cast spokes
  const spokeGeo = new THREE.BoxGeometry(0.28, 0.055, r * 1.75);
  for (let s = 0; s < 3; s++) {
    addMesh(g, `${name}_spoke_${s}`, spokeGeo, matWheel, [0, 0, 0], [(s * Math.PI) / 3, 0, 0]);
  }
  return g;
}

function buildPantherModel() {
  const root = new THREE.Group();
  root.name = 'German_Panther_AusfG_Root';

  // ------------------------------------------------------------------
  // 1. LOWER HULL TUB & STEEP 55° FRONTAL GLACIS
  // ------------------------------------------------------------------
  const hullGroup = new THREE.Group();
  hullGroup.name = 'hull_group';
  root.add(hullGroup);

  // Lower hull tub profile (width 1.90 m, leaves track runs at |x| = 1.31 m)
  const lowerHullPts = [
    [-3.18, 0.72], // rear lower bottom edge
    [-3.42, 1.32], // sloped rear upper hull plate (~30 deg)
    [-3.18, 1.78], // rear engine deck corner
    [-0.58, 1.88], // raised engine deck step to roof
    [1.76, 1.88],  // fighting compartment roof front edge
    [3.32, 0.80],  // steep 55° 80 mm sloped frontal glacis
    [2.65, 0.44],  // sloped lower bow glacis
    [-2.74, 0.44], // armoured floor belly
  ];
  addMesh(hullGroup, 'hull_lower_tub', extrudeYZ(lowerHullPts, 1.90, 0.016), matArmor);

  // Upper sloped side sponsons (Ausf. G single-piece 30° side armour plates!)
  const sponsonProfile = [
    [-3.38, 1.18],
    [-3.18, 1.78],
    [-0.58, 1.88],
    [1.76, 1.88],
    [3.22, 0.90],
    [2.80, 0.90],
    [-2.92, 1.06],
  ];
  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    addMesh(
      hullGroup,
      `hull_sponson_${side}`,
      extrudeYZ(sponsonProfile, 0.14, 0.012),
      matArmor,
      [sign * 1.18, 0.04, 0],
      [0, 0, sign * 0.48] // ~27.5 deg outward flare to meet lower hull seamlessly
    );
  }

  // Horizontal upper hull overhang caps flanking the fighting compartment & engine deck
  addMesh(hullGroup, 'hull_deck_strip_L', new THREE.BoxGeometry(0.42, 0.09, 4.92), matArmor, [1.14, 1.84, -0.68]);
  addMesh(hullGroup, 'hull_deck_strip_R', new THREE.BoxGeometry(0.42, 0.09, 4.92), matArmor, [-1.14, 1.84, -0.68]);

  // Heavy interlocking front glacis armor plate & bow MG ball mount (Kugelblende 50)
  const glacisGrp = new THREE.Group();
  glacisGrp.name = 'hull_glacis_group';
  hullGroup.add(glacisGrp);

  // Plate length ≈ sqrt(1.56^2 + 1.08^2) = 1.897 m, slope angle from horiz ≈ 34.7° (55.3° from vertical)
  addMesh(
    glacisGrp,
    'glacis_upper_plate',
    new THREE.BoxGeometry(2.08, 0.085, 1.88),
    matArmor,
    [0, 1.35, 2.55],
    [0.606, 0, 0]
  );
  // Weld bead ridges along glacis/lower bow seam and side interlock notches
  addMesh(
    glacisGrp,
    'glacis_bow_weld_seam',
    new THREE.CylinderGeometry(0.026, 0.026, 2.12, 10),
    matCast,
    [0, 0.80, 3.31],
    [0, 0, Math.PI / 2]
  );
  // Tow pintles / heavy cast recovery eyes at bow corners
  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    addMesh(
      glacisGrp,
      `bow_tow_shackle_${side}`,
      new THREE.TorusGeometry(0.09, 0.028, 10, 18),
      matDarkIron,
      [sign * 0.86, 0.78, 3.44],
      [0.3, Math.PI / 2, 0]
    );
    addMesh(
      glacisGrp,
      `bow_tow_lug_${side}`,
      new THREE.BoxGeometry(0.09, 0.16, 0.24),
      matCast,
      [sign * 0.86, 0.80, 3.32]
    );
    // Final drive armoured bulge protruding to front drive sprockets
    addMesh(
      hullGroup,
      `final_drive_bulge_${side}`,
      new THREE.CylinderGeometry(0.28, 0.31, 0.22, 18),
      matCast,
      [sign * 1.01, 0.72, 2.68],
      [0, 0, Math.PI / 2]
    );
  }

  // Kugelblende 50 ball mount for MG 34 on RIGHT (starboard = -X) front glacis
  addMesh(
    glacisGrp,
    'bow_mg_ball_housing',
    new THREE.SphereGeometry(0.145, 18, 14),
    matCast,
    [-0.50, 1.44, 2.48]
  );
  addMesh(
    glacisGrp,
    'bow_mg_collar',
    new THREE.TorusGeometry(0.14, 0.026, 8, 18),
    matCast,
    [-0.50, 1.44, 2.52],
    [0.606, 0, 0]
  );
  addMesh(
    glacisGrp,
    'bow_mg_barrel',
    new THREE.CylinderGeometry(0.018, 0.024, 0.38, 10),
    matDarkIron,
    [-0.50, 1.45, 2.68],
    [Math.PI / 2, 0, 0]
  );

  // Driver's & Radio Operator's roof hatches + Ausf. G pivoting driver periscope (no glacis slot!)
  for (const [label, sign] of [['driver', 1], ['radio', -1]]) {
    addMesh(
      hullGroup,
      `${label}_roof_hatch_ring`,
      new THREE.CylinderGeometry(0.28, 0.30, 0.04, 20),
      matCast,
      [sign * 0.56, 1.90, 1.50]
    );
    addMesh(
      hullGroup,
      `${label}_roof_hatch_lid`,
      new THREE.CylinderGeometry(0.25, 0.25, 0.032, 18),
      matArmor,
      [sign * 0.56, 1.93, 1.50]
    );
    addMesh(
      hullGroup,
      `${label}_periscope_hood`,
      new THREE.BoxGeometry(0.14, 0.11, 0.12),
      matCast,
      [sign * 0.56, 1.95, 1.82]
    );
    addMesh(
      hullGroup,
      `${label}_periscope_glass`,
      new THREE.BoxGeometry(0.11, 0.045, 0.02),
      matLens,
      [sign * 0.56, 1.96, 1.88]
    );
  }

  // Front mudguards & Bosch Notek blackout lamp on port (+X) fender
  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    addMesh(
      hullGroup,
      `fender_front_${side}`,
      new THREE.BoxGeometry(0.72, 0.04, 0.88),
      matArmor,
      [sign * 1.31, 1.18, 2.98],
      [0.14, 0, 0]
    );
    addMesh(
      hullGroup,
      `fender_front_flap_${side}`,
      new THREE.BoxGeometry(0.72, 0.34, 0.035),
      matArmor,
      [sign * 1.31, 0.99, 3.38],
      [-0.22, 0, 0]
    );
    // Side full-length narrow fender top rail over tracks
    addMesh(
      hullGroup,
      `fender_side_shelf_${side}`,
      new THREE.BoxGeometry(0.56, 0.035, 5.75),
      matArmor,
      [sign * 1.34, 1.24, -0.05]
    );
    // Rear mudguard flap
    addMesh(
      hullGroup,
      `fender_rear_${side}`,
      new THREE.BoxGeometry(0.70, 0.30, 0.035),
      matArmor,
      [sign * 1.31, 1.10, -3.02],
      [0.28, 0, 0]
    );
  }

  // Bosch Notek blackout lamp (port/left front fender)
  addMesh(hullGroup, 'notek_lamp_stem', new THREE.CylinderGeometry(0.022, 0.032, 0.14, 10), matDarkIron, [1.26, 1.28, 2.96]);
  addMesh(hullGroup, 'notek_lamp_hood', new THREE.SphereGeometry(0.085, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), matDarkIron, [1.26, 1.36, 2.98], [Math.PI / 2, 0, 0]);
  addMesh(hullGroup, 'notek_lamp_lens', new THREE.BoxGeometry(0.09, 0.025, 0.03), matLens, [1.26, 1.36, 3.06]);

  // ------------------------------------------------------------------
  // 2. SCHÜRZEN MOUNTING RAILS & REMOVABLE SIDE SKIRTS (Separate group for Exploded View)
  // ------------------------------------------------------------------
  const schurzenGroup = new THREE.Group();
  schurzenGroup.name = 'schurzen_group';
  root.add(schurzenGroup);

  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    const skirtX = sign * 1.63;
    // Upper horizontal mounting bar along full track length
    addMesh(schurzenGroup, `schurzen_rail_${side}`, new THREE.BoxGeometry(0.035, 0.055, 5.42), matDarkIron, [skirtX - sign * 0.02, 1.26, -0.05]);
    // 5 individual spaced armour skirt plates per side (omit one on starboard for authentic battle-worn Ausf. G look)
    const panelZs = [1.96, 0.92, -0.12, -1.16, -2.20];
    panelZs.forEach((pz, pi) => {
      if (side === 'R' && pi === 1) return; // realistic missing field panel revealing interleaved wheels
      addMesh(
        schurzenGroup,
        `schurzen_panel_${side}_${pi}`,
        new THREE.BoxGeometry(0.018, 0.50, 0.98),
        matArmor,
        [skirtX, 0.98, pz]
      );
      // Hanging bracket hooks
      for (const hz of [-0.32, 0.32]) {
        addMesh(
          schurzenGroup,
          `schurzen_hook_${side}_${pi}_${hz > 0 ? 'f' : 'r'}`,
          new THREE.BoxGeometry(0.04, 0.12, 0.05),
          matDarkIron,
          [skirtX - sign * 0.018, 1.22, pz + hz]
        );
      }
    });
  }

  // Coiled steel tow cables + cleaning rod tube mounted along upper sloped hull sides
  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    addMesh(
      hullGroup,
      `tow_cable_${side}`,
      new THREE.CylinderGeometry(0.024, 0.024, 3.35, 10),
      matDarkIron,
      [sign * 1.38, 1.44, -0.25],
      [Math.PI / 2, 0, 0]
    );
    addMesh(
      hullGroup,
      `tow_cable_eye_F_${side}`,
      new THREE.TorusGeometry(0.075, 0.018, 8, 14),
      matDarkIron,
      [sign * 1.38, 1.44, 1.48],
      [0, Math.PI / 2, 0]
    );
    addMesh(
      hullGroup,
      `tow_cable_eye_R_${side}`,
      new THREE.TorusGeometry(0.075, 0.018, 8, 14),
      matDarkIron,
      [sign * 1.38, 1.44, -1.98],
      [0, Math.PI / 2, 0]
    );
  }
  // Barrel cleaning rod tube (port side)
  addMesh(hullGroup, 'cleaning_rod_tube', new THREE.CylinderGeometry(0.042, 0.042, 2.35, 12), matArmor, [1.31, 1.62, -0.45], [Math.PI / 2, 0, 0]);
  // Timber jack block & spare track links along rear hull flanks
  addMesh(hullGroup, 'jack_wooden_block', new THREE.BoxGeometry(0.20, 0.14, 0.44), matTimber, [1.06, 1.78, -2.55]);
  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    for (let st = 0; st < 4; st++) {
      addMesh(
        hullGroup,
        `spare_track_${side}_${st}`,
        new THREE.BoxGeometry(0.06, 0.16, 0.62),
        matTrack,
        [sign * 1.30, 1.56, -1.55 - st * 0.24],
        [0, 0, sign * 0.42]
      );
    }
  }

  // ------------------------------------------------------------------
  // 3. REAR ENGINE DECK & FLAMMVERNICHTER EXHAUST SHROUDS
  // ------------------------------------------------------------------
  const engineGroup = new THREE.Group();
  engineGroup.name = 'engine_deck_group';
  root.add(engineGroup);

  // Raised central Maybach HL 230 service hatch
  addMesh(engineGroup, 'engine_center_hatch', new THREE.BoxGeometry(0.92, 0.08, 1.62), matArmor, [0, 1.90, -1.78]);
  addMesh(engineGroup, 'engine_hatch_hinge_bar', new THREE.CylinderGeometry(0.025, 0.025, 0.90, 10), matDarkIron, [0, 1.94, -1.02], [0, 0, Math.PI / 2]);

  // 4 rectangular engine intake mesh grilles flanking the center hatch
  for (const [sx, side] of [[0.78, 'L'], [-0.78, 'R']]) {
    for (const [gz, pos] of [[-1.34, 'F'], [-2.22, 'R']]) {
      addMesh(engineGroup, `engine_grille_frame_${side}_${pos}`, new THREE.BoxGeometry(0.56, 0.055, 0.66), matCast, [sx, 1.88, gz]);
      addMesh(engineGroup, `engine_grille_mesh_${side}_${pos}`, new THREE.BoxGeometry(0.46, 0.045, 0.56), matDarkIron, [sx, 1.895, gz]);
      // Fine slat louvers inside grille
      for (let li = -2; li <= 2; li++) {
        addMesh(engineGroup, `engine_louver_${side}_${pos}_${li}`, new THREE.BoxGeometry(0.46, 0.014, 0.03), matArmor, [sx, 1.922, gz + li * 0.10], [0.3, 0, 0]);
      }
    }
  }

  // Twin iconic rear circular cooling fan housings (Lüfter) on Ausf. G deck
  for (const [side, sx] of [['L', 0.66], ['R', -0.66]]) {
    addMesh(engineGroup, `cooling_fan_ring_${side}`, new THREE.CylinderGeometry(0.32, 0.35, 0.08, 22), matCast, [sx, 1.89, -2.76]);
    addMesh(engineGroup, `cooling_fan_screen_${side}`, new THREE.CylinderGeometry(0.25, 0.25, 0.085, 18), matDarkIron, [sx, 1.895, -2.76]);
  }

  // Rear armoured plate stowage boxes (Staukasten) + heavy hydraulic jack
  for (const [side, sx] of [['L', 0.72], ['R', -0.72]]) {
    addMesh(engineGroup, `rear_stowage_box_${side}`, new THREE.BoxGeometry(0.58, 0.44, 0.32), matArmor, [sx, 1.48, -3.40], [0.24, 0, 0]);
    addMesh(engineGroup, `rear_stowage_lid_${side}`, new THREE.BoxGeometry(0.60, 0.05, 0.34), matCast, [sx, 1.70, -3.35], [0.24, 0, 0]);
  }
  // Hydraulic vehicle jack slung horizontally across rear hull plate
  addMesh(engineGroup, 'rear_hydraulic_jack', new THREE.CylinderGeometry(0.068, 0.068, 0.68, 14), matDarkIron, [0, 1.06, -3.44], [0, 0, Math.PI / 2]);

  // Iconic Panther Ausf. G twin Flammvernichter (flame-dampening) rear exhaust pipes
  for (const [side, sx] of [['L', 0.24], ['R', -0.24]]) {
    addMesh(engineGroup, `exhaust_base_${side}`, new THREE.CylinderGeometry(0.11, 0.13, 0.18, 14), matCast, [sx, 1.42, -3.32], [0.55, 0, 0]);
    addMesh(engineGroup, `exhaust_shroud_${side}`, new THREE.CylinderGeometry(0.095, 0.115, 0.62, 16), matExhaust, [sx, 1.66, -3.46], [0.35, 0, 0]);
    addMesh(engineGroup, `exhaust_flue_cap_${side}`, new THREE.CylinderGeometry(0.065, 0.09, 0.14, 14), matDarkIron, [sx, 1.97, -3.55], [0.35, 0, 0]);
    // Outer twin auxiliary cooling pipes
    addMesh(engineGroup, `exhaust_aux_${side}`, new THREE.CylinderGeometry(0.042, 0.042, 0.48, 10), matExhaust, [sx * 1.42, 1.64, -3.45], [0.35, 0, 0]);
  }

  // Rear armoured tow pintle & shackles
  addMesh(engineGroup, 'rear_tow_pintle', new THREE.BoxGeometry(0.24, 0.18, 0.22), matCast, [0, 0.88, -3.36]);
  for (const [side, sx] of [['L', 0.62], ['R', -0.62]]) {
    addMesh(engineGroup, `rear_tow_shackle_${side}`, new THREE.TorusGeometry(0.085, 0.025, 10, 16), matDarkIron, [sx, 0.86, -3.38], [0.3, Math.PI / 2, 0]);
  }

  // ------------------------------------------------------------------
  // 4. INTERLEAVED 8-STATION ROAD WHEELS, FRONT SPROCKET & REAR IDLER
  // ------------------------------------------------------------------
  const wheelZPositions = [1.96, 1.40, 0.84, 0.28, -0.28, -0.84, -1.40, -1.96];
  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    const centerTrackX = sign * 1.31;

    // Front toothed drive sprocket
    const sprocket = createDriveSprocket(`sprocket_${side}`, sign);
    sprocket.position.set(centerTrackX, 0.72, 2.68);
    root.add(sprocket);

    // Rear spoked idler wheel
    const idler = createRearIdler(`idler_${side}`);
    idler.position.set(centerTrackX, 0.70, -2.68);
    root.add(idler);

    // 8 alternating interleaved overlapping road wheel stations (Schachtellaufwerk)
    wheelZPositions.forEach((wz, idx) => {
      const stationGroup = new THREE.Group();
      stationGroup.name = `wheel_${side}_${idx}`;
      stationGroup.position.set(centerTrackX, 0.485, wz);
      root.add(stationGroup);

      const isOuterStation = idx % 2 === 0;
      if (isOuterStation) {
        // Outer straddling pair (wide spacing brackets the inner wheel rim)
        const wOut = createInterleavedWheel(`wheel_${side}_${idx}_out`, true);
        wOut.position.set(sign * 0.19, 0, 0);
        stationGroup.add(wOut);
        const wIn = createInterleavedWheel(`wheel_${side}_${idx}_in`, false);
        wIn.position.set(sign * -0.17, 0, 0);
        stationGroup.add(wIn);
      } else {
        // Inner sandwiched pair
        const wOut = createInterleavedWheel(`wheel_${side}_${idx}_out`, true);
        wOut.position.set(sign * 0.06, 0, 0);
        stationGroup.add(wOut);
        const wIn = createInterleavedWheel(`wheel_${side}_${idx}_in`, false);
        wIn.position.set(sign * -0.06, 0, 0);
        stationGroup.add(wIn);
      }

      // Torsion bar trailing swing arm connecting to lower hull tub
      addMesh(
        hullGroup,
        `swing_arm_${side}_${idx}`,
        new THREE.BoxGeometry(0.16, 0.10, 0.34),
        matDarkIron,
        [sign * 0.99, 0.56, wz + 0.12],
        [0.42, 0, 0]
      );
    });
  }

  // ------------------------------------------------------------------
  // 5. TRACK SHOE MASTER (660 mm wide dual-guide-horn link for InstancedMesh)
  // ------------------------------------------------------------------
  const shoeGrp = new THREE.Group();
  shoeGrp.name = 'track_shoe_master';
  // Hide master template below scene or keep origin clean; viewer extracts its child geometries
  shoeGrp.position.set(0, -10, 0);
  root.add(shoeGrp);
  // Base plate
  addMesh(shoeGrp, 'shoe_plate', new THREE.BoxGeometry(0.66, 0.042, 0.145), matTrack, [0, 0, 0]);
  // Two raised grouser cleats across track face (contact ground y = -0.036)
  addMesh(shoeGrp, 'shoe_grouser_f', new THREE.BoxGeometry(0.64, 0.028, 0.026), matTrack, [0, -0.028, 0.048]);
  addMesh(shoeGrp, 'shoe_grouser_r', new THREE.BoxGeometry(0.64, 0.028, 0.026), matTrack, [0, -0.028, -0.048]);
  // Twin inner central guide horns straddling interleaved wheels
  addMesh(shoeGrp, 'shoe_horn_l', new THREE.BoxGeometry(0.026, 0.095, 0.075), matDarkIron, [0.065, 0.058, 0]);
  addMesh(shoeGrp, 'shoe_horn_r', new THREE.BoxGeometry(0.026, 0.095, 0.075), matDarkIron, [-0.065, 0.058, 0]);
  // Hinge pin tube
  addMesh(shoeGrp, 'shoe_pin', new THREE.CylinderGeometry(0.015, 0.015, 0.70, 8), matDarkIron, [0, 0.0, 0.076], [0, 0, Math.PI / 2]);

  // ------------------------------------------------------------------
  // 6. PANTHER AUSF. G TURRET (forward-mounted ring at z = +0.26, y = 1.90)
  // ------------------------------------------------------------------
  const turretRoot = new THREE.Group();
  turretRoot.name = 'turret_group';
  turretRoot.position.set(0, 1.90, 0.26);
  root.add(turretRoot);

  // Main hexagonal sloped turret shell
  addMesh(turretRoot, 'turret_shell', buildPantherTurretGeometry(), matArmor);

  // Turret ring base collar / armoured splash guard
  addMesh(turretRoot, 'turret_ring_collar', new THREE.CylinderGeometry(0.84, 0.88, 0.07, 28), matCast, [0, 0.01, 0.0]);

  // Rear circular ammunition/escape hatch with lifting lugs & twin bolts
  addMesh(turretRoot, 'turret_rear_hatch_ring', new THREE.CylinderGeometry(0.28, 0.30, 0.05, 20), matCast, [0, 0.44, -1.26], [Math.PI / 2 + 0.14, 0, 0]);
  addMesh(turretRoot, 'turret_rear_hatch_lid', new THREE.CylinderGeometry(0.25, 0.25, 0.04, 18), matArmor, [0, 0.44, -1.29], [Math.PI / 2 + 0.14, 0, 0]);

  // Side turret pistol ports & lifting hooks
  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    addMesh(turretRoot, `turret_pistol_port_${side}`, new THREE.CylinderGeometry(0.055, 0.06, 0.05, 12), matCast, [sign * 0.84, 0.42, -0.58], [0, 0, Math.PI / 2 + sign * 0.32]);
    addMesh(turretRoot, `turret_spare_track_hook_${side}`, new THREE.BoxGeometry(0.06, 0.06, 0.90), matDarkIron, [sign * 0.86, 0.50, -0.10], [0, 0, sign * 0.30]);
    // Spare track links hung on turret sides (late-war Ausf. G trademark)
    for (let st = 0; st < 4; st++) {
      addMesh(
        turretRoot,
        `turret_spare_link_${side}_${st}`,
        new THREE.BoxGeometry(0.05, 0.32, 0.18),
        matTrack,
        [sign * 0.88, 0.42, -0.44 + st * 0.24],
        [0, 0, sign * 0.30]
      );
    }
  }

  // Late cast commander's cupola with 7 armored periscope blocks (left/port rear roof = +X)
  const cupolaGrp = new THREE.Group();
  cupolaGrp.name = 'commander_cupola_group';
  cupolaGrp.position.set(0.35, 0.86, -0.44);
  turretRoot.add(cupolaGrp);

  addMesh(cupolaGrp, 'cupola_cast_ring', new THREE.CylinderGeometry(0.30, 0.34, 0.20, 24), matCast, [0, 0.08, 0]);
  addMesh(cupolaGrp, 'cupola_aa_rail', new THREE.TorusGeometry(0.325, 0.014, 8, 28), matDarkIron, [0, 0.14, 0], [Math.PI / 2, 0, 0]);
  addMesh(cupolaGrp, 'cupola_swing_hatch', new THREE.CylinderGeometry(0.25, 0.26, 0.045, 20), matArmor, [0, 0.19, 0]);
  // 7 periscope vision hoods around cupola circumference
  for (let pi = 0; pi < 7; pi++) {
    const a = (pi / 7) * Math.PI * 2;
    const px = Math.sin(a) * 0.285;
    const pz = Math.cos(a) * 0.285;
    addMesh(cupolaGrp, `cupola_periscope_${pi}`, new THREE.BoxGeometry(0.085, 0.095, 0.065), matCast, [px, 0.11, pz], [0, a, 0]);
    addMesh(cupolaGrp, `cupola_glass_${pi}`, new THREE.BoxGeometry(0.062, 0.036, 0.015), matLens, [Math.sin(a) * 0.315, 0.115, Math.cos(a) * 0.315], [0, a, 0]);
  }

  // Turret roof details: loader's periscope, mushroom ventilation fan dome, Nahverteidigungswaffe close-defense mortar, whip aerial
  addMesh(turretRoot, 'roof_ventilator_dome', new THREE.CylinderGeometry(0.11, 0.13, 0.09, 16), matCast, [-0.14, 0.90, 0.22]);
  addMesh(turretRoot, 'roof_ventilator_cap', new THREE.SphereGeometry(0.135, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), matCast, [-0.14, 0.93, 0.22]);
  addMesh(turretRoot, 'loader_periscope', new THREE.BoxGeometry(0.12, 0.085, 0.10), matCast, [-0.36, 0.89, 0.08]);
  addMesh(turretRoot, 'nahverteidigungswaffe_cap', new THREE.CylinderGeometry(0.065, 0.075, 0.07, 14), matCast, [-0.34, 0.88, -0.58]);
  addMesh(turretRoot, 'antenna_base', new THREE.CylinderGeometry(0.045, 0.06, 0.10, 12), matDarkIron, [0.56, 0.87, -0.88]);
  addMesh(turretRoot, 'whip_antenna', new THREE.CylinderGeometry(0.007, 0.016, 1.55, 8), matDarkIron, [0.56, 1.66, -0.88]);

  // ------------------------------------------------------------------
  // 7. WIDE CURVED MANTLET (w/ Ausf. G Chin) & 7.5 cm KwK 42 L/70 GUN
  // ------------------------------------------------------------------
  const mantletRoot = new THREE.Group();
  mantletRoot.name = 'mantlet_root';
  mantletRoot.position.set(0, 0.44, 1.06);
  turretRoot.add(mantletRoot);

  // Curved cylindrical Topfblende mantlet
  const mantletCyl = addMesh(
    mantletRoot,
    'gun_mantlet_cylinder',
    new THREE.CylinderGeometry(0.32, 0.32, 1.46, 24),
    matCast,
    [0, 0.0, 0.08],
    [0, 0, Math.PI / 2]
  );
  mantletCyl.scale.set(1.0, 1.0, 0.72);

  // Authentic late-war Ausf. G vertical flat "chin" (Kinn) to eliminate shot-trap ricochets
  addMesh(
    mantletRoot,
    'gun_mantlet_chin',
    new THREE.BoxGeometry(1.38, 0.25, 0.26),
    matCast,
    [0, -0.24, 0.14],
    [0.14, 0, 0]
  );

  // Gunner's TZF 12a binocular sight aperture (port/left side = +X) & coaxial MG 34 port (-X)
  addMesh(mantletRoot, 'mantlet_sight_port', new THREE.CylinderGeometry(0.032, 0.038, 0.14, 12), matDarkIron, [0.36, 0.04, 0.28], [Math.PI / 2, 0, 0]);
  addMesh(mantletRoot, 'mantlet_coax_port', new THREE.CylinderGeometry(0.022, 0.028, 0.18, 10), matDarkIron, [-0.34, 0.02, 0.30], [Math.PI / 2, 0, 0]);

  // 7.5 cm KwK 42 L/70 Ultra-Long Tapered Barrel (tip z_world ≈ 0.26 + 1.06 + 3.90 = +5.22 m)
  addMesh(
    mantletRoot,
    'kwk42_recoil_collar',
    new THREE.CylinderGeometry(0.115, 0.142, 0.62, 20),
    matBarrel,
    [0, 0.0, 0.42],
    [Math.PI / 2, 0, 0]
  );
  addMesh(
    mantletRoot,
    'kwk42_step_ring',
    new THREE.CylinderGeometry(0.095, 0.105, 0.14, 20),
    matBarrel,
    [0, 0.0, 0.78],
    [Math.PI / 2, 0, 0]
  );
  addMesh(
    mantletRoot,
    'kwk42_main_barrel',
    new THREE.CylinderGeometry(0.058, 0.088, 2.86, 24),
    matBarrel,
    [0, 0.0, 2.26],
    [Math.PI / 2, 0, 0]
  );

  // Iconic double-baffle tubular muzzle brake of the KwK 42 L/70
  const brakeGrp = new THREE.Group();
  brakeGrp.name = 'kwk42_muzzle_brake';
  brakeGrp.position.set(0, 0.0, 3.80);
  mantletRoot.add(brakeGrp);

  addMesh(brakeGrp, 'brake_collar', new THREE.CylinderGeometry(0.078, 0.068, 0.12, 18), matBarrel, [0, 0, -0.14], [Math.PI / 2, 0, 0]);
  addMesh(brakeGrp, 'brake_chamber', new THREE.CylinderGeometry(0.105, 0.105, 0.34, 18), matBarrel, [0, 0, 0.06], [Math.PI / 2, 0, 0]);
  addMesh(brakeGrp, 'brake_mid_ring', new THREE.CylinderGeometry(0.114, 0.114, 0.045, 18), matBarrel, [0, 0, 0.06], [Math.PI / 2, 0, 0]);
  for (const bz of [-0.02, 0.14]) {
    for (const bx of [-0.102, 0.102]) {
      addMesh(brakeGrp, `brake_slot_${bx > 0 ? 'L' : 'R'}_${bz > 0 ? 'F' : 'R'}`, new THREE.BoxGeometry(0.026, 0.115, 0.072), matDarkIron, [bx, 0, bz]);
    }
  }
  addMesh(brakeGrp, 'kwk42_bore', new THREE.CylinderGeometry(0.039, 0.039, 0.06, 16), matDarkIron, [0, 0, 0.22], [Math.PI / 2, 0, 0]);

  return root;
}

const scene = new THREE.Scene();
const panther = buildPantherModel();
scene.add(panther);
scene.updateMatrixWorld(true);

// Measure hull-only bbox (excluding hidden track_shoe_master at y = -10)
const bboxMeasure = new THREE.Box3();
panther.traverse((obj) => {
  if (!obj.isMesh) return;
  let anc = obj;
  while (anc) {
    if (anc.name === 'track_shoe_master') return;
    anc = anc.parent;
  }
  bboxMeasure.expandByObject(obj);
});
let meshCount = 0;
panther.traverse((o) => {
  if (o.isMesh) meshCount += 1;
});

const outDir = path.resolve('public/models/tanks');
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, 'panther-ausf-g.glb');

const exporter = new GLTFExporter();
exporter.parse(
  scene,
  (result) => {
    const buf = Buffer.from(result);
    fs.writeFileSync(outPath, buf);
    console.log(
      JSON.stringify(
        {
          outPath,
          bytes: buf.byteLength,
          meshCount,
          bboxMin: bboxMeasure.min.toArray().map((v) => Number(v.toFixed(3))),
          bboxMax: bboxMeasure.max.toArray().map((v) => Number(v.toFixed(3))),
          size: bboxMeasure.getSize(new THREE.Vector3()).toArray().map((v) => Number(v.toFixed(3))),
        },
        null,
        2
      )
    );
  },
  (err) => {
    console.error('GLB Export Error:', err);
    process.exit(1);
  },
  { binary: true }
);
