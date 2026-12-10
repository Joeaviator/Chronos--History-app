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
 * Historical Dimensions of Original Type 97 Chi-Ha Medium Tank (1938):
 * - Length: 5.55 m (z = -2.78 .. +2.77 m; gun tip reaches z ≈ +3.12 m)
 * - Width: 2.33 m (x = -1.165 .. +1.165 m)
 * - Height: 2.33 m (y = 0.000 ground to y = 2.33 m)
 * - Bottom track ground contact: y = 0.000
 *
 * Coordinate convention:
 *   +Z = Forward (Front sloped riveted nose / idler)
 *   -Z = Rear (Engine deck / drive sprocket)
 *   +Y = Up
 *   X  = Left (+X) / Right (-X)
 */

const matHull = new THREE.MeshStandardMaterial({
  name: 'chiha_riveted_hull',
  color: 0x6e583b,
  roughness: 0.70,
  metalness: 0.14,
});

const matTurret = new THREE.MeshStandardMaterial({
  name: 'chiha_rounded_turret',
  color: 0x685236,
  roughness: 0.74,
  metalness: 0.16,
});

const matBarrel = new THREE.MeshStandardMaterial({
  name: 'chiha_57mm_gun',
  color: 0x444b36,
  roughness: 0.58,
  metalness: 0.26,
});

const matWheel = new THREE.MeshStandardMaterial({
  name: 'chiha_bell_crank_wheel',
  color: 0x544933,
  roughness: 0.68,
  metalness: 0.20,
});

const matDarkIron = new THREE.MeshStandardMaterial({
  name: 'chiha_dark_iron',
  color: 0x25282c,
  roughness: 0.55,
  metalness: 0.70,
});

const matTrack = new THREE.MeshStandardMaterial({
  name: 'chiha_manganese_track',
  color: 0x2c2b29,
  roughness: 0.64,
  metalness: 0.65,
});

const matLens = new THREE.MeshStandardMaterial({
  name: 'chiha_vision_glass',
  color: 0x162432,
  roughness: 0.16,
  metalness: 0.25,
});

const matFittings = new THREE.MeshStandardMaterial({
  name: 'chiha_wood_fittings',
  color: 0x6b583d,
  roughness: 0.78,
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
    curveSegments: 12,
  });
  geo.translate(0, 0, -innerDepth * 0.5);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

