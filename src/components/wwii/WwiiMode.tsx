import React, { useState } from 'react';
import {
  Compass,
  BookOpen,
  Globe,
  Crosshair,
  Plane,
  Shield,
  Calendar,
  Users,
  ScrollText,
  ArrowRight,
  Landmark,
} from 'lucide-react';
import { useApp } from '../Layout';
import { cn } from '../../lib/utils';
import { WWII_ARCHIVAL_PLATES } from '../../data/wwii/archivalAssets';
import { WWII_SECTIONS } from '../../data/wwii/libraryAndTimeline';
import { WWII_BATTLES } from '../../data/wwii/battles';
import { WWII_EQUIPMENT } from '../../data/wwii/equipment';
import { WWII_ENVIRONMENTS, WWII_FIGURES } from '../../data/wwii/environmentsAndPeople';
import { WwiiInteractiveMap } from './WwiiInteractiveMap';
import { WwiiTimelineView } from './WwiiTimelineView';
import { WwiiLibraryView } from './WwiiLibraryView';
import { WwiiBattlesView } from './WwiiBattlesView';
import { WwiiTechMuseum } from './WwiiTechMuseum';
import { WwiiEnvironmentsView } from './WwiiEnvironmentsView';
import { WwiiFiguresView } from './WwiiFiguresView';

export type WwiiTab =
  | 'hub'
  | 'library'
  | 'map'
  | 'battles'
  | 'tech'
  | 'environments'
  | 'timeline'
  | 'figures';

