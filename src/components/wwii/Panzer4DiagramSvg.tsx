import React from 'react';
import { WwiiEquipment } from '../../data/wwii/types';
import { cn } from '../../lib/utils';

export type Panzer4ZoneId =
  | 'pz4-kwk40'
  | 'pz4-turret'
  | 'pz4-cupola'
  | 'pz4-glacis'
  | 'pz4-wheels'
  | 'pz4-tracks'
  | 'pz4-engine'
  | 'pz4-schurzen';

interface Panzer4DiagramSvgProps {
  equipment: WwiiEquipment;
  activeZone?: Panzer4ZoneId;
  onSelectZone?: (zone: Panzer4ZoneId) => void;
  className?: string;
}

const ZONE_LABELS: Record<Panzer4ZoneId, string> = {
  'pz4-kwk40': '7.5 cm KwK 40 L/48 Gun & Double-Baffle Muzzle Brake',
  'pz4-turret': 'Ausf. H Turret, Rommelkiste & Turret Schürzen',
  'pz4-cupola': "Late-Type Commander's Cupola (7 Periscopes)",
  'pz4-glacis': 'Vertical 80 mm Front Plate, Driver Visor & Bow MG',
  'pz4-wheels': '8 Paired Road Wheels in 4 Leaf-Spring Bogies',
  'pz4-tracks': '400 mm Continuous Tracks & 20-Tooth Front Sprocket',
  'pz4-engine': 'Maybach HL 120 Deck & Rear Cylindrical Muffler',
  'pz4-schurzen': '5 mm Hull Schürzen Spaced Side Skirts',
};

