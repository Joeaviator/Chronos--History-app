import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  MapPin,
  Shield,
  Anchor,
  Plane,
  Crosshair,
  Flame,
  Flag,
  Landmark,
  X,
  ArrowRight,
  Users,
  Calendar,
  BookOpen,
} from 'lucide-react';
import { useApp } from '../Layout';
import { cn } from '../../lib/utils';
import {
  WWII_MAP_LOCATIONS,
  WWII_TIMELINE_EVENTS,
  WWII_YEAR_SNAPSHOTS,
} from '../../data/wwii/libraryAndTimeline';
import { WWII_ARCHIVAL_PLATES } from '../../data/wwii/archivalAssets';
import { WwiiMapCategory, WwiiMapLocation } from '../../data/wwii/types';

export interface WwiiMapProps {
  initialLocationId?: string | null;
  initialYear?: number | null;
  onOpenBattle: (battleId: string) => void;
  onOpenFigure: (figureId: string) => void;
  onOpenTimelineEvent: (eventId: string) => void;
}

const CATEGORY_META: Record<
  WwiiMapCategory,
  { label: string; colorHex: string; icon: React.ReactNode }
> = {
  land: { label: 'Land Campaigns', colorHex: '#d97706', icon: <Shield size={13} /> },
  naval: { label: 'Naval Campaigns', colorHex: '#38bdf8', icon: <Anchor size={13} /> },
  air: { label: 'Air Campaigns', colorHex: '#a78bfa', icon: <Plane size={13} /> },
  battle: { label: 'Major Battles', colorHex: '#ef4444', icon: <Crosshair size={13} /> },
  resistance: { label: 'Resistance Movements', colorHex: '#f59e0b', icon: <Flame size={13} /> },
  liberation: { label: 'Liberation Events', colorHex: '#10b981', icon: <Flag size={13} /> },
  site: { label: 'Historical Sites', colorHex: '#cbd5e1', icon: <Landmark size={13} /> },
};

const ALL_CATEGORIES = Object.keys(CATEGORY_META) as WwiiMapCategory[];

const FACTION_COLORS: Record<string, { fill: string; stroke: string; label: string }> = {
  axis: { fill: 'rgba(185, 28, 28, 0.24)', stroke: '#ef4444', label: 'Axis / Occupied Territory' },
  allies: { fill: 'rgba(14, 165, 233, 0.22)', stroke: '#38bdf8', label: 'Western Allies & Commonwealth' },
  soviet: { fill: 'rgba(234, 88, 12, 0.22)', stroke: '#f97316', label: 'Soviet Union' },
  contested: { fill: 'rgba(234, 179, 8, 0.25)', stroke: '#eab308', label: 'Active Contested Front' },
};

/**
 * Equirectangular projection world coastline outlines in 1000x500 SVG space.
 * Derived mathematically via x = ((lon+180)/360)*1000, y = ((90-lat)/180)*500
 * so every latitude/longitude location marker aligns accurately.
 */
