import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  RotateCcw,
  Layers,
  Maximize2,
  Minimize2,
  Eye,
  Compass,
  Grid3X3,
  Cuboid,
  Palette,
} from 'lucide-react';
import { WwiiEquipment, WwiiEquipmentComponent, WwiiPaintScheme } from '../../data/wwii/types';
import { cn } from '../../lib/utils';

interface WwiiTech3DViewerProps {
  equipment: WwiiEquipment;
  selectedComponentId: string | null;
  onSelectComponent: (componentId: string | null) => void;
  activePaintScheme: WwiiPaintScheme;
  onSelectPaintScheme: (scheme: WwiiPaintScheme) => void;
  isDarkTheme: boolean;
}

interface FocusPreset {
  id: string;
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
}

function getCameraPresets(category: WwiiEquipment['category']): FocusPreset[] {
  if (category === 'aircraft') {
    return [
      { id: 'overview', label: '3/4 Studio', pos: [4.2, 2.2, 4.4], target: [0, 0.1, 0] },
      { id: 'cockpit', label: 'Cockpit & Canopy', pos: [1.6, 1.35, 1.5], target: [0, 0.25, 0.1] },
      { id: 'wings', label: 'Wing Planform', pos: [0.1, 5.2, 0.4], target: [0, 0, 0] },
      { id: 'nose', label: 'Nose & Powerplant', pos: [1.8, 0.7, 3.2], target: [0, 0.05, 1.1] },
      { id: 'tail', label: 'Empennage', pos: [2.2, 1.1, -3.1], target: [0, 0.25, -1.3] },
    ];
  }
  if (category === 'naval') {
    return [
      { id: 'overview', label: '3/4 Fleet View', pos: [4.8, 2.5, 4.6], target: [0, 0.1, 0] },
      { id: 'bow', label: 'Bow & Fore Turrets', pos: [2.4, 1.35, 3.8], target: [0, 0.2, 1.3] },
      { id: 'superstructure', label: 'Bridge & Island', pos: [2.6, 1.75, 0.3], target: [0, 0.55, 0] },
      { id: 'broadside', label: 'Profile Broadside', pos: [5.8, 1.1, 0], target: [0, 0.15, 0] },
      { id: 'stern', label: 'Stern & Flight Deck', pos: [2.3, 1.35, -3.7], target: [0, 0.2, -1.2] },
    ];
  }
  return [
    { id: 'overview', label: '3/4 Armour View', pos: [3.8, 2.1, 3.9], target: [0, 0.25, 0] },
    { id: 'glacis', label: 'Glacis & Bow', pos: [1.6, 1.1, 3.1], target: [0, 0.25, 0.9] },
    { id: 'turret', label: 'Turret & Ordnance', pos: [2.2, 1.5, 1.6], target: [0, 0.65, 0.2] },
    { id: 'suspension', label: 'Tracks & Running Gear', pos: [3.4, 0.65, 0.2], target: [0, -0.05, 0] },
    { id: 'rear', label: 'Engine Deck', pos: [2.1, 1.5, -2.9], target: [0, 0.3, -0.8] },
  ];
}

