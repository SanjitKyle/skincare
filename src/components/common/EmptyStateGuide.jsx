import React, { useEffect } from 'react';
import { HelpCircle, Plus } from 'lucide-react';
import { useOnboarding } from '../tutorial/OnboardingWalkthrough';

export const EmptyStateGuide = ({
  icon: Icon,
  title,
  description,
  steps = [],
  actionLabel,
  onAction,
  canAction = true,
  moduleId,
  guideLabel = 'How this page works',
  autoShowGuide = true,
}) => {
  const { openPageHelp, autoOpenPageHelp } = useOnboarding();

  useEffect(() => {
    if (!autoShowGuide || !moduleId) return;
    const timer = setTimeout(() => {
      autoOpenPageHelp(moduleId);
    }, 300);
    return () => clearTimeout(timer);
  }, [autoShowGuide, moduleId, autoOpenPageHelp]);

  return (
    <div className="py-10 sm:py-14 px-4 sm:px-8 flex flex-col items-center text-center">
      {Icon && (
        <div className="w-14 h-14 rounded-2xl bg-cyan-50 border border-cyan-200/80 text-cyan-600 flex items-center justify-center mb-4 shadow-2xs">
          <Icon className="w-7 h-7" />
        </div>
      )}

      <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight">
        {title}
      </h3>
      {description && (
        <p className="text-xs sm:text-sm text-slate-500 max-w-md mt-1.5 leading-relaxed font-medium">
          {description}
        </p>
      )}

      {steps.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 max-w-2xl w-full mt-6 text-left">
          {steps.map((step, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-3.5 space-y-1"
            >
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-cyan-600 text-white font-black text-[10px] flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <span className="text-xs font-extrabold text-slate-900">
                  {step.title}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed font-medium pl-7">
                {step.text}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-2.5 mt-6">
        {canAction && onAction && actionLabel && (
          <button
            type="button"
            onClick={onAction}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-700 hover:to-teal-700 text-white text-xs font-black uppercase tracking-wider shadow-md shadow-cyan-600/20 transition-all cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>{actionLabel}</span>
          </button>
        )}

        {moduleId && (
          <button
            type="button"
            onClick={() => openPageHelp(moduleId)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-cyan-700 border border-slate-200 hover:border-cyan-200 text-xs font-bold transition-all cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-cyan-600" />
            <span>{guideLabel}</span>
          </button>
        )}
      </div>
    </div>
  );
};
