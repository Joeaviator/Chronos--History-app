import * as THREE from 'three';
import {
  buildCypressTree,
  buildUmbrellaPine,
  createSurfacePbrMaps,
} from '../wwii/envRealismUtils';

export interface RomanContextResult {
  group: THREE.Group;
  dispose: () => void;
}

/**
 * Builds an authentic Ancient Roman urban context directly around the Flavian Amphitheatre
 * (Colosseum) — strictly pre-modern:
 * - Basalt polygonal flagstone streets (Via Sacra / Via Triumphalis) & travertine kerbs
 * - Meta Sudans conical fountain landmark
 * - Monumental triple-bay Triumphal Arch silhouette (inspired by Arch of Constantine / Titus)
 * - Brick-faced opus testaceum tabernae, colonnades & terracotta-roofed insulae
 * - Mediterranean umbrella pines (Pinus pinea) & Italian cypress groves
 */
export function buildAncientRomanContext(): RomanContextResult {
  const group = new THREE.Group();
  group.name = 'ancient_roman_context';
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Paired procedural Ancient Roman materials
  const basaltMaps = createSurfacePbrMaps('cobble', 801, 512, 8);
  const brickMaps = createSurfacePbrMaps('brick', 802, 512, 3);
  const plasterMaps = createSurfacePbrMaps('plaster', 803, 512, 2);
  const soilMaps = createSurfacePbrMaps('soil', 804, 512, 12);
  [basaltMaps, brickMaps, plasterMaps, soilMaps].forEach((m) => {
    track(m.map);
    track(m.bumpMap);
    track(m.roughnessMap);
  });

  const basaltMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x5c5b59,
      map: basaltMaps.map,
      bumpMap: basaltMaps.bumpMap,
      bumpScale: 0.14,
      roughnessMap: basaltMaps.roughnessMap,
      roughness: 0.80,
      metalness: 0.06,
    })
  );

  const brickMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x9b5a42,
      map: brickMaps.map,
      bumpMap: brickMaps.bumpMap,
      bumpScale: 0.10,
      roughnessMap: brickMaps.roughnessMap,
      roughness: 0.90,
    })
  );

  const stuccoMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd9cbb0,
      map: plasterMaps.map,
      bumpMap: plasterMaps.bumpMap,
      bumpScale: 0.05,
      roughnessMap: plasterMaps.roughnessMap,
      roughness: 0.88,
    })
  );

  const travertineMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xcab898,
      map: plasterMaps.map,
      bumpMap: plasterMaps.bumpMap,
      bumpScale: 0.06,
      roughness: 0.82,
    })
  );

  const roofTileMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x9a4b33,
      roughness: 0.86,
      metalness: 0.02,
    })
  );

  const waterMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x1b6c7a,
      roughness: 0.10,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.84,
    })
  );

  const darkVoidMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1b1612,
      roughness: 0.96,
    })
  );

  // 1. Basalt polygonal paved ceremonial avenues radiating past the Colosseum
  // East–West Via Sacra axis & North–South Via Triumphalis avenue
  const addPavedRoad = (w: number, len: number, x: number, z: number, rotY = 0) => {
    const road = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.08, len)), basaltMat);
    road.position.set(x, 0.05, z);
    road.rotation.y = rotY;
    road.receiveShadow = true;
    group.add(road);

    // Raised travertine stone kerbs flanking road
    for (const s of [-1, 1]) {
      const kerb = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.16, len)), travertineMat);
      kerb.position.set(
        x + Math.cos(rotY) * s * (w * 0.5 + 0.18),
        0.09,
        z - Math.sin(rotY) * s * (w * 0.5 + 0.18)
      );
      kerb.rotation.y = rotY;
      kerb.receiveShadow = true;
      group.add(kerb);
    }
  };
  // East–West Via Sacra axis & North–South Via Triumphalis avenue (clear of Colosseum apron)
  addPavedRoad(4.6, 30, 31.8, 0.2, Math.PI / 2); // East approach avenue (x = 16.8..46.8)
  addPavedRoad(4.4, 28, -30.8, 0.0, Math.PI / 2); // West Via Sacra towards Forum (x = -44.8..-16.8)
  addPavedRoad(4.2, 32, 0, -29.2, 0); // North Caelian/Esquiline slope road (z = -45.2..-13.2)
  addPavedRoad(4.2, 32, 0, 29.2, 0); // South Via Triumphalis (z = 13.2..45.2)

  // 2. Meta Sudans — Iconic Roman conical fountain outside the west-southwest facade
  const metaGroup = new THREE.Group();
  metaGroup.position.set(-18.5, 0.06, 9.2);
  const basinOuter = new THREE.Mesh(
    track(new THREE.CylinderGeometry(3.4, 3.6, 0.55, 28)),
    travertineMat
  );
  basinOuter.position.y = 0.27;
  basinOuter.receiveShadow = true;
  basinOuter.castShadow = true;
  metaGroup.add(basinOuter);
  const basinWater = new THREE.Mesh(
    track(new THREE.CylinderGeometry(2.85, 2.85, 0.12, 24)),
    waterMat
  );
  basinWater.position.y = 0.50;
  metaGroup.add(basinWater);
  const coneBase = new THREE.Mesh(
    track(new THREE.CylinderGeometry(1.15, 1.45, 0.9, 20)),
    brickMat
  );
  coneBase.position.y = 0.72;
  metaGroup.add(coneBase);
  const coneSpire = new THREE.Mesh(
    track(new THREE.ConeGeometry(1.12, 4.4, 20)),
    brickMat
  );
  coneSpire.position.y = 3.2;
  coneSpire.castShadow = true;
  metaGroup.add(coneSpire);
  const finial = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.28, 12, 10)),
    travertineMat
  );
  finial.position.y = 5.45;
  metaGroup.add(finial);
  group.add(metaGroup);

  // 3. Monumental Triple-Bay Triumphal Arch (inspired by Arch of Constantine, SW corner)
  const archGroup = new THREE.Group();
  archGroup.position.set(-22.5, 0.04, 17.5);
  archGroup.rotation.y = Math.PI * 0.18;
  // Four piers creating central main bay + 2 side bays
  const pierXs = [-5.1, -2.1, 2.1, 5.1];
  pierXs.forEach((px) => {
    const pier = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.45, 5.8, 3.2)),
      travertineMat
    );
    pier.position.set(px, 2.9, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    archGroup.add(pier);
    // Engaged Corinthian columns on outer faces
    for (const sz of [-1.72, 1.72]) {
      const col = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.22, 0.26, 4.9, 10)),
        stuccoMat
      );
      col.position.set(px, 2.9, sz);
      archGroup.add(col);
    }
  });
  // Attic entablature & inscription block spanning entire arch
  const archHeader = new THREE.Mesh(
    track(new THREE.BoxGeometry(12.2, 2.4, 3.35)),
    travertineMat
  );
  archHeader.position.set(0, 7.0, 0);
  archHeader.castShadow = true;
  archGroup.add(archHeader);
  // Cornice lip
  const cornice = new THREE.Mesh(
    track(new THREE.BoxGeometry(12.7, 0.42, 3.7)),
    stuccoMat
  );
  cornice.position.set(0, 8.35, 0);
  archGroup.add(cornice);
  // Dark barrel arch recess suggestion for depth
  const centerVault = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.75, 4.1, 2.95)),
    darkVoidMat
  );
  centerVault.position.set(0, 2.05, 0);
  centerVault.visible = false; // keep arch open so sightlines remain crisp
  archGroup.add(centerVault);
  // Arch spandrel lintels closing top of side bays
  for (const sx of [-3.6, 3.6]) {
    const lintel = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.55, 1.8, 3.1)),
      travertineMat
    );
    lintel.position.set(sx, 4.9, 0);
    archGroup.add(lintel);
  }
  const mainLintel = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.8, 0.9, 3.1)),
    travertineMat
  );
  mainLintel.position.set(0, 5.35, 0);
  archGroup.add(mainLintel);
  group.add(archGroup);

  // 4. Flanking Ancient Roman urban blocks (opus testaceum tabernae & terracotta insulae)
  const addRomanInsula = (x: number, z: number, w: number, h: number, d: number, rotY: number, useBrick: boolean) => {
    const bGroup = new THREE.Group();
    const mat = useBrick ? brickMat : stuccoMat;
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), mat);
    body.position.y = h * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    bGroup.add(body);

    // Pitched Roman terracotta tiled roof
    const roofH = Math.max(1.4, Math.min(2.6, Math.min(w, d) * 0.28));
    const roofGeo = track(new THREE.ConeGeometry(Math.hypot(w, d) * 0.53, roofH, 4));
    roofGeo.rotateY(Math.PI / 4);
    roofGeo.scale(w / Math.hypot(w, d) * 1.44, 1, d / Math.hypot(w, d) * 1.44);
    const roof = new THREE.Mesh(roofGeo, roofTileMat);
    roof.position.y = h + roofH * 0.48;
    roof.castShadow = true;
    bGroup.add(roof);

    // Ground-floor arched shopfronts (tabernae openings)
    const archCount = Math.max(2, Math.floor(w / 2.6));
    for (let i = 0; i < archCount; i++) {
      const ox = ((i + 0.5) / archCount - 0.5) * (w - 1.4);
      const opening = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 2.0, 0.14)), darkVoidMat);
      opening.position.set(ox, 1.05, d * 0.5 + 0.02);
      bGroup.add(opening);
    }

    // Upper window recesses
    const floors = h > 6.5 ? 2 : 1;
    for (let f = 0; f < floors; f++) {
      const wy = 3.8 + f * 2.5;
      if (wy > h - 1.0) continue;
      for (let i = 0; i < archCount; i++) {
        const ox = ((i + 0.5) / archCount - 0.5) * (w - 1.4);
        const win = new THREE.Mesh(track(new THREE.BoxGeometry(0.75, 1.05, 0.12)), darkVoidMat);
        win.position.set(ox, wy, d * 0.5 + 0.02);
        bGroup.add(win);
      }
    }

    bGroup.position.set(x, 0.02, z);
    bGroup.rotation.y = rotY;
    group.add(bGroup);
  };

  // Perimeter Roman quarter blocks set well outside the Colosseum ambulatory ring (radius >= 24 m)
  addRomanInsula(-24, -18, 12.5, 6.2, 6.8, 0.22, true);
  addRomanInsula(-10, -24, 14.0, 7.6, 6.4, 0.04, false);
  addRomanInsula(14, -24, 13.0, 6.0, 6.2, -0.08, true);
  addRomanInsula(27, -15, 11.5, 7.2, 6.8, -1.25, false);
  addRomanInsula(28, 13, 12.8, 5.8, 6.5, -1.78, true);
  addRomanInsula(13, 24, 14.2, 6.8, 6.2, Math.PI + 0.06, false);
  addRomanInsula(-9, 25, 11.8, 5.4, 6.0, Math.PI - 0.05, true);

  // Classical portico colonnade stub facing the Colosseum from the north-west terrace
  const porticoGroup = new THREE.Group();
  porticoGroup.position.set(-28, 0.04, -5);
  porticoGroup.rotation.y = Math.PI / 2;
  const stylobate = new THREE.Mesh(track(new THREE.BoxGeometry(14.0, 0.65, 3.6)), travertineMat);
  stylobate.position.y = 0.32;
  porticoGroup.add(stylobate);
  for (let c = -3; c <= 3; c++) {
    const col = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.34, 4.6, 12)), travertineMat);
    col.position.set(c * 1.9, 2.95, 1.1);
    col.castShadow = true;
    porticoGroup.add(col);
  }
  const entab = new THREE.Mesh(track(new THREE.BoxGeometry(14.4, 0.72, 3.8)), stuccoMat);
  entab.position.y = 5.55;
  porticoGroup.add(entab);
  group.add(porticoGroup);

  // 5. Distant Aqueduct ruin spur (Aqua Claudia / Nero's Caelian branch silhouette)
  const aqSpur = new THREE.Group();
  aqSpur.position.set(34, 0.04, 24);
  aqSpur.rotation.y = -0.35;
  for (let i = 0; i < 6; i++) {
    const pier = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 8.2, 1.8)), brickMat);
    pier.position.set(i * 4.2, 4.1, 0);
    pier.castShadow = true;
    aqSpur.add(pier);
  }
  const specus = new THREE.Mesh(track(new THREE.BoxGeometry(24.5, 1.6, 1.9)), brickMat);
  specus.position.set(10.5, 8.8, 0);
  aqSpur.add(specus);
  group.add(aqSpur);

  // 6. Authentic Mediterranean flora — umbrella pines & Italian cypresses
  const pinePositions: Array<[number, number, number]> = [
    [-21, 5, 10.6],
    [-29, 14, 11.8],
    [22, -20, 10.2],
    [24, 19, 11.4],
    [-16, -18, 9.8],
    [2, -29, 11.2],
    [18, 28, 10.8],
    [-2, 29, 10.0],
  ];
  pinePositions.forEach(([x, z, h], i) => {
    const pine = buildUmbrellaPine(9100 + i * 29, h);
    pine.position.set(x, 0.04, z);
    group.add(pine);
  });

  const cypressPositions: Array<[number, number, number]> = [
    [-19.5, 13.8, 8.4],
    [-25.2, 8.6, 9.2],
    [22.4, -7.2, 8.8],
    [23.5, 7.6, 7.9],
    [-4.8, -21.2, 8.6],
    [6.2, -21.8, 9.0],
    [21.6, 21.2, 8.2],
    [-14.5, 22.8, 8.7],
  ];
  cypressPositions.forEach(([x, z, h], i) => {
    const cy = buildCypressTree(9200 + i * 37, h);
    cy.position.set(x, 0.04, z);
    group.add(cy);
  });

  return {
    group,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
