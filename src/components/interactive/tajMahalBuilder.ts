import * as THREE from 'three';
import { createTajMahalTextures, TajMahalTextures } from './tajMahalTextures';
import { createReflectingPoolWater, ReflectingPoolSystem } from './tajMahalWater';

export interface TajMahalRig {
  root: THREE.Group;
  northHalf: THREE.Group;
  southHalf: THREE.Group;
  lanternPivot: THREE.Group;
  cypressTrees: THREE.Group[];
  poolWater: ReflectingPoolSystem;
  yamunaWaterUniforms: {
    uTime: { value: number };
    uHorizon: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uSunColor: { value: THREE.Color };
  };
  marbleMaterials: Array<THREE.MeshPhysicalMaterial | THREE.MeshStandardMaterial>;
  update: (
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    elapsedSec: number,
    dampedCutaway: number,
    sunDir: THREE.Vector3,
    sunColor: THREE.Color,
    horizonColor: THREE.Color,
    poolDeepColor: THREE.Color,
    skyTint: THREE.Color,
    rippleStrength: number
  ) => void;
  dispose: () => void;
}

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/**
 * Creates a four-centered Mughal pointed-arch wall face with real extruded thickness.
 */
function createMughalArchWallGeo(
  width: number,
  height: number,
  archHalfW: number,
  archSpringY: number,
  archApexY: number,
  depth: number
): THREE.ExtrudeGeometry {
  const hw = width * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, height);
  shape.lineTo(-hw, height);
  shape.closePath();

  const hole = new THREE.Path();
  hole.moveTo(-archHalfW, 0);
  hole.lineTo(archHalfW, 0);
  hole.lineTo(archHalfW, archSpringY);
  // Four-centered Persian/Mughal pointed ogee profile
  hole.bezierCurveTo(
    archHalfW,
    archSpringY + (archApexY - archSpringY) * 0.52,
    archHalfW * 0.42,
    archApexY - (archApexY - archSpringY) * 0.12,
    0,
    archApexY
  );
  hole.bezierCurveTo(
    -archHalfW * 0.42,
    archApexY - (archApexY - archSpringY) * 0.12,
    -archHalfW,
    archSpringY + (archApexY - archSpringY) * 0.52,
    -archHalfW,
    archSpringY
  );
  hole.closePath();
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 2,
    curveSegments: 22,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

/**
 * Creates a chamfered Baghdadi octagon plan shape matching the real Taj Mahal plinth & mausoleum.
 */
