import * as THREE from 'three';
import {
  buildBroadleafTree,
  buildLayeredConifer,
  buildRainPuddle,
  buildVillageHouse,
  createSurfacePbrMaps,
} from './envRealismUtils';

export type PantherEnvPresetId =
  | 'western-village'
  | 'eastern-countryside'
  | 'forest-edge'
  | 'winter-front'
  | 'museum';

export interface PantherEnvPreset {
  id: PantherEnvPresetId;
  label: string;
  shortLabel: string;
  terrainSurfaceLabel: string;
  subtitle: string;
  skyColor: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  sunColor: string;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  fillColor: string;
  fillIntensity: number;
  weathering: number;
  dustTint: string;
}

export const PANTHER_ENV_PRESETS: PantherEnvPreset[] = [
  {
    id: 'western-village',
    label: 'Western European Village',
    shortLabel: 'Normandy Village',
    terrainSurfaceLabel: 'Wet Cobblestone & Mud Village Lane',
    subtitle: 'Half-timbered stone village lane, tiled roofs, garden walls & puddles (1944)',
    skyColor: '#9fb4c7',
    fogColor: '#a6b7c5',
    fogNear: 28,
    fogFar: 98,
    sunColor: '#fff2db',
    sunIntensity: 2.55,
    sunPos: [16, 20, 14],
    hemiSky: '#c6d6e6',
    hemiGround: '#4a4740',
    hemiIntensity: 1.05,
    fillColor: '#9fb6cf',
    fillIntensity: 0.54,
    weathering: 0.64,
    dustTint: '#5e5243',
  },
  {
    id: 'eastern-countryside',
    label: 'Eastern European Countryside',
    shortLabel: 'Eastern Steppe',
    terrainSurfaceLabel: 'Rutted Earth Track & Rolling Farmland',
    subtitle: 'Broad dirt track bordered by timber farmstead, birch/pine groves & rolling grain fields',
    skyColor: '#93b6d8',
    fogColor: '#a8c2d8',
    fogNear: 32,
    fogFar: 108,
    sunColor: '#fff4df',
    sunIntensity: 2.75,
    sunPos: [18, 22, 13],
    hemiSky: '#bfd9f2',
    hemiGround: '#4d5336',
    hemiIntensity: 1.1,
    fillColor: '#adc7e0',
    fillIntensity: 0.52,
    weathering: 0.72,
    dustTint: '#6c5d47',
  },
  {
    id: 'forest-edge',
    label: 'Forest-Edge Rural Lane',
    shortLabel: 'Forest Edge',
    terrainSurfaceLabel: 'Gravel & Pine-Needle Track',
    subtitle: 'Overcast Ardennes/Bocage woodland edge with mixed oaks, spruces & stone culverts',
    skyColor: '#8d9fa8',
    fogColor: '#93a3aa',
    fogNear: 24,
    fogFar: 86,
    sunColor: '#f6ebd7',
    sunIntensity: 2.25,
    sunPos: [15, 19, 15],
    hemiSky: '#b6c7ce',
    hemiGround: '#3c4432',
    hemiIntensity: 1.04,
    fillColor: '#90a6b3',
    fillIntensity: 0.56,
    weathering: 0.76,
    dustTint: '#4f4638',
  },
  {
    id: 'winter-front',
    label: 'Winter Landscape',
    shortLabel: 'Winter Front',
    terrainSurfaceLabel: 'Snow-Packed Rutted Supply Road',
    subtitle: 'Frosted pine edge & wind-drifted snow along an Eastern/Ardennes winter lane',
    skyColor: '#becbd6',
    fogColor: '#becbd6',
    fogNear: 26,
    fogFar: 94,
    sunColor: '#f0f5fc',
    sunIntensity: 2.35,
    sunPos: [16, 18, 12],
    hemiSky: '#dae4ef',
    hemiGround: '#545862',
    hemiIntensity: 1.12,
    fillColor: '#a8bed4',
    fillIntensity: 0.58,
    weathering: 0.88,
    dustTint: '#8e928f',
  },
  {
    id: 'museum',
    label: 'Museum Exhibition Hall',
    shortLabel: 'Museum Hall',
    terrainSurfaceLabel: 'Curated Gallery Concrete Plinth',
    subtitle: 'Dedicated indoor armoured vehicle exhibition space with architectural lighting & stanchions',
    skyColor: '#232830',
    fogColor: '#232830',
    fogNear: 30,
    fogFar: 90,
    sunColor: '#fff5e6',
    sunIntensity: 2.2,
    sunPos: [10, 14, 10],
    hemiSky: '#cfd7e0',
    hemiGround: '#383430',
    hemiIntensity: 0.85,
    fillColor: '#a9bfd6',
    fillIntensity: 0.65,
    weathering: 0.28,
    dustTint: '#554f45',
  },
];

