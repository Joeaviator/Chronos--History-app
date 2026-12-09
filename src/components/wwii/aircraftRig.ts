import * as THREE from 'three';
import { WwiiEquipment, WwiiEquipmentComponent } from '../../data/wwii/types';
import {
  SPITFIRE_HIDDEN_NODE_NAMES,
  SpitfireGroundAudit,
  SpitfireLiveryId,
  buildSculptedRotolFourBladeProp,
  buildSpitfireCockpitInteriorDetails,
  buildSpitfireLiveryTexture,
  createSpitfireSurfaceMaps,
} from './spitfireDetail';
import {
  MustangLiveryUniform,
  buildMustangCockpitAndCanopy,
  buildMustangHamiltonStandardProp,
  createMustangAirframeSkinMaterial,
  createMustangSurfaceMaps,
  createMustangWheelMaterial,
  liveryIdToIndex,
} from './p51Detail';
import {
  Bf109LiveryUniform,
  bf109LiveryIdToIndex,
  createBf109AirframeSkinMaterial,
  createBf109SurfaceMaps,
} from './bf109Detail';
import {
  A6mZeroLiveryUniform,
  a6mZeroLiveryIdToIndex,
  createA6mZeroAirframeSkinMaterial,
  createA6mZeroSurfaceMaps,
} from './a6mZeroDetail';
import {
  LancasterLiveryUniform,
  lancasterLiveryIdToIndex,
  createLancasterAirframeSkinMaterial,
  createLancasterSurfaceMaps,
} from './lancasterDetail';
import {
  Ju87LiveryUniform,
  buildJu87InteriorAndDetails,
  createJu87AirframeSkinMaterial,
  createJu87PropBladeMaterial,
  createJu87SpinnerMaterial,
  createJu87SurfaceMaps,
  ju87LiveryIdToIndex,
} from './ju87Detail';
import {
  Fw190LiveryUniform,
  buildFw190EngineAndCockpitDetails,
  createFw190AirframeSkinMaterial,
  createFw190PropBladeMaterial,
  createFw190SpinnerMaterial,
  createFw190SurfaceMaps,
  fw190LiveryIdToIndex,
} from './fw190Detail';
import {
  HurricaneLiveryUniform,
  buildHurricaneMerlinAndCockpitDetails,
  createHurricaneAirframeSkinMaterial,
  createHurricaneCodeDecalAtlas,
  createHurricaneInstrumentPanelTex,
  createHurricanePropBladeMaterial,
  createHurricaneSpinnerMaterial,
  createHurricaneSurfaceMaps,
  hurricaneLiveryIdToIndex,
} from './hurricaneDetail';
import {
  Ki43LiveryUniform,
  createKi43AirframeSkinMaterial,
  createKi43InstrumentPanelTex,
  createKi43PropBladeMaterial,
  createKi43SpinnerMaterial,
  createKi43SurfaceMaps,
  ki43LiveryIdToIndex,
} from './ki43Detail';

export interface AircraftPhysicalSpec {
  massKg: number;
  maxRpm: number;
  idleRpm: number;
  numEngines: number;
  hasRetractableGear: boolean;
  fixedGearNote?: string;
  hasSlidingCanopy: boolean;
  canopyLabel: string;
  canopyNote?: string;
  engineStartOrder: number[];
  wingspanUnits: number;
  propRadiusUnits: number;
  strutStrokeUnits: number;
  wingAreaFactor: number;
}

export interface GearAssemblyRig {
  side: 'left' | 'right' | 'tail';
  retractGroup: THREE.Group;
  oleoGroup: THREE.Group;
  wheelGroup: THREE.Group;
  wheelSpinAxis: 'x' | 'y';
  wheelSpinSign: number;
  wheelRadius: number;
  foldedRetractAngleZ: number;
  deployedRetractAngleZ: number;
  retractAxis: 'z' | 'x';
  retractTargetAngle: number;
  doorGroup?: THREE.Group;
  doorAxis?: 'z' | 'x';
  doorOpenAngle?: number;
  doorClosedAngle?: number;
  unscaledContactLocal: THREE.Vector3;
  unscaledCenterLocal: THREE.Vector3;
}

export interface PropellerRig {
  group: THREE.Group;
  radius: number;
  hubWorldInRoot: THREE.Vector3;
  solidObjects: THREE.Object3D[];
  blurDiscMesh: THREE.Mesh;
  spinSign: number;
  isSiren?: boolean;
}

export interface ControlSurfaceRig {
  group: THREE.Group;
  axis: 'x' | 'y' | 'z';
  sign: number;
  kind: 'aileronLeft' | 'aileronRight' | 'flap' | 'elevator' | 'rudder' | 'diveBrake' | 'slat';
  restPos?: THREE.Vector3;
}

export interface CanopyRig {
  kind: 'slideZ' | 'hingeZ' | 'fixed';
  slideGroups: { group: THREE.Group; restPos: THREE.Vector3; travelZ: number }[];
  hingeGroup?: { group: THREE.Group; openAngleZ: number };
  doorGroup?: { group: THREE.Group; openAngleZ: number };
}

export interface AircraftSimVisualState {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  propAnglesRad: number[];
  propRpms: number[];
  sirenAngleRad: number;
  leftWheelAngleRad: number;
  rightWheelAngleRad: number;
  tailWheelAngleRad: number;
  leftOleoCompress01: number;
  rightOleoCompress01: number;
  tailOleoCompress01: number;
  gearDeploy01: number;
  canopyOpen01: number;
  aileronAngleRad: number;
  elevatorAngleRad: number;
  rudderAngleRad: number;
  flapAngleRad: number;
  diveBrake01: number;
  engineShakeAmp: number;
  timeSec: number;
}

export interface ComponentGeometryData {
  meshes: THREE.Mesh[];
  anchorObj: THREE.Object3D;
  focusRadius: number;
}

export interface AircraftMechanicalRig {
  physicsRoot: THREE.Group;
  modelRoot: THREE.Group;
  spec: AircraftPhysicalSpec;
  restPitchRad: number;
  restHeightY: number;
  mainWheelContactZ: number;
  tailWheelContactZ: number;
  wheelTrackHalfX: number;
  mainWheelRadius: number;
  tailWheelRadius: number;
  propellers: PropellerRig[];
  sirenProps: PropellerRig[];
  gears: GearAssemblyRig[];
  controls: ControlSurfaceRig[];
  canopy: CanopyRig;
  componentMap: Record<string, ComponentGeometryData>;
  allMeshes: THREE.Mesh[];
  disposableResources: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
  };
  applyVisualState: (state: AircraftSimVisualState) => void;
  setPaintScheme: (schemeId: string) => void;
  setWireframeMode: (enabled: boolean) => void;
  setInspectionLift: (liftY: number) => void;
  getGroundAudit: () => SpitfireGroundAudit;
  getWorldWheelContacts: (outLeft: THREE.Vector3, outRight: THREE.Vector3, outTail: THREE.Vector3) => void;
  getWorldPropHubs: (outHubs: THREE.Vector3[]) => void;
  getCoreColliderBox: (targetBox: THREE.Box3) => void;
  dispose: () => void;
}

const AIRCRAFT_PHYSICAL_SPECS: Record<string, AircraftPhysicalSpec> = {
  'avro-lancaster': {
    massKg: 24500,
    maxRpm: 2650,
    idleRpm: 620,
    numEngines: 4,
    hasRetractableGear: true,
    hasSlidingCanopy: false,
    canopyLabel: 'Canopy (Fixed)',
    canopyNote: 'Bomber Command greenhouse flight deck has fixed frames & hinged roof escape hatch.',
    engineStartOrder: [1, 2, 0, 3], // Inboards DI/GI then outboards DE/GE
    wingspanUnits: 10.0,
    propRadiusUnits: 0.52,
    strutStrokeUnits: 0.14,
    wingAreaFactor: 1.25,
  },
  b17: {
    massKg: 24900,
    maxRpm: 2500,
    idleRpm: 600,
    numEngines: 4,
    hasRetractableGear: true,
    hasSlidingCanopy: false,
    canopyLabel: 'Canopy (Fixed)',
    canopyNote: 'B-17G flight deck uses fixed windscreens with side sliding storm panes.',
    engineStartOrder: [1, 2, 0, 3],
    wingspanUnits: 10.0,
    propRadiusUnits: 0.48,
    strutStrokeUnits: 0.14,
    wingAreaFactor: 1.25,
  },
  spitfire: {
    massKg: 3400,
    maxRpm: 3000,
    idleRpm: 680,
    numEngines: 1,
    hasRetractableGear: true,
    hasSlidingCanopy: true,
    canopyLabel: 'Canopy',
    engineStartOrder: [0],
    wingspanUnits: 8.2,
    propRadiusUnits: 1.32,
    strutStrokeUnits: 0.13,
    wingAreaFactor: 1.0,
  },
  hurricane: {
    massKg: 3550,
    maxRpm: 2850,
    idleRpm: 650,
    numEngines: 1,
    hasRetractableGear: true,
    hasSlidingCanopy: true,
    canopyLabel: 'Canopy',
    engineStartOrder: [0],
    wingspanUnits: 10.0,
    propRadiusUnits: 1.38,
    strutStrokeUnits: 0.14,
    wingAreaFactor: 1.08,
  },
  'p51-mustang': {
    massKg: 4580,
    maxRpm: 3000,
    idleRpm: 670,
    numEngines: 1,
    hasRetractableGear: true,
    hasSlidingCanopy: true,
    canopyLabel: 'Canopy',
    engineStartOrder: [0],
    wingspanUnits: 9.6,
    propRadiusUnits: 1.36,
    strutStrokeUnits: 0.14,
    wingAreaFactor: 1.0,
  },
  bf109: {
    massKg: 3150,
    maxRpm: 2800,
    idleRpm: 660,
    numEngines: 1,
    hasRetractableGear: true,
    hasSlidingCanopy: true,
    canopyLabel: 'Canopy (Hinged)',
    engineStartOrder: [0],
    wingspanUnits: 10.0,
    propRadiusUnits: 1.32,
    strutStrokeUnits: 0.13,
    wingAreaFactor: 0.96,
  },
  fw190: {
    massKg: 4400,
    maxRpm: 2700,
    idleRpm: 640,
    numEngines: 1,
    hasRetractableGear: true,
    hasSlidingCanopy: true,
    canopyLabel: 'Canopy',
    engineStartOrder: [0],
    wingspanUnits: 10.0,
    propRadiusUnits: 1.58,
    strutStrokeUnits: 0.15,
    wingAreaFactor: 1.0,
  },
  'ju87-stuka': {
    massKg: 5720,
    maxRpm: 2600,
    idleRpm: 610,
    numEngines: 1,
    hasRetractableGear: false,
    fixedGearNote: 'Ju 87 Stuka featured permanent fixed spatted landing gear — demonstrating oleo strut bounce.',
    hasSlidingCanopy: true,
    canopyLabel: 'Canopy',
    engineStartOrder: [0],
    wingspanUnits: 10.0,
    propRadiusUnits: 0.95,
    strutStrokeUnits: 0.14,
    wingAreaFactor: 1.12,
  },
  'a6m-zero': {
    massKg: 2410,
    maxRpm: 2750,
    idleRpm: 620,
    numEngines: 1,
    hasRetractableGear: true,
    hasSlidingCanopy: true,
    canopyLabel: 'Canopy',
    engineStartOrder: [0],
    wingspanUnits: 10.0,
    propRadiusUnits: 1.08,
    strutStrokeUnits: 0.13,
    wingAreaFactor: 1.08,
  },
  'ki43-hayabusa': {
    massKg: 2590,
    maxRpm: 2600,
    idleRpm: 600,
    numEngines: 1,
    hasRetractableGear: true,
    hasSlidingCanopy: true,
    canopyLabel: 'Canopy',
    engineStartOrder: [0],
    wingspanUnits: 10.0,
    propRadiusUnits: 1.34,
    strutStrokeUnits: 0.13,
    wingAreaFactor: 1.04,
  },
};

const _tmpBox = new THREE.Box3();
const _tmpVec = new THREE.Vector3();
const _tmpSize = new THREE.Vector3();

function createPropBlurTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Subtle radial spun-blade sweep
  const ringGrad = ctx.createRadialGradient(c, c, size * 0.08, c, c, size * 0.49);
  ringGrad.addColorStop(0.0, 'rgba(20, 22, 24, 0.0)');
  ringGrad.addColorStop(0.22, 'rgba(30, 32, 34, 0.28)');
  ringGrad.addColorStop(0.65, 'rgba(24, 26, 28, 0.22)');
  ringGrad.addColorStop(0.87, 'rgba(36, 38, 40, 0.18)');
  ringGrad.addColorStop(0.92, 'rgba(234, 179, 8, 0.34)'); // Subtle yellow safety tip ring
  ringGrad.addColorStop(0.97, 'rgba(234, 179, 8, 0.12)');
  ringGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = ringGrad;
  ctx.beginPath();
  ctx.arc(c, c, size * 0.49, 0, Math.PI * 2);
  ctx.fill();

  // Four faint directional strobe arcs for realistic optical motion illusion
  for (let i = 0; i < 4; i++) {
    const start = (i * Math.PI) / 2 - 0.18;
    const end = start + 0.36;
    ctx.beginPath();
    ctx.moveTo(c, c);
    ctx.arc(c, c, size * 0.47, start, end);
    ctx.closePath();
    ctx.fillStyle = 'rgba(18, 20, 22, 0.22)';
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function addProceduralPropBlades(
  bladeCount: number,
  radius: number,
  maxChord: number,
  bladeColorHex: string,
  hasConicalSpinner: boolean,
  spinnerRadius: number,
  spinnerLength: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T
): THREE.Group {
  const g = new THREE.Group();

  if (hasConicalSpinner) {
    const lathePts: THREE.Vector2[] = [];
    const segs = 12;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs; // 0 = base at z=0, 1 = tip at z=spinnerLength
      const r = spinnerRadius * Math.pow(1 - t, 0.72);
      lathePts.push(new THREE.Vector2(Math.max(r, 0.002), t * spinnerLength));
    }
    const spinGeo = trackGeo(new THREE.LatheGeometry(lathePts, 24));
    spinGeo.rotateX(Math.PI / 2); // align lathe Y along +Z forward
    const spinMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#22262b',
        roughness: 0.42,
        metalness: 0.38,
      })
    );
    const spinMesh = new THREE.Mesh(spinGeo, spinMat);
    spinMesh.castShadow = true;
    spinMesh.receiveShadow = true;
    g.add(spinMesh);
  }

  const bladeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: bladeColorHex,
      roughness: 0.46,
      metalness: 0.26,
    })
  );
  const tipMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#eab308',
      roughness: 0.52,
      metalness: 0.12,
    })
  );

  // Sculpted paddle blade profile along Y (0 -> radius)
  const bladeLen = radius * 0.84;
  const shape = new THREE.Shape();
  shape.moveTo(-maxChord * 0.18, 0.06);
  shape.bezierCurveTo(-maxChord * 0.52, bladeLen * 0.35, -maxChord * 0.46, bladeLen * 0.8, -maxChord * 0.14, bladeLen * 0.92);
  shape.lineTo(maxChord * 0.14, bladeLen * 0.92);
  shape.bezierCurveTo(maxChord * 0.48, bladeLen * 0.8, maxChord * 0.5, bladeLen * 0.35, maxChord * 0.18, 0.06);
  shape.closePath();

  const bladeGeo = trackGeo(
    new THREE.ExtrudeGeometry(shape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 2,
    })
  );
  bladeGeo.translate(0, 0, -0.011);

  const tipGeo = trackGeo(new THREE.BoxGeometry(maxChord * 0.42, bladeLen * 0.1, 0.022));

  for (let i = 0; i < bladeCount; i++) {
    const holder = new THREE.Group();
    holder.rotation.z = (i * Math.PI * 2) / bladeCount;

    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.rotation.y = 0.36; // Realistic constant-speed blade pitch twist
    blade.castShadow = true;
    holder.add(blade);

    const tip = new THREE.Mesh(tipGeo, tipMat);
    tip.position.set(0, bladeLen * 0.94, 0);
    tip.rotation.y = 0.36;
    tip.castShadow = true;
    holder.add(tip);

    g.add(holder);
  }

  return g;
}

