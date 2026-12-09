import React from 'react';
import { WwiiEquipment } from '../../data/wwii/types';
import { cn } from '../../lib/utils';

export type ChurchillZoneId =
  | 'gun-75'
  | 'turret-152'
  | 'cupola'
  | 'glacis-152'
  | 'bogies-11'
  | 'tracks'
  | 'engine-deck'
  | 'hull-doors';

interface ChurchillDiagramSvgProps {
  equipment: WwiiEquipment;
  activeZone?: ChurchillZoneId;
  onSelectZone?: (zone: ChurchillZoneId) => void;
  className?: string;
}

const ZONE_LABELS: Record<ChurchillZoneId, string> = {
  'gun-75': '75 mm Ordnance QF Mk V Gun & Counterweight Collar',
  'turret-152': '152 mm Composite Cast/Welded Turret & Rotor Mantlet',
  cupola: 'All-Round Vision Cupola, Periscopes & Rear Bustle Bin',
  'glacis-152': '152 mm Vertical Nose Plate, Driver Visor & Bow Besa MG',
  'bogies-11': '11-Wheel Coil-Spring Bogies, Front Idler & Rear Sprocket',
  tracks: '20.5-Inch (521 mm) Wrap-Around Continuous Track Horns',
  'engine-deck': 'Twin-Six Engine Deck, Side Air Louvres & Silencer',
  'hull-doors': 'Box Welded Panniers & Circular Side Escape Doors',
};

