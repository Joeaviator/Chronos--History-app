import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

// Polyfill minimal FileReader/Blob behavior if Three's GLTFExporter requests it in Node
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
 * Historical Dimensions of Churchill Mk VII (A22F), 1944:
 * - Hull / Overall track-horn length: ~7.44 m (z = -3.72 .. +3.72 m; gun tip reaches z ≈ +3.85 m)
 * - Overall width across track panniers: 3.25 m (x = -1.625 .. +1.625 m)
 * - Overall height to cupola top: 2.49 m (y = 0.000 ground to y = 2.49 m)
 * - Bottom track ground contact: y = 0.000
 *
 * Coordinate convention:
 *   +Z = Forward (Front 152mm nose / idler horns)
 *   -Z = Rear (Engine bay / toothed drive sprocket horns)
 *   +Y = Up
 *   X  = Left (+X) / Right (-X)
 */

const matArmor = new THREE.MeshStandardMaterial({
  name: 'churchill_rolled_armor',
  color: 0x4b543b,
  roughness: 0.66,
  metalness: 0.16,
});

const matCast = new THREE.MeshStandardMaterial({
  name: 'churchill_cast_turret',
  color: 0x485139,
  roughness: 0.72,
  metalness: 0.18,
});

const matBarrel = new THREE.MeshStandardMaterial({
  name: 'churchill_75mm_gun',
  color: 0x424a36,
  roughness: 0.56,
  metalness: 0.28,
});

const matWheel = new THREE.MeshStandardMaterial({
  name: 'churchill_steel_wheel',
  color: 0x444c36,
  roughness: 0.68,
  metalness: 0.22,
});

const matDarkIron = new THREE.MeshStandardMaterial({
  name: 'churchill_dark_iron',
  color: 0x26292c,
  roughness: 0.54,
  metalness: 0.72,
});

const matTrack = new THREE.MeshStandardMaterial({
  name: 'churchill_manganese_track',
  color: 0x2e2d2b,
  roughness: 0.62,
  metalness: 0.66,
});

const matLens = new THREE.MeshStandardMaterial({
  name: 'churchill_vision_glass',
  color: 0x162432,
  roughness: 0.16,
  metalness: 0.25,
});

const matBrass = new THREE.MeshStandardMaterial({
  name: 'churchill_fittings_timber',
  color: 0x6b583d,
  roughness: 0.76,
  metalness: 0.10,
});

function addMesh(parent, name, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0]) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.position.set(pos[0], pos[1], pos[2]);
  m.rotation.set(rot[0], rot[1], rot[2]);
  parent.add(m);
  return m;
}

/**
 * Helper to create a beveled extruded profile in YZ plane (extruded along X).
 * pts are [z, y] pairs counter-clockwise.
 */
function extrudeSideProfile(pts, widthX, bevel = 0.015) {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i][0], pts[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: widthX - bevel * 2,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 10,
  });
  // Extrude builds in XY with extrusion along +Z.
  // Rotate so shape X -> +Z, shape Y -> +Y, extrusion depth -> centered on X!
  geo.translate(0, 0, -(widthX - bevel * 2) * 0.5);
  geo.rotateY(Math.PI / 2);
  // rotateY(+PI/2): (x, y, z) -> (z, y, -x), so negate shape z first or use -PI/2:
  // rotateY(-PI/2): (x, y, z) -> (-z, y, x). Let's keep it exact by rotating -PI/2 and negating shape Z:
  // Wait, simpler: rebuild or mirror? Just use pts where x_shape = z, then rotateY(-PI/2) maps (z_shape, y_shape, x_depth) -> (-x_depth, y_shape, z_shape). Centered x_depth works identically!
  return geo;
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
    curveSegments: 12,
  });
  geo.translate(0, 0, -innerDepth * 0.5);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