function createBrushedMetalBump(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    // Subtle panel lines and rivet grid
    ctx.strokeStyle = '#5a5a5a';
    ctx.lineWidth = 1.5;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
    ctx.fillStyle = '#9b9b9b';
    for (let x = 8; x < 256; x += 32) {
      for (let y = 8; y < 256; y += 32) {
        ctx.fillRect(x, y, 2, 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

interface ExplodablePart {
  group: THREE.Group;
  basePos: THREE.Vector3;
  explodeDelta: THREE.Vector3;
}

interface MaterialRefs {
  primary: THREE.MeshStandardMaterial;
  secondary: THREE.MeshStandardMaterial;
  accent: THREE.MeshStandardMaterial;
  metal: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  rubber: THREE.MeshStandardMaterial;
}

function tagSubGroup(
  group: THREE.Group,
  componentId: string,
  explodeDelta: THREE.Vector3,
  parts: ExplodablePart[]
) {
  group.traverse((obj) => {
    obj.userData.componentId = componentId;
  });
  parts.push({
    group,
    basePos: group.position.clone(),
    explodeDelta,
  });
}

function buildAircraftModel(
  eq: WwiiEquipment,
  mats: MaterialRefs,
  parts: ExplodablePart[]
): THREE.Group {
  const root = new THREE.Group();
  const profile = eq.geometryProfile;
  const comps = eq.components;
  const pickComp = (idx: number) => comps[Math.min(idx, comps.length - 1)]?.id ?? 'fuselage';

  const isFourEng = profile === 'bomber-4eng' || profile === 'bomber-twin-tail';
  const isTwinTail = profile === 'bomber-twin-tail';
  const isGull = profile === 'bomber-gullwing';
  const isElliptical = profile === 'fighter-elliptical';
  const isMustang = profile === 'fighter-mustang';
  const isRadial = profile === 'fighter-radial' || profile === 'fighter-zero';

  const fuselageLen = isFourEng ? 4.2 : 3.2;
  const fuselageRadius = isFourEng ? 0.34 : isRadial ? 0.24 : 0.2;

  // 1. Fuselage assembly (nose + mid + aft taper + optional belly scoop)
  const fuselageGroup = new THREE.Group();
  const points: THREE.Vector2[] = isFourEng
    ? [
        new THREE.Vector2(0.01, fuselageLen * 0.52),
        new THREE.Vector2(fuselageRadius * 0.65, fuselageLen * 0.44),
        new THREE.Vector2(fuselageRadius * 0.98, fuselageLen * 0.25),
        new THREE.Vector2(fuselageRadius, 0),
        new THREE.Vector2(fuselageRadius * 0.85, -fuselageLen * 0.26),
        new THREE.Vector2(fuselageRadius * 0.45, -fuselageLen * 0.48),
        new THREE.Vector2(0.04, -fuselageLen * 0.52),
      ]
    : [
        new THREE.Vector2(0.01, fuselageLen * 0.52),
        new THREE.Vector2(isRadial ? fuselageRadius * 0.92 : fuselageRadius * 0.52, fuselageLen * 0.42),
        new THREE.Vector2(fuselageRadius, fuselageLen * 0.16),
        new THREE.Vector2(fuselageRadius * 0.95, -fuselageLen * 0.08),
        new THREE.Vector2(fuselageRadius * 0.65, -fuselageLen * 0.32),
        new THREE.Vector2(fuselageRadius * 0.26, -fuselageLen * 0.5),
        new THREE.Vector2(0.02, -fuselageLen * 0.52),
      ];

  const fuseGeo = new THREE.LatheGeometry(points, 24);
  fuseGeo.rotateX(Math.PI / 2);
  const fuseMesh = new THREE.Mesh(fuseGeo, mats.primary);
  fuseMesh.castShadow = true;
  fuseMesh.receiveShadow = true;
  if (isFourEng) {
    fuseMesh.scale.set(0.9, 1.12, 1);
  } else {
    fuseMesh.scale.set(0.84, 1.06, 1);
  }
  fuselageGroup.add(fuseMesh);

  if (isMustang) {
    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.72), mats.secondary);
    scoop.position.set(0, -0.22, -0.22);
    scoop.castShadow = true;
    fuselageGroup.add(scoop);
  }

  tagSubGroup(fuselageGroup, pickComp(0), new THREE.Vector3(0, 0, 0), parts);
  root.add(fuselageGroup);

  // 2. Cockpit & Canopy / Flight Deck
  const canopyGroup = new THREE.Group();
  const canopyGeo = new THREE.CapsuleGeometry(isFourEng ? 0.19 : 0.13, isFourEng ? 0.36 : 0.42, 8, 16);
  canopyGeo.rotateX(Math.PI / 2);
  const canopy = new THREE.Mesh(canopyGeo, mats.glass);
  canopy.position.set(0, isFourEng ? 0.31 : 0.19, isFourEng ? 1.15 : 0.05);
  canopyGroup.add(canopy);

  if (isFourEng) {
    // Dorsal and ball turrets
    const dorsal = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), mats.glass);
    dorsal.position.set(0, 0.35, 0.2);
    canopyGroup.add(dorsal);
    const tailTurret = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), mats.glass);
    tailTurret.position.set(0, 0.04, -fuselageLen * 0.51);
    canopyGroup.add(tailTurret);
  }
  tagSubGroup(canopyGroup, pickComp(Math.min(1, comps.length - 1)), new THREE.Vector3(0, 0.65, 0), parts);
  root.add(canopyGroup);

  // 3. Engine / Propeller Assembly
  const engineGroup = new THREE.Group();
  const buildPropUnit = (x: number, y: number, z: number, blades = 3, scale = 1) => {
    const unit = new THREE.Group();
    unit.position.set(x, y, z);
    const cowl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16 * scale, 0.19 * scale, 0.28 * scale, 20),
      isRadial ? mats.secondary : mats.primary
    );
    cowl.rotation.x = Math.PI / 2;
    unit.add(cowl);

    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.09 * scale, 0.2 * scale, 16), mats.accent);
    spinner.rotation.x = Math.PI / 2;
    spinner.position.z = 0.2 * scale;
    unit.add(spinner);

    const disc = new THREE.Group();
    disc.position.z = 0.21 * scale;
    for (let b = 0; b < blades; b++) {
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.045 * scale, 0.42 * scale, 0.015 * scale),
        mats.rubber
      );
      blade.rotation.z = (b * Math.PI * 2) / blades;
      blade.position.set(
        Math.sin(-blade.rotation.z) * 0.19 * scale,
        Math.cos(blade.rotation.z) * 0.19 * scale,
        0
      );
      disc.add(blade);
    }
    unit.add(disc);
    return unit;
  };

  if (isFourEng) {
    engineGroup.add(buildPropUnit(-0.85, -0.02, 0.62, 3, 0.86));
    engineGroup.add(buildPropUnit(-1.55, 0.02, 0.48, 3, 0.86));
    engineGroup.add(buildPropUnit(0.85, -0.02, 0.62, 3, 0.86));
    engineGroup.add(buildPropUnit(1.55, 0.02, 0.48, 3, 0.86));
  } else {
    engineGroup.add(buildPropUnit(0, 0, fuselageLen * 0.48, isMustang || isFourEng ? 4 : 3, 1.05));
  }
  tagSubGroup(engineGroup, pickComp(0), new THREE.Vector3(0, 0, 0.85), parts);
  root.add(engineGroup);

  // 4. Main Wings (left & right separate explosion groups!)
  const wingSpan = isFourEng ? 2.65 : 1.78;
  const rootChord = isFourEng ? 0.85 : 0.68;

  const createWingShape = () => {
    const shape = new THREE.Shape();
    if (isElliptical) {
      shape.moveTo(0, rootChord * 0.48);
      shape.bezierCurveTo(wingSpan * 0.55, rootChord * 0.52, wingSpan * 0.96, rootChord * 0.25, wingSpan, 0);
      shape.bezierCurveTo(wingSpan * 0.94, -rootChord * 0.28, wingSpan * 0.48, -rootChord * 0.52, 0, -rootChord * 0.46);
      shape.closePath();
    } else if (isMustang) {
      shape.moveTo(0, rootChord * 0.42);
      shape.lineTo(wingSpan, rootChord * 0.16);
      shape.lineTo(wingSpan, -rootChord * 0.14);
      shape.lineTo(0, -rootChord * 0.45);
      shape.closePath();
    } else {
      shape.moveTo(0, rootChord * 0.44);
      shape.lineTo(wingSpan * 0.95, rootChord * 0.22);
      shape.quadraticCurveTo(wingSpan, 0, wingSpan * 0.95, -rootChord * 0.22);
      shape.lineTo(0, -rootChord * 0.42);
      shape.closePath();
    }
    return shape;
  };

  const wingShape = createWingShape();
  const extrudeSettings = {
    depth: 0.048,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  };

  const buildWingSide = (sign: 1 | -1) => {
    const wGroup = new THREE.Group();
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, extrudeSettings);
    wingGeo.rotateX(-Math.PI / 2);
    if (sign === -1) {
      wingGeo.scale(-1, 1, 1);
      // Invert normals fix cleanly via BufferGeometry flip fallback: use separate mirrored shape
    }
    const mesh = new THREE.Mesh(
      sign === 1
        ? wingGeo
        : (() => {
            const g = new THREE.ExtrudeGeometry(
              (() => {
                const s = new THREE.Shape();
                if (isElliptical) {
                  s.moveTo(0, -rootChord * 0.46);
                  s.bezierCurveTo(-wingSpan * 0.48, -rootChord * 0.52, -wingSpan * 0.94, -rootChord * 0.28, -wingSpan, 0);
                  s.bezierCurveTo(-wingSpan * 0.96, rootChord * 0.25, -wingSpan * 0.55, rootChord * 0.52, 0, rootChord * 0.48);
                  s.closePath();
                } else if (isMustang) {
                  s.moveTo(0, -rootChord * 0.45);
                  s.lineTo(-wingSpan, -rootChord * 0.14);
                  s.lineTo(-wingSpan, rootChord * 0.16);
                  s.lineTo(0, rootChord * 0.42);
                  s.closePath();
                } else {
                  s.moveTo(0, -rootChord * 0.42);
                  s.lineTo(-wingSpan * 0.95, -rootChord * 0.22);
                  s.quadraticCurveTo(-wingSpan, 0, -wingSpan * 0.95, rootChord * 0.22);
                  s.lineTo(0, rootChord * 0.44);
                  s.closePath();
                }
                return s;
              })(),
              extrudeSettings
            );
            g.rotateX(-Math.PI / 2);
            return g;
          })(),
      mats.primary
    );
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.position.set(0, isFourEng ? -0.02 : -0.1, isFourEng ? 0.22 : 0.34);
    mesh.rotation.z = sign * (isGull ? -0.09 : 0.065);
    wGroup.add(mesh);

    // Nationality marking roundel / wing panel
    const insignia = new THREE.Mesh(
      new THREE.CylinderGeometry(isFourEng ? 0.22 : 0.16, isFourEng ? 0.22 : 0.16, 0.012, 20),
      mats.accent
    );
    insignia.position.set(sign * wingSpan * 0.62, mesh.position.y + 0.068, mesh.position.z - 0.02);
    wGroup.add(insignia);

    // Fixed gear spats for Ju 87 Stuka
    if (isGull) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.14), mats.secondary);
      strut.position.set(sign * 0.55, -0.32, 0.38);
      wGroup.add(strut);
      const wheelSpat = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.24, 6, 12), mats.secondary);
      wheelSpat.rotation.x = Math.PI / 2;
      wheelSpat.position.set(sign * 0.55, -0.49, 0.42);
      wGroup.add(wheelSpat);
    }

    tagSubGroup(wGroup, pickComp(1), new THREE.Vector3(sign * 0.9, 0, 0), parts);
    return wGroup;
  };

  root.add(buildWingSide(1));
  root.add(buildWingSide(-1));

  // 5. Tail / Empennage
  const tailGroup = new THREE.Group();
  const hStab = new THREE.Mesh(
    new THREE.BoxGeometry(isFourEng ? 1.55 : 1.08, 0.04, 0.34),
    mats.secondary
  );
  hStab.position.set(0, 0.05, -fuselageLen * 0.43);
  hStab.castShadow = true;
  tailGroup.add(hStab);

  if (isTwinTail) {
    for (const s of [-1, 1]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.42, 0.34), mats.primary);
      fin.position.set(s * 0.72, 0.2, -fuselageLen * 0.43);
      fin.castShadow = true;
      tailGroup.add(fin);
    }
  } else {
    const finShape = new THREE.Shape();
    finShape.moveTo(0, 0);
    finShape.lineTo(0.45, 0);
    finShape.lineTo(0.25, 0.48);
    finShape.lineTo(0.04, 0.48);
    finShape.closePath();
    const finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.036, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 1 });
    finGeo.rotateY(Math.PI / 2);
    const fin = new THREE.Mesh(finGeo, mats.primary);
    fin.position.set(-0.018, 0.05, -fuselageLen * 0.34);
    fin.castShadow = true;
    tailGroup.add(fin);
  }
  tagSubGroup(tailGroup, pickComp(comps.length - 1), new THREE.Vector3(0, 0.2, -0.85), parts);
  root.add(tailGroup);

  return root;
}