function buildChiHaModel() {
  const root = new THREE.Group();
  root.name = 'ChiHa_Type97_Root';

  const hullGroup = new THREE.Group();
  hullGroup.name = 'hull_group';
  root.add(hullGroup);

  // ------------------------------------------------------------------
  // 1. RIVETED CENTRAL HULL TUB & SIGNATURE SLOPED FRONT NOSE
  // ------------------------------------------------------------------
  // Hull width = 1.96 m (x = -0.98 .. +0.98)
  const hullSidePts = [
    [-2.35, 0.35], // rear belly
    [-2.52, 0.48], // rear lower chamfer
    [-2.48, 1.34], // rear vertical deck top
    [-0.65, 1.34], // fighting compartment deck
    [1.85, 1.34],  // forward roof ahead of turret ring
    [2.35, 1.05],  // sloped frontal glacis down to driver visor plate
    [2.52, 0.65],  // lower vertical nose plate
    [2.22, 0.35],  // lower nose belly floor
  ];
  addMesh(hullGroup, 'central_riveted_hull', extrudeYZ(hullSidePts, 1.96, 0.014), matHull);

  // Rivet rows along hull side panels
  for (const zR of [-2.0, -1.2, -0.4, 0.4, 1.2, 1.9]) {
    for (const yR of [0.65, 0.95, 1.22]) {
      addMesh(hullGroup, `hull_rivet_side_L_${zR}_${yR}`, new THREE.CylinderGeometry(0.014, 0.014, 0.02, 6), matDarkIron, [0.99, yR, zR], [Math.PI / 2, 0, 0]);
      addMesh(hullGroup, `hull_rivet_side_R_${zR}_${yR}`, new THREE.CylinderGeometry(0.014, 0.014, 0.02, 6), matDarkIron, [-0.99, yR, zR], [Math.PI / 2, 0, 0]);
    }
  }

  // Sloped frontal glacis driver visor hatch & periscope
  const driverHatchGrp = new THREE.Group();
  driverHatchGrp.name = 'driver_hatch_assembly';
  driverHatchGrp.position.set(0.42, 1.15, 2.12);
  driverHatchGrp.rotation.x = 0.45;
  hullGroup.add(driverHatchGrp);
  addMesh(driverHatchGrp, 'driver_hatch_frame', new THREE.BoxGeometry(0.42, 0.04, 0.38), matHull);
  addMesh(driverHatchGrp, 'driver_visor_slit', new THREE.BoxGeometry(0.20, 0.028, 0.06), matLens, [0, 0.025, 0.08]);

  // Front hull ball-mounted Type 97 7.7mm machine gun (right-front ball mount)
  const bowMgGrp = new THREE.Group();
  bowMgGrp.name = 'bow_mg_mount';
  bowMgGrp.position.set(-0.48, 0.88, 2.38);
  hullGroup.add(bowMgGrp);
  addMesh(bowMgGrp, 'bow_mg_collar', new THREE.CylinderGeometry(0.12, 0.13, 0.06, 16), matDarkIron, [0, 0, 0], [Math.PI / 2, 0, 0]);
  addMesh(bowMgGrp, 'bow_mg_barrel', new THREE.CylinderGeometry(0.022, 0.025, 0.32, 10), matDarkIron, [0, 0, 0.16], [Math.PI / 2, 0, 0]);

  // Front tow hooks & towing shackles
  for (const sx of [-0.74, 0.74]) {
    addMesh(hullGroup, `front_tow_lug_${sx > 0 ? 'L' : 'R'}`, new THREE.BoxGeometry(0.08, 0.12, 0.14), matDarkIron, [sx, 0.62, 2.50]);
    addMesh(hullGroup, `front_shackle_${sx > 0 ? 'L' : 'R'}`, new THREE.TorusGeometry(0.048, 0.015, 6, 12), matDarkIron, [sx, 0.54, 2.55], [0, Math.PI / 2, 0]);
  }

  // ------------------------------------------------------------------
  // 2. TRACK SPONSONS & BELL-CRANK SUSPENSION (6 Road Wheels + 3 Return Rollers / side)
  // ------------------------------------------------------------------
  const suspensionGroup = new THREE.Group();
  suspensionGroup.name = 'suspension_group';
  hullGroup.add(suspensionGroup);

  // Type 97 Bell-Crank suspension (Tomio Hara design):
  // 6 road wheels per side paired into 3 bogies via triangular bell-cranks with coil springs.
  // Wheel X spacing: z = +1.60, +0.95, +0.30, -0.35, -1.00, -1.65 (y = 0.285 m for r = 0.24 m)
  const wheelZPositions = [1.60, 0.95, 0.30, -0.35, -1.00, -1.65];

  for (const side of ['L', 'R']) {
    const sign = side === 'L' ? 1 : -1;
    const xTrackCenter = sign * 1.165;

    // Track fenders / sponson overhands
    addMesh(
      suspensionGroup,
      `fender_shelf_${side}`,
      new THREE.BoxGeometry(0.38, 0.035, 4.8),
      matHull,
      [sign * 1.15, 1.25, 0]
    );

    // 6 Road Wheels per side
    wheelZPositions.forEach((wz, idx) => {
      const wheelRot = new THREE.Group();
      wheelRot.name = `wheel_${side}_${idx}`;
      wheelRot.position.set(xTrackCenter, 0.285, wz);
      suspensionGroup.add(wheelRot);

      addMesh(wheelRot, `wheel_rim_${side}_${idx}`, new THREE.CylinderGeometry(0.24, 0.24, 0.18, 22), matWheel, [0, 0, 0], [0, 0, Math.PI / 2]);
      addMesh(wheelRot, `wheel_disc_${side}_${idx}`, new THREE.CylinderGeometry(0.18, 0.18, 0.21, 18), matDarkIron, [0, 0, 0], [0, 0, Math.PI / 2]);
      addMesh(wheelRot, `wheel_hub_${side}_${idx}`, new THREE.CylinderGeometry(0.075, 0.075, 0.25, 12), matDarkIron, [0, 0, 0], [0, 0, Math.PI / 2]);
    });

    // 3 Upper Return Rollers
    [1.10, 0.0, -1.10].forEach((rz, rIdx) => {
      addMesh(
        suspensionGroup,
        `return_roller_${side}_${rIdx}`,
        new THREE.CylinderGeometry(0.12, 0.12, 0.15, 16),
        matDarkIron,
        [xTrackCenter, 0.92, rz],
        [0, 0, Math.PI / 2]
      );
    });

    // Front Idler Wheel (z = +2.22, y = 0.52, r = 0.31)
    const idlerGrp = new THREE.Group();
    idlerGrp.name = `idler_${side}`;
    idlerGrp.position.set(xTrackCenter, 0.52, 2.22);
    suspensionGroup.add(idlerGrp);
    addMesh(idlerGrp, `idler_rim_${side}`, new THREE.CylinderGeometry(0.31, 0.31, 0.20, 24), matWheel, [0, 0, 0], [0, 0, Math.PI / 2]);
    addMesh(idlerGrp, `idler_hub_${side}`, new THREE.CylinderGeometry(0.09, 0.09, 0.25, 14), matDarkIron, [0, 0, 0], [0, 0, Math.PI / 2]);

    // Rear Drive Sprocket (z = -2.22, y = 0.52, r = 0.32)
    const sprocketGrp = new THREE.Group();
    sprocketGrp.name = `sprocket_${side}`;
    sprocketGrp.position.set(xTrackCenter, 0.52, -2.22);
    suspensionGroup.add(sprocketGrp);
    addMesh(sprocketGrp, `sprocket_rim_${side}`, new THREE.CylinderGeometry(0.32, 0.32, 0.24, 20), matDarkIron, [0, 0, 0], [0, 0, Math.PI / 2]);
    for (let t = 0; t < 12; t++) {
      const a = (t / 12) * Math.PI * 2;
      addMesh(
        sprocketGrp,
        `sprocket_tooth_${side}_${t}`,
        new THREE.BoxGeometry(0.035, 0.055, 0.045),
        matDarkIron,
        [0, Math.sin(a) * 0.315, Math.cos(a) * 0.315],
        [-a, 0, 0]
      );
    }
  }

  // ------------------------------------------------------------------
  // 3. MASTER TRACK SHOE (for InstancedMesh x78/side)
  // ------------------------------------------------------------------
  const trackMaster = new THREE.Group();
  trackMaster.name = 'track_shoe_master';
  root.add(trackMaster);

  addMesh(trackMaster, 'chi_ha_shoe_base', new THREE.BoxGeometry(0.38, 0.028, 0.12), matTrack, [0, 0, 0]);
  addMesh(trackMaster, 'chi_ha_grouser', new THREE.BoxGeometry(0.36, 0.02, 0.022), matTrack, [0, -0.02, 0.035]);
  addMesh(trackMaster, 'chi_ha_guide', new THREE.BoxGeometry(0.035, 0.045, 0.045), matTrack, [0, 0.035, 0]);

  // ------------------------------------------------------------------
  // 4. REAR ENGINE COMPARTMENT & VENTILATION LOUVRES
  // ------------------------------------------------------------------
  const engineGroup = new THREE.Group();
  engineGroup.name = 'hull_engine_deck';
  hullGroup.add(engineGroup);

  addMesh(engineGroup, 'rear_engine_hatch', new THREE.BoxGeometry(1.36, 0.04, 1.15), matHull, [0, 1.36, -1.35]);
  // Slatted engine cooling intake louvres on rear deck (z = -1.55)
  for (let l = 0; l < 5; l++) {
    addMesh(
      engineGroup,
      `engine_louver_${l}`,
      new THREE.BoxGeometry(0.92, 0.022, 0.055),
      matDarkIron,
      [0, 1.39, -1.15 - l * 0.11],
      [0.35, 0, 0]
    );
  }
  // Twin exhaust pipes running along rear transom
  for (const sx of [-0.55, 0.55]) {
    addMesh(engineGroup, `exhaust_pipe_${sx > 0 ? 'L' : 'R'}`, new THREE.CylinderGeometry(0.032, 0.032, 0.62, 10), matDarkIron, [sx, 0.85, -2.48], [Math.PI / 2, 0, 0]);
    addMesh(engineGroup, `exhaust_muffler_${sx > 0 ? 'L' : 'R'}`, new THREE.CylinderGeometry(0.065, 0.065, 0.35, 12), matDarkIron, [sx, 0.92, -2.25], [Math.PI / 2, 0, 0]);
  }

  // ------------------------------------------------------------------
  // 5. ORIGINAL TYPE 97 ROUNDED TURRET, COMMANDER CUPOLA & 57 mm INFANTRY HOWITZER
  // ------------------------------------------------------------------
  const turretRoot = new THREE.Group();
  turretRoot.name = 'turret_root';
  // Turret ring center: z = +0.05 m, y = 1.36 m
  turretRoot.position.set(0, 1.36, 0.05);
  root.add(turretRoot);

  addMesh(turretRoot, 'turret_ring_collar', new THREE.CylinderGeometry(0.78, 0.82, 0.045, 28), matTurret, [0, 0.022, 0]);

  // Original Type 97 rounded spherical/conical turret shell
  const turretShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.52),
    matTurret
  );
  turretShell.name = 'original_type97_turret_shell';
  turretShell.position.set(0, 0.42, 0);
  turretShell.scale.set(1.0, 0.86, 1.12);
  turretRoot.add(turretShell);

  // Offset commander's cupola on left rear of turret roof
  const cupolaGrp = new THREE.Group();
  cupolaGrp.name = 'commander_cupola';
  cupolaGrp.position.set(-0.32, 0.78, -0.25);
  turretRoot.add(cupolaGrp);
  addMesh(cupolaGrp, 'cupola_drum', new THREE.CylinderGeometry(0.24, 0.26, 0.15, 18), matTurret);
  addMesh(cupolaGrp, 'cupola_hatch', new THREE.CylinderGeometry(0.22, 0.22, 0.035, 16), matHull, [0, 0.085, 0]);
  for (let vp = 0; vp < 4; vp++) {
    const a = (vp / 4) * Math.PI * 2;
    addMesh(cupolaGrp, `cupola_slit_${vp}`, new THREE.BoxGeometry(0.045, 0.025, 0.015), matLens, [Math.sin(a) * 0.24, 0.02, Math.cos(a) * 0.24], [0, a, 0]);
  }

  // Rear turret ball-mounted 7.7mm Type 97 machine gun
  const rearMg = new THREE.Group();
  rearMg.name = 'rear_turret_mg';
  rearMg.position.set(0, 0.45, -0.72);
  turretRoot.add(rearMg);
  addMesh(rearMg, 'rear_mg_sleeve', new THREE.CylinderGeometry(0.045, 0.045, 0.12, 10), matDarkIron, [0, 0, 0], [Math.PI / 2, 0, 0]);
  addMesh(rearMg, 'rear_mg_barrel', new THREE.CylinderGeometry(0.018, 0.02, 0.22, 8), matDarkIron, [0, 0, 0.12], [Math.PI / 2, 0, 0]);

  // ------------------------------------------------------------------
  // 6. SHORT-BARREL TYPE 97 57 mm INFANTRY HOWITZER
  // ------------------------------------------------------------------
  const mantletRoot = new THREE.Group();
  mantletRoot.name = 'mantlet_root';
  mantletRoot.position.set(0, 0.42, 0.65);
  turretRoot.add(mantletRoot);

  addMesh(mantletRoot, 'mantlet_spherical_shield', new THREE.SphereGeometry(0.28, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), matTurret, [0, 0, 0], [0, 0, 0]);

  const gunGroup = new THREE.Group();
  gunGroup.name = 'gun_57mm_assembly';
  mantletRoot.add(gunGroup);

  // Short 57 mm low-velocity gun barrel (Type 97 tank gun)
  addMesh(gunGroup, 'gun_57_sleeve', new THREE.CylinderGeometry(0.088, 0.098, 0.38, 16), matTurret, [0, 0, 0.16], [Math.PI / 2, 0, 0]);
  addMesh(gunGroup, 'gun_57_tube', new THREE.CylinderGeometry(0.058, 0.065, 0.96, 18), matBarrel, [0, 0, 0.62], [Math.PI / 2, 0, 0]);
  addMesh(gunGroup, 'gun_57_muzzle', new THREE.CylinderGeometry(0.064, 0.068, 0.08, 16), matBarrel, [0, 0, 1.12], [Math.PI / 2, 0, 0]);

  return root;
}

async function main() {
  const model = buildChiHaModel();
  model.updateMatrixWorld(true);

  const bbox = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  bbox.getSize(size);
  let meshCount = 0;
  model.traverse((c) => {
    if (c.isMesh) meshCount += 1;
  });

  const exporter = new GLTFExporter();
  const glbBuffer = await exporter.parseAsync(model, { binary: true });
  const outPath = path.resolve('public/models/tanks/type-97-chiha.glb');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, Buffer.from(glbBuffer));

  console.log(
    JSON.stringify(
      {
        outPath,
        bytes: glbBuffer.byteLength,
        meshCount,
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