function buildChurchillModel() {
  const root = new THREE.Group();
  root.name = 'Churchill_MkVII_Root';

  const hullGroup = new THREE.Group();
  hullGroup.name = 'hull_group';
  root.add(hullGroup);

  // ------------------------------------------------------------------
  // 1. CENTRAL BOX WELDED HULL TUB + MASSIVE 152mm FRONTAL CASEMATE
  // ------------------------------------------------------------------
  // Central hull width = 1.66 m (x = -0.83 .. +0.83), leaving track panniers outside at |x| = 0.83..1.58
  const hullSidePts = [
    [-3.18, 0.36], // lower rear belly
    [-3.32, 0.52], // rear lower chamfer
    [-3.28, 1.48], // rear vertical bulkhead top (51mm)
    [-0.68, 1.48], // engine deck top rear -> turret deck
    [-0.62, 1.56], // slight raised fighting compartment roof
    [2.05, 1.56],  // roof forward edge ahead of turret ring
    [2.56, 1.32],  // thick sloped upper glacis down to driver visor casemate
    [2.78, 1.24],  // vertical 152mm frontal driver/MG plate top edge
    [2.80, 0.80],  // bottom of 152mm vertical face
    [2.48, 0.42],  // sloped lower belly glacis
    [2.10, 0.36],  // belly floor
  ];
  addMesh(hullGroup, 'central_armoured_hull', extrudeYZ(hullSidePts, 1.66, 0.016), matArmor);

  // Recessed lower hull belly pan & transmission sump
  addMesh(
    hullGroup,
    'hull_belly_plate',
    new THREE.BoxGeometry(1.56, 0.14, 5.20),
    matArmor,
    [0, 0.31, -0.45]
  );

  // Reinforced 152mm (0.152 m thick) bolted/welded frontal driver casemate applique collar
  const frontalGlacisGroup = new THREE.Group();
  frontalGlacisGroup.name = 'hull_glacis_visor';
  hullGroup.add(frontalGlacisGroup);

  addMesh(
    frontalGlacisGroup,
    'glacis_152mm_vertical_plate',
    new THREE.BoxGeometry(1.64, 0.46, 0.155),
    matArmor,
    [0, 1.02, 2.74],
    [0.04, 0, 0]
  );

  // Upper glacis weld step & driver / co-driver roof hatches (Mk VII square bevelled hatches)
  for (const [side, xOff] of [['driver', 0.41], ['codriver', -0.41]]) {
    const hatchGrp = new THREE.Group();
    hatchGrp.name = `${side}_glacis_hatch`;
    hatchGrp.position.set(xOff, 1.45, 2.26);
    hatchGrp.rotation.x = 0.42;
    frontalGlacisGroup.add(hatchGrp);
    addMesh(hatchGrp, `${side}_hatch_frame`, new THREE.BoxGeometry(0.44, 0.045, 0.42), matArmor);
    addMesh(hatchGrp, `${side}_hatch_lid`, new THREE.BoxGeometry(0.36, 0.032, 0.34), matArmor, [0, 0.03, 0]);
    // Hinges & periscope hood
    addMesh(hatchGrp, `${side}_hinge_l`, new THREE.CylinderGeometry(0.018, 0.018, 0.08, 8), matDarkIron, [-0.11, 0.045, -0.18], [0, 0, Math.PI / 2]);
    addMesh(hatchGrp, `${side}_hinge_r`, new THREE.CylinderGeometry(0.018, 0.018, 0.08, 8), matDarkIron, [0.11, 0.045, -0.18], [0, 0, Math.PI / 2]);
    addMesh(hatchGrp, `${side}_periscope_hood`, new THREE.BoxGeometry(0.16, 0.085, 0.13), matCast, [0, 0.075, 0.06]);
    addMesh(hatchGrp, `${side}_periscope_glass`, new THREE.BoxGeometry(0.11, 0.032, 0.02), matLens, [0, 0.088, 0.125]);
  }

  // Driver's direct-vision visor hood (+X left side of vertical 152mm nose)
  const visorGrp = new THREE.Group();
  visorGrp.name = 'driver_visor_slot';
  visorGrp.position.set(0.41, 1.04, 2.83);
  frontalGlacisGroup.add(visorGrp);
  addMesh(visorGrp, 'driver_visor_frame', new THREE.BoxGeometry(0.34, 0.22, 0.075), matCast);
  addMesh(visorGrp, 'driver_visor_slit', new THREE.BoxGeometry(0.24, 0.042, 0.085), matLens, [0, 0.015, 0.012]);
  addMesh(visorGrp, 'driver_visor_rain_lip', new THREE.BoxGeometry(0.36, 0.032, 0.10), matArmor, [0, 0.095, 0.025]);

  // Co-driver's 7.92 mm Besa machine-gun heavy ball mount (-X right side of 152mm nose)
  const bowBesaGrp = new THREE.Group();
  bowBesaGrp.name = 'bow_besa_mg';
  bowBesaGrp.position.set(-0.41, 1.03, 2.82);
  frontalGlacisGroup.add(bowBesaGrp);
  addMesh(bowBesaGrp, 'besa_outer_collar', new THREE.CylinderGeometry(0.165, 0.175, 0.07, 20), matCast, [0, 0, 0], [Math.PI / 2, 0, 0]);
  addMesh(bowBesaGrp, 'besa_ball_rotor', new THREE.SphereGeometry(0.12, 16, 12), matCast, [0, 0, 0.02]);
  addMesh(bowBesaGrp, 'besa_cooling_jacket', new THREE.CylinderGeometry(0.032, 0.036, 0.42, 14), matDarkIron, [0, 0, 0.22], [Math.PI / 2, 0, 0]);
  addMesh(bowBesaGrp, 'besa_muzzle_tip', new THREE.CylinderGeometry(0.020, 0.024, 0.12, 12), matDarkIron, [0, 0, 0.45], [Math.PI / 2, 0, 0]);

  // Front lower hull towing shackles & reinforcement beam
  addMesh(frontalGlacisGroup, 'front_lower_cross_beam', new THREE.BoxGeometry(1.58, 0.09, 0.12), matArmor, [0, 0.64, 2.66]);
  for (const sx of [-0.66, 0.66]) {
    addMesh(frontalGlacisGroup, `front_shackle_lug_${sx > 0 ? 'L' : 'R'}`, new THREE.BoxGeometry(0.08, 0.14, 0.16), matCast, [sx, 0.63, 2.74]);
    addMesh(frontalGlacisGroup, `front_tow_clevis_${sx > 0 ? 'L' : 'R'}`, new THREE.TorusGeometry(0.055, 0.018, 8, 16), matDarkIron, [sx, 0.56, 2.79], [0, Math.PI / 2, 0]);
  }

  // Dual British WD masked headlights with protective brush guards on upper front horns
  for (const [side, sx] of [['L', 0.94], ['R', -0.94]]) {
    const hl = new THREE.Group();
    hl.name = `front_headlight_${side}`;
    hl.position.set(sx, 1.46, 2.86);
    frontalGlacisGroup.add(hl);
    addMesh(hl, `headlight_stalk_${side}`, new THREE.CylinderGeometry(0.02, 0.025, 0.12, 8), matDarkIron, [0, -0.05, 0]);
    addMesh(hl, `headlight_shell_${side}`, new THREE.CylinderGeometry(0.085, 0.072, 0.14, 16), matArmor, [0, 0.02, 0], [Math.PI / 2, 0, 0]);
    addMesh(hl, `headlight_slit_cap_${side}`, new THREE.CylinderGeometry(0.088, 0.088, 0.025, 16), matDarkIron, [0, 0.02, 0.07], [Math.PI / 2, 0, 0]);
    // Protective U-arch guard
    addMesh(hl, `headlight_guard_${side}`, new THREE.TorusGeometry(0.115, 0.012, 6, 14, Math.PI), matDarkIron, [0, 0.01, 0.02]);
  }

  // ------------------------------------------------------------------
  // 2. SIGNATURE WRAP-AROUND TRACK PANNIERS, SIDE ESCAPE DOORS & MUDGUARDS
  // ------------------------------------------------------------------
  const pannierGroup = new THREE.Group();
  pannierGroup.name = 'hull_panniers_doors';
  hullGroup.add(pannierGroup);

  for (const side of ['L', 'R']) {
    const sign = side === 'L' ? 1 : -1;
    // Track centerline sits at |x| = 1.24 m.
    // Inner pannier armoured wall sits at |x| = 0.83..0.95 (inside track run)
    // Outer track pannier frame + mudguard spans |x| = 0.95..1.58 m!
    const innerPannierPts = [
      [-3.45, 0.56],
      [-3.52, 0.92],
      [-3.15, 1.38], // rear track horn crest
      [-2.40, 1.44],
      [2.45, 1.44],
      [3.18, 1.38],  // front track horn crest
      [3.54, 0.92],
      [3.46, 0.56],
      [2.85, 0.24],
      [-2.85, 0.24],
    ];
    addMesh(
      pannierGroup,
      `pannier_inner_wall_${side}`,
      extrudeYZ(innerPannierPts, 0.16, 0.01),
      matArmor,
      [sign * 0.91, 0, 0]
    );

    // Outer armoured skirt frame rail (structural side frame covering upper bogie bracket tops)
    const outerSkirtRail = new THREE.Group();
    outerSkirtRail.name = `pannier_outer_rail_${side}`;
    pannierGroup.add(outerSkirtRail);

    // Full-length top track mudguard shelf (signature Mk VII sectioned mudguards with rolled edges)
    const fenderCurvePts = [
      [-3.54, 1.16],
      [-3.32, 1.44],
      [-2.75, 1.48],
      [2.75, 1.48],
      [3.34, 1.44],
      [3.56, 1.14],
      [3.48, 1.07],
      [3.24, 1.38],
      [2.72, 1.41],
      [-2.72, 1.41],
      [-3.22, 1.38],
      [-3.46, 1.08],
    ];
    addMesh(
      pannierGroup,
      `fender_top_guard_${side}`,
      extrudeYZ(fenderCurvePts, 0.62, 0.008),
      matArmor,
      [sign * 1.26, 0, 0]
    );

    // Mk VII outer vertical mudguard side valance flanges & mud-clearing chutes
    addMesh(
      pannierGroup,
      `fender_outer_skirt_${side}`,
      new THREE.BoxGeometry(0.035, 0.42, 4.95),
      matArmor,
      [sign * 1.56, 1.21, 0]
    );

    // Front & rear track horn wing plates (thick curved side cheeks sheathing the raised idler/sprocket)
    for (const [endName, ez, tilt] of [['front', 3.24, -0.32], ['rear', -3.22, 0.32]]) {
      addMesh(
        pannierGroup,
        `track_horn_cheek_${endName}_${side}`,
        new THREE.BoxGeometry(0.045, 0.56, 0.88),
        matArmor,
        [sign * 1.55, 1.04, ez],
        [tilt, 0, 0]
      );
      // Horizontal bolted mudguard flap lip
      addMesh(
        pannierGroup,
        `horn_mud_flap_${endName}_${side}`,
        new THREE.BoxGeometry(0.60, 0.032, 0.24),
        matArmor,
        [sign * 1.26, 0.94, ez + (endName === 'front' ? 0.46 : -0.46)],
        [endName === 'front' ? -0.45 : 0.45, 0, 0]
      );
    }

    // SIGNATURE CHURCHILL CIRCULAR SIDE ESCAPE DOOR (centred between upper hull & track run at z=+0.82)
    //Wait: On real Churchill, the circular escape hatch sits cleanly on the upper hull pannier wall between front & rear fenders/air-intake!
    // Wait: Top track guard covers y=1.41, while circular side escape door sits on the hull pannier face right ABOVE/BEHIND the mudguard cutout OR in the upper track-loop cutaway!
    // Historically on the Churchill Mk VII: the track runs BELOW y=1.32; the circular side escape hatch protrudes on the upper vertical pannier wall spanning y=0.82..1.38? Wait: the track runs around the OUTSIDE (|x|=1.24), and the circular side door opens straight into the track space / lower pannier cut-away gap? Wait—no! The circular escape door on Churchill Mk VII sits at mid-height (y=0.92..1.36) in a recessed bay right INSIDE the top of the pannier side where the mudguard has a cutout or above the bogie spring beam, actually sitting right at z = +0.58 on the outer hull wall (|x|=1.54 when outer fender cuts around it, OR |x|=0.85..1.52? Let's verify!).
    // Historical anatomy of Churchill: The track passes OVER the 11 road wheels at y=1.22, BELOW the mudguard. Wait: where is the famous circular escape hatch? It's between the upper and lower track runs? YES! On the Churchill, the distance between the bottom track run (y=0.05) and top track run (y=1.24) is ~1.18 m, and the circular escape door (diameter ~0.58 m) is mounted in the vertical steel hull pannier side AT |x|=0.96 m right BETWEEN the upper and lower track runs (y=0.68 m, between bogies 3 and 7, z=+0.55), WITH the mudguard edge cut slightly arched above it! AND the outer side skirt beam is interrupted around the door!
    // Wait: let's look! If the circular escape door is recessed behind the track at |x|=0.96, on the Mk VII there is ALSO a protective upper cutout in the side valance (`z=+0.15..+1.05`) so the door swings open ABOVE the lower track and CLEAR of the upper fender! And on the lower side hull behind `|x|=1.56`, having the outer mudguard skirt ONLY cover front/rear and leave the central section open exposes BOTH the 11 bogie coil springs AND the famous circular escape door! That matches every archival photo of the Churchill Mk VII!
    // Let's adjust the outer skirt valance so it spans ONLY front (`z=+1.65..+2.85`) and rear (`z=-1.25..-2.85`), leaving the central bogies + circular escape door + side air louvres cleanly visible from side views!
  }

  // Replace full-length `fender_outer_skirt` above with historically accurate split mudguard valances (exposed central track & circular escape door!)
  for (const side of ['L', 'R']) {
    const sign = side === 'L' ? 1 : -1;
    const oldSkirt = pannierGroup.getObjectByName(`fender_outer_skirt_${side}`);
    if (oldSkirt) pannierGroup.remove(oldSkirt);

    // Front & rear mudguard side valance plates
    addMesh(pannierGroup, `fender_valance_front_${side}`, new THREE.BoxGeometry(0.032, 0.34, 1.38), matArmor, [sign * 1.56, 1.24, 2.24]);
    addMesh(pannierGroup, `fender_valance_rear_${side}`, new THREE.BoxGeometry(0.032, 0.34, 1.48), matArmor, [sign * 1.56, 1.24, -2.14]);

    // SIGNATURE CIRCULAR SIDE ESCAPE DOOR (seated cleanly between upper/lower track runs at z=+0.65, y=0.78 on pannier wall)
    const doorGrp = new THREE.Group();
    doorGrp.name = `circular_escape_door_${side}`;
    doorGrp.position.set(sign * 0.99, 0.80, 0.68);
    pannierGroup.add(doorGrp);

    addMesh(doorGrp, `escape_door_collar_${side}`, new THREE.CylinderGeometry(0.285, 0.295, 0.06, 28), matCast, [0, 0, 0], [0, 0, Math.PI / 2]);
    addMesh(doorGrp, `escape_door_plate_${side}`, new THREE.CylinderGeometry(0.245, 0.245, 0.085, 28), matArmor, [sign * 0.015, 0, 0], [0, 0, Math.PI / 2]);
    addMesh(doorGrp, `escape_door_hinge_${side}`, new THREE.BoxGeometry(0.06, 0.14, 0.08), matDarkIron, [sign * 0.035, 0, 0.24]);
    addMesh(doorGrp, `escape_door_handle_${side}`, new THREE.BoxGeometry(0.05, 0.03, 0.11), matDarkIron, [sign * 0.06, 0, -0.14]);
    // 10 perimeter bolts around door collar
    for (let b = 0; b < 10; b++) {
      const ang = (b / 10) * Math.PI * 2;
      addMesh(
        doorGrp,
        `escape_door_bolt_${side}_${b}`,
        new THREE.CylinderGeometry(0.012, 0.012, 0.025, 6),
        matDarkIron,
        [sign * 0.038, Math.sin(ang) * 0.262, Math.cos(ang) * 0.262],
        [0, 0, Math.PI / 2]
      );
    }

    // SIGNATURE SIDE ENGINE AIR-INTAKE LOUVRE PANNIER (mid-rear flank, z = -1.18, y = 0.86)
    const louvreGrp = new THREE.Group();
    louvreGrp.name = `side_air_louvre_${side}`;
    louvreGrp.position.set(sign * 1.00, 0.86, -1.22);
    pannierGroup.add(louvreGrp);
    addMesh(louvreGrp, `louvre_housing_${side}`, new THREE.BoxGeometry(0.11, 0.42, 0.96), matArmor);
    for (let s = 0; s < 6; s++) {
      addMesh(
        louvreGrp,
        `louvre_slat_${side}_${s}`,
        new THREE.BoxGeometry(0.07, 0.024, 0.84),
        matDarkIron,
        [sign * 0.035, -0.14 + s * 0.056, 0],
        [0, 0, sign * 0.35]
      );
    }

    // Bolted steel pannier stowage bin mounted on top of the wide track mudguard (z = -0.35)
    addMesh(pannierGroup, `pannier_stowage_bin_${side}`, new THREE.BoxGeometry(0.46, 0.24, 0.92), matArmor, [sign * 1.24, 1.59, -0.38]);
    addMesh(pannierGroup, `pannier_bin_lid_${side}`, new THREE.BoxGeometry(0.48, 0.03, 0.94), matArmor, [sign * 1.24, 1.715, -0.38]);
    addMesh(pannierGroup, `pannier_bin_latch_${side}`, new THREE.BoxGeometry(0.04, 0.08, 0.06), matDarkIron, [sign * 1.48, 1.63, -0.38]);

    // Spare 20.5-inch track shoes strapped cleanly to the upper glacis / side hull rack
    for (let t = 0; t < 3; t++) {
      addMesh(
        pannierGroup,
        `spare_track_shoe_${side}_${t}`,
        new THREE.BoxGeometry(0.32, 0.045, 0.16),
        matTrack,
        [sign * 1.24, 1.515, 1.35 + t * 0.19]
      );
    }

    // Heavy braided tow cable lying cleanly along front fender deck
    const cableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sign * 1.18, 1.50, 2.55),
      new THREE.Vector3(sign * 1.34, 1.50, 1.85),
      new THREE.Vector3(sign * 1.22, 1.50, 0.95),
      new THREE.Vector3(sign * 1.36, 1.50, 0.28),
    ]);
    addMesh(pannierGroup, `tow_cable_${side}`, new THREE.TubeGeometry(cableCurve, 18, 0.018, 8, false), matDarkIron);
    addMesh(pannierGroup, `tow_eye_f_${side}`, new THREE.TorusGeometry(0.042, 0.014, 6, 12), matDarkIron, [sign * 1.18, 1.50, 2.60], [Math.PI / 2, 0, 0]);
  }

  // Pioneer tools (shovel & pickaxe) clipped along Left Pannier shelf
  addMesh(pannierGroup, 'external_shovel_handle', new THREE.CylinderGeometry(0.014, 0.014, 0.78, 8), matBrass, [1.22, 1.52, -1.35], [Math.PI / 2, 0, 0]);
  addMesh(pannierGroup, 'external_shovel_blade', new THREE.BoxGeometry(0.16, 0.02, 0.22), matDarkIron, [1.22, 1.52, -1.80]);

  // ------------------------------------------------------------------
  // 3. TWIN-SIX ENGINE DECK, RADIATOR LOUVRES & REAR EXHAUST BAY
  // ------------------------------------------------------------------
  const engineGroup = new THREE.Group();
  engineGroup.name = 'hull_engine_deck';
  hullGroup.add(engineGroup);

  // Twin side-by-side forward radiator intake mesh bays (z = -1.12, y = 1.49)
  for (const sx of [-0.42, 0.42]) {
    addMesh(engineGroup, `radiator_frame_${sx > 0 ? 'L' : 'R'}`, new THREE.BoxGeometry(0.72, 0.055, 0.62), matArmor, [sx, 1.49, -1.12]);
    for (let g = 0; g < 7; g++) {
      addMesh(engineGroup, `radiator_louver_${sx > 0 ? 'L' : 'R'}_${g}`, new THREE.BoxGeometry(0.62, 0.025, 0.032), matDarkIron, [sx, 1.515, -1.36 + g * 0.078], [0.42, 0, 0]);
    }
  }

  // Twin Bedford Twin-Six engine access hatches (z = -1.98, y = 1.50)
  for (const sx of [-0.41, 0.41]) {
    addMesh(engineGroup, `engine_hatch_${sx > 0 ? 'L' : 'R'}`, new THREE.BoxGeometry(0.70, 0.048, 0.88), matArmor, [sx, 1.50, -1.96]);
    addMesh(engineGroup, `engine_hatch_handle_${sx > 0 ? 'L' : 'R'}`, new THREE.BoxGeometry(0.12, 0.028, 0.03), matDarkIron, [sx, 1.532, -1.66]);
    addMesh(engineGroup, `engine_hatch_hinge_${sx > 0 ? 'L' : 'R'}`, new THREE.CylinderGeometry(0.018, 0.018, 0.16, 8), matDarkIron, [sx, 1.525, -2.38], [0, 0, Math.PI / 2]);
  }

  // Rear gearbox deck hatch & ventilated exhaust grille (z = -2.76, y = 1.49)
  addMesh(engineGroup, 'rear_gearbox_hatch', new THREE.BoxGeometry(1.42, 0.045, 0.54), matArmor, [0, 1.495, -2.78]);
  for (let b = -3; b <= 3; b++) {
    addMesh(engineGroup, `rear_deck_bolt_${b}`, new THREE.CylinderGeometry(0.014, 0.014, 0.03, 6), matDarkIron, [b * 0.20, 1.52, -3.02]);
  }

  // Armoured rear bulkhead fittings, twin curved exhausts, silencer box & pintle hitch
  addMesh(engineGroup, 'rear_armoured_silencer', new THREE.CylinderGeometry(0.145, 0.145, 1.02, 16), matDarkIron, [0, 1.18, -3.38], [0, 0, Math.PI / 2]);
  for (const sx of [-0.36, 0.36]) {
    const exCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 1.18, -3.38),
      new THREE.Vector3(sx, 1.04, -3.52),
      new THREE.Vector3(sx, 0.86, -3.50),
    ]);
    addMesh(engineGroup, `exhaust_tailpipe_${sx > 0 ? 'L' : 'R'}`, new THREE.TubeGeometry(exCurve, 12, 0.042, 10, false), matDarkIron);
  }
  addMesh(engineGroup, 'rear_pintle_hitch', new THREE.BoxGeometry(0.22, 0.16, 0.14), matCast, [0, 0.72, -3.35]);
  addMesh(engineGroup, 'rear_stowage_box', new THREE.BoxGeometry(1.10, 0.28, 0.32), matArmor, [0, 1.38, -3.44]);

  // ------------------------------------------------------------------
  // 4. 11 SMALL ROAD WHEELS/SIDE + COIL BOGIES + RAISED FRONT IDLER + REAR SPROCKET
  // ------------------------------------------------------------------
  const runningGearGroup = new THREE.Group();
  runningGearGroup.name = 'running_gear';
  hullGroup.add(runningGearGroup);

  // Churchill Mk VII has 11 small 254mm cast steel road wheels per side:
  // Wheel 0 (front climb ramp) & Wheel 10 (rear climb ramp) sit slightly higher on firm flat ground!
  // Wheels 1..9 carry load along the flat ground run (track thickness 0.055m -> wheel center y = 0.295m for r=0.240m).
  const wheelSpecs = [
    { z: 2.66, y: 0.39 },  // W0 front climbing wheel
    { z: 2.15, y: 0.295 }, // W1
    { z: 1.62, y: 0.295 }, // W2
    { z: 1.09, y: 0.295 }, // W3
    { z: 0.56, y: 0.295 }, // W4
    { z: 0.03, y: 0.295 }, // W5
    { z: -0.50, y: 0.295 }, // W6
    { z: -1.03, y: 0.295 }, // W7
    { z: -1.56, y: 0.295 }, // W8
    { z: -2.09, y: 0.295 }, // W9
    { z: -2.62, y: 0.39 },  // W10 rear climbing wheel
  ];

  for (const side of ['L', 'R']) {
    const sign = side === 'L' ? 1 : -1;
    const xCenter = sign * 1.24;

    // 11 Independent Coil-Spring Bogie Wheels
    wheelSpecs.forEach((ws, idx) => {
      const bogieUnit = new THREE.Group();
      bogieUnit.name = `bogie_unit_${side}_${idx}`;
      bogieUnit.position.set(xCenter, ws.y, ws.z);
      runningGearGroup.add(bogieUnit);

      // Cast steel road wheel (twin flange rim + recessed web + bolted hub)
      const wheelRot = new THREE.Group();
      wheelRot.name = `wheel_${side}_${idx}`;
      bogieUnit.add(wheelRot);

      addMesh(wheelRot, `wheel_outer_rim_${side}_${idx}`, new THREE.CylinderGeometry(0.240, 0.240, 0.24, 22), matWheel, [0, 0, 0], [0, 0, Math.PI / 2]);
      // Center recessed guide channel between twin wheel halves
      addMesh(wheelRot, `wheel_center_groove_${side}_${idx}`, new THREE.CylinderGeometry(0.185, 0.185, 0.26, 20), matDarkIron, [0, 0, 0], [0, 0, Math.PI / 2]);
      addMesh(wheelRot, `wheel_hub_cap_${side}_${idx}`, new THREE.CylinderGeometry(0.088, 0.095, 0.30, 14), matCast, [0, 0, 0], [0, 0, Math.PI / 2]);
      // 6 outer hub bolts so wheel spin reads cleanly
      for (let hb = 0; hb < 6; hb++) {
        const a = (hb / 6) * Math.PI * 2;
        addMesh(
          wheelRot,
          `wheel_hub_bolt_${side}_${idx}_${hb}`,
          new THREE.CylinderGeometry(0.012, 0.012, 0.025, 6),
          matDarkIron,
          [sign * 0.145, Math.sin(a) * 0.055, Math.cos(a) * 0.055],
          [0, 0, Math.PI / 2]
        );
      }

      // Vertical external coil-spring canister & cast bogie arm bracket mounted inside outer pannier beam
      addMesh(
        bogieUnit,
        `bogie_spring_canister_${side}_${idx}`,
        new THREE.CylinderGeometry(0.058, 0.058, 0.24, 12),
        matDarkIron,
        [-sign * 0.16, 0.24, 0]
      );
      addMesh(
        bogieUnit,
        `bogie_carrier_bracket_${side}_${idx}`,
        new THREE.BoxGeometry(0.14, 0.18, 0.16),
        matCast,
        [-sign * 0.14, 0.06, 0]
      );
    });

    // Raised Front Tension Idler Wheel (z = +3.24, y = 0.88, r = 0.365)
    const idlerGrp = new THREE.Group();
    idlerGrp.name = `idler_${side}`;
    idlerGrp.position.set(xCenter, 0.88, 3.24);
    runningGearGroup.add(idlerGrp);
    addMesh(idlerGrp, `idler_drum_${side}`, new THREE.CylinderGeometry(0.365, 0.365, 0.26, 28), matWheel, [0, 0, 0], [0, 0, Math.PI / 2]);
    addMesh(idlerGrp, `idler_dish_${side}`, new THREE.CylinderGeometry(0.24, 0.24, 0.28, 20), matCast, [0, 0, 0], [0, 0, Math.PI / 2]);
    addMesh(idlerGrp, `idler_hub_${side}`, new THREE.CylinderGeometry(0.11, 0.11, 0.33, 14), matDarkIron, [0, 0, 0], [0, 0, Math.PI / 2]);
    for (let sp = 0; sp < 6; sp++) {
      const a = (sp / 6) * Math.PI * 2;
      addMesh(idlerGrp, `idler_rib_${side}_${sp}`, new THREE.BoxGeometry(0.30, 0.036, 0.32), matCast, [0, Math.sin(a) * 0.14, Math.cos(a) * 0.14], [a, 0, 0]);
    }

    // Raised Rear Toothed Drive Sprocket (z = -3.22, y = 0.88, r = 0.37)
    const sprocketGrp = new THREE.Group();
    sprocketGrp.name = `sprocket_${side}`;
    sprocketGrp.position.set(xCenter, 0.88, -3.22);
    runningGearGroup.add(sprocketGrp);
    addMesh(sprocketGrp, `sprocket_hub_${side}`, new THREE.CylinderGeometry(0.29, 0.32, 0.36, 22), matCast, [0, 0, 0], [0, 0, Math.PI / 2]);
    addMesh(sprocketGrp, `sprocket_final_drive_${side}`, new THREE.CylinderGeometry(0.19, 0.22, 0.44, 16), matDarkIron, [-sign * 0.06, 0, 0], [0, 0, Math.PI / 2]);
    // 14 cast drive teeth on outer and inner sprocket rings
    for (let t = 0; t < 14; t++) {
      const a = (t / 14) * Math.PI * 2;
      for (const ringX of [-0.18, 0.18]) {
        addMesh(
          sprocketGrp,
          `sprocket_tooth_${side}_${ringX > 0 ? 'o' : 'i'}_${t}`,
          new THREE.BoxGeometry(0.036, 0.062, 0.048),
          matDarkIron,
          [ringX, Math.sin(a) * 0.365, Math.cos(a) * 0.365],
          [-a, 0, 0]
        );
      }
    }
  }

  // ------------------------------------------------------------------
  // 5. MASTER 20.5-INCH CAST MANGANESE TRACK SHOE (for InstancedMesh x96/side)
  // ------------------------------------------------------------------
  const trackMaster = new THREE.Group();
  trackMaster.name = 'track_shoe_master';
  // Hide master off to origin? Keep it in root with name 'track_shoe_master' so viewer extracts geometry and hides master.
  root.add(trackMaster);

  // Churchill Mk VII 20.5-inch (0.52m wide) heavy manganese steel shoe (pitch ~0.16m)
  addMesh(trackMaster, 'shoe_base_plate', new THREE.BoxGeometry(0.52, 0.032, 0.142), matTrack, [0, 0, 0]);
  addMesh(trackMaster, 'shoe_grouser_front', new THREE.BoxGeometry(0.50, 0.022, 0.024), matTrack, [0, -0.024, 0.046]);
  addMesh(trackMaster, 'shoe_grouser_rear', new THREE.BoxGeometry(0.50, 0.022, 0.024), matTrack, [0, -0.024, -0.046]);
  addMesh(trackMaster, 'shoe_pin_lug_l', new THREE.CylinderGeometry(0.017, 0.017, 0.56, 8), matDarkIron, [0, 0.0, 0.070], [0, 0, Math.PI / 2]);
  // Twin outer/inner guide horns engaging sprocket & double wheel groove
  addMesh(trackMaster, 'shoe_guide_horn_c', new THREE.BoxGeometry(0.046, 0.065, 0.055), matTrack, [0, 0.042, 0]);
  addMesh(trackMaster, 'shoe_outer_lug_l', new THREE.BoxGeometry(0.040, 0.024, 0.12), matDarkIron, [0.22, 0.016, 0]);
  addMesh(trackMaster, 'shoe_outer_lug_r', new THREE.BoxGeometry(0.040, 0.024, 0.12), matDarkIron, [-0.22, 0.016, 0]);

  // ------------------------------------------------------------------
  // 6. HEAVY COMPOSITE CAST/WELDED CHURCHILL Mk VII TURRET & CUPOLA
  // ------------------------------------------------------------------
  const turretRoot = new THREE.Group();
  turretRoot.name = 'turret_root';
  // Turret ring center on Churchill Mk VII sits slightly forward of hull center: z = +0.18 m, ring y = 1.56 m
  turretRoot.position.set(0, 1.56, 0.18);
  root.add(turretRoot);

  // Heavy cylindrical/oval-cornered cast+welded Mk VII turret ring & main armoured shell
  addMesh(turretRoot, 'turret_ring_collar', new THREE.CylinderGeometry(0.92, 0.96, 0.055, 32), matCast, [0, 0.028, 0]);

  // Extrude Churchill Mk VII horizontal planform in XZ and rotate so height is along Y!
  // Planform: broad rounded 152mm frontal cheek wall (z=+0.86) tapering subtly to a broad square/rounded rear stowage bustle (z=-1.04)
  const turretPlanPts = [
    [-0.78, -0.96],
    [0.78, -0.96],
    [0.92, -0.52],
    [0.90, 0.34],
    [0.74, 0.72],
    [0.44, 0.88],
    [-0.44, 0.88],
    [-0.74, 0.72],
    [-0.90, 0.34],
    [-0.92, -0.52],
  ];
  const tShape = new THREE.Shape();
  tShape.moveTo(turretPlanPts[0][0], turretPlanPts[0][1]);
  for (let i = 1; i < turretPlanPts.length; i++) {
    tShape.lineTo(turretPlanPts[i][0], turretPlanPts[i][1]);
  }
  tShape.closePath();
  const turretBodyGeo = new THREE.ExtrudeGeometry(tShape, {
    depth: 0.62,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.045,
    bevelSegments: 3,
    curveSegments: 12,
  });
  turretBodyGeo.rotateX(-Math.PI / 2);
  // After rotateX(-PI/2): (x, y, z) -> (x, z, -y). Wait: y_shape was Z forward (+0.88), so -y becomes -0.88!
  // Let's rotateY(Math.PI) so +Z forward faces +Z!
  turretBodyGeo.rotateY(Math.PI);
  addMesh(turretRoot, 'turret_cast_shell', turretBodyGeo, matCast, [0, 0.075, 0]);

  // Stepped turret roof plate with cast weld lip
  addMesh(turretRoot, 'turret_roof_plate', new THREE.CylinderGeometry(0.84, 0.89, 0.045, 24), matArmor, [0, 0.755, -0.04]);

  // Rear turret external bolted stowage bustle bin (classic British curved/boxed turret bin)
  addMesh(turretRoot, 'turret_rear_bin', new THREE.BoxGeometry(1.18, 0.42, 0.38), matArmor, [0, 0.44, -1.16]);
  addMesh(turretRoot, 'turret_bin_lid', new THREE.BoxGeometry(1.22, 0.035, 0.41), matArmor, [0, 0.665, -1.16]);
  addMesh(turretRoot, 'turret_bin_latch_l', new THREE.BoxGeometry(0.04, 0.08, 0.04), matDarkIron, [0.36, 0.58, -1.36]);
  addMesh(turretRoot, 'turret_bin_latch_r', new THREE.BoxGeometry(0.04, 0.08, 0.04), matDarkIron, [-0.36, 0.58, -1.36]);

  // Turret lifting eyes & cast pistol port plug on flank
  for (const sx of [-0.90, 0.90]) {
    addMesh(turretRoot, `turret_lift_lug_${sx > 0 ? 'L' : 'R'}`, new THREE.TorusGeometry(0.045, 0.015, 6, 12), matCast, [sx, 0.66, 0.14], [0, Math.PI / 2, 0]);
  }
  addMesh(turretRoot, 'turret_loader_pistol_port', new THREE.CylinderGeometry(0.075, 0.075, 0.04, 12), matCast, [-0.94, 0.40, -0.25], [0, 0, Math.PI / 2]);

  // ------------------------------------------------------------------
  // 7. SIGNATURE CHURCHILL Mk VII ALL-ROUND VISION CUPOLA & ROOF FITTINGS
  // ------------------------------------------------------------------
  const cupolaGroup = new THREE.Group();
  cupolaGroup.name = 'turret_cupola_hatches';
  turretRoot.add(cupolaGroup);

  const cupBaseX = 0.34;
  const cupBaseZ = -0.28;
  // Thick Mk VII cylindrical all-round cupola drum (raises roof to y = 2.49 m!)
  addMesh(cupolaGroup, 'commander_cupola_drum', new THREE.CylinderGeometry(0.32, 0.335, 0.16, 24), matCast, [cupBaseX, 0.84, cupBaseZ]);
  addMesh(cupolaGroup, 'commander_cupola_hatch_l', new THREE.CylinderGeometry(0.28, 0.28, 0.038, 20, 1, false, 0, Math.PI * 0.96), matArmor, [cupBaseX, 0.925, cupBaseZ]);
  addMesh(cupolaGroup, 'commander_cupola_hatch_r', new THREE.CylinderGeometry(0.28, 0.28, 0.038, 20, 1, false, Math.PI, Math.PI * 0.96), matArmor, [cupBaseX, 0.925, cupBaseZ]);
  // 8 recessed armoured periscope vision hoods around cupola drum
  for (let vp = 0; vp < 8; vp++) {
    const ang = (vp / 8) * Math.PI * 2;
    const vx = cupBaseX + Math.sin(ang) * 0.325;
    const vz = cupBaseZ + Math.cos(ang) * 0.325;
    addMesh(cupolaGroup, `cupola_vision_hood_${vp}`, new THREE.BoxGeometry(0.088, 0.068, 0.055), matCast, [vx, 0.85, vz], [0, ang, 0]);
    addMesh(cupolaGroup, `cupola_vision_lens_${vp}`, new THREE.BoxGeometry(0.062, 0.022, 0.062), matLens, [vx, 0.85, vz], [0, ang, 0]);
  }

  // Loader's semi-circular/rectangular hinged hatch on right-rear turret roof
  addMesh(cupolaGroup, 'loader_roof_hatch', new THREE.BoxGeometry(0.42, 0.045, 0.44), matArmor, [-0.36, 0.785, -0.22]);
  addMesh(cupolaGroup, 'loader_hatch_hinge', new THREE.CylinderGeometry(0.018, 0.018, 0.22, 8), matDarkIron, [-0.57, 0.805, -0.22], [Math.PI / 2, 0, 0]);

  // Mk IV Vickers periscope hoods on forward turret roof + armoured mushroom vent dome + 2" bomb thrower tube
  addMesh(cupolaGroup, 'gunner_periscope_hood', new THREE.BoxGeometry(0.15, 0.095, 0.14), matCast, [-0.28, 0.81, 0.34]);
  addMesh(cupolaGroup, 'gunner_periscope_glass', new THREE.BoxGeometry(0.10, 0.032, 0.02), matLens, [-0.28, 0.825, 0.41]);
  addMesh(cupolaGroup, 'loader_periscope_hood', new THREE.BoxGeometry(0.15, 0.095, 0.14), matCast, [0.30, 0.81, 0.32]);
  addMesh(cupolaGroup, 'turret_roof_vent_dome', new THREE.CylinderGeometry(0.10, 0.125, 0.065, 16), matCast, [0.02, 0.79, -0.58]);
  addMesh(cupolaGroup, 'smoke_discharger_tube', new THREE.CylinderGeometry(0.045, 0.052, 0.14, 12), matDarkIron, [-0.46, 0.81, 0.16], [0.28, 0, 0.18]);

  // No. 19 Wireless Set aerial pot mount & slim whip antenna on turret rear-left
  addMesh(cupolaGroup, 'wireless_antenna_base', new THREE.CylinderGeometry(0.035, 0.048, 0.11, 10), matDarkIron, [0.68, 0.80, -0.68]);
  addMesh(cupolaGroup, 'radio_whip_antenna', new THREE.CylinderGeometry(0.006, 0.011, 1.32, 6), matDarkIron, [0.68, 1.48, -0.68]);

  // ------------------------------------------------------------------
  // 8. 152mm MANTLET & 75 mm ROQF Mk V L/36.5 MAIN GUN WITH COUNTERWEIGHT COLLAR
  // ------------------------------------------------------------------
  const mantletRoot = new THREE.Group();
  mantletRoot.name = 'mantlet_root';
  mantletRoot.position.set(0, 0.43, 0.88);
  turretRoot.add(mantletRoot);

  // Heavy internal/external cast rotor mantlet (stepped British 152mm shield)
  addMesh(mantletRoot, 'mantlet_cast_shield', new THREE.CylinderGeometry(0.24, 0.24, 0.76, 20), matCast, [0, 0, 0], [0, 0, Math.PI / 2]);
  addMesh(mantletRoot, 'mantlet_front_collar', new THREE.BoxGeometry(0.68, 0.34, 0.18), matCast, [0, 0, 0.09]);
  // Gunner telescopic sight aperture (left) & coaxial 7.92mm Besa MG shroud (right)
  addMesh(mantletRoot, 'coaxial_sight_hole', new THREE.CylinderGeometry(0.032, 0.032, 0.10, 12), matDarkIron, [0.22, 0.04, 0.18], [Math.PI / 2, 0, 0]);
  addMesh(mantletRoot, 'coaxial_besa_shroud', new THREE.CylinderGeometry(0.036, 0.040, 0.28, 12), matDarkIron, [-0.22, 0.01, 0.20], [Math.PI / 2, 0, 0]);

  // 75 mm Ordnance QF Mk V Barrel (projecting cleanly ~2.56 m from mantlet, tipped with iconic cylindrical counterweight collar!)
  const gunGroup = new THREE.Group();
  gunGroup.name = 'gun_75mm_assembly';
  mantletRoot.add(gunGroup);

  // Armored recoil jacket sleeve
  addMesh(gunGroup, 'gun_75_recoil_sleeve', new THREE.CylinderGeometry(0.096, 0.108, 0.56, 20), matCast, [0, 0, 0.38], [Math.PI / 2, 0, 0]);
  // Main 75 mm QF Mk V steel tube
  addMesh(gunGroup, 'gun_75_barrel_tube', new THREE.CylinderGeometry(0.068, 0.076, 1.88, 22), matBarrel, [0, 0, 1.56], [Math.PI / 2, 0, 0]);
  // Signature British 75 mm cylindrical muzzle counterweight sleeve near tip
  addMesh(gunGroup, 'gun_75_counterweight', new THREE.CylinderGeometry(0.092, 0.090, 0.26, 22), matBarrel, [0, 0, 2.48], [Math.PI / 2, 0, 0]);
  addMesh(gunGroup, 'gun_75_muzzle_lip', new THREE.CylinderGeometry(0.070, 0.074, 0.09, 20), matBarrel, [0, 0, 2.64], [Math.PI / 2, 0, 0]);
  addMesh(gunGroup, 'gun_75_bore_recess', new THREE.CylinderGeometry(0.038, 0.038, 0.04, 16), matDarkIron, [0, 0, 2.67], [Math.PI / 2, 0, 0]);

  return root;
}

async function main() {
  const model = buildChurchillModel();
  model.updateMatrixWorld(true);

  const bbox = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  bbox.getSize(size);
  let meshCount = 0;
  let emptyMeshes = 0;
  model.traverse((c) => {
    if (c.isMesh) {
      meshCount += 1;
      const pos = c.geometry.getAttribute('position');
      if (!pos || pos.count === 0) emptyMeshes += 1;
    }
  });

  const exporter = new GLTFExporter();
  const glbBuffer = await exporter.parseAsync(model, { binary: true });
  const outPath = path.resolve('public/models/tanks/churchill-mk-vii.glb');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, Buffer.from(glbBuffer));

  console.log(
    JSON.stringify(
      {
        outPath,
        bytes: glbBuffer.byteLength,
        meshCount,
        emptyMeshes,
        bboxMin: bbox.min.toArray().map((n) => +n.toFixed(3)),
        bboxMax: bbox.max.toArray().map((n) => +n.toFixed(3)),
        size: size.toArray().map((n) => +n.toFixed(3)),
      },
      null,
      2
    )
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
