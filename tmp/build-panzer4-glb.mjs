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
 * Historical Dimensions of German Panzerkampfwagen IV Ausf. H (Sd.Kfz. 161/2):
 * - Hull length: ~5.92 m (z = -2.96 .. +2.96 m), overall w/ 7.5 cm KwK 40 L/48: ~7.02 m
 * - Width over hull fenders: ~2.88 m, over Schürzen side skirts: ~3.29 m (|x| <= 1.645 m)
 * - Track width: 0.40 m (400 mm), track centerlines: |x| = 1.24 m
 * - Overall height to cupola top: ~2.68 m (ground contact y = 0.000)
 *
 * Coordinate convention:
 *   +Z = Forward (80 mm vertical driver plate, front sprocket, 7.5 cm KwK 40 L/48)
 *   -Z = Rear (Maybach HL 120 engine deck, rear transverse muffler, spoked idler)
 *   +Y = Up (ground y = 0.000)
 *   +X = Left / Port (driver & Notek lamp)
 *   -X = Right / Starboard (radio operator & Kugelblende MG 34)
 */

const matArmor = new THREE.MeshStandardMaterial({
  name: 'pz4_rolled_armor',
  color: 0xa89264,
  roughness: 0.68,
  metalness: 0.14,
});

const matCast = new THREE.MeshStandardMaterial({
  name: 'pz4_cast_steel',
  color: 0x9f8a5e,
  roughness: 0.74,
  metalness: 0.18,
});

const matBarrel = new THREE.MeshStandardMaterial({
  name: 'pz4_kwk40_barrel',
  color: 0x8f7c54,
  roughness: 0.56,
  metalness: 0.28,
});

const matWheel = new THREE.MeshStandardMaterial({
  name: 'pz4_roadwheel',
  color: 0x968258,
  roughness: 0.66,
  metalness: 0.20,
});

const matRubber = new THREE.MeshStandardMaterial({
  name: 'pz4_rubber_rim',
  color: 0x1e1f21,
  roughness: 0.88,
  metalness: 0.06,
});

const matDarkIron = new THREE.MeshStandardMaterial({
  name: 'pz4_dark_iron',
  color: 0x26292d,
  roughness: 0.54,
  metalness: 0.72,
});

const matExhaust = new THREE.MeshStandardMaterial({
  name: 'pz4_exhaust_rust',
  color: 0x4c3326,
  roughness: 0.86,
  metalness: 0.34,
});

const matTrack = new THREE.MeshStandardMaterial({
  name: 'pz4_steel_track',
  color: 0x342e29,
  roughness: 0.64,
  metalness: 0.62,
});

const matLens = new THREE.MeshStandardMaterial({
  name: 'pz4_vision_glass',
  color: 0x152534,
  roughness: 0.14,
  metalness: 0.30,
});

const matTimber = new THREE.MeshStandardMaterial({
  name: 'pz4_timber_block',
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

function extrudeYZ(pts, widthX, bevel = 0.012) {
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
    curveSegments: 8,
  });
  geo.translate(0, 0, -innerDepth * 0.5);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

/**
 * Builds one Panzer IV Ausf. H rubber-rimmed steel road wheel (470 mm diameter, 8 per side).
 */
function createPz4RoadWheel(name, isOuter) {
  const g = new THREE.Group();
  g.name = name;
  const rOuter = 0.235;
  const rimWidth = 0.088;

  // Rubber tire band
  addMesh(
    g,
    `${name}_tire`,
    new THREE.CylinderGeometry(rOuter, rOuter, rimWidth, 24),
    matRubber,
    [0, 0, 0],
    [0, 0, Math.PI / 2]
  );
  // Steel wheel rim & dish face
  addMesh(
    g,
    `${name}_rim`,
    new THREE.CylinderGeometry(rOuter - 0.032, rOuter - 0.032, rimWidth + 0.008, 24),
    matWheel,
    [0, 0, 0],
    [0, 0, Math.PI / 2]
  );
  // Central domed grease hub cap
  const sign = isOuter ? 1 : -1;
  addMesh(
    g,
    `${name}_hub`,
    new THREE.CylinderGeometry(0.068, 0.082, 0.065, 14),
    matDarkIron,
    [sign * 0.048, 0, 0],
    [0, 0, Math.PI / 2]
  );
  // 6 perimeter bolts
  const boltGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.024, 6);
  for (let b = 0; b < 6; b++) {
    const a = (b / 6) * Math.PI * 2;
    addMesh(
      g,
      `${name}_bolt_${b}`,
      boltGeo,
      matDarkIron,
      [sign * 0.044, Math.sin(a) * 0.145, Math.cos(a) * 0.145],
      [0, 0, Math.PI / 2]
    );
  }
  return g;
}

