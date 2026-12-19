import React from 'react';
import { Lock, Sparkles, ArrowUpRight, Zap, ShieldAlert } from 'lucide-react';
import { useSubscription } from '../../hooks/useSubscription';

/**
 * Reusable Upgrade Prompt component shown when a user encounters a gated feature
 */
export const UpgradePrompt = ({
  featureName = 'Premium Feature',
  requiredTier = 'Growth',
  description,
  onUpgradeClick,
  compact = false,
}) => {
  if (compact) {
    return (
      <div className="p-3 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-amber-900 font-bold">
          <Lock className="w-4 h-4 text-amber-600 shrink-0" />
          <span>Requires {requiredTier} Plan</span>
        </div>
        <button
          type="button"
          onClick={onUpgradeClick}
          className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-black text-[11px] shadow-xs cursor-pointer flex items-center gap-1 shrink-0"
        >
          <span>Upgrade</span>
          <ArrowUpRight className="w-3 h-3" />
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border-2 border-dashed border-cyan-300 bg-gradient-to-br from-cyan-50/70 via-white to-teal-50/40 p-6 sm:p-8 text-center flex flex-col items-center justify-center max-w-lg mx-auto shadow-sm my-4">
      <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-cyan-600 to-teal-500 text-white flex items-center justify-center shadow-lg shadow-cyan-600/30 mb-4">
        <Sparkles className="w-7 h-7" />
      </div>

      <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-cyan-100 text-cyan-800 border border-cyan-200 mb-2">
        {requiredTier} Tier Exclusive
      </span>

      <h3 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
        Unlock {featureName}
      </h3>

      <p className="text-xs sm:text-sm text-slate-500 max-w-md mt-1.5 leading-relaxed">
        {description ||
          `This feature is available on the ${requiredTier} Plan and above. Upgrade your practice to access advanced AI diagnostics, automation, and team collaboration.`}
      </p>

      <div className="pt-5">
        <button
          type="button"
          onClick={onUpgradeClick}
          className="px-6 py-3 rounded-2xl text-xs font-black uppercase tracking-wider bg-gradient-to-r from-cyan-600 via-teal-600 to-cyan-600 hover:from-cyan-500 hover:to-teal-500 text-white shadow-lg shadow-cyan-600/30 cursor-pointer flex items-center gap-2 transition-all"
        >
          <Zap className="w-4 h-4 fill-white" />
          <span>Upgrade to {requiredTier}</span>
          <ArrowUpRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

/**
 * FeatureGuard Component
 * Wraps paid or quota-gated UI modules.
 *
 * Example:
 * <FeatureGuard
 *   feature="AI_SKIN_ANALYSIS"
 *   requiredTier="Growth"
 *   fallback={<UpgradePrompt featureName="AI Skin Lesion Detection" requiredTier="Growth" />}
 * >
 *   <AISkinAnalysisComponent />
 * </FeatureGuard>
 */
export const FeatureGuard = ({
  feature,
  limitKey,
  currentCount = 0,
  requiredTier = 'Growth',
  fallback = null,
  onUpgradeClick,
  children,
}) => {
  const { hasFeature, isWithinLimit, currentTier } = useSubscription();

  // 1. Check feature flag permission
  const featureAllowed = feature ? hasFeature(feature) : true;

  // 2. Check quota limit if specified
  const limitCheck = limitKey ? isWithinLimit(limitKey, currentCount) : { allowed: true };

  const isAllowed = featureAllowed && limitCheck.allowed;

  if (isAllowed) {
    return <>{children}</>;
  }

  if (fallback) {
    return <>{fallback}</>;
  }

  return (
    <UpgradePrompt
      featureName={feature || (limitKey ? `${limitKey.toUpperCase()} Limit Reached` : 'Pro Feature')}
      requiredTier={requiredTier}
      onUpgradeClick={onUpgradeClick}
    />
  );
};
