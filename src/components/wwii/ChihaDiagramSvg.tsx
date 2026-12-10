import React from 'react';
import { cn } from '../../lib/utils';

export type ChihaZoneId =
  | 'chiha-hull'
  | 'chiha-glacis'
  | 'chiha-turret'
  | 'chiha-57mm'
  | 'chiha-cupola'
  | 'chiha-suspension'
  | 'chiha-wheels'
  | 'chiha-tracks'
  | 'chiha-engine';

interface ChihaDiagramSvgProps {
  selectedZone: ChihaZoneId | null;
  onSelectZone: (zone: ChihaZoneId) => void;
  isDarkTheme?: boolean;
}

export const ChihaDiagramSvg: React.FC<ChihaDiagramSvgProps> = ({
  selectedZone,
  onSelectZone,
  isDarkTheme = true,
}) => {
  const getZoneClass = (zone: ChihaZoneId) => {
    const isSel = selectedZone === zone;
    return cn(
      'cursor-pointer transition-all duration-200',
      isSel
        ? 'fill-amber-400/40 stroke-amber-300 stroke-2 filter drop-shadow(0 0 8px rgba(251,191,36,0.6))'
        : isDarkTheme
          ? 'fill-slate-800/60 stroke-cyan-500/50 hover:fill-cyan-500/20 hover:stroke-cyan-400'
          : 'fill-stone-200/80 stroke-amber-700/60 hover:fill-amber-700/20 hover:stroke-amber-600'
    );
  };

  return (
    <div className={cn('p-4 rounded-2xl border relative overflow-hidden', isDarkTheme ? 'bg-slate-950/90 border-slate-800' : 'bg-[#211911]/90 border-amber-900/40')}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
          Type 97 Chi-Ha Orthographic Schematic Blueprint
        </span>
        <span className="text-[11px] opacity-70 font-mono">Click any assembly to inspect</span>
      </div>

      <div className="relative aspect-[16/9] w-full flex items-center justify-center bg-black/40 rounded-xl border border-white/10 p-2">
        <svg viewBox="0 0 800 450" className="w-full h-full">
          <defs>
            <pattern id="chiha-grid" width="30" height="30" patternUnits="userSpaceOnUse">
              <path d="M 30 0 L 0 0 0 30" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="800" height="450" fill="url(#chiha-grid)" />

          {/* Dimension Lines */}
          <g className="opacity-40" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3">
            <line x1="100" y1="60" x2="700" y2="60" />
            <line x1="100" y1="50" x2="100" y2="70" />
            <line x1="700" y1="50" x2="700" y2="70" />
            <text x="400" y="52" textAnchor="middle" fill="currentColor" fontSize="11" fontFamily="monospace">
              Overall Length: 5.55 m · Width: 2.33 m · Weight: 15.0 t
            </text>
          </g>

          {/* Tracks (Left/Right) */}
          <rect
            x="120"
            y="290"
            width="560"
            height="45"
            rx="8"
            className={getZoneClass('chiha-tracks')}
            onClick={() => onSelectZone('chiha-tracks')}
          />
          <text x="400" y="318" textAnchor="middle" fill="currentColor" fontSize="12" fontWeight="bold" pointerEvents="none">
            Continuous Track Assemblies &amp; Drive Sprockets
          </text>

          {/* Bell-Crank Suspension & Bogies */}
          <rect
            x="150"
            y="250"
            width="500"
            height="35"
            rx="6"
            className={getZoneClass('chiha-suspension')}
            onClick={() => onSelectZone('chiha-suspension')}
          />
          <text x="400" y="272" textAnchor="middle" fill="currentColor" fontSize="11" pointerEvents="none">
            Bell-Crank Lever Suspension &amp; Paired Road Wheels
          </text>

          {/* Main Hull */}
          <rect
            x="160"
            y="170"
            width="480"
            height="75"
            rx="10"
            className={getZoneClass('chiha-hull')}
            onClick={() => onSelectZone('chiha-hull')}
          />
          <text x="400" y="210" textAnchor="middle" fill="currentColor" fontSize="13" fontWeight="bold" pointerEvents="none">
            15-Tonne Riveted Combat Hull &amp; Air-Cooled Diesel Bay
          </text>

          {/* Sloped Glacis Plate */}
          <polygon
            points="160,170 240,110 320,170"
            className={getZoneClass('chiha-glacis')}
            onClick={() => onSelectZone('chiha-glacis')}
          />
          <text x="240" y="148" textAnchor="middle" fill="currentColor" fontSize="10" pointerEvents="none">
            Sloped Glacis
          </text>

          {/* Rear Engine Deck */}
          <rect
            x="500"
            y="150"
            width="140"
            height="25"
            className={getZoneClass('chiha-engine')}
            onClick={() => onSelectZone('chiha-engine')}
          />
          <text x="570" y="167" textAnchor="middle" fill="currentColor" fontSize="10" pointerEvents="none">
            Engine Deck
          </text>

          {/* Original Rounded Turret */}
          <circle
            cx="410"
            cy="110"
            r="85"
            className={getZoneClass('chiha-turret')}
            onClick={() => onSelectZone('chiha-turret')}
          />
          <text x="410" y="105" textAnchor="middle" fill="currentColor" fontSize="12" fontWeight="bold" pointerEvents="none">
            Original Type 97 Rounded Turret
          </text>

          {/* 57mm Infantry Howitzer */}
          <rect
            x="485"
            y="98"
            width="110"
            height="18"
            rx="4"
            className={getZoneClass('chiha-57mm')}
            onClick={() => onSelectZone('chiha-57mm')}
          />
          <text x="540" y="111" textAnchor="middle" fill="currentColor" fontSize="10" pointerEvents="none">
            57 mm Howitzer
          </text>

          {/* Offset Cupola */}
          <circle
            cx="370"
            cy="65"
            r="22"
            className={getZoneClass('chiha-cupola')}
            onClick={() => onSelectZone('chiha-cupola')}
          />
          <text x="370" y="69" textAnchor="middle" fill="currentColor" fontSize="9" pointerEvents="none">
            Cupola
          </text>
        </svg>
      </div>
    </div>
  );
};
