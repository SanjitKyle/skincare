import React, { useState } from 'react';
import { CONDITION_COLORS } from './Tooth';

export const HAIR_REGIONS = {
  19: { label: 'Frontal hairline', group: 'Scalp', x: 50, y: 20 },
  20: { label: 'Left temple', group: 'Scalp', x: 26, y: 28 },
  21: { label: 'Right temple', group: 'Scalp', x: 74, y: 28 },
  22: { label: 'Mid-scalp', group: 'Scalp', x: 50, y: 42 },
  23: { label: 'Crown / Vertex', group: 'Scalp', x: 50, y: 63 },
  24: { label: 'Left parietal', group: 'Scalp', x: 22, y: 56 },
  25: { label: 'Right parietal', group: 'Scalp', x: 78, y: 56 },
  26: { label: 'Donor / Occipital', group: 'Scalp', x: 50, y: 84 },
  27: { label: 'Eyebrows', group: 'Beard & Brows', x: 50, y: 39 },
  28: { label: 'Beard & Mustache', group: 'Beard & Brows', x: 50, y: 74 },
};

export const HAIR_CONDITION_LABELS = {
  caries: 'Hair fall / Thinning',
  filled: 'PRP / GFC therapy',
  crown: 'Hair transplant (FUE)',
  root_canal: 'Laser hair therapy',
  extracted: 'Dandruff / Scalp care',
  implant: 'Mesotherapy',
  fracture: 'Alopecia spot care',
  veneer: 'Topical regrowth',
  sound: 'Healthy',
};

const CONDITION_DOTS = {
  caries: '#ef4444',
  cavity: '#ef4444',
  filled: '#3b82f6',
  filling: '#3b82f6',
  crown: '#f59e0b',
  root_canal: '#f97316',
  rct: '#f97316',
  extracted: '#64748b',
  missing: '#64748b',
  implant: '#8b5cf6',
  fracture: '#ec4899',
  veneer: '#06b6d4',
  impacted: '#6366f1',
};

