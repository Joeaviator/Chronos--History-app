import React, { lazy, Suspense, useMemo, useState } from 'react';
import {
  Shield,
  BookOpen,
  Layers,
  CheckCircle2,
  Compass,
  Image as ImageIcon,
} from 'lucide-react';
import { useApp } from '../Layout';
import { cn } from '../../lib/utils';
import {
  WWII_ENVIRONMENTS,
  WWII_TRENCH_CROSS_SECTION,
} from '../../data/wwii/environmentsAndPeople';
import { WWII_ARCHIVAL_PLATES } from '../../data/wwii/archivalAssets';

const LazyEnv3DViewer = lazy(() =>
  import('./WwiiEnvironment3DViewer').then((m) => ({ default: m.WwiiEnvironment3DViewer }))
);

export const WwiiEnvironmentsView: React.FC = () => {
  const { theme } = useApp();
  const isDark = theme === 'futuristic';

  const [mode, setMode] = useState<'exhibits' | 'trench-education'>('exhibits');
  const [selectedEnvId, setSelectedEnvId] = useState<string>(WWII_ENVIRONMENTS[0].id);
  const [selectedFeatureId, setSelectedFeatureId] = useState<string | null>(
    WWII_ENVIRONMENTS[0].features[0]?.id || null
  );
  const [activeLayerId, setActiveLayerId] = useState<string>(WWII_TRENCH_CROSS_SECTION[0].id);

  const activeEnv = useMemo(
    () => WWII_ENVIRONMENTS.find((e) => e.id === selectedEnvId) || WWII_ENVIRONMENTS[0],
    [selectedEnvId]
  );

  const activeLayer = useMemo(
    () => WWII_TRENCH_CROSS_SECTION.find((l) => l.id === activeLayerId) || WWII_TRENCH_CROSS_SECTION[0],
    [activeLayerId]
  );

  const activeFeature = activeEnv.features.find((f) => f.id === selectedFeatureId) || activeEnv.features[0];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div
        className={cn(
          'p-5 rounded-2xl border flex flex-col lg:flex-row lg:items-center justify-between gap-4',
          isDark
            ? 'bg-slate-900/75 border-slate-800 text-slate-100'
            : 'bg-[#211911]/90 border-amber-900/40 text-amber-50'
        )}
      >
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-400">
            Field Engineering, Fortifications & Living Spaces · 10 Reconstructed Environments
          </p>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight mt-1">
            Trenches, Bunkers & Battlefield Architecture
          </h2>
          <p className="text-sm opacity-80 mt-1 max-w-3xl">
            Historically grounded spatial studies distinguishing documented military engineering surveys from illustrative artistic reconstructions.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setMode('exhibits')}
            className={cn(
              'px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border cursor-pointer',
              mode === 'exhibits'
                ? isDark
                  ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                  : 'bg-amber-500 text-stone-950 border-amber-300'
                : 'border-slate-700 opacity-85 hover:opacity-100'
            )}
          >
            <Compass size={14} /> 10 Interactive 3D Environments
          </button>
          <button
            type="button"
            onClick={() => setMode('trench-education')}
            className={cn(
              'px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border cursor-pointer',
              mode === 'trench-education'
                ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                : 'border-slate-700 opacity-85 hover:opacity-100'
            )}
          >
            <Layers size={14} /> Trench Educational Cross-Section
          </button>
        </div>
      </div>

      {mode === 'trench-education' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Interactive Architectural Trench Cross-Section SVG */}
          <div
            className={cn(
              'lg:col-span-7 p-5 rounded-2xl border space-y-4',
              isDark ? 'bg-slate-900/75 border-slate-800' : 'bg-[#211911]/90 border-amber-900/40'
            )}
          >
            <div>
              <h3 className="text-lg font-black">Architectural Cross-Section of a Defensive Infantry Trench</h3>
              <p className="text-xs opacity-75 mt-0.5">
                Click any numbered zone below or inside the diagram to inspect structural purpose, drainage, medical shelter, and theatre conditions.
              </p>
            </div>

            <svg viewBox="0 0 720 340" className="w-full h-auto rounded-xl border border-amber-700/40 bg-[#14181f]">
              {/* Sky */}
              <rect x="0" y="0" width="720" height="145" fill="#182232" />
              {/* Natural Topsoil / Undisturbed Ground Left & Right */}
              <rect x="0" y="145" width="720" height="195" fill="#443322" />
              <rect x="0" y="255" width="720" height="85" fill="#2e2217" />

              {/* Parapet & Sandbags (Layer 1) */}
              <g
                className="cursor-pointer"
                onClick={() => setActiveLayerId(WWII_TRENCH_CROSS_SECTION[0].id)}
              >
                <polygon
                  points="40,145 190,105 235,105 235,145"
                  fill={activeLayerId === WWII_TRENCH_CROSS_SECTION[0].id ? '#d97706' : '#856542'}
                  stroke="#fbbf24"
                  strokeWidth="1.5"
                />
                <rect x="235" y="185" width="38" height="22" fill="#8d6e4e" stroke="#fbbf24" strokeWidth="1" />
                <text x="118" y="96" fill="#fde68a" fontSize="11" fontWeight="bold">
                  1. Parapet & Fire Step
                </text>
              </g>

              {/* Excavated Trench Channel + Timber Revetment & Duckboard (Layer 2) */}
              <g
                className="cursor-pointer"
                onClick={() => setActiveLayerId(WWII_TRENCH_CROSS_SECTION[1]?.id || WWII_TRENCH_CROSS_SECTION[0].id)}
              >
                <rect x="235" y="135" width="135" height="118" fill="#182232" />
                <line x1="235" y1="135" x2="235" y2="253" stroke="#b45309" strokeWidth="5" />
                <line x1="370" y1="135" x2="370" y2="253" stroke="#b45309" strokeWidth="5" />
                <rect
                  x="244"
                  y="244"
                  width="116"
                  height="9"
                  fill={activeLayerId === WWII_TRENCH_CROSS_SECTION[1]?.id ? '#38bdf8' : '#a16207'}
                />
                <text x="242" y="162" fill="#e2e8f0" fontSize="11" fontWeight="bold">
                  2. Revetment & Duckboards
                </text>
              </g>

              {/* Drainage Sump Channel (Layer 3) */}
              <g
                className="cursor-pointer"
                onClick={() => setActiveLayerId(WWII_TRENCH_CROSS_SECTION[2]?.id || WWII_TRENCH_CROSS_SECTION[0].id)}
              >
                <rect
                  x="265"
                  y="253"
                  width="74"
                  height="40"
                  fill={activeLayerId === WWII_TRENCH_CROSS_SECTION[2]?.id ? '#0ea5e9' : '#0c4a6e'}
                  stroke="#38bdf8"
                  strokeWidth="1.5"
                />
                <text x="248" y="310" fill="#7dd3fc" fontSize="11" fontWeight="bold">
                  3. Drainage Sump
                </text>
              </g>

              {/* Sub-surface Timber Shelter Dugout / Aid Post (Layer 4) */}
              <g
                className="cursor-pointer"
                onClick={() => setActiveLayerId(WWII_TRENCH_CROSS_SECTION[3]?.id || WWII_TRENCH_CROSS_SECTION[0].id)}
              >
                <rect
                  x="395"
                  y="178"
                  width="175"
                  height="88"
                  fill="#1f1812"
                  stroke={activeLayerId === WWII_TRENCH_CROSS_SECTION[3]?.id ? '#10b981' : '#78716c'}
                  strokeWidth="2.5"
                />
                <rect x="385" y="158" width="195" height="20" fill="#57534e" />
                <text x="405" y="218" fill="#6ee7b7" fontSize="11" fontWeight="bold">
                  4. Dugout Shelter & Aid Post
                </text>
              </g>

              {/* Communication Trench Link (Layer 5) */}
              <g
                className="cursor-pointer"
                onClick={() => setActiveLayerId(WWII_TRENCH_CROSS_SECTION[4]?.id || WWII_TRENCH_CROSS_SECTION[0].id)}
              >
                <path d="M 570 210 L 680 145 L 705 145 L 705 245 L 570 245 Z" fill="#261f18" stroke="#f59e0b" strokeWidth="1.5" />
                <text x="580" y="135" fill="#fcd34d" fontSize="11" fontWeight="bold">
                  5. Comms & Theatre Soil
                </text>
              </g>
            </svg>

            <div className="flex flex-wrap gap-2">
              {WWII_TRENCH_CROSS_SECTION.map((layer, idx) => (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => setActiveLayerId(layer.id)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer',
                    activeLayer.id === layer.id
                      ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                      : 'border-slate-700 opacity-85 hover:opacity-100'
                  )}
                >
                  {idx + 1}. {layer.title}
                </button>
              ))}
            </div>
          </div>

          {/* Right Panel: Educational Breakdown */}
          <div
            className={cn(
              'lg:col-span-5 p-5 rounded-2xl border space-y-4',
              isDark ? 'bg-slate-900/75 border-slate-800' : 'bg-[#211911]/90 border-amber-900/40'
            )}
          >
            <div>
              <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-400">
                {activeLayer.svgRegionLabel}
              </span>
              <h3 className="text-xl font-black mt-1">{activeLayer.title}</h3>
              <p className="text-sm opacity-90 mt-2 leading-relaxed">{activeLayer.summary}</p>
            </div>

            <div className="space-y-2 pt-3 border-t border-white/10">
              <h4 className="text-xs font-bold uppercase tracking-wider opacity-75">
                Living Conditions, Sanitation & Theatre Adaptation
              </h4>
              <ul className="space-y-2 text-xs opacity-90 list-disc pl-4 leading-relaxed">
                {activeLayer.details.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </div>

            <div className="p-3.5 rounded-xl bg-black/30 border border-white/10 text-xs space-y-1.5">
              <strong className="text-amber-300 block">Across Different WWII Theatres:</strong>
              <p className="opacity-85">
                <strong>Western Front / Flanders & Normandy:</strong> High water tables required continuous drainage sumps and timber duckboards; hedgerow banks acted as natural earthen ramparts.
              </p>
              <p className="opacity-85">
                <strong>Eastern Front Steppe:</strong> Winter ground froze iron-hard, forcing engineers to blast or log-revet trenches lined with straw insulation.
              </p>
              <p className="opacity-85">
                <strong>North Africa & Pacific Coral:</strong> Solid limestone desert (Tobruk) and waterlogged Pacific coral atolls prevented deep digging, forcing above-ground sandbag & coral-block sangars.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Left Environment List */}
          <div className="xl:col-span-4">
            <div
              className={cn(
                'p-4 rounded-2xl border space-y-2 max-h-[620px] overflow-y-auto',
                isDark ? 'bg-slate-900/75 border-slate-800' : 'bg-[#211911]/90 border-amber-900/40'
              )}
            >
              <p className="text-[11px] font-bold uppercase tracking-wider opacity-70 pb-1">
                Select Environment ({WWII_ENVIRONMENTS.length})
              </p>
              {WWII_ENVIRONMENTS.map((env) => {
                const active = env.id === activeEnv.id;
                return (
                  <button
                    key={env.id}
                    type="button"
                    onClick={() => {
                      setSelectedEnvId(env.id);
                      setSelectedFeatureId(env.features[0]?.id || null);
                    }}
                    className={cn(
                      'w-full text-left p-3 rounded-xl border transition-all cursor-pointer',
                      active
                        ? isDark
                          ? 'bg-cyan-950/60 border-cyan-400'
                          : 'bg-amber-950/60 border-amber-400'
                        : 'bg-black/25 border-white/10 hover:border-white/30'
                    )}
                  >
                    <p className="font-bold text-sm">{env.title}</p>
                    <p className="text-xs opacity-75 mt-0.5">
                      {env.typeLabel} · {env.dates}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Stage: 3D Viewer + Documented vs Reconstruction + Archival Plate */}
          <div className="xl:col-span-8 space-y-6">
            <Suspense
              fallback={
                <div className="h-[460px] rounded-2xl border border-slate-800 bg-slate-950 flex items-center justify-center text-xs uppercase tracking-widest">
                  Building 3D Field Environment...
                </div>
              }
            >
              <LazyEnv3DViewer
                environment={activeEnv}
                selectedFeatureId={selectedFeatureId}
                onSelectFeature={setSelectedFeatureId}
                isDarkTheme={isDark}
              />
            </Suspense>

            {/* Selected Feature Detail */}
            <div
              className={cn(
                'p-4 rounded-2xl border space-y-3',
                isDark ? 'bg-slate-900/75 border-slate-800' : 'bg-[#211911]/90 border-amber-900/40'
              )}
            >
              <h3 className="text-xs font-bold uppercase tracking-wider opacity-75">
                Labelled Features ({activeEnv.features.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                {activeEnv.features.map((f, idx) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSelectedFeatureId(f.id)}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer',
                      activeFeature?.id === f.id
                        ? 'bg-amber-500 text-stone-950 border-amber-300'
                        : 'border-slate-700 hover:border-slate-500 opacity-85'
                    )}
                  >
                    {idx + 1}. {f.label} ({f.category === 'documented' ? 'Documented' : 'Reconstruction'})
                  </button>
                ))}
              </div>
              {activeFeature && (
                <div className="p-3.5 rounded-xl bg-black/30 border border-white/10 text-xs">
                  <div className="flex items-center justify-between">
                    <strong className="text-sm text-amber-300">{activeFeature.label}</strong>
                    <span
                      className={cn(
                        'font-mono uppercase text-[10px] font-bold',
                        activeFeature.category === 'documented' ? 'text-emerald-400' : 'text-sky-400'
                      )}
                    >
                      {activeFeature.category === 'documented'
                        ? 'Documented Historical Record'
                        : 'Representative Artistic Reconstruction'}
                    </span>
                  </div>
                  <p className="opacity-90 mt-1.5 leading-relaxed">{activeFeature.description}</p>
                </div>
              )}
            </div>

            {/* Archival Comparison + Documentation Integrity Breakdown */}
            <div
              className={cn(
                'p-5 rounded-2xl border space-y-4',
                isDark ? 'bg-slate-900/75 border-slate-800' : 'bg-[#211911]/90 border-amber-900/40'
              )}
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2 space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                    {activeEnv.theatreContext}
                  </span>
                  <h3 className="text-xl font-black">{activeEnv.title}</h3>
                  <p className="text-sm opacity-90 leading-relaxed">{activeEnv.overview}</p>
                  <p className="text-xs opacity-85 pt-2">
                    <strong className="text-amber-300">Daily Human Conditions:</strong>{' '}
                    {activeEnv.livingAndWorkingConditions}
                  </p>
                </div>

                <div className="rounded-xl overflow-hidden border border-white/15">
                  <img
                    src={WWII_ARCHIVAL_PLATES[activeEnv.plateId].src}
                    alt={WWII_ARCHIVAL_PLATES[activeEnv.plateId].caption}
                    className="w-full h-36 object-cover"
                  />
                  <p className="p-2 text-[10px] opacity-80 bg-black/50 flex items-start gap-1">
                    <ImageIcon size={12} className="shrink-0 mt-0.5" />
                    <span>{WWII_ARCHIVAL_PLATES[activeEnv.plateId].caption}</span>
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-emerald-950/25 border border-emerald-800/40 space-y-2">
                  <h4 className="font-bold text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 size={14} /> Documented Historical Survey Details
                  </h4>
                  <ul className="space-y-1.5 list-disc pl-4 opacity-90">
                    {activeEnv.documentedDetails.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-sky-950/25 border border-sky-800/40 space-y-2">
                  <h4 className="font-bold text-sky-300 flex items-center gap-1.5">
                    <Shield size={14} /> Artistic Reconstruction Boundaries
                  </h4>
                  <ul className="space-y-1.5 list-disc pl-4 opacity-90">
                    {activeEnv.reconstructionNotes.map((n) => (
                      <li key={n}>{n}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 flex flex-wrap items-center gap-4 text-[11px] opacity-75">
                <span className="flex items-center gap-1 font-bold">
                  <BookOpen size={12} /> Archival Basis:
                </span>
                {activeEnv.sources.map((src) => (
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
