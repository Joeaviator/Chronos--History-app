import React from 'react';
import { WwiiEquipment } from '../../data/wwii/types';
import { cn } from '../../lib/utils';

export type T34ZoneId =
  | 'gun-85'
  | 'turret-mantlet'
  | 'cupola'
  | 'glacis-driver'
  | 'christie-wheels'
  | 'tracks'
  | 'engine-deck'
  | 'hull-fuel';

interface T34DiagramSvgProps {
  equipment: WwiiEquipment;
  activeZone?: T34ZoneId;
  onSelectZone?: (zone: T34ZoneId) => void;
  className?: string;
}

const ZONE_LABELS: Record<T34ZoneId, string> = {
  'gun-85': '85 mm ZiS-S-53 L/54.6 Main Gun',
  'turret-mantlet': 'Cast Three-Man Turret & Grab Rails',
  cupola: "Commander's Cupola, Hatches & Ventilators",
  'glacis-driver': '60° Sloped Frontal Glacis & Driver Hatch',
  'christie-wheels': 'Five 830 mm Christie Starfish Road Wheels',
  tracks: '500 mm Continuous Waffle Tracks',
  'engine-deck': 'V-2-34 Diesel Deck, Radiator Grille & Louvers',
  'hull-fuel': '40° Sloped Side Armour & External Fuel Drums',
};

