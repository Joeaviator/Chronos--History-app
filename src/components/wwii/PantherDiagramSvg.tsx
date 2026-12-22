import React from 'react';
import { WwiiEquipment } from '../../data/wwii/types';
import { cn } from '../../lib/utils';

export type PantherZoneId =
  | 'panther-kwk42'
  | 'panther-turret'
  | 'panther-cupola'
  | 'panther-glacis'
  | 'panther-wheels'
  | 'panther-tracks'
  | 'panther-engine'
  | 'panther-hull';

interface PantherDiagramSvgProps {
  equipment: WwiiEquipment;
  activeZone?: PantherZoneId;
  onSelectZone?: (zone: PantherZoneId) => void;
  className?: string;
}

const ZONE_LABELS: Record<PantherZoneId, string> = {
  'panther-kwk42': '7.5 cm KwK 42 L/70 Gun & Double-Baffle Muzzle Brake',
  'panther-turret': 'Sloped Turret & Curved Cast Mantlet (Ausf. G Chin)',
  'panther-cupola': "Cast 7-Periscope Commander's Cupola & Roof Fittings",
  'panther-glacis': '55° Sloped 80 mm Frontal Glacis & Kugelblende Bow MG',
  'panther-wheels': '8-Station Interleaved Road Wheels (Schachtellaufwerk)',
  'panther-tracks': '660 mm Dual-Horn Continuous Tracks & Front Sprocket',
  'panther-engine': 'Maybach HL 230 Engine Deck & Flammvernichter Exhausts',
  'panther-hull': 'Sloped Ausf. G Side Armour & Schürzen Skirts',
};

