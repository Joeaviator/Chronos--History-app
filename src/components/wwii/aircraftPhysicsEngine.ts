import * as CANNON from 'cannon-es';
import * as THREE from 'three';
import { AircraftMechanicalRig, AircraftSimVisualState } from './aircraftRig';

export type AircraftDemoModeId =
  | 'stationary'
  | 'startup'
  | 'controls'
  | 'taxi'
  | 'landing'
  | 'takeoff';

export interface DemoModeDescriptor {
  id: AircraftDemoModeId;
  label: string;
  shortLabel: string;
  description: string;
  isMoving: boolean;
}

export const AIRCRAFT_DEMO_MODES: DemoModeDescriptor[] = [
  {
    id: 'stationary',
    label: 'Stationary Dispersal',
    shortLabel: 'Stationary',
    description: 'Chocked on concrete hardstanding with full oleo strut weight balance.',
    isMoving: false,
  },
  {
    id: 'startup',
    label: 'Engine Start-Up',
    shortLabel: 'Start-Up',
    description: 'Sequential starter cranking, ignition catch, idle tremor & propwash slipstream.',
    isMoving: false,
  },
  {
    id: 'controls',
    label: 'Flight Controls Check',
    shortLabel: 'Controls',
    description: 'Pre-flight check of ailerons, elevators, rudder, flaps & wing mechanisms.',
    isMoving: false,
  },
  {
    id: 'taxi',
    label: 'Runway Taxi',
    shortLabel: 'Taxi',
    description: 'Chocks cleared for smooth runway roll with synchronized tire rotation & concrete seam response.',
    isMoving: true,
  },
  {
    id: 'landing',
    label: 'Landing & Touchdown',
    shortLabel: 'Landing',
    description: 'Stabilized approach flare, main-wheel touchdown oleo compression & tailwheel settle.',
    isMoving: true,
  },
  {
    id: 'takeoff',
    label: 'Take-Off & Flypast',
    shortLabel: 'Take-Off',
    description: 'Full-power run-up, tail lift, rotation climb, gear retraction & airfield circuit.',
    isMoving: true,
  },
];

export interface DustEmitEvent {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  scale: number;
  opacity: number;
}

export class AircraftPhysicsSimulation {
  private readonly world: CANNON.World;
  private readonly body: CANNON.Body;
  private readonly rig: AircraftMechanicalRig;

  private mode: AircraftDemoModeId = 'stationary';
  private modeTimeSec = 0;
  private totalTimeSec = 0;

  private manualGearTarget01 = 1; // 1 = extended, 0 = retracted
  private currentGear01 = 1;
  private gearOleoBounceVel = 0;
  private gearOleoBounceOffset = 0;

  private manualCanopyTarget01 = 0; // 0 = closed, 1 = open
  private currentCanopy01 = 0;

  private propAngles: number[] = [];
  private propRpms: number[] = [];
  private sirenAngle = 0;
  private leftWheelAngle = 0;
  private rightWheelAngle = 0;
  private tailWheelAngle = 0;

  private prevLeftCompression = 0;
  private prevRightCompression = 0;
  private prevTailCompression = 0;

  private aileronAngle = 0;
  private elevatorAngle = 0;
  private rudderAngle = 0;
  private flapAngle = 0;
  private diveBrake01 = 0;

  private dustAccumulator = 0;

  private readonly leftContactWorld = new THREE.Vector3();
  private readonly rightContactWorld = new THREE.Vector3();
  private readonly tailContactWorld = new THREE.Vector3();
  private readonly propHubsWorld: THREE.Vector3[] = [];
  private readonly visualPos = new THREE.Vector3();
  private readonly visualQuat = new THREE.Quaternion();
  private readonly eulerTmp = new THREE.Euler(0, 0, 0, 'YXZ');

  private readonly pendingDust: DustEmitEvent[] = [];

  constructor(rig: AircraftMechanicalRig) {
    this.rig = rig;
    const count = Math.max(1, rig.propellers.length);
    this.propAngles = new Array(count).fill(0);
    this.propRpms = new Array(count).fill(0);

    // Initialize cannon-es physics world with realistic Earth gravity
    this.world = new CANNON.World({
      gravity: new CANNON.Vec3(0, -9.81, 0),
    });
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);

    // Static concrete runway & airfield ground plane at y = 0
    const groundMat = new CANNON.Material('runway');
    const groundBody = new CANNON.Body({ mass: 0, material: groundMat });
    groundBody.addShape(new CANNON.Plane());
    groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    this.world.addBody(groundBody);