function createChamferedOctagonGeo(
  size: number,
  chamfer: number,
  height: number,
  bevel = 0.08
): THREE.ExtrudeGeometry {
  const h = size * 0.5;
  const c = chamfer;
  const s = new THREE.Shape();
  s.moveTo(-h + c, -h);
  s.lineTo(h - c, -h);
  s.lineTo(h, -h + c);
  s.lineTo(h, h - c);
  s.lineTo(h - c, h);
  s.lineTo(-h + c, h);
  s.lineTo(-h, h - c);
  s.lineTo(-h, -h + c);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: height,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  // Normalize UVs softly to world units so marble ashlar blocks don't stretch
  const uv = geo.attributes.uv;
  const pos = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const pz = pos.getZ(i);
    const ny = geo.attributes.normal.getY(i);
    if (Math.abs(ny) > 0.65) {
      uv.setXY(i, px * 0.14, pz * 0.14);
    } else {
      uv.setXY(i, (px + pz) * 0.12, py * 0.14);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

export function buildTajMahalComplex(
  maxAnisotropy: number,
  isSoftwareGl: boolean,
  tagPart: (obj: THREE.Object3D, partId: string) => void
): TajMahalRig {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const tex: TajMahalTextures = createTajMahalTextures(maxAnisotropy);
  const rand = seededRand(16481653);

  const root = new THREE.Group();
  root.visible = false;

  const gardensGroup = new THREE.Group();
  const agraContextGroup = new THREE.Group();
  const minaretsGroup = new THREE.Group();
  const sanctumGroup = new THREE.Group();
  const northHalf = new THREE.Group();
  const southHalf = new THREE.Group();

  root.add(agraContextGroup, gardensGroup, minaretsGroup, sanctumGroup, northHalf, southHalf);

  // ------------------------------------------------------------------
  // Authentic Materials (Soft Satin Makrana Marble — never flat white!)
  // ------------------------------------------------------------------
  const marbleMainMat = track(
    new THREE.MeshPhysicalMaterial({
      map: tex.makranaMarble,
      bumpMap: tex.makranaBump,
      bumpScale: 0.045,
      roughnessMap: tex.makranaRoughness,
      color: '#f2ece1',
      roughness: 0.62,
      metalness: 0.02,
      clearcoat: 0.12,
      clearcoatRoughness: 0.55,
    })
  );
  const marblePlinthMat = track(
    new THREE.MeshStandardMaterial({
      map: tex.makranaMarble,
      bumpMap: tex.makranaBump,
      bumpScale: 0.055,
      roughnessMap: tex.makranaRoughness,
      color: '#eae3d6',
      roughness: 0.58,
      metalness: 0.03,
    })
  );
  const marbleFloorMat = track(
    new THREE.MeshStandardMaterial({
      map: tex.chabutraPaving,
      bumpMap: tex.makranaBump,
      bumpScale: 0.03,
      color: '#ece5d8',
      roughness: 0.48,
      metalness: 0.04,
    })
  );
  const marbleDomeMat = track(
    new THREE.MeshPhysicalMaterial({
      map: tex.makranaMarble,
      bumpMap: tex.makranaBump,
      bumpScale: 0.03,
      roughnessMap: tex.makranaRoughness,
      color: '#f4eee3',
      roughness: 0.5,
      metalness: 0.02,
      clearcoat: 0.18,
      clearcoatRoughness: 0.42,
    })
  );
  const marbleInlayBandMat = track(
    new THREE.MeshStandardMaterial({
      map: tex.marbleTrimInlay,
      color: '#eee7da',
      roughness: 0.52,
      metalness: 0.03,
    })
  );
  const drumBandMat = track(
    new THREE.MeshStandardMaterial({
      map: tex.domeBandInlay,
      color: '#eee7da',
      roughness: 0.52,
      metalness: 0.03,
    })
  );
  const pishtaqOverlayMat = track(
    new THREE.MeshStandardMaterial({
      map: tex.pishtaqFacade,
      bumpMap: tex.pishtaqBump,
      bumpScale: 0.05,
      transparent: true,
      alphaTest: 0.25,
      color: '#f3ede2',
      roughness: 0.55,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const archInteriorMat = track(
    new THREE.MeshStandardMaterial({
      map: tex.archInterior,
      bumpMap: tex.makranaBump,
      bumpScale: 0.04,
      color: '#ded8cc',
      roughness: 0.68,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );
  const jaliMat = track(
    new THREE.MeshStandardMaterial({
      map: tex.jaliWindow,
      color: '#dfd8cb',
      roughness: 0.64,
      metalness: 0.03,
      side: THREE.DoubleSide,
    })
  );
  const agraSandstoneMat = track(
    new THREE.MeshStandardMaterial({
      map: tex.agraSandstone,
      bumpMap: tex.agraSandstoneBump,
      bumpScale: 0.08,
      color: '#bc644e',
      roughness: 0.84,
      metalness: 0.02,
    })
  );
  const walkwaySandstoneMat = track(
    new THREE.MeshStandardMaterial({
      map: tex.agraSandstone,
      bumpMap: tex.agraSandstoneBump,
      bumpScale: 0.05,
      color: '#c77760',
      roughness: 0.8,
      metalness: 0.02,
    })
  );
  const trimWhiteBandMat = track(
    new THREE.MeshStandardMaterial({
      color: '#efe7d8',
      roughness: 0.58,
      metalness: 0.02,
    })
  );
  const darkSlateBasinMat = track(
    new THREE.MeshStandardMaterial({
      color: '#2d3a2c',
      roughness: 0.72,
      metalness: 0.08,
    })
  );
  const innerBrickMat = track(
    new THREE.MeshStandardMaterial({
      map: tex.agraSandstone,
      bumpMap: tex.agraSandstoneBump,
      bumpScale: 0.09,
      color: '#a35d42',
      roughness: 0.9,
      metalness: 0.02,
    })
  );
  const gildedBronzeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: '#d9a43d',
      roughness: 0.24,
      metalness: 0.92,
      clearcoat: 0.45,
      clearcoatRoughness: 0.2,
    })
  );
  const agedBronzeMat = track(
    new THREE.MeshStandardMaterial({
      color: '#5a523e',
      roughness: 0.46,
      metalness: 0.78,
    })
  );
  const lawnMat = track(
    new THREE.MeshStandardMaterial({
      map: tex.charbaghGrass,
      bumpMap: tex.grassBump,
      bumpScale: 0.06,
      color: '#6ca042',
      roughness: 0.92,
      metalness: 0.0,
    })
  );
  const riverSandMat = track(
    new THREE.MeshStandardMaterial({
      map: tex.riverSand,
      color: '#c9b28d',
      roughness: 0.96,
      metalness: 0.0,
    })
  );
  const barkMat = track(
    new THREE.MeshStandardMaterial({
      color: '#4e3b2c',
      roughness: 0.95,
      metalness: 0.0,
    })
  );
  const cypressMat = track(
    new THREE.MeshStandardMaterial({
      color: '#345824',
      roughness: 0.88,
      metalness: 0.0,
    })
  );
  const canopyMat = track(
    new THREE.MeshStandardMaterial({
      color: '#3f6928',
      roughness: 0.86,
      metalness: 0.0,
    })
  );
  const darkShrubMat = track(
    new THREE.MeshStandardMaterial({
      color: '#2e5120',
      roughness: 0.9,
      metalness: 0.0,
    })
  );
  const plinthY = 5.1; // Exact Y height where mausoleum and minarets rest atop the white marble chabutra!

  // ------------------------------------------------------------------
  // 1. RIVERFRONT RED SANDSTONE TERRACE & WHITE MARBLE CHABUTRA PLINTH
  //    Real proportions: Terrace 136 x 48, Marble Plinth 47.7 x 47.7
  // ------------------------------------------------------------------
  const redTerraceGeo = track(new THREE.BoxGeometry(136, 1.6, 52));
  const redTerrace = new THREE.Mesh(redTerraceGeo, agraSandstoneMat);
  redTerrace.position.set(0, 0.8, 0);
  redTerrace.receiveShadow = !isSoftwareGl;
  redTerrace.castShadow = !isSoftwareGl;
  gardensGroup.add(redTerrace);

  // Subtle decorative marble cornice strip along front edge of red sandstone terrace
  const terraceLip = new THREE.Mesh(
    track(new THREE.BoxGeometry(136.4, 0.22, 52.4)),
    trimWhiteBandMat
  );
  terraceLip.position.set(0, 1.62, 0);
  gardensGroup.add(terraceLip);

  // Blind arcade arches along the garden-facing front face of the marble chabutra plinth
  const plinthGeo = track(new THREE.BoxGeometry(47.8, 3.45, 47.8));
  const marblePlinth = new THREE.Mesh(plinthGeo, marblePlinthMat);
  marblePlinth.position.set(0, 1.65 + 1.725, 0);
  marblePlinth.receiveShadow = !isSoftwareGl;
  marblePlinth.castShadow = !isSoftwareGl;
  gardensGroup.add(marblePlinth);

  const plinthTopFloor = new THREE.Mesh(
    track(new THREE.PlaneGeometry(47.4, 47.4)),
    marbleFloorMat
  );
  plinthTopFloor.rotation.x = -Math.PI / 2;
  plinthTopFloor.position.set(0, plinthY + 0.015, 0);
  plinthTopFloor.receiveShadow = !isSoftwareGl;
  gardensGroup.add(plinthTopFloor);

  // Molded plinth cornice rim
  const plinthCornice = new THREE.Mesh(
    track(new THREE.BoxGeometry(48.35, 0.28, 48.35)),
    marbleInlayBandMat
  );
  plinthCornice.position.set(0, plinthY - 0.14, 0);
  gardensGroup.add(plinthCornice);

  // Recessed blind arched niches wrapping all 4 faces of the white marble plinth (matches real photo!)
  const plinthNicheGeo = track(new THREE.BoxGeometry(1.9, 2.05, 0.22));
  const plinthNicheMat = track(
    new THREE.MeshStandardMaterial({
      color: '#cbc3b4',
      roughness: 0.72,
      metalness: 0.02,
    })
  );
  for (let i = -9; i <= 9; i++) {
    const offset = i * 2.32;
    // South & North faces
    if (Math.abs(offset) > 3.6) {
      const nS = new THREE.Mesh(plinthNicheGeo, plinthNicheMat);
      nS.position.set(offset, 3.25, 23.88);
      gardensGroup.add(nS);
      const nN = new THREE.Mesh(plinthNicheGeo, plinthNicheMat);
      nN.position.set(offset, 3.25, -23.88);
      gardensGroup.add(nN);
    }
    // East & West faces
    const nE = new THREE.Mesh(plinthNicheGeo, plinthNicheMat);
    nE.rotation.y = Math.PI / 2;
    nE.position.set(23.88, 3.25, offset);
    gardensGroup.add(nE);
    const nW = new THREE.Mesh(plinthNicheGeo, plinthNicheMat);
    nW.rotation.y = Math.PI / 2;
    nW.position.set(-23.88, 3.25, offset);
    gardensGroup.add(nW);
  }

  // Ceremonial central marble entry stair bay on south face of plinth
  const stairBay = new THREE.Mesh(
    track(new THREE.BoxGeometry(7.6, 3.45, 2.2)),
    marblePlinthMat
  );
  stairBay.position.set(0, 3.37, 24.4);
  gardensGroup.add(stairBay);
  for (let s = 0; s < 10; s++) {
    const st = new THREE.Mesh(
      track(new THREE.BoxGeometry(4.8, 0.34, 0.42)),
      marbleFloorMat
    );
    st.position.set(0, 1.75 + s * 0.34, 27.6 - s * 0.36);
    gardensGroup.add(st);
  }
  [-2.6, 2.6].forEach((bx) => {
    const rail = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 3.55, 3.9)), marbleMainMat);
    rail.rotation.x = 0.72;
    rail.position.set(bx, 3.2, 25.8);
    gardensGroup.add(rail);
  });

  // Corner octagonal red sandstone Burj pavilions framing the riverfront terrace ends
  const burjShaftGeo = track(new THREE.CylinderGeometry(2.8, 3.05, 6.2, 8));
  const burjEaveGeo = track(new THREE.CylinderGeometry(3.45, 3.1, 0.32, 8));
  const burjDomeGeo = track(new THREE.SphereGeometry(2.45, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.65));
  const burjFinialGeo = track(new THREE.ConeGeometry(0.16, 1.35, 8));
  [
    [-64.5, -22.5],
    [64.5, -22.5],
    [-64.5, 22.5],
    [64.5, 22.5],
  ].forEach(([bx, bz]) => {
    const bGrp = new THREE.Group();
    bGrp.position.set(bx, 1.6, bz);
    const shaft = new THREE.Mesh(burjShaftGeo, agraSandstoneMat);
    shaft.position.y = 3.1;
    const eave = new THREE.Mesh(burjEaveGeo, agraSandstoneMat);
    eave.position.y = 6.2;
    for (let c = 0; c < 8; c++) {
      const a = (c / 8) * Math.PI * 2;
      const col = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.16, 0.19, 2.2, 8)),
        agraSandstoneMat
      );
      col.position.set(Math.cos(a) * 2.15, 7.35, Math.sin(a) * 2.15);
      bGrp.add(col);
    }
    const dome = new THREE.Mesh(burjDomeGeo, marbleDomeMat);
    dome.position.y = 8.95;
    const fin = new THREE.Mesh(burjFinialGeo, gildedBronzeMat);
    fin.position.y = 11.7;
    bGrp.add(shaft, eave, dome, fin);
    gardensGroup.add(bGrp);
  });

  // ------------------------------------------------------------------
  // 2. FLANKING RED SANDSTONE MOSQUE (WEST -X) & JAWAB (EAST +X)
  //    Iconic red & white domes peeking beautifully behind trees!
  // ------------------------------------------------------------------
  const buildMosqueOrJawab = (side: -1 | 1) => {
    const grp = new THREE.Group();
    grp.position.set(side * 51.0, 1.6, -2.5);
    grp.rotation.y = side === -1 ? Math.PI / 2 : -Math.PI / 2;

    const body = new THREE.Mesh(track(new THREE.BoxGeometry(27.5, 9.6, 10.6)), agraSandstoneMat);
    body.position.set(0, 4.8, 0);
    body.castShadow = !isSoftwareGl;
    body.receiveShadow = !isSoftwareGl;
    grp.add(body);

    // Tall central red pishtaq frame with white marble outline
    const pFrame = new THREE.Mesh(
      createMughalArchWallGeo(10.8, 12.6, 3.3, 4.6, 8.9, 1.2),
      agraSandstoneMat
    );
    pFrame.position.set(0, 0, 5.45);
    const pBack = new THREE.Mesh(track(new THREE.PlaneGeometry(6.8, 9.2)), archInteriorMat);
    pBack.position.set(0, 4.6, 4.9);
    const pTrim = new THREE.Mesh(track(new THREE.BoxGeometry(11.1, 0.36, 1.38)), trimWhiteBandMat);
    pTrim.position.set(0, 12.6, 5.45);
    grp.add(pFrame, pBack, pTrim);

    // Flanking side arched bays
    [-1, 1].forEach((sx) => {
      const bay = new THREE.Mesh(
        createMughalArchWallGeo(7.6, 8.8, 2.05, 3.2, 5.8, 0.9),
        agraSandstoneMat
      );
      bay.position.set(sx * 9.5, 0, 5.4);
      const bayDark = new THREE.Mesh(
        track(new THREE.PlaneGeometry(4.2, 6.0)),
        track(new THREE.MeshBasicMaterial({ color: '#3b2420' }))
      );
      bayDark.position.set(sx * 9.5, 3.0, 4.92);
      grp.add(bay, bayDark);
    });

    // Horizontal white marble inlay trim along facade parapet
    const topBand = new THREE.Mesh(track(new THREE.BoxGeometry(27.8, 0.45, 11.0)), trimWhiteBandMat);
    topBand.position.set(0, 9.65, 0);
    grp.add(topBand);

    // 3 bulbous white Makrana marble onion domes (1 grand central + 2 side)
    const mosqueDomeProfile = [
      new THREE.Vector2(3.6, 0),
      new THREE.Vector2(3.75, 1.6),
      new THREE.Vector2(4.4, 3.2),
      new THREE.Vector2(4.1, 4.9),
      new THREE.Vector2(2.6, 6.6),
      new THREE.Vector2(0.85, 7.6),
      new THREE.Vector2(0.0, 8.1),
    ];
    const centerDomeGeo = track(new THREE.LatheGeometry(mosqueDomeProfile, 28));
    const sideDomeGeo = track(new THREE.LatheGeometry(mosqueDomeProfile, 22));

    const cDome = new THREE.Mesh(centerDomeGeo, marbleDomeMat);
    cDome.position.set(0, 9.8, -0.3);
    const cFin = new THREE.Mesh(track(new THREE.ConeGeometry(0.18, 2.2, 8)), gildedBronzeMat);
    cFin.position.set(0, 18.8, -0.3);
    grp.add(cDome, cFin);

    [-8.6, 8.6].forEach((dx) => {
      const sd = new THREE.Mesh(sideDomeGeo, marbleDomeMat);
      sd.scale.setScalar(0.62);
      sd.position.set(dx, 9.8, -0.3);
      const sf = new THREE.Mesh(track(new THREE.ConeGeometry(0.12, 1.4, 8)), gildedBronzeMat);
      sf.position.set(dx, 15.3, -0.3);
      grp.add(sd, sf);
    });

    // Corner small roof chhatri kiosks
    [
      [-11.8, 3.8],
      [11.8, 3.8],
      [-11.8, -3.8],
      [11.8, -3.8],
    ].forEach(([cx, cz]) => {
      const kCol = new THREE.Mesh(
        track(new THREE.CylinderGeometry(1.15, 1.15, 1.8, 8, 1, true)),
        agraSandstoneMat
      );
      kCol.position.set(cx, 10.6, cz);
      const kDome = new THREE.Mesh(
        track(new THREE.SphereGeometry(1.25, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.65)),
        marbleDomeMat
      );
      kDome.position.set(cx, 11.75, cz);
      grp.add(kCol, kDome);
    });

    agraContextGroup.add(grp);
  };
  buildMosqueOrJawab(-1);
  buildMosqueOrJawab(1);

  // ------------------------------------------------------------------
  // 3. CHARBAGH MUGHAL GARDEN, GEOMETRIC SANDSTONE BORDERS & REFLECTING POOL
  //    Matching reference photo image_999cce1b.png!
  // ------------------------------------------------------------------
  const groundApron = new THREE.Mesh(
    track(new THREE.PlaneGeometry(380, 320)),
    lawnMat
  );
  groundApron.rotation.x = -Math.PI / 2;
  groundApron.position.set(0, -0.02, 58);
  groundApron.receiveShadow = !isSoftwareGl;
  gardensGroup.add(groundApron);

  // Reflecting Pool (Al-Hawd al-Kawthar) — Spanning z = 26..84 (58 units long!)
  const poolCenterZ = 55.0;
  const poolWidth = 4.6;
  const poolLength = 56.0;
  const waterY = 0.24;

  // Dark olive-slate submerged basin floor (visible under subtle transparency/shallow angles)
  const poolFloor = new THREE.Mesh(
    track(new THREE.BoxGeometry(poolWidth + 0.2, 0.16, poolLength + 0.2)),
    darkSlateBasinMat
  );
  poolFloor.position.set(0, 0.04, poolCenterZ);
  gardensGroup.add(poolFloor);

  // Raised molded white marble pool curbs (North, South, East, West walls)
  const curbThick = 0.44;
  const curbH = 0.34;
  [-1, 1].forEach((side) => {
    const wall = new THREE.Mesh(
      track(new THREE.BoxGeometry(curbThick, curbH, poolLength + curbThick * 2)),
      marblePlinthMat
    );
    wall.position.set(side * (poolWidth * 0.5 + curbThick * 0.5), curbH * 0.5, poolCenterZ);
    wall.receiveShadow = !isSoftwareGl;
    wall.castShadow = !isSoftwareGl;
    gardensGroup.add(wall);
  });
  [-1, 1].forEach((end) => {
    const wall = new THREE.Mesh(
      track(new THREE.BoxGeometry(poolWidth + curbThick * 2, curbH, curbThick)),
      marblePlinthMat
    );
    wall.position.set(0, curbH * 0.5, poolCenterZ + end * (poolLength * 0.5 + curbThick * 0.5));
    wall.receiveShadow = !isSoftwareGl;
    gardensGroup.add(wall);
  });

  // Central square marble lotus bench platform (Hawd / Al-Kawthar midpoint tank) interrupting the pool subtly?
  // Note: To preserve the uninterrupted iconic reflection line shown in image_999cce1b.png from z=26..84,
  // place the flanking marble bench overlook off to the left/right terrace at z=55!
  const benchPad = new THREE.Mesh(
    track(new THREE.BoxGeometry(18.5, 0.18, 8.6)),
    marbleFloorMat
  );
  benchPad.position.set(0, 0.05, 86.2);
  gardensGroup.add(benchPad);

  // 14 Bronze Lotus-Bud Fountain Spouts marching down the centerline (matches image_999cce1b.png!)
  const fountainZPositions: number[] = [];
  const spoutBaseGeo = track(new THREE.LatheGeometry([
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.16, 0.0),
    new THREE.Vector2(0.11, 0.12),
    new THREE.Vector2(0.14, 0.28),
    new THREE.Vector2(0.07, 0.44),
    new THREE.Vector2(0.10, 0.54),
    new THREE.Vector2(0.025, 0.66),
    new THREE.Vector2(0.0, 0.68),
  ], 12));
  const fCount = 13;
  for (let i = 0; i < fCount; i++) {
    const fz = 29.8 + (i / (fCount - 1)) * 50.4;
    fountainZPositions.push(fz);
    const spout = new THREE.Mesh(spoutBaseGeo, agedBronzeMat);
    spout.position.set(0, 0.05, fz);
    spout.castShadow = !isSoftwareGl;
    gardensGroup.add(spout);
  }

  // Real-time planar reflecting pool water mesh!
  const poolWater = createReflectingPoolWater(
    poolWidth,
    poolLength,
    waterY,
    poolCenterZ,
    isSoftwareGl,
    fountainZPositions
  );
  gardensGroup.add(poolWater.mesh);

  // Wide Agra Red Sandstone Axial Promenade Pathways flanking the pool
  [-1, 1].forEach((side) => {
    const innerBorder = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.85, 0.12, poolLength + 6)),
      lawnMat
    );
    innerBorder.position.set(side * (poolWidth * 0.5 + curbThick + 1.4), 0.04, poolCenterZ);
    innerBorder.receiveShadow = !isSoftwareGl;
    gardensGroup.add(innerBorder);

    // Red sandstone pedestrian walkway flanking the cypress rows
    const walkPath = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.4, 0.13, poolLength + 10)),
      walkwaySandstoneMat
    );
    walkPath.position.set(side * 7.2, 0.05, poolCenterZ);
    walkPath.receiveShadow = !isSoftwareGl;
    gardensGroup.add(walkPath);

    // Geometric Mughal sandstone parterre diamond borders inside the inner grass strips (image_999cce1b.png!)
    const borderMat = track(
      new THREE.MeshStandardMaterial({ color: '#c48369', roughness: 0.85, metalness: 0.01 })
    );
    for (let zSeg = 0; zSeg < 11; zSeg++) {
      const bz = 29.0 + zSeg * 5.0;
      const strip = new THREE.Mesh(track(new THREE.BoxGeometry(2.7, 0.03, 0.18)), borderMat);
      strip.position.set(side * 4.1, 0.105, bz);
      gardensGroup.add(strip);

      // Diagonal diamond parterre ribbon
      const diagA = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.032, 0.16)), borderMat);
      diagA.rotation.y = Math.PI / 4;
      diagA.position.set(side * 4.1, 0.106, bz + 2.5);
      const diagB = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.032, 0.16)), borderMat);
      diagB.rotation.y = -Math.PI / 4;
      diagB.position.set(side * 4.1, 0.106, bz + 2.5);
      gardensGroup.add(diagA, diagB);
    }

    // Outer Charbagh lush quadrant lawns with cross paths
    const outerLawn = new THREE.Mesh(
      track(new THREE.BoxGeometry(38, 0.1, 56)),
      lawnMat
    );
    outerLawn.position.set(side * 28.0, 0.03, poolCenterZ);
    outerLawn.receiveShadow = !isSoftwareGl;
    gardensGroup.add(outerLawn);

    // Cross-axis east-west water/sandstone garden path dividing Charbagh into four quadrants
    const crossPath = new THREE.Mesh(
      track(new THREE.BoxGeometry(38, 0.14, 3.2)),
      walkwaySandstoneMat
    );
    crossPath.position.set(side * 28.0, 0.055, poolCenterZ);
    gardensGroup.add(crossPath);

    // Seasonal subtle Mughal flowerbeds (marigold/rose clusters flanking outer lawns)
    const flowerPalette = ['#d86c2f', '#b83c42', '#e0a938', '#ece4cf'];
    for (let f = 0; f < 18; f++) {
      const fx = side * (9.8 + rand() * 2.2);
      const fz = 30.0 + f * 2.8 + (rand() - 0.5) * 0.8;
      const bed = new THREE.Mesh(
        track(new THREE.DodecahedronGeometry(0.32 + rand() * 0.16, 0)),
        track(new THREE.MeshStandardMaterial({
          color: flowerPalette[f % flowerPalette.length],
          roughness: 0.9,
          metalness: 0.0,
        }))
      );
      bed.scale.set(1.2, 0.48, 1.4);
      bed.position.set(fx, 0.18, fz);
      gardensGroup.add(bed);
    }
  });

  // ------------------------------------------------------------------
  // 4. MANICURED CYPRESS AVENUES & VARIED BROADLEAF CHARBAGH TREES
  //    Organic height/tilt/tint variation — never identical clones!
  // ------------------------------------------------------------------
  const cypressTrees: THREE.Group[] = [];
  const cypressLobeGeo = track(new THREE.DodecahedronGeometry(0.46, 1));
  const trunkGeo = track(new THREE.CylinderGeometry(0.08, 0.12, 0.95, 7));

  [-1, 1].forEach((side) => {
    for (let i = 0; i < 12; i++) {
      const tz = 29.0 + i * 4.72 + (rand() - 0.5) * 0.28;
      const tx = side * (4.12 + (rand() - 0.5) * 0.18);
      const hScale = 0.88 + rand() * 0.34;
      const wScale = 0.72 + rand() * 0.26;

      const cGroup = new THREE.Group();
      cGroup.position.set(tx, 0.08, tz);
      cGroup.rotation.y = rand() * Math.PI * 2;
      cGroup.userData.phase = i * 0.77 + side * 1.4;

      const tr = new THREE.Mesh(trunkGeo, barkMat);
      tr.position.y = 0.48;
      tr.castShadow = !isSoftwareGl;

      const shadeMat = cypressMat.clone();
      shadeMat.color.offsetHSL((rand() - 0.5) * 0.03, (rand() - 0.5) * 0.06, (rand() - 0.5) * 0.04);
      track(shadeMat);

      const low = new THREE.Mesh(cypressLobeGeo, shadeMat);
      low.scale.set(wScale * 0.95, hScale * 1.65, wScale * 0.95);
      low.position.y = 1.45 * hScale;
      low.castShadow = !isSoftwareGl;

      const mid = new THREE.Mesh(cypressLobeGeo, shadeMat);
      mid.scale.set(wScale * 0.9, hScale * 1.85, wScale * 0.9);
      mid.position.y = 2.55 * hScale;
      mid.castShadow = !isSoftwareGl;

      const top = new THREE.Mesh(cypressLobeGeo, shadeMat);
      top.scale.set(wScale * 0.62, hScale * 1.45, wScale * 0.62);
      top.position.y = 3.55 * hScale;
      top.castShadow = !isSoftwareGl;

      cGroup.add(tr, low, mid, top);
      gardensGroup.add(cGroup);
      cypressTrees.push(cGroup);
    }
  });

  // Lush Organic Mughal Broadleaf Shade Trees framing Charbagh quadrants (leaving sightlines open!)
  const addBroadleafTree = (tx: number, tz: number, scale: number, seedOffset: number) => {
    const r = seededRand(seedOffset);
    const tGrp = new THREE.Group();
    tGrp.position.set(tx, 0.05, tz);
    tGrp.rotation.y = r() * Math.PI * 2;

    const mainTrunk = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.24 * scale, 0.42 * scale, 3.6 * scale, 8)),
      barkMat
    );
    mainTrunk.position.y = 1.8 * scale;
    mainTrunk.castShadow = !isSoftwareGl;
    tGrp.add(mainTrunk);

    const leafMat = (r() > 0.4 ? canopyMat : darkShrubMat).clone();
    leafMat.color.offsetHSL((r() - 0.5) * 0.035, (r() - 0.5) * 0.08, (r() - 0.5) * 0.05);
    track(leafMat);

    const lobes = 4 + Math.floor(r() * 3);
    for (let l = 0; l < lobes; l++) {
      const la = (l / lobes) * Math.PI * 2 + r() * 0.6;
      const lr = (l === 0 ? 0 : 1.35 + r() * 1.1) * scale;
      const ly = (l === 0 ? 5.2 : 3.9 + r() * 1.4) * scale;
      const rad = (l === 0 ? 2.55 : 1.85 + r() * 0.85) * scale;
      const lobe = new THREE.Mesh(
        track(new THREE.DodecahedronGeometry(rad, 1)),
        leafMat
      );
      lobe.scale.set(1.0 + r() * 0.28, 0.68 + r() * 0.22, 1.0 + r() * 0.26);
      lobe.position.set(Math.cos(la) * lr, ly, Math.sin(la) * lr);
      lobe.castShadow = !isSoftwareGl;
      lobe.receiveShadow = !isSoftwareGl;
      tGrp.add(lobe);
    }
    gardensGroup.add(tGrp);
  };

  // Frame east/west sides of the Charbagh carefully so Mosque left & Jawab right peek over foliage!
  const treePlacements: Array<[number, number, number]> = [
    [-21, 30, 1.15], [-29, 34, 1.25], [-17, 42, 0.92], [-27, 46, 1.18],
    [-22, 61, 1.08], [-32, 64, 1.32], [-18, 72, 1.05], [-30, 76, 1.22],
    [-40, 32, 1.12], [-44, 52, 1.28], [-42, 70, 1.16],
    [21, 30, 1.12], [29, 35, 1.28], [17, 43, 0.94], [28, 47, 1.2],
    [22, 62, 1.12], [33, 66, 1.25], [19, 73, 1.0], [31, 77, 1.18],
    [40, 31, 1.15], [45, 50, 1.26], [42, 71, 1.18],
    // Subtle dark grove flanking behind Mosque/Jawab outer edges
    [-64, 18, 1.25], [-70, 8, 1.35], [64, 18, 1.22], [70, 8, 1.3],
    // Low shrub cushions near lawn corners
    [-12.5, 31, 0.55], [12.5, 31, 0.58], [-12.5, 50, 0.52], [12.5, 50, 0.54],
    [-12.5, 68, 0.56], [12.5, 68, 0.55],
  ];
  treePlacements.forEach(([x, z, s], idx) => {
    addBroadleafTree(x, z, s, 4000 + idx * 97);
  });

  // ------------------------------------------------------------------
  // 5. RED SANDSTONE GARDEN ENCLOSURE WALL & SOUTHERN DARWAZA GATEWAY
  // ------------------------------------------------------------------
  [-1, 1].forEach((side) => {
    const sideWall = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.4, 5.2, 118)),
      agraSandstoneMat
    );
    sideWall.position.set(side * 66.5, 2.6, 36);
    agraContextGroup.add(sideWall);
  });

  // Great Southern Gateway (Darwaza-i-Rauza) silhouette framing the south horizon
  const darwaza = new THREE.Group();
  darwaza.position.set(0, 0, 96);
  const dMain = new THREE.Mesh(
    createMughalArchWallGeo(34, 15.5, 6.2, 7.6, 12.2, 10),
    agraSandstoneMat
  );
  dMain.position.y = 0;
  const dTrim = new THREE.Mesh(track(new THREE.BoxGeometry(34.6, 0.5, 10.6)), trimWhiteBandMat);
  dTrim.position.y = 15.5;
  darwaza.add(dMain, dTrim);
  // Subtle row of miniature white cupolas (guldastas/chhatris) crowning the gateway
  for (let i = -5; i <= 5; i++) {
    const cup = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.62, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65)),
      marbleDomeMat
    );
    cup.position.set(i * 2.1, 16.5, 0);
    darwaza.add(cup);
  }
  agraContextGroup.add(darwaza);

  tagPart(gardensGroup, 'gardens');

  // ------------------------------------------------------------------
  // 6. AGRA & YAMUNA RIVER GEOGRAPHICAL CONTEXT (BEHIND MONUMENT -Z)
  // ------------------------------------------------------------------
  const yamunaWaterUniforms = {
    uTime: { value: 0 },
    uHorizon: { value: new THREE.Color('#d8c8b0') },
    uSunDir: { value: new THREE.Vector3(0.4, 0.4, 0.2).normalize() },
    uSunColor: { value: new THREE.Color('#ffe8bc') },
  };
  const yamunaMat = track(
    new THREE.ShaderMaterial({
      uniforms: yamunaWaterUniforms,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uHorizon;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        varying vec3 vWorldPos;
        void main() {
          vec2 p = vWorldPos.xz;
          float r1 = sin(p.x * 0.22 + uTime * 0.65) * cos(p.y * 0.35 - uTime * 0.4);
          float r2 = sin(p.x * 0.55 - p.y * 0.45 + uTime * 1.1);
          vec3 N = normalize(vec3(r1 * 0.045, 1.0, r2 * 0.035));
          vec3 V = normalize(cameraPosition - vWorldPos);
          float fres = 0.22 + 0.68 * pow(1.0 - max(dot(N, V), 0.0), 3.0);
          vec3 riverBody = vec3(0.24, 0.28, 0.25);
          vec3 col = mix(riverBody, uHorizon * 0.92, fres);
          vec3 H = normalize(normalize(uSunDir) + V);
          col += uSunColor * pow(max(dot(N, H), 0.0), 90.0) * 0.35;
          // Soft horizon blend
          float dist = length(p - cameraPosition.xz);
          col = mix(col, uHorizon, smoothstep(85.0, 230.0, dist));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    })
  );
  const yamunaRiver = new THREE.Mesh(track(new THREE.PlaneGeometry(460, 175)), yamunaMat);
  yamunaRiver.rotation.x = -Math.PI / 2;
  yamunaRiver.position.set(0, -0.35, -110);
  agraContextGroup.add(yamunaRiver);

  // Sandy alluvial riverbank apron immediately below the north terrace wall
  const southBank = new THREE.Mesh(track(new THREE.PlaneGeometry(440, 22)), riverSandMat);
  southBank.rotation.x = -Math.PI / 2;
  southBank.position.set(0, -0.18, -32);
  agraContextGroup.add(southBank);

  // Distant Mehtab Bagh opposite shore & low Agra plain horizon (zero fantasy mountains!)
  const northBank = new THREE.Mesh(track(new THREE.PlaneGeometry(480, 110)), riverSandMat);
  northBank.rotation.x = -Math.PI / 2;
  northBank.position.set(0, -0.14, -225);
  agraContextGroup.add(northBank);

  const distantTreeGeo = track(new THREE.DodecahedronGeometry(4.2, 0));
  const distantTreeMat = track(
    new THREE.MeshStandardMaterial({ color: '#455939', roughness: 0.94, metalness: 0.0 })
  );
  const distantTrees = new THREE.InstancedMesh(distantTreeGeo, distantTreeMat, 48);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 48; i++) {
    const px = -190 + (i / 47) * 380 + (rand() - 0.5) * 8;
    const pz = -182 - rand() * 35;
    const sc = 0.7 + rand() * 1.1;
    dummy.position.set(px, sc * 2.1, pz);
    dummy.scale.set(sc * 1.35, sc * 0.78, sc);
    dummy.rotation.y = rand() * Math.PI;
    dummy.updateMatrix();
    distantTrees.setMatrixAt(i, dummy.matrix);
  }
  distantTrees.computeBoundingSphere();
  agraContextGroup.add(distantTrees);

  // ------------------------------------------------------------------
  // 7. FOUR DETACHED THREE-TIER OUTWARD-LEANING MARBLE MINARETS
  //    Real placement: far outer plinth corners (±22.0, ±22.0), height ~20.0!
  // ------------------------------------------------------------------
  const minDist = 22.0;
  const minPlacements: Array<[number, number, number, number]> = [
    [-minDist, -minDist, 0.032, -0.032], // slight ~1.9° outward seismic tilt!
    [minDist, -minDist, -0.032, -0.032],
    [-minDist, minDist, 0.032, 0.032],
    [minDist, minDist, -0.032, 0.032],
  ];

  const minShaftGeo = track(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(1.92, 0.0),
        new THREE.Vector2(1.86, 0.75),
        new THREE.Vector2(1.48, 1.15),
        // Tier 1
        new THREE.Vector2(1.36, 5.75),
        new THREE.Vector2(1.84, 5.95), // Balcony 1 corbel
        new THREE.Vector2(1.92, 6.42),
        new THREE.Vector2(1.32, 6.46),
        // Tier 2
        new THREE.Vector2(1.16, 11.45),
        new THREE.Vector2(1.62, 11.65), // Balcony 2 corbel
        new THREE.Vector2(1.70, 12.12),
        new THREE.Vector2(1.10, 12.16),
        // Tier 3
        new THREE.Vector2(0.95, 16.45),
        new THREE.Vector2(1.44, 16.68), // Top balcony
        new THREE.Vector2(1.52, 17.16),
        new THREE.Vector2(0.0, 17.16),
      ],
      22
    )
  );
  const minColGeo = track(new THREE.CylinderGeometry(0.11, 0.13, 2.05, 8));
  const minCupolaGeo = track(
    new THREE.LatheGeometry([
      new THREE.Vector2(0.98, 0),
      new THREE.Vector2(1.04, 0.35),
      new THREE.Vector2(0.96, 0.78),
      new THREE.Vector2(0.55, 1.25),
      new THREE.Vector2(0.0, 1.52),
    ], 20)
  );
  const minFinialGeo = track(new THREE.ConeGeometry(0.11, 1.45, 8));
  const minRingGeo = track(new THREE.CylinderGeometry(1.45, 1.45, 0.16, 20, 1, true));
  const minBandMat = track(
    new THREE.MeshStandardMaterial({ color: '#453e37', roughness: 0.65, metalness: 0.05 })
  );

  minPlacements.forEach(([mx, mz, leanZ, leanX]) => {
    const mGroup = new THREE.Group();
    mGroup.position.set(mx, plinthY, mz);
    mGroup.rotation.set(leanX, 0, leanZ);

    // Octagonal plinth base
    const mBase = new THREE.Mesh(track(new THREE.CylinderGeometry(2.15, 2.25, 1.2, 8)), marblePlinthMat);
    mBase.position.y = 0.6;
    mBase.castShadow = !isSoftwareGl;
    mGroup.add(mBase);

    const shaft = new THREE.Mesh(minShaftGeo, marbleMainMat);
    shaft.castShadow = !isSoftwareGl;
    shaft.receiveShadow = !isSoftwareGl;
    mGroup.add(shaft);

    // Horizontal dark-slate ashlar masonry bands creating authentic Taj minaret course rhythm!
    [2.6, 4.15, 8.15, 9.75, 13.7, 15.1].forEach((ry) => {
      const taper = THREE.MathUtils.lerp(1.42, 0.98, ry / 17.0);
      const band = new THREE.Mesh(minRingGeo, minBandMat);
      band.scale.set(taper / 1.45, 0.55, taper / 1.45);
      band.position.y = ry;
      mGroup.add(band);
    });

    // Top 8-column chhatri kiosk cupola & gilded kalash finial
    for (let c = 0; c < 8; c++) {
      const ca = (c / 8) * Math.PI * 2;
      const col = new THREE.Mesh(minColGeo, marbleMainMat);
      col.position.set(Math.cos(ca) * 0.78, 18.18, Math.sin(ca) * 0.78);
      mGroup.add(col);
    }
    const cupola = new THREE.Mesh(minCupolaGeo, marbleDomeMat);
    cupola.position.y = 19.15;
    cupola.castShadow = !isSoftwareGl;
    const fin = new THREE.Mesh(minFinialGeo, gildedBronzeMat);
    fin.position.y = 21.35;
    mGroup.add(cupola, fin);

    minaretsGroup.add(mGroup);
  });
  tagPart(minaretsGroup, 'minarets');

  // ------------------------------------------------------------------
  // 8. INNER SANCTUM (OCTAGONAL JALI SCREEN, TWIN CENOTAPHS, INNER DOME)
  // ------------------------------------------------------------------
  const sanctumFloor = new THREE.Mesh(
    track(new THREE.CylinderGeometry(8.6, 8.6, 0.16, 16)),
    marbleFloorMat
  );
  sanctumFloor.position.y = plinthY + 0.08;
  sanctumGroup.add(sanctumFloor);

  const jaliPillarGeo = track(new THREE.CylinderGeometry(0.18, 0.22, 2.85, 8));
  const jaliPanelGeo = track(new THREE.BoxGeometry(0.18, 2.4, 3.1));
  for (let j = 0; j < 8; j++) {
    const a = (j / 8) * Math.PI * 2 + Math.PI / 8;
    const jp = new THREE.Mesh(jaliPillarGeo, marbleMainMat);
    jp.position.set(Math.cos(a) * 4.4, plinthY + 1.5, Math.sin(a) * 4.4);
    sanctumGroup.add(jp);
    if (j !== 1) {
      const panel = new THREE.Mesh(jaliPanelGeo, jaliMat);
      panel.position.set(Math.cos(a) * 4.15, plinthY + 1.38, Math.sin(a) * 4.15);
      panel.rotation.y = -a;
      sanctumGroup.add(panel);
    }
  }

  const buildCenotaph = (cx: number, hScale: number) => {
    const g = new THREE.Group();
    g.position.set(cx, plinthY + 0.16, 0);
    const p1 = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 0.42 * hScale, 2.3)), marbleMainMat);
    p1.position.y = 0.21 * hScale;
    const p2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.68 * hScale, 1.9)), marbleMainMat);
    p2.position.y = 0.72 * hScale;
    const crest = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 0.26 * hScale, 1.5)), gildedBronzeMat);
    crest.position.y = 1.15 * hScale;
    g.add(p1, p2, crest);
    return g;
  };
  sanctumGroup.add(buildCenotaph(1.15, 1.0), buildCenotaph(-1.25, 1.24));

  const innerVault = new THREE.Mesh(
    track(new THREE.SphereGeometry(6.15, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.52)),
    innerBrickMat
  );
  innerVault.position.y = plinthY + 8.85;
  sanctumGroup.add(innerVault);

  const lanternPivot = new THREE.Group();
  lanternPivot.position.set(0, plinthY + 14.5, 0);
  const lampCord = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.04, 0.04, 7.6, 6)),
    agedBronzeMat
  );
  lampCord.position.set(0, -3.8, 0);
  const lampLantern = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.55, 1)), gildedBronzeMat);
  lampLantern.position.set(0, -7.75, 0);
  lanternPivot.add(lampCord, lampLantern);
  sanctumGroup.add(lanternPivot);
  tagPart(sanctumGroup, 'sanctum');

  // ------------------------------------------------------------------
  // 9. MONUMENTAL MAUSOLEUM SHELL (28.3 x 28.3 w/ 5.3 Chamfers!)
  //    Cleanly splittable into northHalf (-Z) and southHalf (+Z)
  // ------------------------------------------------------------------
  const bodySize = 28.3;
  const chamfer = 5.3;
  const wallHeight = 10.65;
  const pishtaqWidth = 11.4;
  const pishtaqHeight = 15.8;

  const mainPishtaqGeo = track(
    createMughalArchWallGeo(pishtaqWidth, pishtaqHeight, 3.85, 5.4, 11.2, 2.2)
  );
  const sideWingArchGeo = track(
    createMughalArchWallGeo(5.6, wallHeight, 1.75, 2.8, 4.7, 1.45)
  );
  const pishtaqOverlayGeo = track(new THREE.PlaneGeometry(pishtaqWidth + 0.1, pishtaqHeight + 0.1));
  const jaliWindowGeo = track(new THREE.PlaneGeometry(4.0, 4.4));
  const guldastaShaftGeo = track(new THREE.CylinderGeometry(0.16, 0.24, 3.1, 10));
  const guldastaBulbGeo = track(new THREE.SphereGeometry(0.32, 12, 10));
  const guldastaTipGeo = track(new THREE.ConeGeometry(0.09, 0.85, 8));

  const buildDetailedFacadeBay = (
    target: THREE.Group,
    px: number,
    pz: number,
    rotY: number,
    isMainPishtaq: boolean
  ) => {
    const fg = new THREE.Group();
    fg.position.set(px, plinthY, pz);
    fg.rotation.y = rotY;

    if (isMainPishtaq) {
      const archMass = new THREE.Mesh(mainPishtaqGeo, marbleMainMat);
      archMass.position.set(0, 0, -0.45);
      archMass.castShadow = !isSoftwareGl;
      archMass.receiveShadow = !isSoftwareGl;
      fg.add(archMass);

      // Calligraphic black-jasper frame + pietra dura floral arabesque spandrel overlay (image_d953488c!)
      const overlay = new THREE.Mesh(pishtaqOverlayGeo, pishtaqOverlayMat);
      overlay.position.set(0, pishtaqHeight * 0.5, 0.72);
      fg.add(overlay);

      // Deep shadowed recessed iwan back wall with arched blind niches
      const recessBack = new THREE.Mesh(track(new THREE.PlaneGeometry(8.0, 12.6)), archInteriorMat);
      recessBack.position.set(0, 6.2, -2.55);
      fg.add(recessBack);

      // Side reveal walls of the deep arched iwan recess
      [-3.85, 3.85].forEach((sx) => {
        const reveal = new THREE.Mesh(track(new THREE.PlaneGeometry(2.6, 8.6)), archInteriorMat);
        reveal.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
        reveal.position.set(sx, 4.3, -1.25);
        fg.add(reveal);
      });

      // Signature arched pierced marble jali window lattice at bottom center of iwan
      const jali = new THREE.Mesh(jaliWindowGeo, jaliMat);
      jali.position.set(0, 3.3, -2.42);
      fg.add(jali);

      // Upper smaller recessed pointed opening above main jali
      const upperJali = new THREE.Mesh(track(new THREE.PlaneGeometry(3.2, 2.2)), jaliMat);
      upperJali.position.set(0, 7.6, -2.42);
      fg.add(upperJali);

      // Parapet horizontal cornice inlay cap
      const cap = new THREE.Mesh(
        track(new THREE.BoxGeometry(pishtaqWidth + 0.5, 0.44, 2.55)),
        marbleInlayBandMat
      );
      cap.position.set(0, pishtaqHeight + 0.22, -0.45);
      fg.add(cap);

      // Iconic crowning Guldasta lotus pinnacles flanking the central Pishtaq!
      [-pishtaqWidth * 0.5 + 0.1, pishtaqWidth * 0.5 - 0.1].forEach((gx) => {
        const pin = new THREE.Mesh(guldastaShaftGeo, marbleMainMat);
        pin.position.set(gx, pishtaqHeight + 1.55, 0.35);
        const bulb = new THREE.Mesh(guldastaBulbGeo, marbleDomeMat);
        bulb.position.set(gx, pishtaqHeight + 3.2, 0.35);
        const tip = new THREE.Mesh(guldastaTipGeo, gildedBronzeMat);
        tip.position.set(gx, pishtaqHeight + 3.75, 0.35);
        fg.add(pin, bulb, tip);
      });
    } else {
      // Flanking two-story arched wing bay (with distinct upper & lower shadowed alcoves!)
      const wing = new THREE.Mesh(sideWingArchGeo, marbleMainMat);
      wing.castShadow = !isSoftwareGl;
      wing.receiveShadow = !isSoftwareGl;
      fg.add(wing);

      const lowerRecess = new THREE.Mesh(track(new THREE.PlaneGeometry(3.6, 4.9)), archInteriorMat);
      lowerRecess.position.set(0, 2.45, -0.82);
      fg.add(lowerRecess);

      const upperPanel = new THREE.Mesh(track(new THREE.BoxGeometry(4.9, 4.5, 0.4)), marblePlinthMat);
      upperPanel.position.set(0, 8.2, 0.1);
      fg.add(upperPanel);

      const upperRecess = new THREE.Mesh(
        track(new THREE.PlaneGeometry(3.1, 3.0)),
        archInteriorMat
      );
      upperRecess.position.set(0, 8.1, -0.58);
      fg.add(upperRecess);

      const trim = new THREE.Mesh(track(new THREE.BoxGeometry(5.85, 0.34, 1.75)), marbleInlayBandMat);
      trim.position.set(0, wallHeight + 0.17, 0);
      fg.add(trim);
    }

    target.add(fg);
  };

  const buildMausoleumHalf = (target: THREE.Group, zSign: 1 | -1) => {
    const wallGrp = new THREE.Group();
    const halfD = bodySize * 0.5;

    // Solid half-shell octagonal core ensuring zero gaps between wings from every angle
    const coreGeo = track(new THREE.BoxGeometry(bodySize - chamfer * 0.85, wallHeight, halfD - 0.8));
    const coreMesh = new THREE.Mesh(coreGeo, marbleMainMat);
    coreMesh.position.set(0, plinthY + wallHeight * 0.5, zSign * (halfD * 0.5 - 0.25));
    coreMesh.castShadow = !isSoftwareGl;
    coreMesh.receiveShadow = !isSoftwareGl;
    // Actually keep center open so cutaway split reveals inner sanctum & cenotaphs cleanly!
    coreMesh.visible = false;

    // Central grand Pishtaq (South & North)
    buildDetailedFacadeBay(wallGrp, 0, zSign * halfD, zSign === 1 ? 0 : Math.PI, true);

    // Flanking two-story arched wings beside central Pishtaq
    [-1, 1].forEach((xSign) => {
      buildDetailedFacadeBay(wallGrp, xSign * 8.4, zSign * (halfD - 0.42), zSign === 1 ? 0 : Math.PI, false);

      // Chamfered Baghdadi corner two-story recessed bay (signature anti-box silhouette!)
      const cx = xSign * (halfD - chamfer * 0.48);
      const cz = zSign * (halfD - chamfer * 0.48);
      const cAngle = Math.atan2(cx, cz);
      buildDetailedFacadeBay(wallGrp, cx, cz, cAngle, false);

      // East & West grand half-wing faces connecting into side pishtaqs
      buildDetailedFacadeBay(wallGrp, xSign * halfD, zSign * 6.8, xSign * Math.PI * 0.5, false);

      // Slender corner guldasta pinnacles at each roofline junction
      const cgPin = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.11, 0.16, 1.85, 8)),
        marbleMainMat
      );
      cgPin.position.set(xSign * (halfD - 0.25), plinthY + wallHeight + 0.92, zSign * (halfD - chamfer * 0.95));
      wallGrp.add(cgPin);
    });

    // Side Pishtaq mini-crowns framing East & West elevations
    [-1, 1].forEach((xSign) => {
      const sideArchHalf = new THREE.Mesh(
        track(new THREE.BoxGeometry(2.2, pishtaqHeight - wallHeight, 5.7)),
        marbleMainMat
      );
      sideArchHalf.position.set(
        xSign * (halfD - 0.6),
        plinthY + wallHeight + (pishtaqHeight - wallHeight) * 0.5,
        zSign * 2.85
      );
      wallGrp.add(sideArchHalf);

      const sOverlay = new THREE.Mesh(
        track(new THREE.PlaneGeometry(5.7, pishtaqHeight - wallHeight + 0.4)),
        marbleInlayBandMat
      );
      sOverlay.rotation.y = xSign * Math.PI * 0.5;
      sOverlay.position.set(
        xSign * (halfD + 0.52),
        plinthY + wallHeight + (pishtaqHeight - wallHeight) * 0.5,
        zSign * 2.85
      );
      wallGrp.add(sOverlay);
    });

    // Flat Makrana marble roof slab half with subtle chamfer
    const roofGeo = track(new THREE.BoxGeometry(bodySize - 1.2, 0.55, halfD - 0.4));
    const roofHalf = new THREE.Mesh(roofGeo, marbleFloorMat);
    roofHalf.position.set(0, plinthY + wallHeight + 0.15, zSign * (halfD * 0.5 - 0.15));
    roofHalf.receiveShadow = !isSoftwareGl;
    wallGrp.add(roofHalf);

    tagPart(wallGrp, 'pishtaq');
    target.add(wallGrp);

    // 4 Corner Roof Chhatri Pavilions (2 per half, slender 8-column kiosks!)
    [-1, 1].forEach((xSign) => {
      const chGrp = new THREE.Group();
      chGrp.position.set(xSign * 8.65, plinthY + wallHeight + 0.42, zSign * 8.65);

      const chBase = new THREE.Mesh(
        track(new THREE.CylinderGeometry(2.45, 2.55, 0.45, 8)),
        marblePlinthMat
      );
      chBase.position.y = 0.22;
      chGrp.add(chBase);

      for (let c = 0; c < 8; c++) {
        const ca = (c / 8) * Math.PI * 2;
        const col = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.14, 0.17, 2.95, 8)),
          marbleMainMat
        );
        col.position.set(Math.cos(ca) * 1.92, 1.9, Math.sin(ca) * 1.92);
        col.castShadow = !isSoftwareGl;
        chGrp.add(col);
      }

      // Overhanging curved Mughal chhajja eave
      const eave = new THREE.Mesh(
        track(new THREE.CylinderGeometry(2.92, 2.52, 0.26, 8)),
        marbleInlayBandMat
      );
      eave.position.y = 3.45;
      chGrp.add(eave);

      const chDome = new THREE.Mesh(
        track(
          new THREE.LatheGeometry([
            new THREE.Vector2(2.15, 0),
            new THREE.Vector2(2.26, 0.85),
            new THREE.Vector2(2.12, 1.75),
            new THREE.Vector2(1.38, 2.65),
            new THREE.Vector2(0.45, 3.15),
            new THREE.Vector2(0.0, 3.45),
          ], 24)
        ),
        marbleDomeMat
      );
      chDome.position.y = 3.52;
      chDome.castShadow = !isSoftwareGl;
      chGrp.add(chDome);

      const chFin = new THREE.Mesh(track(new THREE.ConeGeometry(0.12, 1.55, 8)), gildedBronzeMat);
      chFin.position.y = 7.7;
      chGrp.add(chFin);

      tagPart(chGrp, 'dome');
      target.add(chGrp);
    });
  };

  buildMausoleumHalf(northHalf, -1);
  buildMausoleumHalf(southHalf, 1);

  // ------------------------------------------------------------------
  // 10. ICONIC BULBOUS DOUBLE ONION DOME (AMRUD DOME) + INVERTED LOTUS + KALASH
  //     Swells gracefully wider than its tall drum — zero boxy dome!
  // ------------------------------------------------------------------
  const onionProfile: THREE.Vector2[] = [
    new THREE.Vector2(5.48, 0.0),   // Tall drum base
    new THREE.Vector2(5.44, 3.65),  // Vertical drum neck
    new THREE.Vector2(5.32, 4.35),  // Delicate neck pinch
    new THREE.Vector2(6.35, 5.85),  // Lower bulbous swell
    new THREE.Vector2(6.92, 7.65),  // Widest iconic belly (> drum!)
    new THREE.Vector2(6.62, 9.55),  // Smooth upper curve
    new THREE.Vector2(5.32, 11.45),
    new THREE.Vector2(3.38, 13.05),
    new THREE.Vector2(1.68, 13.95),
    new THREE.Vector2(1.22, 14.32),
    new THREE.Vector2(1.68, 14.78), // Flared inverted lotus petal crown collar
    new THREE.Vector2(0.45, 15.18),
    new THREE.Vector2(0.0, 15.26),
  ];

  const domeNorthGeo = track(new THREE.LatheGeometry(onionProfile, 52, Math.PI * 0.5, Math.PI));
  const domeSouthGeo = track(new THREE.LatheGeometry(onionProfile, 52, -Math.PI * 0.5, Math.PI));

  const drumBandN = new THREE.Mesh(
    track(new THREE.CylinderGeometry(5.52, 5.52, 0.92, 36, 1, true, Math.PI * 0.5, Math.PI)),
    drumBandMat
  );
  drumBandN.position.y = plinthY + wallHeight + 0.85;
  const domeNMesh = new THREE.Mesh(domeNorthGeo, marbleDomeMat);
  domeNMesh.position.y = plinthY + wallHeight + 0.36;
  domeNMesh.castShadow = !isSoftwareGl;
  domeNMesh.receiveShadow = !isSoftwareGl;
  const domeNorthGrp = new THREE.Group();
  domeNorthGrp.add(domeNMesh, drumBandN);
  tagPart(domeNorthGrp, 'dome');
  northHalf.add(domeNorthGrp);

  const drumBandS = new THREE.Mesh(
    track(new THREE.CylinderGeometry(5.52, 5.52, 0.92, 36, 1, true, -Math.PI * 0.5, Math.PI)),
    drumBandMat
  );
  drumBandS.position.y = plinthY + wallHeight + 0.85;
  const domeSMesh = new THREE.Mesh(domeSouthGeo, marbleDomeMat);
  domeSMesh.position.y = plinthY + wallHeight + 0.36;
  domeSMesh.castShadow = !isSoftwareGl;
  domeSMesh.receiveShadow = !isSoftwareGl;
  const domeSouthGrp = new THREE.Group();
  domeSouthGrp.add(domeSMesh, drumBandS);
  tagPart(domeSouthGrp, 'dome');
  southHalf.add(domeSouthGrp);

  // Gleaming Gilded Kalash Lotus Spire + Crescent
  const kalash = new THREE.Group();
  kalash.position.y = plinthY + wallHeight + 15.55;
  const kalashMesh = new THREE.Mesh(
    track(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.0, 0.0),
          new THREE.Vector2(0.56, 0.45),
          new THREE.Vector2(0.24, 0.92),
          new THREE.Vector2(0.68, 1.55),
          new THREE.Vector2(0.22, 2.25),
          new THREE.Vector2(0.42, 2.75),
          new THREE.Vector2(0.11, 4.1),
          new THREE.Vector2(0.0, 4.65),
        ],
        20
      )
    ),
    gildedBronzeMat
  );
  const crescent = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.48, 0.075, 10, 20, Math.PI * 1.35)),
    gildedBronzeMat
  );
  crescent.rotation.z = Math.PI * 0.82;
  crescent.position.y = 4.32;
  kalash.add(kalashMesh, crescent);
  tagPart(kalash, 'dome');
  northHalf.add(kalash);

  // Suppress unused helper warning
  void createChamferedOctagonGeo;

  const update = (
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    elapsedSec: number,
    dampedCutaway: number,
    sunDir: THREE.Vector3,
    sunColor: THREE.Color,
    horizonColor: THREE.Color,
    poolDeepColor: THREE.Color,
    skyTint: THREE.Color,
    rippleStrength: number
  ) => {
    const split = dampedCutaway * 14.5;
    northHalf.position.set(0, 0, -split);
    southHalf.position.set(0, 0, split);

    lanternPivot.rotation.z = Math.sin(elapsedSec * 0.9) * 0.028;
    lanternPivot.rotation.x = Math.cos(elapsedSec * 0.65) * 0.018;

    for (let i = 0; i < cypressTrees.length; i++) {
      const t = cypressTrees[i];
      const ph = (t.userData.phase as number) || 0;
      t.rotation.z = Math.sin(elapsedSec * 1.15 + ph) * 0.022;
      t.rotation.x = Math.cos(elapsedSec * 0.85 + ph) * 0.014;
    }

    yamunaWaterUniforms.uTime.value = elapsedSec;
    yamunaWaterUniforms.uHorizon.value.copy(horizonColor);
    yamunaWaterUniforms.uSunDir.value.copy(sunDir).normalize();
    yamunaWaterUniforms.uSunColor.value.copy(sunColor);

    poolWater.update(
      renderer,
      scene,
      camera,
      elapsedSec,
      sunDir,
      sunColor,
      poolDeepColor,
      skyTint,
      rippleStrength
    );
  };

  const dispose = () => {
    poolWater.dispose();
    tex.dispose();
    disposables.forEach((d) => d.dispose());
  };

  return {
    root,
    northHalf,
    southHalf,
    lanternPivot,
    cypressTrees,
    poolWater,
    yamunaWaterUniforms,
    marbleMaterials: [marbleMainMat, marblePlinthMat, marbleDomeMat],
    update,
    dispose,
  };
}