export const WORLD_LANDMASS_PATHS: { id: string; name: string; d: string }[] = [
  {
    id: 'na',
    name: 'North America',
    d: 'M38,65 L95,55 L175,45 L245,35 L305,40 L345,55 L322,95 L298,125 L278,158 L255,172 L238,195 L218,198 L205,215 L228,228 L200,222 L175,180 L150,145 L125,112 L95,98 L45,88 Z',
  },
  {
    id: 'greenland',
    name: 'Greenland',
    d: 'M340,22 L405,18 L435,38 L398,74 L358,76 L345,52 Z',
  },
  {
    id: 'sa',
    name: 'South America',
    d: 'M278,218 L322,224 L365,248 L396,268 L392,305 L358,348 L330,392 L315,402 L302,360 L292,300 L272,258 Z',
  },
  {
    id: 'uk-ireland',
    name: 'Great Britain & Ireland',
    d: 'M483,93 L497,88 L504,104 L496,112 L485,111 Z M474,98 L482,97 L482,108 L474,107 Z',
  },
  {
    id: 'europe',
    name: 'Continental Europe',
    d: 'M482,126 L496,112 L515,105 L535,100 L522,82 L542,56 L575,52 L595,68 L572,92 L582,108 L565,122 L545,135 L536,146 L526,132 L512,132 L498,138 L478,144 L474,134 Z',
  },
  {
    id: 'africa',
    name: 'Africa',
    d: 'M454,158 L488,150 L535,152 L588,162 L605,195 L635,222 L615,260 L592,305 L562,344 L542,342 L525,295 L515,242 L475,232 L452,202 Z',
  },
  {
    id: 'eurasia-main',
    name: 'Eurasia (Russia, Middle East, India, China & SE Asia)',
    d: 'M575,52 L660,46 L760,44 L860,52 L945,62 L975,78 L930,98 L895,110 L862,135 L832,162 L815,195 L790,248 L772,215 L756,192 L725,212 L712,232 L690,202 L652,195 L638,215 L608,200 L595,165 L580,148 L565,122 L575,85 Z',
  },
  {
    id: 'japan',
    name: 'Japanese Archipelago',
    d: 'M892,130 L903,144 L892,158 L874,165 L868,156 L882,146 Z',
  },
  {
    id: 'maritime-se-asia',
    name: 'Philippines & Maritime SE Asia',
    d: 'M836,202 L852,205 L850,235 L838,230 Z M780,248 L818,262 L840,278 L792,272 Z M835,246 L868,248 L866,268 L835,266 Z M902,268 L942,278 L938,292 L898,280 Z',
  },
  {
    id: 'australia-nz',
    name: 'Australia & New Zealand',
    d: 'M815,302 L868,295 L916,322 L905,360 L852,364 L814,344 Z M968,360 L982,366 L970,394 L956,386 Z',
  },
];

