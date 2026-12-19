import React, { useState } from 'react';
import {
  CreditCard,
  Sparkles,
  Calendar,
  UsersRound,
  MessageSquare,
  Activity,
  AlertTriangle,
  ArrowUpRight,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Clock,
  RotateCw,
  Building2,
  Zap,
} from 'lucide-react';

const STATUS_BADGES = {
  active: {
    label: 'Active Subscription',
    badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    dot: 'bg-emerald-400',
    icon: CheckCircle2,
  },
  trialing: {
    label: 'Free Trial',
    badge: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
    dot: 'bg-cyan-400',
    icon: Clock,
  },
  past_due: {
    label: 'Payment Past Due',
    badge: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    dot: 'bg-amber-400',
    icon: AlertTriangle,
  },
  canceled: {
    label: 'Canceled (Active till period end)',
    badge: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
    dot: 'bg-slate-400',
    icon: XCircle,
  },
};

export const SubscriptionStatusCard = ({
  subscription,
  currentPlan,
  usage,
  onOpenUpgrade,
  onCancelSubscription,
  onUpdatePaymentMethod,
}) => {
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [isCanceling, setIsCanceling] = useState(false);

  const status = subscription?.status || 'active';
  const statusMeta = STATUS_BADGES[status] || STATUS_BADGES.active;
  const StatusIcon = statusMeta.icon;

  const cycle = subscription?.billingCycle || 'monthly';
  const renewalDate = subscription?.currentPeriodEnd
    ? new Date(subscription.currentPeriodEnd).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'In 30 days';

  const currencySymbol = subscription?.currency === 'USD' ? '$' : '₹';
  const nextAmount =
    subscription?.nextBillingAmount !== undefined
      ? subscription.nextBillingAmount
      : (currentPlan?.pricing?.inr?.monthly || 0);

  // Calculate doctor quota percentages from real live database entities
  const doctorUsed = usage?.doctors?.used !== undefined ? usage.doctors.used : 0;
  const doctorLimit = usage?.doctors?.limit || (currentPlan?.limits?.doctors || 5);
  const doctorPercent =
    doctorLimit === -1 ? 10 : Math.min(100, Math.round((doctorUsed / doctorLimit) * 100));
  const doctorIsHigh = doctorPercent >= 80;
  const doctorIsMax = doctorLimit !== -1 && doctorUsed >= doctorLimit;

  // Patient quota from real live database entities
  const patientUsed = usage?.patients?.used !== undefined ? usage.patients.used : 0;
  const patientLimit = usage?.patients?.limit !== undefined ? usage.patients.limit : -1;
  const patientPercent =
    patientLimit === -1 ? 10 : Math.min(100, Math.round((patientUsed / patientLimit) * 100));

  // SMS credits
  const smsLimit = usage?.smsCredits?.limit || 1000;
  const smsRemaining = usage?.smsCredits?.remaining !== undefined ? usage.smsCredits.remaining : smsLimit;
  const smsUsed = usage?.smsCredits?.used !== undefined ? usage.smsCredits.used : 0;
  const smsPercent = Math.min(100, Math.round((smsUsed / smsLimit) * 100));

  const handleConfirmCancel = async () => {
    try {
      setIsCanceling(true);
      if (onCancelSubscription) {
        await onCancelSubscription('Clinic requested plan cancellation');
      }
      setShowCancelModal(false);
    } finally {
      setIsCanceling(false);
    }
  };

  return (
    <div className="w-full rounded-3xl bg-gradient-to-br from-slate-900 via-cyan-950 to-slate-900 text-white border border-cyan-800/40 p-5 sm:p-7 shadow-2xl shadow-cyan-950/30 relative overflow-hidden">
      {/* Background radial highlight */}
      <div className="absolute top-0 right-0 -mt-16 -mr-16 w-80 h-80 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 -mb-16 -ml-16 w-72 h-72 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Header: Current Tier & Status */}
      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5 pb-6 border-b border-cyan-800/40">
        <div>
          <div className="flex flex-wrap items-center gap-2.5 mb-2">
            <span className="px-3 py-1 rounded-full text-xs font-black tracking-wider uppercase bg-cyan-500/20 text-cyan-300 border border-cyan-400/30 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-cyan-300 animate-pulse" />
              {currentPlan?.name || 'Growth'} Plan
            </span>

            <span className={`px-3 py-1 rounded-full text-xs font-bold border flex items-center gap-1.5 ${statusMeta.badge}`}>
              <span className={`w-2 h-2 rounded-full ${statusMeta.dot} animate-ping`} />
              <StatusIcon className="w-3.5 h-3.5" />
              {statusMeta.label}
            </span>

            {subscription?.cancelAtPeriodEnd && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-300 border border-amber-400/30">
                Expires at period end
              </span>
            )}
          </div>

          <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white flex items-center gap-2">
            Multi-Tenant Clinical SaaS License
          </h2>
          <p className="text-xs sm:text-sm text-cyan-200/75 mt-1 max-w-xl">
            {currentPlan?.description || 'Full-featured aesthetic dermatology management system.'}
          </p>
        </div>

        {/* Next Billing Info Card */}
        <div className="flex items-center gap-4 bg-white/5 border border-white/10 rounded-2xl p-4 shrink-0 backdrop-blur-md">
          <div className="p-3 rounded-xl bg-cyan-500/20 border border-cyan-400/30 text-cyan-300">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-300/80">
              {subscription?.cancelAtPeriodEnd ? 'Access Until' : 'Renews On'}
            </p>
            <p className="text-sm sm:text-base font-extrabold text-white mt-0.5">{renewalDate}</p>
            <p className="text-xs text-slate-300 mt-0.5">
              {currencySymbol}{nextAmount.toLocaleString()} / {cycle}
            </p>
          </div>
        </div>
      </div>

      {/* Quota Usage Progress Section */}
      <div className="relative z-10 py-6 grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* 1. Doctor Seats */}
        <div className="bg-slate-950/40 border border-cyan-800/30 rounded-2xl p-4.5">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-bold text-slate-300 flex items-center gap-1.5">
              <UsersRound className="w-4 h-4 text-cyan-400" />
              Doctor Seats
            </span>
            <span className="font-black text-white">
              {doctorUsed} / {doctorLimit === -1 ? '∞' : doctorLimit}
            </span>
          </div>

          <div className="w-full h-2.5 rounded-full bg-slate-800/80 overflow-hidden relative">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                doctorIsMax
                  ? 'bg-rose-500'
                  : doctorIsHigh
                  ? 'bg-amber-400'
                  : 'bg-gradient-to-r from-cyan-500 to-teal-400'
              }`}
              style={{ width: `${doctorPercent}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] mt-2">
            <span className="text-slate-400">
              {doctorLimit === -1 ? 'Unlimited doctors' : `${Math.max(0, doctorLimit - doctorUsed)} seats available`}
            </span>
            {doctorIsHigh && (
              <span className="font-bold text-amber-300 flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                {doctorIsMax ? 'Limit reached' : '80%+ Used'}
              </span>
            )}
          </div>
        </div>

        {/* 2. Monthly Consultations */}
        <div className="bg-slate-950/40 border border-cyan-800/30 rounded-2xl p-4.5">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-bold text-slate-300 flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-teal-400" />
              Patient Consultations
            </span>
            <span className="font-black text-white">
              {patientUsed} {patientLimit === -1 ? 'Consults' : `/ ${patientLimit}`}
            </span>
          </div>

          <div className="w-full h-2.5 rounded-full bg-slate-800/80 overflow-hidden relative">
            <div
              className="h-full rounded-full bg-gradient-to-r from-teal-400 to-emerald-400 transition-all duration-700"
              style={{ width: `${patientPercent}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] mt-2">
            <span className="text-slate-400">
              {patientLimit === -1 ? 'Unlimited patient capacity' : `${patientLimit - patientUsed} consults left`}
            </span>
            <span className="text-emerald-300 font-bold">Healthy Quota</span>
          </div>
        </div>

        {/* 3. SMS & WhatsApp Credits */}
        <div className="bg-slate-950/40 border border-cyan-800/30 rounded-2xl p-4.5">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="font-bold text-slate-300 flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-sky-400" />
              SMS / WhatsApp Credits
            </span>
            <span className="font-black text-white">
              {smsRemaining} <span className="text-slate-400 font-normal">/ {smsLimit} Left</span>
            </span>
          </div>

          <div className="w-full h-2.5 rounded-full bg-slate-800/80 overflow-hidden relative">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                smsRemaining < 100 ? 'bg-amber-400' : 'bg-gradient-to-r from-sky-400 to-cyan-400'
              }`}
              style={{ width: `${smsPercent}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] mt-2">
            <span className="text-slate-400">{smsUsed} credits used this month</span>
            {smsRemaining < 200 && (
              <span className="text-amber-300 font-bold">Top-up recommended</span>
            )}
          </div>
        </div>
      </div>

      {/* Action Buttons Toolbar */}
      <div className="relative z-10 pt-4 flex flex-wrap items-center justify-between gap-3 border-t border-cyan-800/40">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <span>Payment secured with 256-bit SSL encryption</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onUpdatePaymentMethod}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-300 bg-white/5 hover:bg-white/10 border border-white/10 transition-all cursor-pointer flex items-center gap-1.5"
          >
            <CreditCard className="w-3.5 h-3.5 text-cyan-300" />
            Update Payment Method
          </button>

          {!subscription?.cancelAtPeriodEnd && (
            <button
              type="button"
              onClick={() => setShowCancelModal(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-bold text-rose-300/80 hover:text-rose-200 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-all cursor-pointer"
            >
              Cancel Subscription
            </button>
          )}

          <button
            type="button"
            onClick={onOpenUpgrade}
            className="px-5 py-2 rounded-xl text-xs font-black text-slate-950 bg-gradient-to-r from-cyan-400 to-teal-300 hover:from-cyan-300 hover:to-teal-200 shadow-md shadow-cyan-500/20 transition-all cursor-pointer flex items-center gap-1.5"
          >
            <Zap className="w-3.5 h-3.5 fill-slate-950" />
            Upgrade Plan
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Cancel Confirmation Dialog */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
          <div className="w-full max-w-md rounded-3xl bg-slate-900 border border-slate-700 p-6 text-white shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/30 flex items-center justify-center text-rose-400">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-lg font-black">Cancel Subscription Auto-Renewal?</h3>
              <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                Your clinic will retain complete access to all paid features until{' '}
                <strong className="text-white">{renewalDate}</strong>. After this date, your plan will downgrade to the free tier, and AI Skin Analysis and additional doctor seats will be paused.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-800/60 border border-slate-700/60 text-xs text-slate-300 space-y-1">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Patient records & clinical charts remain 100% safe.</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>You can reactivate your subscription at any time.</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isCanceling}
                onClick={() => setShowCancelModal(false)}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-300 hover:bg-slate-800 cursor-pointer"
              >
                Keep My Plan
              </button>
              <button
                type="button"
                disabled={isCanceling}
                onClick={handleConfirmCancel}
                className="px-4 py-2.5 rounded-xl text-xs font-black bg-rose-600 hover:bg-rose-500 text-white shadow-md shadow-rose-600/30 transition-all cursor-pointer flex items-center gap-1.5"
              >
                {isCanceling ? <RotateCw className="w-3.5 h-3.5 animate-spin" /> : null}
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