export interface PantherEnvBuildResult {
  group: THREE.Group;
  scrollGroundTex: THREE.Texture | null;
  scrollRoadTex: THREE.Texture | null;
  dispose: () => void;
}

export function buildPantherEnvironment(presetId: PantherEnvPresetId): PantherEnvBuildResult {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const trackTex = (tex: THREE.Texture) => {
    disposables.push(tex);
    return tex;
  };
  const trackGeo = <T extends THREE.BufferGeometry>(g: T) => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T) => {
    disposables.push(m);
    return m;
  };

  let scrollGroundTex: THREE.Texture | null = null;
  let scrollRoadTex: THREE.Texture | null = null;

  if (presetId === 'museum') {
    const floorMaps = createSurfacePbrMaps('concrete', 710, 512, 8);
    trackTex(floorMaps.map);
    trackTex(floorMaps.bumpMap);
    trackTex(floorMaps.roughnessMap);

    const floor = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(80, 80)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x3b3f46,
          map: floorMaps.map,
          bumpMap: floorMaps.bumpMap,
          bumpScale: 0.02,
          roughnessMap: floorMaps.roughnessMap,
          roughness: 0.62,
          metalness: 0.08,
        })
      )
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    group.add(floor);

    // Gallery plinth base
    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(6.8, 0.14, 11.4)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.52, metalness: 0.14 }))
    );
    plinth.position.y = -0.07;
    plinth.receiveShadow = true;
    group.add(plinth);

    const trim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(6.95, 0.04, 11.55)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xb69553, roughness: 0.35, metalness: 0.78 }))
    );
    trim.position.y = -0.01;
    group.add(trim);

    // Brass stanchion posts & velvet rope around plinth
    const brassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc5a25c, roughness: 0.3, metalness: 0.85 }));
    const ropeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5d1d24, roughness: 0.88 }));
    const posts: THREE.Vector3[] = [
      new THREE.Vector3(-4.1, 0, -6.2),
      new THREE.Vector3(0, 0, -6.2),
      new THREE.Vector3(4.1, 0, -6.2),
      new THREE.Vector3(4.1, 0, 0),
      new THREE.Vector3(4.1, 0, 6.2),
      new THREE.Vector3(0, 0, 6.2),
      new THREE.Vector3(-4.1, 0, 6.2),
      new THREE.Vector3(-4.1, 0, 0),
    ];
    posts.forEach((p, idx) => {
      const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.04, 0.92, 10)), brassMat);
      pole.position.set(p.x, 0.46, p.z);
      group.add(pole);
      const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.18, 0.05, 12)), brassMat);
      base.position.set(p.x, 0.025, p.z);
      group.add(base);
      const next = posts[(idx + 1) % posts.length];
      const mid = p.clone().lerp(next, 0.5);
      const curve = new THREE.QuadraticBezierCurve3(
        p.clone().add(new THREE.Vector3(0, 0.80, 0)),
        mid.clone().add(new THREE.Vector3(0, 0.58, 0)),
        next.clone().add(new THREE.Vector3(0, 0.80, 0))
      );
      const rope = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 12, 0.024, 6, false)), ropeMat);
      group.add(rope);
    });

    // Overhead steel exhibition roof trusses & subtle warm wall backdrops
    const trussMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1e23, roughness: 0.7, metalness: 0.55 }));
    for (const tz of [-12, -4, 4, 12]) {
      const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(36, 0.45, 0.45)), trussMat);
      beam.position.set(0, 10.5, tz);
      group.add(beam);
    }
    const wallMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x2a2f38, roughness: 0.88 }));
    for (const [wx, wz, rx] of [[0, -22, 0], [-22, 0, Math.PI / 2], [22, 0, Math.PI / 2]] as Array<[number, number, number]>) {
      const w = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(48, 12, 0.6)), wallMat);
      w.position.set(wx, 6, wz);
      w.rotation.y = rx;
      group.add(w);
    }

    return {
      group,
      scrollGroundTex: null,
      scrollRoadTex: null,
      dispose: () => {
        disposables.forEach((d) => d.dispose());
      },
    };
  }

  // Outdoor landscapes with subtle heightfield undulations outside the central road lane
  const isWinter = presetId === 'winter-front';
  const isVillage = presetId === 'western-village';
  const isForest = presetId === 'forest-edge';

  const groundMaps = createSurfacePbrMaps(
    isWinter ? 'snow' : 'grass',
    isWinter ? 901 : isForest ? 902 : 903,
    512,
    18
  );
  trackTex(groundMaps.map);
  trackTex(groundMaps.bumpMap);
  trackTex(groundMaps.roughnessMap);
  scrollGroundTex = groundMaps.map;

  const groundGeo = trackGeo(new THREE.PlaneGeometry(160, 160, 48, 48));
  const posAttr = groundGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    // Keep central road corridor flat (|x| < 5.5 m) so tank tracks stay completely flush
    const roadClear = Math.max(0, Math.abs(x) - 5.5);
    const undul =
      Math.min(1, roadClear / 12) *
      (Math.sin(x * 0.08 + y * 0.05) * 1.15 + Math.cos(y * 0.09 - x * 0.04) * 0.85);
    posAttr.setZ(i, Math.max(-0.2, undul));
  }
  groundGeo.computeVertexNormals();

  const groundMesh = new THREE.Mesh(
    groundGeo,
    trackMat(
      new THREE.MeshStandardMaterial({
        map: groundMaps.map,
        bumpMap: groundMaps.bumpMap,
        bumpScale: isWinter ? 0.14 : 0.22,
        roughnessMap: groundMaps.roughnessMap,
        roughness: 0.94,
        metalness: 0.01,
        color: isForest ? 0x6e7861 : isWinter ? 0xe7edf2 : 0x9aa37b,
      })
    )
  );
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.receiveShadow = true;
  group.add(groundMesh);

  // Continuous central road ribbon
  const roadMaps = createSurfacePbrMaps(
    isVillage ? 'cobble' : isWinter ? 'snow' : 'mud',
    isVillage ? 331 : 332,
    512,
    6
  );
  roadMaps.map.repeat.set(1.5, 18);
  roadMaps.bumpMap.repeat.set(1.5, 18);
  roadMaps.roughnessMap.repeat.set(1.5, 18);
  trackTex(roadMaps.map);
  trackTex(roadMaps.bumpMap);
  trackTex(roadMaps.roughnessMap);
  scrollRoadTex = roadMaps.map;

  const roadMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(7.2, 160)),
    trackMat(
      new THREE.MeshStandardMaterial({
        map: roadMaps.map,
        bumpMap: roadMaps.bumpMap,
        bumpScale: 0.14,
        roughnessMap: roadMaps.roughnessMap,
        roughness: isVillage ? 0.78 : 0.86,
        color: isWinter ? 0xcad0d6 : isVillage ? 0xb4afa6 : 0x8e7d67,
      })
    )
  );
  roadMesh.rotation.x = -Math.PI / 2;
  roadMesh.position.y = 0.015;
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  // Rain puddles for village and forest-edge roads
  if (isVillage || isForest) {
    group.add(buildRainPuddle(1.25, 2.35, -1.65, 6.2));
    group.add(buildRainPuddle(0.95, 1.8, 1.8, -5.4));
    group.add(buildRainPuddle(1.1, 1.5, 1.1, 12.8));
  }

  // Preset-specific architectural & natural props
  if (isVillage) {
    const plasterMaps = createSurfacePbrMaps('plaster', 204, 256, 2);
    const brickMaps = createSurfacePbrMaps('brick', 205, 256, 2);
    trackTex(plasterMaps.map);
    trackTex(plasterMaps.bumpMap);
    trackTex(plasterMaps.roughnessMap);
    trackTex(brickMaps.map);
    trackTex(brickMaps.bumpMap);
    trackTex(brickMaps.roughnessMap);

    const placements = [
      { x: -11.5, z: -9, rot: 0.06, w: 9.2, d: 6.4, h: 5.4, half: true, maps: plasterMaps, roof: 0x6f3c2d, dmg: false },
      { x: -12.2, z: 7, rot: -0.04, w: 7.8, d: 6.0, h: 4.8, half: false, maps: brickMaps, roof: 0x4b4a4c, dmg: true },
      { x: 11.8, z: -5, rot: -0.06, w: 8.6, d: 6.2, h: 5.6, half: true, maps: plasterMaps, roof: 0x5c3a2d, dmg: false },
      { x: 12.4, z: 12, rot: 0.04, w: 7.5, d: 5.8, h: 4.5, half: false, maps: plasterMaps, roof: 0x59544f, dmg: false },
    ];
    placements.forEach((p) => {
      const house = buildVillageHouse({
        width: p.w,
        depth: p.d,
        height: p.h,
        wallMaps: p.maps,
        roofColor: p.roof,
        halfTimbered: p.half,
        damaged: p.dmg,
      });
      house.position.set(p.x, 0, p.z);
      house.rotation.y = p.rot + Math.PI / 2;
      group.add(house);
    });

    // Low dry-stone courtyard walls framing the village street
    const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7a756c, roughness: 0.94 }));
    for (const [wx, wz, wl] of [[-5.6, -2, 16], [-5.6, 18, 12], [5.8, -14, 14], [5.8, 5, 10]] as Array<[number, number, number]>) {
      const wall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.65, 1.15, wl)), stoneMat);
      wall.position.set(wx, 0.56, wz);
      wall.castShadow = true;
      wall.receiveShadow = true;
      group.add(wall);
    }

    // Varied European trees framing behind buildings
    const treeCoords: Array<[number, number, number]> = [
      [-19, -20, 7.6], [-21, 1, 8.8], [18, -18, 8.2], [20, 4, 7.4], [17, 22, 8.6], [-16, 20, 7.2],
    ];
    treeCoords.forEach(([x, z, h], i) => {
      const t = buildBroadleafTree(500 + i * 17, { height: h });
      t.position.set(x, 0, z);
      group.add(t);
    });
  } else if (presetId === 'eastern-countryside') {
    const timberMaps = createSurfacePbrMaps('timber', 411, 256, 2);
    trackTex(timberMaps.map);
    trackTex(timberMaps.bumpMap);
    trackTex(timberMaps.roughnessMap);

    // Traditional wooden farmstead (izba) off right flank + rail fences
    const farm = buildVillageHouse({
      width: 7.4,
      depth: 5.4,
      height: 3.4,
      wallMaps: timberMaps,
      roofColor: 0x5c4b36,
      halfTimbered: false,
    });
    farm.position.set(16, 0, -10);
    farm.rotation.y = Math.PI * 0.44;
    group.add(farm);

    const fenceMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5e4a35, roughness: 0.94 }));
    for (let fz = -24; fz <= 24; fz += 4) {
      const postL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 1.1, 0.14)), fenceMat);
      postL.position.set(-5.8, 0.55, fz);
      group.add(postL);
      if (fz < 24) {
        for (const ry of [0.35, 0.78]) {
          const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.08, 4.1)), fenceMat);
          rail.position.set(-5.8, ry, fz + 2);
          group.add(rail);
        }
      }
    }

    // Mixed steppe birch & pine groves
    for (let i = 0; i < 18; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (9.5 + (i * 3.7) % 24);
      const z = -34 + (i * 8.3) % 68;
      const tree =
        i % 3 === 0
          ? buildLayeredConifer(600 + i * 19, { height: 7.2 + (i % 4) * 1.1 })
          : buildBroadleafTree(700 + i * 23, {
              height: 6.2 + (i % 3) * 1.3,
              trunkColor: i % 2 === 0 ? 0xc8c0b4 : 0x503d2c,
              foliageColors: [0x516835, 0x677b3d, 0x455a2e],
            });
      tree.position.set(x, 0, z);
      group.add(tree);
    }
  } else if (isForest || isWinter) {
    // Dense conifer + broadleaf forest edge flanking the lane
    for (let i = 0; i < 28; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (7.2 + ((i * 5.3) % 22));
      const z = -36 + ((i * 7.1) % 72);
      const tree =
        i % 4 === 0
          ? buildBroadleafTree(800 + i * 13, {
              height: 6.8 + (i % 4) * 0.9,
              winterBare: isWinter,
              foliageColors: [0x3c4f2a, 0x4f5d2c, 0x6b5630],
            })
          : buildLayeredConifer(900 + i * 17, {
              height: 7.6 + (i % 5) * 1.2,
              snowDusted: isWinter,
              color: isWinter ? 0x26382b : 0x233822,
            });
      tree.position.set(x, 0, z);
      group.add(tree);
    }

    // Wooden telegraph poles along lane shoulder
    const poleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x46382b, roughness: 0.92 }));
    for (const pz of [-22, -6, 10, 26]) {
      const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.10, 0.14, 7.2, 8)), poleMat);
      pole.position.set(-5.1, 3.6, pz);
      pole.castShadow = true;
      group.add(pole);
      const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.12, 0.12)), poleMat);
      arm.position.set(-5.1, 6.6, pz);
      group.add(arm);
    }
  }

  return {
    group,
    scrollGroundTex,
    scrollRoadTex,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