function buildNavalModel(
  eq: WwiiEquipment,
  mats: MaterialRefs,
  parts: ExplodablePart[]
): THREE.Group {
  const root = new THREE.Group();
  const profile = eq.geometryProfile;
  const comps = eq.components;
  const pickComp = (idx: number) => comps[Math.min(idx, comps.length - 1)]?.id ?? 'hull';

  const isSub = profile === 'ship-submarine' || profile === 'ship-submarine-us';
  const isCarrier = profile === 'ship-carrier';
  const isDestroyer = profile === 'ship-destroyer';
  const isYamato = profile === 'ship-yamato';

  if (isSub) {
    // Submarine streamlined hull + saddle ballast tanks + conning tower
    const hullGroup = new THREE.Group();
    const hullLen = profile === 'ship-submarine-us' ? 4.4 : 3.9;
    const subMesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.22, hullLen, 10, 20),
      mats.primary
    );
    subMesh.rotation.x = Math.PI / 2;
    subMesh.scale.set(0.86, 1, 1.08);
    subMesh.castShadow = true;
    hullGroup.add(subMesh);

    const casing = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, hullLen * 0.92), mats.secondary);
    casing.position.set(0, 0.22, 0);
    hullGroup.add(casing);

    for (const s of [-1, 1]) {
      const saddle = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, hullLen * 0.55, 6, 12), mats.primary);
      saddle.rotation.x = Math.PI / 2;
      saddle.position.set(s * 0.16, 0.04, 0);
      hullGroup.add(saddle);
    }
    tagSubGroup(hullGroup, pickComp(0), new THREE.Vector3(0, -0.3, 0), parts);
    root.add(hullGroup);

    const towerGroup = new THREE.Group();
    const conning = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.68), mats.secondary);
    conning.position.set(0, 0.38, 0.2);
    conning.castShadow = true;
    towerGroup.add(conning);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.32, 8), mats.metal);
    scope.position.set(0, 0.65, 0.28);
    towerGroup.add(scope);
    tagSubGroup(towerGroup, pickComp(Math.min(1, comps.length - 1)), new THREE.Vector3(0, 0.7, 0), parts);
    root.add(towerGroup);

    const sternGroup = new THREE.Group();
    const planes = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.03, 0.2), mats.metal);
    planes.position.set(0, 0, -hullLen * 0.48);
    sternGroup.add(planes);
    tagSubGroup(sternGroup, pickComp(comps.length - 1), new THREE.Vector3(0, 0, -0.6), parts);
    root.add(sternGroup);

    return root;
  }

  // Surface warship hull built smoothly from Tapered extruded beam profile
  const shipLen = isDestroyer ? 3.8 : isYamato ? 4.9 : 4.5;
  const beam = isDestroyer ? 0.24 : isCarrier ? 0.56 : isYamato ? 0.52 : 0.42;

  const hullGroup = new THREE.Group();
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, shipLen * 0.52); // bow tip
  hullShape.bezierCurveTo(beam * 0.45, shipLen * 0.3, beam * 0.54, shipLen * 0.1, beam * 0.5, -shipLen * 0.38);
  hullShape.lineTo(beam * 0.34, -shipLen * 0.5);
  hullShape.lineTo(-beam * 0.34, -shipLen * 0.5);
  hullShape.bezierCurveTo(-beam * 0.54, shipLen * 0.1, -beam * 0.45, shipLen * 0.3, 0, shipLen * 0.52);
  hullShape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.3,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  hullGeo.rotateX(Math.PI / 2);
  const hullMesh = new THREE.Mesh(hullGeo, mats.primary);
  hullMesh.position.y = 0.2;
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  hullGroup.add(hullMesh);

  // Lower waterline boot-topping band
  const boot = new THREE.Mesh(new THREE.BoxGeometry(beam * 0.92, 0.08, shipLen * 0.84), mats.accent);
  boot.position.set(0, -0.08, -0.08);
  hullGroup.add(boot);

  tagSubGroup(hullGroup, pickComp(0), new THREE.Vector3(0, -0.45, 0), parts);
  root.add(hullGroup);

  if (isCarrier) {
    // Flight deck + starboard island + parked aircraft silhouettes
    const deckGroup = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(beam * 1.18, 0.05, shipLen * 0.92), mats.secondary);
    deck.position.set(0, 0.32, -0.02);
    deck.castShadow = true;
    deckGroup.add(deck);

    // Deck line markings
    const centerline = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.01, shipLen * 0.85), mats.accent);
    centerline.position.set(0, 0.35, -0.02);
    deckGroup.add(centerline);

    tagSubGroup(deckGroup, pickComp(0), new THREE.Vector3(0, 0.45, 0), parts);
    root.add(deckGroup);

    const islandGroup = new THREE.Group();
    const island = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.72), mats.primary);
    island.position.set(beam * 0.48, 0.54, 0.1);
    island.castShadow = true;
    islandGroup.add(island);
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.28, 12), mats.secondary);
    funnel.position.set(beam * 0.48, 0.72, -0.08);
    islandGroup.add(funnel);
    tagSubGroup(islandGroup, pickComp(1), new THREE.Vector3(0.5, 0.55, 0), parts);
    root.add(islandGroup);
  } else {
    // Superstructure + Bridge + Funnels
    const superGroup = new THREE.Group();
    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(beam * 0.55, isDestroyer ? 0.3 : 0.54, shipLen * 0.26),
      mats.primary
    );
    bridge.position.set(0, 0.46, 0.15);
    bridge.castShadow = true;
    superGroup.add(bridge);

    const mast = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.52, 8), mats.metal);
    mast.position.set(0, 0.88, 0.22);
    superGroup.add(mast);

    const f1 = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.32, 12), mats.secondary);
    f1.position.set(0, 0.62, -0.25);
    f1.rotation.x = -0.15;
    superGroup.add(f1);

    if (!isDestroyer) {
      const f2 = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.28, 12), mats.secondary);
      f2.position.set(0, 0.58, -0.58);
      f2.rotation.x = -0.15;
      superGroup.add(f2);
    }
    tagSubGroup(superGroup, pickComp(Math.min(1, comps.length - 1)), new THREE.Vector3(0, 0.7, 0), parts);
    root.add(superGroup);

    // Main Battery Turrets
    const turretGroup = new THREE.Group();
    const buildTurret = (zPos: number, yPos: number, barrels = 3) => {
      const tg = new THREE.Group();
      tg.position.set(0, yPos, zPos);
      const housing = new THREE.Mesh(
        new THREE.BoxGeometry(isDestroyer ? 0.12 : 0.22, 0.11, isDestroyer ? 0.15 : 0.24),
        mats.secondary
      );
      housing.castShadow = true;
      tg.add(housing);
      const count = isDestroyer ? 1 : barrels;
      for (let i = 0; i < count; i++) {
        const offset = (i - (count - 1) / 2) * 0.055;
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, isDestroyer ? 0.24 : 0.42, 8), mats.metal);
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(offset, 0.02, zPos > 0 ? 0.24 : -0.24);
        tg.add(barrel);
      }
      return tg;
    };

    const barrelCount = profile === 'ship-battleship' || profile === 'ship-battlecruiser' ? 2 : 3;
    turretGroup.add(buildTurret(shipLen * 0.31, 0.27, barrelCount));
    turretGroup.add(buildTurret(shipLen * 0.19, 0.36, barrelCount));
    turretGroup.add(buildTurret(-shipLen * 0.28, 0.27, barrelCount));
    if (!isDestroyer) {
      turretGroup.add(buildTurret(-shipLen * 0.17, 0.35, barrelCount));
    }
    tagSubGroup(turretGroup, pickComp(0), new THREE.Vector3(0, 0.45, 0.55), parts);
    root.add(turretGroup);
  }

  return root;
}

