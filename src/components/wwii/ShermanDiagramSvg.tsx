import React from 'react';
import { WwiiEquipment } from '../../data/wwii/types';
import { cn } from '../../lib/utils';

export type ShermanZoneId =
  | 'gun-76'
  | 'turret-t23'
  | 'cupola'
  | 'glacis-hatches'
  | 'hvss-suspension'
  | 'tracks'
  | 'engine-deck'
  | 'hull-stowage';

interface ShermanDiagramSvgProps {
  equipment: WwiiEquipment;
  activeZone?: ShermanZoneId;
  onSelectZone?: (zone: ShermanZoneId) => void;
  className?: string;
}

const ZONE_LABELS: Record<ShermanZoneId, string> = {
  'gun-76': '76 mm M1A2 Rifled Gun & Double-Baffle Muzzle Brake',
  'turret-t23': 'Rounded Cast T23 Turret & M62 Rotor Shield',
  cupola: 'M1 6-Vision-Block Cupola, Loader Hatch & MP-48 Mast',
  'glacis-hatches': '47° Welded Glacis, Differential Housing & Large Crew Hatches',
  'hvss-suspension': 'Horizontal Volute Spring Suspension (HVSS) & Dual Road Wheels',
  tracks: '23-Inch (584 mm) Center-Guide T80/T84 Tracks',
  'engine-deck': 'Ford GAA V-8 Engine Deck, Louvers & Twin Exhausts',
  'hull-stowage': 'Welded Wet-Stowage Hull, HVSS Fenders & Rear Stowage Rack',
};

