import React, { useState } from 'react';
import {
  Check,
  X,
  Sparkles,
  Zap,
  ShieldCheck,
  Building2,
  Users,
  AlertCircle,
  HelpCircle,
  CheckCircle2,
  ChevronRight,
  Stethoscope,
} from 'lucide-react';

export const SubscriptionPlans = ({
  plans = [],
  currentTier = 'GROWTH',
  currentBillingCycle = 'monthly',
  usage = {},
  onSelectPlan,
}) => {
  const [billingCycle, setBillingCycle] = useState(currentBillingCycle);
  const [currency, setCurrency] = useState('INR'); // 'INR' or 'USD'

  const activeDoctors = usage?.doctors?.used || 1;

  return (
    <div className="w-full space-y-8">
      {/* 1. Header & Toggles */}
      <div className="flex flex-col items-center justify-center text-center space-y-4 max-w-2xl mx-auto">
        <span className="px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-cyan-100 text-cyan-800 border border-cyan-200 flex items-center gap-1.5 shadow-xs">
          <Sparkles className="w-3.5 h-3.5 text-cyan-600" />
          Transparent SaaS Pricing
        </span>

        <h2 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tight text-slate-900">
          Scale Your Aesthetic Practice With Confidence
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 max-w-lg leading-relaxed">
          From solo dermatologists to multi-branch cosmetic hospital networks, select the plan designed for your practice's growth.
        </p>

        {/* Billing Cycle Switcher with animated Save 20% badge */}
        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <div className="p-1 rounded-2xl bg-slate-100 border border-slate-200/90 flex items-center shadow-inner">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                billingCycle === 'monthly'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Monthly Billing
            </button>

            <button
              type="button"
              onClick={() => setBillingCycle('annual')}
              className={`relative px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-2 ${
                billingCycle === 'annual'
                  ? 'bg-gradient-to-r from-cyan-600 to-teal-600 text-white shadow-md shadow-cyan-600/20'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>Annual Billing</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-amber-400 text-amber-950 shadow-xs animate-bounce">
                Save 20%
              </span>
            </button>
          </div>

          {/* Currency Toggle */}
          <div className="p-1 rounded-xl bg-slate-100 border border-slate-200 flex items-center text-xs font-bold text-slate-600">
            <button
              type="button"
              onClick={() => setCurrency('INR')}
              className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                currency === 'INR' ? 'bg-white text-cyan-700 shadow-xs font-black' : 'text-slate-500'
              }`}
            >
              ₹ INR
            </button>
            <button
              type="button"
              onClick={() => setCurrency('USD')}
              className={`px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                currency === 'USD' ? 'bg-white text-cyan-700 shadow-xs font-black' : 'text-slate-500'
              }`}
            >
              $ USD
            </button>
          </div>
        </div>
      </div>

      {/* 2. Tier Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 items-stretch pt-2">
        {plans.map((plan) => {
          if (!plan) return null;
          const isCurrent = plan.tierKey === currentTier;
          const isPopular = Boolean(plan.popular);

          // Safe price calculation based on cycle & currency
          const pricing = plan.pricing || {
            inr: { monthly: 0, annualMonthly: 0, annualTotal: 0 },
            usd: { monthly: 0, annualMonthly: 0, annualTotal: 0 },
          };
          const priceObj = (currency === 'USD' ? pricing.usd : pricing.inr) || {
            monthly: 0,
            annualMonthly: 0,
            annualTotal: 0,
          };
          const currencySymbol = currency === 'USD' ? '$' : '₹';
          const displayPrice =
            billingCycle === 'annual' ? (priceObj.annualMonthly || 0) : (priceObj.monthly || 0);
          const annualTotal = priceObj.annualTotal || 0;
          const billedText =
            billingCycle === 'annual'
              ? `Billed annually at ${currencySymbol}${annualTotal.toLocaleString()}/yr`
              : 'Billed monthly, cancel anytime';

          // Safe limits fallback
          const limits = plan.limits || { doctors: 5, patients: -1, smsCredits: 1000 };
          const doctorLimit = limits.doctors !== undefined ? limits.doctors : 5;
          const patientLimit = limits.patients !== undefined ? limits.patients : -1;
          const isDowngradeBlocked =
            !isCurrent && doctorLimit !== -1 && activeDoctors > doctorLimit;

          // Safe feature list
          const featureList = Array.isArray(plan.featureList) ? plan.featureList : [];

          return (
            <div
              key={plan.id}
              className={`relative rounded-3xl transition-all duration-300 flex flex-col justify-between ${
                isPopular
                  ? 'bg-gradient-to-b from-white via-cyan-50/30 to-white border-2 border-cyan-500 shadow-2xl shadow-cyan-500/15 ring-4 ring-cyan-500/10 lg:-translate-y-2'
                  : 'bg-white border border-slate-200/90 shadow-lg hover:shadow-xl'
              } p-6 sm:p-8`}
            >
              {/* Popular glowing badge */}
              {isPopular && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                  <span className="px-4 py-1 rounded-full text-xs font-black tracking-wider uppercase bg-gradient-to-r from-cyan-600 via-teal-600 to-cyan-600 text-white shadow-lg shadow-cyan-600/30 flex items-center gap-1.5 border border-cyan-400/50">
                    <Sparkles className="w-3.5 h-3.5 fill-white" />
                    {plan.badgeText || 'Most Popular'}
                  </span>
                </div>
              )}

              {/* Card Header */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div>
                    <h3 className="text-xl font-black text-slate-900 tracking-tight">{plan.name}</h3>
                    <p className="text-xs font-bold text-cyan-700 tracking-wide">{plan.subtitle}</p>
                  </div>
                  {isCurrent && (
                    <span className="px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      Current Plan
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-500 min-h-[36px] leading-relaxed mt-1">
                  {plan.description}
                </p>

                {/* Pricing display */}
                <div className="mt-5 pb-5 border-b border-slate-100">
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                      {currencySymbol}{displayPrice.toLocaleString()}
                    </span>
                    <span className="text-xs font-bold text-slate-500">/ doctor / month</span>
                  </div>
                  <p className="text-[11px] font-semibold text-slate-400 mt-1">{billedText}</p>
                </div>

                {/* Quota highlights pill row */}
                <div className="py-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                    <Users className="w-4 h-4 text-cyan-600 shrink-0" />
                    <span>
                      {doctorLimit === -1 ? 'Unlimited Doctor Seats' : `Up to ${doctorLimit} Doctor Seats`}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
                    <Stethoscope className="w-4 h-4 text-teal-600 shrink-0" />
                    <span>
                      {patientLimit === -1 ? 'Unlimited Patient Visits' : `Up to ${patientLimit} Patients/mo`}
                    </span>
                  </div>
                </div>

                {/* Feature Checklist */}
                <div className="space-y-3 pt-2">
                  <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Included Features</p>
                  <ul className="space-y-2.5 text-xs">
                    {featureList.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        {item.included ? (
                          <div className={`mt-0.5 rounded-full p-0.5 shrink-0 ${item.highlight ? 'bg-cyan-600 text-white' : 'bg-emerald-100 text-emerald-700'}`}>
                            <Check className="w-3 h-3" />
                          </div>
                        ) : (
                          <div className="mt-0.5 rounded-full p-0.5 shrink-0 bg-slate-100 text-slate-400">
                            <X className="w-3 h-3" />
                          </div>
                        )}
                        <span
                          className={`${
                            item.included
                              ? item.highlight
                                ? 'font-bold text-cyan-900'
                                : 'font-medium text-slate-700'
                              : 'text-slate-400 line-through'
                          }`}
                        >
                          {item.text}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Call to action button */}
              <div className="pt-8">
                {isCurrent ? (
                  <button
                    type="button"
                    disabled
                    className="w-full py-3 px-4 rounded-2xl text-xs font-black uppercase tracking-wider bg-slate-100 text-slate-500 border border-slate-200 cursor-default flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Active Subscription
                  </button>
                ) : isDowngradeBlocked ? (
                  <div>
                    <button
                      type="button"
                      disabled
                      className="w-full py-3 px-4 rounded-2xl text-xs font-black uppercase tracking-wider bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed flex items-center justify-center gap-1.5"
                    >
                      <AlertCircle className="w-4 h-4 text-amber-500" />
                      Usage Exceeds Limit
                    </button>
                    <p className="text-[11px] text-amber-600 text-center font-medium mt-1.5">
                      Clinic currently has {activeDoctors} active doctors. {plan.name} allows only {doctorLimit}.
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      onSelectPlan &&
                      onSelectPlan({
                        planId: plan.id,
                        planName: plan.name,
                        tierKey: plan.tierKey,
                        billingCycle,
                        currency,
                        amount: displayPrice,
                        totalAnnualAmount: priceObj.annualTotal,
                      })
                    }
                    className={`w-full py-3.5 px-4 rounded-2xl text-xs font-black uppercase tracking-wider transition-all duration-200 cursor-pointer flex items-center justify-center gap-2 shadow-md ${
                      isPopular
                        ? 'bg-gradient-to-r from-cyan-600 via-teal-600 to-cyan-600 hover:from-cyan-500 hover:to-teal-500 text-white shadow-cyan-600/25 ring-2 ring-cyan-500/20'
                        : 'bg-slate-900 hover:bg-slate-800 text-white shadow-slate-900/15'
                    }`}
                  >
                    <span>{plan.tierKey === 'STARTER' ? 'Downgrade to Starter' : `Upgrade to ${plan.name}`}</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Trust & Guarantee Footer Banner */}
      <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 flex flex-wrap items-center justify-around gap-4 text-center sm:text-left">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-cyan-100 text-cyan-700">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-black text-slate-900">Encrypted & HIPAA-aligned</p>
            <p className="text-[11px] text-slate-500">Clinical records stored in dedicated tenant partition</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-teal-100 text-teal-700">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-black text-slate-900">Multi-Specialty Ready</p>
            <p className="text-[11px] text-slate-500">Dermatology, Trichology, & Aesthetic Surgery</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-purple-100 text-purple-700">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-black text-slate-900">Zero Lock-In Contract</p>
            <p className="text-[11px] text-slate-500">Switch or cancel renewal anytime from dashboard</p>
          </div>
        </div>
      </div>
    </div>
  );
};