function buildTankModel(
  eq: WwiiEquipment,
  mats: MaterialRefs,
  parts: ExplodablePart[]
): THREE.Group {
  const root = new THREE.Group();
  const profile = eq.geometryProfile;
  const comps = eq.components;
  const pickComp = (idx: number) => comps[Math.min(idx, comps.length - 1)]?.id ?? 'hull';

  const isSloped = profile === 'tank-t34' || profile === 'tank-panther' || profile === 'tank-tiger2';
  const isTiger = profile === 'tank-tiger1' || profile === 'tank-tiger2';
  const isCasemate = profile === 'tank-semovente';
  const isChurchill = profile === 'tank-churchill';

  const hullLen = isChurchill ? 3.1 : isTiger ? 2.9 : 2.55;
  const hullW = isTiger ? 1.52 : 1.24;

  // 1. Lower & Upper Hull
  const hullGroup = new THREE.Group();
  const lowerHull = new THREE.Mesh(
    new THREE.BoxGeometry(hullW * 0.72, 0.42, hullLen * 0.9),
    mats.secondary
  );
  lowerHull.position.set(0, 0.12, 0);
  lowerHull.castShadow = true;
  lowerHull.receiveShadow = true;
  hullGroup.add(lowerHull);

  const upperDeck = new THREE.Mesh(
    new THREE.BoxGeometry(hullW, 0.28, hullLen * 0.84),
    mats.primary
  );
  upperDeck.position.set(0, 0.42, -0.05);
  upperDeck.castShadow = true;
  upperDeck.receiveShadow = true;
  hullGroup.add(upperDeck);

  // Front glacis slope
  const glacis = new THREE.Mesh(
    new THREE.BoxGeometry(hullW * 0.98, 0.28, 0.58),
    mats.primary
  );
  glacis.position.set(0, 0.32, hullLen * 0.42);
  glacis.rotation.x = isSloped ? -0.78 : -0.45;
  glacis.castShadow = true;
  hullGroup.add(glacis);

  // Side skirts on Panzer IV / Tiger
  if (profile === 'tank-panzer4' || profile === 'tank-panther') {
    for (const s of [-1, 1]) {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.32, hullLen * 0.82), mats.secondary);
      skirt.position.set(s * (hullW * 0.54), 0.24, 0);
      hullGroup.add(skirt);
    }
  }

  tagSubGroup(hullGroup, pickComp(1), new THREE.Vector3(0, 0, 0.4), parts);
  root.add(hullGroup);

  // 2. Track Assemblies & Roadwheels (Left + Right)
  const buildTrackSide = (sign: 1 | -1) => {
    const tGroup = new THREE.Group();
    const xPos = sign * (hullW * 0.46);
    const trackFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.42, hullLen * 0.98),
      mats.rubber
    );
    trackFrame.position.set(xPos, 0.04, 0);
    trackFrame.castShadow = true;
    tGroup.add(trackFrame);

    const wheelCount = isChurchill ? 8 : isTiger ? 7 : 5;
    for (let i = 0; i < wheelCount; i++) {
      const z = -hullLen * 0.4 + (i / (wheelCount - 1)) * (hullLen * 0.8);
      const wheel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.17, 0.17, 0.3, 16),
        mats.secondary
      );
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(xPos, -0.02, z);
      tGroup.add(wheel);
    }

    tagSubGroup(tGroup, pickComp(Math.min(2, comps.length - 1)), new THREE.Vector3(sign * 0.72, -0.22, 0), parts);
    return tGroup;
  };
  root.add(buildTrackSide(-1));
  root.add(buildTrackSide(1));

  // 3. Turret or Fixed Casemate & Main Cannon
  const turretGroup = new THREE.Group();
  if (isCasemate) {
    const casemate = new THREE.Mesh(new THREE.BoxGeometry(hullW * 0.76, 0.34, 1.05), mats.primary);
    casemate.position.set(0, 0.7, 0.08);
    casemate.castShadow = true;
    turretGroup.add(casemate);
    const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 0.88, 12), mats.metal);
    gun.rotation.x = Math.PI / 2;
    gun.position.set(0, 0.68, 0.95);
    gun.castShadow = true;
    turretGroup.add(gun);
  } else {
    const turretRadius = isTiger ? 0.56 : 0.44;
    const turretMesh =
      profile === 'tank-sherman' || profile === 'tank-t34'
        ? new THREE.Mesh(new THREE.CylinderGeometry(turretRadius * 0.82, turretRadius, 0.42, 16), mats.primary)
        : new THREE.Mesh(new THREE.BoxGeometry(turretRadius * 1.75, 0.42, turretRadius * 2.15), mats.primary);
    turretMesh.position.set(0, 0.76, 0.08);
    turretMesh.castShadow = true;
    turretGroup.add(turretMesh);

    const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.17, 0.14, 12), mats.secondary);
    cupola.position.set(-0.18, 1.0, -0.04);
    turretGroup.add(cupola);

    const mantlet = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.22), mats.secondary);
    mantlet.position.set(0, 0.76, 0.56);
    turretGroup.add(mantlet);

    const barrelLen =
      profile === 'tank-panther' || profile === 'tank-tiger2'
        ? 1.78
        : profile === 'tank-tiger1' || profile === 'tank-panzer4'
          ? 1.48
          : 1.12;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.056, barrelLen, 14), mats.metal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.76, 0.56 + barrelLen * 0.48);
    barrel.castShadow = true;
    turretGroup.add(barrel);

    if (profile === 'tank-tiger1' || profile === 'tank-tiger2' || profile === 'tank-panther' || profile === 'tank-panzer4') {
      const muzzleBrake = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.14, 12), mats.metal);
      muzzleBrake.rotation.x = Math.PI / 2;
      muzzleBrake.position.set(0, 0.76, 0.56 + barrelLen);
      turretGroup.add(muzzleBrake);
    }
  }

  tagSubGroup(turretGroup, pickComp(0), new THREE.Vector3(0, 0.75, 0), parts);
  root.add(turretGroup);

  return root;
}

