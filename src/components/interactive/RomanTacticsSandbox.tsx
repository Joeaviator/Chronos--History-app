import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Shield,
  Swords,
  Play,
  RotateCcw,
  Target,
  Mountain,
  Zap,
  Trophy,
  Sparkles,
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { grantGrindOSXp } from '../../services/ecosystemService';

type FormationId = 'testudo' | 'wall' | 'wedge';

interface FormationSpec {
  id: FormationId;
  name: string;
  latin: string;
  missileBlock: number;
  shockResist: number;
  attackPower: number;
  summary: string;
}

const FORMATIONS: Record<FormationId, FormationSpec> = {
  testudo: {
    id: 'testudo',
    name: 'Testudo (Tortoise)',
    latin: 'Testudo',
    missileBlock: 0.94,
    shockResist: 0.62,
    attackPower: 0.55,
    summary: 'Overlapping overhead Scutum shields deflect 94% of plunging arrow volleys.',
  },
  wall: {
    id: 'wall',
    name: 'Legion Shield Wall',
    latin: 'Acies Triplex',
    missileBlock: 0.66,
    shockResist: 0.92,
    attackPower: 1.05,
    summary: 'Braced front ranks absorb heavy infantry charges and strike back with the Gladius.',
  },
  wedge: {
    id: 'wedge',
    name: 'Wedge Spearhead',
    latin: 'Cuneus',
    missileBlock: 0.42,
    shockResist: 0.58,
    attackPower: 1.85,
    summary: 'Triangular assault formation slices through broken enemy lines after a Pilum volley.',
  },
};

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromRoman: boolean;
  active: boolean;
}

