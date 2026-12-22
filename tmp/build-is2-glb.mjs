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
 * Historical Dimensions of Soviet IS-2 Model 1944 (Object 240):
 * - Hull length: ~6.77 m (z = -3.32 .. +3.26 m), Overall w/ 122mm gun: ~9.85 m
 * - Overall width across fenders/tracks: ~3.07 m (x = -1.535 .. +1.535 m)
 * - Track centerlines: |x| = 1.24 m, track width: 0.65 m
 * - Overall height to cupola / DShK top: ~2.73 m (ground y = 0.000)
 *
 * Coordinate convention:
 *   +Z = Forward (120 mm sloped frontal glacis & 122 mm D-25T muzzle brake)
 *   -Z = Rear (Sloped engine deck, fuel drums & rear toothed sprocket)
 *   +Y = Up (Ground contact at y = 0.000)
 *   +X = Left (Port) / -X = Right (Starboard)
 */

const matArmor = new THREE.MeshStandardMaterial({
  name: 'is2_rolled_armor',
  color: 0x3b482e,
  roughness: 0.66,
  metalness: 0.16,
});

const matCast = new THREE.MeshStandardMaterial({
  name: 'is2_cast_steel',
  color: 0x38452c,
  roughness: 0.74,
  metalness: 0.18,
});

const matBarrel = new THREE.MeshStandardMaterial({
  name: 'is2_122mm_barrel',
  color: 0x344029,
  roughness: 0.54,
  metalness: 0.30,
});

const matWheel = new THREE.MeshStandardMaterial({
  name: 'is2_steel_wheel',
  color: 0x37432b,
  roughness: 0.64,
  metalness: 0.24,
});

const matDarkIron = new THREE.MeshStandardMaterial({
  name: 'is2_dark_iron',
  color: 0x24272a,
  roughness: 0.52,
  metalness: 0.72,
});

const matTrack = new THREE.MeshStandardMaterial({
  name: 'is2_manganese_track',
  color: 0x2c2a28,
  roughness: 0.62,
  metalness: 0.66,
});

const matLens = new THREE.MeshStandardMaterial({
  name: 'is2_vision_glass',
  color: 0x162432,
  roughness: 0.15,
  metalness: 0.28,
});

const matTimber = new THREE.MeshStandardMaterial({
  name: 'is2_timber_fittings',
  color: 0x6b5539,
  roughness: 0.80,
  metalness: 0.08,
});

function addMesh(parent, name, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  parent.add(m);
  return m;
}

function extrudeYZ(pts, widthX, bevel = 0.015) {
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
    curveSegments: 12,
  });
  geo.translate(0, 0, -innerDepth * 0.5);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

/**
 * Creates a smooth sculpted cast IS-2 pear-shaped turret shell by lofting horizontal rings
 * from turret ring base (y=0) up to curved roof (y=0.78).
 */
