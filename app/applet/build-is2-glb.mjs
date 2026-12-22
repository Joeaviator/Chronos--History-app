import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import fs from 'fs';
import path from 'path';

function createIS2Model() {
  const scene = new THREE.Scene();

  const steelMat = new THREE.MeshStandardMaterial({ color: 0x3d4738, roughness: 0.7, metalness: 0.5 });
  const trackMat = new THREE.MeshStandardMaterial({ color: 0x242220, roughness: 0.85, metalness: 0.6 });
  const gunMat = new THREE.MeshStandardMaterial({ color: 0x1f1f1f, roughness: 0.5, metalness: 0.8 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.9, metalness: 0.1 });

  const hullGroup = new THREE.Group();
  hullGroup.name = 'is2-hull';

  // Main Hull
  const lowerHullGeom = new THREE.BoxGeometry(2.8, 1.0, 6.2);
  const lowerHull = new THREE.Mesh(lowerHullGeom, steelMat);
  lowerHull.position.set(0, 0.5, 0);
  lowerHull.name = 'is2-hull';
  hullGroup.add(lowerHull);

  // Distinctive Sloped Frontal Glacis (Stepped "Pike" Nose)
  const glacisGeom = new THREE.BoxGeometry(2.76, 0.8, 1.8);
  const glacis = new THREE.Mesh(glacisGeom, steelMat);
  glacis.rotation.x = -Math.PI / 5;
  glacis.position.set(0, 0.95, 2.6);
  glacis.name = 'is2-glacis';
  hullGroup.add(glacis);

  // Rear Engine Deck
  const engineGeom = new THREE.BoxGeometry(2.72, 0.45, 1.8);
  const engineDeck = new THREE.Mesh(engineGeom, steelMat);
  engineDeck.position.set(0, 1.25, -2.1);
  engineDeck.name = 'is2-engine';
  hullGroup.add(engineDeck);

  // Correct Rounded Cast Turret (Massive Pear Shape)
  const turretGroup = new THREE.Group();
  turretGroup.name = 'is2-turret';
  turretGroup.position.set(0, 1.5, 0.2);

  const turretGeom = new THREE.CylinderGeometry(1.35, 1.5, 0.9, 18);
  const turretBody = new THREE.Mesh(turretGeom, steelMat);
  turretBody.position.set(0, 0, 0);
  turretBody.name = 'is2-turret';
  turretGroup.add(turretBody);

  // 122 mm D-25T Gun & Muzzle Brake
  const gunGeom = new THREE.CylinderGeometry(0.18, 0.22, 3.4, 16);
  const gun = new THREE.Mesh(gunGeom, gunMat);
  gun.rotation.x = Math.PI / 2;
  gun.position.set(0, 0.1, 1.8);
  gun.name = 'is2-122mm';
  turretGroup.add(gun);

  // Commander Cupola
  const cupolaGeom = new THREE.CylinderGeometry(0.38, 0.42, 0.35, 12);
  const cupola = new THREE.Mesh(cupolaGeom, steelMat);
  cupola.position.set(-0.5, 0.6, -0.2);
  cupola.name = 'is2-cupola';
  turretGroup.add(cupola);

  hullGroup.add(turretGroup);

  // Road Wheels & Torsion Bar Suspension (Left & Right)
  [-1.5, 1.5].forEach((xSign) => {
    [-1.8, -1.0, -0.2, 0.6, 1.4, 2.2].forEach((zPos) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 16), rubberMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(xSign * 1.45, 0.42, zPos);
      wheel.name = 'is2-wheels';
      hullGroup.add(wheel);
    });

    // Continuous Track Strip
    const trackGeom = new THREE.BoxGeometry(0.48, 1.0, 6.4);
    const track = new THREE.Mesh(trackGeom, trackMat);
    track.position.set(xSign * 1.52, 0.55, 0);
    track.name = 'is2-tracks';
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
      const outputPath = path.join(outputDir, 'is-2.glb');
      fs.writeFileSync(outputPath, Buffer.from(gltf));
      console.log('Successfully generated IS-2 GLB at:', outputPath);
    },
    (error) => {
      console.error('Error generating IS-2 GLB:', error);
    },
    { binary: true }
  );
}

createIS2Model();