export const ChurchillDiagramSvg: React.FC<ChurchillDiagramSvgProps> = ({
  equipment,
  activeZone,
  onSelectZone,
  className,
}) => {
  const fillOf = (zone: ChurchillZoneId) =>
    activeZone === zone ? 'rgba(245, 158, 11, 0.36)' : 'rgba(56, 189, 248, 0.10)';
  const strokeOf = (zone: ChurchillZoneId) =>
    activeZone === zone ? '#fbbf24' : '#38bdf8';
  const widthOf = (zone: ChurchillZoneId) => (activeZone === zone ? 2.2 : 1.25);

  const pick = (zone: ChurchillZoneId) => {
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
        aria-label="British Churchill Mk VII orthographic engineering schematic"
      >
        <defs>
          <pattern id="churchill-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(56,189,248,0.12)" strokeWidth="0.7" />
          </pattern>
        </defs>

        <rect width="640" height="245" fill="url(#churchill-grid)" />
        <line x1="316" y1="12" x2="316" y2="232" stroke="rgba(56,189,248,0.22)" strokeDasharray="4 4" />

        {/* LEFT: TOP PLANFORM VIEW */}
        <g transform="translate(16, 16)">
          <text x="0" y="8" fill="#7dd3fc" fontSize="9" fontFamily="monospace" letterSpacing="1">
            TOP PLANFORM VIEW (7.44 m × 3.25 m)
          </text>

          {/* Left / Right Long Wrap-Around Track Horns */}
          <g onClick={() => pick('tracks')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="20" y="38" width="212" height="22" rx="3" fill={fillOf('tracks')} stroke={strokeOf('tracks')} strokeWidth={widthOf('tracks')} />
            <rect x="20" y="142" width="212" height="22" rx="3" fill={fillOf('tracks')} stroke={strokeOf('tracks')} strokeWidth={widthOf('tracks')} />
          </g>

          {/* Central Box Hull & Top Pannier Stowage Bins */}
          <g onClick={() => pick('hull-doors')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="30" y="62" width="182" height="78" rx="3" fill={fillOf('hull-doors')} stroke={strokeOf('hull-doors')} strokeWidth={widthOf('hull-doors')} />
            {/* Side pannier stowage lockers */}
            <rect x="104" y="42" width="32" height="14" rx="1.5" fill={fillOf('hull-doors')} stroke={strokeOf('hull-doors')} strokeWidth="1" />
            <rect x="104" y="146" width="32" height="14" rx="1.5" fill={fillOf('hull-doors')} stroke={strokeOf('hull-doors')} strokeWidth="1" />
          </g>

          {/* Twin-Six Engine Deck, Radiator Louvers & Rear Silencer */}
          <g onClick={() => pick('engine-deck')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="34" y="68" width="62" height="66" rx="2" fill={fillOf('engine-deck')} stroke={strokeOf('engine-deck')} strokeWidth={widthOf('engine-deck')} />
            <line x1="46" y1="74" x2="46" y2="128" stroke={strokeOf('engine-deck')} strokeWidth="0.9" />
            <line x1="56" y1="74" x2="56" y2="128" stroke={strokeOf('engine-deck')} strokeWidth="0.9" />
            <line x1="66" y1="74" x2="66" y2="128" stroke={strokeOf('engine-deck')} strokeWidth="0.9" />
            <rect x="74" y="74" width="16" height="24" rx="1" fill="none" stroke={strokeOf('engine-deck')} strokeWidth="0.9" />
            <rect x="74" y="104" width="16" height="24" rx="1" fill="none" stroke={strokeOf('engine-deck')} strokeWidth="0.9" />
          </g>

          {/* 152mm Vertical Driver/Co-Driver Glacis & Front Hatches */}
          <g onClick={() => pick('glacis-152')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="178" y="65" width="32" height="72" rx="2" fill={fillOf('glacis-152')} stroke={strokeOf('glacis-152')} strokeWidth={widthOf('glacis-152')} />
            <rect x="182" y="72" width="16" height="16" rx="1.5" fill="none" stroke={strokeOf('glacis-152')} strokeWidth="1" />
            <rect x="182" y="114" width="16" height="16" rx="1.5" fill="none" stroke={strokeOf('glacis-152')} strokeWidth="1" />
            <circle cx="209" cy="116" r="3" fill={strokeOf('glacis-152')} />
          </g>

          {/* 152mm Cast/Welded Turret + Rear Bustle Stowage Bin */}
          <g onClick={() => pick('turret-152')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="86" y="78" width="14" height="46" rx="2" fill={fillOf('turret-152')} stroke={strokeOf('turret-152')} strokeWidth="1" />
            <path
              d="M100 72 L152 72 Q170 76 170 101 Q170 126 152 130 L100 130 Z"
              fill={fillOf('turret-152')}
              stroke={strokeOf('turret-152')}
              strokeWidth={widthOf('turret-152')}
            />
          </g>

          {/* Cylindrical All-Round Cupola & Loader Roof Hatch */}
          <g onClick={() => pick('cupola')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <circle cx="122" cy="88" r="11" fill={fillOf('cupola')} stroke={strokeOf('cupola')} strokeWidth={widthOf('cupola')} />
            <rect x="115" y="106" width="14" height="15" rx="2" fill={fillOf('cupola')} stroke={strokeOf('cupola')} strokeWidth="1" />
          </g>

          {/* 75mm ROQF Mk V Gun & Counterweight */}
          <g onClick={() => pick('gun-75')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="168" y="96" width="76" height="9" rx="1.5" fill={fillOf('gun-75')} stroke={strokeOf('gun-75')} strokeWidth={widthOf('gun-75')} />
            <rect x="235" y="94" width="11" height="13" rx="1.5" fill={fillOf('gun-75')} stroke={strokeOf('gun-75')} strokeWidth={widthOf('gun-75')} />
          </g>

          <line x1="20" y1="184" x2="246" y2="184" stroke="#38bdf8" strokeWidth="0.9" strokeDasharray="3 2" />
          <text x="133" y="198" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
            7.44 m (24 ft 5 in) OVERALL LENGTH · 3.25 m WIDTH
          </text>
        </g>

        {/* RIGHT: SIDE ELEVATION VIEW */}
        <g transform="translate(332, 16)">
          <text x="0" y="8" fill="#7dd3fc" fontSize="9" fontFamily="monospace" letterSpacing="1">
            SIDE PROFILE (2.49 m HEIGHT · 11 BOGIE WHEELS)
          </text>

          <line x1="8" y1="172" x2="286" y2="172" stroke="rgba(56,189,248,0.45)" strokeWidth="1.2" />

          {/* Long Wrap-Around Continuous Track Loop */}
          <g onClick={() => pick('tracks')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <polygon
              points="16,136 28,116 218,116 232,136 214,171 34,171"
              fill={fillOf('tracks')}
              stroke={strokeOf('tracks')}
              strokeWidth={widthOf('tracks')}
            />
          </g>

          {/* 11 Small Road Wheels + Raised Rear Drive Sprocket + Raised Front Idler */}
          <g onClick={() => pick('bogies-11')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <circle cx="28" cy="134" r="10" fill={fillOf('bogies-11')} stroke={strokeOf('bogies-11')} strokeWidth="1.2" />
            <circle cx="218" cy="134" r="10" fill={fillOf('bogies-11')} stroke={strokeOf('bogies-11')} strokeWidth="1.2" />
            {[46, 61, 76, 91, 106, 121, 136, 151, 166, 181, 196].map((wx, idx) => (
              <circle
                key={wx}
                cx={wx}
                cy={idx === 0 || idx === 10 ? 156 : 162}
                r="6.2"
                fill={fillOf('bogies-11')}
                stroke={strokeOf('bogies-11')}
                strokeWidth={widthOf('bogies-11')}
              />
            ))}
          </g>

          {/* Box Hull Panniers + Circular Side Escape Door */}
          <g onClick={() => pick('hull-doors')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <polygon
              points="26,120 34,104 206,104 214,116 214,132 26,132"
              fill={fillOf('hull-doors')}
              stroke={strokeOf('hull-doors')}
              strokeWidth={widthOf('hull-doors')}
            />
            <circle cx="150" cy="136" r="11" fill={fillOf('hull-doors')} stroke={strokeOf('hull-doors')} strokeWidth={widthOf('hull-doors')} />
          </g>

          {/* 152mm Vertical Driver Nose & Upper Glacis */}
          <g onClick={() => pick('glacis-152')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <polygon
              points="188,104 208,116 208,136 188,136"
              fill={fillOf('glacis-152')}
              stroke={strokeOf('glacis-152')}
              strokeWidth={widthOf('glacis-152')}
            />
          </g>

          {/* Twin-Six Engine Deck & Side Air Louvre */}
          <g onClick={() => pick('engine-deck')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="34" y="101" width="54" height="8" rx="1" fill={fillOf('engine-deck')} stroke={strokeOf('engine-deck')} strokeWidth={widthOf('engine-deck')} />
            <rect x="74" y="128" width="32" height="13" rx="1.5" fill={fillOf('engine-deck')} stroke={strokeOf('engine-deck')} strokeWidth="1" />
          </g>

          {/* 152mm Composite Turret + Rear Stowage Bin */}
          <g onClick={() => pick('turret-152')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="66" y="75" width="22" height="20" rx="1.5" fill={fillOf('turret-152')} stroke={strokeOf('turret-152')} strokeWidth="1.1" />
            <path
              d="M88 103 L92 68 L156 68 L161 103 Z"
              fill={fillOf('turret-152')}
              stroke={strokeOf('turret-152')}
              strokeWidth={widthOf('turret-152')}
            />
          </g>

          {/* All-Round Cylindrical Cupola */}
          <g onClick={() => pick('cupola')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="106" y="57" width="24" height="11" rx="2" fill={fillOf('cupola')} stroke={strokeOf('cupola')} strokeWidth={widthOf('cupola')} />
          </g>

          {/* 75mm ROQF Mk V Barrel + Cylindrical Counterweight */}
          <g onClick={() => pick('gun-75')} className={onSelectZone ? 'cursor-pointer' : undefined}>
            <rect x="160" y="78" width="12" height="14" rx="2" fill={fillOf('gun-75')} stroke={strokeOf('gun-75')} strokeWidth={widthOf('gun-75')} />
            <rect x="172" y="81.5" width="60" height="6.5" rx="1" fill={fillOf('gun-75')} stroke={strokeOf('gun-75')} strokeWidth={widthOf('gun-75')} />
            <rect x="224" y="79" width="12" height="11" rx="1.5" fill={fillOf('gun-75')} stroke={strokeOf('gun-75')} strokeWidth={widthOf('gun-75')} />
          </g>

          <text x="148" y="198" textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
            75 mm ROQF Mk V · 152 mm FRONTAL ARMOUR · 40.6 TONNES
          </text>
        </g>
      </svg>
    </div>
  );
};