/**
 * Builds the 20-tooth Panzer IV front drive sprocket.
 */
function createPz4Sprocket(name, sideSign) {
  const g = new THREE.Group();
  g.name = name;
  const ringR = 0.305;
  const teeth = 20;

  addMesh(
    g,
    `${name}_drum`,
    new THREE.CylinderGeometry(0.20, 0.22, 0.42, 20),
    matWheel,
    [0, 0, 0],
    [0, 0, Math.PI / 2]
  );
  addMesh(
    g,
    `${name}_cap`,
    new THREE.CylinderGeometry(0.115, 0.135, 0.48, 12),
    matDarkIron,
    [sideSign * 0.04, 0, 0],
    [0, 0, Math.PI / 2]
  );

  const toothGeo = new THREE.BoxGeometry(0.036, 0.072, 0.044);
  for (const dx of [-0.145, 0.145]) {
    addMesh(
      g,
      `${name}_ring_${dx > 0 ? 'L' : 'R'}`,
      new THREE.CylinderGeometry(ringR, ringR, 0.042, 24),
      matWheel,
      [dx, 0, 0],
      [0, 0, Math.PI / 2]
    );
    for (let t = 0; t < teeth; t++) {
      const a = (t / teeth) * Math.PI * 2;
      addMesh(
        g,
        `${name}_tooth_${dx > 0 ? 'L' : 'R'}_${t}`,
        toothGeo,
        matDarkIron,
        [dx, Math.sin(a) * (ringR + 0.028), Math.cos(a) * (ringR + 0.028)],
        [-a, 0, 0]
      );
    }
  }
  return g;
}

/**
 * Builds the iconic tubular spoked Panzer IV rear tension idler wheel.
 */
function createPz4Idler(name) {
  const g = new THREE.Group();
  g.name = name;
  const r = 0.29;
  for (const dx of [-0.11, 0.11]) {
    addMesh(
      g,
      `${name}_rim_${dx > 0 ? 'L' : 'R'}`,
      new THREE.TorusGeometry(r, 0.036, 10, 24),
      matWheel,
      [dx, 0, 0],
      [0, Math.PI / 2, 0]
    );
  }
  addMesh(
    g,
    `${name}_hub`,
    new THREE.CylinderGeometry(0.11, 0.11, 0.30, 16),
    matDarkIron,
    [0, 0, 0],
    [0, 0, Math.PI / 2]
  );
  const spokeGeo = new THREE.CylinderGeometry(0.024, 0.024, r * 1.9, 8);
  for (let s = 0; s < 4; s++) {
    addMesh(g, `${name}_spoke_${s}`, spokeGeo, matWheel, [0, 0, 0], [(s * Math.PI) / 4, 0, 0]);
  }
  return g;
}

/**
 * Builds one leaf-spring dual-wheel bogie unit housing a pair of 470 mm road wheels.
 */
function createLeafSpringBogie(name, sideSign, zPos) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(sideSign * 1.24, 0.275, zPos);

  // Leaf spring arched housing sitting above paired wheels
  addMesh(g, `${name}_spring_arch`, new THREE.BoxGeometry(0.12, 0.12, 0.44), matDarkIron, [sideSign * -0.18, 0.28, 0]);
  addMesh(g, `${name}_spring_clamp`, new THREE.BoxGeometry(0.16, 0.17, 0.10), matCast, [sideSign * -0.18, 0.26, 0]);
  // Diagonal suspension pivot arms linking spring to both wheel axles
  for (const dz of [-0.24, 0.24]) {
    addMesh(
      g,
      `${name}_arm_${dz > 0 ? 'f' : 'r'}`,
      new THREE.BoxGeometry(0.08, 0.10, 0.28),
      matDarkIron,
      [sideSign * -0.18, 0.12, dz * 0.52],
      [dz > 0 ? 0.65 : -0.65, 0, 0]
    );
    // Twin wheel discs per station (inner + outer pair straddling track guide horns)
    const wStation = new THREE.Group();
    wStation.name = `wheel_${sideSign > 0 ? 'L' : 'R'}_${Math.round((zPos + 2) * 10)}_${dz > 0 ? 'f' : 'r'}`;
    wStation.position.set(0, 0, dz);
    wStation.add(createPz4RoadWheel(`${wStation.name}_out`, true));
    wStation.children[0].position.x = sideSign * 0.11;
    wStation.add(createPz4RoadWheel(`${wStation.name}_in`, false));
    wStation.children[1].position.x = sideSign * -0.11;
    // Steel tie axle
    addMesh(
      wStation,
      `${wStation.name}_axle`,
      new THREE.CylinderGeometry(0.042, 0.042, 0.30, 10),
      matDarkIron,
      [0, 0, 0],
      [0, 0, Math.PI / 2]
    );
    g.add(wStation);
  }
  return g;
}