export const WwiiTech3DViewer: React.FC<WwiiTech3DViewerProps> = ({
  equipment,
  selectedComponentId,
  onSelectComponent,
  activePaintScheme,
  onSelectPaintScheme,
  isDarkTheme,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [exploded, setExploded] = useState(false);
  const [viewMode, setViewMode] = useState<'3d' | 'blueprint'>('3d');
  const [webglError, setWebglError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [projectedPins, setProjectedPins] = useState<
    { id: string; name: string; x: number; y: number; visible: boolean }[]
  >([]);

  const explodedRef = useRef(false);
  explodedRef.current = exploded;

  const selectedIdRef = useRef<string | null>(selectedComponentId);
  selectedIdRef.current = selectedComponentId;

  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const matsRef = useRef<MaterialRefs | null>(null);

  const presets = useMemo(() => getCameraPresets(equipment.category), [equipment.category]);

  // Apply paint scheme smoothly without destroying WebGL context
  useEffect(() => {
    const mats = matsRef.current;
    if (!mats) return;
    mats.primary.color.set(activePaintScheme.primaryHex);
    mats.secondary.color.set(activePaintScheme.secondaryHex);
    mats.accent.color.set(activePaintScheme.accentHex);
  }, [activePaintScheme]);

  // Fullscreen listener
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (el.requestFullscreen) {
      el.requestFullscreen().catch(() => {});
    }
  }, []);

  const applyCameraPreset = useCallback((preset: FocusPreset) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    cam.position.set(...preset.pos);
    ctrl.target.set(...preset.target);
    ctrl.update();
  }, []);

  useEffect(() => {
    if (viewMode !== '3d') return;
    const host = mountRef.current;
    if (!host) return;

    setWebglError(null);
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: true,
      });
    } catch {
      setWebglError('Hardware 3D context unavailable — viewing orthographic blueprint.');
      return;
    }

    const width = Math.max(host.clientWidth, 320);
    const height = Math.max(host.clientHeight, 320);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = pmrem.fromScene(roomEnv, 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    const defaultPreset = getCameraPresets(equipment.category)[0];
    camera.position.set(...defaultPreset.pos);
    cameraRef.current = camera;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.minDistance = 1.6;
    controls.maxDistance = 11;
    controls.target.set(...defaultPreset.target);
    controls.update();
    controlsRef.current = controls;

    // Museum studio lighting
    const hemi = new THREE.HemisphereLight('#f8fafc', '#1e293b', 0.65);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fff7ed', 2.2);
    sun.position.set(5, 8, 5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    const rim = new THREE.DirectionalLight('#93c5fd', 0.85);
    rim.position.set(-5, 3, -5);
    scene.add(rim);

    // Subtle museum display plinth & reference grid
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.35, 0.08, 48),
      new THREE.MeshStandardMaterial({
        color: isDarkTheme ? '#0f172a' : '#261e16',
        roughness: 0.78,
        metalness: 0.15,
      })
    );
    plinth.position.y = -0.78;
    plinth.receiveShadow = true;
    scene.add(plinth);

    const grid = new THREE.GridHelper(6.2, 16, '#64748b', '#334155');
    grid.position.y = -0.735;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.25;
    scene.add(grid);

    const bumpTex = createBrushedMetalBump();
    const mats: MaterialRefs = {
      primary: new THREE.MeshStandardMaterial({
        color: activePaintScheme.primaryHex,
        roughness: 0.56,
        metalness: 0.32,
        bumpMap: bumpTex,
        bumpScale: 0.008,
      }),
      secondary: new THREE.MeshStandardMaterial({
        color: activePaintScheme.secondaryHex,
        roughness: 0.62,
        metalness: 0.26,
        bumpMap: bumpTex,
        bumpScale: 0.006,
      }),
      accent: new THREE.MeshStandardMaterial({
        color: activePaintScheme.accentHex,
        roughness: 0.45,
        metalness: 0.2,
      }),
      metal: new THREE.MeshStandardMaterial({
        color: '#64748b',
        roughness: 0.34,
        metalness: 0.78,
      }),
      glass: new THREE.MeshPhysicalMaterial({
        color: '#bae6fd',
        roughness: 0.08,
        metalness: 0.1,
        transmission: 0.55,
        transparent: true,
        opacity: 0.78,
      }),
      rubber: new THREE.MeshStandardMaterial({
        color: '#1c1917',
        roughness: 0.9,
        metalness: 0.05,
      }),
    };
    matsRef.current = mats;

    const explodableParts: ExplodablePart[] = [];
    const modelGroup =
      equipment.category === 'aircraft'
        ? buildAircraftModel(equipment, mats, explodableParts)
        : equipment.category === 'naval'
          ? buildNavalModel(equipment, mats, explodableParts)
          : buildTankModel(equipment, mats, explodableParts);

    if (equipment.category === 'tank') {
      modelGroup.position.y = -0.45;
    } else if (equipment.category === 'naval') {
      modelGroup.position.y = -0.22;
    } else {
      modelGroup.position.y = 0.08;
    }
    scene.add(modelGroup);

    // Subtle selection aura ring synced to selected component
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(0.16, 0.22, 24),
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    );
    halo.visible = false;
    scene.add(halo);

    // Raycast click to pick components directly on 3D mesh
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      downPos = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(modelGroup.children, true);
      const hitWithId = hits.find((h) => h.object.userData.componentId);
      if (hitWithId) {
        onSelectComponent(String(hitWithId.object.userData.componentId));
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('Graphics context paused by browser — switched to 2D schematic.');
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const onResize = () => {
      if (!host) return;
      const w = Math.max(host.clientWidth, 300);
      const h = Math.max(host.clientHeight, 300);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(host);

    let raf = 0;
    let explodeProgress = 0;
    let frameCount = 0;
    const tempVec = new THREE.Vector3();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const targetExp = explodedRef.current ? 1 : 0;
      explodeProgress += (targetExp - explodeProgress) * 0.12;

      for (const part of explodableParts) {
        part.group.position.copy(part.basePos).addScaledVector(part.explodeDelta, explodeProgress);
      }

      // Position halo over active selected component anchor
      const activeComp = equipment.components.find((c) => c.id === selectedIdRef.current);
      if (activeComp) {
        halo.visible = true;
        halo.position.set(
          activeComp.anchor3D[0] * (1 + explodeProgress * 0.4),
          activeComp.anchor3D[1] + modelGroup.position.y + explodeProgress * 0.25,
          activeComp.anchor3D[2] * (1 + explodeProgress * 0.4)
        );
        halo.lookAt(camera.position);
      } else {
        halo.visible = false;
      }

      controls.update();
      renderer.render(scene, camera);

      // Update projected 2D overlay labels periodically (every 3 frames) for butter-smooth React state
      frameCount++;
      if (frameCount % 3 === 0) {
        const rect = renderer.domElement.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const nextPins = equipment.components.map((comp) => {
            tempVec.set(
              comp.anchor3D[0] * (1 + explodeProgress * 0.45),
              comp.anchor3D[1] + modelGroup.position.y + explodeProgress * 0.25,
              comp.anchor3D[2] * (1 + explodeProgress * 0.45)
            );
            tempVec.project(camera);
            const inFront = tempVec.z < 1 && tempVec.z > -1;
            return {
              id: comp.id,
              name: comp.name,
              x: ((tempVec.x + 1) / 2) * rect.width,
              y: ((-tempVec.y + 1) / 2) * rect.height,
              visible: inFront,
            };
          });
          setProjectedPins(nextPins);
        }
      }
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      bumpTex.dispose();
      envTex.dispose();
      roomEnv.dispose();
      pmrem.dispose();
      renderer.dispose();
      matsRef.current = null;
    };
  }, [equipment.id, viewMode, isDarkTheme]);

  const showBlueprint = viewMode === 'blueprint' || Boolean(webglError);

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative rounded-2xl border overflow-hidden flex flex-col',
        isFullscreen ? 'h-screen w-screen rounded-none' : 'h-[430px] sm:h-[490px]',
        isDarkTheme
          ? 'bg-[#090d14] border-cyan-900/50 text-slate-100'
          : 'bg-[#17120c] border-amber-900/50 text-amber-50'
      )}
    >
      {/* Top Toolbar */}
      <div
        className={cn(
          'flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b z-10',
          isDarkTheme ? 'bg-slate-950/90 border-slate-800' : 'bg-[#211810]/95 border-amber-900/40'
        )}
      >
        <div className="flex items-center gap-2">
          <Cuboid size={15} className={isDarkTheme ? 'text-cyan-400' : 'text-amber-400'} />
          <span className="text-xs font-bold tracking-wider uppercase">{equipment.designation}</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setExploded((v) => !v)}
            className={cn(
              'px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer',
              exploded
                ? isDarkTheme
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                  : 'bg-amber-600/30 border-amber-400 text-amber-100'
                : 'border-slate-700 hover:border-slate-500 text-slate-300'
            )}
          >
            <Layers size={13} />
            {exploded ? 'Assemble' : 'Exploded View'}
          </button>

          <button
            type="button"
            onClick={() => setViewMode((m) => (m === '3d' ? 'blueprint' : '3d'))}
            className="px-2.5 py-1 rounded text-xs font-semibold flex items-center gap-1.5 border border-slate-700 hover:border-slate-500 text-slate-300 cursor-pointer"
          >
            <Grid3X3 size={13} />
            {showBlueprint ? '3D Model' : 'Blueprint'}
          </button>

          <button
            type="button"
            onClick={() => applyCameraPreset(presets[0])}
            title="Reset camera angle"
            className="p-1.5 rounded border border-slate-700 hover:border-slate-500 text-slate-300 cursor-pointer"
          >
            <RotateCcw size={13} />
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen 3D study'}
            className="p-1.5 rounded border border-slate-700 hover:border-slate-500 text-slate-300 cursor-pointer"
          >
            {isFullscreen ? <Minimize2 size={13} /> : <Maximize2 size={13} />}
          </button>
        </div>
      </div>

      {/* Main Viewport Stage */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        {!showBlueprint ? (
          <>
            <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
            {/* Projected clickable pins */}
            {projectedPins.map((pin, idx) => {
              if (!pin.visible) return null;
              const isSelected = selectedComponentId === pin.id;
              return (
                <button
                  key={pin.id}
                  type="button"
                  onClick={() => onSelectComponent(isSelected ? null : pin.id)}
                  style={{ left: `${pin.x}px`, top: `${pin.y}px` }}
                  className={cn(
                    'absolute -translate-x-1/2 -translate-y-1/2 z-10 px-2 py-0.5 rounded text-[11px] font-bold transition-all shadow-lg border cursor-pointer whitespace-nowrap',
                    isSelected
                      ? isDarkTheme
                        ? 'bg-cyan-400 text-slate-950 border-white scale-105'
                        : 'bg-amber-400 text-stone-950 border-white scale-105'
                      : 'bg-slate-950/85 text-slate-100 border-slate-600/80 hover:border-cyan-400'
                  )}
                >
                  {idx + 1}. {pin.name.split('&')[0].trim()}
                </button>
              );
            })}
          </>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-slate-950 text-sky-200 relative">
            {webglError && (
              <p className="text-xs text-amber-300 mb-3 text-center">{webglError}</p>
            )}
            <svg viewBox="0 0 600 240" className="w-full max-w-xl h-auto border border-sky-800/60 bg-[#07182b] p-3">
              <defs>
                <pattern id="bpGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(56,189,248,0.16)" strokeWidth="0.7" />
                </pattern>
              </defs>
              <rect width="600" height="240" fill="url(#bpGrid)" />
              {equipment.category === 'aircraft' && (
                <g stroke="#38bdf8" strokeWidth="1.8" fill="rgba(56,189,248,0.12)">
                  <path d="M 300 28 L 316 80 L 520 112 L 520 132 L 318 148 L 312 198 L 368 214 L 368 224 L 300 218 L 232 224 L 232 214 L 288 198 L 282 148 L 80 132 L 80 112 L 284 80 Z" />
                </g>
              )}
              {equipment.category === 'naval' && (
                <g stroke="#38bdf8" strokeWidth="1.8" fill="rgba(56,189,248,0.12)">
                  <path d="M 55 150 L 95 178 L 515 178 L 545 140 L 420 140 L 385 104 L 245 104 L 220 140 L 55 140 Z" />
                  <rect x="275" y="70" width="55" height="34" />
                  <line x1="150" y1="128" x2="88" y2="120" strokeWidth="2.5" />
                  <line x1="465" y1="128" x2="525" y2="120" strokeWidth="2.5" />
                </g>
              )}
              {equipment.category === 'tank' && (
                <g stroke="#38bdf8" strokeWidth="1.8" fill="rgba(56,189,248,0.12)">
                  <rect x="145" y="138" width="290" height="52" rx="22" />
                  <path d="M 165 138 L 195 104 L 405 104 L 425 138 Z" />
                  <path d="M 225 104 L 245 64 L 355 64 L 372 104 Z" />
                  <line x1="365" y1="82" x2="525" y2="82" strokeWidth="4" />
                </g>
              )}
              <text x="14" y="226" fill="#7dd3fc" fontSize="11" fontFamily="monospace">
                TECHNICAL ARCHIVAL PLATE · {equipment.designation.toUpperCase()}
              </text>
            </svg>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {equipment.components.map((comp: WwiiEquipmentComponent, idx: number) => (
                <button
                  key={comp.id}
                  type="button"
                  onClick={() => onSelectComponent(comp.id)}
                  className={cn(
                    'px-2.5 py-1 rounded text-xs font-semibold border cursor-pointer',
                    selectedComponentId === comp.id
                      ? 'bg-sky-500 text-slate-950 border-white'
                      : 'border-sky-800 text-sky-200 hover:border-sky-400'
                  )}
                >
                  {idx + 1}. {comp.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Camera Presets & Paint Scheme Bar */}
      <div
        className={cn(
          'flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-t text-xs',
          isDarkTheme ? 'bg-slate-950/90 border-slate-800' : 'bg-[#211810]/95 border-amber-900/40'
        )}
      >
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-[11px] uppercase tracking-wider opacity-70 mr-1 flex items-center gap-1">
            <Compass size={12} /> Camera:
          </span>
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyCameraPreset(p)}
              className="px-2 py-0.5 rounded border border-slate-700 hover:border-cyan-400 text-[11px] text-slate-200 cursor-pointer"
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] uppercase tracking-wider opacity-70 flex items-center gap-1">
            <Palette size={12} /> Livery:
          </span>
          {equipment.paintSchemes.map((scheme) => {
            const active = activePaintScheme.id === scheme.id;
            return (
              <button
                key={scheme.id}
                type="button"
                onClick={() => onSelectPaintScheme(scheme)}
                className={cn(
                  'px-2 py-0.5 rounded border text-[11px] flex items-center gap-1.5 cursor-pointer',
                  active
                    ? 'border-amber-400 bg-amber-500/20 text-white font-semibold'
                    : 'border-slate-700 text-slate-300 hover:border-slate-500'
                )}
              >
                <span
                  className="w-2.5 h-2.5 rounded-sm inline-block border border-white/40"
                  style={{ backgroundColor: scheme.primaryHex }}
                />
                {scheme.name.split('(')[0].trim()}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive cue */}
      <div className="px-3.5 py-1 bg-black/50 text-[11px] text-slate-400 flex items-center justify-between">
        <span>Drag to orbit 360° · Scroll to zoom · Click numbered assemblies</span>
        <span className="flex items-center gap-1">
          <Eye size={11} /> Educational non-operational exterior & assembly study
        </span>
      </div>
    </div>
  );
};
