import React, { useEffect, useMemo, useState } from 'react';
import {
  Crosshair,
  Search,
  MapPin,
  Users,
  Wrench,
  BookOpen,
  Compass,
  ArrowRight,
  Flag,
} from 'lucide-react';
import { useApp } from '../Layout';
import { cn } from '../../lib/utils';
import { WWII_BATTLES } from '../../data/wwii/battles';
import { WWII_EQUIPMENT } from '../../data/wwii/equipment';
import { WWII_FIGURES } from '../../data/wwii/environmentsAndPeople';
import { WWII_ARCHIVAL_PLATES } from '../../data/wwii/archivalAssets';
import { WORLD_LANDMASS_PATHS } from './WwiiInteractiveMap';

interface WwiiBattlesViewProps {
  initialBattleId?: string | null;
  onLocateOnMap: (battleYear: number) => void;
  onOpenEquipment: (equipmentId: string) => void;
  onOpenFigure: (figureId: string) => void;
}

type TheatreFilter =
  | 'ALL'
  | 'European'
  | 'North Africa & Mediterranean'
  | 'Pacific & Asian'
  | 'Naval & Atlantic';

export const WwiiBattlesView: React.FC<WwiiBattlesViewProps> = ({
  initialBattleId,
  onLocateOnMap,
  onOpenEquipment,
  onOpenFigure,
}) => {
  const { theme } = useApp();
  const isDark = theme === 'futuristic';

  const [theatreFilter, setTheatreFilter] = useState<TheatreFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBattleId, setSelectedBattleId] = useState<string>(
    initialBattleId || WWII_BATTLES[0].id
  );

  useEffect(() => {
    if (initialBattleId && WWII_BATTLES.some((b) => b.id === initialBattleId)) {
      setSelectedBattleId(initialBattleId);
      setTheatreFilter('ALL');
    }
  }, [initialBattleId]);

  const filteredBattles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return WWII_BATTLES.filter((b) => {
      if (theatreFilter !== 'ALL' && b.theatreGroup !== theatreFilter) return false;
      if (!q) return true;
      return (
        b.name.toLowerCase().includes(q) ||
        b.location.toLowerCase().includes(q) ||
        b.dates.toLowerCase().includes(q)
      );
    });
  }, [theatreFilter, searchQuery]);

  const activeBattle = useMemo(
    () =>
      WWII_BATTLES.find((b) => b.id === selectedBattleId) ||
      filteredBattles[0] ||
      WWII_BATTLES[0],
    [selectedBattleId, filteredBattles]
  );

  const theatres: TheatreFilter[] = [
    'ALL',
    'European',
    'North Africa & Mediterranean',
    'Pacific & Asian',
    'Naval & Atlantic',
  ];

  const miniBox = `${activeBattle.mapFocusBox.x} ${activeBattle.mapFocusBox.y} ${activeBattle.mapFocusBox.w} ${activeBattle.mapFocusBox.h}`;

  return (
    <div className="space-y-6">
      {/* Header & Theatre Selector */}
      <div
        className={cn(
          'p-5 rounded-2xl border space-y-4',
          isDark
            ? 'bg-slate-900/75 border-slate-800 text-slate-100'
            : 'bg-[#211911]/90 border-amber-900/40 text-amber-50'
        )}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-400">
              Major Battles & Campaigns Library · 29 Campaign Monographs
            </p>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight mt-1">
              Decisive Operations Across Every Global Theatre
            </h2>
          </div>

          <div className="relative w-full lg:w-72">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-60" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search battle or location..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-black/35 border border-slate-700/80 text-xs focus:outline-none focus:border-amber-400"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {theatres.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTheatreFilter(t)}
              className={cn(
                'px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer',
                theatreFilter === t
                  ? isDark
                    ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                    : 'bg-amber-500 text-stone-950 border-amber-300'
                  : 'border-slate-700 opacity-85 hover:opacity-100'
              )}
            >
              {t === 'ALL' ? `All Theatres (${WWII_BATTLES.length})` : t}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split View */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left List of 29 Battles */}
        <div className="xl:col-span-4">
          <div
            className={cn(
              'p-4 rounded-2xl border space-y-2 max-h-[760px] overflow-y-auto',
              isDark ? 'bg-slate-900/75 border-slate-800' : 'bg-[#211911]/90 border-amber-900/40'
            )}
          >
            {filteredBattles.map((battle) => {
              const selected = battle.id === activeBattle.id;
              return (
                <button
                  key={battle.id}
                  type="button"
                  onClick={() => setSelectedBattleId(battle.id)}
                  className={cn(
                    'w-full text-left p-3 rounded-xl border transition-all cursor-pointer',
                    selected
                      ? isDark
                        ? 'bg-cyan-950/60 border-cyan-400'
                        : 'bg-amber-950/60 border-amber-400'
                      : 'bg-black/25 border-white/10 hover:border-white/30'
                  )}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono opacity-75">
                    <span>{battle.theatreGroup}</span>
                    <span>{battle.dates}</span>
                  </div>
                  <p className="font-bold text-sm mt-0.5">{battle.name}</p>
                  <p className="text-xs opacity-70 mt-0.5">{battle.location}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right 12-Subsection Monograph */}
        <article
          className={cn(
            'xl:col-span-8 p-6 rounded-2xl border space-y-6',
            isDark ? 'bg-slate-900/75 border-slate-800' : 'bg-[#211911]/90 border-amber-900/40'
          )}
        >
          {/* Header + Theatre Mini-Map + Plate */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start pb-5 border-b border-white/10">
            <div className="lg:col-span-7 space-y-2">
              <p className="text-xs font-mono uppercase tracking-[0.18em] text-amber-400">
                {activeBattle.theatre} · {activeBattle.dates}
              </p>
              <h3 className="text-2xl sm:text-3xl font-black">{activeBattle.name}</h3>
              <p className="text-xs opacity-80 flex items-center gap-1.5">
                <MapPin size={13} className="text-amber-400" />
                {activeBattle.location}
              </p>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onLocateOnMap(activeBattle.yearStart)}
                  className="px-3.5 py-2 rounded-xl bg-amber-500 text-stone-950 text-xs font-bold inline-flex items-center gap-1.5 hover:bg-amber-400 cursor-pointer"
                >
                  <Compass size={14} /> Open Theatre on Interactive Map ({activeBattle.yearStart})
                </button>
              </div>
            </div>

            {/* Embedded Theatre SVG Mini-Map focused on battle.mapFocusBox */}
            <div className="lg:col-span-5 space-y-2">
              <div className="rounded-xl overflow-hidden border border-white/15 bg-[#09131f]">
                <svg viewBox={miniBox} className="w-full h-36">
                  {WORLD_LANDMASS_PATHS.map((land) => (
                    <path
                      key={land.id}
                      d={land.d}
                      fill="#1e293b"
                      stroke="#475569"
                      strokeWidth="0.6"
                    />
                  ))}
                  <circle
                    cx={activeBattle.mapCoordinates.x}
                    cy={activeBattle.mapCoordinates.y}
                    r={Math.max(activeBattle.mapFocusBox.w * 0.038, 2.2)}
                    fill="rgba(239, 68, 68, 0.3)"
                    stroke="#ef4444"
                    strokeWidth="1"
                  />
                  <circle
                    cx={activeBattle.mapCoordinates.x}
                    cy={activeBattle.mapCoordinates.y}
                    r={Math.max(activeBattle.mapFocusBox.w * 0.016, 1.1)}
                    fill="#fbbf24"
                  />
                </svg>
                <div className="px-2.5 py-1 bg-black/60 text-[10px] font-mono text-slate-300 flex justify-between">
                  <span>Theatre Mini-Map Focus</span>
                  <span>
                    ({activeBattle.mapCoordinates.x}, {activeBattle.mapCoordinates.y})
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 1. Background & 2. Causes/Context */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
            <div className="p-4 rounded-xl bg-black/30 border border-white/10 space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                1. Historical Background
              </h4>
              <p className="opacity-90 leading-relaxed">{activeBattle.background}</p>
            </div>
            <div className="p-4 rounded-xl bg-black/30 border border-white/10 space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                2. Causes & Strategic Context
              </h4>
              <p className="opacity-90 leading-relaxed">{activeBattle.causesAndContext}</p>
            </div>
          </div>

          {/* 3. Participating Nations & Forces + 4. Commanders */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-sky-950/25 border border-sky-800/40 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sky-300 flex items-center gap-1.5">
                  <Flag size={13} /> {activeBattle.participatingNations.sideA.label}
                </span>
              </div>
              <p className="opacity-90 leading-relaxed">{activeBattle.participatingNations.sideA.forces}</p>
              <p className="pt-2 border-t border-white/10">
                <strong>Key Commanders:</strong> {activeBattle.commanders.sideA.join(', ')}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-rose-950/25 border border-rose-800/40 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-rose-300 flex items-center gap-1.5">
                  <Crosshair size={13} /> {activeBattle.participatingNations.sideB.label}
                </span>
              </div>
              <p className="opacity-90 leading-relaxed">{activeBattle.participatingNations.sideB.forces}</p>
              <p className="pt-2 border-t border-white/10">
                <strong>Key Commanders:</strong> {activeBattle.commanders.sideB.join(', ')}
              </p>
            </div>
          </div>

          {/* 5. Campaign Overview Narrative + Archival Plate */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
            <div className="md:col-span-2 space-y-3 text-sm leading-relaxed opacity-95">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Course of the Campaign
              </h4>
              {activeBattle.overview.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            <div className="rounded-xl overflow-hidden border border-white/15">
              <img
                src={WWII_ARCHIVAL_PLATES[activeBattle.plateId].src}
                alt={WWII_ARCHIVAL_PLATES[activeBattle.plateId].caption}
                className="w-full h-40 object-cover"
              />
              <p className="p-2 text-[10px] opacity-75 bg-black/50">
                {WWII_ARCHIVAL_PLATES[activeBattle.plateId].caption}
              </p>
            </div>
          </div>

          {/* 6. Key Developments */}
          <div className="p-4 rounded-xl bg-black/30 border border-white/10 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Key Operational Developments
            </h4>
            <ul className="space-y-1.5 text-xs sm:text-sm list-disc pl-5 opacity-90">
              {activeBattle.keyDevelopments.map((kd) => (
                <li key={kd}>{kd}</li>
              ))}
            </ul>
          </div>

          {/* 7. Outcome & 8. Long-Term Historical Significance */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
            <div className="p-4 rounded-xl bg-black/30 border border-white/10 space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-300">Outcome</h4>
              <p className="opacity-90 leading-relaxed">{activeBattle.outcome}</p>
            </div>
            <div className="p-4 rounded-xl bg-black/30 border border-white/10 space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Historical Significance
              </h4>
              <p className="opacity-90 leading-relaxed">{activeBattle.significance}</p>
            </div>
          </div>

          {/* 9. Linked 3D Equipment & Linked Historical Figures */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-white/10">
            <div className="space-y-2">
              <h4 className="text-[11px] font-bold uppercase tracking-wider opacity-75 flex items-center gap-1.5">
                <Wrench size={12} /> Representative Equipment in 3D Gallery
              </h4>
              <div className="flex flex-wrap gap-2">
                {activeBattle.equipmentIds.map((eid) => {
                  const eq = WWII_EQUIPMENT.find((e) => e.id === eid);
                  if (!eq) return null;
                  return (
                    <button
                      key={eid}
                      type="button"
                      onClick={() => onOpenEquipment(eid)}
                      className="px-3 py-1.5 rounded-lg bg-black/35 border border-white/15 hover:border-cyan-400 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {eq.name} <ArrowRight size={12} />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-[11px] font-bold uppercase tracking-wider opacity-75 flex items-center gap-1.5">
                <Users size={12} /> Linked Commanders & Political Leaders
              </h4>
              <div className="flex flex-wrap gap-2">
                {activeBattle.relatedFigureIds.map((fid) => {
                  const fig = WWII_FIGURES.find((f) => f.id === fid);
                  if (!fig) return null;
                  return (
                    <button
                      key={fid}
                      type="button"
                      onClick={() => onOpenFigure(fid)}
                      className="px-3 py-1.5 rounded-lg bg-black/35 border border-white/15 hover:border-emerald-400 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {fig.name} <ArrowRight size={12} />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Archival Sources */}
          <div className="pt-3 border-t border-white/10 text-[11px] opacity-75 flex flex-wrap gap-4">
            <span className="flex items-center gap-1 font-bold">
              <BookOpen size={12} /> Sources:
            </span>
            {activeBattle.sources.map((s) => (
              <span key={s.title}>
                {s.institution} — <em>{s.title}</em> ({s.detail})
              </span>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
};
