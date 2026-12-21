import React from 'react';

const ACCENT_MAP = {
  cyan: {
    borderHover: 'hover:border-cyan-300/80',
    topBar: 'before:bg-gradient-to-r before:from-cyan-500 before:to-teal-500',
    glow: 'from-cyan-500/10 to-transparent',
    iconBox: 'bg-gradient-to-br from-cyan-500 to-teal-600 text-white shadow-md shadow-cyan-600/20',
    pill: 'bg-cyan-50 text-cyan-700 border-cyan-200/70',
  },
  teal: {
    borderHover: 'hover:border-teal-300/80',
    topBar: 'before:bg-gradient-to-r before:from-teal-500 before:to-emerald-500',
    glow: 'from-teal-500/10 to-transparent',
    iconBox: 'bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-md shadow-teal-600/20',
    pill: 'bg-teal-50 text-teal-700 border-teal-200/70',
  },
  emerald: {
    borderHover: 'hover:border-emerald-300/80',
    topBar: 'before:bg-gradient-to-r before:from-emerald-500 before:to-teal-500',
    glow: 'from-emerald-500/10 to-transparent',
    iconBox: 'bg-gradient-to-br from-emerald-500 to-green-600 text-white shadow-md shadow-emerald-600/20',
    pill: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
  },
  amber: {
    borderHover: 'hover:border-amber-300/80',
    topBar: 'before:bg-gradient-to-r before:from-amber-400 before:to-orange-500',
    glow: 'from-amber-500/12 to-transparent',
    iconBox: 'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/25',
    pill: 'bg-amber-50 text-amber-700 border-amber-200/70',
  },
  rose: {
    borderHover: 'hover:border-rose-300/80',
    topBar: 'before:bg-gradient-to-r before:from-rose-500 before:to-pink-500',
    glow: 'from-rose-500/10 to-transparent',
    iconBox: 'bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-md shadow-rose-500/25',
    pill: 'bg-rose-50 text-rose-700 border-rose-200/70',
  },
  violet: {
    borderHover: 'hover:border-violet-300/80',
    topBar: 'before:bg-gradient-to-r before:from-violet-500 before:to-indigo-500',
    glow: 'from-violet-500/10 to-transparent',
    iconBox: 'bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-md shadow-violet-500/25',
    pill: 'bg-violet-50 text-violet-700 border-violet-200/70',
  },
};

export const PatientKpi = ({ title, value, subtext, icon: Icon, percentage, trendUp, accent = 'cyan' }) => {
  const theme = ACCENT_MAP[accent] || ACCENT_MAP.cyan;
  const formattedPercentage = percentage
    ? (typeof percentage === 'string' ? percentage.replace(/%+$/, '') : percentage) + '%'
    : null;

  return (
    <div
      className={`relative overflow-hidden bg-white/95 backdrop-blur-xs border border-slate-200/85 rounded-2xl p-3 sm:p-5 flex flex-col justify-between group shadow-[0_2px_12px_rgba(15,23,42,0.04)] ${theme.borderHover} hover:shadow-[0_10px_28px_rgba(15,23,42,0.08)] hover:-translate-y-0.5 transition-all duration-200 min-w-0 before:absolute before:inset-x-0 before:top-0 before:h-[3px] ${theme.topBar} before:scale-x-0 before:origin-left group-hover:before:scale-x-100 before:transition-transform before:duration-300`}
    >
      {/* Subtle ambient corner glow */}
      <div className={`pointer-events-none absolute -top-10 -right-10 w-28 h-28 rounded-full bg-gradient-radial ${theme.glow} blur-2xl opacity-70 group-hover:opacity-100 transition-opacity`} />

      <div className="relative flex justify-between items-start mb-2.5 sm:mb-4 gap-2">
        <p className="text-[11px] sm:text-xs font-extrabold text-slate-500 uppercase tracking-[0.06em] leading-snug">
          {title}
        </p>
        <div className={`p-2 sm:p-2.5 rounded-xl ${theme.iconBox} group-hover:scale-110 transition-transform duration-200 shrink-0`}>
          <Icon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
        </div>
      </div>

      <div className="relative min-w-0">
        <h3 className="text-2xl sm:text-3xl md:text-[34px] font-black text-slate-900 tracking-[-0.03em] leading-none tabular-nums mb-2 truncate">
          {value}
        </h3>
        <div className="flex items-center justify-between gap-1.5 flex-wrap">
          <p className="text-xs sm:text-[13px] font-medium text-slate-500 truncate">{subtext}</p>
          {formattedPercentage && (
            <span
              className={`text-[10px] sm:text-[11px] font-bold px-2.5 py-0.5 rounded-full border shrink-0 ${
                trendUp ? theme.pill : 'bg-slate-100 text-slate-600 border-slate-200/80'
              }`}
            >
              {trendUp ? '↑ ' : ''}
              {formattedPercentage}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export const AppointmentKpi = ({ title, value, subtext, icon: Icon, accent = 'teal' }) => {
  const theme = ACCENT_MAP[accent] || ACCENT_MAP.teal;

  return (
    <div
      className={`relative overflow-hidden bg-white/95 backdrop-blur-xs border border-slate-200/85 rounded-2xl p-3 sm:p-5 flex flex-col justify-between group shadow-[0_2px_12px_rgba(15,23,42,0.04)] ${theme.borderHover} hover:shadow-[0_10px_28px_rgba(15,23,42,0.08)] hover:-translate-y-0.5 transition-all duration-200 min-w-0 before:absolute before:inset-x-0 before:top-0 before:h-[3px] ${theme.topBar} before:scale-x-0 before:origin-left group-hover:before:scale-x-100 before:transition-transform before:duration-300`}
    >
      {/* Subtle ambient corner glow */}
      <div className={`pointer-events-none absolute -top-10 -right-10 w-28 h-28 rounded-full bg-gradient-radial ${theme.glow} blur-2xl opacity-70 group-hover:opacity-100 transition-opacity`} />

      <div className="relative flex justify-between items-start mb-2.5 sm:mb-4 gap-2">
        <p className="text-[11px] sm:text-xs font-extrabold text-slate-500 uppercase tracking-[0.06em] leading-snug">
          {title}
        </p>
        <div className={`p-2 sm:p-2.5 rounded-xl ${theme.iconBox} group-hover:scale-110 transition-transform duration-200 shrink-0`}>
          <Icon className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
        </div>
      </div>

      <div className="relative min-w-0">
        <h3 className="text-2xl sm:text-3xl md:text-[34px] font-black text-slate-900 tracking-[-0.03em] leading-none tabular-nums mb-2 truncate">
          {value}
        </h3>
        <p className="text-xs sm:text-[13px] font-medium text-slate-500 truncate">{subtext}</p>
      </div>
    </div>
  );
};