const HairTreatmentMap = ({ teethData = {}, selectedTooth = null, onSelectTooth }) => {
  const [activeView, setActiveView] = useState('Scalp');

  const visibleRegions = Object.entries(HAIR_REGIONS).filter(
    ([, region]) => region.group === activeView
  );

  const getRegionStatus = (id) => {
    const data = teethData[id] || teethData[String(id)] || {};
    return data.condition || data.status || 'sound';
  };

  const getRegionName = (id) => HAIR_REGIONS[id]?.label || `Hair Area ${id}`;

  return (
    <section className="w-full rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50/70 via-white to-cyan-50/40 p-3 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-black text-slate-900">Hair & Scalp treatment map</h3>
          <p className="mt-0.5 text-xs font-medium text-slate-500">
            Select a scalp, brow, or beard zone to record hair loss, PRP, or transplant plans.
          </p>
        </div>
        <div className="grid grid-cols-2 sm:flex rounded-xl border border-amber-200/80 bg-white p-1 shadow-sm w-full sm:w-auto">
          {['Scalp', 'Beard & Brows'].map((view) => (
            <button
              key={view}
              type="button"
              onClick={() => setActiveView(view)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors ${
                activeView === view
                  ? 'bg-amber-600 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {view}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(280px,0.95fr)_1fr]">
        <div className="relative flex min-h-[340px] sm:min-h-[420px] items-center justify-center overflow-hidden rounded-2xl border border-amber-100 bg-white p-3 sm:p-6">
          <div className="relative w-full max-w-[270px] aspect-[2/3]">
            {activeView === 'Scalp' ? (
              <svg
                viewBox="0 0 200 300"
                className="absolute inset-0 h-full w-full drop-shadow-[0_14px_16px_rgba(120,76,42,0.12)]"
                aria-label="Scalp top-view hair treatment map"
              >
                <defs>
                  <radialGradient id="scalpBase" cx=".5" cy=".48" r=".52">
                    <stop offset="0" stopColor="#fff7ed" />
                    <stop offset=".65" stopColor="#f5d5c3" />
                    <stop offset="1" stopColor="#e6b8a2" />
                  </radialGradient>
                  <linearGradient id="hairRim" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0" stopColor="#475569" stopOpacity=".22" />
                    <stop offset="1" stopColor="#1e293b" stopOpacity=".35" />
                  </linearGradient>
                </defs>

                {/* Ears (left & right orientation markers) */}
                <ellipse cx="22" cy="150" rx="9" ry="22" fill="#f3cbb8" stroke="#c8937e" strokeWidth="1.5" />
                <ellipse cx="178" cy="150" rx="9" ry="22" fill="#f3cbb8" stroke="#c8937e" strokeWidth="1.5" />

                {/* Nose tip at top to indicate Frontal / Anterior orientation */}
                <path
                  d="M90 36 Q100 18 110 36"
                  fill="#f3cbb8"
                  stroke="#c8937e"
                  strokeWidth="1.5"
                />

                {/* Top-down cranium / scalp contour */}
                <ellipse
                  cx="100"
                  cy="152"
                  rx="76"
                  ry="114"
                  fill="url(#scalpBase)"
                  stroke="#b4816b"
                  strokeWidth="2"
                />

                {/* Hairline & Zone Guide Arcs */}
                <path
                  d="M36 92 Q100 66 164 92"
                  fill="none"
                  stroke="#94a3b8"
                  strokeDasharray="4 4"
                  strokeWidth="1.5"
                />
                <ellipse
                  cx="100"
                  cy="176"
                  rx="44"
                  ry="52"
                  fill="url(#hairRim)"
                  fillOpacity="0.18"
                  stroke="#94a3b8"
                  strokeDasharray="4 4"
                  strokeWidth="1.2"
                />
                {/* Occipital / Donor boundary */}
                <path
                  d="M42 224 Q100 246 158 224"
                  fill="none"
                  stroke="#94a3b8"
                  strokeDasharray="4 4"
                  strokeWidth="1.5"
                />
                {/* Center sagittal guide */}
                <line
                  x1="100"
                  y1="44"
                  x2="100"
                  y2="262"
                  stroke="#cbd5e1"
                  strokeDasharray="3 4"
                  strokeWidth="1"
                />

                <text x="100" y="16" textAnchor="middle" fontSize="9" fontWeight="700" fill="#64748b">
                  FRONT (FOREHEAD)
                </text>
                <text x="100" y="292" textAnchor="middle" fontSize="9" fontWeight="700" fill="#64748b">
                  BACK (DONOR AREA)
                </text>
              </svg>
            ) : (
              <svg
                viewBox="0 0 200 300"
                className="absolute inset-0 h-full w-full drop-shadow-[0_14px_16px_rgba(120,76,42,0.12)]"
                aria-label="Beard and eyebrow hair treatment map"
              >
                <defs>
                  <linearGradient id="beardFace" x1="0" x2="1" y1="0" y2="1">
                    <stop offset="0" stopColor="#fff8f1" />
                    <stop offset=".55" stopColor="#f8d9ca" />
                    <stop offset="1" stopColor="#edbba9" />
                  </linearGradient>
                </defs>

                {/* Head silhouette */}
                <path
                  d="M42 110 C42 54 158 54 158 110 C158 178 136 244 100 256 C64 244 42 178 42 110 Z"
                  fill="url(#beardFace)"
                  stroke="#b4816b"
                  strokeWidth="2"
                />
                {/* Eyebrow arcs */}
                <path d="M58 116 Q76 106 90 116" fill="none" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
                <path d="M110 116 Q124 106 142 116" fill="none" stroke="#475569" strokeWidth="4" strokeLinecap="round" />
                {/* Eyes */}
                <ellipse cx="74" cy="128" rx="9" ry="4.5" fill="#fff" stroke="#64748b" strokeWidth="1.2" />
                <ellipse cx="126" cy="128" rx="9" ry="4.5" fill="#fff" stroke="#64748b" strokeWidth="1.2" />
                {/* Nose */}
                <path d="M100 130 L94 166 Q100 172 106 166" fill="none" stroke="#b4816b" strokeWidth="1.5" />
                {/* Beard & mustache zone shading */}
                <path
                  d="M48 164 C52 214 74 250 100 255 C126 250 148 214 152 164 C138 184 118 188 100 184 C82 188 62 184 48 164 Z"
                  fill="#475569"
                  fillOpacity="0.16"
                  stroke="#64748b"
                  strokeDasharray="4 3"
                  strokeWidth="1.3"
                />
              </svg>
            )}

            {visibleRegions.map(([id, region]) => {
              const status = getRegionStatus(id);
              const color =
                CONDITION_DOTS[status] ||
                (status === 'sound' || status === 'healthy'
                  ? '#10b981'
                  : CONDITION_COLORS[status]?.bg || '#10b981');
              const isSelected = String(selectedTooth) === id;
              return (
                <button
                  key={id}
                  type="button"
                  title={`${region.label}${
                    status !== 'sound' && status !== 'healthy'
                      ? ` · ${HAIR_CONDITION_LABELS[status] || CONDITION_COLORS[status]?.label || status}`
                      : ''
                  }`}
                  aria-label={`Select ${region.label}`}
                  onClick={() => onSelectTooth?.(Number(id), Number(id))}
                  className={`absolute z-10 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[3px] text-[11px] font-black text-white shadow-[0_3px_8px_rgba(15,23,42,0.28)] transition-transform hover:scale-125 ${
                    isSelected ? 'scale-125 ring-4 ring-amber-200' : 'hover:ring-2 hover:ring-white/90'
                  }`}
                  style={{
                    left: `${region.x}%`,
                    top: `${region.y}%`,
                    backgroundColor: color,
                    borderColor: isSelected ? '#b45309' : '#fff',
                  }}
                >
                  {id}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid content-start grid-cols-2 gap-2 sm:grid-cols-2">
          {visibleRegions.map(([id]) => {
            const status = getRegionStatus(id);
            const isSelected = String(selectedTooth) === id;
            const conditionLabel = HAIR_CONDITION_LABELS[status] || CONDITION_COLORS[status]?.label || status;
            const isMarked = status !== 'sound' && status !== 'healthy';
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTooth?.(Number(id), Number(id))}
                className={`flex min-h-[62px] items-center gap-2 rounded-xl border px-2.5 py-2 text-left transition-all ${
                  isSelected
                    ? 'border-amber-400 bg-amber-50 ring-2 ring-amber-100'
                    : 'border-slate-200 bg-white hover:border-amber-200 hover:bg-amber-50/40'
                }`}
              >
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[11px] font-black text-white shadow-sm"
                  style={{
                    backgroundColor: isMarked
                      ? CONDITION_DOTS[status] || CONDITION_COLORS[status]?.bg || '#10b981'
                      : '#94a3b8',
                  }}
                >
                  {id}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[11px] font-bold text-slate-800">
                    {getRegionName(id)}
                  </span>
                  <span className="block truncate text-[10px] font-medium text-slate-400">
                    {isMarked ? conditionLabel : 'No treatment planned'}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <p className="mt-3 text-[10px] font-medium text-slate-400">
        Numbered markers (19–28) identify scalp, brow, and beard zones. Tap a marker or zone card to record a hair treatment.
      </p>
    </section>
  );
};

export default HairTreatmentMap;