interface TuneContext {
  aircraftId: string;
  isSoftwareGl: boolean;
  disposableMats: THREE.Material[];
  spitfireSurfaceMaps?: { bumpMap: THREE.Texture; roughnessMap: THREE.Texture };
  spitfireReferenceSkinMat?: THREE.MeshStandardMaterial;
  spitfireSkinMaterials: THREE.MeshStandardMaterial[];
  mustangSurfaceMaps?: { bumpMap: THREE.Texture; roughnessMap: THREE.Texture };
  mustangLiveryUniform?: MustangLiveryUniform;
  mustangCadTex?: THREE.Texture | null;
  mustangWheelMat?: THREE.MeshStandardMaterial;
  bf109SurfaceMaps?: { bumpMap: THREE.Texture; roughnessMap: THREE.Texture };
  bf109LiveryUniform?: Bf109LiveryUniform;
  bf109SkinMaterials: THREE.MeshStandardMaterial[];
  a6mZeroSurfaceMaps?: { bumpMap: THREE.Texture; roughnessMap: THREE.Texture };
  a6mZeroLiveryUniform?: A6mZeroLiveryUniform;
  a6mZeroSkinMaterials: THREE.MeshStandardMaterial[];
  lancasterSurfaceMaps?: { bumpMap: THREE.Texture; roughnessMap: THREE.Texture };
  lancasterLiveryUniform?: LancasterLiveryUniform;
  lancasterSkinMaterials: THREE.MeshStandardMaterial[];
  ju87SurfaceMaps?: { bumpMap: THREE.Texture; roughnessMap: THREE.Texture };
  ju87LiveryUniform?: Ju87LiveryUniform;
  fw190SurfaceMaps?: { bumpMap: THREE.Texture; roughnessMap: THREE.Texture };
  fw190LiveryUniform?: Fw190LiveryUniform;
  hurricaneSurfaceMaps?: { bumpMap: THREE.Texture; roughnessMap: THREE.Texture };
  hurricaneCodeAtlas?: THREE.Texture;
  hurricaneInstrumentTex?: THREE.Texture;
  hurricaneLiveryUniform?: HurricaneLiveryUniform;
  ki43SurfaceMaps?: { bumpMap: THREE.Texture; roughnessMap: THREE.Texture };
  ki43InstrumentTex?: THREE.Texture;
  ki43LiveryUniform?: Ki43LiveryUniform;
}