export const PantherDiagramSvg: React.FC<PantherDiagramSvgProps> = ({
  equipment,
  activeZone,
  onSelectZone,
  className,
}) => {
  const fillOf = (zone: PantherZoneId) =>
    activeZone === zone ? 'rgba(245, 158, 11, 0.36)' : 'rgba(56, 189, 248, 0.10)';
  const strokeOf = (zone: PantherZoneId) =>
    activeZone === zone ? '#fbbf24' : '#38bdf8';
  const widthOf = (zone: PantherZoneId) => (activeZone === zone ? 2.2 : 1.25);

  const pick = (zone: PantherZoneId) => {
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
        aria-label="Panzerkampfwagen V Panther Ausf. G orthographic engineering schematic"
      >
        <defs>
          <pattern id="panther-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(56,189,248,0.12)" strokeWidth="0.7" />
          </pattern>
        </defs>

        <rect width="640" height="245" fill="url(#panther-grid)" />
        <line x1="316" y1="12" x2="316" y2="232" stroke="rgba(56,189,248,0.22)" strokeDasharray="4 4" />

        {/* LEFT: TOP PLANFORM VIEW */}
        <g transform="translate(18, 16)">
          <text x="0" y="8" fill="#7dd3fc" fontSize="9" fontFamily="monospace" letterSpacing="1">
            TOP PLANFORM VIEW (8.66 m × 3.27 m)
          </text>

          {/* Left / Right 660 mm Tracks */}
          <g onClick={() => pick('panther-tracks')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="26" y="42" width="166" height="20" rx="2.5" fill={fillOf('panther-tracks')} stroke={strokeOf('panther-tracks')} strokeWidth={widthOf('panther-tracks')} />
            <rect x="26" y="140" width="166" height="20" rx="2.5" fill={fillOf('panther-tracks')} stroke={strokeOf('panther-tracks')} strokeWidth={widthOf('panther-tracks')} />
          </g>

          {/* Ausf. G Sloped Hull & Schürzen */}
          <g onClick={() => pick('panther-hull')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <polygon
              points="26,62 192,62 198,74 198,128 192,140 26,140"
              fill={fillOf('panther-hull')}
              stroke={strokeOf('panther-hull')}
              strokeWidth={widthOf('panther-hull')}
            />
            <line x1="28" y1="40" x2="190" y2="40" stroke={strokeOf('panther-hull')} strokeWidth="1.4" strokeDasharray="18 3" />
            <line x1="28" y1="162" x2="190" y2="162" stroke={strokeOf('panther-hull')} strokeWidth="1.4" strokeDasharray="18 3" />
          </g>

          {/* Maybach HL 230 Rear Engine Deck + 4 Grilles + Twin Fans */}
          <g onClick={() => pick('panther-engine')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="30" y="70" width="66" height="62" rx="2" fill={fillOf('panther-engine')} stroke={strokeOf('panther-engine')} strokeWidth={widthOf('panther-engine')} />
            <rect x="56" y="74" width="16" height="18" fill="none" stroke={strokeOf('panther-engine')} strokeWidth="0.9" />
            <rect x="76" y="74" width="16" height="18" fill="none" stroke={strokeOf('panther-engine')} strokeWidth="0.9" />
            <rect x="56" y="110" width="16" height="18" fill="none" stroke={strokeOf('panther-engine')} strokeWidth="0.9" />
            <rect x="76" y="110" width="16" height="18" fill="none" stroke={strokeOf('panther-engine')} strokeWidth="0.9" />
            <circle cx="42" cy="83" r="8" fill="none" stroke={strokeOf('panther-engine')} strokeWidth="1" />
            <circle cx="42" cy="119" r="8" fill="none" stroke={strokeOf('panther-engine')} strokeWidth="1" />
          </g>

          {/* 55° Sloped 80 mm Frontal Glacis & Bow MG */}
          <g onClick={() => pick('panther-glacis')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <polygon
              points="154,66 196,74 196,128 154,136"
              fill={fillOf('panther-glacis')}
              stroke={strokeOf('panther-glacis')}
              strokeWidth={widthOf('panther-glacis')}
            />
            <circle cx="174" cy="117" r="4.5" fill="none" stroke={strokeOf('panther-glacis')} strokeWidth="1.2" />
            <rect x="144" y="78" width="14" height="14" rx="2" fill="none" stroke={strokeOf('panther-glacis')} strokeWidth="1" />
          </g>

          {/* Sloped Hexagonal Turret */}
          <g onClick={() => pick('panther-turret')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <polygon
              points="88,82 114,72 148,78 156,90 156,112 148,124 114,130 88,120"
              fill={fillOf('panther-turret')}
              stroke={strokeOf('panther-turret')}
              strokeWidth={widthOf('panther-turret')}
            />
            <rect x="150" y="78" width="8" height="46" rx="2" fill={fillOf('panther-turret')} stroke={strokeOf('panther-turret')} strokeWidth="1.2" />
          </g>

          {/* Commander Cupola */}
          <g onClick={() => pick('panther-cupola')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <circle cx="107" cy="87" r="9.5" fill={fillOf('panther-cupola')} stroke={strokeOf('panther-cupola')} strokeWidth={widthOf('panther-cupola')} />
          </g>

          {/* 7.5 cm KwK 42 L/70 Barrel */}
          <g onClick={() => pick('panther-kwk42')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="158" y="98" width="110" height="6" rx="1" fill={fillOf('panther-kwk42')} stroke={strokeOf('panther-kwk42')} strokeWidth={widthOf('panther-kwk42')} />
            <rect x="268" y="95" width="12" height="12" rx="1.5" fill={fillOf('panther-kwk42')} stroke={strokeOf('panther-kwk42')} strokeWidth={widthOf('panther-kwk42')} />
          </g>

          <text x="26" y="186" fill="#94a3b8" fontSize="8" fontFamily="monospace">
            REAR (FLAMMVERNICHTER)
          </text>
          <text x="196" y="186" fill="#94a3b8" fontSize="8" fontFamily="monospace" textAnchor="end">
            55° GLACIS
          </text>
        </g>

        {/* RIGHT: SIDE ELEVATION VIEW */}
        <g transform="translate(334, 16)">
          <text x="0" y="8" fill="#7dd3fc" fontSize="9" fontFamily="monospace" letterSpacing="1">
            PORT ELEVATION (2.99 m H · 8 INTERLEAVED)
          </text>

          {/* Ground baseline */}
          <line x1="12" y1="168" x2="282" y2="168" stroke="rgba(148,163,184,0.45)" strokeWidth="1.2" />

          {/* Lower Hull & 55° Glacis */}
          <g onClick={() => pick('panther-hull')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <polygon
              points="26,144 20,122 30,96 156,96 202,138 184,152 38,152"
              fill={fillOf('panther-hull')}
              stroke={strokeOf('panther-hull')}
              strokeWidth={widthOf('panther-hull')}
            />
          </g>

          {/* 55° Frontal Glacis callout */}
          <g onClick={() => pick('panther-glacis')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <line x1="156" y1="96" x2="202" y2="138" stroke={strokeOf('panther-glacis')} strokeWidth="4" />
          </g>

          {/* Engine Deck & Flammvernichter Exhaust */}
          <g onClick={() => pick('panther-engine')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="28" y="90" width="60" height="8" fill={fillOf('panther-engine')} stroke={strokeOf('panther-engine')} strokeWidth={widthOf('panther-engine')} />
            <polygon points="20,118 14,96 21,95 27,117" fill={fillOf('panther-engine')} stroke={strokeOf('panther-engine')} strokeWidth="1.2" />
          </g>

          {/* Tracks Outline */}
          <g onClick={() => pick('panther-tracks')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <polygon
              points="36,168 182,168 200,141 190,126 32,126 18,143"
              fill="none"
              stroke={strokeOf('panther-tracks')}
              strokeWidth={widthOf('panther-tracks')}
              strokeDasharray="4 2"
            />
          </g>

          {/* 8 Interleaved Road Wheels + Front Sprocket + Rear Idler */}
          <g onClick={() => pick('panther-wheels')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            {/* Front drive sprocket */}
            <circle cx="187" cy="140" r="12" fill={fillOf('panther-wheels')} stroke={strokeOf('panther-wheels')} strokeWidth={widthOf('panther-wheels')} />
            {/* Rear idler */}
            <circle cx="30" cy="141" r="10.5" fill={fillOf('panther-wheels')} stroke={strokeOf('panther-wheels')} strokeWidth={widthOf('panther-wheels')} />
            {/* 8 interleaved stations */}
            {[46, 62, 78, 94, 110, 126, 142, 158].map((cx, i) => (
              <circle
                key={cx}
                cx={cx}
                cy={153}
                r={i % 2 === 0 ? 14 : 13}
                fill={i % 2 === 0 ? fillOf('panther-wheels') : 'rgba(15,23,42,0.55)'}
                stroke={strokeOf('panther-wheels')}
                strokeWidth={i % 2 === 0 ? widthOf('panther-wheels') : 1.1}
              />
            ))}
          </g>

          {/* Sloped Turret & Mantlet w/ Ausf. G Chin */}
          <g onClick={() => pick('panther-turret')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <polygon
              points="76,96 86,58 148,58 160,92 156,96"
              fill={fillOf('panther-turret')}
              stroke={strokeOf('panther-turret')}
              strokeWidth={widthOf('panther-turret')}
            />
            <path d="M150,62 C164,62 164,84 156,90 L150,90 Z" fill={fillOf('panther-turret')} stroke={strokeOf('panther-turret')} strokeWidth="1.4" />
          </g>

          {/* Cupola */}
          <g onClick={() => pick('panther-cupola')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="94" y="48" width="22" height="11" rx="2" fill={fillOf('panther-cupola')} stroke={strokeOf('panther-cupola')} strokeWidth={widthOf('panther-cupola')} />
          </g>

          {/* 7.5 cm KwK 42 L/70 */}
          <g onClick={() => pick('panther-kwk42')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="160" y="72" width="108" height="5.5" rx="1" fill={fillOf('panther-kwk42')} stroke={strokeOf('panther-kwk42')} strokeWidth={widthOf('panther-kwk42')} />
            <rect x="268" y="69" width="13" height="11" rx="1.5" fill={fillOf('panther-kwk42')} stroke={strokeOf('panther-kwk42')} strokeWidth={widthOf('panther-kwk42')} />
          </g>

          <text x="20" y="186" fill="#94a3b8" fontSize="8" fontFamily="monospace">
            REAR IDLER
          </text>
          <text x="195" y="186" fill="#94a3b8" fontSize="8" fontFamily="monospace" textAnchor="end">
            FRONT SPROCKET
          </text>
        </g>
      </svg>
    </div>
  );
};
