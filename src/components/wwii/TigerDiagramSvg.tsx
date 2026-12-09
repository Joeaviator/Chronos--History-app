import React from 'react';
import { WwiiEquipment } from '../../data/wwii/types';
import { cn } from '../../lib/utils';

export type TigerZoneId =
  | 'gun-88'
  | 'turret-mantlet'
  | 'cupola'
  | 'glacis-visor'
  | 'running-gear'
  | 'tracks'
  | 'engine-deck'
  | 'hull-sponsons';

interface TigerDiagramSvgProps {
  equipment: WwiiEquipment;
  activeZone?: TigerZoneId;
  onSelectZone?: (zone: TigerZoneId) => void;
  className?: string;
}

const ZONE_LABELS: Record<TigerZoneId, string> = {
  'gun-88': '8.8 cm KwK 36 L/56 & Muzzle Brake',
  'turret-mantlet': 'Horseshoe Turret & 120 mm Mantlet',
  cupola: "Commander's Cupola & Periscopes",
  'glacis-visor': '100 mm Driver Plate, Visor & Bow MG',
  'running-gear': 'Interleaved Schachtellaufwerk Wheels',
  tracks: '725 mm Kgs 63 Continuous Tracks',
  'engine-deck': 'Maybach HL 230 Deck & Exhausts',
  'hull-sponsons': '82 mm Side Hull, Fenders & Tools',
};