function tuneMeshMaterial(mesh: THREE.Mesh, ctx: TuneContext) {
  const { aircraftId, isSoftwareGl, disposableMats } = ctx;
  const lowerName = (mesh.name || '').toLowerCase();
  const canonName = lowerName.replace(/\./g, '');
  const isSpitfire = aircraftId === 'spitfire';
  const isMustang = aircraftId === 'p51-mustang';
  const isJu87 = aircraftId === 'ju87-stuka';
  const isFw190 = aircraftId === 'fw190';
  const isHurricane = aircraftId === 'hurricane';
  const isKi43 = aircraftId === 'ki43-hayabusa';
  const isExplicitFrame =
    canonName === 'canopyframe' ||
    canonName === 'fightercanopy' ||
    canonName === 'frontcanopyseal' ||
    canonName === 'windshieldframe' ||
    (isJu87 && canonName === 'verriere') ||
    (isFw190 && canonName === 'canopy') ||
    (isHurricane && /canopy-main-frame|canopy-frame-f|canopy-frame-armour|canopy-handle/.test(canonName)) ||
    /frame|tour|seal|handle|armour|release/.test(canonName);
  const isGlass =
    !isExplicitFrame &&
    (/vitre|verriere|glass|canopyglass|rain|amorglass/.test(canonName) ||
      (isHurricane &&
        /^(canopy-main|canopy-front|front-panel-o|front-panel-i|glass-port|glass-stbd|port-nav-lt-cover|stbd-nav-lt-cover|tail-lt-cover)$/.test(
          canonName
        )));
  const isWheelHub = isSpitfire && (canonName === 'wheel1l' || canonName === 'wheel1r');
  const isTire =
    (!isWheelHub &&
      !isMustang &&
      /roue|wheel|tyre|tire/.test(canonName) &&
      !/door|well|fairing|hub|stop|strut|leg|pivit|arm|link|bolt/.test(canonName)) ||
    canonName === 'tyre' ||
    (isMustang && canonName === 'tailwheel');
  const isExhaust = (isSpitfire || isMustang) && canonName.includes('exhaust') && !canonName.includes('cover') && !canonName.includes('coutout');
  const isChromeStrut =
    /lowerstrut|axed2|axeg2|shaft|piston|scissors/.test(canonName) ||
    (isSpitfire && (canonName === 'gearl' || canonName === 'gearr' || canonName === 'tailgear'));
  const isPropOrSpinner = /helice|prop|bol|spinner|prophub|sirene/.test(canonName);

  const srcMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  const tuned = srcMats.map((orig) => {
    if (!orig) return orig;
    const std = orig as THREE.MeshStandardMaterial;
    const origOpacity = typeof std.opacity === 'number' ? std.opacity : 1;
    const matIsGlass =
      !isExplicitFrame && (isGlass || (Boolean(std.transparent) && origOpacity < 0.9));

    if (matIsGlass) {
      const isAmorGlass = isMustang && canonName.includes('amorglass');
      const phys = new THREE.MeshPhysicalMaterial({
        color: isAmorGlass
          ? new THREE.Color('#9bc8be')
          : isKi43
            ? new THREE.Color('#a8c2d0')
            : isSpitfire || isMustang || isJu87 || isFw190 || isHurricane
              ? new THREE.Color('#d2e4ee')
              : std.color
                ? std.color.clone()
                : new THREE.Color('#c8dce8'),
        map: isSpitfire || isMustang || isJu87 || isFw190 || isHurricane || isKi43 ? null : std.map || null,
        roughness: isSoftwareGl ? 0.1 : 0.055,
        metalness: 0.06,
        clearcoat: isSoftwareGl ? 0.45 : 0.95,
        clearcoatRoughness: 0.06,
        reflectivity: 0.9,
        transparent: true,
        opacity: isAmorGlass
          ? 0.44
          : isKi43
            ? 0.24
            : isSpitfire || isMustang || isJu87 || isFw190 || isHurricane
              ? 0.34
              : THREE.MathUtils.clamp(origOpacity < 0.9 ? origOpacity : 0.42, 0.28, 0.55),
        depthWrite: false,
        envMapIntensity: 1.5,
        side: THREE.DoubleSide,
      });
      phys.userData.baseOpacity = phys.opacity;
      phys.userData.isGlass = true;
      disposableMats.push(phys);
      return phys;
    }

    // Spitfire metal canopy frames were erroneously exported as translucent blue glass in GLB:
    // replace with solid painted RAF camouflage aluminum material matching airframe skin!
    if (isSpitfire && isExplicitFrame && ctx.spitfireReferenceSkinMat) {
      const frameMat = ctx.spitfireReferenceSkinMat.clone();
      frameMat.transparent = false;
      frameMat.opacity = 1;
      frameMat.roughness = 0.52;
      frameMat.metalness = 0.24;
      frameMat.envMapIntensity = 0.72;
      frameMat.color.set('#465245'); // Painted RAF Dark Green / Grey-Green metal canopy frame
      frameMat.map = null;
      if (ctx.spitfireSurfaceMaps) {
        frameMat.bumpMap = ctx.spitfireSurfaceMaps.bumpMap;
        frameMat.bumpScale = 0.008;
        frameMat.roughnessMap = ctx.spitfireSurfaceMaps.roughnessMap;
      }
      frameMat.userData.baseOpacity = 1;
      disposableMats.push(frameMat);
      return frameMat;
    }

    if (isMustang && (canonName === 'frontcanopyseal' || canonName === 'windshieldframe')) {
      const frameMat = new THREE.MeshStandardMaterial({
        color: canonName === 'frontcanopyseal' ? '#31363b' : '#6f7880',
        roughness: canonName === 'frontcanopyseal' ? 0.62 : 0.36,
        metalness: canonName === 'frontcanopyseal' ? 0.28 : 0.72,
        envMapIntensity: 0.92,
      });
      frameMat.userData.baseOpacity = 1;
      disposableMats.push(frameMat);
      return frameMat;
    }

    if (isExhaust) {
      const exMat = new THREE.MeshStandardMaterial({
        color: '#3a2a22', // Heat-blued Merlin ejector manifold steel-bronze
        roughness: 0.44,
        metalness: 0.76,
        envMapIntensity: 0.98,
      });
      exMat.userData.baseOpacity = 1;
      disposableMats.push(exMat);
      return exMat;
    }

    if (isMustang && (canonName === 'mainwheelleft' || canonName === 'mainwheelright') && ctx.mustangWheelMat) {
      return ctx.mustangWheelMat;
    }

    if (isMustang && canonName === 'landinglight') {
      const lampMat = new THREE.MeshStandardMaterial({
        color: '#eef4f8',
        roughness: 0.14,
        metalness: 0.85,
        emissive: '#fef3c7',
        emissiveIntensity: 0.18,
      });
      lampMat.userData.baseOpacity = 1;
      disposableMats.push(lampMat);
      return lampMat;
    }

    if (isMustang && (canonName === 'wingtiplightleft' || canonName === 'wingtiplightright')) {
      const isPort = canonName === 'wingtiplightleft';
      const navMat = new THREE.MeshStandardMaterial({
        color: isPort ? '#dc2626' : '#16a34a',
        roughness: 0.15,
        metalness: 0.25,
        emissive: isPort ? '#991b1b' : '#166534',
        emissiveIntensity: 0.38,
      });
      navMat.userData.baseOpacity = 1;
      disposableMats.push(navMat);
      return navMat;
    }

    if (isWheelHub) {
      const hubMat = new THREE.MeshStandardMaterial({
        color: '#8c949c',
        roughness: 0.34,
        metalness: 0.68,
        envMapIntensity: 0.95,
      });
      hubMat.userData.baseOpacity = 1;
      disposableMats.push(hubMat);
      return hubMat;
    }

    const cloned = std.clone();
    if (cloned instanceof THREE.MeshStandardMaterial) {
      if (isTire) {
        cloned.roughness = Math.max(cloned.roughness, 0.91);
        cloned.metalness = 0.02;
        cloned.envMapIntensity = 0.28;
        if (isMustang || cloned.color.r + cloned.color.g + cloned.color.b < 0.08) {
          cloned.map = null;
          cloned.color.set('#191b1d');
        }
      } else if (isChromeStrut) {
        cloned.metalness = isSpitfire ? 0.78 : isMustang ? 0.9 : 0.84;
        cloned.roughness = isSpitfire ? 0.26 : isMustang ? 0.16 : 0.22;
        cloned.envMapIntensity = isMustang ? 1.3 : 1.1;
        if (isSpitfire || isMustang) {
          cloned.map = null;
          cloned.color.set(isMustang ? '#c2cad1' : '#8f98a0');
        }
      } else if (isPropOrSpinner) {
        cloned.roughness = THREE.MathUtils.clamp(cloned.roughness, 0.36, 0.5);
        cloned.metalness = THREE.MathUtils.clamp(cloned.metalness, 0.2, 0.42);
        cloned.envMapIntensity = 0.82;
      } else if (isMustang) {
        const isIntakeCavity =
          /cowlpassage|cowlholes|cowlholeright|cowlinnerexhaustcoutout/.test(canonName);
        const isInteriorOrMech =
          isIntakeCavity ||
          /panel|instrumentshroud|fugelageinside|baffle|radiator|oilradiator|duct|wheelwells|hydraulic|hydralic|tailwheelknuckle|tailwheeloleo|tailwheelspinle|upperstrut|landinggearpivit|maingearretract|guns|pitot|rearwarning|eyebolt|link/.test(
            canonName
          );
        if (isInteriorOrMech) {
          if (isIntakeCavity) {
            cloned.map = null;
            cloned.color.set('#14171a');
            cloned.roughness = 0.88;
            cloned.metalness = 0.12;
            cloned.envMapIntensity = 0.25;
          } else if (canonName === 'panel' || canonName === 'instrumentshroud') {
            cloned.roughness = 0.74;
            cloned.metalness = 0.14;
            cloned.envMapIntensity = 0.45;
          } else if (canonName === 'fugelageinside' || canonName === 'wheelwells' || canonName.includes('upperstrut')) {
            cloned.map = null;
            cloned.color.set(canonName === 'fugelageinside' ? '#4a5c3d' : '#5e6b38'); // USAAF Interior Green / Zinc Chromate
            cloned.roughness = 0.66;
            cloned.metalness = 0.22;
            cloned.envMapIntensity = 0.58;
          } else if (canonName === 'radiator' || canonName === 'oilradiator') {
            cloned.map = null;
            cloned.color.set('#2c3035');
            cloned.roughness = 0.52;
            cloned.metalness = 0.64;
            cloned.envMapIntensity = 0.8;
          } else {
            cloned.map = null;
            cloned.color.set('#464c52');
            cloned.roughness = 0.48;
            cloned.metalness = 0.58;
            cloned.envMapIntensity = 0.8;
          }
        } else if (ctx.mustangSurfaceMaps && ctx.mustangLiveryUniform) {
          const hasCadSeams = Boolean(ctx.mustangCadTex && std.map === ctx.mustangCadTex);
          const isInnerDoor = canonName.startsWith('innergeardoor');
          const skinMat = createMustangAirframeSkinMaterial(
            orig,
            ctx.mustangSurfaceMaps,
            ctx.mustangLiveryUniform,
            hasCadSeams,
            isSoftwareGl,
            isInnerDoor
          );
          if (/innergeardoor|outerdoor|tailwheeldoor|coolingdoor|oilcoolerdoor/.test(canonName)) {
            skinMat.side = THREE.DoubleSide;
          }
          disposableMats.push(skinMat);
          cloned.dispose();
          return skinMat;
        }
      } else if (isSpitfire) {
        // Authentic WWII Spitfire stressed-skin Alclad finish with flush rivet & panel bump/roughness
        cloned.roughness = 0.56;
        cloned.metalness = 0.18;
        cloned.envMapIntensity = 0.68;
        if (ctx.spitfireSurfaceMaps && cloned.map && !lowerName.includes('interiour')) {
          cloned.bumpMap = ctx.spitfireSurfaceMaps.bumpMap;
          cloned.bumpScale = 0.011;
          cloned.roughnessMap = ctx.spitfireSurfaceMaps.roughnessMap;
          ctx.spitfireSkinMaterials.push(cloned);
        }
      } else if (aircraftId === 'bf109') {
        const isBfSkin = /fuselage|wing|stabilizer|rudder|elevator|cowl|beule|fairing/.test(canonName);
        if (isBfSkin && ctx.bf109SurfaceMaps && ctx.bf109LiveryUniform) {
          const bfSkin = createBf109AirframeSkinMaterial(
            orig,
            ctx.bf109SurfaceMaps,
            ctx.bf109LiveryUniform,
            isSoftwareGl
          );
          ctx.bf109SkinMaterials.push(bfSkin);
          disposableMats.push(bfSkin);
          cloned.dispose();
          return bfSkin;
        }
        cloned.roughness = 0.55;
        cloned.metalness = 0.15;
        cloned.envMapIntensity = 0.7;
      } else if (aircraftId === 'a6m-zero') {
        const isZeroSkin = /fuselage|wing|stabilizer|rudder|elevator|cowl|enginecowl|spinner|fairing/.test(canonName);
        if (isZeroSkin && ctx.a6mZeroSurfaceMaps && ctx.a6mZeroLiveryUniform) {
          const zeroSkin = createA6mZeroAirframeSkinMaterial(
            orig,
            ctx.a6mZeroSurfaceMaps,
            ctx.a6mZeroLiveryUniform,
            isSoftwareGl
          );
          ctx.a6mZeroSkinMaterials.push(zeroSkin);
          disposableMats.push(zeroSkin);
          cloned.dispose();
          return zeroSkin;
        }
        cloned.roughness = 0.55;
        cloned.metalness = 0.15;
        cloned.envMapIntensity = 0.7;
      } else if (aircraftId === 'avro-lancaster') {
        const isLancSkin = /fuselage|wing|aile|stabilizer|derive|rudder|elevator|moteur|nacelle|soute|fairing/.test(canonName);
        if (isLancSkin && ctx.lancasterSurfaceMaps && ctx.lancasterLiveryUniform) {
          const lancSkin = createLancasterAirframeSkinMaterial(
            orig,
            ctx.lancasterSurfaceMaps,
            ctx.lancasterLiveryUniform,
            isSoftwareGl
          );
          ctx.lancasterSkinMaterials.push(lancSkin);
          disposableMats.push(lancSkin);
          cloned.dispose();
          return lancSkin;
        }
        cloned.roughness = 0.6;
        cloned.metalness = 0.12;
        cloned.envMapIntensity = 0.65;
      } else if (aircraftId === 'ju87-stuka') {
        if (canonName === 'bol' && ctx.ju87SurfaceMaps && ctx.ju87LiveryUniform) {
          const spinMat = createJu87SpinnerMaterial(ctx.ju87SurfaceMaps, ctx.ju87LiveryUniform);
          disposableMats.push(spinMat);
          cloned.dispose();
          return spinMat;
        }
        if (canonName === 'helice') {
          const propMat = createJu87PropBladeMaterial();
          disposableMats.push(propMat);
          cloned.dispose();
          return propMat;
        }
        if (canonName === 'echappes') {
          const exMat = new THREE.MeshStandardMaterial({
            color: '#34251e',
            roughness: 0.42,
            metalness: 0.78,
            envMapIntensity: 0.96,
          });
          exMat.userData.baseOpacity = 1;
          disposableMats.push(exMat);
          cloned.dispose();
          return exMat;
        }
        if (canonName === 'guns') {
          const gunMat = new THREE.MeshStandardMaterial({
            color: '#23272c',
            roughness: 0.34,
            metalness: 0.84,
            envMapIntensity: 0.92,
          });
          gunMat.userData.baseOpacity = 1;
          disposableMats.push(gunMat);
          cloned.dispose();
          return gunMat;
        }
        if (canonName === 'trous' || canonName === 'troucacheg' || canonName === 'troucached') {
          const cavityMat = new THREE.MeshStandardMaterial({
            color: '#131619',
            roughness: 0.88,
            metalness: 0.14,
            envMapIntensity: 0.2,
            side: THREE.DoubleSide,
          });
          cavityMat.userData.baseOpacity = 1;
          disposableMats.push(cavityMat);
          cloned.dispose();
          return cavityMat;
        }
        if (canonName === 'accroche') {
          const rackMat = new THREE.MeshStandardMaterial({
            color: '#2c3136',
            roughness: 0.48,
            metalness: 0.68,
            envMapIntensity: 0.82,
          });
          rackMat.userData.baseOpacity = 1;
          disposableMats.push(rackMat);
          cloned.dispose();
          return rackMat;
        }
        if (canonName === 'bolsirene' || canonName === 'helicesirene' || canonName === 'piedsirene') {
          const sirenMat = new THREE.MeshStandardMaterial({
            color: canonName === 'helicesirene' ? '#252a2f' : '#6c757d',
            roughness: 0.36,
            metalness: 0.72,
            envMapIntensity: 0.96,
            side: THREE.DoubleSide,
          });
          sirenMat.userData.baseOpacity = 1;
          disposableMats.push(sirenMat);
          cloned.dispose();
          return sirenMat;
        }
        if (canonName === 'antenne') {
          const antMat = new THREE.MeshStandardMaterial({
            color: '#2b322b',
            roughness: 0.52,
            metalness: 0.35,
            envMapIntensity: 0.72,
          });
          antMat.userData.baseOpacity = 1;
          disposableMats.push(antMat);
          cloned.dispose();
          return antMat;
        }
        if (canonName === 'axea') {
          const tailStrutMat = new THREE.MeshStandardMaterial({
            color: '#4e544b',
            roughness: 0.44,
            metalness: 0.56,
            envMapIntensity: 0.84,
          });
          tailStrutMat.userData.baseOpacity = 1;
          disposableMats.push(tailStrutMat);
          cloned.dispose();
          return tailStrutMat;
        }
        if (!isTire && ctx.ju87SurfaceMaps && ctx.ju87LiveryUniform) {
          const doubleSided =
            /frein|pattefreins|verriere|cache|volet|rebords|sousair|barres|ajouts/.test(canonName);
          const skinMat = createJu87AirframeSkinMaterial(
            orig,
            ctx.ju87SurfaceMaps,
            ctx.ju87LiveryUniform,
            isSoftwareGl,
            doubleSided
          );
          disposableMats.push(skinMat);
          cloned.dispose();
          return skinMat;
        }
        cloned.roughness = Math.max(cloned.roughness, 0.58);
        cloned.metalness = Math.min(cloned.metalness, 0.25);
        cloned.envMapIntensity = 0.65;
      } else if (isFw190) {
        if (canonName === 'prophub' && ctx.fw190SurfaceMaps && ctx.fw190LiveryUniform) {
          const spinMat = createFw190SpinnerMaterial(ctx.fw190SurfaceMaps, ctx.fw190LiveryUniform);
          disposableMats.push(spinMat);
          cloned.dispose();
          return spinMat;
        }
        if (canonName === 'prop') {
          const propMat = createFw190PropBladeMaterial();
          disposableMats.push(propMat);
          cloned.dispose();
          return propMat;
        }
        if (canonName === 'radiator') {
          const fanMat = new THREE.MeshStandardMaterial({
            color: '#6b727a', // Machined steel 12-blade BMW 801 cooling fan
            roughness: 0.30,
            metalness: 0.84,
            envMapIntensity: 1.08,
            side: THREE.DoubleSide,
          });
          fanMat.userData.baseOpacity = 1;
          disposableMats.push(fanMat);
          cloned.dispose();
          return fanMat;
        }
        if (canonName === 'enginefront') {
          const firewallMat = new THREE.MeshStandardMaterial({
            color: '#16191c',
            roughness: 0.86,
            metalness: 0.28,
            envMapIntensity: 0.25,
          });
          firewallMat.userData.baseOpacity = 1;
          disposableMats.push(firewallMat);
          cloned.dispose();
          return firewallMat;
        }
        if (canonName === 'fuselage010') {
          const exMat = new THREE.MeshStandardMaterial({
            color: '#36261e', // Heat-blued BMW 801 radial ejector exhausts
            roughness: 0.42,
            metalness: 0.78,
            envMapIntensity: 0.96,
          });
          exMat.userData.baseOpacity = 1;
          disposableMats.push(exMat);
          cloned.dispose();
          return exMat;
        }
        if (canonName === 'gearl' || canonName === 'gearr' || canonName === 'tailgear1' || canonName === 'tailgear2') {
          const strutMat = new THREE.MeshStandardMaterial({
            color: '#52584e', // RLM 02 Grau oleo housing
            roughness: 0.38,
            metalness: 0.58,
            envMapIntensity: 0.88,
          });
          strutMat.userData.baseOpacity = 1;
          disposableMats.push(strutMat);
          cloned.dispose();
          return strutMat;
        }
        if (/interiour|circle|seat|stick/.test(canonName)) {
          cloned.roughness = 0.68;
          cloned.metalness = 0.16;
          cloned.envMapIntensity = 0.52;
          if (!cloned.map && (canonName === 'circle004_1' || canonName === 'circle008_0' || canonName === 'circle010_0')) {
            cloned.color.set('#262a2f'); // RLM 66 Schwarzgrau Luftwaffe cockpit panel
          }
        } else if (!isTire && ctx.fw190SurfaceMaps && ctx.fw190LiveryUniform) {
          const doubleSided = /canopy|wheeldoor|flap|aileron|rudder|elevator/.test(canonName);
          const fwSkin = createFw190AirframeSkinMaterial(
            orig,
            ctx.fw190SurfaceMaps,
            ctx.fw190LiveryUniform,
            isSoftwareGl,
            doubleSided
          );
          disposableMats.push(fwSkin);
          cloned.dispose();
          return fwSkin;
        } else {
          cloned.roughness = Math.max(cloned.roughness, 0.62);
          cloned.metalness = Math.min(cloned.metalness, 0.2);
          cloned.envMapIntensity = 0.55;
        }
      } else if (isHurricane) {
        if (canonName === 'spinner-cap' && ctx.hurricaneSurfaceMaps && ctx.hurricaneLiveryUniform) {
          const spinMat = createHurricaneSpinnerMaterial(
            ctx.hurricaneSurfaceMaps,
            ctx.hurricaneLiveryUniform
          );
          disposableMats.push(spinMat);
          cloned.dispose();
          return spinMat;
        }
        if (/^propeller[123]$/.test(canonName)) {
          const propMat = createHurricanePropBladeMaterial();
          disposableMats.push(propMat);
          cloned.dispose();
          return propMat;
        }
        if (canonName === 'pipe' || (canonName === 'box' && mesh.geometry.boundingBox && mesh.geometry.boundingBox.min.z > 2.2)) {
          const exMat = new THREE.MeshStandardMaterial({
            color: '#3b2a21', // Heat-blued Rolls-Royce Merlin III ejector exhausts
            roughness: 0.42,
            metalness: 0.78,
            envMapIntensity: 0.98,
          });
          exMat.userData.baseOpacity = 1;
          disposableMats.push(exMat);
          cloned.dispose();
          return exMat;
        }
        if (/^(cockpit-panel|panel-left|panel-right|panel-blind|panel-box|panel-frame)$/.test(canonName)) {
          const panelMat = new THREE.MeshStandardMaterial({
            color: '#ffffff',
            map: canonName === 'cockpit-panel' || canonName === 'panel-left' || canonName === 'panel-right' || canonName === 'panel-blind'
              ? (ctx.hurricaneInstrumentTex ?? null)
              : null,
            roughness: 0.54,
            metalness: 0.16,
            envMapIntensity: 0.6,
          });
          if (!panelMat.map) panelMat.color.set('#1f2328');
          panelMat.userData.baseOpacity = 1;
          disposableMats.push(panelMat);
          cloned.dispose();
          return panelMat;
        }
        if (canonName === 'light-landing-port' || canonName === 'light-landing-stbd') {
          const lampMat = new THREE.MeshStandardMaterial({
            color: '#f1f5f9',
            roughness: 0.14,
            metalness: 0.88,
            emissive: '#fef3c7',
            emissiveIntensity: 0.18,
            envMapIntensity: 1.2,
          });
          lampMat.userData.baseOpacity = 1;
          disposableMats.push(lampMat);
          cloned.dispose();
          return lampMat;
        }
        if (/^(leg-lower-l|leg-lower-r|strut)$/.test(canonName)) {
          const oleoMat = new THREE.MeshStandardMaterial({
            color: '#b4bec8',
            roughness: 0.20,
            metalness: 0.90,
            envMapIntensity: 1.2,
          });
          oleoMat.userData.baseOpacity = 1;
          disposableMats.push(oleoMat);
          cloned.dispose();
          return oleoMat;
        }
        if (
          /^(leg-upper|radius-arm|wheel-well|door-is|door-edge|hub|arm|axle|shaft|cockpit-side-inner|cockpit-rear-upper|cockpit-rear-lower|cockpit-front|escape-hatch-inner|member-f-c-u|cylinder)$/.test(
            canonName
          ) ||
          (canonName === 'frame' && Math.abs(mesh.geometry.boundingBox?.min.x ?? 0) > 0.8)
        ) {
          const wellMat = new THREE.MeshStandardMaterial({
            color: '#5b6955', // RAF Interior Grey-Green / aluminum-doped structural truss & wheel wells
            roughness: 0.48,
            metalness: 0.46,
            envMapIntensity: 0.82,
          });
          wellMat.userData.baseOpacity = 1;
          disposableMats.push(wellMat);
          cloned.dispose();
          return wellMat;
        }
        if (canonName === 'seat') {
          const seatMat = new THREE.MeshStandardMaterial({
            color: '#4b382a',
            roughness: 0.76,
            metalness: 0.08,
            envMapIntensity: 0.45,
          });
          seatMat.userData.baseOpacity = 1;
          disposableMats.push(seatMat);
          cloned.dispose();
          return seatMat;
        }
        if (canonName === 'barrel') {
          const gunMat = new THREE.MeshStandardMaterial({
            color: '#1e2328',
            roughness: 0.34,
            metalness: 0.84,
            envMapIntensity: 0.94,
          });
          gunMat.userData.baseOpacity = 1;
          disposableMats.push(gunMat);
          cloned.dispose();
          return gunMat;
        }
        if (canonName === 'antenna-vhf' || canonName === 'mast') {
          const antMat = new THREE.MeshStandardMaterial({
            color: '#2f352e',
            roughness: 0.56,
            metalness: 0.32,
            envMapIntensity: 0.72,
          });
          antMat.userData.baseOpacity = 1;
          disposableMats.push(antMat);
          cloned.dispose();
          return antMat;
        }
        if (!isTire && ctx.hurricaneSurfaceMaps && ctx.hurricaneCodeAtlas && ctx.hurricaneLiveryUniform) {
          const doubleSided =
            /canopy|door|flap|aileron|rudder|duct|fairing/.test(canonName);
          const hurrSkin = createHurricaneAirframeSkinMaterial(
            orig,
            ctx.hurricaneSurfaceMaps,
            ctx.hurricaneCodeAtlas,
            ctx.hurricaneLiveryUniform,
            isSoftwareGl,
            doubleSided
          );
          disposableMats.push(hurrSkin);
          cloned.dispose();
          return hurrSkin;
        }
        cloned.roughness = Math.max(cloned.roughness, 0.56);
        cloned.metalness = Math.min(cloned.metalness, 0.25);
        cloned.envMapIntensity = 0.65;
      } else if (isKi43) {
        if (canonName === 'spinner' && ctx.ki43SurfaceMaps && ctx.ki43LiveryUniform) {
          const spinMat = createKi43SpinnerMaterial(ctx.ki43SurfaceMaps, ctx.ki43LiveryUniform);
          disposableMats.push(spinMat);
          cloned.dispose();
          return spinMat;
        }
        if (canonName === 'propeller_blades') {
          const propMat = createKi43PropBladeMaterial();
          disposableMats.push(propMat);
          cloned.dispose();
          return propMat;
        }
        if (canonName === 'propeller_tips') {
          const tipMat = new THREE.MeshStandardMaterial({
            color: '#eab308',
            roughness: 0.44,
            metalness: 0.12,
            envMapIntensity: 0.72,
          });
          tipMat.userData.baseOpacity = 1;
          disposableMats.push(tipMat);
          cloned.dispose();
          return tipMat;
        }
        if (canonName === 'cockpit_instrument_face') {
          const panelMat = new THREE.MeshStandardMaterial({
            color: '#ffffff',
            map: ctx.ki43InstrumentTex ?? null,
            roughness: 0.50,
            metalness: 0.14,
            envMapIntensity: 0.6,
          });
          panelMat.userData.baseOpacity = 1;
          disposableMats.push(panelMat);
          cloned.dispose();
          return panelMat;
        }
        if (canonName === 'exhaust_stacks') {
          const exMat = new THREE.MeshStandardMaterial({
            color: '#3b2920',
            roughness: 0.42,
            metalness: 0.78,
            envMapIntensity: 0.96,
          });
          exMat.userData.baseOpacity = 1;
          disposableMats.push(exMat);
          cloned.dispose();
          return exMat;
        }
        if (canonName === 'ha115_engine') {
          const cylMat = new THREE.MeshStandardMaterial({
            color: '#4c535b',
            roughness: 0.40,
            metalness: 0.78,
            envMapIntensity: 0.96,
          });
          cylMat.userData.baseOpacity = 1;
          disposableMats.push(cylMat);
          cloned.dispose();
          return cylMat;
        }
        if (canonName === 'ha115_crankcase') {
          const crankMat = new THREE.MeshStandardMaterial({
            color: '#828b94',
            roughness: 0.34,
            metalness: 0.82,
            envMapIntensity: 1.05,
          });
          crankMat.userData.baseOpacity = 1;
          disposableMats.push(crankMat);
          cloned.dispose();
          return crankMat;
        }
        if (/^(ha115_pushrods|ha115_harness|fuselage_ho103_guns|fuselage_oil_matrix|pitot_tube|antenna_wire)$/.test(canonName)) {
          const gunMat = new THREE.MeshStandardMaterial({
            color: '#22262b',
            roughness: 0.36,
            metalness: 0.84,
            envMapIntensity: 0.92,
          });
          gunMat.userData.baseOpacity = 1;
          disposableMats.push(gunMat);
          cloned.dispose();
          return gunMat;
        }
        if (canonName === 'ha115_baffle') {
          const bafMat = new THREE.MeshStandardMaterial({
            color: '#131619',
            roughness: 0.90,
            metalness: 0.14,
            envMapIntensity: 0.2,
          });
          bafMat.userData.baseOpacity = 1;
          disposableMats.push(bafMat);
          cloned.dispose();
          return bafMat;
        }
        if (/^(wheelwell_l|wheelwell_r|cockpit_tub_floor|cockpit_quadrant)$/.test(canonName)) {
          const aotakeMat = new THREE.MeshStandardMaterial({
            color: '#3a5949', // JAAF Aotake / olive interior primer
            roughness: 0.54,
            metalness: 0.42,
            envMapIntensity: 0.76,
            side: THREE.DoubleSide,
          });
          aotakeMat.userData.baseOpacity = 1;
          disposableMats.push(aotakeMat);
          cloned.dispose();
          return aotakeMat;
        }
        if (canonName === 'gearl_lower' || canonName === 'gearr_lower') {
          const oleoMat = new THREE.MeshStandardMaterial({
            color: '#c4cdd6',
            roughness: 0.18,
            metalness: 0.90,
            envMapIntensity: 1.25,
          });
          oleoMat.userData.baseOpacity = 1;
          disposableMats.push(oleoMat);
          cloned.dispose();
          return oleoMat;
        }
        if (/^(gearl_upper|gearr_upper|tailstrut)$/.test(canonName)) {
          const strutMat = new THREE.MeshStandardMaterial({
            color: canonName === 'tailstrut' ? '#4e564d' : '#8f97a0',
            roughness: 0.34,
            metalness: 0.72,
            envMapIntensity: 0.96,
          });
          strutMat.userData.baseOpacity = 1;
          disposableMats.push(strutMat);
          cloned.dispose();
          return strutMat;
        }
        if (canonName === 'wheelhubl' || canonName === 'wheelhubr') {
          const hubMat = new THREE.MeshStandardMaterial({
            color: '#9099a2',
            roughness: 0.34,
            metalness: 0.74,
            envMapIntensity: 0.96,
          });
          hubMat.userData.baseOpacity = 1;
          disposableMats.push(hubMat);
          cloned.dispose();
          return hubMat;
        }
        if (canonName === 'navlight_l' || canonName === 'navlight_r') {
          const isPort = canonName === 'navlight_l';
          const navMat = new THREE.MeshStandardMaterial({
            color: isPort ? '#dc2626' : '#16a34a',
            roughness: 0.16,
            metalness: 0.24,
            emissive: isPort ? '#991b1b' : '#166534',
            emissiveIntensity: 0.4,
          });
          navMat.userData.baseOpacity = 1;
          disposableMats.push(navMat);
          cloned.dispose();
          return navMat;
        }
        if (/^cockpit_/.test(canonName)) {
          cloned.roughness = 0.66;
          cloned.metalness = 0.24;
          cloned.envMapIntensity = 0.54;
        } else if (!isTire && ctx.ki43SurfaceMaps && ctx.ki43LiveryUniform) {
          const doubleSided = /canopy|frame|geardoor|flap|aileron|rudder|cowl_flaps/.test(canonName);
          const kiSkin = createKi43AirframeSkinMaterial(
            orig,
            ctx.ki43SurfaceMaps,
            ctx.ki43LiveryUniform,
            isSoftwareGl,
            doubleSided
          );
          disposableMats.push(kiSkin);
          cloned.dispose();
          return kiSkin;
        }
      } else {
        cloned.roughness = Math.max(cloned.roughness, 0.56);
        cloned.metalness = Math.min(cloned.metalness, 0.28);
        cloned.envMapIntensity = 0.65;
      }
      cloned.userData.baseOpacity = cloned.opacity;
    }
    disposableMats.push(cloned);
    return cloned;
  });

  mesh.material = Array.isArray(mesh.material) ? tuned : tuned[0];
  mesh.castShadow = !isGlass;
  mesh.receiveShadow = true;
}

