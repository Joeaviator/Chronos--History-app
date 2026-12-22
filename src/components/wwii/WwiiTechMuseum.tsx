import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import {
  Plane,
  Anchor,
  Shield,
  Scale,
  Atom,
  BookOpen,
  Info,
  CheckCircle2,
  AlertTriangle,
  Wrench,
  Columns2,
  Focus,
  ChevronDown,
  ChevronUp,
  FileText,
  Cpu,
} from 'lucide-react';
import { useApp } from '../Layout';
import { cn } from '../../lib/utils';
import {
  WWII_AMMUNITION_CATEGORIES,
  WWII_EQUIPMENT,
  WWII_SELECTION_CRITERIA,
} from '../../data/wwii/equipment';
import { WWII_ARCHIVAL_PLATES } from '../../data/wwii/archivalAssets';
import { WwiiEquipment, WwiiEquipmentCategory, WwiiPaintScheme } from '../../data/wwii/types';
import { AircraftDiagramSvg } from './AircraftDiagramSvg';
import { TigerDiagramSvg, TigerZoneId } from './TigerDiagramSvg';
import { T34DiagramSvg, T34ZoneId } from './T34DiagramSvg';
import { ShermanDiagramSvg, ShermanZoneId } from './ShermanDiagramSvg';
import { ChurchillDiagramSvg, ChurchillZoneId } from './ChurchillDiagramSvg';
import { ChihaDiagramSvg, ChihaZoneId } from './ChihaDiagramSvg';
import { Is2DiagramSvg, Is2ZoneId } from './Is2DiagramSvg';
import { PantherDiagramSvg, PantherZoneId } from './PantherDiagramSvg';
import { Panzer4DiagramSvg, Panzer4ZoneId } from './Panzer4DiagramSvg';

const LazyTech3DViewer = lazy(() =>
  import('./WwiiTech3DViewer').then((m) => ({ default: m.WwiiTech3DViewer }))
);
const LazyAircraft3DViewer = lazy(() =>
  import('./WwiiAircraft3DViewer').then((m) => ({ default: m.WwiiAircraft3DViewer }))
);
const LazyTiger3DViewer = lazy(() =>
  import('./WwiiTiger3DViewer').then((m) => ({ default: m.WwiiTiger3DViewer }))
);
const LazyT34Viewer = lazy(() =>
  import('./WwiiT34Viewer').then((m) => ({ default: m.WwiiT34Viewer }))
);
const LazyShermanViewer = lazy(() =>
  import('./WwiiShermanViewer').then((m) => ({ default: m.WwiiShermanViewer }))
);
const LazyChurchillViewer = lazy(() =>
  import('./WwiiChurchillViewer').then((m) => ({ default: m.WwiiChurchillViewer }))
);
const LazyChihaViewer = lazy(() =>
  import('./WwiiChihaViewer').then((m) => ({ default: m.WwiiChihaViewer }))
);
const LazyIs2Viewer = lazy(() =>
  import('./WwiiIs2Viewer').then((m) => ({ default: m.WwiiIs2Viewer }))
);
const LazyPantherViewer = lazy(() =>
  import('./WwiiPantherViewer').then((m) => ({ default: m.WwiiPantherViewer }))
);
const LazyPanzer4Viewer = lazy(() =>
  import('./WwiiPanzer4Viewer').then((m) => ({ default: m.WwiiPanzer4Viewer }))
);

const TIGER_COMP_TO_ZONE: Record<string, TigerZoneId> = {
  'tiger-88': 'gun-88',
  'tiger-mantlet': 'turret-mantlet',
  'tiger-cupola': 'cupola',
  'tiger-glacis': 'glacis-visor',
  'tiger-wheels': 'running-gear',
  'tiger-tracks': 'tracks',
  'tiger-engine': 'engine-deck',
  'tiger-hull': 'hull-sponsons',
};

const T34_COMP_TO_ZONE: Record<string, T34ZoneId> = {
  't34-85mm': 'gun-85',
  't34-turret': 'turret-mantlet',
  't34-cupola': 'cupola',
  't34-glacis': 'glacis-driver',
  't34-christie': 'christie-wheels',
  't34-tracks': 'tracks',
  't34-engine': 'engine-deck',
  't34-hull': 'hull-fuel',
};

const SHERMAN_COMP_TO_ZONE: Record<string, ShermanZoneId> = {
  'sherman-76mm': 'gun-76',
  'sherman-turret': 'turret-t23',
  'sherman-cupola': 'cupola',
  'sherman-glacis': 'glacis-hatches',
  'sherman-hvss': 'hvss-suspension',
  'sherman-tracks': 'tracks',
  'sherman-engine': 'engine-deck',
  'sherman-hull': 'hull-stowage',
};

const CHURCHILL_COMP_TO_ZONE: Record<string, ChurchillZoneId> = {
  'churchill-75mm': 'gun-75',
  'churchill-turret': 'turret-152',
  'churchill-cupola': 'cupola',
  'churchill-glacis': 'glacis-152',
  'churchill-wheels': 'bogies-11',
  'churchill-tracks': 'tracks',
  'churchill-engine': 'engine-deck',
  'churchill-hull': 'hull-doors',
};

