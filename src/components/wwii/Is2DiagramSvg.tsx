import React from 'react';
import { WwiiEquipment } from '../../data/wwii/types';
import { cn } from '../../lib/utils';

export type Is2ZoneId =
  | 'is2-122mm'
  | 'is2-turret'
  | 'is2-cupola'
  | 'is2-glacis'
  | 'is2-wheels'
  | 'is2-tracks'
  | 'is2-engine'
  | 'is2-hull';

interface Is2DiagramSvgProps {
  equipment: WwiiEquipment;
  activeZone?: Is2ZoneId;
  onSelectZone?: (zone: Is2ZoneId) => void;
  className?: string;
}

const ZONE_LABELS: Record<Is2ZoneId, string> = {
  'is2-122mm': '122 mm D-25T Gun & Double-Baffle Muzzle Brake',
  'is2-turret': 'Pear-Shaped Cast Turret & Gun Mantlet',
  'is2-cupola': "Commander's Cupola, Hatches & 12.7 mm DShK AA",
  'is2-glacis': '120 mm Model 1944 Sloped Glacis & Driver Visor',
  'is2-wheels': '6 Torsion-Bar Dished Road Wheels & 3 Return Rollers',
  'is2-tracks': '650 mm Manganese-Steel Continuous Tracks',
  'is2-engine': 'V-2-IS 520 hp Diesel Deck & Louvered Grilles',
  'is2-hull': 'Welded Heavy Hull & Four 90 L Fuel Drums',
};