export const ShermanDiagramSvg: React.FC<ShermanDiagramSvgProps> = ({
  equipment,
  activeZone,
  onSelectZone,
  className,
}) => {
  const fillOf = (zone: ShermanZoneId) =>
    activeZone === zone ? 'rgba(245, 158, 11, 0.36)' : 'rgba(56, 189, 248, 0.10)';
  const strokeOf = (zone: ShermanZoneId) =>
    activeZone === zone ? '#fbbf24' : '#38bdf8';
  const widthOf = (zone: ShermanZoneId) => (activeZone === zone ? 2.2 : 1.25);

  const pick = (zone: ShermanZoneId) => {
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
        aria-label="American M4A3E8 Sherman orthographic engineering schematic"
      >
        <defs>
          <pattern id="sherman-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(56,189,248,0.12)" strokeWidth="0.7" />
          </pattern>
        </defs>

        <rect width="640" height="245" fill="url(#sherman-grid)" />
        <line x1="312" y1="12" x2="312" y2="232" stroke="rgba(56,189,248,0.22)" strokeDasharray="4 4" />

        {/* LEFT: TOP PLANFORM VIEW */}
        <g transform="translate(18, 16)">
          <text x="0" y="8" fill="#7dd3fc" fontSize="9" fontFamily="monospace" letterSpacing="1">
            TOP PLANFORM VIEW (7.54 m × 3.00 m)
          </text>

          {/* Left / Right Wide 23-inch Tracks */}
          <g onClick={() => pick('tracks')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="28" y="42" width="160" height="20" rx="2.5" fill={fillOf('tracks')} stroke={strokeOf('tracks')} strokeWidth={widthOf('tracks')} />
            <rect x="28" y="140" width="160" height="20" rx="2.5" fill={fillOf('tracks')} stroke={strokeOf('tracks')} strokeWidth={widthOf('tracks')} />
          </g>

          {/* Welded Upper Hull, Extended HVSS Fenders & Rear Stowage Rack */}
          <g onClick={() => pick('hull-stowage')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <polygon
              points="28,64 176,64 188,73 188,129 176,138 28,138"
              fill={fillOf('hull-stowage')}
              stroke={strokeOf('hull-stowage')}
              strokeWidth={widthOf('hull-stowage')}
            />
            {/* Rear folding stowage rack */}
            <rect x="16" y="72" width="12" height="58" rx="1.5" fill={fillOf('hull-stowage')} stroke={strokeOf('hull-stowage')} strokeWidth="1" />
          </g>

          {/* Rear Ford GAA V-8 Engine Deck */}
          <g onClick={() => pick('engine-deck')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="30" y="70" width="56" height="62" rx="2" fill={fillOf('engine-deck')} stroke={strokeOf('engine-deck')} strokeWidth={widthOf('engine-deck')} />
            <rect x="36" y="79" width="20" height="44" rx="1" fill="none" stroke={strokeOf('engine-deck')} strokeWidth="0.9" />
            <rect x="61" y="79" width="20" height="44" rx="1" fill="none" stroke={strokeOf('engine-deck')} strokeWidth="0.9" />
          </g>

          {/* 47 deg Frontal Glacis, Differential Nose & Large Hatches */}
          <g onClick={() => pick('glacis-hatches')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <polygon
              points="146,66 188,73 188,129 146,136"
              fill={fillOf('glacis-hatches')}
              stroke={strokeOf('glacis-hatches')}
              strokeWidth={widthOf('glacis-hatches')}
            />
            <rect x="151" y="73" width="16" height="14" rx="2" fill="none" stroke={strokeOf('glacis-hatches')} strokeWidth="1" />
            <rect x="151" y="115" width="16" height="14" rx="2" fill="none" stroke={strokeOf('glacis-hatches')} strokeWidth="1" />
            <circle cx="182" cy="70" r="3" fill="none" stroke={strokeOf('glacis-hatches')} strokeWidth="0.9" />
            <circle cx="182" cy="132" r="3" fill="none" stroke={strokeOf('glacis-hatches')} strokeWidth="0.9" />
          </g>

          {/* Rounded Cast T23 Turret & M62 Mantlet */}
          <g onClick={() => pick('turret-t23')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <path
              d="M 148 79 L 154 91 L 154 111 L 148 123 C 120 136, 86 128, 82 101 C 86 74, 120 66, 148 79 Z"
              fill={fillOf('turret-t23')}
              stroke={strokeOf('turret-t23')}
              strokeWidth={widthOf('turret-t23')}
            />
          </g>

          {/* M1 Vision-Block Cupola & Oval Loader Hatch */}
          <g onClick={() => pick('cupola')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <circle cx="108" cy="88" r="9.5" fill={fillOf('cupola')} stroke={strokeOf('cupola')} strokeWidth={widthOf('cupola')} />
            <ellipse cx="122" cy="113" rx="8" ry="6" fill="none" stroke={strokeOf('cupola')} strokeWidth="1" />
            <circle cx="92" cy="112" r="2.5" fill="none" stroke={strokeOf('cupola')} strokeWidth="1" />
          </g>

          {/* 76 mm M1A2 Rifled Gun & Double-Baffle Muzzle Brake */}
          <g onClick={() => pick('gun-76')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="154" y="98" width="94" height="6" rx="1.2" fill={fillOf('gun-76')} stroke={strokeOf('gun-76')} strokeWidth={widthOf('gun-76')} />
            <rect x="247" y="95.5" width="12" height="11" rx="1.5" fill={fillOf('gun-76')} stroke={strokeOf('gun-76')} strokeWidth={widthOf('gun-76')} />
          </g>
        </g>

        {/* RIGHT: SIDE ELEVATION VIEW */}
        <g transform="translate(328, 16)">
          <text x="0" y="8" fill="#7dd3fc" fontSize="9" fontFamily="monospace" letterSpacing="1">
            SIDE ELEVATION (HEIGHT 2.74 m)
          </text>

          <line x1="8" y1="186" x2="292" y2="186" stroke="rgba(56,189,248,0.35)" strokeWidth="1.2" />

          {/* Continuous 23-inch T80 Track Perimeter */}
          <g onClick={() => pick('tracks')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <path
              d="M 28 157 L 180 156 L 194 166 L 180 186 L 38 186 L 22 167 Z"
              fill={fillOf('tracks')}
              stroke={strokeOf('tracks')}
              strokeWidth={widthOf('tracks')}
            />
          </g>

          {/* Three Dual-Pair HVSS Bogies, Return Rollers, Front Drive Sprocket & Rear Idler */}
          <g onClick={() => pick('hvss-suspension')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            {[60, 76, 102, 118, 144, 160].map((cx) => (
              <circle
                key={cx}
                cx={cx}
                cy={175}
                r={8.2}
                fill={fillOf('hvss-suspension')}
                stroke={strokeOf('hvss-suspension')}
                strokeWidth={widthOf('hvss-suspension')}
              />
            ))}
            {/* Three Horizontal Volute Spring Canisters + Return Rollers */}
            {[68, 110, 152].map((bx) => (
              <g key={bx}>
                <rect
                  x={bx - 12}
                  y={160}
                  width={24}
                  height={6}
                  rx="2"
                  fill={fillOf('hvss-suspension')}
                  stroke={strokeOf('hvss-suspension')}
                  strokeWidth="1"
                />
                <circle cx={bx} cy={156} r="3.4" fill="none" stroke={strokeOf('hvss-suspension')} strokeWidth="1" />
              </g>
            ))}
            <circle cx="33" cy="166" r="8.5" fill={fillOf('hvss-suspension')} stroke={strokeOf('hvss-suspension')} strokeWidth="1.1" />
            <circle cx="183" cy="164" r="8.8" fill={fillOf('hvss-suspension')} stroke={strokeOf('hvss-suspension')} strokeWidth="1.1" />
          </g>

          {/* Tall Welded Sherman Hull & Rear Stowage Rack */}
          <g onClick={() => pick('hull-stowage')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <polygon
              points="26,154 28,120 148,120 184,142 180,154"
              fill={fillOf('hull-stowage')}
              stroke={strokeOf('hull-stowage')}
              strokeWidth={widthOf('hull-stowage')}
            />
            <rect x="15" y="130" width="11" height="18" rx="1.5" fill={fillOf('hull-stowage')} stroke={strokeOf('hull-stowage')} strokeWidth="1" />
          </g>

          {/* Rear Engine Deck */}
          <g onClick={() => pick('engine-deck')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="28" y="120" width="44" height="33" fill={fillOf('engine-deck')} stroke={strokeOf('engine-deck')} strokeWidth={widthOf('engine-deck')} />
          </g>

          {/* 47 deg Frontal Glacis & Rounded Cast Transmission Nose */}
          <g onClick={() => pick('glacis-hatches')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <polygon
              points="146,120 184,142 188,155 170,155 146,138"
              fill={fillOf('glacis-hatches')}
              stroke={strokeOf('glacis-hatches')}
              strokeWidth={widthOf('glacis-hatches')}
            />
          </g>

          {/* Rounded Cast T23 Turret & M62 Gun Shield */}
          <g onClick={() => pick('turret-t23')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <path
              d="M 80 119 C 82 94, 102 89, 138 91 C 150 92, 154 103, 152 119 Z"
              fill={fillOf('turret-t23')}
              stroke={strokeOf('turret-t23')}
              strokeWidth={widthOf('turret-t23')}
            />
            <rect x="149" y="96" width="12" height="17" rx="3" fill={fillOf('turret-t23')} stroke={strokeOf('turret-t23')} strokeWidth={widthOf('turret-t23')} />
          </g>

          {/* M1 Commander Cupola & Radio Antenna */}
          <g onClick={() => pick('cupola')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="104" y="80" width="20" height="10" rx="2" fill={fillOf('cupola')} stroke={strokeOf('cupola')} strokeWidth={widthOf('cupola')} />
            <line x1="86" y1="94" x2="83" y2="54" stroke={strokeOf('cupola')} strokeWidth="1.2" />
          </g>

          {/* 76 mm M1A2 Gun & Muzzle Brake */}
          <g onClick={() => pick('gun-76')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="161" y="101.5" width="90" height="5.2" rx="1.2" fill={fillOf('gun-76')} stroke={strokeOf('gun-76')} strokeWidth={widthOf('gun-76')} />
            <rect x="251" y="99" width="12" height="10" rx="1.5" fill={fillOf('gun-76')} stroke={strokeOf('gun-76')} strokeWidth={widthOf('gun-76')} />
          </g>
        </g>
      </svg>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {(Object.keys(ZONE_LABELS) as ShermanZoneId[]).map((z) => (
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
            {z === 'gun-76'
              ? '76 mm M1A2'
              : z === 'turret-t23'
                ? 'T23 Turret'
                : z === 'cupola'
                  ? 'M1 Cupola'
                  : z === 'glacis-hatches'
                    ? '47° Glacis'
                    : z === 'hvss-suspension'
                      ? 'HVSS Bogies'
                      : z === 'tracks'
                        ? '23" T80 Tracks'
                        : z === 'engine-deck'
                          ? 'Ford GAA Deck'
                          : 'Hull & Stowage'}
          </button>
        ))}
      </div>
    </div>
  );
};
