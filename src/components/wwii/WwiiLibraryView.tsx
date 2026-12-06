import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Search,
  Crosshair,
  Wrench,
  Users,
  ArrowRight,
  ScrollText,
} from 'lucide-react';
import { useApp } from '../Layout';
import { cn } from '../../lib/utils';
import { WWII_SECTIONS } from '../../data/wwii/libraryAndTimeline';
import { WWII_BATTLES } from '../../data/wwii/battles';
import { WWII_EQUIPMENT } from '../../data/wwii/equipment';
import { WWII_FIGURES } from '../../data/wwii/environmentsAndPeople';
import { WWII_ARCHIVAL_PLATES } from '../../data/wwii/archivalAssets';

interface WwiiLibraryViewProps {
  initialSectionId?: string | null;
  onOpenBattle: (battleId: string) => void;
  onOpenEquipment: (equipmentId: string) => void;
  onOpenFigure: (figureId: string) => void;
}

export const WwiiLibraryView: React.FC<WwiiLibraryViewProps> = ({
  initialSectionId,
  onOpenBattle,
  onOpenEquipment,
  onOpenFigure,
}) => {
  const { theme } = useApp();
  const isDark = theme === 'futuristic';

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(initialSectionId || WWII_SECTIONS[0].id);

  useEffect(() => {
    if (initialSectionId && WWII_SECTIONS.some((s) => s.id === initialSectionId)) {
      setSelectedId(initialSectionId);
    }
  }, [initialSectionId]);

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return WWII_SECTIONS;
    return WWII_SECTIONS.filter(
      (sec) =>
        sec.title.toLowerCase().includes(q) ||
        sec.subtitle.toLowerCase().includes(q) ||
        sec.summary.toLowerCase().includes(q) ||
        sec.theatre.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const activeSection = useMemo(
    () => WWII_SECTIONS.find((s) => s.id === selectedId) || filteredSections[0] || WWII_SECTIONS[0],
    [selectedId, filteredSections]
  );

  const isHolocaustSection = activeSection.id === 'sec-holocaust';

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Left Chapter Index */}
      <div className="xl:col-span-4 space-y-4">
        <div
          className={cn(
            'p-4 rounded-2xl border space-y-3',
            isDark ? 'bg-slate-900/75 border-slate-800' : 'bg-[#211911]/90 border-amber-900/40'
          )}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black uppercase tracking-wider flex items-center gap-2">
              <BookOpen size={15} className="text-amber-400" />
              19 Historical Chapters
            </h2>
            <span className="text-xs font-mono opacity-70">{filteredSections.length}/19</span>
          </div>

          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-60" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topics, theatres, events..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-black/35 border border-slate-700/80 text-xs focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="space-y-1.5 max-h-[640px] overflow-y-auto pr-1">
            {filteredSections.map((sec) => {
              const active = sec.id === activeSection.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setSelectedId(sec.id)}
                  className={cn(
                    'w-full text-left p-3 rounded-xl border transition-all cursor-pointer',
                    active
                      ? isDark
                        ? 'bg-cyan-950/60 border-cyan-400'
                        : 'bg-amber-950/60 border-amber-400'
                      : 'bg-black/25 border-white/10 hover:border-white/30'
                  )}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono opacity-75">
                    <span>Chapter {sec.number.toString().padStart(2, '0')}</span>
                    <span>{sec.timeframe}</span>
                  </div>
                  <p className="font-bold text-sm mt-0.5">{sec.title}</p>
                  <p className="text-xs opacity-70 truncate mt-0.5">{sec.theatre}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right Reading Monograph */}
      <article
        className={cn(
          'xl:col-span-8 p-6 rounded-2xl border space-y-6',
          isHolocaustSection
            ? 'bg-[#111216] border-stone-700 text-stone-100'
            : isDark
              ? 'bg-slate-900/75 border-slate-800 text-slate-100'
              : 'bg-[#211911]/90 border-amber-900/40 text-amber-50'
        )}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-start pb-5 border-b border-white/10">
          <div className="md:col-span-2 space-y-2">
            <p className="text-xs font-mono uppercase tracking-[0.18em] text-amber-400">
              Section {activeSection.number.toString().padStart(2, '0')} of 19 · {activeSection.timeframe} ·{' '}
              {activeSection.theatre}
            </p>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">{activeSection.title}</h1>
            <p className="text-sm font-semibold opacity-80">{activeSection.subtitle}</p>
            <p className="text-sm leading-relaxed opacity-90 pt-1">{activeSection.summary}</p>
          </div>
          <div className="rounded-xl overflow-hidden border border-white/15">
            <img
              src={WWII_ARCHIVAL_PLATES[activeSection.plateId].src}
              alt={WWII_ARCHIVAL_PLATES[activeSection.plateId].caption}
              className="w-full h-40 object-cover"
            />
            <p className="p-2 text-[10px] opacity-75 bg-black/50">
              {WWII_ARCHIVAL_PLATES[activeSection.plateId].caption}
            </p>
          </div>
        </div>

        {/* Historical Narrative Paragraphs */}
        <div className="space-y-4 text-sm sm:text-[15px] leading-relaxed opacity-95">
          {activeSection.paragraphs.map((para, idx) => (
            <p key={idx}>{para}</p>
          ))}
        </div>

        {/* Key Documented Facts */}
        <div className="p-4 rounded-xl bg-black/30 border border-white/10 space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
            Key Documented Historical Facts
          </h3>
          <ul className="space-y-1.5 text-xs sm:text-sm list-disc pl-5 opacity-90">
            {activeSection.keyFacts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </div>

        {/* Historiography & Methodological Note */}
        <div className="p-4 rounded-xl bg-black/35 border border-white/10 text-xs space-y-1">
          <h3 className="font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
            <ScrollText size={13} /> Archival & Historiographical Context
          </h3>
          <p className="opacity-85 leading-relaxed">{activeSection.historiographyNote}</p>
        </div>

        {/* Cross-Navigation Links */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-white/10">
          <div className="space-y-2">
            <h4 className="text-[11px] font-bold uppercase tracking-wider opacity-75 flex items-center gap-1.5">
              <Crosshair size={12} /> Related Battles
            </h4>
            <div className="flex flex-col gap-1.5">
              {activeSection.relatedBattleIds.map((bid) => {
                const battle = WWII_BATTLES.find((b) => b.id === bid);
                if (!battle) return null;
                return (
                  <button
                    key={bid}
                    type="button"
                    onClick={() => onOpenBattle(bid)}
                    className="text-left px-3 py-1.5 rounded-lg bg-black/30 border border-white/10 hover:border-amber-400 text-xs font-semibold flex items-center justify-between cursor-pointer"
                  >
                    <span className="truncate">{battle.name}</span>
                    <ArrowRight size={12} className="shrink-0 ml-1 opacity-70" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-[11px] font-bold uppercase tracking-wider opacity-75 flex items-center gap-1.5">
              <Wrench size={12} /> Related 3D Exhibits
            </h4>
            <div className="flex flex-col gap-1.5">
              {activeSection.relatedEquipmentIds.map((eid) => {
                const eq = WWII_EQUIPMENT.find((e) => e.id === eid);
                if (!eq) return null;
                return (
                  <button
                    key={eid}
                    type="button"
                    onClick={() => onOpenEquipment(eid)}
                    className="text-left px-3 py-1.5 rounded-lg bg-black/30 border border-white/10 hover:border-cyan-400 text-xs font-semibold flex items-center justify-between cursor-pointer"
                  >
                    <span className="truncate">{eq.name}</span>
                    <ArrowRight size={12} className="shrink-0 ml-1 opacity-70" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <h4 className="text-[11px] font-bold uppercase tracking-wider opacity-75 flex items-center gap-1.5">
              <Users size={12} /> Key Leaders & Figures
            </h4>
            <div className="flex flex-col gap-1.5">
              {activeSection.relatedFigureIds.map((fid) => {
                const fig = WWII_FIGURES.find((f) => f.id === fid);
                if (!fig) return null;
                return (
                  <button
                    key={fid}
                    type="button"
                    onClick={() => onOpenFigure(fid)}
                    className="text-left px-3 py-1.5 rounded-lg bg-black/30 border border-white/10 hover:border-emerald-400 text-xs font-semibold flex items-center justify-between cursor-pointer"
                  >
                    <span className="truncate">{fig.name}</span>
                    <ArrowRight size={12} className="shrink-0 ml-1 opacity-70" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Institutional Citations */}
        <div className="pt-3 border-t border-white/10 text-[11px] opacity-75 flex flex-wrap gap-4">
          <span className="font-bold">Sources & Institutional Records:</span>
          {activeSection.sources.map((src) => (
            <span key={src.title}>
              {src.institution} — <em>{src.title}</em> ({src.detail})
            </span>
          ))}
        </div>
      </article>
    </div>
  );
};
