import React, { useState } from 'react';
import {
  X,
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  RotateCw,
  Sparkles,
  Lock,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { loadRazorpayScript } from '../../utils/loadRazorpayScript';
import { toast } from 'react-toastify';

export const PaymentModal = ({
  isOpen,
  onClose,
  plan,
  clinicName = 'Clinic',
  clinicEmail = '',
  clinicPhone = '',
  onProcessOrder,
  onVerifyPayment,
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState(null);

  if (!isOpen || !plan) return null;

  const isAnnual = plan.billingCycle === 'annual';
  const currencySymbol = plan.currency === 'USD' ? '$' : '₹';

  // Base price computation
  const rawSubtotal = isAnnual ? plan.totalAnnualAmount : plan.amount;
  const subtotal = +(rawSubtotal / 1.18).toFixed(2);
  const taxAmount = +(rawSubtotal - subtotal).toFixed(2);
  const totalAmount = rawSubtotal;

  const handleStartRazorpay = async () => {
    try {
      setIsProcessing(true);
      setPaymentError(null);

      // 1. Ensure Razorpay checkout script is loaded
      const isLoaded = await loadRazorpayScript();
      if (!isLoaded && typeof window.Razorpay === 'undefined') {
        throw new Error('Razorpay SDK could not be loaded. Please check your internet connection or use the Test Simulator.');
      }

      // 2. Create order via service / backend
      const orderData = await onProcessOrder({
        planId: plan.planId,
        billingCycle: plan.billingCycle,
        currency: plan.currency || 'INR',
      });

      if (!orderData) throw new Error('Could not initialize gateway order');

      // 3. Configure Razorpay options
      const options = {
        key: orderData.key || 'rzp_test_placeholder',
        amount: orderData.amount,
        currency: orderData.currency || 'INR',
        name: 'Aesthetic Skincare OS',
        description: `${plan.planName} SaaS Subscription (${isAnnual ? 'Annual' : 'Monthly'})`,
        image: 'https://cdn-icons-png.flaticon.com/512/3063/3063822.png',
        order_id: orderData.orderId,
        prefill: {
          name: clinicName,
          email: clinicEmail,
          contact: clinicPhone,
        },
        theme: {
          color: '#0891b2', // Cyan-600
        },
        handler: async (response) => {
          try {
            await onVerifyPayment({
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
              planId: plan.planId,
              billingCycle: plan.billingCycle,
              currency: plan.currency,
            });
            onClose();
          } catch (err) {
            setPaymentError(err.message || 'Signature verification failed.');
          } finally {
            setIsProcessing(false);
          }
        },
        modal: {
          ondismiss: () => {
            setIsProcessing(false);
          },
        },
      };

      // If Razorpay instance is callable
      if (window.Razorpay) {
        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', function (resp) {
          setPaymentError(resp.error?.description || 'Transaction declined by bank or gateway.');
          setIsProcessing(false);
        });
        rzp.open();
      } else {
        // Fallback simulation if window.Razorpay blocked in preview
        await simulateTestSuccess();
      }
    } catch (err) {
      console.warn('Razorpay initiation error, offering simulation:', err);
      setPaymentError(err.message || 'Unable to connect to gateway.');
      setIsProcessing(false);
    }
  };

  const simulateTestSuccess = async () => {
    try {
      setIsProcessing(true);
      setPaymentError(null);
      await new Promise((r) => setTimeout(r, 900));

      await onVerifyPayment({
        razorpay_payment_id: `pay_sim_${Date.now()}`,
        razorpay_order_id: `order_sim_${Date.now()}`,
        razorpay_signature: `sig_sim_${Date.now()}`,
        planId: plan.planId,
        billingCycle: plan.billingCycle,
        currency: plan.currency,
      });
      onClose();
    } catch (err) {
      setPaymentError(err.message || 'Verification failed');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in">
      <div className="w-full max-w-lg rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Header */}
        <div className="p-6 bg-gradient-to-r from-slate-900 via-cyan-950 to-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/20 border border-cyan-400/30 text-cyan-300">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black tracking-tight">Upgrade Clinic Subscription</h3>
              <p className="text-xs text-cyan-200/80">Secured via Razorpay & 256-bit SSL</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body: Order Summary */}
        <div className="p-6 space-y-5">
          {/* Plan badge & cycle */}
          <div className="p-4 rounded-2xl bg-cyan-50/60 border border-cyan-100 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-cyan-700 bg-cyan-200/60 px-2 py-0.5 rounded-md">
                Selected Plan
              </span>
              <h4 className="text-base font-black text-slate-900 mt-1">{plan.planName}</h4>
              <p className="text-xs text-slate-500 capitalize">{plan.billingCycle} billing cycle</p>
            </div>
            <div className="text-right">
              <span className="text-xl font-black text-cyan-900">
                {currencySymbol}{rawSubtotal.toLocaleString()}
              </span>
              <p className="text-[11px] text-slate-400">/{plan.billingCycle === 'annual' ? 'year' : 'month'}</p>
            </div>
          </div>

          {/* Itemized Price Breakdown */}
          <div className="space-y-2.5 text-xs text-slate-600 border-b border-slate-100 pb-4">
            <div className="flex justify-between">
              <span>SaaS License Base Fee</span>
              <span className="font-semibold text-slate-800">
                {currencySymbol}{subtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between">
              <span>IGST (18% Goods & Services Tax)</span>
              <span className="font-semibold text-slate-800">
                {currencySymbol}{taxAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>
            {isAnnual && (
              <div className="flex justify-between text-emerald-600 font-bold">
                <span>Annual Discount Applied</span>
                <span>20% Saved</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-black text-slate-900 pt-2 border-t border-slate-100">
              <span>Total Payable Now</span>
              <span className="text-cyan-700 text-base">
                {currencySymbol}{totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          {/* Prefilled Clinic Credentials */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-400">Billing Entity:</span>
              <span className="font-bold text-slate-800">{clinicName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Notification Email:</span>
              <span className="font-medium text-slate-700">{clinicEmail}</span>
            </div>
          </div>

          {/* Payment Error Alert & Retry Dialog */}
          {paymentError && (
            <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-2 animate-in fade-in">
              <div className="flex items-start gap-2 font-bold">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>Payment Failed or Interrupted</span>
              </div>
              <p className="text-rose-700 pl-6">{paymentError}</p>
              <div className="pl-6 pt-1">
                <button
                  type="button"
                  onClick={handleStartRazorpay}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold hover:bg-rose-500 cursor-pointer text-xs inline-flex items-center gap-1.5"
                >
                  <RotateCw className="w-3 h-3" />
                  Retry Payment
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer CTA */}
        <div className="p-6 bg-slate-50 border-t border-slate-100 space-y-2.5">
          <button
            type="button"
            disabled={isProcessing}
            onClick={handleStartRazorpay}
            className="w-full py-3.5 px-4 rounded-2xl text-xs font-black uppercase tracking-wider bg-gradient-to-r from-cyan-600 via-teal-600 to-cyan-600 hover:from-cyan-500 hover:to-teal-500 text-white shadow-lg shadow-cyan-600/25 transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-70"
          >
            {isProcessing ? (
              <RotateCw className="w-4 h-4 animate-spin" />
            ) : (
              <Lock className="w-4 h-4" />
            )}
            <span>Pay {currencySymbol}{totalAmount.toLocaleString()} via Razorpay</span>
          </button>

          {/* Sandbox Test Simulator Button (for immediate local demo without live keys) */}
          <div className="flex items-center justify-center gap-1.5">
            <button
              type="button"
              disabled={isProcessing}
              onClick={simulateTestSuccess}
              className="text-[11px] font-bold text-slate-500 hover:text-cyan-700 transition-colors cursor-pointer underline flex items-center gap-1"
            >
              <Sparkles className="w-3 h-3 text-cyan-600" />
              Test Sandbox Mode (Instant Activation)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
