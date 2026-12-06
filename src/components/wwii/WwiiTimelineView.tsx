import React, { useMemo, useState } from 'react';
import { Calendar, Filter, MapPin, ArrowRight, Users } from 'lucide-react';
import { useApp } from '../Layout';
import { cn } from '../../lib/utils';
import { WWII_TIMELINE_EVENTS } from '../../data/wwii/libraryAndTimeline';
import { WwiiMapCategory, WwiiTheatre } from '../../data/wwii/types';

export interface WwiiTimelineViewProps {
  highlightedEventId?: string | null;
  onLocateOnMap: (locationId: string, year: number) => void;
  onOpenBattle: (battleId: string) => void;
  onOpenFigure: (figureId: string) => void;
}

const YEARS = ['All', 1939, 1940, 1941, 1942, 1943, 1944, 1945] as const;

const THEATRES: Array<WwiiTheatre | 'All'> = [
  'All',
  'European (Western)',
  'Eastern Front',
  'North Africa & Mediterranean',
  'Pacific & Asian',
  'Atlantic & Maritime',
  'Global / Home Front',
];

const CATEGORIES: Array<{ id: WwiiMapCategory | 'all'; label: string }> = [
  { id: 'all', label: 'All Categories' },
  { id: 'land', label: 'Land Campaigns' },
  { id: 'naval', label: 'Naval Campaigns' },
  { id: 'air', label: 'Air Campaigns' },
  { id: 'battle', label: 'Major Battles' },
  { id: 'resistance', label: 'Resistance' },
  { id: 'liberation', label: 'Liberation' },
  { id: 'site', label: 'Historical Sites' },
];