export const T34DiagramSvg: React.FC<T34DiagramSvgProps> = ({
  equipment,
  activeZone,
  onSelectZone,
  className,
}) => {
  const fillOf = (zone: T34ZoneId) =>
    activeZone === zone ? 'rgba(245, 158, 11, 0.36)' : 'rgba(56, 189, 248, 0.10)';
  const strokeOf = (zone: T34ZoneId) =>
    activeZone === zone ? '#fbbf24' : '#38bdf8';
  const widthOf = (zone: T34ZoneId) => (activeZone === zone ? 2.2 : 1.25);

  const pick = (zone: T34ZoneId) => {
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
        aria-label="Soviet T-34-85 orthographic engineering schematic"
      >
        <defs>
          <pattern id="t34-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(56,189,248,0.12)" strokeWidth="0.7" />
          </pattern>
        </defs>

        <rect width="640" height="245" fill="url(#t34-grid)" />
        <line x1="312" y1="12" x2="312" y2="232" stroke="rgba(56,189,248,0.22)" strokeDasharray="4 4" />

        {/* LEFT: TOP PLANFORM VIEW */}
        <g transform="translate(18, 16)">
          <text x="0" y="8" fill="#7dd3fc" fontSize="9" fontFamily="monospace" letterSpacing="1">
            TOP PLANFORM VIEW (8.10 m × 3.00 m)
          </text>

          {/* Left / Right 500 mm Tracks */}
          <g onClick={() => pick('tracks')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="26" y="45" width="166" height="17" rx="2.5" fill={fillOf('tracks')} stroke={strokeOf('tracks')} strokeWidth={widthOf('tracks')} />
            <rect x="26" y="140" width="166" height="17" rx="2.5" fill={fillOf('tracks')} stroke={strokeOf('tracks')} strokeWidth={widthOf('tracks')} />
          </g>

          {/* Sloped Side Hull & Cylindrical Auxiliary Fuel Drums */}
          <g onClick={() => pick('hull-fuel')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <polygon
              points="26,64 176,64 188,72 188,130 176,138 26,138"
              fill={fillOf('hull-fuel')}
              stroke={strokeOf('hull-fuel')}
              strokeWidth={widthOf('hull-fuel')}
            />
            <rect x="44" y="55" width="26" height="7" rx="3" fill={fillOf('hull-fuel')} stroke={strokeOf('hull-fuel')} strokeWidth="1" />
            <rect x="76" y="55" width="26" height="7" rx="3" fill={fillOf('hull-fuel')} stroke={strokeOf('hull-fuel')} strokeWidth="1" />
            <rect x="44" y="140" width="26" height="7" rx="3" fill={fillOf('hull-fuel')} stroke={strokeOf('hull-fuel')} strokeWidth="1" />
          </g>

          {/* Engine Deck Grille & Louvers */}
          <g onClick={() => pick('engine-deck')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="30" y="72" width="58" height="58" rx="2" fill={fillOf('engine-deck')} stroke={strokeOf('engine-deck')} strokeWidth={widthOf('engine-deck')} />
            <rect x="38" y="84" width="38" height="34" rx="1.5" fill="none" stroke={strokeOf('engine-deck')} strokeWidth="1" />
            <line x1="48" y1="84" x2="48" y2="118" stroke={strokeOf('engine-deck')} strokeWidth="0.8" />
            <line x1="60" y1="84" x2="60" y2="118" stroke={strokeOf('engine-deck')} strokeWidth="0.8" />
          </g>

          {/* 60 deg Frontal Glacis & Driver Hatch */}
          <g onClick={() => pick('glacis-driver')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <polygon
              points="154,68 188,72 188,130 154,134"
              fill={fillOf('glacis-driver')}
              stroke={strokeOf('glacis-driver')}
              strokeWidth={widthOf('glacis-driver')}
            />
            <rect x="163" y="76" width="16" height="14" rx="1.5" fill="none" stroke={strokeOf('glacis-driver')} strokeWidth="1" />
            <circle cx="172" cy="119" r="5" fill="none" stroke={strokeOf('glacis-driver')} strokeWidth="1" />
          </g>

          {/* Enlarged Cast 3-Man Turret */}
          <g onClick={() => pick('turret-mantlet')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <path
              d="M 152 80 L 158 92 L 158 110 L 152 122 C 126 136, 94 126, 90 101 C 94 76, 126 66, 152 80 Z"
              fill={fillOf('turret-mantlet')}
              stroke={strokeOf('turret-mantlet')}
              strokeWidth={widthOf('turret-mantlet')}
            />
          </g>

          {/* Commander Cupola, Loader Hatch & Twin Mushroom Vents */}
          <g onClick={() => pick('cupola')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <circle cx="114" cy="90" r="9.5" fill={fillOf('cupola')} stroke={strokeOf('cupola')} strokeWidth={widthOf('cupola')} />
            <circle cx="122" cy="112" r="7" fill="none" stroke={strokeOf('cupola')} strokeWidth="1" />
            <circle cx="101" cy="107" r="3" fill="none" stroke={strokeOf('cupola')} strokeWidth="1" />
          </g>

          {/* Smooth 85 mm ZiS-S-53 Barrel (No Muzzle Brake) */}
          <g onClick={() => pick('gun-85')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="157" y="97.5" width="108" height="7" rx="1.5" fill={fillOf('gun-85')} stroke={strokeOf('gun-85')} strokeWidth={widthOf('gun-85')} />
          </g>
        </g>

        {/* RIGHT: SIDE ELEVATION VIEW */}
        <g transform="translate(328, 16)">
          <text x="0" y="8" fill="#7dd3fc" fontSize="9" fontFamily="monospace" letterSpacing="1">
            SIDE ELEVATION (HEIGHT 2.73 m)
          </text>

          {/* Ground Datum */}
          <line x1="8" y1="186" x2="292" y2="186" stroke="rgba(56,189,248,0.35)" strokeWidth="1.2" />

          {/* Continuous 500 mm Track Perimeter (No Return Rollers) */}
          <g onClick={() => pick('tracks')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <path
              d="M 28 159 L 178 159 L 194 166 L 180 186 L 38 186 L 22 169 Z"
              fill={fillOf('tracks')}
              stroke={strokeOf('tracks')}
              strokeWidth={widthOf('tracks')}
            />
          </g>

          {/* Five Large 830 mm Christie Starfish Road Wheels + Raised Idler + Rear Sprocket */}
          <g onClick={() => pick('christie-wheels')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            {[55, 81, 107, 133, 159].map((cx) => (
              <circle
                key={cx}
                cx={cx}
                cy={173}
                r={11.5}
                fill={fillOf('christie-wheels')}
                stroke={strokeOf('christie-wheels')}
                strokeWidth={widthOf('christie-wheels')}
              />
            ))}
            <circle cx="33" cy="166" r="8.5" fill={fillOf('christie-wheels')} stroke={strokeOf('christie-wheels')} strokeWidth="1.1" />
            <circle cx="185" cy="163" r="8.5" fill={fillOf('christie-wheels')} stroke={strokeOf('christie-wheels')} strokeWidth="1.1" />
          </g>

          {/* Sloped Side Hull & External Fuel Drums */}
          <g onClick={() => pick('hull-fuel')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <polygon
              points="20,143 32,124 148,124 190,149 180,156 28,156"
              fill={fillOf('hull-fuel')}
              stroke={strokeOf('hull-fuel')}
              strokeWidth={widthOf('hull-fuel')}
            />
            <rect x="42" y="131" width="28" height="10" rx="4" fill={fillOf('hull-fuel')} stroke={strokeOf('hull-fuel')} strokeWidth="1" />
            <rect x="75" y="131" width="28" height="10" rx="4" fill={fillOf('hull-fuel')} stroke={strokeOf('hull-fuel')} strokeWidth="1" />
          </g>

          {/* Rear Engine Deck & Transom */}
          <g onClick={() => pick('engine-deck')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <polygon
              points="20,143 32,124 72,124 72,155 28,155"
              fill={fillOf('engine-deck')}
              stroke={strokeOf('engine-deck')}
              strokeWidth={widthOf('engine-deck')}
            />
          </g>

          {/* 60 deg Frontal Glacis & Driver Hatch */}
          <g onClick={() => pick('glacis-driver')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <polygon
              points="148,124 190,149 181,156 148,136"
              fill={fillOf('glacis-driver')}
              stroke={strokeOf('glacis-driver')}
              strokeWidth={widthOf('glacis-driver')}
            />
          </g>

          {/* Cast Three-Man Turret */}
          <g onClick={() => pick('turret-mantlet')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <path
              d="M 86 123 C 89 98, 108 92, 144 94 C 156 95, 162 106, 160 123 Z"
              fill={fillOf('turret-mantlet')}
              stroke={strokeOf('turret-mantlet')}
              strokeWidth={widthOf('turret-mantlet')}
            />
            <rect x="157" y="100" width="12" height="17" rx="3" fill={fillOf('turret-mantlet')} stroke={strokeOf('turret-mantlet')} strokeWidth={widthOf('turret-mantlet')} />
          </g>

          {/* Commander Cupola */}
          <g onClick={() => pick('cupola')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="108" y="83" width="21" height="11" rx="2" fill={fillOf('cupola')} stroke={strokeOf('cupola')} strokeWidth={widthOf('cupola')} />
          </g>

          {/* 85 mm ZiS-S-53 Barrel */}
          <g onClick={() => pick('gun-85')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="169" y="105" width="106" height="6" rx="1.5" fill={fillOf('gun-85')} stroke={strokeOf('gun-85')} strokeWidth={widthOf('gun-85')} />
          </g>
        </g>
      </svg>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {(Object.keys(ZONE_LABELS) as T34ZoneId[]).map((z) => (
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
            {z === 'gun-85'
              ? '85 mm Gun'
              : z === 'turret-mantlet'
                ? 'Cast Turret'
                : z === 'cupola'
                  ? 'Cupola'
                  : z === 'glacis-driver'
                    ? '60° Glacis'
                    : z === 'christie-wheels'
                      ? 'Christie Wheels'
                      : z === 'tracks'
                        ? '500 mm Tracks'
                        : z === 'engine-deck'
                          ? 'V-2-34 Deck'
                          : 'Side Fuel'}
          </button>
        ))}
      </div>
    </div>
  );
};