export const Is2DiagramSvg: React.FC<Is2DiagramSvgProps> = ({
  equipment,
  activeZone,
  onSelectZone,
  className,
}) => {
  const fillOf = (zone: Is2ZoneId) =>
    activeZone === zone ? 'rgba(245, 158, 11, 0.36)' : 'rgba(56, 189, 248, 0.10)';
  const strokeOf = (zone: Is2ZoneId) =>
    activeZone === zone ? '#fbbf24' : '#38bdf8';
  const widthOf = (zone: Is2ZoneId) => (activeZone === zone ? 2.2 : 1.25);

  const pick = (zone: Is2ZoneId) => {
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
        aria-label="Soviet IS-2 Model 1944 orthographic engineering schematic"
      >
        <defs>
          <pattern id="is2-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(56,189,248,0.12)" strokeWidth="0.7" />
          </pattern>
        </defs>

        <rect width="640" height="245" fill="url(#is2-grid)" />
        <line x1="312" y1="12" x2="312" y2="232" stroke="rgba(56,189,248,0.22)" strokeDasharray="4 4" />

        {/* LEFT: TOP PLANFORM VIEW */}
        <g transform="translate(18, 16)">
          <text x="0" y="8" fill="#7dd3fc" fontSize="9" fontFamily="monospace" letterSpacing="1">
            TOP PLANFORM VIEW (9.85 m × 3.09 m)
          </text>

          {/* Left / Right 650 mm Tracks */}
          <g onClick={() => pick('is2-tracks')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="24" y="44" width="166" height="19" rx="2.5" fill={fillOf('is2-tracks')} stroke={strokeOf('is2-tracks')} strokeWidth={widthOf('is2-tracks')} />
            <rect x="24" y="139" width="166" height="19" rx="2.5" fill={fillOf('is2-tracks')} stroke={strokeOf('is2-tracks')} strokeWidth={widthOf('is2-tracks')} />
          </g>

          {/* Sloped Heavy Hull & Four 90 L Cylindrical Fuel Drums */}
          <g onClick={() => pick('is2-hull')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <polygon
              points="24,65 170,65 186,74 186,128 170,137 24,137"
              fill={fillOf('is2-hull')}
              stroke={strokeOf('is2-hull')}
              strokeWidth={widthOf('is2-hull')}
            />
            <rect x="36" y="55" width="22" height="7" rx="3" fill={fillOf('is2-hull')} stroke={strokeOf('is2-hull')} strokeWidth="1" />
            <rect x="64" y="55" width="22" height="7" rx="3" fill={fillOf('is2-hull')} stroke={strokeOf('is2-hull')} strokeWidth="1" />
            <rect x="36" y="140" width="22" height="7" rx="3" fill={fillOf('is2-hull')} stroke={strokeOf('is2-hull')} strokeWidth="1" />
            <rect x="64" y="140" width="22" height="7" rx="3" fill={fillOf('is2-hull')} stroke={strokeOf('is2-hull')} strokeWidth="1" />
          </g>

          {/* V-2-IS Rear Engine Deck, Twin Louvers & Circular Fan Hatch */}
          <g onClick={() => pick('is2-engine')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="28" y="72" width="60" height="58" rx="2" fill={fillOf('is2-engine')} stroke={strokeOf('is2-engine')} strokeWidth={widthOf('is2-engine')} />
            <rect x="54" y="78" width="28" height="18" rx="1.5" fill="none" stroke={strokeOf('is2-engine')} strokeWidth="0.9" />
            <rect x="54" y="106" width="28" height="18" rx="1.5" fill="none" stroke={strokeOf('is2-engine')} strokeWidth="0.9" />
            <circle cx="40" cy="101" r="7" fill="none" stroke={strokeOf('is2-engine')} strokeWidth="1" />
          </g>

          {/* 120 mm Model 1944 Sloped Glacis & Centered Driver Visor */}
          <g onClick={() => pick('is2-glacis')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <polygon
              points="150,69 186,74 186,128 150,133"
              fill={fillOf('is2-glacis')}
              stroke={strokeOf('is2-glacis')}
              strokeWidth={widthOf('is2-glacis')}
            />
            <rect x="160" y="94" width="14" height="14" rx="1.5" fill="none" stroke={strokeOf('is2-glacis')} strokeWidth="1.1" />
          </g>

          {/* Pear-Shaped Sculpted Cast Turret */}
          <g onClick={() => pick('is2-turret')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <path
              d="M 148 83 L 156 93 L 156 109 L 148 119 C 126 135, 92 128, 86 101 C 92 74, 126 67, 148 83 Z"
              fill={fillOf('is2-turret')}
              stroke={strokeOf('is2-turret')}
              strokeWidth={widthOf('is2-turret')}
            />
          </g>

          {/* Commander Cupola, Loader Hatch, Ventilators & DShK */}
          <g onClick={() => pick('is2-cupola')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <circle cx="110" cy="89" r="9.5" fill={fillOf('is2-cupola')} stroke={strokeOf('is2-cupola')} strokeWidth={widthOf('is2-cupola')} />
            <circle cx="114" cy="113" r="7" fill="none" stroke={strokeOf('is2-cupola')} strokeWidth="1" />
            <line x1="94" y1="101" x2="132" y2="101" stroke={strokeOf('is2-cupola')} strokeWidth="1.5" />
          </g>

          {/* 122 mm D-25T Gun + Iconic Double-Baffle T-Shaped Muzzle Brake */}
          <g onClick={() => pick('is2-122mm')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="155" y="96.5" width="96" height="9" rx="1.5" fill={fillOf('is2-122mm')} stroke={strokeOf('is2-122mm')} strokeWidth={widthOf('is2-122mm')} />
            <rect x="251" y="93" width="14" height="16" rx="2" fill={fillOf('is2-122mm')} stroke={strokeOf('is2-122mm')} strokeWidth={widthOf('is2-122mm')} />
          </g>
        </g>

        {/* RIGHT: SIDE ELEVATION VIEW */}
        <g transform="translate(328, 16)">
          <text x="0" y="8" fill="#7dd3fc" fontSize="9" fontFamily="monospace" letterSpacing="1">
            SIDE ELEVATION (HEIGHT 2.73 m)
          </text>

          <line x1="8" y1="186" x2="296" y2="186" stroke="rgba(56,189,248,0.35)" strokeWidth="1.2" />

          {/* Continuous 650 mm Track Loop */}
          <g onClick={() => pick('is2-tracks')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <path
              d="M 24 159 L 184 159 L 194 166 L 178 186 L 38 186 L 20 167 Z"
              fill={fillOf('is2-tracks')}
              stroke={strokeOf('is2-tracks')}
              strokeWidth={widthOf('is2-tracks')}
            />
          </g>

          {/* 6 Dished Road Wheels + 3 Upper Return Rollers + Front Idler + Rear Sprocket */}
          <g onClick={() => pick('is2-wheels')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            {[50, 72, 94, 116, 138, 160].map((cx) => (
              <circle
                key={cx}
                cx={cx}
                cy={176.5}
                r={8.5}
                fill={fillOf('is2-wheels')}
                stroke={strokeOf('is2-wheels')}
                strokeWidth={widthOf('is2-wheels')}
              />
            ))}
            {[66, 105, 144].map((rx) => (
              <circle
                key={rx}
                cx={rx}
                cy={162.5}
                r={3.5}
                fill={fillOf('is2-wheels')}
                stroke={strokeOf('is2-wheels')}
                strokeWidth="1.1"
              />
            ))}
            <circle cx="29" cy="166" r="8.5" fill={fillOf('is2-wheels')} stroke={strokeOf('is2-wheels')} strokeWidth="1.1" />
            <circle cx="185" cy="166" r="8.2" fill={fillOf('is2-wheels')} stroke={strokeOf('is2-wheels')} strokeWidth="1.1" />
          </g>

          {/* Hull & External Cylindrical Fuel Drums */}
          <g onClick={() => pick('is2-hull')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <polygon
              points="18,143 28,125 148,125 186,151 178,157 26,157"
              fill={fillOf('is2-hull')}
              stroke={strokeOf('is2-hull')}
              strokeWidth={widthOf('is2-hull')}
            />
            <rect x="34" y="131" width="24" height="10" rx="4" fill={fillOf('is2-hull')} stroke={strokeOf('is2-hull')} strokeWidth="1" />
            <rect x="64" y="131" width="24" height="10" rx="4" fill={fillOf('is2-hull')} stroke={strokeOf('is2-hull')} strokeWidth="1" />
          </g>

          {/* Engine Deck */}
          <g onClick={() => pick('is2-engine')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <polygon
              points="18,143 28,125 76,125 76,156 26,156"
              fill={fillOf('is2-engine')}
              stroke={strokeOf('is2-engine')}
              strokeWidth={widthOf('is2-engine')}
            />
          </g>

          {/* 120 mm Model 1944 Continuous Sloped Frontal Glacis */}
          <g onClick={() => pick('is2-glacis')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <polygon
              points="146,125 188,151 178,157 146,138"
              fill={fillOf('is2-glacis')}
              stroke={strokeOf('is2-glacis')}
              strokeWidth={widthOf('is2-glacis')}
            />
            <rect x="148" y="121" width="14" height="7" rx="1.5" fill="none" stroke={strokeOf('is2-glacis')} strokeWidth="1" />
          </g>

          {/* Pear-Shaped Cast Turret & Mantlet */}
          <g onClick={() => pick('is2-turret')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <path
              d="M 80 124 C 84 98, 108 92, 144 95 C 155 96, 160 107, 158 124 Z"
              fill={fillOf('is2-turret')}
              stroke={strokeOf('is2-turret')}
              strokeWidth={widthOf('is2-turret')}
            />
            <rect x="155" y="100" width="13" height="18" rx="3" fill={fillOf('is2-turret')} stroke={strokeOf('is2-turret')} strokeWidth={widthOf('is2-turret')} />
          </g>

          {/* Commander Cupola & 12.7 mm DShK AA Gun */}
          <g onClick={() => pick('is2-cupola')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="104" y="83" width="20" height="11" rx="2" fill={fillOf('is2-cupola')} stroke={strokeOf('is2-cupola')} strokeWidth={widthOf('is2-cupola')} />
            <line x1="100" y1="78" x2="146" y2="78" stroke={strokeOf('is2-cupola')} strokeWidth="1.8" />
          </g>

          {/* 122 mm D-25T Gun + Double-Baffle Muzzle Brake */}
          <g onClick={() => pick('is2-122mm')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="168" y="105.5" width="96" height="6.5" rx="1.5" fill={fillOf('is2-122mm')} stroke={strokeOf('is2-122mm')} strokeWidth={widthOf('is2-122mm')} />
            <rect x="264" y="102.5" width="14" height="12.5" rx="2" fill={fillOf('is2-122mm')} stroke={strokeOf('is2-122mm')} strokeWidth={widthOf('is2-122mm')} />
          </g>
        </g>
      </svg>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {(Object.keys(ZONE_LABELS) as Is2ZoneId[]).map((z) => (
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
            {z === 'is2-122mm'
              ? '122 mm Gun'
              : z === 'is2-turret'
                ? 'Cast Turret'
                : z === 'is2-cupola'
                  ? 'Cupola & DShK'
                  : z === 'is2-glacis'
                    ? '120 mm Glacis'
                    : z === 'is2-wheels'
                      ? 'Torsion Wheels'
                      : z === 'is2-tracks'
                        ? '650 mm Tracks'
                        : z === 'is2-engine'
                          ? 'V-2-IS Deck'
                          : 'Hull & Drums'}
          </button>
        ))}
      </div>
    </div>
  );
};