function buildIs2CastTurretGeometry() {
  const levels = [
    { y: 0.00, w: 0.94, zF: 1.04, zB: -1.10 },
    { y: 0.14, w: 0.98, zF: 1.08, zB: -1.16 },
    { y: 0.36, w: 0.94, zF: 1.02, zB: -1.12 },
    { y: 0.58, w: 0.84, zF: 0.88, zB: -1.00 },
    { y: 0.72, w: 0.70, zF: 0.70, zB: -0.84 },
    { y: 0.79, w: 0.01, zF: 0.02, zB: -0.10 },
  ];
  const segs = 36;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let li = 0; li < levels.length; li++) {
    const lv = levels[li];
    const vCoord = li / (levels.length - 1);
    for (let si = 0; si <= segs; si++) {
      const a = (si / segs) * Math.PI * 2;
      const sinA = Math.sin(a);
      const cosA = Math.cos(a);
      // Asymmetric Z stretch: narrower rounded front nose, fuller counterweight rear bustle
      const zRad = cosA >= 0 ? lv.zF : Math.abs(lv.zB);
      const cheekPinch = cosA > 0 ? 1.0 - 0.14 * Math.pow(cosA, 2) : 1.0 - 0.06 * Math.pow(-cosA, 2);
      const x = sinA * lv.w * cheekPinch;
      const z = cosA * zRad;
      positions.push(x, lv.y, z);
      uvs.push(si / segs, vCoord);
    }
  }

  const ringStride = segs + 1;
  for (let li = 0; li < levels.length - 1; li++) {
    for (let si = 0; si < segs; si++) {
      const a = li * ringStride + si;
      const b = a + ringStride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }
  // Bottom cap
  const botCenterIdx = positions.length / 3;
  positions.push(0, 0, 0);
  uvs.push(0.5, 0);
  for (let si = 0; si < segs; si++) {
    indices.push(botCenterIdx, si + 1, si);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildIs2Model() {
  const root = new THREE.Group();
  root.name = 'Soviet_IS2_Model1944_Root';

  const hullGroup = new THREE.Group();
  hullGroup.name = 'hull_group';
  root.add(hullGroup);

  // ------------------------------------------------------------------
  // 1. LOWER HULL TUB & DISTINCTIVE 120MM SLOPED FRONTAL GLACIS
  // ------------------------------------------------------------------
  // Central lower hull width = 1.72 m (x = -0.86..+0.86), leaving track runs outside at |x| = 1.24
  const lowerHullPts = [
    [-3.18, 0.56], // rear lower hull bottom
    [-3.32, 0.92], // sloped rear under-transom
    [-3.18, 1.16], // rear engine deck edge
    [-0.58, 1.38], // raised engine deck meets turret deck
    [-0.52, 1.46], // fighting compartment roof
    [1.88, 1.46],  // roof edge ahead of turret ring
    [3.16, 0.72],  // long continuous 60 deg 120mm Model 1944 sloped frontal glacis
    [2.62, 0.42],  // sloped lower belly glacis
    [-2.58, 0.42], // flat armoured floor belly
  ];
  addMesh(hullGroup, 'hull_lower_tub', extrudeYZ(lowerHullPts, 1.72, 0.018), matArmor);

  // Upper sloped side sponsons & sloped hull cheeks (2.14 m wide across upper hull)
  const upperHullPts = [
    [-3.16, 1.05],
    [-3.16, 1.18],
    [-0.58, 1.38],
    [-0.52, 1.46],
    [1.86, 1.46],
    [2.98, 0.82],
    [2.78, 0.72],
    [-2.85, 0.92],
  ];
  // Left & right angled side sponsons
  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    const sponson = addMesh(
      hullGroup,
      `hull_sponson_${side}`,
      extrudeYZ(upperHullPts, 0.24, 0.012),
      matArmor,
      [sign * 0.94, 0, 0],
      [0, 0, sign * -0.22]
    );
    sponson.castShadow = true;
  }

  // Model 1944 Cast Frontal Nose Cheek Shoulder Bulges (iconic IS-2 cheek tapers)
  const glacisGrp = new THREE.Group();
  glacisGrp.name = 'hull_glacis_visor';
  hullGroup.add(glacisGrp);

  addMesh(
    glacisGrp,
    'glacis_cast_nose_plate',
    new THREE.BoxGeometry(1.74, 0.14, 1.44),
    matCast,
    [0, 1.07, 2.52],
    [0.525, 0, 0]
  );

  // Horizontal weld seam bead joining cast nose to lower glacis
  addMesh(
    glacisGrp,
    'glacis_nose_weld_beam',
    new THREE.CylinderGeometry(0.032, 0.032, 1.76, 12),
    matCast,
    [0, 0.73, 3.16],
    [0, 0, Math.PI / 2]
  );

  // Driver's centered armoured direct-vision visor hood & periscopes on 60° glacis
  const driverVisor = new THREE.Group();
  driverVisor.name = 'driver_visor_hood';
  driverVisor.position.set(0, 1.24, 2.38);
  glacisGrp.add(driverVisor);
  addMesh(driverVisor, 'driver_visor_casing', new THREE.BoxGeometry(0.42, 0.16, 0.34), matCast, [0, 0, 0], [0.16, 0, 0]);
  addMesh(driverVisor, 'driver_visor_slit', new THREE.BoxGeometry(0.28, 0.042, 0.04), matLens, [0, 0.01, 0.175]);
  addMesh(driverVisor, 'driver_visor_brow', new THREE.BoxGeometry(0.45, 0.035, 0.12), matArmor, [0, 0.072, 0.14], [0.12, 0, 0]);
  for (const px of [-0.12, 0.12]) {
    addMesh(driverVisor, `driver_periscope_${px > 0 ? 'L' : 'R'}`, new THREE.BoxGeometry(0.085, 0.06, 0.09), matCast, [px, 0.10, -0.02]);
    addMesh(driverVisor, `driver_periscope_glass_${px > 0 ? 'L' : 'R'}`, new THREE.BoxGeometry(0.06, 0.026, 0.02), matLens, [px, 0.105, 0.025]);
  }

  // Spare track shoes bolted across lower sloped nose (authentic IS-2 field detail)
  for (let si = -2; si <= 2; si++) {
    addMesh(
      glacisGrp,
      `spare_glacis_track_${si + 2}`,
      new THREE.BoxGeometry(0.24, 0.045, 0.22),
      matTrack,
      [si * 0.27, 0.61, 2.94],
      [-0.50, 0, 0]
    );
  }

  // Front tow hooks & shackles
  for (const sx of [-0.68, 0.68]) {
    addMesh(glacisGrp, `front_tow_lug_${sx > 0 ? 'L' : 'R'}`, new THREE.BoxGeometry(0.09, 0.13, 0.18), matCast, [sx, 0.65, 3.18]);
    addMesh(glacisGrp, `front_tow_shackle_${sx > 0 ? 'L' : 'R'}`, new THREE.TorusGeometry(0.06, 0.018, 8, 16), matDarkIron, [sx, 0.59, 3.24], [0, Math.PI / 2, 0]);
  }

  // Armoured left glacis headlamp & horn
  const lampGrp = new THREE.Group();
  lampGrp.name = 'front_headlamp_assembly';
  lampGrp.position.set(0.68, 1.33, 2.18);
  glacisGrp.add(lampGrp);
  addMesh(lampGrp, 'headlamp_bracket', new THREE.BoxGeometry(0.06, 0.10, 0.08), matDarkIron, [0, -0.04, 0]);
  addMesh(lampGrp, 'headlamp_shell', new THREE.CylinderGeometry(0.078, 0.062, 0.14, 16), matArmor, [0, 0.03, 0.02], [Math.PI / 2, 0, 0]);
  addMesh(lampGrp, 'headlamp_lens', new THREE.CylinderGeometry(0.064, 0.064, 0.02, 16), matLens, [0, 0.03, 0.088], [Math.PI / 2, 0, 0]);

  // ------------------------------------------------------------------
  // 2. REAR ENGINE DECK, VENTILATION LOUVERS, EXHAUSTS & FUEL DRUMS
  // ------------------------------------------------------------------
  const engineGrp = new THREE.Group();
  engineGrp.name = 'hull_engine_deck';
  hullGroup.add(engineGrp);

  // Twin sloped mesh air-intake grilles
  for (const [side, sx] of [['L', 0.44], ['R', -0.44]]) {
    const grilleBase = addMesh(
      engineGrp,
      `engine_intake_frame_${side}`,
      new THREE.BoxGeometry(0.62, 0.05, 0.92),
      matCast,
      [sx, 1.33, -1.35],
      [-0.08, 0, 0]
    );
    for (let li = -4; li <= 4; li++) {
      addMesh(
        grilleBase,
        `engine_louver_${side}_${li + 4}`,
        new THREE.BoxGeometry(0.54, 0.02, 0.055),
        matDarkIron,
        [0, 0.025, li * 0.092],
        [0.32, 0, 0]
      );
    }
  }

  // Central circular fan inspection hatch + bolts
  addMesh(engineGrp, 'engine_fan_hatch', new THREE.CylinderGeometry(0.32, 0.34, 0.045, 24), matCast, [0, 1.24, -2.28], [-0.08, 0, 0]);
  for (let bi = 0; bi < 8; bi++) {
    const ba = (bi / 8) * Math.PI * 2;
    addMesh(
      engineGrp,
      `fan_hatch_bolt_${bi}`,
      new THREE.CylinderGeometry(0.015, 0.015, 0.03, 6),
      matDarkIron,
      [Math.sin(ba) * 0.27, 1.26, -2.28 + Math.cos(ba) * 0.27]
    );
  }

  // Rear transmission access hatch & rounded rear transom
  addMesh(engineGrp, 'rear_transmission_hatch', new THREE.BoxGeometry(1.18, 0.045, 0.48), matCast, [0, 1.15, -2.92], [-0.26, 0, 0]);
  addMesh(engineGrp, 'rear_armoured_transom', new THREE.BoxGeometry(1.68, 0.34, 0.14), matCast, [0, 0.95, -3.26], [0.45, 0, 0]);

  // Twin side-swept diesel exhausts with armoured blast shrouds
  for (const [side, sx] of [['L', 0.88], ['R', -0.88]]) {
    addMesh(engineGrp, `exhaust_shroud_${side}`, new THREE.BoxGeometry(0.18, 0.18, 0.68), matCast, [sx, 1.14, -2.55], [-0.08, 0, 0]);
    addMesh(engineGrp, `exhaust_pipe_${side}`, new THREE.CylinderGeometry(0.055, 0.055, 0.46, 12), matDarkIron, [sx * 1.03, 1.12, -2.76], [Math.PI / 2 - 0.15, 0, 0]);
  }

  // Rear tow hooks
  for (const sx of [-0.60, 0.60]) {
    addMesh(engineGrp, `rear_tow_lug_${sx > 0 ? 'L' : 'R'}`, new THREE.BoxGeometry(0.08, 0.12, 0.14), matCast, [sx, 0.80, -3.32]);
    addMesh(engineGrp, `rear_tow_shackle_${sx > 0 ? 'L' : 'R'}`, new THREE.TorusGeometry(0.055, 0.017, 8, 14), matDarkIron, [sx, 0.74, -3.38], [0, Math.PI / 2, 0]);
  }

  // ------------------------------------------------------------------
  // 3. FENDERS, EXTERNAL AUXILIARY FUEL DRUMS, STOWAGE & TOW CABLES
  // ------------------------------------------------------------------
  const fittingsGrp = new THREE.Group();
  fittingsGrp.name = 'hull_fittings_group';
  hullGroup.add(fittingsGrp);

  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    const fx = sign * 1.24;
    // Main horizontal track guard shelf
    addMesh(fittingsGrp, `fender_top_${side}`, new THREE.BoxGeometry(0.66, 0.032, 5.42), matArmor, [fx, 1.09, -0.02]);
    // Front curved mudguard
    addMesh(fittingsGrp, `fender_front_flap_${side}`, new THREE.BoxGeometry(0.66, 0.03, 0.64), matArmor, [fx, 0.96, 2.94], [0.42, 0, 0]);
    // Rear angled mudguard
    addMesh(fittingsGrp, `fender_rear_flap_${side}`, new THREE.BoxGeometry(0.66, 0.03, 0.62), matArmor, [fx, 0.94, -2.96], [-0.46, 0, 0]);

    // Fender vertical bracket gussets
    for (let bi = -2; bi <= 2; bi++) {
      addMesh(fittingsGrp, `fender_bracket_${side}_${bi + 2}`, new THREE.BoxGeometry(0.03, 0.14, 0.12), matArmor, [sign * 0.98, 1.02, bi * 1.1]);
    }

    // Two cylindrical 90 L auxiliary fuel drums per side (4 total!)
    for (const [di, dz] of [[0, -1.26], [1, -2.20]]) {
      const drumGrp = new THREE.Group();
      drumGrp.name = `fuel_drum_${side}_${di}`;
      drumGrp.position.set(sign * 1.18, 1.32, dz);
      fittingsGrp.add(drumGrp);
      addMesh(drumGrp, `drum_body_${side}_${di}`, new THREE.CylinderGeometry(0.185, 0.185, 0.72, 20), matArmor, [0, 0, 0], [Math.PI / 2, 0, 0]);
      addMesh(drumGrp, `drum_strap_a_${side}_${di}`, new THREE.TorusGeometry(0.19, 0.012, 6, 20), matDarkIron, [0, 0, -0.20]);
      addMesh(drumGrp, `drum_strap_b_${side}_${di}`, new THREE.TorusGeometry(0.19, 0.012, 6, 20), matDarkIron, [0, 0, 0.20]);
      addMesh(drumGrp, `drum_cap_${side}_${di}`, new THREE.CylinderGeometry(0.032, 0.032, 0.035, 10), matDarkIron, [0, 0.19, 0.14]);
    }
  }

  // Right-side hull tool stowage box & wooden unditching log / crowbar
  addMesh(fittingsGrp, 'right_stowage_box', new THREE.BoxGeometry(0.28, 0.22, 1.18), matArmor, [-1.20, 1.21, 0.55]);
  addMesh(fittingsGrp, 'unditching_timber_beam', new THREE.CylinderGeometry(0.075, 0.075, 1.95, 12), matTimber, [1.22, 1.17, 0.55], [Math.PI / 2, 0, 0]);

  // Braided steel tow cable along left fender
  const cableCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.10, 1.12, 2.38),
    new THREE.Vector3(1.36, 1.12, 1.45),
    new THREE.Vector3(1.40, 1.12, 0.10),
    new THREE.Vector3(1.12, 1.12, -0.78),
  ]);
  addMesh(fittingsGrp, 'tow_cable_left', new THREE.TubeGeometry(cableCurve, 28, 0.022, 8, false), matDarkIron);

  // ------------------------------------------------------------------
  // 4. RUNNING GEAR: 6 DISHED ROAD WHEELS + 3 RETURN ROLLERS + IDLER + SPROCKET
  // ------------------------------------------------------------------
  // Road wheel positions (6 per side): r = 0.275 m, center y = 0.340 m
  const roadWheelZs = [-1.85, -1.11, -0.37, 0.37, 1.11, 1.85];
  const returnRollerZs = [-1.25, 0.0, 1.25];

  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    const xCenter = sign * 1.24;

    // 6 Torsion-Bar Bogie Units
    roadWheelZs.forEach((wz, idx) => {
      const unit = new THREE.Group();
      unit.name = `bogie_unit_${side}_${idx}`;
      unit.position.set(xCenter, 0.34, wz);
      hullGroup.add(unit);

      // Torsion-bar swing arm connecting hull side (sign*0.86) to wheel hub
      addMesh(
        unit,
        `swing_arm_${side}_${idx}`,
        new THREE.BoxGeometry(0.18, 0.095, 0.34),
        matCast,
        [-sign * 0.26, 0.06, -0.14],
        [0.24, 0, 0]
      );
      addMesh(
        unit,
        `torsion_pivot_${side}_${idx}`,
        new THREE.CylinderGeometry(0.075, 0.075, 0.16, 12),
        matCast,
        [-sign * 0.36, 0.10, -0.28],
        [0, 0, Math.PI / 2]
      );

      // Rotating twin all-steel dished road wheel pair (inner + outer wheel discs)
      const wheelGrp = new THREE.Group();
      wheelGrp.name = `wheel_${side}_${idx}`;
      unit.add(wheelGrp);

      for (const wOff of [-0.14, 0.14]) {
        addMesh(wheelGrp, `wheel_rim_${side}_${idx}_${wOff > 0 ? 'o' : 'i'}`, new THREE.CylinderGeometry(0.275, 0.275, 0.11, 24), matWheel, [wOff, 0, 0], [0, 0, Math.PI / 2]);
        addMesh(wheelGrp, `wheel_dish_${side}_${idx}_${wOff > 0 ? 'o' : 'i'}`, new THREE.CylinderGeometry(0.19, 0.24, 0.04, 20), matCast, [wOff + sign * 0.045, 0, 0], [0, 0, Math.PI / 2]);
      }
      // Central hub cap + 6 bolts
      addMesh(wheelGrp, `wheel_hub_${side}_${idx}`, new THREE.CylinderGeometry(0.088, 0.096, 0.38, 16), matCast, [0, 0, 0], [0, 0, Math.PI / 2]);
      for (let hb = 0; hb < 6; hb++) {
        const ha = (hb / 6) * Math.PI * 2;
        addMesh(
          wheelGrp,
          `wheel_bolt_${side}_${idx}_${hb}`,
          new THREE.CylinderGeometry(0.014, 0.014, 0.04, 6),
          matDarkIron,
          [sign * 0.20, Math.sin(ha) * 0.062, Math.cos(ha) * 0.062],
          [0, 0, Math.PI / 2]
        );
      }
    });

    // 3 Upper Return Rollers per side (r = 0.115 m, y = 0.895 m)
    returnRollerZs.forEach((rz, idx) => {
      const rollerGrp = new THREE.Group();
      rollerGrp.name = `return_roller_${side}_${idx}`;
      rollerGrp.position.set(xCenter, 0.895, rz);
      hullGroup.add(rollerGrp);
      addMesh(rollerGrp, `roller_axle_${side}_${idx}`, new THREE.CylinderGeometry(0.05, 0.05, 0.36, 10), matCast, [-sign * 0.16, 0, 0], [0, 0, Math.PI / 2]);
      addMesh(rollerGrp, `roller_drum_${side}_${idx}`, new THREE.CylinderGeometry(0.112, 0.112, 0.24, 16), matWheel, [0, 0, 0], [0, 0, Math.PI / 2]);
    });

    // Raised Front Tension Idler Wheel (z = +2.86, y = 0.68, r = 0.31)
    const idlerGrp = new THREE.Group();
    idlerGrp.name = `idler_${side}`;
    idlerGrp.position.set(xCenter, 0.68, 2.86);
    hullGroup.add(idlerGrp);
    addMesh(idlerGrp, `idler_outer_${side}`, new THREE.CylinderGeometry(0.31, 0.31, 0.32, 24), matWheel, [0, 0, 0], [0, 0, Math.PI / 2]);
    addMesh(idlerGrp, `idler_hub_${side}`, new THREE.CylinderGeometry(0.11, 0.12, 0.38, 14), matCast, [0, 0, 0], [0, 0, Math.PI / 2]);
    for (let ir = 0; ir < 6; ir++) {
      const ia = (ir / 6) * Math.PI * 2;
      addMesh(idlerGrp, `idler_rib_${side}_${ir}`, new THREE.BoxGeometry(0.03, 0.045, 0.18), matCast, [sign * 0.165, Math.sin(ia) * 0.19, Math.cos(ia) * 0.19], [-ia, 0, 0]);
    }

    // Rear Toothed Drive Sprocket (z = -2.86, y = 0.68, r = 0.32)
    const sprocketGrp = new THREE.Group();
    sprocketGrp.name = `sprocket_${side}`;
    sprocketGrp.position.set(xCenter, 0.68, -2.86);
    hullGroup.add(sprocketGrp);
    addMesh(sprocketGrp, `sprocket_drum_${side}`, new THREE.CylinderGeometry(0.28, 0.28, 0.38, 22), matDarkIron, [0, 0, 0], [0, 0, Math.PI / 2]);
    addMesh(sprocketGrp, `sprocket_final_drive_${side}`, new THREE.CylinderGeometry(0.17, 0.21, 0.56, 16), matCast, [-sign * 0.12, 0, 0], [0, 0, Math.PI / 2]);
    // 14 drive teeth per outer/inner sprocket ring
    for (const rOff of [-0.21, 0.21]) {
      addMesh(sprocketGrp, `sprocket_ring_${side}_${rOff > 0 ? 'o' : 'i'}`, new THREE.CylinderGeometry(0.315, 0.315, 0.04, 22), matDarkIron, [rOff, 0, 0], [0, 0, Math.PI / 2]);
      for (let ti = 0; ti < 14; ti++) {
        const ta = (ti / 14) * Math.PI * 2;
        addMesh(
          sprocketGrp,
          `sprocket_tooth_${side}_${rOff > 0 ? 'o' : 'i'}_${ti}`,
          new THREE.BoxGeometry(0.038, 0.048, 0.068),
          matDarkIron,
          [rOff, Math.sin(ta) * 0.335, Math.cos(ta) * 0.335],
          [-ta, 0, 0]
        );
      }
    }
  }

  // ------------------------------------------------------------------
  // 5. DETAILED 650mm IS-2 TRACK SHOE MASTER (Instanced along closed path)
  // ------------------------------------------------------------------
  const masterShoe = new THREE.Group();
  masterShoe.name = 'track_shoe_master';
  root.add(masterShoe);
  addMesh(masterShoe, 'shoe_plate', new THREE.BoxGeometry(0.65, 0.036, 0.145), matTrack, [0, 0, 0]);
  addMesh(masterShoe, 'shoe_grouser_front', new THREE.BoxGeometry(0.63, 0.026, 0.026), matTrack, [0, -0.026, 0.042]);
  addMesh(masterShoe, 'shoe_grouser_rear', new THREE.BoxGeometry(0.63, 0.026, 0.026), matTrack, [0, -0.026, -0.042]);
  addMesh(masterShoe, 'shoe_guide_horn', new THREE.BoxGeometry(0.045, 0.092, 0.072), matTrack, [0, 0.056, 0]);
  for (const px of [-0.34, 0.34]) {
    addMesh(masterShoe, `shoe_pin_lug_${px > 0 ? 'L' : 'R'}`, new THREE.CylinderGeometry(0.018, 0.018, 0.16, 8), matDarkIron, [px, 0, 0], [Math.PI / 2, 0, 0]);
  }

  // ------------------------------------------------------------------
  // 6. MASSIVE PEAR-SHAPED CAST TURRET, CUPOLA, DShK & 122mm D-25T GUN
  // ------------------------------------------------------------------
  const turretRoot = new THREE.Group();
  turretRoot.name = 'turret_root';
  turretRoot.position.set(0, 1.46, 0.32); // Centered forward over fighting compartment ring
  root.add(turretRoot);

  // Sculpted cast turret shell
  const turretShell = addMesh(turretRoot, 'turret_shell', buildIs2CastTurretGeometry(), matCast);
  turretShell.castShadow = true;

  // Cast turret weld seam ridge + rear armoured bustle overhang
  addMesh(turretRoot, 'turret_ring_collar', new THREE.CylinderGeometry(0.95, 0.96, 0.06, 32), matCast, [0, 0.02, 0]);

  // Left/Right turret cheek grab rails & lifting hooks
  for (const [side, sign] of [['L', 1], ['R', -1]]) {
    const railCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sign * 0.90, 0.32, 0.38),
      new THREE.Vector3(sign * 0.96, 0.34, 0.02),
      new THREE.Vector3(sign * 0.92, 0.32, -0.46),
    ]);
    addMesh(turretRoot, `turret_grab_rail_${side}`, new THREE.TubeGeometry(railCurve, 18, 0.018, 8, false), matDarkIron);
    addMesh(turretRoot, `turret_lift_hook_${side}`, new THREE.TorusGeometry(0.045, 0.014, 8, 12), matCast, [sign * 0.72, 0.62, -0.56], [0, Math.PI / 2, 0]);
  }

  // Rear turret 7.62 mm DT machine gun ball mount
  const rearMgGrp = new THREE.Group();
  rearMgGrp.name = 'turret_rear_dt_mg';
  rearMgGrp.position.set(0, 0.36, -1.12);
  turretRoot.add(rearMgGrp);
  addMesh(rearMgGrp, 'rear_mg_ball', new THREE.SphereGeometry(0.11, 14, 10), matCast);
  addMesh(rearMgGrp, 'rear_mg_barrel', new THREE.CylinderGeometry(0.018, 0.024, 0.42, 10), matDarkIron, [0, 0, -0.22], [Math.PI / 2, 0, 0]);

  // Commander's raised cupola (left roof) with 6 vision slits + split hatch
  const cupolaGrp = new THREE.Group();
  cupolaGrp.name = 'turret_cupola_hatches';
  cupolaGrp.position.set(0.36, 0.72, -0.26);
  turretRoot.add(cupolaGrp);
  addMesh(cupolaGrp, 'cupola_drum', new THREE.CylinderGeometry(0.30, 0.33, 0.22, 22), matCast, [0, 0.10, 0]);
  addMesh(cupolaGrp, 'cupola_roof_ring', new THREE.CylinderGeometry(0.28, 0.30, 0.045, 22), matCast, [0, 0.22, 0]);
  addMesh(cupolaGrp, 'cupola_hatch_lid', new THREE.CylinderGeometry(0.22, 0.22, 0.032, 20), matArmor, [0, 0.245, 0]);
  for (let vs = 0; vs < 6; vs++) {
    const va = (vs / 6) * Math.PI * 2;
    addMesh(
      cupolaGrp,
      `cupola_vision_slit_${vs}`,
      new THREE.BoxGeometry(0.11, 0.036, 0.03),
      matLens,
      [Math.sin(va) * 0.305, 0.13, Math.cos(va) * 0.305],
      [0, va, 0]
    );
  }

  // Loader's circular hatch (right roof) + twin mushroom ventilators + whip aerial
  addMesh(turretRoot, 'loader_hatch_ring', new THREE.CylinderGeometry(0.23, 0.25, 0.05, 20), matCast, [-0.36, 0.74, -0.20]);
  addMesh(turretRoot, 'loader_hatch_lid', new THREE.CylinderGeometry(0.20, 0.20, 0.032, 18), matArmor, [-0.36, 0.77, -0.20]);
  for (const [vx, vz] of [[0.14, 0.36], [-0.18, -0.62]]) {
    addMesh(turretRoot, `ventilator_dome_${vx > 0 ? 'F' : 'R'}`, new THREE.SphereGeometry(0.10, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), matCast, [vx, 0.73, vz]);
  }
  addMesh(turretRoot, 'whip_antenna', new THREE.CylinderGeometry(0.008, 0.018, 1.45, 8), matDarkIron, [0.76, 1.15, -0.52]);

  // 12.7 mm DShK AA heavy machine gun on rear cupola pintle ring
  const dshkGrp = new THREE.Group();
  dshkGrp.name = 'dshk_aa_mount';
  dshkGrp.position.set(0.02, 0.96, -0.58);
  turretRoot.add(dshkGrp);
  addMesh(dshkGrp, 'dshk_pintle_post', new THREE.CylinderGeometry(0.026, 0.034, 0.22, 10), matDarkIron, [0, -0.08, 0]);
  addMesh(dshkGrp, 'dshk_receiver', new THREE.BoxGeometry(0.09, 0.11, 0.42), matDarkIron, [0, 0.04, 0]);
  addMesh(dshkGrp, 'dshk_ammo_box', new THREE.BoxGeometry(0.14, 0.14, 0.18), matArmor, [0.11, 0.02, 0.04]);
  addMesh(dshkGrp, 'dshk_finned_barrel', new THREE.CylinderGeometry(0.018, 0.022, 0.88, 12), matDarkIron, [0, 0.055, 0.62], [Math.PI / 2, 0, 0]);
  addMesh(dshkGrp, 'dshk_muzzle_brake', new THREE.BoxGeometry(0.042, 0.048, 0.09), matDarkIron, [0, 0.055, 1.07]);

  // ------------------------------------------------------------------
  // 7. MANTLET & 122 mm D-25T L/43 GUN + DOUBLE-BAFFLE MUZZLE BRAKE
  // ------------------------------------------------------------------
  const mantletRoot = new THREE.Group();
  mantletRoot.name = 'mantlet_root';
  mantletRoot.position.set(0, 0.36, 0.94);
  turretRoot.add(mantletRoot);

  // Wide curved cast gun mantlet housing recoil cradle & coaxial DT MG
  const mantletMain = addMesh(mantletRoot, 'gun_mantlet', new THREE.CylinderGeometry(0.28, 0.28, 0.84, 20), matCast, [0, 0, 0.06], [0, 0, Math.PI / 2]);
  mantletMain.scale.set(1.0, 1.0, 0.82);
  addMesh(mantletRoot, 'mantlet_face_plate', new THREE.BoxGeometry(0.76, 0.38, 0.24), matCast, [0, 0, 0.14]);
  addMesh(mantletRoot, 'coax_mg_barrel', new THREE.CylinderGeometry(0.018, 0.022, 0.38, 10), matDarkIron, [-0.26, 0.02, 0.30], [Math.PI / 2, 0, 0]);

  // 122 mm D-25T L/43 Stepped Barrel (extending to z_world ≈ 0.32 + 0.94 + 3.22 = +4.48 m)
  addMesh(mantletRoot, 'gun_122_recoil_sleeve', new THREE.CylinderGeometry(0.145, 0.165, 0.72, 20), matBarrel, [0, 0, 0.50], [Math.PI / 2, 0, 0]);
  addMesh(mantletRoot, 'gun_122_step_collar', new THREE.CylinderGeometry(0.118, 0.132, 0.18, 20), matBarrel, [0, 0, 0.92], [Math.PI / 2, 0, 0]);
  addMesh(mantletRoot, 'gun_122_main_tube', new THREE.CylinderGeometry(0.088, 0.106, 2.02, 24), matBarrel, [0, 0, 1.98], [Math.PI / 2, 0, 0]);

  // Iconic IS-2 Double-Baffle T-Shaped Muzzle Brake
  const brakeGrp = new THREE.Group();
  brakeGrp.name = 'gun_122_muzzle_brake';
  brakeGrp.position.set(0, 0, 3.12);
  mantletRoot.add(brakeGrp);
  addMesh(brakeGrp, 'brake_collar', new THREE.CylinderGeometry(0.108, 0.102, 0.10, 20), matBarrel, [0, 0, -0.14], [Math.PI / 2, 0, 0]);
  addMesh(brakeGrp, 'brake_body', new THREE.BoxGeometry(0.29, 0.21, 0.34), matBarrel, [0, 0, 0.06]);
  for (const bz of [-0.02, 0.13]) {
    for (const bx of [-0.148, 0.148]) {
      addMesh(brakeGrp, `brake_baffle_slot_${bx > 0 ? 'L' : 'R'}_${bz > 0 ? 'F' : 'R'}`, new THREE.BoxGeometry(0.03, 0.14, 0.08), matDarkIron, [bx, 0, bz]);
    }
  }
  addMesh(brakeGrp, 'gun_122_bore', new THREE.CylinderGeometry(0.061, 0.061, 0.06, 18), matDarkIron, [0, 0, 0.235], [Math.PI / 2, 0, 0]);

  return root;
}

const scene = new THREE.Scene();
const is2 = buildIs2Model();
scene.add(is2);

// Verify bounding box & mesh count before export
scene.updateMatrixWorld(true);
const box = new THREE.Box3().setFromObject(is2);
let meshCount = 0;
is2.traverse((o) => {
  if (o.isMesh) meshCount += 1;
});

const outDir = path.resolve('public/models/tanks');
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, 'is-2.glb');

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
          bboxMin: box.min.toArray().map((v) => Number(v.toFixed(3))),
          bboxMax: box.max.toArray().map((v) => Number(v.toFixed(3))),
          size: box.getSize(new THREE.Vector3()).toArray().map((v) => Number(v.toFixed(3))),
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