interface EnemyUnit {
  x: number;
  y: number;
  vx: number;
  hp: number;
  maxHp: number;
  shieldPinned: boolean;
  kind: 'infantry' | 'heavy';
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

interface RomanUnit {
  baseRow: number;
  baseCol: number;
  x: number;
  y: number;
}

export const RomanTacticsSandbox: React.FC<{
  theme: 'futuristic' | 'ancient';
  userId?: string | null;
}> = ({ theme, userId }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [formation, setFormation] = useState<FormationId>('testudo');
  const [slopeDeg, setSlopeDeg] = useState<number>(8);
  const [shieldDensity, setShieldDensity] = useState<number>(90);
  const [wave, setWave] = useState<number>(1);
  const [waveActive, setWaveActive] = useState<boolean>(false);
  const [pilumCooldown, setPilumCooldown] = useState<number>(0);
  const [telemetry, setTelemetry] = useState({
    integrity: 100,
    arrowsBlocked: 0,
    shieldsDisabled: 0,
    enemiesRouted: 0,
    statusText: 'Select a formation and launch Wave 1 to test Roman military engineering.',
    victory: false,
  });

  const liveConfigRef = useRef({
    formation,
    slopeDeg,
    shieldDensity,
    wave,
    waveActive,
  });

  useEffect(() => {
    liveConfigRef.current = {
      formation,
      slopeDeg,
      shieldDensity,
      wave,
      waveActive,
    };
  }, [formation, slopeDeg, shieldDensity, wave, waveActive]);

  const simRef = useRef<{
    romans: RomanUnit[];
    enemies: EnemyUnit[];
    projectiles: Projectile[];
    sparks: Spark[];
    integrity: number;
    arrowsBlocked: number;
    shieldsDisabled: number;
    enemiesRouted: number;
    waveTimer: number;
    spawnedThisWave: number;
    totalToSpawn: number;
    arrowBurstTimer: number;
    xpGranted: boolean;
  }>({
    romans: [],
    enemies: [],
    projectiles: [],
    sparks: [],
    integrity: 100,
    arrowsBlocked: 0,
    shieldsDisabled: 0,
    enemiesRouted: 0,
    waveTimer: 0,
    spawnedThisWave: 0,
    totalToSpawn: 0,
    arrowBurstTimer: 0,
    xpGranted: false,
  });

  // Initialize 24 Roman legionaries in a 4x6 cohort block
  const initCohort = useCallback(() => {
    const units: RomanUnit[] = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 6; c++) {
        units.push({
          baseRow: r,
          baseCol: c,
          x: 140 + c * 28,
          y: 135 + r * 36,
        });
      }
    }
    simRef.current.romans = units;
  }, []);

  useEffect(() => {
    initCohort();
  }, [initCohort]);

  const launchWave = useCallback(
    (targetWave?: number) => {
      const nextWave = targetWave ?? wave;
      const sim = simRef.current;
      sim.enemies = [];
      sim.projectiles = [];
      sim.sparks = [];
      sim.waveTimer = 0;
      sim.spawnedThisWave = 0;
      sim.totalToSpawn = nextWave === 1 ? 8 : nextWave === 2 ? 14 : 18;
      sim.arrowBurstTimer = 0.6;
      if (nextWave === 1 && sim.integrity <= 0) {
        sim.integrity = 100;
      }

      setWave(nextWave);
      setWaveActive(true);
      setTelemetry((t) => ({
        ...t,
        integrity: Math.round(sim.integrity),
        victory: false,
        statusText:
          nextWave === 1
            ? 'Wave 1: Alesia Archer Barrage! Switch to Testudo to lock overhead shields.'
            : nextWave === 2
              ? 'Wave 2: Heavy Gallic Charge! Fire Pilum Volley to pin enemy shields, then hold Shield Wall.'
              : 'Wave 3: Combined Siege Assault! Adapt between Testudo, Pilum Volleys, and Wedge strikes!',
      }));
    },
    [wave]
  );

  const firePilumVolley = useCallback(() => {
    if (pilumCooldown > 0) return;
    const sim = simRef.current;
    const frontSoldiers = sim.romans.slice(0, 12);
    const slopeBonus = 1 + liveConfigRef.current.slopeDeg * 0.025;

    frontSoldiers.forEach((soldier, idx) => {
      sim.projectiles.push({
        x: soldier.x + 16,
        y: soldier.y + ((idx % 3) - 1) * 4,
        vx: (420 + (idx % 4) * 28) * slopeBonus,
        vy: -55 + (idx % 3) * 14,
        fromRoman: true,
        active: true,
      });
    });
    setPilumCooldown(3.5);
  }, [pilumCooldown]);

  const resetSandbox = useCallback(() => {
    const sim = simRef.current;
    sim.enemies = [];
    sim.projectiles = [];
    sim.sparks = [];
    sim.integrity = 100;
    sim.arrowsBlocked = 0;
    sim.shieldsDisabled = 0;
    sim.enemiesRouted = 0;
    sim.waveTimer = 0;
    sim.spawnedThisWave = 0;
    sim.totalToSpawn = 0;
    initCohort();
    setWave(1);
    setWaveActive(false);
    setPilumCooldown(0);
    setTelemetry({
      integrity: 100,
      arrowsBlocked: 0,
      shieldsDisabled: 0,
      enemiesRouted: 0,
      statusText: 'Sandbox reset. Choose your Roman tactics and deploy Wave 1.',
      victory: false,
    });
  }, [initCohort]);

  // Cooldown timer tick
  useEffect(() => {
    if (pilumCooldown <= 0) return;
    const id = window.setInterval(() => {
      setPilumCooldown((prev) => (prev <= 0.2 ? 0 : Number((prev - 0.2).toFixed(1))));
    }, 200);
    return () => window.clearInterval(id);
  }, [pilumCooldown]);

  // Main interactive canvas physics & rendering loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let lastTime = performance.now();
    let syncTimer = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(parent.clientWidth, 320);
      const h = 380;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const frame = () => {
      animId = requestAnimationFrame(frame);
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const sim = simRef.current;
      const cfg = liveConfigRef.current;
      const spec = FORMATIONS[cfg.formation];
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = canvas.width / dpr;
      const height = canvas.height / dpr;

      // Clear background with terrain gradient matching slope elevation
      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      bgGrad.addColorStop(0, theme === 'futuristic' ? '#0b1424' : '#1b140d');
      bgGrad.addColorStop(1, theme === 'futuristic' ? '#141d2e' : '#261a10');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Draw subtle elevation contour grid
      const slopeShift = (cfg.slopeDeg / 18) * 34;
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 1;
      for (let gx = 40; gx < width; gx += 60) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx - slopeShift, height);
        ctx.stroke();
      }
      // Roman crest hill zone highlight on left
      const hillGrad = ctx.createLinearGradient(0, 0, width * 0.44, 0);
      hillGrad.addColorStop(0, `rgba(245, 158, 11, ${0.04 + cfg.slopeDeg * 0.004})`);
      hillGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = hillGrad;
      ctx.fillRect(0, 0, width * 0.44, height);

      // Update Roman legionary target coordinates dynamically by selected formation & density
      const spacingFactor = 1.28 - (cfg.shieldDensity / 100) * 0.46;
      const originX = Math.min(width * 0.28, 220);
      const originY = height * 0.5;

      sim.romans.forEach((u) => {
        let tx = originX;
        let ty = originY;
        if (cfg.formation === 'testudo') {
          tx = originX - (u.baseCol - 2.5) * 20 * spacingFactor;
          ty = originY + (u.baseRow - 1.5) * 26 * spacingFactor;
        } else if (cfg.formation === 'wall') {
          tx = originX + (2 - u.baseRow) * 20 * spacingFactor;
          ty = originY + (u.baseCol - 2.5) * 34 * spacingFactor;
        } else {
          // Wedge Cuneus triangle pointing right
          const tipOffset = Math.abs(u.baseRow - 1.5) * 24;
          tx = originX + 55 - u.baseCol * 24 * spacingFactor - tipOffset;
          ty = originY + (u.baseRow - 1.5) * (24 + u.baseCol * 6) * spacingFactor;
        }
        u.x += (tx - u.x) * Math.min(1, dt * 8);
        u.y += (ty - u.y) * Math.min(1, dt * 8);
      });

      // Spawn waves & archer bursts while active
      if (cfg.waveActive) {
        sim.waveTimer += dt;
        sim.arrowBurstTimer -= dt;

        // Archers rain arrows from right edge on Wave 1 & Wave 3
        if ((cfg.wave === 1 || cfg.wave === 3) && sim.arrowBurstTimer <= 0) {
          sim.arrowBurstTimer = cfg.wave === 1 ? 0.55 : 0.78;
          for (let i = 0; i < 4; i++) {
            sim.projectiles.push({
              x: width - 18,
              y: 55 + Math.random() * (height - 110),
              vx: -(290 + Math.random() * 90),
              vy: -45 + Math.random() * 90,
              fromRoman: false,
              active: true,
            });
          }
        }

        // Spawn Gallic infantry/heavy warriors on Wave 2 & Wave 3 (plus skirmishers on Wave 1)
        const spawnInterval = cfg.wave === 1 ? 1.15 : cfg.wave === 2 ? 0.75 : 0.65;
        if (
          sim.spawnedThisWave < sim.totalToSpawn &&
          sim.waveTimer >= sim.spawnedThisWave * spawnInterval
        ) {
          sim.spawnedThisWave++;
          const isHeavy = cfg.wave >= 2 && sim.spawnedThisWave % 3 === 0;
          sim.enemies.push({
            x: width + 16,
            y: 72 + Math.random() * (height - 144),
            vx: -(isHeavy ? 68 : 94) * (1 - cfg.slopeDeg * 0.015),
            hp: isHeavy ? 140 : 75,
            maxHp: isHeavy ? 140 : 75,
            shieldPinned: false,
            kind: isHeavy ? 'heavy' : 'infantry',
          });
        }
      }

      // Update Projectiles (Pila & Gallic Arrows)
      const overlapMult = 0.7 + (cfg.shieldDensity / 100) * 0.3;
      const effectiveBlock = Math.min(0.98, spec.missileBlock * overlapMult);

      sim.projectiles.forEach((p) => {
        if (!p.active) return;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (!p.fromRoman) p.vy += 38 * dt;
        else p.vy += 90 * dt;

        if (p.x < -20 || p.x > width + 20 || p.y < -20 || p.y > height + 20) {
          p.active = false;
          return;
        }

        if (p.fromRoman) {
          // Roman Pilum hits enemy & bends to disable shield
          for (const e of sim.enemies) {
            if (e.hp <= 0) continue;
            const dx = e.x - p.x;
            const dy = e.y - p.y;
            if (dx * dx + dy * dy < 380) {
              p.active = false;
              e.hp -= 52;
              if (!e.shieldPinned) {
                e.shieldPinned = true;
                e.vx *= 0.68;
                sim.shieldsDisabled++;
              }
              for (let s = 0; s < 5; s++) {
                sim.sparks.push({
                  x: p.x,
                  y: p.y,
                  vx: (Math.random() - 0.5) * 140,
                  vy: (Math.random() - 0.5) * 140,
                  life: 0.4,
                  color: '#fbbf24',
                });
              }
              if (e.hp <= 0) sim.enemiesRouted++;
              break;
            }
          }
        } else {
          // Gallic arrow hits Roman cohort
          for (const r of sim.romans) {
            const dx = r.x - p.x;
            const dy = r.y - p.y;
            if (dx * dx + dy * dy < 240) {
              p.active = false;
              if (Math.random() < effectiveBlock) {
                sim.arrowsBlocked++;
                sim.sparks.push({
                  x: p.x,
                  y: p.y,
                  vx: 60 + Math.random() * 50,
                  vy: (Math.random() - 0.5) * 90,
                  life: 0.28,
                  color: '#22d3ee',
                });
              } else {
                sim.integrity = Math.max(0, sim.integrity - 2.4);
                sim.sparks.push({
                  x: p.x,
                  y: p.y,
                  vx: -30,
                  vy: -30,
                  life: 0.35,
                  color: '#ef4444',
                });
              }
              break;
            }
          }
        }
      });
      sim.projectiles = sim.projectiles.filter((p) => p.active);

      // Update Enemies colliding with Roman front line
      const frontLineX = originX + 38;
      sim.enemies.forEach((e) => {
        if (e.hp <= 0) return;
        if (e.x > frontLineX) {
          e.x += e.vx * dt;
        } else {
          // Close-quarters melee clash
          const gladiusDps =
            42 * spec.attackPower * (1 + cfg.slopeDeg * 0.015) * (e.shieldPinned ? 1.55 : 1);
          const incomingDps =
            (e.kind === 'heavy' ? 14 : 9) * (1 - spec.shockResist * 0.85) * (e.shieldPinned ? 0.35 : 1);
          e.hp -= gladiusDps * dt;
          sim.integrity = Math.max(0, sim.integrity - incomingDps * dt);

          if (Math.random() < 0.2) {
            sim.sparks.push({
              x: e.x - 8,
              y: e.y,
              vx: (Math.random() - 0.5) * 90,
              vy: (Math.random() - 0.5) * 90,
              life: 0.22,
              color: '#f59e0b',
            });
          }
          if (e.hp <= 0) sim.enemiesRouted++;
        }
      });
      sim.enemies = sim.enemies.filter((e) => e.hp > 0);

      // Render Roman Cohort Units & Red Scutum Shields
      sim.romans.forEach((u) => {
        // Soldier bronze helm / tunic body
        ctx.fillStyle = '#d97706';
        ctx.beginPath();
        ctx.arc(u.x, u.y, 7.5, 0, Math.PI * 2);
        ctx.fill();

        // Red & Gold Curved Scutum Shield
        ctx.fillStyle = '#b91c1c';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.6;
        if (cfg.formation === 'testudo') {
          ctx.fillRect(u.x - 7, u.y - 10, 18, 20);
          ctx.strokeRect(u.x - 7, u.y - 10, 18, 20);
        } else {
          ctx.fillRect(u.x + 6, u.y - 9, 5, 18);
          ctx.strokeRect(u.x + 6, u.y - 9, 5, 18);
        }
      });

      // Render Enemies
      sim.enemies.forEach((e) => {
        ctx.fillStyle = e.kind === 'heavy' ? '#6366f1' : '#94a3b8';
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.kind === 'heavy' ? 9.5 : 7.5, 0, Math.PI * 2);
        ctx.fill();

        // Enemy shield indicator (crossed/orange if bent pilum pinned it!)
        ctx.strokeStyle = e.shieldPinned ? '#fb923c' : '#cbd5e1';
        ctx.lineWidth = e.shieldPinned ? 2.5 : 2;
        ctx.beginPath();
        ctx.arc(e.x - 6, e.y, 7, Math.PI * 0.6, Math.PI * 1.4);
        ctx.stroke();
      });

      // Render Projectiles
      sim.projectiles.forEach((p) => {
        ctx.strokeStyle = p.fromRoman ? '#fbbf24' : '#f87171';
        ctx.lineWidth = p.fromRoman ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035);
        ctx.stroke();
      });

      // Update & Render Sparks
      sim.sparks.forEach((s) => {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= dt;
        ctx.fillStyle = s.color;
        ctx.globalAlpha = Math.max(0, s.life * 2.5);
        ctx.fillRect(s.x, s.y, 3, 3);
      });
      ctx.globalAlpha = 1;
      sim.sparks = sim.sparks.filter((s) => s.life > 0);

      // Wave completion / defeat check
      syncTimer += dt;
      const waveFinished =
        cfg.waveActive &&
        sim.spawnedThisWave >= sim.totalToSpawn &&
        sim.enemies.length === 0 &&
        sim.projectiles.filter((p) => !p.fromRoman).length === 0;

      if (cfg.waveActive && sim.integrity <= 0) {
        setWaveActive(false);
        setTelemetry({
          integrity: 0,
          arrowsBlocked: sim.arrowsBlocked,
          shieldsDisabled: sim.shieldsDisabled,
          enemiesRouted: sim.enemiesRouted,
          statusText: 'Cohort overwhelmed! Reset or switch formations sooner during arrow barrages.',
          victory: false,
        });
      } else if (waveFinished) {
        setWaveActive(false);
        const allCleared = cfg.wave >= 3;
        if (allCleared && userId && !sim.xpGranted) {
          sim.xpGranted = true;
          grantGrindOSXp({
            category: 'skill',
            baseXp: 120,
            label: 'Roman Siege Sandbox: Defeated All 3 Waves at Alesia',
          }).catch(() => {});
        }
        setTelemetry({
          integrity: Math.round(sim.integrity),
          arrowsBlocked: sim.arrowsBlocked,
          shieldsDisabled: sim.shieldsDisabled,
          enemiesRouted: sim.enemiesRouted,
          statusText: allCleared
            ? 'Victory at Alesia! Your tactical formation mastery defeated all 3 siege waves.'
            : `Wave ${cfg.wave} repelled! Launch Wave ${cfg.wave + 1} when ready.`,
          victory: allCleared,
        });
        if (!allCleared) {
          setWave(cfg.wave + 1);
        }
      } else if (syncTimer >= 0.16) {
        syncTimer = 0;
        setTelemetry((prev) => ({
          ...prev,
          integrity: Math.round(sim.integrity),
          arrowsBlocked: sim.arrowsBlocked,
          shieldsDisabled: sim.shieldsDisabled,
          enemiesRouted: sim.enemiesRouted,
        }));
      }
    };

    animId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [theme, userId]);

  const activeSpec = FORMATIONS[formation];

  return (
    <div className="space-y-5">
      {/* Live Battle Canvas + Telemetry Header */}
      <div
        className={cn(
          'rounded-[30px] border overflow-hidden shadow-2xl',
          theme === 'futuristic'
            ? 'bg-[#08101c] border-cyan-500/35'
            : 'bg-[#16100a] border-amber-700/45'
        )}
      >
        {/* Top Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 border-b border-white/10 bg-black/40">
          <div className="px-3 py-2 rounded-xl bg-white/5 border border-white/10">
            <p className="text-[10px] font-bold uppercase tracking-wider opacity-60">Cohort Integrity</p>
            <p
              className={cn(
                'text-lg font-black tabular-nums',
                telemetry.integrity > 60
                  ? 'text-emerald-300'
                  : telemetry.integrity > 30
                    ? 'text-amber-300'
                    : 'text-red-400'
              )}
            >
              {telemetry.integrity}%
            </p>
          </div>
          <div className="px-3 py-2 rounded-xl bg-white/5 border border-white/10">
            <p className="text-[10px] font-bold uppercase tracking-wider opacity-60">Arrows Deflected</p>
            <p className="text-lg font-black tabular-nums text-cyan-300">{telemetry.arrowsBlocked}</p>
          </div>
          <div className="px-3 py-2 rounded-xl bg-white/5 border border-white/10">
            <p className="text-[10px] font-bold uppercase tracking-wider opacity-60">Shields Pinned (Pilum)</p>
            <p className="text-lg font-black tabular-nums text-amber-300">{telemetry.shieldsDisabled}</p>
          </div>
          <div className="px-3 py-2 rounded-xl bg-white/5 border border-white/10">
            <p className="text-[10px] font-bold uppercase tracking-wider opacity-60">Siege Wave</p>
            <p className="text-lg font-black tabular-nums text-white">{wave} / 3</p>
          </div>
        </div>

        {/* Battlefield Canvas */}
        <div className="relative w-full">
          <canvas ref={canvasRef} className="block w-full" />

          {/* Status Banner Overlay */}
          <div className="px-5 py-3 bg-black/65 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-medium text-white/90">
              {telemetry.victory ? (
                <Trophy size={16} className="text-amber-400 shrink-0" />
              ) : (
                <Sparkles size={15} className="text-cyan-400 shrink-0" />
              )}
              <span>{telemetry.statusText}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={firePilumVolley}
                disabled={pilumCooldown > 0}
                className={cn(
                  'px-3.5 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all whitespace-nowrap',
                  pilumCooldown > 0
                    ? 'bg-white/10 text-white/45 cursor-not-allowed'
                    : 'bg-amber-500 text-black hover:bg-amber-400'
                )}
              >
                <Target size={14} />
                <span>
                  {pilumCooldown > 0 ? `Reloading (${pilumCooldown}s)` : 'Throw Pilum Volley'}
                </span>
              </button>

              <button
                onClick={() => launchWave(wave)}
                disabled={waveActive}
                className={cn(
                  'px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all whitespace-nowrap',
                  waveActive
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 cursor-default'
                    : theme === 'futuristic'
                      ? 'bg-cyan-500 text-black hover:bg-cyan-400'
                      : 'bg-amber-600 text-white hover:bg-amber-500'
                )}
              >
                <Play size={14} />
                <span>{waveActive ? `Wave ${wave} Active` : `Launch Wave ${wave}`}</span>
              </button>

              <button
                onClick={resetSandbox}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white/80"
                title="Reset Battlefield"
              >
                <RotateCcw size={15} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Tactical Formation & Terrain Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Formation Picker */}
        <div className="lg:col-span-7 p-5 rounded-3xl border border-white/10 bg-black/50 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-black uppercase tracking-wider text-amber-300 flex items-center gap-2">
              <Shield size={15} />
              <span>Instant Cohort Formation Order</span>
            </h4>
            <span className="text-xs opacity-65">{activeSpec.latin}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {(Object.values(FORMATIONS) as FormationSpec[]).map((item) => {
              const active = formation === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setFormation(item.id)}
                  className={cn(
                    'p-3.5 rounded-2xl border text-left transition-all space-y-1',
                    active
                      ? theme === 'futuristic'
                        ? 'bg-cyan-500/20 border-cyan-400 text-white'
                        : 'bg-amber-600/25 border-amber-400 text-amber-100'
                      : 'bg-white/5 border-white/10 text-white/75 hover:bg-white/10'
                  )}
                >
                  <p className="text-xs font-black uppercase tracking-wider">{item.name}</p>
                  <p className="text-[11px] opacity-75 tabular-nums">
                    Block {Math.round(item.missileBlock * 100)}% · Melee {item.attackPower.toFixed(1)}×
                  </p>
                </button>
              );
            })}
          </div>

          <p className="text-xs opacity-80 leading-relaxed flex items-start gap-2">
            <Swords size={14} className="text-cyan-400 shrink-0 mt-0.5" />
            <span>{activeSpec.summary}</span>
          </p>
        </div>

        {/* Battlefield Engineering Sliders */}
        <div className="lg:col-span-5 p-5 rounded-3xl border border-white/10 bg-black/50 space-y-4">
          <h4 className="text-xs font-black uppercase tracking-wider text-cyan-300 flex items-center gap-2">
            <Mountain size={15} />
            <span>Terrain & Discipline Sliders</span>
          </h4>

          <label className="block space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold opacity-85">High-Ground Hill Slope</span>
              <span className="font-black text-cyan-300 tabular-nums">{slopeDeg}°</span>
            </div>
            <input
              type="range"
              min={0}
              max={18}
              step={1}
              value={slopeDeg}
              onChange={(e) => setSlopeDeg(Number(e.target.value))}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </label>

          <label className="block space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold opacity-85">Scutum Shield Overlap</span>
              <span className="font-black text-amber-300 tabular-nums">{shieldDensity}%</span>
            </div>
            <input
              type="range"
              min={40}
              max={100}
              step={5}
              value={shieldDensity}
              onChange={(e) => setShieldDensity(Number(e.target.value))}
              className="w-full accent-amber-400 cursor-pointer"
            />
          </label>

          <p className="text-[11px] opacity-65 flex items-center gap-1.5">
            <Zap size={12} className="text-emerald-400 shrink-0" />
            <span>Clear Wave 3 to sync +120 Skill XP &amp; +25 Shards to GrindOS.</span>
          </p>
        </div>
      </div>
    </div>
  );
};