/**
 * Builds the boxy, beveled Panzer IV Ausf. H turret shell (distinctive sloped upper sides,
 * vertical front 50 mm gun plate, angled rear bustle face).
 */
function buildPz4TurretGeometry() {
  const shape = new THREE.Shape();
  // Planform in XZ (mapped via extrude+rotate)
  const pts = [
    [-0.78, 0.88],
    [0.78, 0.88],
    [0.92, 0.56],
    [0.92, -0.58],
    [0.68, -0.92],
    [-0.68, -0.92],
    [-0.92, -0.58],
    [-0.92, 0.56],
  ];
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.68,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  // Subtle inward taper above mid-height for authentic Panzer IV roof slope
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    if (y > 0.35) {
      const t = Math.min(1, (y - 0.35) / 0.36);
      pos.setX(i, pos.getX(i) * (1 - 0.08 * t));
      pos.setZ(i, pos.getZ(i) * (1 - 0.05 * t));
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function buildPanzer4Model() {
  const root = new THREE.Group();
  root.name = 'German_PanzerIV_AusfH_Root';

  // ------------------------------------------------------------------
  // 1. LOWER HULL TUB & BOXY STEPPED SUPERSTRUCTURE (Authentic Ausf. H)
  // ------------------------------------------------------------------
  const hullGroup = new THREE.Group();
  hullGroup.name = 'hull_group';
  root.add(hullGroup);

  const lowerPts = [
    [-2.78, 0.54], // rear lower corner
    [-2.94, 1.02], // sloped rear transom
    [-2.82, 1.18], // rear engine deck edge
    [-0.86, 1.24], // engine deck step up
    [-0.82, 1.62], // fighting compartment rear bulkhead
    [1.40, 1.62],  // roof edge above driver/radio operator
    [1.40, 1.12],  // vertical 80 mm Ausf. H front driver plate
    [2.16, 1.04],  // angled flat upper bow glacis
    [2.82, 0.68],  // lower bow nose corner
    [2.38, 0.38],  // angled lower hull belly plate
    [-2.42, 0.38], // flat armoured belly
  ];
  addMesh(hullGroup, 'hull_lower_tub', extrudeYZ(lowerPts, 1.88, 0.014), matArmor);

  // Upper side superstructure overhang above fenders (2.18 m wide)
  const upperBox = new THREE.BoxGeometry(2.14, 0.44, 2.34);
  addMesh(hullGroup, 'hull_superstructure_box', upperBox, matArmor, [0, 1.40, 0.25]);

  // Iconic bolted/welded 80 mm vertical front driver plate & bow glacis
  const glacisGrp = new THREE.Group();
  glacisGrp.name = 'hull_glacis_group';
  hullGroup.add(glacisGrp);

  addMesh(glacisGrp, 'glacis_vertical_plate', new THREE.BoxGeometry(2.12, 0.46, 0.09), matArmor, [0, 1.38, 1.42]);
  // Angled flat upper bow glacis plate (slope ≈ 12° from horizontal)
  addMesh(
    glacisGrp,
    'glacis_bow_plate',
    new THREE.BoxGeometry(2.12, 0.08, 0.90),
    matArmor,
    [0, 1.09, 1.80],
    [0.18, 0, 0]
  );
  // Lower vertical-ish bow nose + heavy bolted tow hooks
  addMesh(
    glacisGrp,
    'glacis_lower_nose',
    new THREE.BoxGeometry(1.94, 0.08, 0.78),
    matArmor,
    [0, 0.87, 2.49],
    [0.50, 0, 0]
  );
  // Spare track links bolted across lower bow nose (Ausf. H trademark!)
  for (let i = 0; i < 6; i++) {
    addMesh(
      glacisGrp,
      `bow_spare_track_${i}`,
      new THREE.BoxGeometry(0.18, 0.055, 0.36),
      matTrack,
      [-0.68 + i * 0.27, 0.91, 2.52],
      [0.50, 0, 0]
    );
  }
  // Driver's direct-vision armored flap (port/left = +X)
  addMesh(glacisGrp, 'driver_visor_frame', new THREE.BoxGeometry(0.38, 0.16, 0.08), matCast, [0.56, 1.40, 1.47]);
  addMesh(glacisGrp, 'driver_visor_slit', new THREE.BoxGeometry(0.28, 0.05, 0.04), matLens, [0.56, 1.40, 1.50]);
  // Radio operator Kugelblende 30 MG 34 ball mount (starboard/right = -X)
  addMesh(glacisGrp, 'bow_mg_ball', new THREE.SphereGeometry(0.115, 16, 12), matCast, [-0.54, 1.38, 1.46]);
  addMesh(glacisGrp, 'bow_mg_barrel', new THREE.CylinderGeometry(0.016, 0.022, 0.34, 10), matDarkIron, [-0.54, 1.38, 1.66], [Math.PI / 2, 0, 0]);

  // Driver & radio operator roof hatches + periscopes
  for (const [label, sign] of [['driver', 1], ['radio', -1]]) {
    addMesh(hullGroup, `${label}_roof_hatch`, new THREE.BoxGeometry(0.46, 0.045, 0.48), matCast, [sign * 0.56, 1.64, 1.02]);
    addMesh(hullGroup, `${label}_hatch_hinge`, new THREE.CylinderGeometry(0.018, 0.018, 0.36, 8), matDarkIron, [sign * 0.56, 1.66, 0.79], [0, 0, Math.PI / 2]);
  }

  // Front recovery tow pintles & final-drive housings
  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    addMesh(glacisGrp, `bow_tow_hook_${side}`, new THREE.BoxGeometry(0.08, 0.16, 0.24), matCast, [sign * 0.88, 0.72, 2.86]);
    addMesh(glacisGrp, `bow_tow_ring_${side}`, new THREE.TorusGeometry(0.075, 0.022, 8, 14), matDarkIron, [sign * 0.88, 0.68, 2.98], [0.2, Math.PI / 2, 0]);
    // Iconic protruding bolted final drive housing on Panzer IV bow corners
    addMesh(hullGroup, `final_drive_drum_${side}`, new THREE.CylinderGeometry(0.24, 0.27, 0.22, 18), matCast, [sign * 1.02, 0.62, 2.64], [0, 0, Math.PI / 2]);
  }

  // Full-length steel fenders, mud flaps, stowage tools, wooden jack block, Bosch Notek lamp
  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    addMesh(hullGroup, `fender_shelf_${side}`, new THREE.BoxGeometry(0.48, 0.032, 5.28), matArmor, [sign * 1.24, 1.06, 0.04]);
    addMesh(hullGroup, `fender_flap_F_${side}`, new THREE.BoxGeometry(0.48, 0.28, 0.03), matArmor, [sign * 1.24, 0.90, 2.74], [-0.34, 0, 0]);
    addMesh(hullGroup, `fender_flap_R_${side}`, new THREE.BoxGeometry(0.48, 0.28, 0.03), matArmor, [sign * 1.24, 0.91, -2.68], [0.34, 0, 0]);
  }
  // Bosch Notek blackout lamp (port/left front fender)
  addMesh(hullGroup, 'notek_stem', new THREE.CylinderGeometry(0.02, 0.028, 0.12, 10), matDarkIron, [1.24, 1.13, 2.38]);
  addMesh(hullGroup, 'notek_hood', new THREE.SphereGeometry(0.072, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65), matDarkIron, [1.24, 1.21, 2.40], [Math.PI / 2, 0, 0]);
  // Wooden jack block & hydraulic jack + tow cable on fenders
  addMesh(hullGroup, 'jack_wooden_block', new THREE.BoxGeometry(0.18, 0.12, 0.42), matTimber, [1.22, 1.14, 1.08]);
  addMesh(hullGroup, 'hull_jack_body', new THREE.CylinderGeometry(0.056, 0.056, 0.56, 12), matDarkIron, [1.22, 1.12, -1.68], [Math.PI / 2, 0, 0]);
  addMesh(hullGroup, 'tow_cable_R', new THREE.CylinderGeometry(0.02, 0.02, 2.95, 8), matDarkIron, [-1.24, 1.10, -0.35], [Math.PI / 2, 0, 0]);
  // Radio whip antenna mounted on starboard (+X? No, starboard = -X) rear upper fender bracket
  addMesh(hullGroup, 'antenna_trough_mount', new THREE.BoxGeometry(0.12, 0.12, 0.14), matCast, [-1.14, 1.20, -0.25]);
  addMesh(hullGroup, 'whip_antenna', new THREE.CylinderGeometry(0.007, 0.015, 1.65, 8), matDarkIron, [-1.14, 2.02, -0.25]);

  // ------------------------------------------------------------------
  // 2. HULL SCHÜRZEN SIDE SKIRTS (Separate group for Exploded View!)
  // ------------------------------------------------------------------
  const schurzenHullGroup = new THREE.Group();
  schurzenHullGroup.name = 'schurzen_group';
  root.add(schurzenHullGroup);

  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    const skirtX = sign * 1.635;
    // Iconic Panzer IV Ausf. H angled triangular upper mounting rail bar
    addMesh(schurzenHullGroup, `schurzen_rail_${side}`, new THREE.BoxGeometry(0.036, 0.055, 5.10), matDarkIron, [skirtX - sign * 0.025, 1.10, 0.04]);
    // 5 individual spaced 5 mm armour skirt plates (omit one on starboard for field realism revealing leaf springs)
    const panelZs = [1.86, 0.94, 0.02, -0.90, -1.82];
    panelZs.forEach((pz, pi) => {
      if (side === 'R' && pi === 1) return;
      addMesh(
        schurzenHullGroup,
        `schurzen_panel_${side}_${pi}`,
        new THREE.BoxGeometry(0.016, 0.68, 0.89),
        matArmor,
        [skirtX, 0.74, pz]
      );
      // Twin diagonal steel support brackets tying skirt rail back to fenders
      for (const bz of [-0.28, 0.28]) {
        addMesh(
          schurzenHullGroup,
          `schurzen_brace_${side}_${pi}_${bz > 0 ? 'f' : 'r'}`,
          new THREE.BoxGeometry(0.28, 0.036, 0.045),
          matDarkIron,
          [skirtX - sign * 0.16, 1.07, pz + bz]
        );
      }
    });
  }

  // ------------------------------------------------------------------
  // 3. REAR ENGINE DECK & TRANSVERSE CYLINDRICAL EXHAUST MUFFLER
  // ------------------------------------------------------------------
  const engineGroup = new THREE.Group();
  engineGroup.name = 'engine_deck_group';
  root.add(engineGroup);

  // Twin sloped-front Maybach HL 120 service doors
  for (const [side, sx] of [['L', 0.48], ['R', -0.48]]) {
    addMesh(engineGroup, `engine_door_${side}`, new THREE.BoxGeometry(0.76, 0.06, 1.18), matArmor, [sx, 1.24, -1.78]);
    addMesh(engineGroup, `engine_door_handle_${side}`, new THREE.BoxGeometry(0.14, 0.04, 0.04), matDarkIron, [sx, 1.29, -1.32]);
  }
  // Louvered rear cooling grilles flanking upper deck edges
  for (const [side, sx] of [['L', 0.88], ['R', -0.88]]) {
    addMesh(engineGroup, `engine_grille_frame_${side}`, new THREE.BoxGeometry(0.28, 0.055, 1.38), matCast, [sx, 1.23, -1.78]);
    for (let li = -4; li <= 4; li++) {
      addMesh(engineGroup, `engine_louver_${side}_${li}`, new THREE.BoxGeometry(0.22, 0.015, 0.04), matDarkIron, [sx, 1.26, -1.78 + li * 0.13], [0.35, 0, 0]);
    }
  }
  // Iconic horizontal cylindrical Panzer IV exhaust muffler across rear hull transom
  addMesh(engineGroup, 'exhaust_muffler_main', new THREE.CylinderGeometry(0.135, 0.135, 1.56, 20), matExhaust, [0, 0.90, -3.02], [0, 0, Math.PI / 2]);
  for (const [side, sx] of [['L', 0.56], ['R', -0.56]]) {
    addMesh(engineGroup, `exhaust_pipe_${side}`, new THREE.CylinderGeometry(0.048, 0.048, 0.24, 10), matExhaust, [sx, 0.90, -2.86], [Math.PI / 2, 0, 0]);
  }
  // Auxiliary turret traverse generator exhaust pipe on starboard rear
  addMesh(engineGroup, 'exhaust_aux_pipe', new THREE.CylinderGeometry(0.042, 0.042, 0.34, 10), matExhaust, [-0.52, 0.78, -2.92], [Math.PI / 2 + 0.4, 0, 0]);
  // Rear armoured tow pintle & shackles
  addMesh(engineGroup, 'rear_tow_pintle', new THREE.BoxGeometry(0.20, 0.14, 0.18), matCast, [0, 0.62, -2.92]);
  for (const [side, sx] of [['L', 0.66], ['R', -0.66]]) {
    addMesh(engineGroup, `rear_tow_shackle_${side}`, new THREE.TorusGeometry(0.075, 0.022, 8, 14), matDarkIron, [sx, 0.62, -2.96], [0.25, Math.PI / 2, 0]);
  }

  // ------------------------------------------------------------------
  // 4. LEAF-SPRING SUSPENSION (4 Bogies = 8 Wheels/Side), 4 Return Rollers, Front Sprocket, Rear Idler
  // ------------------------------------------------------------------
  const bogieZs = [1.70, 0.62, -0.46, -1.54];
  const returnZs = [1.48, 0.46, -0.56, -1.58];
  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    const cx = sign * 1.24;

    // Front 20-tooth drive sprocket
    const sprocket = createPz4Sprocket(`sprocket_${side}`, sign);
    sprocket.position.set(cx, 0.62, 2.64);
    root.add(sprocket);

    // Rear spoked tubular idler
    const idler = createPz4Idler(`idler_${side}`);
    idler.position.set(cx, 0.60, -2.56);
    root.add(idler);

    // 4 paired leaf-spring bogies (= 8 road wheels per side)
    bogieZs.forEach((bz, bi) => {
      const bogie = createLeafSpringBogie(`bogie_${side}_${bi}`, sign, bz);
      root.add(bogie);
    });

    // 4 upper rubber-rimmed return rollers per side
    returnZs.forEach((rz, ri) => {
      const roller = addMesh(
        hullGroup,
        `return_roller_${side}_${ri}`,
        new THREE.CylinderGeometry(0.095, 0.095, 0.30, 16),
        matRubber,
        [cx, 0.89, rz],
        [0, 0, Math.PI / 2]
      );
      roller.castShadow = false;
      addMesh(
        hullGroup,
        `return_axle_${side}_${ri}`,
        new THREE.CylinderGeometry(0.036, 0.036, 0.38, 8),
        matDarkIron,
        [sign * 1.08, 0.89, rz],
        [0, 0, Math.PI / 2]
      );
    });
  }

  // ------------------------------------------------------------------
  // 5. TRACK SHOE MASTER (400 mm wide Kgs 61/400/120 link for InstancedMesh)
  // ------------------------------------------------------------------
  const shoeGrp = new THREE.Group();
  shoeGrp.name = 'track_shoe_master';
  shoeGrp.position.set(0, -10, 0);
  root.add(shoeGrp);
  addMesh(shoeGrp, 'shoe_plate', new THREE.BoxGeometry(0.40, 0.036, 0.118), matTrack, [0, 0, 0]);
  addMesh(shoeGrp, 'shoe_grouser_f', new THREE.BoxGeometry(0.38, 0.022, 0.022), matTrack, [0, -0.022, 0.042]);
  addMesh(shoeGrp, 'shoe_grouser_r', new THREE.BoxGeometry(0.38, 0.022, 0.022), matTrack, [0, -0.022, -0.042]);
  // Central guide horn
  addMesh(shoeGrp, 'shoe_horn', new THREE.BoxGeometry(0.024, 0.072, 0.058), matDarkIron, [0, 0.046, 0]);
  addMesh(shoeGrp, 'shoe_pin', new THREE.CylinderGeometry(0.012, 0.012, 0.44, 8), matDarkIron, [0, 0, 0.060], [0, 0, Math.PI / 2]);

  // ------------------------------------------------------------------
  // 6. PANZER IV AUSF. H TURRET, TURRET SCHÜRZEN & ROMMELKISTE BIN
  // ------------------------------------------------------------------
  const turretRoot = new THREE.Group();
  turretRoot.name = 'turret_group';
  turretRoot.position.set(0, 1.62, 0.20);
  root.add(turretRoot);

  // Main welded turret box
  addMesh(turretRoot, 'turret_shell', buildPz4TurretGeometry(), matArmor);

  // Rear Rommelkiste stowage bin mounted across back of turret
  addMesh(turretRoot, 'turret_stowage_bin', new THREE.BoxGeometry(1.16, 0.44, 0.42), matArmor, [0, 0.36, -1.12]);
  addMesh(turretRoot, 'turret_stowage_lid', new THREE.BoxGeometry(1.20, 0.045, 0.46), matCast, [0, 0.59, -1.12]);

  // Signature Ausf. H curved spaced turret Schürzen armor collar wrapping sides & rear!
  const turretSkirtGrp = new THREE.Group();
  turretSkirtGrp.name = 'turret_schurzen_group';
  turretRoot.add(turretSkirtGrp);

  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    // Side skirt wing extending forward with slight beveled taper
    addMesh(turretSkirtGrp, `turret_skirt_side_${side}`, new THREE.BoxGeometry(0.022, 0.72, 1.48), matArmor, [sign * 1.12, 0.34, -0.18]);
    // Angled front cheek skirt flap
    addMesh(turretSkirtGrp, `turret_skirt_front_${side}`, new THREE.BoxGeometry(0.022, 0.70, 0.48), matArmor, [sign * 1.00, 0.34, 0.72], [0, -sign * 0.46, 0]);
    // Rear corner wing wrapping around Rommelkiste
    addMesh(turretSkirtGrp, `turret_skirt_rear_corner_${side}`, new THREE.BoxGeometry(0.022, 0.70, 0.56), matArmor, [sign * 0.94, 0.34, -1.12], [0, sign * 0.56, 0]);
    // Support standoff struts
    for (const sz of [-0.55, 0.25]) {
      addMesh(turretSkirtGrp, `turret_skirt_strut_${side}_${sz > 0 ? 'f' : 'r'}`, new THREE.BoxGeometry(0.22, 0.04, 0.04), matDarkIron, [sign * 0.98, 0.52, sz]);
    }
  }
  // Rear skirt panel behind Rommelkiste
  addMesh(turretSkirtGrp, 'turret_skirt_rear_back', new THREE.BoxGeometry(1.52, 0.70, 0.022), matArmor, [0, 0.34, -1.42]);

  // Late-type Ausf. H cylindrical commander's cupola with 7 periscopes & single-piece swinging hatch
  const cupolaGrp = new THREE.Group();
  cupolaGrp.name = 'commander_cupola_group';
  cupolaGrp.position.set(0.0, 0.70, -0.34);
  turretRoot.add(cupolaGrp);

  addMesh(cupolaGrp, 'cupola_drum', new THREE.CylinderGeometry(0.32, 0.35, 0.24, 24), matCast, [0, 0.12, 0]);
  addMesh(cupolaGrp, 'cupola_rain_rim', new THREE.TorusGeometry(0.33, 0.016, 8, 24), matDarkIron, [0, 0.22, 0], [Math.PI / 2, 0, 0]);
  addMesh(cupolaGrp, 'cupola_hatch_lid', new THREE.CylinderGeometry(0.29, 0.30, 0.045, 22), matArmor, [0, 0.25, 0]);
  for (let pi = 0; pi < 7; pi++) {
    const a = (pi / 7) * Math.PI * 2;
    addMesh(cupolaGrp, `cupola_block_${pi}`, new THREE.BoxGeometry(0.09, 0.07, 0.05), matCast, [Math.sin(a) * 0.31, 0.15, Math.cos(a) * 0.31], [0, a, 0]);
    addMesh(cupolaGrp, `cupola_glass_${pi}`, new THREE.BoxGeometry(0.065, 0.032, 0.014), matLens, [Math.sin(a) * 0.335, 0.15, Math.cos(a) * 0.335], [0, a, 0]);
  }

  // Turret roof ventilator fan dome & forward lifting hooks
  addMesh(turretRoot, 'turret_roof_vent', new THREE.CylinderGeometry(0.11, 0.13, 0.08, 16), matCast, [0, 0.72, 0.26]);

  // ------------------------------------------------------------------
  // 7. MANTLET & 7.5 cm KwK 40 L/48 GUN + DOUBLE-BAFFLE MUZZLE BRAKE
  // ------------------------------------------------------------------
  const mantletRoot = new THREE.Group();
  mantletRoot.name = 'mantlet_root';
  mantletRoot.position.set(0, 0.36, 0.88);
  turretRoot.add(mantletRoot);

  // Authentic wide Panzer IV Ausf. H gun mantlet + bolted recoil cradle collar
  addMesh(mantletRoot, 'gun_mantlet_plate', new THREE.BoxGeometry(1.42, 0.44, 0.18), matCast, [0, 0, 0.08]);
  addMesh(mantletRoot, 'gun_mantlet_brow', new THREE.BoxGeometry(0.96, 0.10, 0.22), matCast, [0, 0.24, 0.06]);
  // Sight port (+X port) & Coaxial MG 34 barrel (-X starboard)
  addMesh(mantletRoot, 'mantlet_sight_port', new THREE.CylinderGeometry(0.028, 0.034, 0.16, 12), matDarkIron, [0.36, 0.04, 0.18], [Math.PI / 2, 0, 0]);
  addMesh(mantletRoot, 'mantlet_coax_mg', new THREE.CylinderGeometry(0.018, 0.024, 0.30, 10), matDarkIron, [-0.36, 0.02, 0.24], [Math.PI / 2, 0, 0]);

  // 7.5 cm KwK 40 L/48 Barrel (tip z_world ≈ 0.20 + 0.88 + 3.04 = +4.12 m)
  addMesh(mantletRoot, 'kwk40_recuperator_box', new THREE.BoxGeometry(0.32, 0.30, 0.46), matCast, [0, 0, 0.28]);
  addMesh(mantletRoot, 'kwk40_recoil_collar', new THREE.CylinderGeometry(0.095, 0.12, 0.46, 18), matBarrel, [0, 0, 0.68], [Math.PI / 2, 0, 0]);
  addMesh(mantletRoot, 'kwk40_main_barrel', new THREE.CylinderGeometry(0.056, 0.078, 1.98, 22), matBarrel, [0, 0, 1.84], [Math.PI / 2, 0, 0]);

  // Iconic double-baffle bulged pear muzzle brake of the KwK 40 L/48
  const brakeGrp = new THREE.Group();
  brakeGrp.name = 'kwk40_muzzle_brake';
  brakeGrp.position.set(0, 0, 2.94);
  mantletRoot.add(brakeGrp);

  addMesh(brakeGrp, 'brake_collar', new THREE.CylinderGeometry(0.072, 0.062, 0.10, 18), matBarrel, [0, 0, -0.14], [Math.PI / 2, 0, 0]);
  addMesh(brakeGrp, 'brake_body', new THREE.SphereGeometry(0.115, 16, 12), matBarrel, [0, 0, 0.02]);
  brakeGrp.children[1].scale.set(1.0, 0.88, 1.48);
  for (const bz of [-0.04, 0.09]) {
    for (const bx of [-0.108, 0.108]) {
      addMesh(brakeGrp, `brake_slot_${bx > 0 ? 'L' : 'R'}_${bz > 0 ? 'F' : 'R'}`, new THREE.BoxGeometry(0.032, 0.11, 0.065), matDarkIron, [bx, 0, bz]);
    }
  }
  addMesh(brakeGrp, 'kwk40_bore', new THREE.CylinderGeometry(0.038, 0.038, 0.06, 16), matDarkIron, [0, 0, 0.18], [Math.PI / 2, 0, 0]);

  return root;
}

const scene = new THREE.Scene();
const pz4 = buildPanzer4Model();
scene.add(pz4);
scene.updateMatrixWorld(true);

const bboxMeasure = new THREE.Box3();
pz4.traverse((obj) => {
  if (!obj.isMesh) return;
  let anc = obj;
  while (anc) {
    if (anc.name === 'track_shoe_master') return;
    anc = anc.parent;
  }
  bboxMeasure.expandByObject(obj);
});
let meshCount = 0;
pz4.traverse((o) => {
  if (o.isMesh) meshCount += 1;
});

const outDir = path.resolve('public/models/tanks');
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, 'panzer-iv-ausf-h.glb');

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