export const WwiiMode: React.FC = () => {
  const { theme } = useApp();
  const isDark = theme === 'futuristic';

  const [activeTab, setActiveTab] = useState<WwiiTab>('hub');
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [selectedBattleId, setSelectedBattleId] = useState<string | null>(null);
  const [selectedEquipmentId, setSelectedEquipmentId] = useState<string | null>(null);
  const [selectedFigureId, setSelectedFigureId] = useState<string | null>(null);
  const [highlightedTimelineId, setHighlightedTimelineId] = useState<string | null>(null);
  const [mapFocus, setMapFocus] = useState<{ locationId: string | null; year: number | null }>({
    locationId: null,
    year: null,
  });
  const [showStandardsModal, setShowStandardsModal] = useState(false);

  const openLibrarySection = (sectionId: string) => {
    setSelectedSectionId(sectionId);
    setActiveTab('library');
  };

  const openBattle = (battleId: string) => {
    setSelectedBattleId(battleId);
    setActiveTab('battles');
  };

  const openEquipment = (equipmentId: string) => {
    setSelectedEquipmentId(equipmentId);
    setActiveTab('tech');
  };

  const openFigure = (figureId: string) => {
    setSelectedFigureId(figureId);
    setActiveTab('figures');
  };

  const openMapAt = (locationId: string | null, year: number | null) => {
    setMapFocus({ locationId, year });
    setActiveTab('map');
  };

  const openTimelineEvent = (eventId: string) => {
    setHighlightedTimelineId(eventId);
    setActiveTab('timeline');
  };

  const navItems: { id: WwiiTab; label: string; icon: React.ReactNode }[] = [
    { id: 'hub', label: 'WWII Overview Hub', icon: <Landmark size={14} /> },
    { id: 'library', label: 'Knowledge Library (19)', icon: <BookOpen size={14} /> },
    { id: 'map', label: 'Interactive Map (1939–45)', icon: <Globe size={14} /> },
    { id: 'battles', label: `Battles (${WWII_BATTLES.length})`, icon: <Crosshair size={14} /> },
    { id: 'tech', label: `3D Tech Museum (${WWII_EQUIPMENT.length})`, icon: <Plane size={14} /> },
    { id: 'environments', label: `Trenches & 3D Sites (${WWII_ENVIRONMENTS.length})`, icon: <Shield size={14} /> },
    { id: 'timeline', label: 'Timeline (1939–45)', icon: <Calendar size={14} /> },
    { id: 'figures', label: `People & Chat (${WWII_FIGURES.length})`, icon: <Users size={14} /> },
  ];

  return (
    <div className="space-y-6 pb-12">
      {/* Persistent Sub-Navigation Bar */}
      <div
        className={cn(
          'p-3 rounded-2xl border flex flex-wrap items-center justify-between gap-2',
          isDark
            ? 'bg-slate-950/90 border-slate-800 text-slate-100'
            : 'bg-[#1f170f]/95 border-amber-900/50 text-amber-50'
        )}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={cn(
                  'px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-colors cursor-pointer',
                  active
                    ? isDark
                      ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                      : 'bg-amber-500 text-stone-950 border-amber-300'
                    : 'border-white/10 hover:border-white/30 opacity-85 hover:opacity-100'
                )}
              >
                {item.icon}
                {item.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowStandardsModal((v) => !v)}
          className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-white/15 hover:border-amber-400 flex items-center gap-1.5 cursor-pointer"
        >
          <ScrollText size={13} />
          Sources & Standards
        </button>
      </div>

      {showStandardsModal && (
        <div
          className={cn(
            'p-5 rounded-2xl border space-y-2 text-xs leading-relaxed',
            isDark ? 'bg-slate-900/95 border-cyan-700/60' : 'bg-[#241b12] border-amber-700/60'
          )}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-amber-300 uppercase tracking-wider">
              Chronos WWII Archival & Educational Standards
            </h3>
            <button
              type="button"
              onClick={() => setShowStandardsModal(false)}
              className="text-xs underline opacity-80 hover:opacity-100 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
          <p className="opacity-90">
            This exhibition presents historical analysis covering 1939–1945 grounded in public scholarship from the{' '}
            <strong>Imperial War Museums (London)</strong>, <strong>The National WWII Museum (New Orleans)</strong>,{' '}
            <strong>US National Archives (NARA)</strong>, <strong>UK National Archives (Kew)</strong>,{' '}
            <strong>Library of Congress</strong>, <strong>Yad Vashem</strong>, and the{' '}
            <strong>United States Holocaust Memorial Museum</strong>.
          </p>
          <p className="opacity-80">
            All 3D field environments distinguish documented historical survey measurements from representative artistic reconstructions. Military equipment models and technology modules remain strictly historical, analytical, and non-operational. Historical leader conversations inside Chronos Comm-Link are interactive AI educational reconstructions and do not fabricate genuine verbatim transcripts.
          </p>
        </div>
      )}

      {/* HUB OVERVIEW LANDING VIEW */}
      {activeTab === 'hub' && (
        <div className="space-y-8">
          {/* Hero Masthead */}
          <section
            className={cn(
              'relative rounded-3xl border overflow-hidden grid grid-cols-1 lg:grid-cols-12',
              isDark
                ? 'bg-slate-950 border-slate-800 text-slate-100'
                : 'bg-[#1c150e] border-amber-900/50 text-amber-50'
            )}
          >
            <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <p className="text-xs font-mono uppercase tracking-[0.25em] text-amber-400">
                  Chronos Permanent Collection · 1939 — 1945
                </p>
                <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.08]">
                  World War II: The Conflict That Shaped the Modern World
                </h1>
                <p className="text-sm sm:text-base opacity-85 leading-relaxed max-w-2xl">
                  Explore six years of global mobilization, industrial engineering, civilian endurance, liberation, and human cost through an integrated research library, animated 1939–1945 world map, 32 interactive 3D engineering exhibits, battlefield reconstructions, and 29 campaign monographs.
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('map')}
                  className="px-4 py-2.5 rounded-xl bg-amber-500 text-stone-950 text-xs sm:text-sm font-black flex items-center gap-2 hover:bg-amber-400 cursor-pointer"
                >
                  <Compass size={16} /> Explore Interactive Map (1939–1945)
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('tech')}
                  className="px-4 py-2.5 rounded-xl border border-white/25 hover:border-amber-400 text-xs sm:text-sm font-bold flex items-center gap-2 cursor-pointer"
                >
                  <Plane size={16} /> Enter 3D Tech Museum (32 Exhibits)
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 relative min-h-[260px]">
              <img
                src={WWII_ARCHIVAL_PLATES['archive-desk'].src}
                alt={WWII_ARCHIVAL_PLATES['archive-desk'].caption}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/90 via-black/55 to-transparent text-[11px] text-slate-200">
                {WWII_ARCHIVAL_PLATES['archive-desk'].caption}
              </div>
            </div>
          </section>

          {/* Major Exhibition Wings Grid */}
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                tab: 'map' as WwiiTab,
                title: 'Interactive Global Map (1939–1945)',
                subtitle: 'Animated timeline slider, 7 campaign layer filters, front lines & location dossiers.',
                plate: WWII_ARCHIVAL_PLATES['archive-desk'],
              },
              {
                tab: 'tech' as WwiiTab,
                title: '3D Military Technology Exhibition',
                subtitle: '32 interactive aircraft, warships, submarines, tanks, exploded views & shell physics.',
                plate: WWII_ARCHIVAL_PLATES['airfield-hangar'],
              },
              {
                tab: 'environments' as WwiiTab,
                title: 'Trenches, Bunkers & Battlefields',
                subtitle: '10 navigable 3D architectural reconstructions + interactive trench cross-section mode.',
                plate: WWII_ARCHIVAL_PLATES['trench-coastal'],
              },
              {
                tab: 'battles' as WwiiTab,
                title: '29 Major Battles & Campaigns',
                subtitle: 'Comprehensive 12-section monographs across European, Mediterranean, Pacific & Atlantic theatres.',
                plate: WWII_ARCHIVAL_PLATES['pacific-fleet'],
              },
              {
                tab: 'timeline' as WwiiTab,
                title: 'Chronological Timeline Explorer',
                subtitle: 'Filter pivotal events by year, theatre, category & country, synced with the map.',
                plate: WWII_ARCHIVAL_PLATES['aftermath-hall'],
              },
              {
                tab: 'figures' as WwiiTab,
                title: 'Leaders, Commanders & Comm-Link',
                subtitle: '10 biographies with balanced historical evaluations and guided educational dialogue.',
                plate: WWII_ARCHIVAL_PLATES['archive-desk'],
              },
            ].map((wing) => (
              <button
                key={wing.tab}
                type="button"
                onClick={() => setActiveTab(wing.tab)}
                className={cn(
                  'group text-left rounded-2xl border overflow-hidden flex flex-col transition-all cursor-pointer',
                  isDark
                    ? 'bg-slate-900/75 border-slate-800 hover:border-cyan-400'
                    : 'bg-[#211911]/90 border-amber-900/40 hover:border-amber-400'
                )}
              >
                <div className="h-36 overflow-hidden relative">
                  <img
                    src={wing.plate.src}
                    alt={wing.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                  <div>
                    <h3 className="font-black text-base group-hover:text-amber-300 transition-colors">
                      {wing.title}
                    </h3>
                    <p className="text-xs opacity-80 mt-1 leading-relaxed">{wing.subtitle}</p>
                  </div>
                  <span className="text-xs font-bold text-amber-400 inline-flex items-center gap-1 pt-1">
                    Enter Exhibition <ArrowRight size={13} />
                  </span>
                </div>
              </button>
            ))}
          </section>

          {/* All 19 Thematic Sections Index Grid */}
          <section
            className={cn(
              'p-6 rounded-2xl border space-y-4',
              isDark ? 'bg-slate-900/75 border-slate-800' : 'bg-[#211911]/90 border-amber-900/40'
            )}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-400">
                  Complete Curated Syllabus
                </p>
                <h2 className="text-xl sm:text-2xl font-black">
                  All 19 Core Historical Sections (1939–1945)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => openLibrarySection(WWII_SECTIONS[0].id)}
                className="text-xs font-bold text-cyan-300 hover:underline self-start cursor-pointer"
              >
                Open Full Library Reader →
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {WWII_SECTIONS.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => openLibrarySection(sec.id)}
                  className="text-left p-3.5 rounded-xl bg-black/30 border border-white/10 hover:border-amber-400 transition-colors cursor-pointer space-y-1"
                >
                  <div className="flex items-center justify-between text-[10px] font-mono opacity-65">
                    <span>Section {sec.number.toString().padStart(2, '0')}</span>
                    <span>{sec.timeframe}</span>
                  </div>
                  <h3 className="font-bold text-sm">{sec.title}</h3>
                  <p className="text-xs opacity-75 line-clamp-2">{sec.summary}</p>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* SUBTAB VIEWS */}
      {activeTab === 'library' && (
        <WwiiLibraryView
          initialSectionId={selectedSectionId}
          onOpenBattle={openBattle}
          onOpenEquipment={openEquipment}
          onOpenFigure={openFigure}
        />
      )}

      {activeTab === 'map' && (
        <WwiiInteractiveMap
          initialLocationId={mapFocus.locationId}
          initialYear={mapFocus.year}
          onOpenBattle={openBattle}
          onOpenFigure={openFigure}
          onOpenTimelineEvent={openTimelineEvent}
        />
      )}

      {activeTab === 'battles' && (
        <WwiiBattlesView
          initialBattleId={selectedBattleId}
          onLocateOnMap={(yr) => openMapAt(null, yr)}
          onOpenEquipment={openEquipment}
          onOpenFigure={openFigure}
        />
      )}

      {activeTab === 'tech' && (
        <WwiiTechMuseum initialEquipmentId={selectedEquipmentId} />
      )}

      {activeTab === 'environments' && <WwiiEnvironmentsView />}

      {activeTab === 'timeline' && (
        <WwiiTimelineView
          highlightedEventId={highlightedTimelineId}
          onLocateOnMap={(locId, yr) => openMapAt(locId, yr)}
          onOpenBattle={openBattle}
          onOpenFigure={openFigure}
        />
      )}

      {activeTab === 'figures' && (
        <WwiiFiguresView
          initialFigureId={selectedFigureId}
          onOpenBattle={openBattle}
          onOpenTimelineEvent={openTimelineEvent}
        />
      )}
    </div>
  );
};