export const WwiiInteractiveMap: React.FC<WwiiMapProps> = ({
  initialLocationId,
  initialYear,
  onOpenBattle,
  onOpenFigure,
  onOpenTimelineEvent,
}) => {
  const { theme } = useApp();
  const [selectedYear, setSelectedYear] = useState<number>(initialYear || 1942);
  const [isPlaying, setIsPlaying] = useState(false);
  const [staticMode, setStaticMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return false;
  });
  const [activeCategories, setActiveCategories] = useState<Set<WwiiMapCategory>>(
    () => new Set(ALL_CATEGORIES)
  );
  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(
    initialLocationId || 'loc-normandy'
  );
  const [showYearFilterOnly, setShowYearFilterOnly] = useState(false);

  // Pan & Zoom state
  const [zoom, setZoom] = useState<number>(1.35);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: -160, y: -25 });
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  // Sync external focus requests (e.g. from Timeline -> "Locate on Map")
  useEffect(() => {
    if (initialYear && initialYear >= 1939 && initialYear <= 1945) {
      setSelectedYear(initialYear);
    }
    if (initialLocationId) {
      setSelectedLocationId(initialLocationId);
      const loc = WWII_MAP_LOCATIONS.find((l) => l.id === initialLocationId);
      if (loc) {
        setZoom(2.1);
        setPan({ x: 500 - loc.x * 2.1, y: 250 - loc.y * 2.1 });
      }
    }
  }, [initialLocationId, initialYear]);

  // Playback loop
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setSelectedYear((prev) => (prev >= 1945 ? 1939 : prev + 1));
    }, 2600);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const currentSnapshot = useMemo(
    () => WWII_YEAR_SNAPSHOTS.find((s) => s.year === selectedYear) || WWII_YEAR_SNAPSHOTS[0],
    [selectedYear]
  );

  const visibleLocations = useMemo(() => {
    return WWII_MAP_LOCATIONS.filter((loc) => {
      if (!activeCategories.has(loc.category)) return false;
      if (showYearFilterOnly) {
        return selectedYear >= loc.yearStart && selectedYear <= loc.yearEnd;
      }
      return true;
    });
  }, [activeCategories, showYearFilterOnly, selectedYear]);

  const yearEvents = useMemo(
    () => WWII_TIMELINE_EVENTS.filter((ev) => ev.year === selectedYear),
    [selectedYear]
  );

  const selectedLocation: WwiiMapLocation | null = useMemo(
    () => WWII_MAP_LOCATIONS.find((l) => l.id === selectedLocationId) || null,
    [selectedLocationId]
  );

  const toggleCategory = (cat: WwiiMapCategory) => {
    setActiveCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) {
        if (next.size > 1) next.delete(cat);
      } else {
        next.add(cat);
      }
      return next;
    });
  };

  const resetView = (preset?: 'world' | 'europe' | 'pacific') => {
    if (preset === 'europe') {
      setZoom(2.5);
      setPan({ x: -860, y: -60 });
    } else if (preset === 'pacific') {
      setZoom(2.0);
      setPan({ x: -1150, y: -160 });
    } else {
      setZoom(1.0);
      setPan({ x: 0, y: 0 });
    }
  };

  const handleZoomStep = (delta: number) => {
    setZoom((prev) => {
      const next = Math.min(4.0, Math.max(1.0, Number((prev + delta).toFixed(2))));
      return next;
    });
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as HTMLElement).closest('[data-marker="true"]')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPan({
      x: Math.max(-1800, Math.min(700, dragRef.current.origX + dx)),
      y: Math.max(-900, Math.min(450, dragRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const panelClass =
    theme === 'futuristic'
      ? 'bg-[#0a1019]/90 border border-slate-700/70 text-slate-100'
      : 'bg-[#1f1812]/95 border border-amber-900/45 text-amber-50';

  return (
    <div className="space-y-5">
      {/* Top Year Timeline Control Bar */}
      <div className={cn('rounded-2xl p-4 md:p-5 shadow-xl space-y-4', panelClass)}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-amber-400">
              Global Theatre Atlas · 1939–1945
            </p>
            <h2 className="text-xl md:text-2xl font-bold tracking-tight font-serif">
              {currentSnapshot.headline}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsPlaying((p) => !p)}
              className={cn(
                'px-3.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border transition-colors',
                isPlaying
                  ? 'bg-amber-500 text-black border-amber-400'
                  : 'bg-white/5 border-white/15 hover:bg-white/10'
              )}
            >
              {isPlaying ? <Pause size={14} /> : <Play size={14} />}
              <span>{isPlaying ? 'Pause Timeline' : 'Play 1939–45'}</span>
            </button>

            <button
              onClick={() => setStaticMode((s) => !s)}
              className={cn(
                'px-3 py-2 rounded-lg text-xs font-semibold border transition-colors',
                staticMode
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-200'
                  : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
              )}
            >
              {staticMode ? 'Static Mode: On' : 'Animated Fronts'}
            </button>

            <button
              onClick={() => setShowYearFilterOnly((v) => !v)}
              className={cn(
                'px-3 py-2 rounded-lg text-xs font-semibold border transition-colors',
                showYearFilterOnly
                  ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                  : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
              )}
            >
              {showYearFilterOnly ? `Active in ${selectedYear} Only` : 'All 1939–45 Markers'}
            </button>
          </div>
        </div>

        {/* Year Slider & Discrete Year Buttons */}
        <div className="flex flex-col md:flex-row md:items-center gap-3 pt-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            {[1939, 1940, 1941, 1942, 1943, 1944, 1945].map((yr) => (
              <button
                key={yr}
                onClick={() => {
                  setIsPlaying(false);
                  setSelectedYear(yr);
                }}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-mono font-bold tabular-nums border transition-colors',
                  selectedYear === yr
                    ? 'bg-amber-500 text-black border-amber-300'
                    : 'bg-white/5 border-white/10 opacity-75 hover:opacity-100'
                )}
              >
                {yr}
              </button>
            ))}
          </div>
          <input
            type="range"
            min={1939}
            max={1945}
            step={1}
            value={selectedYear}
            aria-label="Select historical year between 1939 and 1945"
            onChange={(e) => {
              setIsPlaying(false);
              setSelectedYear(Number(e.target.value));
            }}
            className="flex-1 accent-amber-500 cursor-pointer"
          />
        </div>

        {/* Category Filter Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-white/10">
          <span className="text-[11px] font-mono uppercase tracking-wider opacity-60 mr-2">
            Map Layers:
          </span>
          {ALL_CATEGORIES.map((cat) => {
            const meta = CATEGORY_META[cat];
            const active = activeCategories.has(cat);
            return (
              <button
                key={cat}
                onClick={() => toggleCategory(cat)}
                className={cn(
                  'px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition-all',
                  active
                    ? 'bg-white/10 border-white/30 text-white'
                    : 'bg-transparent border-white/10 opacity-45 hover:opacity-75'
                )}
              >
                <span
                  className="w-2 h-2 rounded-xs shrink-0"
                  style={{ backgroundColor: meta.colorHex }}
                />
                {meta.icon}
                <span>{meta.label}</span>
              </button>
            );
          })}
          <button
            onClick={() => setActiveCategories(new Set(ALL_CATEGORIES))}
            className="ml-auto px-2.5 py-1.5 rounded-lg text-[11px] font-mono uppercase border border-white/15 bg-white/5 hover:bg-white/10"
          >
            Select All
          </button>
        </div>
      </div>

      {/* Main Map Viewport + Side Historical Drawer */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Map Canvas Container */}
        <div className={cn('xl:col-span-8 rounded-2xl overflow-hidden shadow-2xl relative', panelClass)}>
          {/* Top-Left Theatre Quick Focus & Zoom Controls */}
          <div className="p-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 bg-black/30">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                onClick={() => resetView('world')}
                className="px-2.5 py-1 rounded-md text-[11px] font-mono uppercase bg-white/5 hover:bg-white/15 border border-white/10"
              >
                Global View
              </button>
              <button
                onClick={() => resetView('europe')}
                className="px-2.5 py-1 rounded-md text-[11px] font-mono uppercase bg-white/5 hover:bg-white/15 border border-white/10"
              >
                Focus Europe &amp; N. Africa
              </button>
              <button
                onClick={() => resetView('pacific')}
                className="px-2.5 py-1 rounded-md text-[11px] font-mono uppercase bg-white/5 hover:bg-white/15 border border-white/10"
              >
                Focus Pacific &amp; Asia
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => handleZoomStep(-0.35)}
                aria-label="Zoom out"
                className="p-1.5 rounded-md bg-white/5 hover:bg-white/15 border border-white/10"
              >
                <ZoomOut size={15} />
              </button>
              <span className="text-[11px] font-mono tabular-nums px-1.5 opacity-80">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={() => handleZoomStep(0.35)}
                aria-label="Zoom in"
                className="p-1.5 rounded-md bg-white/5 hover:bg-white/15 border border-white/10"
              >
                <ZoomIn size={15} />
              </button>
              <button
                onClick={() => resetView('world')}
                aria-label="Reset map pan and zoom"
                className="p-1.5 rounded-md bg-white/5 hover:bg-white/15 border border-white/10"
              >
                <RotateCcw size={15} />
              </button>
            </div>
          </div>

          {/* Interactive SVG Map */}
          <div className="relative w-full h-[380px] sm:h-[460px] lg:h-[520px] bg-[#0b1522] select-none overflow-hidden">
            <svg
              viewBox="0 0 1000 500"
              className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onWheel={(e) => {
                e.preventDefault();
                handleZoomStep(e.deltaY < 0 ? 0.2 : -0.2);
              }}
            >
              <defs>
                <pattern id="wwii-graticule" width="50" height="50" patternUnits="userSpaceOnUse">
                  <path
                    d="M 50 0 L 0 0 0 50"
                    fill="none"
                    stroke="rgba(148, 163, 184, 0.08)"
                    strokeWidth="0.6"
                  />
                </pattern>
              </defs>

              <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                {/* Ocean & Graticule */}
                <rect x="-400" y="-200" width="1800" height="900" fill="#0b1522" />
                <rect x="0" y="0" width="1000" height="500" fill="url(#wwii-graticule)" />
                {/* Equator Line */}
                <line
                  x1="0"
                  y1="250"
                  x2="1000"
                  y2="250"
                  stroke="rgba(212, 175, 55, 0.16)"
                  strokeWidth="0.6"
                  strokeDasharray="4 4"
                />

                {/* Continental Landmasses */}
                {WORLD_LANDMASS_PATHS.map((land) => (
                  <path
                    key={land.id}
                    d={land.d}
                    fill={theme === 'futuristic' ? '#1e293b' : '#2c251d'}
                    stroke="#64748b"
                    strokeWidth={0.75 / Math.sqrt(zoom)}
                  />
                ))}

                {/* Ocean Watermark Labels */}
                <text x="360" y="160" fill="rgba(148,163,184,0.22)" fontSize="9" fontFamily="monospace" letterSpacing="3">
                  NORTH ATLANTIC
                </text>
                <text x="115" y="245" fill="rgba(148,163,184,0.22)" fontSize="9" fontFamily="monospace" letterSpacing="3">
                  PACIFIC OCEAN
                </text>
                <text x="675" y="295" fill="rgba(148,163,184,0.22)" fontSize="9" fontFamily="monospace" letterSpacing="3">
                  INDIAN OCEAN
                </text>

                {/* Broad Documented Territorial Control Zones for Selected Year */}
                {currentSnapshot.regions.map((region) => {
                  const style = FACTION_COLORS[region.faction] || FACTION_COLORS.contested;
                  return (
                    <path
                      key={region.id}
                      d={region.pathD}
                      fill={style.fill}
                      stroke={style.stroke}
                      strokeWidth={0.9 / Math.sqrt(zoom)}
                      strokeDasharray="3 2"
                    >
                      <title>{region.label}</title>
                    </path>
                  );
                })}

                {/* Broad Documented Front Lines & Campaign Movements */}
                {currentSnapshot.frontLines
                  .filter((f) => activeCategories.has(f.category))
                  .map((line) => {
                    const style = FACTION_COLORS[line.faction] || FACTION_COLORS.contested;
                    return (
                      <g key={line.id}>
                        <path
                          d={line.pathD}
                          fill="none"
                          stroke={style.stroke}
                          strokeWidth={2.2 / Math.sqrt(zoom)}
                          strokeLinecap="round"
                          strokeDasharray={staticMode ? 'none' : '5 3'}
                        >
                          {!staticMode && (
                            <animate
                              attributeName="stroke-dashoffset"
                              from="16"
                              to="0"
                              dur="1.6s"
                              repeatCount="indefinite"
                            />
                          )}
                          <title>{`${line.label}: ${line.description}`}</title>
                        </path>
                      </g>
                    );
                  })}

                {/* Selectable Location Markers */}
                {visibleLocations.map((loc) => {
                  const meta = CATEGORY_META[loc.category];
                  const isSelected = selectedLocationId === loc.id;
                  const radius = (isSelected ? 7.5 : 5.2) / Math.sqrt(zoom);
                  return (
                    <g
                      key={loc.id}
                      data-marker="true"
                      transform={`translate(${loc.x}, ${loc.y})`}
                      onClick={() => setSelectedLocationId(loc.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedLocationId(loc.id);
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      aria-label={`${loc.name} (${loc.dates})`}
                      className="cursor-pointer focus:outline-none"
                    >
                      {isSelected && (
                        <circle
                          r={radius * 1.9}
                          fill="none"
                          stroke="#fbbf24"
                          strokeWidth={1.3 / Math.sqrt(zoom)}
                        />
                      )}
                      <circle
                        r={radius}
                        fill={meta.colorHex}
                        stroke="#090d16"
                        strokeWidth={1.2 / Math.sqrt(zoom)}
                      />
                      {(zoom >= 1.7 || isSelected) && (
                        <text
                          y={-(radius + 3 / Math.sqrt(zoom))}
                          textAnchor="middle"
                          fill="#f8fafc"
                          fontSize={7.5 / Math.sqrt(zoom)}
                          fontWeight="700"
                          paintOrder="stroke"
                          stroke="#090d16"
                          strokeWidth={2 / Math.sqrt(zoom)}
                        >
                          {loc.name.split(' (')[0]}
                        </text>
                      )}
                    </g>
                  );
                })}
              </g>
            </svg>

            <div className="absolute bottom-2.5 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none text-[11px] bg-black/70 backdrop-blur-sm border border-white/10 rounded-lg px-3 py-1.5 text-slate-200">
              <span>Drag to pan · Scroll or +/- to zoom · Click any marker for dossier</span>
              <span className="font-mono tabular-nums">
                Showing {visibleLocations.length} markers · Year {selectedYear}
              </span>
            </div>
          </div>

          {/* Map Legend Bar */}
          <div className="p-3.5 border-t border-white/10 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs bg-black/25">
            {Object.entries(FACTION_COLORS).map(([key, item]) => (
              <div key={key} className="flex items-center gap-2">
                <span
                  className="w-3.5 h-3.5 rounded-xs border"
                  style={{ backgroundColor: item.fill, borderColor: item.stroke }}
                />
                <span className="opacity-85">{item.label}</span>
              </div>
            ))}
            <div className="flex items-center gap-2">
              <span className="w-5 border-t-2 border-dashed border-amber-400" />
              <span className="opacity-85">Documented Broad Front / Campaign Axis</span>
            </div>
          </div>
        </div>

        {/* Right Panel: Selected Location Inspector OR Year Strategic Context */}
        <div className="xl:col-span-4 space-y-4">
          {selectedLocation ? (
            <div className={cn('rounded-2xl p-5 shadow-xl space-y-4', panelClass)}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider text-amber-400">
                    {selectedLocation.theatre} · {selectedLocation.country}
                  </p>
                  <h3 className="text-xl font-bold font-serif mt-0.5">{selectedLocation.name}</h3>
                  <p className="text-xs opacity-70 mt-0.5 flex items-center gap-1.5">
                    <Calendar size={12} />
                    <span>{selectedLocation.dates}</span>
                  </p>
                </div>
                <button
                  onClick={() => setSelectedLocationId(null)}
                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15"
                  aria-label="Close location briefing"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="rounded-xl overflow-hidden border border-white/10 aspect-video bg-black/40">
                <img
                  src={WWII_ARCHIVAL_PLATES[selectedLocation.plateId].src}
                  alt={WWII_ARCHIVAL_PLATES[selectedLocation.plateId].caption}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="space-y-3 text-sm leading-relaxed">
                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider opacity-60 mb-1">
                    Historical Summary
                  </p>
                  <p className="opacity-90">{selectedLocation.summary}</p>
                </div>

                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider opacity-60 mb-1">
                    Historical Significance
                  </p>
                  <p className="opacity-90">{selectedLocation.significance}</p>
                </div>

                <div>
                  <p className="text-[11px] font-mono uppercase tracking-wider opacity-60 mb-1 flex items-center gap-1">
                    <Users size={12} />
                    <span>Key People &amp; Organizations</span>
                  </p>
                  <p className="text-xs opacity-85">{selectedLocation.peopleInvolved.join(' · ')}</p>
                </div>
              </div>

              {/* Cross-links */}
              <div className="pt-3 border-t border-white/10 space-y-2">
                {selectedLocation.relatedBattleId && (
                  <button
                    onClick={() => onOpenBattle(selectedLocation.relatedBattleId!)}
                    className="w-full py-2 px-3 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-bold uppercase tracking-wider flex items-center justify-between transition-colors"
                  >
                    <span>Open Full Battle Monograph</span>
                    <ArrowRight size={14} />
                  </button>
                )}

                {selectedLocation.relatedFigureIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedLocation.relatedFigureIds.slice(0, 3).map((fid) => (
                      <button
                        key={fid}
                        onClick={() => onOpenFigure(fid)}
                        className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/15 border border-white/15 text-xs flex items-center gap-1"
                      >
                        <Users size={12} />
                        <span className="capitalize">{fid.replace(/-/g, ' ')}</span>
                      </button>
                    ))}
                  </div>
                )}

                {selectedLocation.relatedTimelineIds.length > 0 && (
                  <button
                    onClick={() => onOpenTimelineEvent(selectedLocation.relatedTimelineIds[0])}
                    className="w-full py-1.5 px-3 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs flex items-center justify-between opacity-85"
                  >
                    <span>View Linked Timeline Entry</span>
                    <BookOpen size={13} />
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className={cn('rounded-2xl p-5 shadow-xl space-y-3', panelClass)}>
              <div className="flex items-center gap-2 text-amber-400 text-xs font-mono uppercase tracking-wider">
                <MapPin size={14} />
                <span>Select a Marker on the Map</span>
              </div>
              <p className="text-sm opacity-80 leading-relaxed">
                Click any dot on the map to read about the battle, naval theatre, resistance hub, or historical site—or scroll below to study {selectedYear}’s strategic situation.
              </p>
            </div>
          )}

          {/* Year Strategic Context Panel */}
          <div className={cn('rounded-2xl p-5 shadow-xl space-y-4', panelClass)}>
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-amber-400">
                Strategic Context · {selectedYear}
              </p>
              <p className="text-sm opacity-90 mt-1.5 leading-relaxed">
                {currentSnapshot.strategicSituation}
              </p>
            </div>

            <div className="space-y-1.5">
              <p className="text-[11px] font-mono uppercase tracking-wider opacity-60">
                Broad Territorial Developments
              </p>
              <ul className="space-y-1.5 text-xs opacity-85 list-disc pl-4">
                {currentSnapshot.territorialSummary.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-1 gap-2 pt-2 border-t border-white/10 text-xs">
              <div>
                <span className="font-bold text-sky-300">Allied Coalition: </span>
                <span className="opacity-85">{currentSnapshot.majorPowers.allies.join(' · ')}</span>
              </div>
              <div>
                <span className="font-bold text-rose-300">Axis Powers: </span>
                <span className="opacity-85">{currentSnapshot.majorPowers.axis.join(' · ')}</span>
              </div>
            </div>

            {yearEvents.length > 0 && (
              <div className="pt-2 border-t border-white/10 space-y-2">
                <p className="text-[11px] font-mono uppercase tracking-wider opacity-60">
                  Major {selectedYear} Events ({yearEvents.length})
                </p>
                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                  {yearEvents.map((ev) => (
                    <button
                      key={ev.id}
                      onClick={() => {
                        if (ev.mapLocationId) {
                          setSelectedLocationId(ev.mapLocationId);
                        } else {
                          onOpenTimelineEvent(ev.id);
                        }
                      }}
                      className="w-full text-left p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
                    >
                      <p className="text-[10px] font-mono text-amber-400">{ev.date}</p>
                      <p className="text-xs font-semibold">{ev.title}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