export const WwiiTimelineView: React.FC<WwiiTimelineViewProps> = ({
  highlightedEventId,
  onLocateOnMap,
  onOpenBattle,
  onOpenFigure,
}) => {
  const { theme } = useApp();
  const [yearFilter, setYearFilter] = useState<number | 'All'>('All');
  const [theatreFilter, setTheatreFilter] = useState<WwiiTheatre | 'All'>('All');
  const [categoryFilter, setCategoryFilter] = useState<WwiiMapCategory | 'all'>('all');
  const [countryFilter, setCountryFilter] = useState<string>('All');

  const uniqueCountries = useMemo(() => {
    const set = new Set<string>();
    WWII_TIMELINE_EVENTS.forEach((ev) => ev.countries.forEach((c) => set.add(c)));
    return ['All', ...Array.from(set).sort()];
  }, []);

  const filteredEvents = useMemo(() => {
    return WWII_TIMELINE_EVENTS.filter((ev) => {
      if (yearFilter !== 'All' && ev.year !== yearFilter) return false;
      if (theatreFilter !== 'All' && ev.theatre !== theatreFilter) return false;
      if (categoryFilter !== 'all' && ev.category !== categoryFilter) return false;
      if (countryFilter !== 'All' && !ev.countries.includes(countryFilter)) return false;
      return true;
    });
  }, [yearFilter, theatreFilter, categoryFilter, countryFilter]);

  const panelClass =
    theme === 'futuristic'
      ? 'bg-[#0a1019]/90 border border-slate-700/70 text-slate-100'
      : 'bg-[#1f1812]/95 border border-amber-900/45 text-amber-50';

  return (
    <div className="space-y-6">
      {/* Filter Header */}
      <div className={cn('rounded-2xl p-5 shadow-xl space-y-4', panelClass)}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-amber-400">
              Chronological Index · 1939–1945
            </p>
            <h2 className="text-2xl font-bold font-serif mt-0.5">
              Filterable World War II Timeline
            </h2>
          </div>
          <span className="text-xs font-mono opacity-75 tabular-nums">
            Showing {filteredEvents.length} of {WWII_TIMELINE_EVENTS.length} historical entries
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-2 border-t border-white/10">
          <div>
            <label className="text-[10px] font-mono uppercase tracking-wider opacity-60 block mb-1">
              Year
            </label>
            <div className="flex flex-wrap gap-1">
              {YEARS.map((yr) => (
                <button
                  key={String(yr)}
                  onClick={() => setYearFilter(yr)}
                  className={cn(
                    'px-2.5 py-1 rounded-md text-xs font-mono border transition-colors',
                    yearFilter === yr
                      ? 'bg-amber-500 text-black font-bold border-amber-300'
                      : 'bg-white/5 border-white/10 hover:bg-white/15'
                  )}
                >
                  {yr}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[10px] font-mono uppercase tracking-wider opacity-60 block mb-1">
              Theatre
            </label>
            <select
              value={theatreFilter}
              onChange={(e) => setTheatreFilter(e.target.value as WwiiTheatre | 'All')}
              className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-xs outline-none focus:border-amber-400"
            >
              {THEATRES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] font-mono uppercase tracking-wider opacity-60 block mb-1">
              Category
            </label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as WwiiMapCategory | 'all')}
              className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-xs outline-none focus:border-amber-400"
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[10px] font-mono uppercase tracking-wider opacity-60 block mb-1">
              Country / Power
            </label>
            <select
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-black/50 border border-white/15 text-xs outline-none focus:border-amber-400"
            >
              {uniqueCountries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Timeline Entries */}
      <div className="space-y-3">
        {filteredEvents.length === 0 ? (
          <div className={cn('rounded-2xl p-8 text-center space-y-2', panelClass)}>
            <Filter size={24} className="mx-auto opacity-50" />
            <p className="text-sm opacity-80">No timeline events match all selected filters.</p>
            <button
              onClick={() => {
                setYearFilter('All');
                setTheatreFilter('All');
                setCategoryFilter('all');
                setCountryFilter('All');
              }}
              className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-bold uppercase"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          filteredEvents.map((ev) => {
            const isHighlighted = highlightedEventId === ev.id;
            return (
              <div
                key={ev.id}
                className={cn(
                  'rounded-2xl p-5 transition-colors shadow-md',
                  panelClass,
                  isHighlighted && 'border-amber-400 ring-1 ring-amber-400/50'
                )}
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-amber-400">
                      <span className="flex items-center gap-1 font-bold">
                        <Calendar size={12} />
                        {ev.date}
                      </span>
                      <span className="opacity-40">·</span>
                      <span>{ev.theatre}</span>
                      <span className="opacity-40">·</span>
                      <span className="uppercase">{ev.category}</span>
                      <span className="opacity-40">·</span>
                      <span className="text-slate-300">{ev.countries.join(', ')}</span>
                    </div>

                    <h3 className="text-lg font-bold font-serif">{ev.title}</h3>
                    <p className="text-sm opacity-90 leading-relaxed">{ev.summary}</p>
                    <p className="text-xs opacity-75">
                      <strong className="text-amber-300/90">Significance:</strong> {ev.significance}
                    </p>
                  </div>

                  <div className="flex flex-wrap md:flex-col gap-2 shrink-0 md:w-48">
                    {ev.mapLocationId && (
                      <button
                        onClick={() => onLocateOnMap(ev.mapLocationId!, ev.year)}
                        className="px-3 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5"
                      >
                        <MapPin size={13} />
                        <span>Locate on Map</span>
                      </button>
                    )}

                    {ev.relatedBattleId && (
                      <button
                        onClick={() => onOpenBattle(ev.relatedBattleId!)}
                        className="px-3 py-2 rounded-lg bg-white/5 hover:bg-white/15 border border-white/15 text-xs font-semibold flex items-center justify-center gap-1.5"
                      >
                        <span>Battle Monograph</span>
                        <ArrowRight size={13} />
                      </button>
                    )}

                    {ev.relatedFigureIds.length > 0 && (
                      <button
                        onClick={() => onOpenFigure(ev.relatedFigureIds[0])}
                        className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs flex items-center justify-center gap-1.5 opacity-80"
                      >
                        <Users size={12} />
                        <span className="capitalize">{ev.relatedFigureIds[0].replace(/-/g, ' ')}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