export const Panzer4DiagramSvg: React.FC<Panzer4DiagramSvgProps> = ({
  equipment,
  activeZone,
  onSelectZone,
  className,
}) => {
  const fillOf = (zone: Panzer4ZoneId) =>
    activeZone === zone ? 'rgba(245, 158, 11, 0.36)' : 'rgba(56, 189, 248, 0.10)';
  const strokeOf = (zone: Panzer4ZoneId) =>
    activeZone === zone ? '#fbbf24' : '#38bdf8';
  const widthOf = (zone: Panzer4ZoneId) => (activeZone === zone ? 2.2 : 1.25);

  const pick = (zone: Panzer4ZoneId) => {
    if (onSelectZone) onSelectZone(zone);
  };

  return (
    <div
      className={cn(
        'rounded-xl border border-sky-900/60 bg-[#061322] p-3 text-sky-100 select-none',
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-[10px] font-mono uppercase tracking-wider text-sky-300/90">
        <span>Armour Planform &amp; Elevation Schematic · {equipment.designation}</span>
        {activeZone && (
          <span className="text-amber-300 font-bold">Active: {ZONE_LABELS[activeZone]}</span>
        )}
      </div>

      <svg
        viewBox="0 0 640 245"
        className="w-full h-auto block"
        role="img"
        aria-label="Panzerkampfwagen IV Ausf. H orthographic engineering schematic"
      >
        <defs>
          <pattern id="pz4-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(56,189,248,0.12)" strokeWidth="0.7" />
          </pattern>
        </defs>

        <rect width="640" height="245" fill="url(#pz4-grid)" />
        <line x1="316" y1="12" x2="316" y2="232" stroke="rgba(56,189,248,0.22)" strokeDasharray="4 4" />

        {/* LEFT: TOP PLANFORM VIEW */}
        <g transform="translate(18, 16)">
          <text x="0" y="8" fill="#7dd3fc" fontSize="9" fontFamily="monospace" letterSpacing="1">
            TOP PLANFORM VIEW (7.02 m × 3.29 m)
          </text>

          {/* 400 mm Tracks */}
          <g onClick={() => pick('pz4-tracks')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="30" y="46" width="160" height="16" rx="2" fill={fillOf('pz4-tracks')} stroke={strokeOf('pz4-tracks')} strokeWidth={widthOf('pz4-tracks')} />
            <rect x="30" y="140" width="160" height="16" rx="2" fill={fillOf('pz4-tracks')} stroke={strokeOf('pz4-tracks')} strokeWidth={widthOf('pz4-tracks')} />
          </g>

          {/* Hull Schürzen Rails & Plates */}
          <g onClick={() => pick('pz4-schurzen')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="30" y="40" width="160" height="4" fill={fillOf('pz4-schurzen')} stroke={strokeOf('pz4-schurzen')} strokeWidth="1.2" />
            <rect x="30" y="158" width="160" height="4" fill={fillOf('pz4-schurzen')} stroke={strokeOf('pz4-schurzen')} strokeWidth="1.2" />
          </g>

          {/* Boxy Hull Superstructure */}
          <rect x="32" y="64" width="156" height="74" rx="2" fill="rgba(56,189,248,0.06)" stroke="#38bdf8" strokeWidth="1.1" />

          {/* Rear Engine Deck & Transverse Muffler */}
          <g onClick={() => pick('pz4-engine')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="34" y="70" width="52" height="62" rx="1.5" fill={fillOf('pz4-engine')} stroke={strokeOf('pz4-engine')} strokeWidth={widthOf('pz4-engine')} />
            <rect x="24" y="78" width="8" height="46" rx="3" fill={fillOf('pz4-engine')} stroke={strokeOf('pz4-engine')} strokeWidth="1" />
          </g>

          {/* Vertical 80 mm Driver Plate & Bow MG */}
          <g onClick={() => pick('pz4-glacis')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="150" y="66" width="38" height="70" rx="1.5" fill={fillOf('pz4-glacis')} stroke={strokeOf('pz4-glacis')} strokeWidth={widthOf('pz4-glacis')} />
            <rect x="156" y="74" width="14" height="10" fill="none" stroke={strokeOf('pz4-glacis')} strokeWidth="1" />
            <circle cx="163" cy="121" r="4" fill="none" stroke={strokeOf('pz4-glacis')} strokeWidth="1.2" />
          </g>

          {/* Turret + Rommelkiste + Turret Schürzen Collar */}
          <g onClick={() => pick('pz4-turret')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <path
              d="M84,72 L152,72 L158,82 L158,120 L152,130 L84,130 L74,118 L74,84 Z"
              fill={fillOf('pz4-turret')}
              stroke={strokeOf('pz4-turret')}
              strokeWidth={widthOf('pz4-turret')}
            />
            <rect x="78" y="84" width="14" height="34" fill="none" stroke={strokeOf('pz4-turret')} strokeWidth="1" />
          </g>

          {/* Cupola */}
          <g onClick={() => pick('pz4-cupola')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <circle cx="106" cy="101" r="10" fill={fillOf('pz4-cupola')} stroke={strokeOf('pz4-cupola')} strokeWidth={widthOf('pz4-cupola')} />
          </g>

          {/* 7.5 cm KwK 40 L/48 */}
          <g onClick={() => pick('pz4-kwk40')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="158" y="98" width="96" height="6" rx="1" fill={fillOf('pz4-kwk40')} stroke={strokeOf('pz4-kwk40')} strokeWidth={widthOf('pz4-kwk40')} />
            <ellipse cx="261" cy="101" rx="8" ry="6" fill={fillOf('pz4-kwk40')} stroke={strokeOf('pz4-kwk40')} strokeWidth={widthOf('pz4-kwk40')} />
          </g>

          <text x="26" y="186" fill="#94a3b8" fontSize="8" fontFamily="monospace">
            REAR MUFFLER
          </text>
          <text x="190" y="186" fill="#94a3b8" fontSize="8" fontFamily="monospace" textAnchor="end">
            80 mm BOW PLATE
          </text>
        </g>

        {/* RIGHT: SIDE ELEVATION VIEW */}
        <g transform="translate(334, 16)">
          <text x="0" y="8" fill="#7dd3fc" fontSize="9" fontFamily="monospace" letterSpacing="1">
            PORT ELEVATION (2.68 m H · 4×2 BOGIES)
          </text>

          <line x1="12" y1="168" x2="282" y2="168" stroke="rgba(148,163,184,0.45)" strokeWidth="1.2" />

          {/* Lower Hull & Vertical Superstructure Step */}
          <polygon
            points="30,152 24,128 32,118 82,118 86,98 156,98 156,118 188,128 198,144 182,158 38,158"
            fill="rgba(56,189,248,0.06)"
            stroke="#38bdf8"
            strokeWidth="1.2"
          />

          {/* Driver 80 mm Vertical Plate */}
          <g onClick={() => pick('pz4-glacis')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="150" y="98" width="8" height="22" fill={fillOf('pz4-glacis')} stroke={strokeOf('pz4-glacis')} strokeWidth="1.4" />
          </g>

          {/* Hull Schürzen Dashed Outline */}
          <g onClick={() => pick('pz4-schurzen')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect
              x="38"
              y="121"
              width="144"
              height="26"
              fill={fillOf('pz4-schurzen')}
              stroke={strokeOf('pz4-schurzen')}
              strokeWidth={widthOf('pz4-schurzen')}
              strokeDasharray="16 2"
            />
          </g>

          {/* Engine Deck & Muffler */}
          <g onClick={() => pick('pz4-engine')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="30" y="113" width="52" height="6" fill={fillOf('pz4-engine')} stroke={strokeOf('pz4-engine')} strokeWidth="1.2" />
            <circle cx="23" cy="134" r="5" fill={fillOf('pz4-engine')} stroke={strokeOf('pz4-engine')} strokeWidth="1.2" />
          </g>

          {/* Continuous Tracks Outline */}
          <g onClick={() => pick('pz4-tracks')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <polygon
              points="36,168 182,168 198,144 190,128 32,128 22,146"
              fill="none"
              stroke={strokeOf('pz4-tracks')}
              strokeWidth={widthOf('pz4-tracks')}
              strokeDasharray="4 2"
            />
          </g>

          {/* 8 Paired Road Wheels (4 bogies) + Sprocket + Idler */}
          <g onClick={() => pick('pz4-wheels')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <circle cx="187" cy="144" r="10.5" fill={fillOf('pz4-wheels')} stroke={strokeOf('pz4-wheels')} strokeWidth={widthOf('pz4-wheels')} />
            <circle cx="31" cy="145" r="9.5" fill={fillOf('pz4-wheels')} stroke={strokeOf('pz4-wheels')} strokeWidth={widthOf('pz4-wheels')} />
            {[49, 64, 83, 98, 117, 132, 151, 166].map((cx) => (
              <circle
                key={cx}
                cx={cx}
                cy={158}
                r={7.5}
                fill={fillOf('pz4-wheels')}
                stroke={strokeOf('pz4-wheels')}
                strokeWidth="1.2"
              />
            ))}
            {[56, 90, 124, 158].map((rx) => (
              <circle key={`rr-${rx}`} cx={rx} cy={132} r={3.2} fill="none" stroke={strokeOf('pz4-wheels')} strokeWidth="1" />
            ))}
          </g>

          {/* Turret + Schürzen Collar + Rommelkiste */}
          <g onClick={() => pick('pz4-turret')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="74" y="64" width="84" height="34" rx="2" fill={fillOf('pz4-turret')} stroke={strokeOf('pz4-turret')} strokeWidth={widthOf('pz4-turret')} />
            <rect x="64" y="68" width="12" height="26" fill={fillOf('pz4-turret')} stroke={strokeOf('pz4-turret')} strokeWidth="1" />
          </g>

          {/* Cupola */}
          <g onClick={() => pick('pz4-cupola')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="92" y="53" width="24" height="12" rx="2" fill={fillOf('pz4-cupola')} stroke={strokeOf('pz4-cupola')} strokeWidth={widthOf('pz4-cupola')} />
          </g>

          {/* 7.5 cm KwK 40 L/48 */}
          <g onClick={() => pick('pz4-kwk40')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="158" y="76" width="90" height="5.5" rx="1" fill={fillOf('pz4-kwk40')} stroke={strokeOf('pz4-kwk40')} strokeWidth={widthOf('pz4-kwk40')} />
            <ellipse cx="255" cy="78.5" rx="7.5" ry="5.5" fill={fillOf('pz4-kwk40')} stroke={strokeOf('pz4-kwk40')} strokeWidth={widthOf('pz4-kwk40')} />
          </g>

          <text x="20" y="186" fill="#94a3b8" fontSize="8" fontFamily="monospace">
            SPOKED IDLER
          </text>
          <text x="195" y="186" fill="#94a3b8" fontSize="8" fontFamily="monospace" textAnchor="end">
            FRONT SPROCKET
          </text>
        </g>
      </svg>
    </div>
  );
};