interface MeshEntry {
  mesh: THREE.Mesh;
  lowerName: string;
  box: THREE.Box3;
  center: THREE.Vector3;
  size: THREE.Vector3;
}

export function buildAircraftMechanicalRig(
  modelRoot: THREE.Group,
  equipment: WwiiEquipment,
  isSoftwareGl: boolean
): AircraftMechanicalRig {
  const id = equipment.id;
  const spec = AIRCRAFT_PHYSICAL_SPECS[id] || AIRCRAFT_PHYSICAL_SPECS.spitfire;

  const disposableGeo: THREE.BufferGeometry[] = [];
  const disposableMat: THREE.Material[] = [];
  const disposableTex: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T) => {
    disposableGeo.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T) => {
    disposableMat.push(m);
    return m;
  };

  // Ensure clean identity on modelRoot before re-pivoting
  modelRoot.position.set(0, 0, 0);
  modelRoot.rotation.set(0, 0, 0);
  modelRoot.scale.set(1, 1, 1);
  modelRoot.updateMatrixWorld(true);

  const spitfireSurfaceMaps = id === 'spitfire' ? createSpitfireSurfaceMaps() : undefined;
  if (spitfireSurfaceMaps) {
    disposableTex.push(spitfireSurfaceMaps.bumpMap, spitfireSurfaceMaps.roughnessMap);
  }

  let spitfireReferenceSkinMat: THREE.MeshStandardMaterial | undefined;
  let origSpitfireSkinTex: THREE.Texture | null = null;
  if (id === 'spitfire') {
    modelRoot.traverse((obj) => {
      if (obj instanceof THREE.Mesh && !spitfireReferenceSkinMat) {
        const cname = (obj.name || '').toLowerCase().replace(/\./g, '');
        if (cname === 'fuselage' || cname === 'wingl') {
          const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
          if (mat instanceof THREE.MeshStandardMaterial && mat.map) {
            spitfireReferenceSkinMat = mat;
            origSpitfireSkinTex = mat.map;
          }
        }
      }
    });
  }

  const mustangSurfaceMaps = id === 'p51-mustang' ? createMustangSurfaceMaps() : undefined;
  if (mustangSurfaceMaps) {
    disposableTex.push(mustangSurfaceMaps.bumpMap, mustangSurfaceMaps.roughnessMap);
  }
  const mustangLiveryUniform: MustangLiveryUniform | undefined =
    id === 'p51-mustang' ? { value: 0 } : undefined;
  let mustangCadTex: THREE.Texture | null = null;
  let mustangWheelMat: THREE.MeshStandardMaterial | undefined;
  if (id === 'p51-mustang') {
    modelRoot.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const cname = (obj.name || '').toLowerCase().replace(/\./g, '');
        const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
        if (mat instanceof THREE.MeshStandardMaterial && mat.map) {
          if (!mustangCadTex && cname === 'cowl') {
            mustangCadTex = mat.map;
          }
          if (!mustangWheelMat && cname === 'mainwheelleft') {
            mustangWheelMat = createMustangWheelMaterial(
              mat.map,
              (t) => {
                disposableTex.push(t);
                return t;
              },
              trackMat
            );
          }
        }
      }
    });
  }

  const bf109SurfaceMaps = id === 'bf109' ? createBf109SurfaceMaps() : undefined;
  if (bf109SurfaceMaps) {
    disposableTex.push(bf109SurfaceMaps.bumpMap, bf109SurfaceMaps.roughnessMap);
  }
  const bf109LiveryUniform: Bf109LiveryUniform | undefined =
    id === 'bf109' ? { value: 0 } : undefined;

  const a6mZeroSurfaceMaps = id === 'a6m-zero' ? createA6mZeroSurfaceMaps() : undefined;
  if (a6mZeroSurfaceMaps) {
    disposableTex.push(a6mZeroSurfaceMaps.bumpMap, a6mZeroSurfaceMaps.roughnessMap);
  }
  const a6mZeroLiveryUniform: A6mZeroLiveryUniform | undefined =
    id === 'a6m-zero' ? { value: 0 } : undefined;

  const lancasterSurfaceMaps = id === 'avro-lancaster' ? createLancasterSurfaceMaps() : undefined;
  if (lancasterSurfaceMaps) {
    disposableTex.push(lancasterSurfaceMaps.bumpMap, lancasterSurfaceMaps.roughnessMap);
  }
  const lancasterLiveryUniform: LancasterLiveryUniform | undefined =
    id === 'avro-lancaster' ? { value: 0 } : undefined;

  const ju87SurfaceMaps = id === 'ju87-stuka' ? createJu87SurfaceMaps() : undefined;
  if (ju87SurfaceMaps) {
    disposableTex.push(ju87SurfaceMaps.bumpMap, ju87SurfaceMaps.roughnessMap);
  }
  const ju87LiveryUniform: Ju87LiveryUniform | undefined =
    id === 'ju87-stuka' ? { value: 0 } : undefined;

  const fw190SurfaceMaps = id === 'fw190' ? createFw190SurfaceMaps() : undefined;
  if (fw190SurfaceMaps) {
    disposableTex.push(fw190SurfaceMaps.bumpMap, fw190SurfaceMaps.roughnessMap);
  }
  const fw190LiveryUniform: Fw190LiveryUniform | undefined =
    id === 'fw190' ? { value: 0 } : undefined;

  const hurricaneSurfaceMaps = id === 'hurricane' ? createHurricaneSurfaceMaps() : undefined;
  const hurricaneCodeAtlas = id === 'hurricane' ? createHurricaneCodeDecalAtlas() : undefined;
  const hurricaneInstrumentTex = id === 'hurricane' ? createHurricaneInstrumentPanelTex() : undefined;
  if (hurricaneSurfaceMaps) {
    disposableTex.push(hurricaneSurfaceMaps.bumpMap, hurricaneSurfaceMaps.roughnessMap);
  }
  if (hurricaneCodeAtlas) disposableTex.push(hurricaneCodeAtlas);
  if (hurricaneInstrumentTex) disposableTex.push(hurricaneInstrumentTex);
  const hurricaneLiveryUniform: HurricaneLiveryUniform | undefined =
    id === 'hurricane' ? { value: 0 } : undefined;
  let hurricaneVokesFilterGroup: THREE.Group | undefined;

  const ki43SurfaceMaps = id === 'ki43-hayabusa' ? createKi43SurfaceMaps() : undefined;
  const ki43InstrumentTex = id === 'ki43-hayabusa' ? createKi43InstrumentPanelTex() : undefined;
  if (ki43SurfaceMaps) {
    disposableTex.push(ki43SurfaceMaps.bumpMap, ki43SurfaceMaps.roughnessMap);
  }
  if (ki43InstrumentTex) disposableTex.push(ki43InstrumentTex);
  const ki43LiveryUniform: Ki43LiveryUniform | undefined =
    id === 'ki43-hayabusa' ? { value: 0 } : undefined;

  const tuneCtx: TuneContext = {
    aircraftId: id,
    isSoftwareGl,
    disposableMats: disposableMat,
    spitfireSurfaceMaps,
    spitfireReferenceSkinMat,
    spitfireSkinMaterials: [],
    mustangSurfaceMaps,
    mustangLiveryUniform,
    mustangCadTex,
    mustangWheelMat,
    bf109SurfaceMaps,
    bf109LiveryUniform,
    bf109SkinMaterials: [],
    a6mZeroSurfaceMaps,
    a6mZeroLiveryUniform,
    a6mZeroSkinMaterials: [],
    lancasterSurfaceMaps,
    lancasterLiveryUniform,
    lancasterSkinMaterials: [],
    ju87SurfaceMaps,
    ju87LiveryUniform,
    fw190SurfaceMaps,
    fw190LiveryUniform,
    hurricaneSurfaceMaps,
    hurricaneCodeAtlas,
    hurricaneInstrumentTex,
    hurricaneLiveryUniform,
    ki43SurfaceMaps,
    ki43InstrumentTex,
    ki43LiveryUniform,
  };

  const allMeshes: THREE.Mesh[] = [];
  const entries: MeshEntry[] = [];

  modelRoot.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      const lowerName = (obj.name || '').toLowerCase().replace(/\./g, '');
      // Remove duplicate/variant wingtips, duplicate ailerons, and alternate tires on Spitfire before rigging
      if (id === 'spitfire' && SPITFIRE_HIDDEN_NODE_NAMES.has(lowerName)) {
        obj.visible = false;
        return;
      }
      // Hide Ju 87G-only underwing 37mm BK 3.7 cannon pods so the Ju 87B-2 dive-bomber silhouette is authentic
      if (id === 'ju87-stuka' && lowerName === 'guns2') {
        obj.visible = false;
        return;
      }
      // Hide duplicate stationary FlightGear wheel meshes on Fw 190 so wheel.L/R roll cleanly with zero Z-fighting
      if (id === 'fw190' && (lowerName === 'stopwheell' || lowerName === 'stopwheelr')) {
        obj.visible = false;
        return;
      }
      // Hide Hurricane rain-overlay glass duplicates, flat soot/oil decal quads, and parked pilot mannequin
      if (id === 'hurricane') {
        obj.geometry.computeBoundingBox();
        const bb = obj.geometry.boundingBox;
        const cx = bb ? (bb.min.x + bb.max.x) * 0.5 : 0;
        const cy = bb ? (bb.min.y + bb.max.y) * 0.5 : 0;
        if (
          /^(exhaust-dirt|bottom-oil-streak|front-panel-o-rain|canopy-front-rain-p|canopy-front-rain-s|canopy-main-rain)$/.test(
            lowerName
          ) ||
          /^(pilot-|boot-|okygen-tube|headset-|mask$|helmet$|face$|collar$|strap$|lens$)/.test(
            lowerName
          ) ||
          (lowerName === 'frame' && Math.abs(cx) < 0.15 && cy > 0.65)
        ) {
          obj.visible = false;
          return;
        }
      }
      tuneMeshMaterial(obj, tuneCtx);
      allMeshes.push(obj);
      const box = new THREE.Box3().setFromObject(obj);
      const center = new THREE.Vector3();
      const size = new THREE.Vector3();
      box.getCenter(center);
      box.getSize(size);
      entries.push({
        mesh: obj,
        lowerName,
        box,
        center,
        size,
      });
    }
  });

  const usedForPivot = new Set<THREE.Mesh>();
  const makePivot = (pivotPos: THREE.Vector3, parent: THREE.Object3D = modelRoot) => {
    const g = new THREE.Group();
    g.position.copy(pivotPos);
    parent.add(g);
    modelRoot.updateMatrixWorld(true);
    return g;
  };

  const attachEntries = (list: MeshEntry[], targetGroup: THREE.Group) => {
    list.forEach((e) => {
      if (!usedForPivot.has(e.mesh)) {
        usedForPivot.add(e.mesh);
        targetGroup.attach(e.mesh);
      }
    });
  };

  const unionBox = (list: MeshEntry[]) => {
    const b = new THREE.Box3();
    list.forEach((e) => b.union(e.box));
    return b;
  };

  const unionLiveWorldBox = (list: MeshEntry[]) => {
    const b = new THREE.Box3();
    list.forEach((e) => {
      _tmpBox.setFromObject(e.mesh);
      b.union(_tmpBox);
    });
    return b;
  };

  // ---------------------------------------------------------------------------
  // 1. RIG PROPELLERS (+ Synthesize Missing Fighter Blades + Motion Blur Discs)
  // ---------------------------------------------------------------------------
  const propBlurTex = createPropBlurTexture();
  disposableTex.push(propBlurTex);

  const propellers: PropellerRig[] = [];
  const sirenProps: PropellerRig[] = [];

  const createPropRigFromEntries = (
    hubPos: THREE.Vector3,
    solidEntries: MeshEntry[],
    radius: number,
    spinSign = 1,
    extraGroup?: THREE.Group,
    isSiren = false
  ): PropellerRig => {
    const pGroup = makePivot(hubPos, modelRoot);
    attachEntries(solidEntries, pGroup);
    if (extraGroup) pGroup.add(extraGroup);

    const solidObjects: THREE.Object3D[] = solidEntries.map((e) => e.mesh);
    if (extraGroup) solidObjects.push(extraGroup);

    const discMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: propBlurTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    const discGeo = trackGeo(new THREE.CircleGeometry(radius * 1.02, 32));
    const blurDiscMesh = new THREE.Mesh(discGeo, discMat);
    // Offset slightly in Z toward blade plane
    if (solidEntries.length > 0) {
      const sb = unionBox(solidEntries);
      const sz = (sb.min.z + sb.max.z) * 0.5;
      blurDiscMesh.position.z = sz - hubPos.z;
    } else {
      blurDiscMesh.position.z = 0.04;
    }
    blurDiscMesh.visible = false;
    pGroup.add(blurDiscMesh);

    return {
      group: pGroup,
      radius,
      hubWorldInRoot: hubPos.clone(),
      solidObjects,
      blurDiscMesh,
      spinSign,
      isSiren,
    };
  };

  let updateMustangSpinnerLivery: ((schemeId: string) => void) | undefined;
  if (id === 'avro-lancaster' || id === 'b17') {
    const suffixes = ['de', 'di', 'gi', 'ge'];
    for (const suf of suffixes) {
      const spinner = entries.find((e) => e.lowerName === `bol${suf}`);
      const blades = entries.find((e) => e.lowerName === `helice${suf}`);
      if (spinner) {
        const radius = blades
          ? Math.max(blades.size.x, blades.size.y) * 0.5
          : spec.propRadiusUnits;
        propellers.push(
          createPropRigFromEntries(
            spinner.center.clone(),
            blades ? [spinner, blades] : [spinner],
            radius,
            1
          )
        );
      }
    }
  } else if (id === 'spitfire') {
    const hub = entries.find((e) => e.lowerName.includes('prophub'));
    if (hub) {
      const bladeRadius = spec.propRadiusUnits;
      const blades = buildSculptedRotolFourBladeProp(bladeRadius, trackGeo, trackMat);
      blades.position.z = hub.box.min.z - hub.center.z + 0.14;
      blades.traverse((ch) => {
        if (ch instanceof THREE.Mesh) allMeshes.push(ch);
      });
      propellers.push(createPropRigFromEntries(hub.center.clone(), [hub], bladeRadius, 1, blades));
    }
    const cockpitDetail = buildSpitfireCockpitInteriorDetails(trackGeo, trackMat);
    modelRoot.add(cockpitDetail);
    cockpitDetail.traverse((ch) => {
      if (ch instanceof THREE.Mesh) allMeshes.push(ch);
    });
  } else if (id === 'bf109') {
    const hub = entries.find((e) => e.lowerName === 'prophub');
    if (hub) {
      const bladeRadius = spec.propRadiusUnits;
      const blades = addProceduralPropBlades(
        3,
        bladeRadius,
        0.24,
        '#1f2722',
        false,
        0,
        0,
        trackGeo,
        trackMat
      );
      blades.position.z = hub.box.min.z - hub.center.z + 0.15;
      propellers.push(createPropRigFromEntries(hub.center.clone(), [hub], bladeRadius, -1, blades));
    }
  } else if (id === 'p51-mustang' && mustangLiveryUniform) {
    const cowlRing = entries.find((e) => e.lowerName === 'cowlring');
    const hubPos = cowlRing ? new THREE.Vector3(cowlRing.center.x, cowlRing.center.y, cowlRing.box.max.z) : new THREE.Vector3(0, 0.19, 4.07);
    const bladeRadius = spec.propRadiusUnits;
    const { group: synthProp, updateSpinnerLivery } = buildMustangHamiltonStandardProp(
      bladeRadius,
      mustangLiveryUniform,
      trackGeo,
      trackMat
    );
    updateMustangSpinnerLivery = updateSpinnerLivery;
    synthProp.traverse((ch) => {
      if (ch instanceof THREE.Mesh) allMeshes.push(ch);
    });
    propellers.push(createPropRigFromEntries(hubPos, [], bladeRadius, 1, synthProp));
  } else if (id === 'hurricane') {
    const spinner = entries.find((e) => e.lowerName === 'spinner-cap');
    const shaft = entries.find((e) => e.lowerName === 'shaft');
    const bladeParts = entries.filter((e) => e.lowerName.startsWith('propeller'));
    if (spinner) {
      const parts = [spinner, ...(shaft ? [shaft] : []), ...bladeParts];
      const radius = spec.propRadiusUnits;
      propellers.push(createPropRigFromEntries(spinner.center.clone(), parts, radius, 1));
    }
    const { detailGroup, vokesFilterGroup } = buildHurricaneMerlinAndCockpitDetails(
      trackGeo,
      trackMat
    );
    hurricaneVokesFilterGroup = vokesFilterGroup;
    modelRoot.add(detailGroup);
    detailGroup.traverse((ch) => {
      if (ch instanceof THREE.Mesh) allMeshes.push(ch);
    });
  } else if (id === 'fw190') {
    const hub = entries.find((e) => e.lowerName === 'prophub');
    const blades = entries.find((e) => e.lowerName === 'prop');
    const fan = entries.find((e) => e.lowerName === 'radiator');
    if (hub) {
      const propParts = [hub];
      if (blades) propParts.push(blades);
      if (fan) propParts.push(fan);
      propellers.push(
        createPropRigFromEntries(hub.center.clone(), propParts, spec.propRadiusUnits, -1)
      );
    }
    const fwDetails = buildFw190EngineAndCockpitDetails(trackGeo, trackMat);
    modelRoot.add(fwDetails);
    fwDetails.traverse((ch) => {
      if (ch instanceof THREE.Mesh) allMeshes.push(ch);
    });
  } else if (id === 'ju87-stuka') {
    const hub = entries.find((e) => e.lowerName === 'bol');
    const blades = entries.find((e) => e.lowerName === 'helice');
    if (hub) {
      const radius = blades ? Math.max(blades.size.x, blades.size.y) * 0.5 : spec.propRadiusUnits;
      propellers.push(
        createPropRigFromEntries(hub.center.clone(), blades ? [hub, blades] : [hub], radius, 1)
      );
    }
    const sirenHub = entries.find((e) => e.lowerName === 'bolsirene');
    const sirenBlades = entries.find((e) => e.lowerName === 'helicesirene');
    const sirenMount = entries.find((e) => e.lowerName === 'piedsirene');
    if (sirenHub) {
      // Port (+X) Jericho Trumpet
      sirenProps.push(
        createPropRigFromEntries(
          sirenHub.center.clone(),
          sirenBlades ? [sirenHub, sirenBlades] : [sirenHub],
          0.11,
          1,
          undefined,
          true
        )
      );
      // Mirror paired Starboard (-X) Jericho Trumpet characteristic of early Ju 87B-2s
      const mirrorCenter = new THREE.Vector3(-sirenHub.center.x, sirenHub.center.y, sirenHub.center.z);
      const starSirenGroup = new THREE.Group();
      const cloneMirroredPart = (src: THREE.Mesh, pivotCenter: THREE.Vector3) => {
        const c = new THREE.Mesh(src.geometry, src.material);
        c.castShadow = true;
        c.receiveShadow = true;
        c.scale.x = -1;
        c.position.set(-pivotCenter.x, -pivotCenter.y, -pivotCenter.z);
        return c;
      };
      starSirenGroup.add(cloneMirroredPart(sirenHub.mesh, mirrorCenter));
      if (sirenBlades) starSirenGroup.add(cloneMirroredPart(sirenBlades.mesh, mirrorCenter));
      if (sirenMount) {
        const starMount = new THREE.Mesh(sirenMount.mesh.geometry, sirenMount.mesh.material);
        starMount.scale.x = -1;
        starMount.castShadow = true;
        starMount.receiveShadow = true;
        modelRoot.add(starMount);
        allMeshes.push(starMount);
      }
      starSirenGroup.traverse((ch) => {
        if (ch instanceof THREE.Mesh) allMeshes.push(ch);
      });
      sirenProps.push(
        createPropRigFromEntries(mirrorCenter, [], 0.11, -1, starSirenGroup, true)
      );
    }
    const ju87Interior = buildJu87InteriorAndDetails(trackGeo, trackMat, (t) => {
      disposableTex.push(t);
      return t;
    });
    modelRoot.add(ju87Interior);
    ju87Interior.traverse((ch) => {
      if (ch instanceof THREE.Mesh) allMeshes.push(ch);
    });
  } else if (id === 'a6m-zero') {
    const spinner = entries.find((e) => e.lowerName === 'spinner');
    const blades = entries.find((e) => e.lowerName === 'propeller');
    if (spinner) {
      const radius = blades ? Math.max(blades.size.x, blades.size.y) * 0.5 : spec.propRadiusUnits;
      propellers.push(
        createPropRigFromEntries(
          spinner.center.clone(),
          blades ? [spinner, blades] : [spinner],
          radius,
          1
        )
      );
    }
  } else if (id === 'ki43-hayabusa') {
    const spinner = entries.find((e) => e.lowerName === 'spinner');
    const blades = entries.find((e) => e.lowerName === 'propeller_blades');
    const tips = entries.find((e) => e.lowerName === 'propeller_tips');
    if (spinner) {
      const parts = [spinner, ...(blades ? [blades] : []), ...(tips ? [tips] : [])];
      const hubPos = new THREE.Vector3(0, 0, 3.76);
      propellers.push(createPropRigFromEntries(hubPos, parts, spec.propRadiusUnits, 1));
    }
  }

  // ---------------------------------------------------------------------------
  // 2. RIG LANDING GEAR (Unfold Pre-Retracted Fighters + Wheel Roll + Oleo Pistons)
  // ---------------------------------------------------------------------------
  const gears: GearAssemblyRig[] = [];

  const registerGearSide = (
    side: 'left' | 'right' | 'tail',
    retractPivot: THREE.Vector3,
    retractAxis: 'z' | 'x',
    foldedAngle: number,
    deployedAngle: number,
    upperEntries: MeshEntry[],
    lowerEntries: MeshEntry[],
    wheelEntries: MeshEntry[],
    wheelSpinAxis: 'x' | 'y',
    wheelSpinSign: number,
    doorConfig?: {
      entries: MeshEntry[];
      pivot: THREE.Vector3;
      axis: 'z' | 'x';
      openAngle: number;
      closedAngle: number;
    }
  ) => {
    const retractGroup = makePivot(retractPivot, modelRoot);
    attachEntries(upperEntries, retractGroup);

    const oleoGroup = makePivot(new THREE.Vector3(0, 0, 0), retractGroup);
    attachEntries(lowerEntries, oleoGroup);

    const wheelBox = unionBox(wheelEntries);
    const wheelCenterWorld = new THREE.Vector3();
    wheelBox.getCenter(wheelCenterWorld);
    const wheelSize = new THREE.Vector3();
    wheelBox.getSize(wheelSize);
    const wheelRadius = Math.max(wheelSize.y, wheelSize.z) * 0.5;

    const wheelLocalInOleo = wheelCenterWorld.clone().sub(retractPivot);
    const wheelGroup = makePivot(wheelLocalInOleo, oleoGroup);
    attachEntries(wheelEntries, wheelGroup);

    let doorGroup: THREE.Group | undefined;
    if (doorConfig && doorConfig.entries.length > 0) {
      doorGroup = makePivot(doorConfig.pivot, modelRoot);
      attachEntries(doorConfig.entries, doorGroup);
    }

    // Set retractGroup to deployed pose immediately & measure LIVE world wheel bounds (never stale cached box!)
    if (retractAxis === 'z') retractGroup.rotation.z = deployedAngle;
    else retractGroup.rotation.x = deployedAngle;
    modelRoot.updateMatrixWorld(true);

    const deployedWheelBox = unionLiveWorldBox(wheelEntries);
    const deployedCenter = new THREE.Vector3();
    deployedWheelBox.getCenter(deployedCenter);
    const deployedSize = new THREE.Vector3();
    deployedWheelBox.getSize(deployedSize);
    const deployedRadius = Math.max(deployedSize.y, deployedSize.z) * 0.5;
    const unscaledContactLocal = new THREE.Vector3(
      deployedCenter.x,
      deployedWheelBox.min.y,
      deployedCenter.z
    );

    gears.push({
      side,
      retractGroup,
      oleoGroup,
      wheelGroup,
      wheelSpinAxis,
      wheelSpinSign,
      wheelRadius: Math.max(deployedRadius, wheelRadius, 0.08),
      foldedRetractAngleZ: foldedAngle,
      deployedRetractAngleZ: deployedAngle,
      retractAxis,
      retractTargetAngle: foldedAngle,
      doorGroup,
      doorAxis: doorConfig?.axis,
      doorOpenAngle: doorConfig?.openAngle,
      doorClosedAngle: doorConfig?.closedAngle,
      unscaledContactLocal,
      unscaledCenterLocal: deployedCenter.clone(),
    });
  };

  if (id === 'avro-lancaster') {
    for (const side of ['left', 'right'] as const) {
      const code = side === 'left' ? 'g' : 'd';
      const upper = entries.filter((e) => e.lowerName === `axe${code}1` || e.lowerName === `axe${code}3` || e.lowerName === `axe${code}4`);
      const lower = entries.filter((e) => e.lowerName === `axe${code}2`);
      const wheels = entries.filter((e) => e.lowerName === `roue${code}`);
      const doors = entries.filter((e) => e.lowerName.startsWith(`porte${code}`));
      const ub = unionBox(upper);
      const pivot = new THREE.Vector3((ub.min.x + ub.max.x) * 0.5, ub.max.y, 1.4);
      registerGearSide(side, pivot, 'x', 1.48, 0, upper, lower, wheels, 'x', 1, {
        entries: doors,
        pivot: new THREE.Vector3(side === 'left' ? 1.28 : -1.28, -0.15, 1.05),
        axis: 'z',
        openAngle: 0,
        closedAngle: side === 'left' ? -1.45 : 1.45,
      });
    }
    const tailWheel = entries.filter((e) => e.lowerName === 'rouea');
    const tailStrut = entries.filter((e) => e.lowerName === 'axea');
    if (tailWheel.length) {
      registerGearSide('tail', new THREE.Vector3(0, -0.12, -2.42), 'x', 0, 0, [], tailStrut, tailWheel, 'x', 1);
    }
  } else if (id === 'b17') {
    for (const side of ['left', 'right'] as const) {
      const code = side === 'left' ? 'g' : 'd';
      const upper = entries.filter((e) => e.lowerName === `axe${code}` || e.lowerName === `axe${code}3`);
      const lower = entries.filter((e) => e.lowerName === `axe${code}2`);
      const wheels = entries.filter((e) => e.lowerName === `roue${code}`);
      const doors = entries.filter((e) => e.lowerName === `porte${code}`);
      const pivot = new THREE.Vector3(side === 'left' ? 0.96 : -0.96, -0.49, 1.72);
      registerGearSide(side, pivot, 'x', -1.32, 0, upper, lower, wheels, 'x', 1, {
        entries: doors,
        pivot: new THREE.Vector3(0, -0.66, 1.35),
        axis: 'z',
        openAngle: 0,
        closedAngle: side === 'left' ? -1.3 : 1.3,
      });
    }
    const tailWheel = entries.filter((e) => e.lowerName === 'rouea');
    const tailStrut = entries.filter((e) => e.lowerName === 'axea');
    if (tailWheel.length) {
      registerGearSide('tail', new THREE.Vector3(0, -0.55, -1.86), 'x', 0, 0, [], tailStrut, tailWheel, 'x', 1);
    }
  } else if (id === 'hurricane') {
    const mainLeftWheel = entries.filter((e) => (e.lowerName === 'tyre' || e.lowerName === 'hub') && e.center.x > 0.3);
    const mainRightWheel = entries.filter((e) => (e.lowerName === 'tyre' || e.lowerName === 'hub') && e.center.x < -0.3);
    const leftUpper = entries.filter((e) => (e.lowerName === 'leg-upper' || e.lowerName === 'radius-arm') && e.center.x > 0.3);
    const rightUpper = entries.filter((e) => (e.lowerName === 'leg-upper' || e.lowerName === 'radius-arm') && e.center.x < -0.3);
    const leftLower = entries.filter((e) => e.lowerName === 'leg-lower-l');
    const rightLower = entries.filter((e) => e.lowerName === 'leg-lower-r');
    const leftDoors = entries.filter((e) => e.lowerName.startsWith('door-') && e.center.x > 0.1);
    const rightDoors = entries.filter((e) => e.lowerName.startsWith('door-') && e.center.x < -0.1);
    registerGearSide('left', new THREE.Vector3(1.05, -0.36, 1.84), 'z', -1.44, 0, leftUpper, leftLower, mainLeftWheel, 'x', 1, {
      entries: leftDoors,
      pivot: new THREE.Vector3(1.05, -0.45, 1.6),
      axis: 'z',
      openAngle: 1.32,
      closedAngle: 0,
    });
    registerGearSide('right', new THREE.Vector3(-1.05, -0.36, 1.84), 'z', 1.44, 0, rightUpper, rightLower, mainRightWheel, 'x', 1, {
      entries: rightDoors,
      pivot: new THREE.Vector3(-1.05, -0.45, 1.6),
      axis: 'z',
      openAngle: -1.32,
      closedAngle: 0,
    });
    const tailWheel = entries.filter((e) => (e.lowerName === 'tyre' || e.lowerName === 'hub') && e.center.z < -2.0);
    const tailLower = entries.filter((e) => (e.lowerName === 'arm' || e.lowerName === 'strut') && e.center.z < -2.0);
    if (tailWheel.length) {
      registerGearSide('tail', new THREE.Vector3(0, -0.22, -2.85), 'x', 0, 0, [], tailLower, tailWheel, 'x', 1);
    }
  } else if (id === 'p51-mustang') {
    for (const side of ['left', 'right'] as const) {
      const cap = side === 'left' ? 'left' : 'right';
      const upper = entries.filter(
        (e) =>
          (e.lowerName.includes('upperstrut') ||
            e.lowerName.includes('landinggearpivit') ||
            e.lowerName.includes('maingearretractstrut')) &&
          e.lowerName.includes(cap)
      );
      const lower = entries.filter(
        (e) =>
          (e.lowerName.includes('lowerstrut') ||
            e.lowerName.includes('scissors') ||
            e.lowerName.includes('forwardgeardoor') ||
            e.lowerName.includes('reargeardoor')) &&
          e.lowerName.includes(cap)
      );
      const wheels = entries.filter((e) => e.lowerName === `mainwheel${cap}`);
      const innerDoors = entries.filter((e) => e.lowerName === `innergeardoor${cap}`);
      const outerDoors = entries.filter((e) => e.lowerName === `outerdoor${cap}`);
      const pivot = new THREE.Vector3(side === 'left' ? 1.54 : -1.54, -0.24, 1.98);
      registerGearSide(
        side,
        pivot,
        'z',
        side === 'left' ? -1.48 : 1.48,
        0,
        upper,
        lower,
        wheels,
        'x',
        1,
        {
          entries: innerDoors,
          pivot: new THREE.Vector3(side === 'left' ? 0.032 : -0.032, -0.555, 1.88),
          axis: 'z',
          openAngle: side === 'left' ? -1.44 : 1.44,
          closedAngle: 0,
        }
      );
      if (outerDoors.length) {
        const outerPivot = new THREE.Vector3(side === 'left' ? 1.675 : -1.675, -0.34, 1.86);
        const odg = makePivot(outerPivot, modelRoot);
        attachEntries(outerDoors, odg);
        gears.push({
          side,
          retractGroup: makePivot(outerPivot, modelRoot),
          oleoGroup: makePivot(new THREE.Vector3(), modelRoot),
          wheelGroup: makePivot(new THREE.Vector3(), modelRoot),
          wheelSpinAxis: 'x',
          wheelSpinSign: 1,
          wheelRadius: 0.31,
          foldedRetractAngleZ: 0,
          deployedRetractAngleZ: 0,
          retractAxis: 'z',
          retractTargetAngle: 0,
          doorGroup: odg,
          doorAxis: 'z',
          doorOpenAngle: side === 'left' ? 1.72 : -1.72,
          doorClosedAngle: 0,
          unscaledContactLocal: new THREE.Vector3(side === 'left' ? 1.61 : -1.61, -1.71, 2.19),
          unscaledCenterLocal: new THREE.Vector3(side === 'left' ? 1.61 : -1.61, -1.4, 2.19),
        });
      }
    }
    const tailWheel = entries.filter((e) => e.lowerName === 'tailwheel');
    const tailStrut = entries.filter((e) => /tailwheel(knuckle|spinle|oleo)/.test(e.lowerName));
    if (tailWheel.length) {
      registerGearSide('tail', new THREE.Vector3(0, 0.08, -2.2), 'x', 0, 0, [], tailStrut, tailWheel, 'x', 1);
    }
    for (const side of ['left', 'right'] as const) {
      const td = entries.filter((e) => e.lowerName === `tailwheeldoor${side}`);
      if (td.length) {
        const doorPivot = new THREE.Vector3(side === 'left' ? 0.095 : -0.095, -0.11, -2.04);
        const dg = makePivot(doorPivot, modelRoot);
        attachEntries(td, dg);
        // Tie tailwheel doors into an empty retract/door holder for smooth open/close during gear cycle
        gears.push({
          side: 'tail',
          retractGroup: makePivot(doorPivot, modelRoot),
          oleoGroup: makePivot(new THREE.Vector3(), modelRoot),
          wheelGroup: makePivot(new THREE.Vector3(), modelRoot),
          wheelSpinAxis: 'x',
          wheelSpinSign: 1,
          wheelRadius: 0.1,
          foldedRetractAngleZ: 0,
          deployedRetractAngleZ: 0,
          retractAxis: 'x',
          retractTargetAngle: 0,
          doorGroup: dg,
          doorAxis: 'z',
          doorOpenAngle: 0,
          doorClosedAngle: side === 'left' ? 0.95 : -0.95,
          unscaledContactLocal: new THREE.Vector3(0, -0.57, -2.18),
          unscaledCenterLocal: new THREE.Vector3(0, -0.46, -2.18),
        });
      }
    }
  } else if (id === 'ju87-stuka') {
    // Historically FIXED spatted gear — never retracts!
    for (const side of ['left', 'right'] as const) {
      const code = side === 'left' ? 'g' : 'd';
      const spat = entries.filter((e) => e.lowerName === `cache${code}` || e.lowerName === `troucache${code}`);
      const wheels = entries.filter((e) => e.lowerName === `roue${code}`);
      const pivot = new THREE.Vector3(side === 'left' ? 1.16 : -1.16, -0.46, 1.65);
      registerGearSide(side, pivot, 'z', 0, 0, [], spat, wheels, 'x', 1);
    }
    const tailWheel = entries.filter((e) => e.lowerName === 'rouea');
    const tailStrut = entries.filter((e) => e.lowerName === 'axea');
    if (tailWheel.length) {
      registerGearSide('tail', new THREE.Vector3(0, -0.06, -3.28), 'x', 0, 0, [], tailStrut, tailWheel, 'x', 1);
    }
  } else if (id === 'spitfire') {
    // Initially folded flat inside wing wells in GLB -> rotate down -78° (L) / +78° (R) around Z for authentic slight outward track splay
    for (const side of ['left', 'right'] as const) {
      const s = side === 'left' ? 'l' : 'r';
      const struts = entries.filter((e) => e.lowerName === `gear${s}`);
      const wheels = entries.filter(
        (e) => e.lowerName === `wheel${s}` || e.lowerName === `wheel1${s}`
      );
      const pivot = new THREE.Vector3(side === 'left' ? 0.49 : -0.49, -0.74, 1.32);
      registerGearSide(
        side,
        pivot,
        'z',
        0,
        side === 'left' ? -1.36 : 1.36,
        [],
        struts,
        wheels,
        'y',
        side === 'left' ? -1 : 1
      );
    }
    const tailWheel = entries.filter((e) => e.lowerName === 'tailwheel');
    const tailStrut = entries.filter((e) => e.lowerName.startsWith('tailgear'));
    if (tailWheel.length) {
      registerGearSide('tail', new THREE.Vector3(0, -0.36, -3.15), 'x', 0, 0, [], tailStrut, tailWheel, 'x', 1);
    }
  } else if (id === 'bf109') {
    // Initially folded in GLB -> unfold downward -62° (L) / +62° (R)
    for (const side of ['left', 'right'] as const) {
      const s = side === 'left' ? 'l' : 'r';
      const struts = entries.filter((e) => e.lowerName === `gear1${s}`);
      const wheels = entries.filter((e) => e.lowerName === `wheel1${s}` || e.lowerName === `wheel2${s}`);
      const doors = entries.filter((e) => e.lowerName === `geardoor2${s}`);
      const pivot = new THREE.Vector3(side === 'left' ? 0.3 : -0.3, -0.87, 1.94);
      registerGearSide(
        side,
        pivot,
        'z',
        0,
        side === 'left' ? -1.08 : 1.08,
        [],
        struts,
        wheels,
        'y',
        side === 'left' ? -1 : 1,
        {
          entries: doors,
          pivot,
          axis: 'z',
          openAngle: side === 'left' ? -1.08 : 1.08,
          closedAngle: 0,
        }
      );
    }
    const tailWheel = entries.filter((e) => e.lowerName === 'tailwheel');
    const tailStrut = entries.filter((e) => e.lowerName === 'tailgear');
    if (tailWheel.length) {
      registerGearSide('tail', new THREE.Vector3(0, -0.32, -3.45), 'x', 0, 0, [], tailStrut, tailWheel, 'x', 1);
    }
  } else if (id === 'fw190') {
    // Outboard hinged inward in GLB -> unfold downward +78° (L) / -78° (R)
    for (const side of ['left', 'right'] as const) {
      const s = side === 'left' ? 'l' : 'r';
      const struts = entries.filter((e) => e.lowerName === `gear${s}`);
      const wheels = entries.filter((e) => e.lowerName === `wheel${s}`);
      const doors = entries.filter((e) => e.lowerName.includes(`wheeldoor1${s}`));
      const innerDoors = entries.filter((e) => e.lowerName === `wheeldoor2${s}`);
      const pivot = new THREE.Vector3(side === 'left' ? 1.96 : -1.96, -0.75, 2.24);
      registerGearSide(
        side,
        pivot,
        'z',
        0,
        side === 'left' ? 1.36 : -1.36,
        [],
        struts,
        wheels,
        'y',
        side === 'left' ? 1 : -1,
        {
          entries: doors,
          pivot,
          axis: 'z',
          openAngle: side === 'left' ? 1.36 : -1.36,
          closedAngle: 0,
        }
      );
      if (innerDoors.length) {
        const innerPivot = new THREE.Vector3(side === 'left' ? 0.06 : -0.06, -0.98, 2.20);
        const idg = makePivot(innerPivot, modelRoot);
        attachEntries(innerDoors, idg);
        gears.push({
          side,
          retractGroup: makePivot(innerPivot, modelRoot),
          oleoGroup: makePivot(new THREE.Vector3(), modelRoot),
          wheelGroup: makePivot(new THREE.Vector3(), modelRoot),
          wheelSpinAxis: 'y',
          wheelSpinSign: 1,
          wheelRadius: 0.31,
          foldedRetractAngleZ: 0,
          deployedRetractAngleZ: 0,
          retractAxis: 'z',
          retractTargetAngle: 0,
          doorGroup: idg,
          doorAxis: 'z',
          doorOpenAngle: side === 'left' ? -1.42 : 1.42,
          doorClosedAngle: 0,
          unscaledContactLocal: new THREE.Vector3(side === 'left' ? 1.69 : -1.69, -2.56, 2.22),
          unscaledCenterLocal: new THREE.Vector3(side === 'left' ? 1.69 : -1.69, -2.23, 2.22),
        });
      }
    }
    const tailWheel = entries.filter((e) => e.lowerName === 'tailwheel');
    const tailStrut = entries.filter((e) => e.lowerName.startsWith('tailgear'));
    if (tailWheel.length) {
      registerGearSide('tail', new THREE.Vector3(0, -0.45, -3.48), 'x', 0, 0, [], tailStrut, tailWheel, 'x', 1);
    }
  } else if (id === 'a6m-zero') {
    // Outboard hinged inward in GLB -> unfold downward +82° (L) / -82° (R)
    for (const side of ['left', 'right'] as const) {
      const pre = side === 'left' ? 'l' : 'r';
      const struts = entries.filter((e) => e.lowerName === `${pre}strut`);
      const wheels = entries.filter((e) => e.lowerName === `${pre}wheel`);
      const doors = entries.filter((e) => e.lowerName === `${pre}gdoor`);
      const pivot = new THREE.Vector3(side === 'left' ? 1.5 : -1.5, -0.62, 2.03);
      registerGearSide(
        side,
        pivot,
        'z',
        0,
        side === 'left' ? 1.43 : -1.43,
        [],
        struts,
        wheels,
        'y',
        side === 'left' ? 1 : -1,
        {
          entries: doors,
          pivot,
          axis: 'z',
          openAngle: side === 'left' ? 1.43 : -1.43,
          closedAngle: 0,
        }
      );
    }
    const tailStrut = entries.filter((e) => e.lowerName === 'rrstrut');
    if (tailStrut.length) {
      const tb = unionBox(tailStrut);
      const tc = new THREE.Vector3();
      tb.getCenter(tc);
      gears.push({
        side: 'tail',
        retractGroup: makePivot(tc, modelRoot),
        oleoGroup: makePivot(new THREE.Vector3(), modelRoot),
        wheelGroup: makePivot(new THREE.Vector3(), modelRoot),
        wheelSpinAxis: 'x',
        wheelSpinSign: 1,
        wheelRadius: 0.08,
        foldedRetractAngleZ: 0,
        deployedRetractAngleZ: 0,
        retractAxis: 'x',
        retractTargetAngle: 0,
        unscaledContactLocal: new THREE.Vector3(tc.x, tb.min.y, tc.z),
        unscaledCenterLocal: new THREE.Vector3(tc.x, tb.min.y + 0.08, tc.z),
      });
    }
  } else if (id === 'ki43-hayabusa') {
    // Ki-43-II main undercarriage retracts INWARD into recessed wing wells; tailwheel stays FIXED!
    for (const side of ['left', 'right'] as const) {
      const tag = side === 'left' ? 'l' : 'r';
      const upper = entries.filter((e) => e.lowerName === `gear${tag}_upper` || e.lowerName === `geardoor${tag}`);
      const lower = entries.filter((e) => e.lowerName === `gear${tag}_lower`);
      const wheels = entries.filter((e) => e.lowerName === `wheel${tag}` || e.lowerName === `wheelhub${tag}`);
      const pivot = new THREE.Vector3(side === 'left' ? 1.60 : -1.60, -0.22, 1.78);
      registerGearSide(
        side,
        pivot,
        'z',
        side === 'left' ? -1.44 : 1.44, // Folds inward toward centerline!
        0,
        upper,
        lower,
        wheels,
        'x',
        1
      );
    }
    const tailWheel = entries.filter((e) => e.lowerName === 'tailwheel');
    const tailStrut = entries.filter((e) => e.lowerName === 'tailstrut');
    if (tailWheel.length) {
      // Historically fixed non-retractable Ki-43-II tailwheel (folded=0, deployed=0)
      registerGearSide('tail', new THREE.Vector3(0, -0.02, -3.34), 'x', 0, 0, [], tailStrut, tailWheel, 'x', 1);
    }
  }

  // ---------------------------------------------------------------------------
  // 3. SOLVE EXACT 3-POINT TAILDRAGGER STANCE (Main Wheels & Tailwheel Flush on y=0)
  // ---------------------------------------------------------------------------
  modelRoot.updateMatrixWorld(true);
  const leftGear = gears.find((g) => g.side === 'left');
  const rightGear = gears.find((g) => g.side === 'right');
  const tailGear = gears.find((g) => g.side === 'tail');

  const mainCenters: THREE.Vector3[] = [];
  const mainRadii: number[] = [];
  if (leftGear) {
    mainCenters.push(leftGear.unscaledCenterLocal);
    mainRadii.push(leftGear.wheelRadius);
  }
  if (rightGear) {
    mainCenters.push(rightGear.unscaledCenterLocal);
    mainRadii.push(rightGear.wheelRadius);
  }

  let restPitchRad = -0.18;
  let restHeightY = 1.1;
  let mainWheelContactZ = 1.4;
  let tailWheelContactZ = -3.0;
  let wheelTrackHalfX = 1.1;
  let mainWheelRadius = 0.28;
  let tailWheelRadius = 0.1;

  if (mainCenters.length > 0) {
    const avgMainCenterY = mainCenters.reduce((s, v) => s + v.y, 0) / mainCenters.length;
    const avgMainCenterZ = mainCenters.reduce((s, v) => s + v.z, 0) / mainCenters.length;
    mainWheelRadius = mainRadii.reduce((s, v) => s + v, 0) / mainRadii.length;
    mainWheelContactZ = avgMainCenterZ;
    wheelTrackHalfX = Math.max(
      0.55,
      mainCenters.reduce((s, v) => s + Math.abs(v.x), 0) / mainCenters.length
    );

    if (tailGear) {
      const tailCY = tailGear.unscaledCenterLocal.y;
      const tailCZ = tailGear.unscaledCenterLocal.z;
      tailWheelRadius = tailGear.wheelRadius;
      tailWheelContactZ = tailCZ;

      // Initial Newton solver
      let theta = Math.atan2(
        avgMainCenterY - mainWheelRadius - (tailCY - tailWheelRadius),
        avgMainCenterZ - tailCZ
      );
      for (let it = 0; it < 5; it++) {
        const c = Math.cos(theta);
        const s = Math.sin(theta);
        const ym = avgMainCenterY * c - avgMainCenterZ * s - mainWheelRadius;
        const yt = tailCY * c - tailCZ * s - tailWheelRadius;
        const diff = ym - yt;
        const dDiff = (-avgMainCenterY + tailCY) * s + (-avgMainCenterZ + tailCZ) * c;
        if (Math.abs(dDiff) > 1e-4) theta -= diff / dDiff;
      }
      restPitchRad = THREE.MathUtils.clamp(theta, -0.34, -0.04);
      const yMainWorld =
        avgMainCenterY * Math.cos(restPitchRad) -
        avgMainCenterZ * Math.sin(restPitchRad) -
        mainWheelRadius;
      restHeightY = -yMainWorld;
    } else {
      restPitchRad = -0.16;
      const yMainWorld =
        avgMainCenterY * Math.cos(restPitchRad) -
        avgMainCenterZ * Math.sin(restPitchRad) -
        mainWheelRadius;
      restHeightY = -yMainWorld;
    }
  }

  // ---------------------------------------------------------------------------
  // 4. RIG CONTROL SURFACES (Leading-Edge Hinge Lines!)
  // ---------------------------------------------------------------------------
  const controls: ControlSurfaceRig[] = [];
  const rigSurfaceGroup = (
    list: MeshEntry[],
    kind: ControlSurfaceRig['kind'],
    axis: 'x' | 'y' | 'z',
    sign: number,
    hingeFrontEdge: 'maxZ' | 'minZ' | 'center'
  ) => {
    if (list.length === 0) return;
    const b = unionBox(list);
    const pivot = new THREE.Vector3();
    b.getCenter(pivot);
    if (hingeFrontEdge === 'maxZ') pivot.z = b.max.z;
    else if (hingeFrontEdge === 'minZ') pivot.z = b.min.z;
    const g = makePivot(pivot, modelRoot);
    attachEntries(list, g);
    controls.push({ group: g, axis, sign, kind, restPos: pivot.clone() });
  };

  // Helper clusterer separating port (+X) vs starboard (-X) when meshes share generic names (e.g. Hurricane)
  const addControlMatches = (
    matcher: (name: string) => boolean,
    kindBase: 'aileron' | 'flap' | 'elevator' | 'rudder' | 'diveBrake' | 'slat'
  ) => {
    const matched = entries.filter((e) => !usedForPivot.has(e.mesh) && matcher(e.lowerName));
    if (matched.length === 0) return;
    if (kindBase === 'aileron') {
      rigSurfaceGroup(matched.filter((e) => e.center.x > 0), 'aileronLeft', 'x', 1, 'maxZ');
      rigSurfaceGroup(matched.filter((e) => e.center.x < 0), 'aileronRight', 'x', -1, 'maxZ');
    } else if (kindBase === 'flap') {
      // Cluster flaps if multiple segments exist, port & starboard separately
      rigSurfaceGroup(matched.filter((e) => e.center.x > 0), 'flap', 'x', 1, 'maxZ');
      rigSurfaceGroup(matched.filter((e) => e.center.x < 0), 'flap', 'x', 1, 'maxZ');
      const centerFlap = matched.filter((e) => Math.abs(e.center.x) <= 0.05);
      rigSurfaceGroup(centerFlap, 'flap', 'x', 1, 'maxZ');
    } else if (kindBase === 'elevator') {
      rigSurfaceGroup(matched, 'elevator', 'x', 1, 'maxZ');
    } else if (kindBase === 'rudder') {
      if (id === 'avro-lancaster') {
        rigSurfaceGroup(matched.filter((e) => e.center.x > 0), 'rudder', 'y', 1, 'maxZ');
        rigSurfaceGroup(matched.filter((e) => e.center.x < 0), 'rudder', 'y', 1, 'maxZ');
      } else {
        rigSurfaceGroup(matched, 'rudder', 'y', 1, 'maxZ');
      }
    } else if (kindBase === 'diveBrake') {
      rigSurfaceGroup(matched.filter((e) => e.center.x > 0), 'diveBrake', 'x', 1, 'center');
      rigSurfaceGroup(matched.filter((e) => e.center.x < 0), 'diveBrake', 'x', 1, 'center');
    } else if (kindBase === 'slat') {
      rigSurfaceGroup(matched.filter((e) => e.center.x > 0), 'slat', 'z', 1, 'center');
      rigSurfaceGroup(matched.filter((e) => e.center.x < 0), 'slat', 'z', 1, 'center');
    }
  };

  addControlMatches((n) => n.includes('aileron') && !n.includes('tab') && !n.includes('linkage'), 'aileron');
  addControlMatches(
    (n) =>
      (n.includes('flap') || n.includes('volet')) &&
      !n.includes('cool') &&
      !n.includes('indicator') &&
      !(id === 'hurricane' && n === 'flap') &&
      !(id === 'ki43-hayabusa' && n !== 'flapl' && n !== 'flapr'),
    'flap'
  );
  addControlMatches((n) => (n.includes('elevator') || n === 'profondeur') && !n.includes('tab') && !n.includes('rod'), 'elevator');
  if (id === 'hurricane') {
    const hurrElev = entries.filter(
      (e) =>
        !usedForPivot.has(e.mesh) &&
        (e.lowerName === 'top' || e.lowerName === 'bottom' || e.lowerName === 'centre') &&
        e.center.z < -3.22
    );
    rigSurfaceGroup(hurrElev, 'elevator', 'x', 1, 'maxZ');
  }
  addControlMatches((n) => (n.includes('rudder') || n.startsWith('direction')) && !n.includes('tab') && !n.includes('rod') && !n.includes('fairing'), 'rudder');
  if (id === 'ju87-stuka') {
    addControlMatches((n) => n === 'freind' || n === 'freing', 'diveBrake');
  }
  if (id === 'bf109') {
    addControlMatches((n) => n.startsWith('slat'), 'slat');
  }

  // ---------------------------------------------------------------------------
  // 5. RIG CANOPIES (Sliding Rail vs Starboard Sill Hinge vs Fixed Greenhouse)
  // ---------------------------------------------------------------------------
  const canopy: CanopyRig = { kind: spec.hasSlidingCanopy ? 'slideZ' : 'fixed', slideGroups: [] };

  if (id === 'spitfire') {
    const hood = entries.filter((e) => e.lowerName === 'canopyframe' || e.lowerName === 'canopyglass');
    if (hood.length) {
      const b = unionBox(hood);
      const p = new THREE.Vector3();
      b.getCenter(p);
      const g = makePivot(p, modelRoot);
      attachEntries(hood, g);
      canopy.slideGroups.push({ group: g, restPos: p.clone(), travelZ: -0.44 });
    }
    const door = entries.filter((e) => e.lowerName === 'cockpitdoor');
    if (door.length) {
      const p = new THREE.Vector3(0.28, -0.15, 0.34);
      const g = makePivot(p, modelRoot);
      attachEntries(door, g);
      canopy.doorGroup = { group: g, openAngleZ: -1.35 };
    }
  } else if (id === 'hurricane') {
    const hood = entries.filter((e) => e.lowerName.startsWith('canopy-main') || e.lowerName === 'canopy-handle');
    if (hood.length) {
      const p = new THREE.Vector3();
      unionBox(hood).getCenter(p);
      const g = makePivot(p, modelRoot);
      attachEntries(hood, g);
      canopy.slideGroups.push({ group: g, restPos: p.clone(), travelZ: -0.52 });
    }
  } else if (id === 'fw190') {
    const hood = entries.filter((e) => e.lowerName === 'canopy' || e.lowerName === 'canopyglass');
    if (hood.length) {
      const p = new THREE.Vector3();
      unionBox(hood).getCenter(p);
      const g = makePivot(p, modelRoot);
      attachEntries(hood, g);
      canopy.slideGroups.push({ group: g, restPos: p.clone(), travelZ: -0.48 });
    }
  } else if (id === 'ju87-stuka') {
    const hood = entries.filter((e) => e.lowerName === 'verriere' || e.lowerName === 'verrieretransp');
    if (hood.length) {
      const p = new THREE.Vector3();
      unionBox(hood).getCenter(p);
      const g = makePivot(p, modelRoot);
      attachEntries(hood, g);
      canopy.slideGroups.push({ group: g, restPos: p.clone(), travelZ: -0.46 });
    }
  } else if (id === 'a6m-zero') {
    const hood = entries.filter((e) => e.lowerName === 'canopy');
    if (hood.length) {
      const p = new THREE.Vector3();
      unionBox(hood).getCenter(p);
      const g = makePivot(p, modelRoot);
      attachEntries(hood, g);
      canopy.slideGroups.push({ group: g, restPos: p.clone(), travelZ: -0.48 });
    }
  } else if (id === 'ki43-hayabusa') {
    const hood = entries.filter((e) => e.lowerName === 'canopy_frame' || e.lowerName === 'canopy_glass');
    if (hood.length) {
      const p = new THREE.Vector3();
      unionBox(hood).getCenter(p);
      const g = makePivot(p, modelRoot);
      attachEntries(hood, g);
      canopy.slideGroups.push({ group: g, restPos: p.clone(), travelZ: -0.46 });
    }
  } else if (id === 'bf109') {
    const hood = entries.filter((e) => e.lowerName === 'canopy_g10' || e.lowerName === 'canopyglass_g10');
    if (hood.length) {
      canopy.kind = 'hingeZ';
      const b = unionBox(hood);
      const hingePos = new THREE.Vector3(b.min.x + 0.01, b.min.y + 0.04, (b.min.z + b.max.z) * 0.5);
      const g = makePivot(hingePos, modelRoot);
      attachEntries(hood, g);
      canopy.hingeGroup = { group: g, openAngleZ: 1.52 };
    }
  } else if (id === 'p51-mustang') {
    const { interiorGroup, canopyGroup } = buildMustangCockpitAndCanopy(
      trackGeo,
      trackMat,
      isSoftwareGl
    );
    modelRoot.add(interiorGroup);
    interiorGroup.traverse((ch) => {
      if (ch instanceof THREE.Mesh) allMeshes.push(ch);
    });
    const g = makePivot(new THREE.Vector3(0, 0, 0), modelRoot);
    g.add(canopyGroup);
    canopyGroup.traverse((ch) => {
      if (ch instanceof THREE.Mesh) allMeshes.push(ch);
    });
    canopy.slideGroups.push({ group: g, restPos: new THREE.Vector3(0, 0, 0), travelZ: -0.52 });
  }

  // ---------------------------------------------------------------------------
  // 6. WRAP IN PHYSICS RIG PARENT & CONVERGE EXACT FLUSH TIRE GROUND CONTACT (y=0)
  // ---------------------------------------------------------------------------
  const physicsRoot = new THREE.Group();
  physicsRoot.add(modelRoot);

  // Apply stationary oleo compression (0.18 main / 0.16 tail) and refine pitch/height via ACTUAL rotated tire AABB bounds!
  const leftTireMeshes = leftGear
    ? entries
        .filter(
          (e) =>
            e.lowerName === 'wheell' ||
            e.lowerName === 'roueg' ||
            e.lowerName === 'mainwheelleft' ||
            (id === 'hurricane' && e.lowerName === 'tyre' && e.center.x > 0.3)
        )
        .map((e) => e.mesh)
    : [];
  const rightTireMeshes = rightGear
    ? entries
        .filter(
          (e) =>
            e.lowerName === 'wheelr' ||
            e.lowerName === 'roued' ||
            e.lowerName === 'mainwheelright' ||
            (id === 'hurricane' && e.lowerName === 'tyre' && e.center.x < -0.3)
        )
        .map((e) => e.mesh)
    : [];
  const tailTireMeshes = tailGear
    ? entries
        .filter(
          (e) =>
            e.lowerName === 'tailwheel' ||
            e.lowerName === 'rouea' ||
            (id === 'hurricane' && e.lowerName === 'tyre' && e.center.z < -2.0)
        )
        .map((e) => e.mesh)
    : [];

  const applyRestingOleo = () => {
    gears.forEach((gear) => {
      const comp01 = gear.side === 'tail' ? 0.16 : 0.18;
      const stroke = comp01 * spec.strutStrokeUnits;
      if (gear.retractAxis === 'z' && gear.deployedRetractAngleZ !== 0) {
        gear.oleoGroup.position.set(
          stroke * Math.sin(gear.deployedRetractAngleZ),
          stroke * Math.cos(gear.deployedRetractAngleZ),
          0
        );
      } else {
        gear.oleoGroup.position.set(0, stroke, 0);
      }
    });
  };
  applyRestingOleo();

  const measureTireListMinY = (meshes: THREE.Mesh[]) => {
    let minY = Infinity;
    meshes.forEach((m) => {
      const posAttr = m.geometry.getAttribute('position');
      if (!posAttr) {
        _tmpBox.setFromObject(m);
        if (Number.isFinite(_tmpBox.min.y)) minY = Math.min(minY, _tmpBox.min.y);
        return;
      }
      for (let i = 0; i < posAttr.count; i++) {
        _tmpVec.fromBufferAttribute(posAttr, i).applyMatrix4(m.matrixWorld);
        if (_tmpVec.y < minY) minY = _tmpVec.y;
      }
    });
    return minY;
  };

  if (leftTireMeshes.length || rightTireMeshes.length) {
    for (let pass = 0; pass < 3; pass++) {
      modelRoot.rotation.set(restPitchRad, 0, 0);
      modelRoot.position.set(0, restHeightY, 0);
      physicsRoot.updateMatrixWorld(true);

      const mainMin = Math.min(
        leftTireMeshes.length ? measureTireListMinY(leftTireMeshes) : Infinity,
        rightTireMeshes.length ? measureTireListMinY(rightTireMeshes) : Infinity
      );
      const tailMin = tailTireMeshes.length ? measureTireListMinY(tailTireMeshes) : mainMin;
      if (Number.isFinite(mainMin) && Number.isFinite(tailMin)) {
        const pitchErr = mainMin - tailMin;
        const wheelBase = Math.max(2.0, mainWheelContactZ - tailWheelContactZ);
        restPitchRad = THREE.MathUtils.clamp(
          restPitchRad + Math.atan2(pitchErr, wheelBase),
          -0.34,
          -0.04
        );
        restHeightY -= (mainMin + tailMin) * 0.5;
      }
    }
    // Final vertical shift so lowest wheel sits flush at y = +0.002m above concrete (zero sinking!)
    modelRoot.rotation.set(restPitchRad, 0, 0);
    modelRoot.position.set(0, restHeightY, 0);
    physicsRoot.updateMatrixWorld(true);
    const finalLowestTire = Math.min(
      leftTireMeshes.length ? measureTireListMinY(leftTireMeshes) : Infinity,
      rightTireMeshes.length ? measureTireListMinY(rightTireMeshes) : Infinity,
      tailTireMeshes.length ? measureTireListMinY(tailTireMeshes) : Infinity
    );
    if (Number.isFinite(finalLowestTire)) {
      restHeightY += 0.002 - finalLowestTire;
    }
  }

  modelRoot.rotation.x = restPitchRad;
  modelRoot.position.y = restHeightY;
  physicsRoot.updateMatrixWorld(true);

  // Resolve Component Explorer anchors that ride WITH their parent mesh dynamically!
  const componentMap: Record<string, ComponentGeometryData> = {};
  const postEntries = allMeshes.map((mesh) => {
    const box = new THREE.Box3().setFromObject(mesh);
    const center = new THREE.Vector3();
    box.getCenter(center);
    return {
      mesh,
      lowerName: (mesh.name || '').toLowerCase(),
      box,
      center,
    };
  });

  equipment.components.forEach((comp: WwiiEquipmentComponent) => {
    const keywords = (comp.meshKeywords || []).map((k) => k.toLowerCase());
    const matched = keywords.length
      ? postEntries.filter((e) => keywords.some((kw) => e.lowerName.includes(kw)))
      : [];

    if (matched.length === 0) {
      const anchorObj = new THREE.Object3D();
      anchorObj.position.set(
        comp.anchor3D[0] * 1.15,
        comp.anchor3D[1] * 1.15 + restHeightY,
        comp.anchor3D[2] * 1.15
      );
      physicsRoot.add(anchorObj);
      componentMap[comp.id] = {
        meshes: [],
        anchorObj,
        focusRadius: 1.25,
      };
      return;
    }

    matched.forEach((m) => {
      if (!m.mesh.userData.componentId) m.mesh.userData.componentId = comp.id;
    });

    const positiveCluster = matched.filter((m) => m.center.x > 0.25);
    const anchorSource =
      Math.abs(comp.anchor3D[0]) > 0.35 && positiveCluster.length > 0 ? positiveCluster : matched;

    const clusterBox = new THREE.Box3();
    anchorSource.forEach((m) => clusterBox.union(m.box));
    const centerWorld = new THREE.Vector3();
    clusterBox.getCenter(centerWorld);
    const size = new THREE.Vector3();
    clusterBox.getSize(size);
    centerWorld.y += Math.min(size.y * 0.22, 0.16);

    const anchorObj = new THREE.Object3D();
    physicsRoot.worldToLocal(centerWorld);
    anchorObj.position.copy(centerWorld);
    physicsRoot.add(anchorObj);

    componentMap[comp.id] = {
      meshes: matched.map((m) => m.mesh),
      anchorObj,
      focusRadius: Math.max(size.length() * 0.52, 0.95),
    };
  });

  // ---------------------------------------------------------------------------
  // 7. ZERO-GC RUNTIME VISUAL STATE, LIVERIES, WIREFRAME & GROUND CONTACT AUDIT
  // ---------------------------------------------------------------------------
  let inspectionLiftY = 0;
  const liveryCache: Partial<Record<SpitfireLiveryId, THREE.CanvasTexture>> = {};

  const setPaintScheme = (schemeId: string) => {
    if (id === 'p51-mustang' && mustangLiveryUniform) {
      mustangLiveryUniform.value = liveryIdToIndex(schemeId);
      updateMustangSpinnerLivery?.(schemeId);
      return;
    }
    if (id === 'bf109' && bf109LiveryUniform) {
      bf109LiveryUniform.value = bf109LiveryIdToIndex(schemeId);
      return;
    }
    if (id === 'a6m-zero' && a6mZeroLiveryUniform) {
      a6mZeroLiveryUniform.value = a6mZeroLiveryIdToIndex(schemeId);
      return;
    }
    if (id === 'avro-lancaster' && lancasterLiveryUniform) {
      lancasterLiveryUniform.value = lancasterLiveryIdToIndex(schemeId);
      return;
    }
    if (id === 'ju87-stuka' && ju87LiveryUniform) {
      ju87LiveryUniform.value = ju87LiveryIdToIndex(schemeId);
      return;
    }
    if (id === 'fw190' && fw190LiveryUniform) {
      fw190LiveryUniform.value = fw190LiveryIdToIndex(schemeId);
      return;
    }
    if (id === 'hurricane' && hurricaneLiveryUniform) {
      hurricaneLiveryUniform.value = hurricaneLiveryIdToIndex(schemeId);
      if (hurricaneVokesFilterGroup) {
        hurricaneVokesFilterGroup.visible = schemeId === 'daf-trop-1941';
      }
      return;
    }
    if (id === 'ki43-hayabusa' && ki43LiveryUniform) {
      ki43LiveryUniform.value = ki43LiveryIdToIndex(schemeId);
      return;
    }
    if (id !== 'spitfire' || !origSpitfireSkinTex || tuneCtx.spitfireSkinMaterials.length === 0) return;
    const validId: SpitfireLiveryId =
      schemeId === 'normandy-stripes' || schemeId === 'med-sand' ? schemeId : 'bob-tls';
    if (!liveryCache[validId]) {
      const built = buildSpitfireLiveryTexture(origSpitfireSkinTex, validId);
      if (built) {
        liveryCache[validId] = built;
        disposableTex.push(built);
      }
    }
    const targetTex = liveryCache[validId];
    if (!targetTex) return;
    tuneCtx.spitfireSkinMaterials.forEach((mat) => {
      mat.map = targetTex;
      mat.needsUpdate = true;
    });
  };

  const setWireframeMode = (enabled: boolean) => {
    allMeshes.forEach((m) => {
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      mats.forEach((mat) => {
        if (mat instanceof THREE.MeshStandardMaterial) {
          mat.wireframe = enabled;
          mat.needsUpdate = true;
        }
      });
    });
  };

  const setInspectionLift = (liftY: number) => {
    inspectionLiftY = Math.max(0, liftY);
  };

  const applyVisualState = (state: AircraftSimVisualState) => {
    physicsRoot.position.set(
      state.position.x,
      state.position.y + inspectionLiftY,
      state.position.z
    );
    physicsRoot.quaternion.copy(state.quaternion);

    // Subtle airframe micro-tremor from piston engine idle/run-up vibration
    const vibX =
      state.engineShakeAmp > 0.0001
        ? Math.sin(state.timeSec * 46.0) * state.engineShakeAmp * 0.0035
        : 0;
    const vibY =
      state.engineShakeAmp > 0.0001
        ? Math.cos(state.timeSec * 61.0) * state.engineShakeAmp * 0.0042
        : 0;
    modelRoot.position.set(vibX, restHeightY + vibY, 0);
    modelRoot.rotation.set(restPitchRad, 0, state.engineShakeAmp * Math.sin(state.timeSec * 39) * 0.004);

    // Main propellers + RPM-driven motion blur disc
    for (let i = 0; i < propellers.length; i++) {
      const prop = propellers[i];
      const ang = state.propAnglesRad[i] ?? state.propAnglesRad[0] ?? 0;
      const rpm = state.propRpms[i] ?? state.propRpms[0] ?? 0;
      prop.group.rotation.z = ang * prop.spinSign;

      const blur01 = THREE.MathUtils.clamp((rpm - 360) / 1350, 0, 1);
      const discMat = prop.blurDiscMesh.material as THREE.MeshBasicMaterial;
      if (blur01 > 0.02) {
        prop.blurDiscMesh.visible = true;
        discMat.opacity = blur01 * 0.72;
        prop.blurDiscMesh.rotation.z = -ang * prop.spinSign * 0.35;
      } else {
        prop.blurDiscMesh.visible = false;
        discMat.opacity = 0;
      }
    }

    // Stuka wing siren prop
    for (let i = 0; i < sirenProps.length; i++) {
      sirenProps[i].group.rotation.z = state.sirenAngleRad;
    }

    // Landing gear retract/extend, door cycle, wheel roll, oleo compression stroke
    const gDep = THREE.MathUtils.clamp(state.gearDeploy01, 0, 1);
    // Doors open slightly ahead of strut motion
    const doorT = THREE.MathUtils.clamp(gDep * 1.65, 0, 1);
    for (let i = 0; i < gears.length; i++) {
      const gear = gears[i];
      const ang = THREE.MathUtils.lerp(
        gear.foldedRetractAngleZ,
        gear.deployedRetractAngleZ,
        gDep
      );
      if (gear.retractAxis === 'z') gear.retractGroup.rotation.z = ang;
      else gear.retractGroup.rotation.x = ang;

      if (gear.doorGroup && gear.doorAxis) {
        const dAng = THREE.MathUtils.lerp(
          gear.doorClosedAngle ?? 0,
          gear.doorOpenAngle ?? 0,
          doorT
        );
        if (gear.doorAxis === 'z') gear.doorGroup.rotation.z = dAng;
        else gear.doorGroup.rotation.x = dAng;
      }

      const comp01 =
        gear.side === 'left'
          ? state.leftOleoCompress01
          : gear.side === 'right'
            ? state.rightOleoCompress01
            : state.tailOleoCompress01;
      const stroke = comp01 * spec.strutStrokeUnits * gDep;
      if (gear.retractAxis === 'z' && gear.deployedRetractAngleZ !== 0) {
        // Inverse-rotate world +Y stroke into retractGroup local frame so compression moves cleanly straight UP
        gear.oleoGroup.position.set(
          stroke * Math.sin(gear.deployedRetractAngleZ),
          stroke * Math.cos(gear.deployedRetractAngleZ),
          0
        );
      } else {
        gear.oleoGroup.position.set(0, stroke, 0);
      }

      const wAng =
        gear.side === 'left'
          ? state.leftWheelAngleRad
          : gear.side === 'right'
            ? state.rightWheelAngleRad
            : state.tailWheelAngleRad;
      if (gear.wheelSpinAxis === 'y') {
        gear.wheelGroup.rotation.y = wAng * gear.wheelSpinSign;
      } else {
        gear.wheelGroup.rotation.x = wAng * gear.wheelSpinSign;
      }
    }

    // Control surfaces
    for (let i = 0; i < controls.length; i++) {
      const c = controls[i];
      let val = 0;
      if (c.kind === 'aileronLeft') val = state.aileronAngleRad * c.sign;
      else if (c.kind === 'aileronRight') val = state.aileronAngleRad * c.sign;
      else if (c.kind === 'flap') val = state.flapAngleRad * c.sign;
      else if (c.kind === 'elevator') val = state.elevatorAngleRad * c.sign;
      else if (c.kind === 'rudder') val = state.rudderAngleRad * c.sign;
      else if (c.kind === 'diveBrake') val = state.diveBrake01 * 1.42;
      else if (c.kind === 'slat') {
        if (c.restPos) c.group.position.z = c.restPos.z + (state.flapAngleRad / 0.6) * 0.08;
        continue;
      }

      if (c.axis === 'x') c.group.rotation.x = val;
      else if (c.axis === 'y') c.group.rotation.y = val;
      else c.group.rotation.z = val;
    }

    // Canopy slide / hinge
    const cOpen = THREE.MathUtils.clamp(state.canopyOpen01, 0, 1);
    for (let i = 0; i < canopy.slideGroups.length; i++) {
      const sg = canopy.slideGroups[i];
      sg.group.position.z = sg.restPos.z + sg.travelZ * cOpen;
    }
    if (canopy.hingeGroup) {
      canopy.hingeGroup.group.rotation.z = canopy.hingeGroup.openAngleZ * cOpen;
    }
    if (canopy.doorGroup) {
      canopy.doorGroup.group.rotation.z = canopy.doorGroup.openAngleZ * cOpen;
    }
  };

  const getWorldWheelContacts = (
    outLeft: THREE.Vector3,
    outRight: THREE.Vector3,
    outTail: THREE.Vector3
  ) => {
    physicsRoot.updateMatrixWorld(true);
    const setFromGear = (gear: GearAssemblyRig | undefined, out: THREE.Vector3, fallbackX: number, fallbackZ: number) => {
      if (!gear) {
        out.set(fallbackX, 0, fallbackZ).applyMatrix4(physicsRoot.matrixWorld);
        out.y = Math.max(0, out.y);
        return;
      }
      gear.wheelGroup.getWorldPosition(_tmpVec);
      out.copy(_tmpVec);
      out.y = Math.max(0, _tmpVec.y - gear.wheelRadius);
    };
    setFromGear(leftGear, outLeft, wheelTrackHalfX, mainWheelContactZ);
    setFromGear(rightGear, outRight, -wheelTrackHalfX, mainWheelContactZ);
    setFromGear(tailGear, outTail, 0, tailWheelContactZ);
  };

  const getWorldPropHubs = (outHubs: THREE.Vector3[]) => {
    physicsRoot.updateMatrixWorld(true);
    for (let i = 0; i < propellers.length; i++) {
      if (!outHubs[i]) outHubs[i] = new THREE.Vector3();
      propellers[i].group.getWorldPosition(outHubs[i]);
    }
    outHubs.length = propellers.length;
  };

  const getCoreColliderBox = (targetBox: THREE.Box3) => {
    physicsRoot.updateMatrixWorld(true);
    _tmpBox.setFromObject(modelRoot);
    targetBox.copy(_tmpBox);
    const center = _tmpBox.getCenter(_tmpVec);
    _tmpBox.getSize(_tmpSize);
    targetBox.min.x = center.x - _tmpSize.x * 0.18;
    targetBox.max.x = center.x + _tmpSize.x * 0.18;
    targetBox.min.y = Math.max(0.25, _tmpBox.min.y + 0.2);
    targetBox.max.y = _tmpBox.min.y + Math.max(_tmpSize.y * 0.72, 0.9);
    targetBox.min.z = center.z - _tmpSize.z * 0.38;
    targetBox.max.z = center.z + _tmpSize.z * 0.38;
  };

  const getGroundAudit = (): SpitfireGroundAudit => {
    physicsRoot.updateMatrixWorld(true);
    const measureMeshMinY = (predicate: (name: string) => boolean, exactVertex = false) => {
      let minY = Infinity;
      allMeshes.forEach((m) => {
        if (!m.visible) return;
        const ln = (m.name || '').toLowerCase().replace(/\./g, '');
        if (predicate(ln)) {
          _tmpBox.setFromObject(m);
          if (!Number.isFinite(_tmpBox.min.y)) return;
          if (!exactVertex || _tmpBox.min.y > 0.15) {
            minY = Math.min(minY, _tmpBox.min.y);
            return;
          }
          const posAttr = m.geometry.getAttribute('position');
          if (!posAttr) {
            minY = Math.min(minY, _tmpBox.min.y);
            return;
          }
          for (let i = 0; i < posAttr.count; i++) {
            _tmpVec.fromBufferAttribute(posAttr, i).applyMatrix4(m.matrixWorld);
            if (_tmpVec.y < minY) minY = _tmpVec.y;
          }
        }
      });
      return minY === Infinity ? -999 : +minY.toFixed(4);
    };
    const leftWheelMinY = measureMeshMinY((n) => n === 'wheell' || n === 'roueg' || n === 'mainwheelleft', true);
    const rightWheelMinY = measureMeshMinY((n) => n === 'wheelr' || n === 'roued' || n === 'mainwheelright', true);
    const tailWheelMinY = measureMeshMinY((n) => n === 'tailwheel' || n === 'rouea', true);
    const propTipMinY = propellers.length
      ? +(Math.min(...propellers.map((p) => {
          p.group.getWorldPosition(_tmpVec);
          return _tmpVec.y - p.radius;
        }))).toFixed(4)
      : 0;
    const lowestNonWheelAirframeY = measureMeshMinY(
      (n) =>
        !n.includes('wheel') &&
        !n.includes('roue') &&
        !n.includes('gear') &&
        !n.includes('axe') &&
        !n.includes('prop') &&
        !n.includes('helice') &&
        !n.includes('strut') &&
        !n.includes('scissors') &&
        n !== '',
      true
    );
    const isGroundedValid =
      leftWheelMinY >= -0.015 &&
      rightWheelMinY >= -0.015 &&
      tailWheelMinY >= -0.015 &&
      leftWheelMinY <= 0.05 &&
      rightWheelMinY <= 0.05 &&
      tailWheelMinY <= 0.05 &&
      lowestNonWheelAirframeY > 0.04 &&
      propTipMinY > 0.25;
    return {
      restHeightY: +restHeightY.toFixed(4),
      restPitchDeg: +THREE.MathUtils.radToDeg(restPitchRad).toFixed(2),
      leftWheelMinY,
      rightWheelMinY,
      tailWheelMinY,
      lowestNonWheelAirframeY,
      propTipMinY,
      isGroundedValid,
    };
  };

  const dispose = () => {
    disposableGeo.forEach((g) => g.dispose());
    disposableMat.forEach((m) => m.dispose());
    disposableTex.forEach((t) => t.dispose());
  };

  return {
    physicsRoot,
    modelRoot,
    spec,
    restPitchRad,
    restHeightY,
    mainWheelContactZ,
    tailWheelContactZ,
    wheelTrackHalfX,
    mainWheelRadius,
    tailWheelRadius,
    propellers,
    sirenProps,
    gears,
    controls,
    canopy,
    componentMap,
    allMeshes,
    disposableResources: {
      geometries: disposableGeo,
      materials: disposableMat,
      textures: disposableTex,
    },
    applyVisualState,
    setPaintScheme,
    setWireframeMode,
    setInspectionLift,
    getGroundAudit,
    getWorldWheelContacts,
    getWorldPropHubs,
    getCoreColliderBox,
    dispose,
  };
}