const CHIHA_COMP_TO_ZONE: Record<string, ChihaZoneId> = {
  'chiha-hull': 'chiha-hull',
  'chiha-glacis': 'chiha-glacis',
  'chiha-turret': 'chiha-turret',
  'chiha-57mm': 'chiha-57mm',
  'chiha-cupola': 'chiha-cupola',
  'chiha-suspension': 'chiha-suspension',
  'chiha-wheels': 'chiha-wheels',
  'chiha-tracks': 'chiha-tracks',
  'chiha-engine': 'chiha-engine',
};

const IS2_COMP_TO_ZONE: Record<string, Is2ZoneId> = {
  'is2-hull': 'is2-hull',
  'is2-glacis': 'is2-glacis',
  'is2-turret': 'is2-turret',
  'is2-122mm': 'is2-122mm',
  'is2-cupola': 'is2-cupola',
  'is2-wheels': 'is2-wheels',
  'is2-tracks': 'is2-tracks',
  'is2-engine': 'is2-engine',
};

const PANTHER_COMP_TO_ZONE: Record<string, PantherZoneId> = {
  'panther-hull': 'panther-hull',
  'panther-glacis': 'panther-glacis',
  'panther-turret': 'panther-turret',
  'panther-kwk42': 'panther-kwk42',
  'panther-cupola': 'panther-cupola',
  'panther-wheels': 'panther-wheels',
  'panther-tracks': 'panther-tracks',
  'panther-engine': 'panther-engine',
};

const PANZER4_COMP_TO_ZONE: Record<string, Panzer4ZoneId> = {
  'pz4-kwk40': 'pz4-kwk40',
  'pz4-turret': 'pz4-turret',
  'pz4-cupola': 'pz4-cupola',
  'pz4-glacis': 'pz4-glacis',
  'pz4-wheels': 'pz4-wheels',
  'pz4-tracks': 'pz4-tracks',
  'pz4-engine': 'pz4-engine',
  'pz4-schurzen': 'pz4-schurzen',
};

interface WwiiTechMuseumProps {
  initialEquipmentId?: string | null;
}

const TECHNOLOGY_CONCEPTS = [
  {
    id: 'radar',
    title: 'Microwave Radar & Cavity Magnetron',
    summary:
      'Early Chain Home coastal masts detected high-flying bomber streams; the 1940 British cavity magnetron shrunk centimetric radar small enough to fit inside night-fighter noses and maritime patrol aircraft against surfaced U-boats.',
    impact: 'Enabled defensive vectoring in the Battle of Britain and closed the Mid-Atlantic U-boat gap.',
  },
  {
    id: 'sonar',
    title: 'ASDIC / Active Sonar & Acoustic Hydrophones',
    summary:
      'Sound Navigation and Ranging transmitted high-frequency acoustic pulses through seawater to bounce off submerged submarine pressure hulls, though sharp thermocline temperature layers could bend echoes.',
    impact: 'Gave Allied convoy escorts underwater detection capability alongside Huff-Duff radio direction finding.',
  },
  {
    id: 'propulsion',
    title: 'Supercharged Piston Engines & Early Turbojets',
    summary:
      'Two-stage mechanical superchargers compressed thin upper-troposphere air so engines like the Rolls-Royce Merlin 61 kept high horsepower at 30,000 ft. By 1944, centrifugal-flow Whittle and axial-flow Junkers Jumo 004 turbojets introduced reaction flight.',
    impact: 'Dictated high-altitude escort reach over Berlin and set postwar aviation foundations.',
  },
  {
    id: 'armour',
    title: 'Sloped Rolled Homogeneous Armour & Face-Hardening',
    summary:
      'Angling a plate at 60° (as on the Soviet T-34 and German Panther) forced incoming projectiles to bore through roughly double line-of-sight steel thickness while raising shell ricochet odds.',
    impact: 'Replaced steep flat-sided interwar tanks with sloped ballistic hulls.',
  },
];