export const TigerDiagramSvg: React.FC<TigerDiagramSvgProps> = ({
  equipment,
  activeZone,
  onSelectZone,
  className,
}) => {
  const fillOf = (zone: TigerZoneId) =>
    activeZone === zone ? 'rgba(245, 158, 11, 0.36)' : 'rgba(56, 189, 248, 0.10)';
  const strokeOf = (zone: TigerZoneId) =>
    activeZone === zone ? '#fbbf24' : '#38bdf8';
  const widthOf = (zone: TigerZoneId) => (activeZone === zone ? 2.2 : 1.25);

  const pick = (zone: TigerZoneId) => {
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
        aria-label="Panzerkampfwagen VI Tiger I orthographic engineering schematic"
      >
        <defs>
          <pattern id="tiger-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(56,189,248,0.12)" strokeWidth="0.7" />
          </pattern>
        </defs>

        <rect width="640" height="245" fill="url(#tiger-grid)" />
        <line x1="312" y1="12" x2="312" y2="232" stroke="rgba(56,189,248,0.22)" strokeDasharray="4 4" />

        {/* LEFT: TOP PLANFORM VIEW */}
        <g transform="translate(18, 16)">
          <text x="0" y="8" fill="#7dd3fc" fontSize="9" fontFamily="monospace" letterSpacing="1">
            TOP PLANFORM VIEW (8.45 m × 3.55 m)
          </text>

          {/* Left/Right Combat Tracks */}
          <g onClick={() => pick('tracks')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="28" y="42" width="168" height="22" rx="3" fill={fillOf('tracks')} stroke={strokeOf('tracks')} strokeWidth={widthOf('tracks')} />
            <rect x="28" y="138" width="168" height="22" rx="3" fill={fillOf('tracks')} stroke={strokeOf('tracks')} strokeWidth={widthOf('tracks')} />
          </g>

          {/* Main Hull & Sponsons */}
          <g onClick={() => pick('hull-sponsons')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="30" y="64" width="164" height="74" rx="3" fill={fillOf('hull-sponsons')} stroke={strokeOf('hull-sponsons')} strokeWidth={widthOf('hull-sponsons')} />
          </g>

          {/* Engine Deck Grilles & Fan Louvers */}
          <g onClick={() => pick('engine-deck')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="34" y="70" width="54" height="62" rx="2" fill={fillOf('engine-deck')} stroke={strokeOf('engine-deck')} strokeWidth={widthOf('engine-deck')} />
            <circle cx="64" cy="84" r="9" fill="none" stroke={strokeOf('engine-deck')} strokeWidth="1" />
            <circle cx="64" cy="118" r="9" fill="none" stroke={strokeOf('engine-deck')} strokeWidth="1" />
            <rect x="39" y="76" width="14" height="18" fill="none" stroke={strokeOf('engine-deck')} strokeWidth="0.9" />
            <rect x="39" y="108" width="14" height="18" fill="none" stroke={strokeOf('engine-deck')} strokeWidth="0.9" />
          </g>

          {/* Front Glacis & Driver / Bow Hatches */}
          <g onClick={() => pick('glacis-visor')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="160" y="68" width="32" height="66" rx="2" fill={fillOf('glacis-visor')} stroke={strokeOf('glacis-visor')} strokeWidth={widthOf('glacis-visor')} />
            <circle cx="174" cy="84" r="6" fill="none" stroke={strokeOf('glacis-visor')} strokeWidth="1" />
            <circle cx="174" cy="118" r="6" fill="none" stroke={strokeOf('glacis-visor')} strokeWidth="1" />
          </g>

          {/* Horseshoe Turret & Rear Bin */}
          <g onClick={() => pick('turret-mantlet')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <path
              d="M 148 76 L 154 84 L 154 118 L 148 126 C 122 134, 96 124, 92 101 C 96 78, 122 68, 148 76 Z"
              fill={fillOf('turret-mantlet')}
              stroke={strokeOf('turret-mantlet')}
              strokeWidth={widthOf('turret-mantlet')}
            />
            <rect x="78" y="85" width="14" height="32" rx="2" fill={fillOf('turret-mantlet')} stroke={strokeOf('turret-mantlet')} strokeWidth="1.1" />
          </g>

          {/* Commander Cupola */}
          <g onClick={() => pick('cupola')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <circle cx="114" cy="91" r="10" fill={fillOf('cupola')} stroke={strokeOf('cupola')} strokeWidth={widthOf('cupola')} />
          </g>

          {/* 8.8 cm KwK 36 L/56 */}
          <g onClick={() => pick('gun-88')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="154" y="97" width="104" height="8" rx="1.5" fill={fillOf('gun-88')} stroke={strokeOf('gun-88')} strokeWidth={widthOf('gun-88')} />
            <rect x="256" y="95" width="14" height="12" rx="1.5" fill={fillOf('gun-88')} stroke={strokeOf('gun-88')} strokeWidth={widthOf('gun-88')} />
          </g>
        </g>

        {/* RIGHT: SIDE ELEVATION VIEW */}
        <g transform="translate(328, 16)">
          <text x="0" y="8" fill="#7dd3fc" fontSize="9" fontFamily="monospace" letterSpacing="1">
            SIDE ELEVATION (HEIGHT 3.00 m)
          </text>

          {/* Ground Datum */}
          <line x1="8" y1="186" x2="292" y2="186" stroke="rgba(56,189,248,0.35)" strokeWidth="1.2" />

          {/* Continuous Tracks Perimeter */}
          <g onClick={() => pick('tracks')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <path
              d="M 30 156 L 188 156 L 198 168 L 182 186 L 38 186 L 22 168 Z"
              fill={fillOf('tracks')}
              stroke={strokeOf('tracks')}
              strokeWidth={widthOf('tracks')}
            />
          </g>

          {/* Interleaved Schachtellaufwerk Road Wheels */}
          <g onClick={() => pick('running-gear')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            {[54, 72, 90, 108, 126, 144, 162, 176].map((cx, i) => (
              <circle
                key={cx}
                cx={cx}
                cy={173}
                r={i % 2 === 0 ? 11.5 : 10.5}
                fill={fillOf('running-gear')}
                stroke={strokeOf('running-gear')}
                strokeWidth={widthOf('running-gear')}
              />
            ))}
            <circle cx="34" cy="164" r="9" fill={fillOf('running-gear')} stroke={strokeOf('running-gear')} strokeWidth="1.1" />
            <circle cx="190" cy="162" r="9.5" fill={fillOf('running-gear')} stroke={strokeOf('running-gear')} strokeWidth="1.1" />
          </g>

          {/* Side Hull & Mudguards */}
          <g onClick={() => pick('hull-sponsons')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <path
              d="M 28 122 L 172 122 L 176 138 L 196 146 L 196 154 L 28 154 Z"
              fill={fillOf('hull-sponsons')}
              stroke={strokeOf('hull-sponsons')}
              strokeWidth={widthOf('hull-sponsons')}
            />
          </g>

          {/* Engine Deck & Exhausts */}
          <g onClick={() => pick('engine-deck')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="22" y="122" width="46" height="32" rx="1.5" fill={fillOf('engine-deck')} stroke={strokeOf('engine-deck')} strokeWidth={widthOf('engine-deck')} />
          </g>

          {/* Driver Visor & Glacis */}
          <g onClick={() => pick('glacis-visor')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="160" y="124" width="22" height="18" rx="1" fill={fillOf('glacis-visor')} stroke={strokeOf('glacis-visor')} strokeWidth={widthOf('glacis-visor')} />
          </g>

          {/* Turret & Mantlet */}
          <g onClick={() => pick('turret-mantlet')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="86" y="92" width="70" height="30" rx="2" fill={fillOf('turret-mantlet')} stroke={strokeOf('turret-mantlet')} strokeWidth={widthOf('turret-mantlet')} />
            <rect x="68" y="97" width="18" height="20" rx="1.5" fill={fillOf('turret-mantlet')} stroke={strokeOf('turret-mantlet')} strokeWidth="1.1" />
            <rect x="155" y="95" width="14" height="22" rx="2" fill={fillOf('turret-mantlet')} stroke={strokeOf('turret-mantlet')} strokeWidth={widthOf('turret-mantlet')} />
          </g>

          {/* Cupola */}
          <g onClick={() => pick('cupola')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="108" y="80" width="22" height="12" rx="1.5" fill={fillOf('cupola')} stroke={strokeOf('cupola')} strokeWidth={widthOf('cupola')} />
          </g>

          {/* 8.8 cm Gun */}
          <g onClick={() => pick('gun-88')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="169" y="102" width="102" height="7" rx="1.5" fill={fillOf('gun-88')} stroke={strokeOf('gun-88')} strokeWidth={widthOf('gun-88')} />
            <rect x="270" y="99" width="15" height="13" rx="1.5" fill={fillOf('gun-88')} stroke={strokeOf('gun-88')} strokeWidth={widthOf('gun-88')} />
          </g>
        </g>
      </svg>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {(Object.keys(ZONE_LABELS) as TigerZoneId[]).map((z) => (
          <button
            key={z}
            type="button"
            onClick={() => pick(z)}
            className={cn(
              'px-2 py-0.5 rounded text-[10px] font-mono border transition-colors whitespace-nowrap shrink-0 cursor-pointer',
              activeZone === z
                ? 'bg-amber-500/25 border-amber-400 text-amber-200 font-bold'
                : 'border-sky-800/70 text-sky-300/80 hover:border-sky-500 hover:text-sky-100'
            )}
          >
            {ZONE_LABELS[z].split(' ')[0]} {z === 'gun-88' ? '8.8cm' : ''}
          </button>
        ))}
      </div>
    </div>
  );
};
