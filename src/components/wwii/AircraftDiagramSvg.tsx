import React from 'react';
import { WwiiEquipment, WwiiEquipmentComponent } from '../../data/wwii/types';
import { cn } from '../../lib/utils';

type DiagramZone = NonNullable<WwiiEquipmentComponent['diagramZone']>;

interface AircraftDiagramSvgProps {
  equipment: WwiiEquipment;
  activeZone?: DiagramZone;
  onSelectZone?: (zone: DiagramZone) => void;
  className?: string;
  compact?: boolean;
}

const ZONE_LABELS: Record<DiagramZone, string> = {
  cockpit: 'Cockpit & Glazing',
  fuselage: 'Fuselage & Internal Bay',
  wings: 'Main Wings & Flight Surfaces',
  nacelles: 'Engine Nacelles / Cowling',
  propellers: 'Propeller Assemblies',
  tail: 'Tail Fin & Stabilizer',
  gear: 'Undercarriage / Landing Gear',
};

export const AircraftDiagramSvg: React.FC<AircraftDiagramSvgProps> = ({
  equipment,
  activeZone,
  onSelectZone,
  className,
  compact = false,
}) => {
  const isFourEngine =
    equipment.geometryProfile === 'bomber-4eng' ||
    equipment.geometryProfile === 'bomber-twin-tail';
  const isTwinTail = equipment.geometryProfile === 'bomber-twin-tail';

  const zoneFill = (zone: DiagramZone) =>
    activeZone === zone
      ? 'rgba(245, 158, 11, 0.34)'
      : 'rgba(56, 189, 248, 0.10)';
  const zoneStroke = (zone: DiagramZone) =>
    activeZone === zone ? '#fbbf24' : '#38bdf8';
  const zoneWidth = (zone: DiagramZone) => (activeZone === zone ? 2.4 : 1.3);

  const handleZoneClick = (zone: DiagramZone) => {
    if (onSelectZone) onSelectZone(zone);
  };

  return (
    <div
      className={cn(
        'rounded-xl border border-sky-900/60 bg-[#061322] p-3 text-sky-100 select-none',
        className
      )}
    >
      <div className="flex items-center justify-between gap-2 mb-2 text-[10px] font-mono uppercase tracking-wider text-sky-300/90">
        <span>
          Orthographic Planform &amp; Profile Schematic · {equipment.designation}
        </span>
        {activeZone && (
          <span className="text-amber-300 font-bold">
            Active: {ZONE_LABELS[activeZone]}
          </span>
        )}
      </div>

      <svg
        viewBox="0 0 640 270"
        className="w-full h-auto block"
        role="img"
        aria-label={`${equipment.name} labelled engineering schematic`}
      >
        <defs>
          <pattern
            id={`grid-${equipment.id}`}
            width="20"
            height="20"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 20 0 L 0 0 0 20"
              fill="none"
              stroke="rgba(56,189,248,0.12)"
              strokeWidth="0.7"
            />
          </pattern>
        </defs>

        <rect width="640" height="270" fill={`url(#grid-${equipment.id})`} />
        <line
          x1="340"
          y1="14"
          x2="340"
          y2="254"
          stroke="rgba(56,189,248,0.22)"
          strokeDasharray="4 4"
        />

        {/* LEFT HALF: TOP PLANFORM VIEW */}
        <g transform="translate(175, 138)">
          <text
            x="-158"
            y="-116"
            fill="#7dd3fc"
            fontSize="9"
            fontFamily="monospace"
            letterSpacing="1"
          >
            TOP PLANFORM VIEW
          </text>

          {/* Main Wings */}
          <g
            onClick={() => handleZoneClick('wings')}
            className={onSelectZone ? 'cursor-pointer' : undefined}
          >
            <path
              d={
                isFourEngine
                  ? 'M -16 -24 L -138 -8 L -138 14 L -16 26 Z M 16 -24 L 138 -8 L 138 14 L 16 26 Z'
                  : 'M -13 -22 L -122 -6 L -122 14 L -13 22 Z M 13 -22 L 122 -6 L 122 14 L 13 22 Z'
              }
              fill={zoneFill('wings')}
              stroke={zoneStroke('wings')}
              strokeWidth={zoneWidth('wings')}
            />
          </g>

          {/* Engine Nacelles */}
          <g
            onClick={() => handleZoneClick('nacelles')}
            className={onSelectZone ? 'cursor-pointer' : undefined}
          >
            {isFourEngine ? (
              <>
                {[-82, -44, 44, 82].map((nx) => (
                  <rect
                    key={nx}
                    x={nx - 7}
                    y={Math.abs(nx) > 60 ? -36 : -40}
                    width="14"
                    height="36"
                    rx="4"
                    fill={zoneFill('nacelles')}
                    stroke={zoneStroke('nacelles')}
                    strokeWidth={zoneWidth('nacelles')}
                  />
                ))}
              </>
            ) : (
              <rect
                x="-11"
                y="-86"
                width="22"
                height="30"
                rx="6"
                fill={zoneFill('nacelles')}
                stroke={zoneStroke('nacelles')}
                strokeWidth={zoneWidth('nacelles')}
              />
            )}
          </g>

          {/* Propellers */}
          <g
            onClick={() => handleZoneClick('propellers')}
            className={onSelectZone ? 'cursor-pointer' : undefined}
          >
            {isFourEngine ? (
              [-82, -44, 44, 82].map((nx) => {
                const py = Math.abs(nx) > 60 ? -40 : -44;
                return (
                  <g key={nx}>
                    <line
                      x1={nx - 16}
                      y1={py}
                      x2={nx + 16}
                      y2={py}
                      stroke={zoneStroke('propellers')}
                      strokeWidth={activeZone === 'propellers' ? 3 : 2}
                    />
                    <circle
                      cx={nx}
                      cy={py - 2}
                      r="3"
                      fill={zoneFill('propellers')}
                      stroke={zoneStroke('propellers')}
                    />
                  </g>
                );
              })
            ) : (
              <g>
                <line
                  x1="-22"
                  y1="-92"
                  x2="22"
                  y2="-92"
                  stroke={zoneStroke('propellers')}
                  strokeWidth={activeZone === 'propellers' ? 3 : 2}
                />
                <circle
                  cx="0"
                  cy="-94"
                  r="4"
                  fill={zoneFill('propellers')}
                  stroke={zoneStroke('propellers')}
                />
              </g>
            )}
          </g>

          {/* Fuselage */}
          <g
            onClick={() => handleZoneClick('fuselage')}
            className={onSelectZone ? 'cursor-pointer' : undefined}
          >
            <path
              d={
                isFourEngine
                  ? 'M 0 -92 C 13 -88 15 -56 15 -28 L 14 58 L 6 102 L -6 102 L -14 58 L -15 -28 C -15 -56 -13 -88 0 -92 Z'
                  : 'M 0 -86 C 10 -80 12 -52 12 -20 L 9 62 L 4 98 L -4 98 L -9 62 L -12 -20 C -12 -52 -10 -80 0 -86 Z'
              }
              fill={zoneFill('fuselage')}
              stroke={zoneStroke('fuselage')}
              strokeWidth={zoneWidth('fuselage')}
            />
          </g>

          {/* Cockpit */}
          <g
            onClick={() => handleZoneClick('cockpit')}
            className={onSelectZone ? 'cursor-pointer' : undefined}
          >
            <rect
              x={isFourEngine ? -8 : -6}
              y={isFourEngine ? -66 : -22}
              width={isFourEngine ? 16 : 12}
              height={isFourEngine ? 22 : 24}
              rx="6"
              fill={zoneFill('cockpit')}
              stroke={zoneStroke('cockpit')}
              strokeWidth={zoneWidth('cockpit')}
            />
          </g>

          {/* Tail Assembly */}
          <g
            onClick={() => handleZoneClick('tail')}
            className={onSelectZone ? 'cursor-pointer' : undefined}
          >
            <path
              d={
                isFourEngine
                  ? 'M -8 76 L -48 84 L -48 98 L -6 98 L 6 98 L 48 98 L 48 84 L 8 76 Z'
                  : 'M -5 74 L -36 82 L -36 94 L -4 96 L 4 96 L 36 94 L 36 82 L 5 74 Z'
              }
              fill={zoneFill('tail')}
              stroke={zoneStroke('tail')}
              strokeWidth={zoneWidth('tail')}
            />
            {isTwinTail && (
              <>
                <rect
                  x="-51"
                  y="78"
                  width="6"
                  height="24"
                  rx="2"
                  fill={zoneFill('tail')}
                  stroke={zoneStroke('tail')}
                  strokeWidth={zoneWidth('tail')}
                />
                <rect
                  x="45"
                  y="78"
                  width="6"
                  height="24"
                  rx="2"
                  fill={zoneFill('tail')}
                  stroke={zoneStroke('tail')}
                  strokeWidth={zoneWidth('tail')}
                />
              </>
            )}
          </g>

          {/* Landing Gear (Planform wheel footprints) */}
          <g
            onClick={() => handleZoneClick('gear')}
            className={onSelectZone ? 'cursor-pointer' : undefined}
          >
            <rect
              x={isFourEngine ? -48 : -28}
              y="-14"
              width="7"
              height="16"
              rx="3"
              fill={zoneFill('gear')}
              stroke={zoneStroke('gear')}
              strokeWidth={zoneWidth('gear')}
            />
            <rect
              x={isFourEngine ? 41 : 21}
              y="-14"
              width="7"
              height="16"
              rx="3"
              fill={zoneFill('gear')}
              stroke={zoneStroke('gear')}
              strokeWidth={zoneWidth('gear')}
            />
          </g>
        </g>

        {/* RIGHT HALF: SIDE PROFILE ELEVATION */}
        <g transform="translate(490, 145)">
          <text
            x="-135"
            y="-123"
            fill="#7dd3fc"
            fontSize="9"
            fontFamily="monospace"
            letterSpacing="1"
          >
            SIDE ELEVATION &amp; CALLOUTS
          </text>

          {/* Fuselage Profile */}
          <path
            onClick={() => handleZoneClick('fuselage')}
            d={
              isFourEngine
                ? 'M -112 -4 C -106 -18 -72 -22 -24 -22 L 74 -14 L 114 -6 L 114 8 L 72 12 L -32 18 C -78 18 -106 10 -112 -4 Z'
                : 'M -105 -4 C -92 -16 -52 -18 -8 -18 L 74 -10 L 106 -4 L 106 6 L 72 10 L -20 15 C -68 15 -95 8 -105 -4 Z'
            }
            fill={zoneFill('fuselage')}
            stroke={zoneStroke('fuselage')}
            strokeWidth={zoneWidth('fuselage')}
            className={onSelectZone ? 'cursor-pointer' : undefined}
          />

          {/* Cockpit Profile */}
          <path
            onClick={() => handleZoneClick('cockpit')}
            d={
              isFourEngine
                ? 'M -74 -20 L -64 -34 L -36 -34 L -26 -20 Z'
                : 'M -34 -18 C -24 -32 8 -32 20 -16 Z'
            }
            fill={zoneFill('cockpit')}
            stroke={zoneStroke('cockpit')}
            strokeWidth={zoneWidth('cockpit')}
            className={onSelectZone ? 'cursor-pointer' : undefined}
          />

          {/* Tail Fin Profile */}
          <path
            onClick={() => handleZoneClick('tail')}
            d={
              isTwinTail
                ? 'M 86 -36 C 98 -38 112 -28 114 -8 L 114 14 C 102 18 88 12 86 -4 Z'
                : 'M 72 -10 L 96 -52 L 112 -48 L 110 -4 Z'
            }
            fill={zoneFill('tail')}
            stroke={zoneStroke('tail')}
            strokeWidth={zoneWidth('tail')}
            className={onSelectZone ? 'cursor-pointer' : undefined}
          />

          {/* Engine / Prop Profile */}
          <g
            onClick={() => handleZoneClick('nacelles')}
            className={onSelectZone ? 'cursor-pointer' : undefined}
          >
            <rect
              x={isFourEngine ? -56 : -106}
              y={isFourEngine ? -8 : -13}
              width="28"
              height="18"
              rx="4"
              fill={zoneFill('nacelles')}
              stroke={zoneStroke('nacelles')}
              strokeWidth={zoneWidth('nacelles')}
            />
          </g>
          <line
            onClick={() => handleZoneClick('propellers')}
            x1={isFourEngine ? -60 : -110}
            y1="-28"
            x2={isFourEngine ? -60 : -110}
            y2="24"
            stroke={zoneStroke('propellers')}
            strokeWidth={activeZone === 'propellers' ? 3 : 2}
            className={onSelectZone ? 'cursor-pointer' : undefined}
          />

          {/* Undercarriage Profile */}
          <g
            onClick={() => handleZoneClick('gear')}
            className={onSelectZone ? 'cursor-pointer' : undefined}
          >
            <line
              x1="-38"
              y1="14"
              x2="-42"
              y2="46"
              stroke={zoneStroke('gear')}
              strokeWidth={zoneWidth('gear')}
            />
            <circle
              cx="-42"
              cy="48"
              r="9"
              fill={zoneFill('gear')}
              stroke={zoneStroke('gear')}
              strokeWidth={zoneWidth('gear')}
            />
            <line
              x1="96"
              y1="10"
              x2="98"
              y2="34"
              stroke={zoneStroke('gear')}
              strokeWidth={zoneWidth('gear')}
            />
            <circle
              cx="98"
              cy="37"
              r="4.5"
              fill={zoneFill('gear')}
              stroke={zoneStroke('gear')}
              strokeWidth={zoneWidth('gear')}
            />
          </g>

          {/* Compact Callout Labels */}
          {!compact && (
            <g fill="#bae6fd" fontSize="8.5" fontFamily="monospace">
              <text x="-76" y="-44">
                1. Cockpit
              </text>
              <text x="-126" y="-36">
                2. Props
              </text>
              <text x="-20" y="-42">
                3. Fuselage
              </text>
              <text x="68" y="-60">
                4. Tail Fin
              </text>
              <text x="-72" y="66">
                5. Undercarriage
              </text>
            </g>
          )}
        </g>
      </svg>

      {!compact && onSelectZone && (
        <div className="mt-2 pt-2 border-t border-sky-900/50 flex flex-wrap gap-1.5">
          {(Object.keys(ZONE_LABELS) as DiagramZone[]).map((zone) => (
            <button
              key={zone}
              type="button"
              onClick={() => handleZoneClick(zone)}
              className={cn(
                'px-2 py-0.5 rounded text-[10px] font-mono border transition-colors cursor-pointer',
                activeZone === zone
                  ? 'bg-amber-500 text-stone-950 border-amber-300 font-bold'
                  : 'border-sky-800/80 text-sky-300 hover:border-sky-400'
              )}
            >
              {ZONE_LABELS[zone]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