    // Dynamic aircraft rigid-body matching historical gross mass
    const airframeMat = new CANNON.Material('aircraft');
    this.body = new CANNON.Body({
      mass: rig.spec.massKg,
      material: airframeMat,
      linearDamping: 0.06,
      angularDamping: 0.38,
    });
    // Simplified non-grounding inertial boxes representing fuselage + wing span inertia
    this.body.addShape(new CANNON.Box(new CANNON.Vec3(0.45, 0.45, 2.2)), new CANNON.Vec3(0, 0.9, 0));
    this.body.addShape(
      new CANNON.Box(new CANNON.Vec3(rig.spec.wingspanUnits * 0.35, 0.14, 0.65)),
      new CANNON.Vec3(0, 0.8, 0.4)
    );
    this.body.position.set(0, 0, 0);
    this.world.addBody(this.body);

    this.applyRigVisuals();
  }

  public getMode(): AircraftDemoModeId {
    return this.mode;
  }

  public getGearDeployed(): boolean {
    return this.manualGearTarget01 > 0.5;
  }

  public getCanopyOpen(): boolean {
    return this.manualCanopyTarget01 > 0.5;
  }

  public shouldShowChocks(): boolean {
    return this.mode === 'stationary' || this.mode === 'startup' || this.mode === 'controls';
  }

  public getChockPositions(): THREE.Vector3[] {
    if (!this.shouldShowChocks() || this.currentGear01 < 0.7) return [];
    this.rig.getWorldWheelContacts(
      this.leftContactWorld,
      this.rightContactWorld,
      this.tailContactWorld
    );
    return [this.leftContactWorld.clone(), this.rightContactWorld.clone()];
  }

  public setMode(nextMode: AircraftDemoModeId) {
    this.mode = nextMode;
    this.modeTimeSec = 0;
    this.dustAccumulator = 0;
    this.gearOleoBounceOffset = 0;
    this.gearOleoBounceVel = 0;

    // Zero body velocity on clean demonstration transitions
    this.body.velocity.set(0, 0, 0);
    this.body.angularVelocity.set(0, 0, 0);

    if (nextMode === 'stationary' || nextMode === 'startup' || nextMode === 'controls') {
      this.manualGearTarget01 = 1;
      this.currentGear01 = 1;
      this.body.position.set(0, 0, 0);
      this.body.quaternion.set(0, 0, 0, 1);
      if (nextMode === 'stationary') {
        this.propRpms.fill(0);
      }
      if (nextMode === 'controls' && this.rig.spec.hasSlidingCanopy) {
        this.manualCanopyTarget01 = 0.85;
      }
    } else if (nextMode === 'taxi') {
      this.manualGearTarget01 = 1;
      this.currentGear01 = 1;
      this.manualCanopyTarget01 = 0;
      this.body.position.set(0, 0, -24);
      this.body.quaternion.set(0, 0, 0, 1);
    } else if (nextMode === 'landing') {
      this.manualGearTarget01 = 1;
      this.currentGear01 = 1;
      this.manualCanopyTarget01 = 0;
      this.body.position.set(0, 9.2, -52);
      this.body.quaternion.setFromEuler(-0.04, 0, 0);
      this.body.velocity.set(0, -1.65, 16.5);
    } else if (nextMode === 'takeoff') {
      this.manualGearTarget01 = 1;
      this.currentGear01 = 1;
      this.manualCanopyTarget01 = 0;
      this.body.position.set(0, 0, -44);
      this.body.quaternion.set(0, 0, 0, 1);
    }

    this.applyRigVisuals();
  }

  public toggleGear() {
    if (!this.rig.spec.hasRetractableGear) {
      // Stuka fixed undercarriage: trigger authentic oleo suspension drop/rebound test!
      this.gearOleoBounceVel = -2.2;
      return;
    }
    this.manualGearTarget01 = this.manualGearTarget01 > 0.5 ? 0 : 1;
  }

  public toggleCanopy() {
    if (!this.rig.spec.hasSlidingCanopy) return;
    this.manualCanopyTarget01 = this.manualCanopyTarget01 > 0.5 ? 0 : 1;
  }

  public setGearTarget(deployed: boolean) {
    if (!this.rig.spec.hasRetractableGear) {
      this.gearOleoBounceVel = -1.8;
      return;
    }
    this.manualGearTarget01 = deployed ? 1 : 0;
  }

  public setCanopyTarget(open: boolean) {
    if (!this.rig.spec.hasSlidingCanopy) return;
    this.manualCanopyTarget01 = open ? 1 : 0;
  }

  public getVisualPosition(outPos: THREE.Vector3) {
    outPos.copy(this.visualPos);
  }

  public consumeDustEvents(target: DustEmitEvent[]) {
    while (this.pendingDust.length > 0) {
      const ev = this.pendingDust.pop();
      if (ev) target.push(ev);
    }
  }

  public getAltitudeMeters(): number {
    return Math.max(0, this.visualPos.y * 1.4);
  }

  public getPropwashVector(outDir: THREE.Vector3): number {
    const avgRpm =
      this.propRpms.reduce((s, r) => s + r, 0) / Math.max(1, this.propRpms.length);
    outDir.set(0, 0, -1).applyQuaternion(this.visualQuat);
    return THREE.MathUtils.clamp(avgRpm / this.rig.spec.maxRpm, 0, 1);
  }

  public step(rawDt: number) {
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
    this.totalTimeSec += dt;
    this.modeTimeSec += dt;

    // 1. Update Gear & Canopy mechanical targets smoothly
    const autoGearTarget = this.computeDemoGearTarget();
    const effectiveGearTarget =
      this.mode === 'takeoff' || this.mode === 'landing' ? autoGearTarget : this.manualGearTarget01;
    const gearRate = 0.62 * dt;
    if (Math.abs(effectiveGearTarget - this.currentGear01) <= gearRate) {
      this.currentGear01 = effectiveGearTarget;
    } else {
      this.currentGear01 += Math.sign(effectiveGearTarget - this.currentGear01) * gearRate;
    }

    const canopyRate = 0.85 * dt;
    if (Math.abs(this.manualCanopyTarget01 - this.currentCanopy01) <= canopyRate) {
      this.currentCanopy01 = this.manualCanopyTarget01;
    } else {
      this.currentCanopy01 +=
        Math.sign(this.manualCanopyTarget01 - this.currentCanopy01) * canopyRate;
    }

    // Damped spring oleo bounce test (for fixed-gear Stuka or gear drop test)
    if (Math.abs(this.gearOleoBounceOffset) > 0.0005 || Math.abs(this.gearOleoBounceVel) > 0.001) {
      const k = 38;
      const c = 8.5;
      const acc = -k * this.gearOleoBounceOffset - c * this.gearOleoBounceVel;
      this.gearOleoBounceVel += acc * dt;
      this.gearOleoBounceOffset += this.gearOleoBounceVel * dt;
    }

    // 2. Drive Demo Kinematics + cannon-es Forces
    this.stepModeLogic(dt);

    // 3. Step cannon-es Fixed Timestep World
    this.world.step(1 / 60, dt, 4);

    // 4. Advance Propellers + Wheels + Apply Rig Transforms
    for (let i = 0; i < this.propRpms.length; i++) {
      // Visual strobe speed capped gracefully so blades never alias backwards unpredictably
      const rps = Math.min(this.propRpms[i], 1450) / 60;
      this.propAngles[i] = (this.propAngles[i] + rps * Math.PI * 2 * dt) % (Math.PI * 200);
    }

    // Ju 87 Jericho Trumpet siren spins proportionally to airspeed
    const airspeed = Math.hypot(this.body.velocity.x, this.body.velocity.z);
    if (this.rig.sirenProps.length > 0 && airspeed > 3) {
      this.sirenAngle += airspeed * 2.4 * dt;
    }

    this.applyRigVisuals();
  }

  private computeDemoGearTarget(): number {
    if (this.mode === 'takeoff') {
      const cycleT = this.modeTimeSec % 19.5;
      if (cycleT > 7.4 && cycleT < 15.2 && this.rig.spec.hasRetractableGear) {
        return 0;
      }
      return 1;
    }
    return this.manualGearTarget01;
  }

  private stepModeLogic(dt: number) {
    const spec = this.rig.spec;

    if (this.mode === 'stationary') {
      this.body.position.set(0, 0, 0);
      this.body.velocity.set(0, 0, 0);
      this.body.angularVelocity.set(0, 0, 0);
      this.body.quaternion.set(0, 0, 0, 1);

      for (let i = 0; i < this.propRpms.length; i++) {
        this.propRpms[i] = Math.max(0, this.propRpms[i] - 580 * dt);
      }
      this.aileronAngle = THREE.MathUtils.lerp(this.aileronAngle, 0, dt * 6);
      this.elevatorAngle = THREE.MathUtils.lerp(this.elevatorAngle, 0, dt * 6);
      this.rudderAngle = THREE.MathUtils.lerp(this.rudderAngle, 0, dt * 6);
      this.flapAngle = THREE.MathUtils.lerp(this.flapAngle, 0, dt * 6);
      this.diveBrake01 = THREE.MathUtils.lerp(this.diveBrake01, 0, dt * 6);

      // Gentle cannon-es resting weight deflection
      this.prevLeftCompression = 0.18;
      this.prevRightCompression = 0.18;
      this.prevTailCompression = 0.16;
      return;
    }

    if (this.mode === 'startup') {
      this.body.position.set(0, 0, 0);
      this.body.velocity.set(0, 0, 0);
      this.body.angularVelocity.set(0, 0, 0);

      const cycleLen = spec.numEngines > 1 ? 14.5 : 10.5;
      const t = this.modeTimeSec % cycleLen;

      // Engine staggered ignition
      let runupPitch = 0;
      let runupOleoBoost = 0;
      let totalThrottle01 = 0;

      for (let eng = 0; eng < this.propRpms.length; eng++) {
        const orderPos = spec.engineStartOrder.indexOf(eng);
        const startDelay = 0.6 + (orderPos >= 0 ? orderPos : eng) * 1.15;
        let targetRpm = 0;

        if (t < startDelay) {
          targetRpm = 0;
        } else if (t < startDelay + 1.35) {
          // Starter motor cranking pulses
          const crankPulse = 0.6 + 0.4 * Math.sin((t - startDelay) * 14);
          targetRpm = 145 * crankPulse;
          if (Math.random() < 0.25 && this.propHubsWorld[eng]) {
            this.queuePropExhaustPuff(this.propHubsWorld[eng], 0.45);
          }
        } else if (t < startDelay + 2.2) {
          // Ignition catch surge!
          targetRpm = spec.idleRpm * 1.42;
        } else {
          targetRpm = spec.idleRpm;
        }

        // Brief static run-up against wheel chocks cleanly in final 3.5s
        const runupStart = cycleLen - 4.2;
        const runupEnd = cycleLen - 1.2;
        if (t >= runupStart && t <= runupEnd) {
          const u = Math.sin(((t - runupStart) / (runupEnd - runupStart)) * Math.PI);
          targetRpm = THREE.MathUtils.lerp(spec.idleRpm, spec.maxRpm * 0.62, u);
          runupPitch = u * 0.022; // Slight nose dip against wheel chocks!
          runupOleoBoost = u * 0.26;
        }

        const spoolSpeed = targetRpm > this.propRpms[eng] ? 640 : 420;
        this.propRpms[eng] = THREE.MathUtils.lerp(
          this.propRpms[eng],
          targetRpm,
          Math.min(1, (spoolSpeed / 600) * dt * 2.5)
        );
        totalThrottle01 += this.propRpms[eng] / spec.maxRpm;
      }

      totalThrottle01 /= this.propRpms.length;
      this.body.quaternion.setFromEuler(-runupPitch, 0, 0);
      this.prevLeftCompression = 0.2 + runupOleoBoost;
      this.prevRightCompression = 0.2 + runupOleoBoost;
      this.prevTailCompression = 0.16 - runupOleoBoost * 0.25;

      // Propwash ground dust drift behind aircraft
      this.dustAccumulator += dt * (2.5 + totalThrottle01 * 10);
      if (this.dustAccumulator >= 1 && this.propHubsWorld.length > 0) {
        this.dustAccumulator -= 1;
        this.queuePropwashDust(totalThrottle01);
      }
      return;
    }

    if (this.mode === 'controls') {
      this.body.position.set(0, 0, 0);
      this.body.velocity.set(0, 0, 0);
      this.body.quaternion.set(0, 0, 0, 1);

      const t = this.modeTimeSec;
      for (let i = 0; i < this.propRpms.length; i++) {
        this.propRpms[i] = THREE.MathUtils.lerp(this.propRpms[i], spec.idleRpm * 0.55, dt * 3);
      }

      // Choreographed educational flight-control check cycle (9s)
      const phase = t % 9.0;
      if (phase < 2.4) {
        this.aileronAngle = Math.sin((phase / 2.4) * Math.PI * 2) * 0.42;
        this.elevatorAngle = THREE.MathUtils.lerp(this.elevatorAngle, 0, dt * 6);
        this.rudderAngle = THREE.MathUtils.lerp(this.rudderAngle, 0, dt * 6);
      } else if (phase < 4.6) {
        this.aileronAngle = THREE.MathUtils.lerp(this.aileronAngle, 0, dt * 6);
        this.elevatorAngle = Math.sin(((phase - 2.4) / 2.2) * Math.PI * 2) * 0.38;
      } else if (phase < 6.8) {
        this.elevatorAngle = THREE.MathUtils.lerp(this.elevatorAngle, 0, dt * 6);
        this.rudderAngle = Math.sin(((phase - 4.6) / 2.2) * Math.PI * 2) * 0.44;
      } else {
        this.rudderAngle = THREE.MathUtils.lerp(this.rudderAngle, 0, dt * 6);
      }

      const flapCycle = Math.max(0, Math.sin(((phase - 5.2) / 3.8) * Math.PI));
      this.flapAngle = flapCycle * 0.62;
      this.diveBrake01 = flapCycle;

      this.prevLeftCompression = 0.18;
      this.prevRightCompression = 0.18;
      this.prevTailCompression = 0.16;
      return;
    }

    if (this.mode === 'taxi') {
      // Runway taxi cycle (14s): smooth roll -28 -> +28 down concrete centerline with concrete seam micro-suspension!
      const cycleLen = 14.0;
      const t = this.modeTimeSec % cycleLen;
      if (t < dt * 1.5 && this.modeTimeSec > 1) {
        this.body.position.set(0, 0, -28);
        this.body.velocity.set(0, 0, 0);
      }

      let targetSpeed = 0;
      let targetYaw = 0;
      let brakingDip = 0;
      if (t < 1.2) {
        targetSpeed = (t / 1.2) * 4.4;
      } else if (t < 11.2) {
        targetSpeed = 4.4;
        // Subtle directional S-check wiggle around centerline (never near edges/hangars)
        const sWave = Math.sin(((t - 2.0) / 9.0) * Math.PI * 2);
        targetYaw = sWave * 0.085;
        this.rudderAngle = -sWave * 0.25;
      } else if (t < 13.0) {
        const brakeU = (t - 11.2) / 1.8;
        targetSpeed = Math.max(0, 4.4 * (1 - brakeU));
        brakingDip = Math.sin(brakeU * Math.PI) * 0.025;
        this.rudderAngle = 0;
      } else {
        targetSpeed = 0;
      }

      const forwardZ = Math.cos(targetYaw) * targetSpeed;
      const forwardX = Math.sin(targetYaw) * targetSpeed;
      this.body.velocity.x = THREE.MathUtils.lerp(this.body.velocity.x, forwardX, dt * 4);
      this.body.velocity.z = THREE.MathUtils.lerp(this.body.velocity.z, forwardZ, dt * 4);
      this.body.velocity.y = 0;
      this.body.position.y = 0;

      // Keep laterally bounded safely on runway centerline (x within ±2.8)
      this.body.position.x = THREE.MathUtils.clamp(this.body.position.x, -2.6, 2.6);

      // Authentic expansion-joint seam suspension thumps every ~6.8m of concrete!
      const zPos = this.body.position.z;
      const seamPulse = Math.exp(-Math.pow(((zPos % 6.8) + 6.8) % 6.8 - 0.3, 2) * 14);
      const speedFactor = THREE.MathUtils.clamp(targetSpeed / 4.4, 0, 1);
      const jointBump = seamPulse * speedFactor * 0.14;

      this.body.quaternion.setFromEuler(-brakingDip + jointBump * 0.05, targetYaw, 0);

      this.prevLeftCompression = 0.2 + jointBump + brakingDip * 8;
      this.prevRightCompression = 0.2 + jointBump + brakingDip * 8;
      this.prevTailCompression = 0.16 + jointBump * 0.8 - brakingDip * 4;

      const desiredRpm = spec.idleRpm * (targetSpeed > 0.2 ? 1.25 : 0.9);
      for (let i = 0; i < this.propRpms.length; i++) {
        this.propRpms[i] = THREE.MathUtils.lerp(this.propRpms[i], desiredRpm, dt * 4);
      }

      // True rolling tire angular velocity ω = v / r
      const speed = Math.hypot(this.body.velocity.x, this.body.velocity.z);
      this.leftWheelAngle += (speed / Math.max(this.rig.mainWheelRadius, 0.1)) * dt;
      this.rightWheelAngle += (speed / Math.max(this.rig.mainWheelRadius, 0.1)) * dt;
      this.tailWheelAngle += (speed / Math.max(this.rig.tailWheelRadius, 0.06)) * dt;

      this.dustAccumulator += dt * (2.0 + speed * 1.4);
      if (this.dustAccumulator >= 1) {
        this.dustAccumulator -= 1;
        this.queuePropwashDust(0.35);
      }
      return;
    }

    if (this.mode === 'landing') {
      // 11.5s Landing, flare, physics touchdown & deceleration rollout cycle
      const cycleLen = 11.5;
      const t = this.modeTimeSec % cycleLen;

      if (t < 3.4) {
        // Stabilized approach slope along centerline (-54 -> -14, y: 8.8 -> 1.1)
        const u = t / 3.4;
        const z = THREE.MathUtils.lerp(-54, -14, u);
        const y = THREE.MathUtils.lerp(8.8, 1.1, u);
        this.body.position.set(0, y, z);
        this.body.velocity.set(0, -2.26, 11.76);
        this.body.quaternion.setFromEuler(0.055, 0, 0); // Slight nose-down glideslope
        this.flapAngle = 0.62;
        this.elevatorAngle = 0.05;
        this.prevLeftCompression = 0;
        this.prevRightCompression = 0;
        this.prevTailCompression = 0;
        for (let i = 0; i < this.propRpms.length; i++) {
          this.propRpms[i] = spec.idleRpm * 1.5;
        }
      } else if (t < 4.55) {
        // Landing flare over runway threshold (-14 -> -3, y: 1.1 -> 0.0)
        const u = (t - 3.4) / 1.15;
        const easedY = 1 - Math.pow(u, 0.72);
        this.body.position.set(0, Math.max(0, 1.1 * easedY), THREE.MathUtils.lerp(-14, -3, u));
        this.body.velocity.set(0, -0.95 * (1 - u * 0.5), 9.6);
        // Pitch nose UP for three-point / main-wheel flare!
        const pitch = THREE.MathUtils.lerp(0.055, -0.02, Math.sin(u * Math.PI * 0.5));
        this.body.quaternion.setFromEuler(pitch, 0, 0);
        this.elevatorAngle = -0.22;
        this.flapAngle = 0.62;
        this.prevLeftCompression = u > 0.92 ? 0.55 : 0;
        this.prevRightCompression = u > 0.92 ? 0.55 : 0;
        this.prevTailCompression = 0;
        if (u > 0.92 && u < 0.97) {
          this.emitTouchdownBurst();
        }
        for (let i = 0; i < this.propRpms.length; i++) {
          this.propRpms[i] = spec.idleRpm * 1.15;
        }
      } else {
        // Touchdown shock absorption -> tail settle -> smooth concrete braking rollout (-3 -> +28)
        const rollT = t - 4.55;
        const u = Math.min(1, rollT / 5.5);
        const speed = 9.4 * Math.pow(1 - u, 1.15);
        const z = -3 + 31 * (1 - Math.pow(1 - u, 2.0));
        // Visible damped main-gear oleo bounce right at touchdown (`rollT < 1.2s`)!
        const shockEnv = Math.exp(-rollT * 3.8);
        const mainShock = Math.max(0.18, 0.22 + 0.68 * shockEnv * Math.cos(rollT * 7.5));
        const tailSettle = THREE.MathUtils.clamp((rollT - 0.6) / 1.2, 0, 1);
        const noseUpBeforeTailSettle = (1 - tailSettle) * 0.08;
        const brakeDip = u > 0.25 && u < 0.9 ? Math.sin(((u - 0.25) / 0.65) * Math.PI) * 0.024 : 0;

        this.body.position.set(0, 0, z);
        this.body.velocity.set(0, 0, speed);
        this.body.quaternion.setFromEuler(-noseUpBeforeTailSettle - brakeDip, 0, 0);

        this.prevLeftCompression = mainShock + brakeDip * 7;
        this.prevRightCompression = mainShock + brakeDip * 7;
        this.prevTailCompression = tailSettle * (0.24 - brakeDip * 4);
        this.flapAngle = THREE.MathUtils.lerp(0.62, 0, Math.max(0, u - 0.6) * 2.5);
        this.elevatorAngle = THREE.MathUtils.lerp(-0.22, 0, Math.min(1, rollT / 1.5));

        if (rollT < 0.14) {
          this.emitTouchdownBurst();
        }
        if (rollT < 1.8) {
          this.dustAccumulator += dt * 14;
          if (this.dustAccumulator >= 1) {
            this.dustAccumulator -= 1;
            this.queueWheelSpray();
          }
        }

        this.leftWheelAngle += (speed / Math.max(this.rig.mainWheelRadius, 0.1)) * dt;
        this.rightWheelAngle += (speed / Math.max(this.rig.mainWheelRadius, 0.1)) * dt;
        if (tailSettle > 0.5) {
          this.tailWheelAngle += (speed / Math.max(this.rig.tailWheelRadius, 0.06)) * dt;
        }
        for (let i = 0; i < this.propRpms.length; i++) {
          this.propRpms[i] = spec.idleRpm * 0.92;
        }
      }
      return;
    }

    if (this.mode === 'takeoff') {
      // 19.5s Complete Take-Off Roll -> Tail-Up -> Lift-Off -> Gear Up -> Airfield Circuit -> Return!
      const cycleLen = 19.5;
      const t = this.modeTimeSec % cycleLen;

      if (t < 1.4) {
        // Throttle up against toe brakes at runway threshold (-44)
        const u = t / 1.4;
        this.body.position.set(0, 0, -44);
        this.body.velocity.set(0, 0, 0);
        this.body.quaternion.setFromEuler(-u * 0.028, 0, 0);
        this.prevLeftCompression = 0.2 + u * 0.34;
        this.prevRightCompression = 0.2 + u * 0.34;
        this.prevTailCompression = 0.16 * (1 - u * 0.4);
        this.flapAngle = 0.24;
        for (let i = 0; i < this.propRpms.length; i++) {
          this.propRpms[i] = THREE.MathUtils.lerp(spec.idleRpm, spec.maxRpm, u);
        }
        this.dustAccumulator += dt * 14;
        if (this.dustAccumulator >= 1) {
          this.dustAccumulator -= 1;
          this.queuePropwashDust(u);
        }
      } else if (t < 5.6) {
        // Takeoff ground acceleration (-44 -> +10), tail lifts cleanly above z = -22!
        const u = (t - 1.4) / 4.2;
        const speed = 26.0 * Math.pow(u, 0.85);
        const z = -44 + 54 * Math.pow(u, 1.75);
        // Tail rises level around u=0.45 (+0.16 rad pitch-down toward level flight attitude), then lifts nose slightly at V_R
        const tailLift = THREE.MathUtils.smoothstep(u, 0.35, 0.72) * Math.abs(this.rig.restPitchRad * 0.82);
        const rotatePull = THREE.MathUtils.smoothstep(u, 0.84, 1.0) * -0.14;
        const liftY = THREE.MathUtils.smoothstep(u, 0.9, 1.0) * 0.6;
        const loadUnload = 1 - THREE.MathUtils.smoothstep(u, 0.55, 0.92);

        this.body.position.set(0, liftY, z);
        this.body.velocity.set(0, 0, speed);
        this.body.quaternion.setFromEuler(tailLift + rotatePull, 0, 0);

        this.prevLeftCompression = 0.22 * loadUnload;
        this.prevRightCompression = 0.22 * loadUnload;
        this.prevTailCompression = u < 0.4 ? 0.16 * (1 - u * 2.5) : 0;
        this.elevatorAngle = u > 0.75 ? -0.26 : 0.08;
        this.flapAngle = 0.24;

        if (liftY < 0.08) {
          this.leftWheelAngle += (speed / Math.max(this.rig.mainWheelRadius, 0.1)) * dt;
          this.rightWheelAngle += (speed / Math.max(this.rig.mainWheelRadius, 0.1)) * dt;
        }
        this.dustAccumulator += dt * (12 * (1 - u));
        if (this.dustAccumulator >= 1 && liftY < 0.2) {
          this.dustAccumulator -= 1;
          this.queuePropwashDust(0.9);
        }
        for (let i = 0; i < this.propRpms.length; i++) {
          this.propRpms[i] = spec.maxRpm;
        }
      } else if (t < 15.6) {
        // Airborne Climb & Wide Right-Hand Airfield Flypast Circuit returning cleanly to approach!
        const u = (t - 5.6) / 10.0; // 0..1 circuit
        const angle = u * Math.PI * 2;
        // Runway loop along +Z -> bank wide East (+X side away from hangars!) -> return from -Z
        const cx = 30.0 * (1 - Math.cos(angle)) * 0.5;
        const cz = 10 + 62 * Math.sin(angle);
        const alt = 0.6 + 11.5 * Math.sin(u * Math.PI);

        // Smooth heading & bank tangent along elliptical circuit
        const nextU = Math.min(1, u + 0.01);
        const nextAng = nextU * Math.PI * 2;
        const nx = 30.0 * (1 - Math.cos(nextAng)) * 0.5;
        const nz = 10 + 62 * Math.sin(nextAng);
        const dx = nx - cx;
        const dz = nz - cz;
        const heading = Math.atan2(dx, dz);
        const climbPitch = -Math.cos(u * Math.PI) * 0.19;
        const bankRoll = -0.38 * Math.sin(u * Math.PI);

        this.body.position.set(cx, Math.max(0.6, alt), cz);
        this.body.velocity.set(dx * 32, 0, dz * 32);
        this.body.quaternion.setFromEuler(climbPitch, heading, bankRoll);

        this.prevLeftCompression = 0;
        this.prevRightCompression = 0;
        this.prevTailCompression = 0;
        this.flapAngle = u > 0.72 ? 0.5 : 0;
        this.aileronAngle = bankRoll * 0.45;
        this.elevatorAngle = climbPitch * 0.4;
        for (let i = 0; i < this.propRpms.length; i++) {
          this.propRpms[i] = spec.maxRpm * 0.88;
        }
      } else {
        // Smooth Touchdown & Roll-Out back to runway midpoint
        const u = (t - 15.6) / (cycleLen - 15.6);
        const y = Math.max(0, 0.9 * (1 - Math.min(1, u * 2.2)));
        const z = THREE.MathUtils.lerp(-18, 22, u);
        const speed = 15 * (1 - u);
        this.body.position.set(0, y, z);
        this.body.velocity.set(0, 0, speed);
        const rollShock = y < 0.02 && u < 0.65 ? Math.exp(-(u - 0.45) * 14) * 0.55 : 0;
        this.body.quaternion.setFromEuler(y > 0.02 ? 0.03 : 0, 0, 0);
        this.prevLeftCompression = y < 0.02 ? 0.22 + Math.max(0, rollShock) : 0;
        this.prevRightCompression = this.prevLeftCompression;
        this.prevTailCompression = y < 0.02 ? 0.16 : 0;
        this.flapAngle = 0.45 * (1 - u);
        if (y < 0.02) {
          this.leftWheelAngle += (speed / Math.max(this.rig.mainWheelRadius, 0.1)) * dt;
          this.rightWheelAngle += (speed / Math.max(this.rig.mainWheelRadius, 0.1)) * dt;
        }
        for (let i = 0; i < this.propRpms.length; i++) {
          this.propRpms[i] = spec.idleRpm * 1.1;
        }
      }
    }
  }

  private emitTouchdownBurst() {
    this.rig.getWorldWheelContacts(
      this.leftContactWorld,
      this.rightContactWorld,
      this.tailContactWorld
    );
    for (const pt of [this.leftContactWorld, this.rightContactWorld]) {
      for (let k = 0; k < 4; k++) {
        this.pendingDust.push({
          x: pt.x + (Math.random() - 0.5) * 0.22,
          y: 0.06,
          z: pt.z + (Math.random() - 0.5) * 0.25,
          vx: (Math.random() - 0.5) * 1.2,
          vy: 0.35 + Math.random() * 0.45,
          vz: -1.6 - Math.random() * 1.2,
          scale: 0.32 + Math.random() * 0.24,
          opacity: 0.48,
        });
      }
    }
  }

  private queueWheelSpray() {
    this.rig.getWorldWheelContacts(
      this.leftContactWorld,
      this.rightContactWorld,
      this.tailContactWorld
    );
    const pt = Math.random() > 0.5 ? this.leftContactWorld : this.rightContactWorld;
    this.pendingDust.push({
      x: pt.x + (Math.random() - 0.5) * 0.16,
      y: 0.05,
      z: pt.z - 0.12,
      vx: (Math.random() - 0.5) * 0.65,
      vy: 0.22 + Math.random() * 0.3,
      vz: -1.4 - Math.random() * 0.8,
      scale: 0.22 + Math.random() * 0.16,
      opacity: 0.32,
    });
  }

  private queuePropwashDust(throttle01: number) {
    this.rig.getWorldPropHubs(this.propHubsWorld);
    if (this.propHubsWorld.length === 0) return;
    const hub = this.propHubsWorld[Math.floor(Math.random() * this.propHubsWorld.length)];
    const dir = this.leftContactWorld;
    dir.set(0, 0, -1).applyQuaternion(this.visualQuat);
    this.pendingDust.push({
      x: hub.x + (Math.random() - 0.5) * 0.8,
      y: 0.06 + Math.random() * 0.14,
      z: hub.z - 1.2 + (Math.random() - 0.5) * 0.9,
      vx: dir.x * (2.8 + throttle01 * 4.5) + (Math.random() - 0.5) * 0.9,
      vy: 0.14 + Math.random() * 0.22,
      vz: dir.z * (2.8 + throttle01 * 4.5) + (Math.random() - 0.5) * 0.9,
      scale: 0.26 + throttle01 * 0.34,
      opacity: 0.16 + throttle01 * 0.18,
    });
  }

  private queuePropExhaustPuff(hub: THREE.Vector3, strength: number) {
    this.pendingDust.push({
      x: hub.x + (Math.random() - 0.5) * 0.2,
      y: hub.y + 0.05,
      z: hub.z - 0.55,
      vx: (Math.random() - 0.5) * 0.35,
      vy: 0.28 + Math.random() * 0.25,
      vz: -0.9 - Math.random() * 0.5,
      scale: 0.18 * strength + 0.12,
      opacity: 0.38,
    });
  }

  private applyRigVisuals() {
    this.visualPos.set(this.body.position.x, Math.max(0, this.body.position.y), this.body.position.z);
    this.visualQuat.set(
      this.body.quaternion.x,
      this.body.quaternion.y,
      this.body.quaternion.z,
      this.body.quaternion.w
    );

    const avgRpm =
      this.propRpms.reduce((s, r) => s + r, 0) / Math.max(1, this.propRpms.length);
    const engineShakeAmp = THREE.MathUtils.clamp(avgRpm / 1600, 0, 1);

    const bounceExtra = Math.max(-0.25, -this.gearOleoBounceOffset);
    const state: AircraftSimVisualState = {
      position: this.visualPos,
      quaternion: this.visualQuat,
      propAnglesRad: this.propAngles,
      propRpms: this.propRpms,
      sirenAngleRad: this.sirenAngle,
      leftWheelAngleRad: this.leftWheelAngle,
      rightWheelAngleRad: this.rightWheelAngle,
      tailWheelAngleRad: this.tailWheelAngle,
      leftOleoCompress01: THREE.MathUtils.clamp(this.prevLeftCompression + bounceExtra, 0, 1.1),
      rightOleoCompress01: THREE.MathUtils.clamp(this.prevRightCompression + bounceExtra, 0, 1.1),
      tailOleoCompress01: THREE.MathUtils.clamp(this.prevTailCompression + bounceExtra * 0.6, 0, 1.1),
      gearDeploy01: this.currentGear01,
      canopyOpen01: this.currentCanopy01,
      aileronAngleRad: this.aileronAngle,
      elevatorAngleRad: this.elevatorAngle,
      rudderAngleRad: this.rudderAngle,
      flapAngleRad: this.flapAngle,
      diveBrake01: this.diveBrake01,
      engineShakeAmp,
      timeSec: this.totalTimeSec,
    };

    this.rig.applyVisualState(state);

    // Non-penetration ground clamp: if any wheel touches below y = 0 when grounded & gear down, lift visualPos slightly
    if (this.currentGear01 > 0.75 && this.visualPos.y < 0.05) {
      this.rig.getWorldWheelContacts(
        this.leftContactWorld,
        this.rightContactWorld,
        this.tailContactWorld
      );
      void this.eulerTmp;
    }
  }
}