export const WwiiTechMuseum: React.FC<WwiiTechMuseumProps> = ({ initialEquipmentId }) => {
  const { theme } = useApp();
  const isDark = theme === 'futuristic';

  const initialItem = useMemo(
    () => WWII_EQUIPMENT.find((e) => e.id === initialEquipmentId) || WWII_EQUIPMENT[0],
    [initialEquipmentId]
  );

  const [tab, setTab] = useState<WwiiEquipmentCategory | 'tech-explained'>(initialItem.category);
  const [countryFilter, setCountryFilter] = useState<string>('ALL');
  const [selectedId, setSelectedId] = useState<string>(initialItem.id);
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(
    initialItem.category === 'aircraft' ? null : initialItem.components[0]?.id || null
  );
  const [focusRequestTick, setFocusRequestTick] = useState<number>(0);
  const [catalogExpandedMobile, setCatalogExpandedMobile] = useState<boolean>(false);
  const [activePaint, setActivePaint] = useState<WwiiPaintScheme>(initialItem.paintSchemes[0]);
  const [compareMode, setCompareMode] = useState(false);
  const [compareTargetId, setCompareTargetId] = useState<string>('');
  const [showCriteria, setShowCriteria] = useState(false);

  // Sync deep-link handoff when returning from battles/library
  useEffect(() => {
    if (!initialEquipmentId) return;
    const found = WWII_EQUIPMENT.find((e) => e.id === initialEquipmentId);
    if (found) {
      setTab(found.category);
      setCountryFilter('ALL');
      setSelectedId(found.id);
      setSelectedComponentId(
        found.category === 'aircraft' ||
          found.id === 'tiger-i' ||
          found.id === 't34' ||
          found.id === 'm4-sherman' ||
          found.id === 'churchill-tank'
          ? null
          : found.components[0]?.id || null
      );
      setFocusRequestTick(0);
      setActivePaint(found.paintSchemes[0]);
    }
  }, [initialEquipmentId]);

  const categoryItems = useMemo(() => {
    if (tab === 'tech-explained') return [];
    return WWII_EQUIPMENT.filter(
      (item) =>
        item.category === tab &&
        (countryFilter === 'ALL' || item.country === countryFilter)
    );
  }, [tab, countryFilter]);

  const allSameCategory = useMemo(
    () => (tab === 'tech-explained' ? [] : WWII_EQUIPMENT.filter((e) => e.category === tab)),
    [tab]
  );

  const activeItem: WwiiEquipment = useMemo(() => {
    const match = categoryItems.find((i) => i.id === selectedId);
    return match || categoryItems[0] || WWII_EQUIPMENT[0];
  }, [categoryItems, selectedId]);

  const compareItem: WwiiEquipment | null = useMemo(() => {
    if (!compareMode) return null;
    const pool = allSameCategory.filter((i) => i.id !== activeItem.id);
    return pool.find((i) => i.id === compareTargetId) || pool[0] || null;
  }, [compareMode, allSameCategory, activeItem.id, compareTargetId]);

  const handleSelectItem = (item: WwiiEquipment) => {
    setSelectedId(item.id);
    setSelectedComponentId(
      item.category === 'aircraft' ||
        item.id === 'tiger-i' ||
        item.id === 't34' ||
        item.id === 'm4-sherman' ||
        item.id === 'churchill-tank'
        ? null
        : item.components[0]?.id || null
    );
    setFocusRequestTick(0);
    setActivePaint(item.paintSchemes[0]);
    setCatalogExpandedMobile(false);
  };

  const handleSelectComponent = (componentId: string | null, focusCamera = false) => {
    setSelectedComponentId(componentId);
    if (focusCamera && componentId) {
      setFocusRequestTick((t) => t + 1);
    }
  };

  const handleTabSwitch = (nextTab: WwiiEquipmentCategory | 'tech-explained') => {
    setTab(nextTab);
    setCountryFilter('ALL');
    setCompareMode(false);
    if (nextTab !== 'tech-explained') {
      const first = WWII_EQUIPMENT.find((e) => e.category === nextTab);
      if (first) handleSelectItem(first);
    }
  };

  const countries = ['ALL', 'United Kingdom', 'United States', 'Soviet Union', 'Germany', 'Japan', 'Italy'];
  const activeComponent = activeItem.components.find((c) => c.id === selectedComponentId) || activeItem.components[0];

  return (
    <div className="space-y-6">
      {/* Header & Top Navigation */}
      <div
        className={cn(
          'p-5 rounded-2xl border',
          isDark
            ? 'bg-slate-900/75 border-slate-800 text-slate-100'
            : 'bg-[#211911]/90 border-amber-900/40 text-amber-50'
        )}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-400">
              3D Military Technology Exhibition · 32 Vessels, Aircraft & Tanks
            </p>
            <h2 className="text-2xl sm:text-3xl font-black tracking-tight mt-1">
              Comparative Engineering & Historical Impact Gallery
            </h2>
            <p className="text-sm opacity-80 mt-1 max-w-3xl">
              Curated by industrial scale, theatre adaptation, metallurgical limits, and doctrinal influence — never simply fame alone.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCriteria((v) => !v)}
            className={cn(
              'px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-2 self-start cursor-pointer',
              showCriteria
                ? isDark
                  ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                  : 'bg-amber-600/30 border-amber-400 text-amber-100'
                : 'border-slate-700 hover:border-slate-500'
            )}
          >
            <Info size={14} />
            {showCriteria ? 'Hide Selection Criteria' : 'Why Were These Selected?'}
          </button>
        </div>

        {showCriteria && (
          <div className="mt-4 pt-4 border-t border-slate-800/80 space-y-3">
            <p className="text-xs opacity-85">{WWII_SELECTION_CRITERIA.summary}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {WWII_SELECTION_CRITERIA.criteria.map((c) => (
                <div key={c.name} className="p-3 rounded-xl bg-black/30 border border-white/10">
                  <p className="text-xs font-bold text-amber-300">{c.name}</p>
                  <p className="text-xs opacity-80 mt-1 leading-relaxed">{c.detail}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Section Tabs */}
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleTabSwitch('aircraft')}
            className={cn(
              'px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border cursor-pointer',
              tab === 'aircraft'
                ? isDark
                  ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                  : 'bg-amber-500 text-stone-950 border-amber-300'
                : 'border-slate-700 hover:border-slate-500 opacity-85'
            )}
          >
            <Plane size={14} /> Aircraft Exhibition (10)
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch('naval')}
            className={cn(
              'px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border cursor-pointer',
              tab === 'naval'
                ? isDark
                  ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                  : 'bg-amber-500 text-stone-950 border-amber-300'
                : 'border-slate-700 hover:border-slate-500 opacity-85'
            )}
          >
            <Anchor size={14} /> Naval & Submarines (12)
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch('tank')}
            className={cn(
              'px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border cursor-pointer',
              tab === 'tank'
                ? isDark
                  ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                  : 'bg-amber-500 text-stone-950 border-amber-300'
                : 'border-slate-700 hover:border-slate-500 opacity-85'
            )}
          >
            <Shield size={14} /> Tanks & Armour (10)
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch('tech-explained')}
            className={cn(
              'px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border cursor-pointer',
              tab === 'tech-explained'
                ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                : 'border-slate-700 hover:border-slate-500 opacity-85'
            )}
          >
            <Atom size={14} /> Technology & Shell Physics Explained
          </button>
        </div>
      </div>

      {tab === 'tech-explained' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {TECHNOLOGY_CONCEPTS.map((tech) => (
              <div
                key={tech.id}
                className={cn(
                  'p-5 rounded-2xl border',
                  isDark ? 'bg-slate-900/75 border-slate-800' : 'bg-[#211911]/90 border-amber-900/40'
                )}
              >
                <h3 className="text-lg font-bold text-amber-300">{tech.title}</h3>
                <p className="text-sm opacity-90 mt-2 leading-relaxed">{tech.summary}</p>
                <p className="text-xs mt-3 pt-3 border-t border-white/10 text-cyan-300">
                  Historical Consequence: {tech.impact}
                </p>
              </div>
            ))}
          </div>

          <div
            className={cn(
              'p-5 rounded-2xl border',
              isDark ? 'bg-slate-900/75 border-slate-800' : 'bg-[#211911]/90 border-amber-900/40'
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-xl font-black">
                  Historical Ordnance Physics — Non-Operational Material Categories
                </h3>
                <p className="text-xs opacity-75 mt-1">
                  Educational overview of kinetic vs. chemical projectile energy classes encountered in WWII armour and artillery studies. No construction or firing instructions.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {WWII_AMMUNITION_CATEGORIES.map((ammo) => (
                <div key={ammo.id} className="p-4 rounded-xl bg-black/35 border border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-black text-amber-400">{ammo.code}</span>
                    <span className="text-[11px] opacity-70">{ammo.eraContext}</span>
                  </div>
                  <h4 className="font-bold text-base">{ammo.name}</h4>
                  <p className="text-xs opacity-90 leading-relaxed">
                    <strong className="text-slate-200">Physical Principle:</strong> {ammo.physicalPrinciple}
                  </p>
                  <p className="text-xs opacity-80 leading-relaxed">
                    <strong className="text-slate-200">Historical Context:</strong> {ammo.typicalHistoricalUse}
                  </p>
                  <p className="text-xs opacity-80 leading-relaxed">
                    <strong className="text-slate-200">Engineering Trade-off:</strong> {ammo.engineeringTradeoffs}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left Rail: Collapsible on Mobile/Tablet, Compact Gallery Index on Desktop */}
          <div className="xl:col-span-3 space-y-4">
            <div
              className={cn(
                'p-4 rounded-2xl border space-y-3',
                isDark ? 'bg-slate-900/75 border-slate-800' : 'bg-[#211911]/90 border-amber-900/40'
              )}
            >
              <div className="flex items-center justify-between gap-2 xl:hidden">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">
                    Selected Exhibit
                  </span>
                  <span className="text-sm font-black">{activeItem.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setCatalogExpandedMobile((v) => !v)}
                  className="px-3 py-1.5 rounded-lg border border-slate-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  {catalogExpandedMobile ? 'Hide Exhibits' : 'Switch Exhibit'}
                  {catalogExpandedMobile ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
              </div>

              <div className={cn('space-y-3', catalogExpandedMobile ? 'block' : 'hidden xl:block')}>
                <label className="block text-[11px] font-bold uppercase tracking-wider opacity-70">
                  Filter by Nation
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {countries.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCountryFilter(c)}
                      className={cn(
                        'px-2.5 py-1 rounded text-xs font-semibold border cursor-pointer',
                        countryFilter === c
                          ? 'bg-amber-500 text-stone-950 border-amber-300'
                          : 'border-slate-700 opacity-80 hover:opacity-100'
                      )}
                    >
                      {c === 'ALL' ? 'All Powers' : c}
                    </button>
                  ))}
                </div>

                <div className="space-y-1.5 max-h-[560px] overflow-y-auto pr-1 pt-2">
                  {categoryItems.length === 0 ? (
                    <p className="text-xs opacity-70 py-4 text-center">
                      No exhibits from {countryFilter} in this wing. Try &ldquo;All Powers&rdquo;.
                    </p>
                  ) : (
                    categoryItems.map((item) => {
                      const selected = item.id === activeItem.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleSelectItem(item)}
                          className={cn(
                            'w-full text-left p-3 rounded-xl border transition-all cursor-pointer',
                            selected
                              ? isDark
                                ? 'bg-cyan-950/60 border-cyan-400'
                                : 'bg-amber-950/60 border-amber-400'
                              : 'bg-black/25 border-white/10 hover:border-white/30'
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-sm">{item.name}</span>
                            <span className="text-[11px] font-mono opacity-75">
                              {item.category === 'aircraft' && !item.glbPath
                                ? '2D Schematic'
                                : item.firstAppearance.split('·')[0].trim()}
                            </span>
                          </div>
                          <p className="text-xs opacity-75 mt-0.5">
                            {item.country} · {item.subType}
                          </p>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Right Stage: Spacious 3D Viewer + Component Explorer + Full Dossier */}
          <div className="xl:col-span-9 space-y-6">
            <Suspense
              fallback={
                <div className="h-[470px] sm:h-[540px] rounded-2xl border border-slate-800 bg-slate-950 flex items-center justify-center text-xs tracking-widest uppercase">
                  Initializing 3D Museum Viewport...
                </div>
              }
            >
              {activeItem.category === 'aircraft' ? (
                <LazyAircraft3DViewer
                  equipment={activeItem}
                  selectedComponentId={selectedComponentId}
                  onSelectComponent={handleSelectComponent}
                  activePaintScheme={activePaint}
                  onSelectPaintScheme={setActivePaint}
                  focusRequestTick={focusRequestTick}
                  isDarkTheme={isDark}
                />
              ) : activeItem.id === 'tiger-i' ? (
                <LazyTiger3DViewer
                  equipment={activeItem}
                  selectedComponentId={selectedComponentId}
                  onSelectComponent={handleSelectComponent}
                  activePaintScheme={activePaint}
                  onSelectPaintScheme={setActivePaint}
                  focusRequestTick={focusRequestTick}
                  isDarkTheme={isDark}
                />
              ) : activeItem.id === 't34' ? (
                <LazyT34Viewer
                  equipment={activeItem}
                  selectedComponentId={selectedComponentId}
                  onSelectComponent={handleSelectComponent}
                  activePaintScheme={activePaint}
                  onSelectPaintScheme={setActivePaint}
                  focusRequestTick={focusRequestTick}
                  isDarkTheme={isDark}
                />
              ) : activeItem.id === 'm4-sherman' ? (
                <LazyShermanViewer
                  equipment={activeItem}
                  selectedComponentId={selectedComponentId}
                  onSelectComponent={handleSelectComponent}
                  activePaintScheme={activePaint}
                  onSelectPaintScheme={setActivePaint}
                  focusRequestTick={focusRequestTick}
                  isDarkTheme={isDark}
                />
              ) : activeItem.id === 'churchill-tank' ? (
                <LazyChurchillViewer
                  equipment={activeItem}
                  selectedComponentId={selectedComponentId}
                  onSelectComponent={handleSelectComponent}
                  activePaintScheme={activePaint}
                  onSelectPaintScheme={setActivePaint}
                  focusRequestTick={focusRequestTick}
                  isDarkTheme={isDark}
                />
              ) : activeItem.id === 'type-97-chiha' ? (
                <LazyChihaViewer
                  equipment={activeItem}
                  selectedComponentId={selectedComponentId}
                  onSelectComponent={handleSelectComponent}
                  activePaintScheme={activePaint}
                  onSelectPaintScheme={setActivePaint}
                  focusRequestTick={focusRequestTick}
                  isDarkTheme={isDark}
                />
              ) : activeItem.id === 'is-2' ? (
                <LazyIs2Viewer
                  equipment={activeItem}
                  selectedComponentId={selectedComponentId}
                  onSelectComponent={handleSelectComponent}
                  activePaintScheme={activePaint}
                  onSelectPaintScheme={setActivePaint}
                  focusRequestTick={focusRequestTick}
                  isDarkTheme={isDark}
                />
              ) : activeItem.id === 'panther' ? (
                <LazyPantherViewer
                  equipment={activeItem}
                  selectedComponentId={selectedComponentId}
                  onSelectComponent={handleSelectComponent}
                  activePaintScheme={activePaint}
                  onSelectPaintScheme={setActivePaint}
                  focusRequestTick={focusRequestTick}
                  isDarkTheme={isDark}
                />
              ) : activeItem.id === 'panzer-iv' ? (
                <LazyPanzer4Viewer
                  equipment={activeItem}
                  selectedComponentId={selectedComponentId}
                  onSelectComponent={handleSelectComponent}
                  activePaintScheme={activePaint}
                  onSelectPaintScheme={setActivePaint}
                  focusRequestTick={focusRequestTick}
                  isDarkTheme={isDark}
                />
              ) : (
                <LazyTech3DViewer
                  equipment={activeItem}
                  selectedComponentId={selectedComponentId}
                  onSelectComponent={setSelectedComponentId}
                  activePaintScheme={activePaint}
                  onSelectPaintScheme={setActivePaint}
                  isDarkTheme={isDark}
                />
              )}
            </Suspense>

            {/* Rebuilt Component Explorer */}
            <div
              className={cn(
                'p-5 rounded-2xl border space-y-4',
                isDark ? 'bg-slate-900/75 border-slate-800' : 'bg-[#211911]/90 border-amber-900/40'
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider opacity-80 flex items-center gap-1.5">
                    <Wrench size={13} />
                    {activeItem.category === 'aircraft'
                      ? 'Aircraft Component Explorer & Blueprint'
                      : activeItem.id === 'tiger-i' ||
                          activeItem.id === 't34' ||
                          activeItem.id === 'm4-sherman' ||
                          activeItem.id === 'churchill-tank' ||
                          activeItem.id === 'type-97-chiha' ||
                          activeItem.id === 'is-2' ||
                          activeItem.id === 'panther' ||
                          activeItem.id === 'panzer-iv'
                        ? 'Armour Component Explorer & Orthographic Blueprint'
                        : 'Inspect Assemblies & Sub-Systems'}
                  </h3>
                  {(activeItem.category === 'aircraft' ||
                    activeItem.id === 'tiger-i' ||
                    activeItem.id === 't34' ||
                    activeItem.id === 'm4-sherman' ||
                    activeItem.id === 'churchill-tank' ||
                    activeItem.id === 'type-97-chiha' ||
                    activeItem.id === 'is-2' ||
                    activeItem.id === 'panther' ||
                    activeItem.id === 'panzer-iv') && (
                    <p className="text-xs opacity-70 mt-0.5">
                      Select any assembly below or click directly on the 3D model to highlight it, focus a close-up, and inspect its technical schematic.
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {(activeItem.category === 'aircraft' ||
                    activeItem.id === 'tiger-i' ||
                    activeItem.id === 't34' ||
                    activeItem.id === 'm4-sherman' ||
                    activeItem.id === 'churchill-tank' ||
                    activeItem.id === 'type-97-chiha' ||
                    activeItem.id === 'is-2' ||
                    activeItem.id === 'panther' ||
                    activeItem.id === 'panzer-iv') &&
                    selectedComponentId && (
                      <button
                        type="button"
                        onClick={() => handleSelectComponent(null, false)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-700 hover:border-slate-500 cursor-pointer"
                      >
                        Clear Highlight
                      </button>
                    )}
                  <button
                    type="button"
                    onClick={() => setCompareMode((v) => !v)}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 cursor-pointer',
                      compareMode
                        ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                        : 'border-slate-700 hover:border-slate-500'
                    )}
                  >
                    <Columns2 size={13} />
                    {compareMode ? 'Close Side-by-Side Comparison' : 'Compare Side-by-Side'}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {activeItem.components.map((comp, idx) => {
                  const isInteractiveModel =
                    activeItem.category === 'aircraft' ||
                    activeItem.id === 'tiger-i' ||
                    activeItem.id === 't34' ||
                    activeItem.id === 'm4-sherman' ||
                    activeItem.id === 'churchill-tank' ||
                    activeItem.id === 'type-97-chiha' ||
                    activeItem.id === 'is-2' ||
                    activeItem.id === 'panther' ||
                    activeItem.id === 'panzer-iv';
                  const isHighlighted = isInteractiveModel
                    ? selectedComponentId === comp.id
                    : activeComponent?.id === comp.id;
                  return (
                    <button
                      key={comp.id}
                      type="button"
                      onClick={() => handleSelectComponent(comp.id, isInteractiveModel)}
                      className={cn(
                        'px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors',
                        isHighlighted
                          ? 'bg-amber-500 text-stone-950 border-amber-300'
                          : 'border-slate-700 hover:border-slate-400 opacity-85'
                      )}
                    >
                      {idx + 1}. {comp.name}
                    </button>
                  );
                })}
              </div>

              {activeComponent &&
                (activeItem.category === 'aircraft' ||
                activeItem.id === 'tiger-i' ||
                activeItem.id === 't34' ||
                activeItem.id === 'm4-sherman' ||
                activeItem.id === 'churchill-tank' ||
                activeItem.id === 'type-97-chiha' ||
                activeItem.id === 'is-2' ||
                activeItem.id === 'panther' ||
                activeItem.id === 'panzer-iv' ? (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start pt-1">
                    <div className="lg:col-span-6 p-4 rounded-xl bg-black/35 border border-white/10 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-300 block">
                            {activeComponent.role}
                          </span>
                          <h4 className="font-black text-base text-amber-300">
                            {activeComponent.name}
                          </h4>
                        </div>
                        {activeItem.glbPath && (
                          <button
                            type="button"
                            onClick={() => handleSelectComponent(activeComponent.id, true)}
                            className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/60 text-amber-200 hover:bg-amber-500/25 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Focus size={12} /> Focus Close-Up
                          </button>
                        )}
                      </div>

                      <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800 space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1">
                          <FileText size={11} /> Museum Overview (Plain Explanation)
                        </span>
                        <p className="text-xs opacity-90 leading-relaxed">{activeComponent.detail}</p>
                      </div>

                      {activeComponent.technicalNote && (
                        <div className="p-3 rounded-lg bg-sky-950/30 border border-sky-800/50 space-y-1">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300 flex items-center gap-1">
                            <Cpu size={11} /> Technical &amp; Engineering Documentation
                          </span>
                          <p className="text-xs opacity-85 leading-relaxed font-mono">
                            {activeComponent.technicalNote}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="lg:col-span-6">
                      {activeItem.category === 'aircraft' ? (
                        <AircraftDiagramSvg
                          equipment={activeItem}
                          activeZone={activeComponent.diagramZone}
                          onSelectZone={(zone) => {
                            const matched = activeItem.components.find(
                              (c) => c.diagramZone === zone
                            );
                            if (matched) handleSelectComponent(matched.id, true);
                          }}
                        />
                      ) : activeItem.id === 'tiger-i' ? (
                        <TigerDiagramSvg
                          equipment={activeItem}
                          activeZone={TIGER_COMP_TO_ZONE[activeComponent.id]}
                          onSelectZone={(zone) => {
                            const matchedId = Object.entries(TIGER_COMP_TO_ZONE).find(
                              ([, z]) => z === zone
                            )?.[0];
                            if (matchedId) handleSelectComponent(matchedId, true);
                          }}
                        />
                      ) : activeItem.id === 't34' ? (
                        <T34DiagramSvg
                          equipment={activeItem}
                          activeZone={T34_COMP_TO_ZONE[activeComponent.id]}
                          onSelectZone={(zone) => {
                            const matchedId = Object.entries(T34_COMP_TO_ZONE).find(
                              ([, z]) => z === zone
                            )?.[0];
                            if (matchedId) handleSelectComponent(matchedId, true);
                          }}
                        />
                      ) : activeItem.id === 'm4-sherman' ? (
                        <ShermanDiagramSvg
                          equipment={activeItem}
                          activeZone={SHERMAN_COMP_TO_ZONE[activeComponent.id]}
                          onSelectZone={(zone) => {
                            const matchedId = Object.entries(SHERMAN_COMP_TO_ZONE).find(
                              ([, z]) => z === zone
                            )?.[0];
                            if (matchedId) handleSelectComponent(matchedId, true);
                          }}
                        />
                      ) : activeItem.id === 'is-2' ? (
                        <Is2DiagramSvg
                          equipment={activeItem}
                          activeZone={IS2_COMP_TO_ZONE[activeComponent.id]}
                          onSelectZone={(zone) => {
                            const matchedId = Object.entries(IS2_COMP_TO_ZONE).find(
                              ([, z]) => z === zone
                            )?.[0];
                            if (matchedId) handleSelectComponent(matchedId, true);
                          }}
                        />
                      ) : activeItem.id === 'panther' ? (
                        <PantherDiagramSvg
                          equipment={activeItem}
                          activeZone={PANTHER_COMP_TO_ZONE[activeComponent.id]}
                          onSelectZone={(zone) => {
                            const matchedId = Object.entries(PANTHER_COMP_TO_ZONE).find(
                              ([, z]) => z === zone
                            )?.[0];
                            if (matchedId) handleSelectComponent(matchedId, true);
                          }}
                        />
                      ) : activeItem.id === 'panzer-iv' ? (
                        <Panzer4DiagramSvg
                          equipment={activeItem}
                          activeZone={PANZER4_COMP_TO_ZONE[activeComponent.id]}
                          onSelectZone={(zone) => {
                            const matchedId = Object.entries(PANZER4_COMP_TO_ZONE).find(
                              ([, z]) => z === zone
                            )?.[0];
                            if (matchedId) handleSelectComponent(matchedId, true);
                          }}
                        />
                      ) : activeItem.id === 'type-97-chiha' ? (
                        <ChihaDiagramSvg
                          equipment={activeItem}
                          activeZone={CHIHA_COMP_TO_ZONE[activeComponent.id]}
                          onSelectZone={(zone) => {
                            const matchedId = Object.entries(CHIHA_COMP_TO_ZONE).find(
                              ([, z]) => z === zone
                            )?.[0];
                            if (matchedId) handleSelectComponent(matchedId, true);
                          }}
                        />
                      ) : (
                        <ChurchillDiagramSvg
                          equipment={activeItem}
                          activeZone={CHURCHILL_COMP_TO_ZONE[activeComponent.id]}
                          onSelectZone={(zone) => {
                            const matchedId = Object.entries(CHURCHILL_COMP_TO_ZONE).find(
                              ([, z]) => z === zone
                            )?.[0];
                            if (matchedId) handleSelectComponent(matchedId, true);
                          }}
                        />
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 p-3.5 rounded-xl bg-black/30 border border-white/10">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-sm text-amber-300">{activeComponent.name}</span>
                      <span className="text-xs font-mono opacity-75">{activeComponent.role}</span>
                    </div>
                    <p className="text-xs opacity-90 mt-1.5 leading-relaxed">{activeComponent.detail}</p>
                  </div>
                ))}
            </div>

            {/* Side-by-Side Comparison Matrix */}
            {compareMode && compareItem && (
              <div
                className={cn(
                  'p-5 rounded-2xl border space-y-4',
                  isDark ? 'bg-slate-900/90 border-cyan-800/60' : 'bg-[#241b12] border-amber-700/60'
                )}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <Scale size={16} className="text-cyan-400" />
                    <h3 className="font-black text-base">Side-by-Side Historical Comparison</h3>
                  </div>
                  <select
                    value={compareItem.id}
                    onChange={(e) => setCompareTargetId(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-black/40 border border-slate-700 text-xs font-semibold"
                  >
                    {allSameCategory
                      .filter((i) => i.id !== activeItem.id)
                      .map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          Compare vs. {opt.name} ({opt.country})
                        </option>
                      ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {[activeItem, compareItem].map((side) => (
                    <div key={side.id} className="p-4 rounded-xl bg-black/30 border border-white/10 space-y-2.5">
                      <div>
                        <p className="text-[11px] uppercase tracking-wider opacity-70">
                          {side.country} · {side.manufacturer}
                        </p>
                        <h4 className="text-base font-black text-amber-300">{side.name}</h4>
                        <p className="opacity-75">{side.firstAppearance} · Production: {side.productionCount}</p>
                      </div>
                      <div className="space-y-1 pt-2 border-t border-white/10">
                        {side.specs.map((sp) => (
                          <div key={sp.label} className="flex justify-between gap-2">
                            <span className="opacity-70">{sp.label}</span>
                            <span className="font-mono font-semibold text-right">{sp.value}</span>
                          </div>
                        ))}
                      </div>
                      <p className="pt-2 border-t border-white/10 leading-relaxed opacity-90">
                        <strong>Doctrinal Significance:</strong> {side.whySuccessfulOrSignificant}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Complete Curatorial Dossier */}
            <div
              className={cn(
                'p-5 rounded-2xl border space-y-5',
                isDark ? 'bg-slate-900/75 border-slate-800' : 'bg-[#211911]/90 border-amber-900/40'
              )}
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
                <div className="md:col-span-2 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
                    {activeItem.country} · {activeItem.manufacturer} · {activeItem.firstAppearance}
                  </p>
                  <h3 className="text-2xl font-black">{activeItem.name}</h3>
                  <p className="text-sm opacity-90 leading-relaxed">{activeItem.historicalRole}</p>
                  <p className="text-xs opacity-80">
                    <strong>Production Run:</strong> {activeItem.productionCount} · <strong>Active Scheme:</strong>{' '}
                    {activePaint.name} — {activePaint.notes}
                  </p>
                </div>
                <div className="rounded-xl overflow-hidden border border-white/15">
                  <img
                    src={WWII_ARCHIVAL_PLATES[activeItem.plateId].src}
                    alt={WWII_ARCHIVAL_PLATES[activeItem.plateId].caption}
                    className="w-full h-36 object-cover"
                  />
                  <p className="p-2 text-[10px] opacity-75 bg-black/50">
                    {WWII_ARCHIVAL_PLATES[activeItem.plateId].caption}
                  </p>
                </div>
              </div>

              {/* Specifications Grid */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider opacity-75 mb-2">
                  Historical Performance Specifications
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {activeItem.specs.map((sp) => (
                    <div key={sp.label} className="p-2.5 rounded-xl bg-black/30 border border-white/10">
                      <span className="block text-[10px] uppercase tracking-wider opacity-65">{sp.label}</span>
                      <span className="font-mono text-xs font-bold mt-0.5 block">{sp.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Strengths & Limitations + Why Significant */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-emerald-950/25 border border-emerald-800/40 space-y-2">
                  <h4 className="font-bold text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 size={14} /> Documented Strengths
                  </h4>
                  <ul className="space-y-1.5 opacity-90 list-disc pl-4">
                    {activeItem.strengths.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-4 rounded-xl bg-rose-950/25 border border-rose-800/40 space-y-2">
                  <h4 className="font-bold text-rose-300 flex items-center gap-1.5">
                    <AlertTriangle size={14} /> Operational Limitations
                  </h4>
                  <ul className="space-y-1.5 opacity-90 list-disc pl-4">
                    {activeItem.limitations.map((l) => (
                      <li key={l}>{l}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-black/30 border border-white/10 space-y-2">
                  <h4 className="font-bold text-amber-300">
                    {activeItem.interiorOverview.title} (Non-Operational)
                  </h4>
                  <p className="opacity-85 leading-relaxed">{activeItem.interiorOverview.summary}</p>
                  <ul className="space-y-1 list-disc pl-4 opacity-80">
                    {activeItem.interiorOverview.stations.map((st) => (
                      <li key={st}>{st}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-black/30 border border-white/10 space-y-2">
                  <h4 className="font-bold text-cyan-300">
                    Curatorial Verdict & Notable Operations
                  </h4>
                  <p className="opacity-90 leading-relaxed">{activeItem.whySuccessfulOrSignificant}</p>
                  <p className="opacity-75 pt-1">
                    <strong>Key Design Traits:</strong> {activeItem.designCharacteristics.join(' · ')}
                  </p>
                  <p className="opacity-75">
                    <strong>Operations:</strong> {activeItem.notableOperations.join(' · ')}
                  </p>
                </div>
              </div>

              {/* Citations */}
              <div className="pt-3 border-t border-white/10 flex flex-wrap items-center gap-4 text-[11px] opacity-75">
                <span className="flex items-center gap-1 font-bold">
                  <BookOpen size={12} /> Sources:
                </span>
                {activeItem.sources.map((src) => (
                  <span key={src.title}>
                    {src.institution} — <em>{src.title}</em>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
