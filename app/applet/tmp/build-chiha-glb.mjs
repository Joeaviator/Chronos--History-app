import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import fs from 'fs';
import path from 'path';

function createChiHaModel() {
  const scene = new THREE.Scene();

  const steelMat = new THREE.MeshStandardMaterial({ color: 0x6e583b, roughness: 0.65, metalness: 0.4 });
  const trackMat = new THREE.MeshStandardMaterial({ color: 0x332c25, roughness: 0.85, metalness: 0.6 });
  const gunMat = new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.5, metalness: 0.8 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x1b1918, roughness: 0.9, metalness: 0.1 });

  // Hull Group
  const hullGroup = new THREE.Group();
  hullGroup.name = 'chiha-hull';

  // Main Hull Box
  const lowerHullGeom = new THREE.BoxGeometry(2.4, 0.9, 4.8);
  const lowerHull = new THREE.Mesh(lowerHullGeom, steelMat);
  lowerHull.position.set(0, 0.45, 0);
  lowerHull.name = 'chiha-hull';
  hullGroup.add(lowerHull);

  // Sloped Glacis Plate
  const glacisGeom = new THREE.BoxGeometry(2.38, 0.7, 1.2);
  const glacis = new THREE.Mesh(glacisGeom, steelMat);
  glacis.rotation.x = -Math.PI / 6;
  glacis.position.set(0, 0.85, 2.1);
  glacis.name = 'chiha-glacis';
  hullGroup.add(glacis);

  // Rear Engine Deck
  const engineGeom = new THREE.BoxGeometry(2.32, 0.4, 1.6);
  const engineDeck = new THREE.Mesh(engineGeom, steelMat);
  engineDeck.position.set(0, 1.1, -1.5);
  engineDeck.name = 'chiha-engine';
  hullGroup.add(engineDeck);

  // Original Type 97 Rounded Turret
  const turretGroup = new THREE.Group();
  turretGroup.name = 'chiha-turret';
  turretGroup.position.set(0, 1.35, 0.1);

  const turretDomeGeom = new THREE.SphereGeometry(1.1, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  const turretDome = new THREE.Mesh(turretDomeGeom, steelMat);
  turretDome.position.set(0, 0, 0);
  turretDome.name = 'chiha-turret';
  turretGroup.add(turretDome);

  // 57mm Infantry Howitzer Exterior
  const gunGeom = new THREE.CylinderGeometry(0.12, 0.15, 1.8, 12);
  const gun = new THREE.Mesh(gunGeom, gunMat);
  gun.rotation.x = Math.PI / 2;
  gun.position.set(0.15, 0.2, 1.1);
  gun.name = 'chiha-57mm';
  turretGroup.add(gun);

  // Offset Left Commander Cupola
  const cupolaGeom = new THREE.CylinderGeometry(0.35, 0.38, 0.35, 12);
  const cupola = new THREE.Mesh(cupolaGeom, steelMat);
  cupola.position.set(-0.4, 0.65, -0.2);
  cupola.name = 'chiha-cupola';
  turretGroup.add(cupola);

  hullGroup.add(turretGroup);

  // Bell-Crank Suspension & Bogies (Left & Right)
  const bogieGeom = new THREE.BoxGeometry(0.3, 0.4, 3.2);
  const wheelGeom = new THREE.CylinderGeometry(0.35, 0.35, 0.25, 16);

  [-1.3, 1.3].forEach((xSign) => {
    const bogie = new THREE.Mesh(bogieGeom, steelMat);
    bogie.position.set(xSign, 0.35, 0);
    bogie.name = 'chiha-suspension';
    hullGroup.add(bogie);

    // Road wheels
    [-1.2, -0.4, 0.4, 1.2].forEach((zPos) => {
      const wheel = new THREE.Mesh(wheelGeom, rubberMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(xSign * 1.35, 0.3, zPos);
      wheel.name = 'chiha-wheels';
      hullGroup.add(wheel);
    });

    // Continuous Track Strip
    const trackGeom = new THREE.BoxGeometry(0.4, 0.9, 4.9);
    const track = new THREE.Mesh(trackGeom, trackMat);
    track.position.set(xSign * 1.38, 0.45, 0);
    track.name = 'chiha-tracks';
    hullGroup.add(track);
  });

  scene.add(hullGroup);

  const exporter = new GLTFExporter();
  exporter.parse(
    scene,
    (gltf) => {
      const outputDir = path.join(process.cwd(), 'public', 'models', 'tanks');
      if (!fs.existsSync(outputDir)) {
        fs.mkdirSync(outputDir, { recursive: true });
      }
      const outputPath = path.join(outputDir, 'type-97-chiha.glb');
      fs.writeFileSync(outputPath, Buffer.from(gltf));
      console.log('Successfully generated Type 97 Chi-Ha GLB at:', outputPath);
    },
    (error) => {
      console.error('Error generating Chi-Ha GLB:', error);
    },
    { binary: true }
  );
}

createChiHaModel();
