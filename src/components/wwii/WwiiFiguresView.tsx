import React, { useEffect, useMemo, useState } from 'react';
import {
  Users,
  MessageSquare,
  AlertTriangle,
  Crosshair,
  Calendar,
  BookOpen,
  ArrowRight,
  Link as LinkIcon,
} from 'lucide-react';
import { useApp } from '../Layout';
import { cn } from '../../lib/utils';
import { WWII_FIGURES } from '../../data/wwii/environmentsAndPeople';
import { WWII_BATTLES } from '../../data/wwii/battles';
import { WWII_TIMELINE_EVENTS } from '../../data/wwii/libraryAndTimeline';
import { buildWwiiFigurePortraitDataUri } from '../../data/wwii/archivalAssets';
import { WwiiFigureProfile } from '../../data/wwii/types';

interface WwiiFiguresViewProps {
  initialFigureId?: string | null;
  onOpenBattle: (battleId: string) => void;
  onOpenTimelineEvent: (eventId: string) => void;
}

export const WwiiFiguresView: React.FC<WwiiFiguresViewProps> = ({
  initialFigureId,
  onOpenBattle,
  onOpenTimelineEvent,
}) => {
  const { theme, setMode, setPreferredFigureId } = useApp();
  const isDark = theme === 'futuristic';

  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [selectedId, setSelectedId] = useState<string>(initialFigureId || WWII_FIGURES[0].id);

  useEffect(() => {
    if (initialFigureId && WWII_FIGURES.some((f) => f.id === initialFigureId)) {
      setSelectedId(initialFigureId);
      setCategoryFilter('ALL');
    }
  }, [initialFigureId]);

  const filtered = useMemo(() => {
    if (categoryFilter === 'ALL') return WWII_FIGURES;
    return WWII_FIGURES.filter((f) => f.category === categoryFilter);
  }, [categoryFilter]);

  const activeFigure: WwiiFigureProfile = useMemo(
    () => WWII_FIGURES.find((f) => f.id === selectedId) || filtered[0] || WWII_FIGURES[0],
    [selectedId, filtered]
  );

  const handleOpenCommLink = () => {
    setPreferredFigureId(activeFigure.id);
    setMode('talk');
  };

  return (
    <div className="space-y-6">
      {/* Header + Filter */}
      <div
        className={cn(
          'p-5 rounded-2xl border space-y-4',
          isDark
            ? 'bg-slate-900/75 border-slate-800 text-slate-100'
            : 'bg-[#211911]/90 border-amber-900/40 text-amber-50'
        )}
      >
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-400">
            Leaders, Commanders & Statesmen · 10 Biographies & Chronos Comm-Link
          </p>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight mt-1">
            Political Decision-Makers & Senior Commanders (1939–1945)
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          {['ALL', 'Allied Political', 'Allied Military', 'Axis & Imperial Military/Political'].map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={cn(
                  'px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer',
                  categoryFilter === cat
                    ? isDark
                      ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                      : 'bg-amber-500 text-stone-950 border-amber-300'
                    : 'border-slate-700 opacity-85 hover:opacity-100'
                )}
              >
                {cat === 'ALL' ? `All Historical Figures (${WWII_FIGURES.length})` : cat}
              </button>
            )
          )}
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left List */}
        <div className="xl:col-span-4 space-y-2">
          {filtered.map((fig) => {
            const active = fig.id === activeFigure.id;
            return (
              <button
                key={fig.id}
                type="button"
                onClick={() => setSelectedId(fig.id)}
                className={cn(
                  'w-full text-left p-3 rounded-2xl border flex items-center gap-3.5 transition-all cursor-pointer',
                  active
                    ? isDark
                      ? 'bg-cyan-950/60 border-cyan-400'
                      : 'bg-amber-950/60 border-amber-400'
                    : 'bg-black/30 border-white/10 hover:border-white/30'
                )}
              >
                <img
                  src={buildWwiiFigurePortraitDataUri(
                    fig.name
                      .split(' ')
                      .map((w) => w[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase(),
                    fig.country,
                    fig.category.startsWith('Allied') ? '#38bdf8' : '#d97706',
                    '#17120e'
                  )}
                  alt={fig.name}
                  className="w-12 h-12 rounded-xl border border-amber-500/40 shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-bold text-sm truncate">{fig.name}</p>
                  <p className="text-xs opacity-75 truncate">{fig.roleTitle}</p>
                  <p className="text-[11px] font-mono opacity-65 mt-0.5">
                    {fig.country} · {fig.lifespan}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Biography Dossier */}
        <div
          className={cn(
            'xl:col-span-8 p-6 rounded-2xl border space-y-6',
            isDark ? 'bg-slate-900/75 border-slate-800' : 'bg-[#211911]/90 border-amber-900/40'
          )}
        >
          {/* Portrait & Primary Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 pb-5 border-b border-white/10">
            <div className="flex items-center gap-4">
              <img
                src={buildWwiiFigurePortraitDataUri(
                  activeFigure.name
                    .split(' ')
                    .map((w) => w[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase(),
                  activeFigure.country,
                  activeFigure.category.startsWith('Allied') ? '#38bdf8' : '#d97706',
                  '#17120e'
                )}
                alt={activeFigure.name}
                className="w-20 h-20 rounded-2xl border-2 border-amber-500/60 shadow-lg shrink-0"
              />
              <div>
                <p className="text-xs font-mono uppercase tracking-wider text-amber-400">
                  {activeFigure.country} · {activeFigure.category} · {activeFigure.lifespan}
                </p>
                <h3 className="text-2xl sm:text-3xl font-black mt-0.5">{activeFigure.name}</h3>
                <p className="text-xs opacity-80 mt-0.5">{activeFigure.roleTitle}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenCommLink}
              className={cn(
                'px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 shrink-0 cursor-pointer transition-transform hover:scale-[1.02]',
                isDark
                  ? 'bg-cyan-500 text-slate-950'
                  : 'bg-amber-500 text-stone-950'
              )}
            >
              <MessageSquare size={15} /> Open Educational Chat in Comm-Link
            </button>
          </div>

          {/* Prominent AI Educational Reconstruction Notice */}
          <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-500/50 flex items-start gap-3 text-xs text-amber-100">
            <AlertTriangle size={16} className="text-amber-400 shrink-0 mt-0.5" />
            <div>
              <strong className="uppercase tracking-wider block text-amber-300">
                Educational Simulation Notice
              </strong>
              <span>
                Chronos Comm-Link hosts interactive educational AI reconstructions of historical perspectives. Responses represent documented strategic debates and never claim to be genuine verbatim transcripts or historical quotations.
              </span>
            </div>
          </div>

          {/* Biography & Balanced Assessment */}
          <div className="space-y-4 text-sm leading-relaxed opacity-95">
            <p>{activeFigure.biography}</p>

            <div className="p-4 rounded-xl bg-black/30 border border-white/10 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Key Strategic Decisions ({activeFigure.keyDates})
              </h4>
              <ul className="space-y-1.5 text-xs sm:text-sm list-disc pl-5 opacity-90">
                {activeFigure.majorDecisions.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-black/35 border border-white/10 space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                Balanced Historical Assessment
              </h4>
              <p className="text-xs sm:text-sm opacity-90">{activeFigure.historicalAssessment}</p>
            </div>
          </div>

          {/* Cross-Links: Connected Leaders, Related Battles, Timeline Events */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-white/10">
            <div className="space-y-2">
              <h4 className="text-[11px] font-bold uppercase tracking-wider opacity-75 flex items-center gap-1.5">
                <LinkIcon size={12} /> Connected Figures
              </h4>
              <div className="flex flex-col gap-1.5">
                {activeFigure.connectedFigureIds.map((cid) => {
                  const other = WWII_FIGURES.find((f) => f.id === cid);
                  if (!other) return null;
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => setSelectedId(cid)}
                      className="text-left px-3 py-1.5 rounded-lg bg-black/30 border border-white/10 hover:border-amber-400 text-xs font-semibold flex items-center justify-between cursor-pointer"
                    >
                      <span className="truncate">{other.name}</span>
                      <ArrowRight size={12} className="shrink-0 opacity-70" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-[11px] font-bold uppercase tracking-wider opacity-75 flex items-center gap-1.5">
                <Crosshair size={12} /> Linked Battles
              </h4>
              <div className="flex flex-col gap-1.5">
                {activeFigure.relatedBattleIds.map((bid) => {
                  const b = WWII_BATTLES.find((bt) => bt.id === bid);
                  if (!b) return null;
                  return (
                    <button
                      key={bid}
                      type="button"
                      onClick={() => onOpenBattle(bid)}
                      className="text-left px-3 py-1.5 rounded-lg bg-black/30 border border-white/10 hover:border-cyan-400 text-xs font-semibold flex items-center justify-between cursor-pointer"
                    >
                      <span className="truncate">{b.name}</span>
                      <ArrowRight size={12} className="shrink-0 opacity-70" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-[11px] font-bold uppercase tracking-wider opacity-75 flex items-center gap-1.5">
                <Calendar size={12} /> Timeline Milestones
              </h4>
              <div className="flex flex-col gap-1.5">
                {activeFigure.relatedTimelineIds.map((tid) => {
                  const ev = WWII_TIMELINE_EVENTS.find((t) => t.id === tid);
                  if (!ev) return null;
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => onOpenTimelineEvent(tid)}
                      className="text-left px-3 py-1.5 rounded-lg bg-black/30 border border-white/10 hover:border-emerald-400 text-xs font-semibold flex items-center justify-between cursor-pointer"
                    >
                      <span className="truncate">
                        {ev.year} · {ev.title}
                      </span>
                      <ArrowRight size={12} className="shrink-0 opacity-70" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-white/10 text-[11px] opacity-75 flex flex-wrap gap-4">
            <span className="flex items-center gap-1 font-bold">
              <BookOpen size={12} /> Historical References:
            </span>
            {activeFigure.sources.map((s) => (
              <span key={s.title}>
                {s.institution} — <em>{s.title}</em>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
