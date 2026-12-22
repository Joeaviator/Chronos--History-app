import * as THREE from 'three';
import {
  buildBroadleafTree,
  buildLayeredConifer,
  buildRainPuddle,
  buildVillageHouse,
  createSurfacePbrMaps,
} from './envRealismUtils';

export type Panzer4EnvPresetId =
  | 'western-village'
  | 'eastern-countryside'
  | 'rural-road'
  | 'winter-front'
  | 'museum';

export interface Panzer4EnvPreset {
  id: Panzer4EnvPresetId;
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

export const PANZER4_ENV_PRESETS: Panzer4EnvPreset[] = [
  {
    id: 'western-village',
    label: 'Western European Village',
    shortLabel: 'Village Street',
    terrainSurfaceLabel: 'Cobblestone Lane & Courtyard Walls',
    subtitle: 'Norman/Belgian stone and half-timbered houses flanking a wet cobble street (1944)',
    skyColor: '#9fb4c7',
    fogColor: '#a6b7c5',
    fogNear: 28,
    fogFar: 98,
    sunColor: '#fff2db',
    sunIntensity: 2.55,
    sunPos: [15, 20, 14],
    hemiSky: '#c6d6e6',
    hemiGround: '#4a4740',
    hemiIntensity: 1.05,
    fillColor: '#9fb6cf',
    fillIntensity: 0.54,
    weathering: 0.62,
    dustTint: '#5d5244',
  },
  {
    id: 'eastern-countryside',
    label: 'Eastern European Countryside',
    shortLabel: 'Eastern Steppe',
    terrainSurfaceLabel: 'Rutted Steppe Earth Track',
    subtitle: 'Open steppe farmland, timber farmstead, rail fences, birch and pine groves (1943–44)',
    skyColor: '#92b6d8',
    fogColor: '#a6c2da',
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
    id: 'rural-road',
    label: 'Rural Tree-Lined Road',
    shortLabel: 'Rural Road',
    terrainSurfaceLabel: 'Compacted Gravel & Earth Lane',
    subtitle: 'Tree-lined European country road with stone markers, hedgerows & telegraph poles',
    skyColor: '#94aab8',
    fogColor: '#9eb1bc',
    fogNear: 26,
    fogFar: 90,
    sunColor: '#f8ebd4',
    sunIntensity: 2.4,
    sunPos: [16, 19, 14],
    hemiSky: '#bed0da',
    hemiGround: '#3f4734',
    hemiIntensity: 1.04,
    fillColor: '#99b0bf',
    fillIntensity: 0.54,
    weathering: 0.68,
    dustTint: '#584d3d',
  },
  {
    id: 'winter-front',
    label: 'Winter Landscape',
    shortLabel: 'Winter Front',
    terrainSurfaceLabel: 'Snow-Packed Rutted Supply Track',
    subtitle: 'Frosted conifers and drifting snow along an Eastern Front winter corridor (1943–44)',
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
    subtitle: 'Indoor historical armoured exhibition plinth with brass stanchions & overhead trusses',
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
    weathering: 0.25,
    dustTint: '#554f45',
  },
];

export interface Panzer4EnvBuildResult {
  group: THREE.Group;
  scrollGroundTex: THREE.Texture | null;
  scrollRoadTex: THREE.Texture | null;
  dispose: () => void;
}

export function buildPanzer4Environment(presetId: Panzer4EnvPresetId): Panzer4EnvBuildResult {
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
    const floorMaps = createSurfacePbrMaps('concrete', 740, 512, 8);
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

    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(6.2, 0.14, 9.6)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x2a2d33, roughness: 0.52, metalness: 0.14 }))
    );
    plinth.position.y = -0.07;
    plinth.receiveShadow = true;
    group.add(plinth);

    const trim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(6.35, 0.04, 9.75)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xb69553, roughness: 0.35, metalness: 0.78 }))
    );
    trim.position.y = -0.01;
    group.add(trim);

    const brassMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xc5a25c, roughness: 0.3, metalness: 0.85 }));
    const ropeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x5d1d24, roughness: 0.88 }));
    const posts: THREE.Vector3[] = [
      new THREE.Vector3(-3.8, 0, -5.4),
      new THREE.Vector3(0, 0, -5.4),
      new THREE.Vector3(3.8, 0, -5.4),
      new THREE.Vector3(3.8, 0, 0),
      new THREE.Vector3(3.8, 0, 5.4),
      new THREE.Vector3(0, 0, 5.4),
      new THREE.Vector3(-3.8, 0, 5.4),
      new THREE.Vector3(-3.8, 0, 0),
    ];
    posts.forEach((p, idx) => {
      const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.038, 0.90, 10)), brassMat);
      pole.position.set(p.x, 0.45, p.z);
      group.add(pole);
      const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.15, 0.17, 0.045, 12)), brassMat);
      base.position.set(p.x, 0.022, p.z);
      group.add(base);
      const next = posts[(idx + 1) % posts.length];
      const mid = p.clone().lerp(next, 0.5);
      const curve = new THREE.QuadraticBezierCurve3(
        p.clone().add(new THREE.Vector3(0, 0.78, 0)),
        mid.clone().add(new THREE.Vector3(0, 0.56, 0)),
        next.clone().add(new THREE.Vector3(0, 0.78, 0))
      );
      group.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 12, 0.022, 6, false)), ropeMat));
    });

    const trussMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1e23, roughness: 0.7, metalness: 0.55 }));
    for (const tz of [-12, -4, 4, 12]) {
      const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(36, 0.42, 0.42)), trussMat);
      beam.position.set(0, 10.2, tz);
      group.add(beam);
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

  const isWinter = presetId === 'winter-front';
  const isVillage = presetId === 'western-village';
  const isRural = presetId === 'rural-road';

  const groundMaps = createSurfacePbrMaps(isWinter ? 'snow' : 'grass', isWinter ? 941 : 942, 512, 18);
  trackTex(groundMaps.map);
  trackTex(groundMaps.bumpMap);
  trackTex(groundMaps.roughnessMap);
  scrollGroundTex = groundMaps.map;

  const groundGeo = trackGeo(new THREE.PlaneGeometry(160, 160, 44, 44));
  const posAttr = groundGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const clear = Math.max(0, Math.abs(x) - 5.2);
    posAttr.setZ(i, Math.max(-0.2, Math.min(1, clear / 12) * (Math.sin(x * 0.08 + y * 0.05) * 1.1 + Math.cos(y * 0.09) * 0.8)));
  }
  groundGeo.computeVertexNormals();

  const groundMesh = new THREE.Mesh(
    groundGeo,
    trackMat(
      new THREE.MeshStandardMaterial({
        map: groundMaps.map,
        bumpMap: groundMaps.bumpMap,
        bumpScale: isWinter ? 0.14 : 0.2,
        roughnessMap: groundMaps.roughnessMap,
        roughness: 0.94,
        color: isWinter ? 0xe7edf2 : 0x99a379,
      })
    )
  );
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.receiveShadow = true;
  group.add(groundMesh);

  const roadMaps = createSurfacePbrMaps(isVillage ? 'cobble' : isWinter ? 'snow' : 'mud', isVillage ? 341 : 342, 512, 6);
  roadMaps.map.repeat.set(1.5, 18);
  roadMaps.bumpMap.repeat.set(1.5, 18);
  roadMaps.roughnessMap.repeat.set(1.5, 18);
  trackTex(roadMaps.map);
  trackTex(roadMaps.bumpMap);
  trackTex(roadMaps.roughnessMap);
  scrollRoadTex = roadMaps.map;

  const roadMesh = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(6.8, 160)),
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

  if (isVillage || isRural) {
    group.add(buildRainPuddle(1.15, 2.0, -1.5, 5.8));
    group.add(buildRainPuddle(0.95, 1.7, 1.65, -4.9));
  }

  if (isVillage) {
    const plasterMaps = createSurfacePbrMaps('plaster', 241, 256, 2);
    const brickMaps = createSurfacePbrMaps('brick', 242, 256, 2);
    [plasterMaps, brickMaps].forEach((m) => {
      trackTex(m.map);
      trackTex(m.bumpMap);
      trackTex(m.roughnessMap);
    });
    const houses = [
      { x: -11.2, z: -8, rot: 0.05, w: 8.8, d: 6.2, h: 5.2, half: true, maps: plasterMaps, roof: 0x6f3c2d, dmg: false },
      { x: -12.0, z: 7, rot: -0.04, w: 7.4, d: 5.8, h: 4.8, half: false, maps: brickMaps, roof: 0x4c4b4e, dmg: true },
      { x: 11.4, z: -4, rot: -0.06, w: 8.4, d: 6.0, h: 5.4, half: true, maps: plasterMaps, roof: 0x5c3a2d, dmg: false },
      { x: 12.2, z: 12, rot: 0.04, w: 7.6, d: 5.8, h: 4.5, half: false, maps: plasterMaps, roof: 0x59544f, dmg: false },
    ];
    houses.forEach((p) => {
      const h = buildVillageHouse({
        width: p.w,
        depth: p.d,
        height: p.h,
        wallMaps: p.maps,
        roofColor: p.roof,
        halfTimbered: p.half,
        damaged: p.dmg,
      });
      h.position.set(p.x, 0, p.z);
      h.rotation.y = p.rot + Math.PI / 2;
      group.add(h);
    });
    const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7a756c, roughness: 0.94 }));
    for (const [wx, wz, wl] of [[-5.4, -2, 15], [5.5, -13, 13], [5.5, 5, 10]] as Array<[number, number, number]>) {
      const wall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.6, 1.1, wl)), stoneMat);
      wall.position.set(wx, 0.55, wz);
      wall.castShadow = true;
      group.add(wall);
    }
    [[-18, -19, 7.6], [19, -16, 8.2], [18, 22, 8.4], [-17, 19, 7.4]].forEach(([x, z, h], i) => {
      const t = buildBroadleafTree(7100 + i * 21, { height: h });
      t.position.set(x, 0, z);
      group.add(t);
    });
  } else if (presetId === 'eastern-countryside') {
    const timberMaps = createSurfacePbrMaps('timber', 441, 256, 2);
    trackTex(timberMaps.map);
    trackTex(timberMaps.bumpMap);
    trackTex(timberMaps.roughnessMap);
    const farm = buildVillageHouse({
      width: 7.2,
      depth: 5.2,
      height: 3.3,
      wallMaps: timberMaps,
      roofColor: 0x5c4b36,
    });
    farm.position.set(15.5, 0, -9);
    farm.rotation.y = Math.PI * 0.44;
    group.add(farm);

    for (let i = 0; i < 16; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const t =
        i % 3 === 0
          ? buildLayeredConifer(7200 + i * 17, { height: 7.2 + (i % 3) * 1.1 })
          : buildBroadleafTree(7300 + i * 19, {
              height: 6.2 + (i % 3) * 1.1,
              trunkColor: i % 2 === 0 ? 0xc8c0b4 : 0x503d2c,
            });
      t.position.set(side * (9.5 + ((i * 3.9) % 22)), 0, -30 + ((i * 8.1) % 60));
      group.add(t);
    }
  } else {
    // Rural road or Winter front: tree-lined corridor with telegraph poles
    for (let i = 0; i < 24; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const t =
        i % 3 === 0
          ? buildBroadleafTree(7400 + i * 13, { height: 6.8 + (i % 3), winterBare: isWinter })
          : buildLayeredConifer(7500 + i * 17, { height: 7.4 + (i % 4), snowDusted: isWinter });
      t.position.set(side * (7.4 + ((i * 4.7) % 20)), 0, -34 + ((i * 6.9) % 68));
      group.add(t);
    }
    const poleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x46382b, roughness: 0.92 }));
    for (const pz of [-22, -6, 10, 26]) {
      const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.10, 0.14, 7.0, 8)), poleMat);
      pole.position.set(-4.8, 3.5, pz);
      pole.castShadow = true;
      group.add(pole);
      const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.3, 0.11, 0.11)), poleMat);
      arm.position.set(-4.8, 6.4, pz);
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
