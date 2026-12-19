import React, { useState, useContext } from 'react';
import { useSubscription } from '../../hooks/useSubscription';
import { ContextProvider } from '../../context/store';
import { SubscriptionStatusCard } from './SubscriptionStatusCard';
import { SubscriptionPlans } from './SubscriptionPlans';
import { BillingHistoryTable } from './BillingHistoryTable';
import { PaymentModal } from './PaymentModal';
import {
  CreditCard,
  Sparkles,
  Receipt,
  HelpCircle,
  ShieldCheck,
  Building2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

const FAQS = [
  {
    q: 'Can I change or upgrade my plan at any time?',
    a: 'Yes, you can upgrade immediately from your dashboard. When upgrading, prorated credit for the remainder of your existing period is automatically applied to your new invoice.',
  },
  {
    q: 'What happens if we reach our Doctor Seat limit?',
    a: 'Your clinic administrator can simply upgrade to the next tier or purchase additional seats with one click. Existing patient consults and appointments are never interrupted.',
  },
  {
    q: 'Is our patient and medical chart data isolated?',
    a: 'Absolutely. Every clinic operates inside an isolated multi-tenant partition with encrypted HIPAA-aligned storage. Your clinical charts, prescriptions, and billing data are never shared or co-mingled.',
  },
  {
    q: 'Which payment methods are supported on Razorpay?',
    a: 'We support all major Indian and international payment methods including UPI (Google Pay, PhonePe, Paytm), Credit Cards, Debit Cards, Net Banking (50+ banks), and corporate cards.',
  },
];

export const PricingPage = () => {
  const { currentUser } = useContext(ContextProvider) || {};
  const {
    subscription,
    plans,
    currentPlan,
    currentTier,
    usage,
    invoices,
    loading,
    createOrder,
    verifyPayment,
    cancelSubscription,
  } = useSubscription();

  const [selectedPlanForUpgrade, setSelectedPlanForUpgrade] = useState(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState(null);

  const handleSelectPlan = (planData) => {
    setSelectedPlanForUpgrade(planData);
    setIsPaymentModalOpen(true);
  };

  const handleOpenUpgradeFromCard = () => {
    // Default to growth if starter, or enterprise if growth
    const targetPlan = currentTier === 'STARTER' ? plans[1] : plans[2] || plans[1];
    setSelectedPlanForUpgrade({
      planId: targetPlan.id,
      planName: targetPlan.name,
      tierKey: targetPlan.tierKey,
      billingCycle: subscription?.billingCycle || 'monthly',
      currency: subscription?.currency || 'INR',
      amount: targetPlan.pricing.inr.monthly,
      totalAnnualAmount: targetPlan.pricing.inr.annualTotal,
    });
    setIsPaymentModalOpen(true);
  };

  const handleUpdatePaymentMethod = () => {
    // Open payment modal for active plan renewal
    if (currentPlan) {
      handleSelectPlan({
        planId: currentPlan.id,
        planName: currentPlan.name,
        tierKey: currentPlan.tierKey,
        billingCycle: subscription?.billingCycle || 'monthly',
        currency: subscription?.currency || 'INR',
        amount: currentPlan.pricing.inr.monthly,
        totalAnnualAmount: currentPlan.pricing.inr.annualTotal,
      });
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-[1500px] mx-auto space-y-10 pb-28 sm:pb-32 md:pb-12 transition-all">
      {/* 1. Current Subscription & Quota Usage Banner */}
      <section>
        <SubscriptionStatusCard
          subscription={subscription}
          currentPlan={currentPlan}
          usage={usage}
          onOpenUpgrade={handleOpenUpgradeFromCard}
          onCancelSubscription={cancelSubscription}
          onUpdatePaymentMethod={handleUpdatePaymentMethod}
        />
      </section>

      {/* 2. Tier Selection & Pricing Matrix */}
      <section className="pt-4">
        <SubscriptionPlans
          plans={plans}
          currentTier={currentTier}
          currentBillingCycle={subscription?.billingCycle || 'monthly'}
          usage={usage}
          onSelectPlan={handleSelectPlan}
        />
      </section>

      {/* 3. Billing Receipts & Transaction History */}
      <section className="pt-4">
        <BillingHistoryTable
          invoices={invoices}
          clinicName={subscription?.clinicName || currentUser?.clinicName || 'Clinic'}
        />
      </section>

      {/* 4. Frequently Asked Questions (FAQ) */}
      <section className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-sm">
        <div className="text-center max-w-xl mx-auto mb-6">
          <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-slate-100 text-slate-700">
            Got Questions?
          </span>
          <h3 className="text-xl sm:text-2xl font-black text-slate-900 mt-2">
            Frequently Asked Questions
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Everything you need to know about our clinical SaaS licensing and billing terms.
          </p>
        </div>

        <div className="max-w-3xl mx-auto divide-y divide-slate-100 text-xs sm:text-sm">
          {FAQS.map((faq, index) => {
            const isOpen = openFaq === index;
            return (
              <div key={index} className="py-3.5">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : index)}
                  className="w-full flex items-center justify-between text-left font-bold text-slate-900 hover:text-cyan-700 transition-colors cursor-pointer py-1"
                >
                  <span>{faq.q}</span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-cyan-600 shrink-0 ml-2" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0 ml-2" />
                  )}
                </button>
                {isOpen && (
                  <p className="text-slate-600 mt-2 leading-relaxed text-xs pr-6 animate-in fade-in">
                    {faq.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Payment Gateway Modal */}
      <PaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        plan={selectedPlanForUpgrade}
        clinicName={subscription?.clinicName || currentUser?.clinicName || 'Clinic'}
        clinicEmail={currentUser?.email || ''}
        clinicPhone={currentUser?.phone || ''}
        onProcessOrder={createOrder}
        onVerifyPayment={verifyPayment}
      />
    </div>
  );
};
