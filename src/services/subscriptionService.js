import { axiosInstance } from './axiosInstance';

// Default plans master catalog matching the brief
export const SUBSCRIPTION_PLANS = [
  {
    id: 'starter',
    tierKey: 'STARTER',
    name: 'Starter',
    subtitle: 'Solo Practice',
    description: 'Perfect for independent dermatologists and private aesthetic consults.',
    pricing: {
      inr: { monthly: 1499, annualMonthly: 1199, annualTotal: 14388 },
      usd: { monthly: 29, annualMonthly: 23, annualTotal: 276 },
    },
    limits: {
      doctors: 1,
      patients: 300,
      smsCredits: 100,
    },
    featureList: [
      { text: '1 Doctor Seat included', included: true },
      { text: 'Up to 300 Monthly Patients', included: true },
      { text: 'Standard Facial & Body Skin Mapping', included: true },
      { text: 'Manual OPD Token Queue', included: true },
      { text: '100 SMS / WhatsApp Credits', included: true },
      { text: 'Digital Prescriptions & Invoicing', included: true },
      { text: 'AI Skin Analysis & Lesion Detection', included: false },
      { text: 'Automated Reminders & Multi-staff roles', included: false },
      { text: 'Custom Clinic Letterhead Branding', included: false },
    ],
    features: [
      'STANDARD_SKIN_MAPPING',
      'MANUAL_QUEUE',
      'DIGITAL_PRESCRIPTIONS',
      'INVOICING',
    ],
    popular: false,
    color: 'from-slate-700 to-slate-900',
    badgeText: 'Essential',
  },
  {
    id: 'growth',
    tierKey: 'GROWTH',
    name: 'Growth',
    subtitle: 'PolyClinic',
    description: 'The standard for thriving aesthetic clinics & multi-specialist dermatology centers.',
    pricing: {
      inr: { monthly: 3999, annualMonthly: 3199, annualTotal: 38388 },
      usd: { monthly: 69, annualMonthly: 55, annualTotal: 660 },
    },
    limits: {
      doctors: 5,
      patients: -1, // Unlimited
      smsCredits: 1000,
    },
    featureList: [
      { text: 'Up to 5 Doctor Seats', included: true },
      { text: 'Unlimited Patient Consultations', included: true },
      { text: 'AI Skin Analysis & Lesion Detection', included: true, highlight: true },
      { text: 'Automated SMS & WhatsApp Reminders', included: true },
      { text: 'Multi-Staff RBAC Permissions (Nurses, Reception)', included: true },
      { text: '1,000 SMS / WhatsApp Credits per month', included: true },
      { text: 'Priority Clinical Onboarding & Support', included: true },
      { text: 'Full Skin Charting & Procedure Audit Logs', included: true },
      { text: 'Dedicated Account Manager & Multi-Branch', included: false },
    ],
    features: [
      'STANDARD_SKIN_MAPPING',
      'MANUAL_QUEUE',
      'DIGITAL_PRESCRIPTIONS',
      'INVOICING',
      'AI_SKIN_ANALYSIS',
      'SMS_WHATSAPP_REMINDERS',
      'MULTI_STAFF_PERMISSIONS',
    ],
    popular: true,
    color: 'from-cyan-600 to-teal-600',
    badgeText: 'Most Popular',
  },
  {
    id: 'enterprise',
    tierKey: 'ENTERPRISE',
    name: 'Enterprise',
    subtitle: 'Hospital Network',
    description: 'For cosmetic hospital chains, dermatology networks & aesthetic franchises.',
    pricing: {
      inr: { monthly: 9999, annualMonthly: 7999, annualTotal: 95988 },
      usd: { monthly: 179, annualMonthly: 143, annualTotal: 1716 },
    },
    limits: {
      doctors: -1, // Unlimited
      patients: -1, // Unlimited
      smsCredits: 5000,
    },
    featureList: [
      { text: 'Unlimited Doctor Seats & Staff', included: true },
      { text: 'Unlimited Patient Consultations', included: true },
      { text: 'AI Skin Analysis with Unlimited Scans', included: true },
      { text: 'Custom Clinic Branding & Watermarked Letterheads', included: true },
      { text: '5,000 SMS / WhatsApp Credits per month', included: true },
      { text: 'Multi-Branch Centralized Billing & Invoicing', included: true },
      { text: 'Advanced Financial Analytics & Raw Data Export', included: true },
      { text: 'Dedicated Account Manager & 24/7 Phone SLA', included: true },
      { text: 'Custom Domain & SSO Integration', included: true },
    ],
    features: [
      'STANDARD_SKIN_MAPPING',
      'MANUAL_QUEUE',
      'DIGITAL_PRESCRIPTIONS',
      'INVOICING',
      'AI_SKIN_ANALYSIS',
      'SMS_WHATSAPP_REMINDERS',
      'MULTI_STAFF_PERMISSIONS',
      'CUSTOM_BRANDING',
      'MULTI_BRANCH',
      'DEDICATED_MANAGER',
      'DATA_EXPORT',
    ],
    popular: false,
    color: 'from-purple-600 to-indigo-700',
    badgeText: 'High Scale',
  },
];

// Automatically purge any previous dummy mock records from localStorage
try {
  const oldInvoices = localStorage.getItem('clinic_saas_invoices_v2');
  if (oldInvoices && (oldInvoices.includes('INV-SUB-2026-0041') || oldInvoices.includes('pay_RzP10984210'))) {
    localStorage.removeItem('clinic_saas_invoices_v2');
  }
  const oldSub = localStorage.getItem('clinic_saas_subscription_v2');
  if (oldSub && (oldSub.includes('4242') || oldSub.includes('880'))) {
    localStorage.removeItem('clinic_saas_subscription_v2');
  }
} catch (e) {
  // Ignore storage read errors
}

const STORAGE_KEY = 'clinic_saas_subscription_v2';
const INVOICES_STORAGE_KEY = 'clinic_saas_invoices_v2';

const getLocalSubscription = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.warn('Error reading subscription from localStorage:', e);
  }

  return {
    planId: 'trial',
    tierKey: 'TRIAL',
    status: 'active',
    billingCycle: 'monthly',
    currency: 'INR',
    currentPeriodStart: new Date().toISOString(),
    currentPeriodEnd: new Date(Date.now() + 14 * 86400000).toISOString(),
    cancelAtPeriodEnd: false,
    nextBillingAmount: 0,
    paymentMethod: null,
    usage: {
      doctors: { used: 0, limit: 5 },
      patients: { used: 0, limit: -1 },
      smsCredits: { used: 0, limit: 1000, remaining: 1000 },
    },
  };
};

const getLocalInvoices = () => {
  try {
    const raw = localStorage.getItem(INVOICES_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.warn('Error reading invoices from localStorage:', e);
  }
  return [];
};

export const subscriptionService = {
  /**
   * 1. List active pricing tiers and quotas
   * GET /api/subscription/plans
   */
  getPlans: async () => {
    try {
      const response = await axiosInstance.get('/subscription/plans');
      const data = response.data?.data || response.data;
      if (Array.isArray(data)) {
        return data.map((plan) => {
          const fallback =
            SUBSCRIPTION_PLANS.find((p) => p.tierKey === plan.tierKey || p.id === plan.id) ||
            SUBSCRIPTION_PLANS[1];
          return {
            ...fallback,
            ...plan,
            limits: { ...(fallback.limits || {}), ...(plan.limits || {}) },
            pricing: { ...(fallback.pricing || {}), ...(plan.pricing || {}) },
            featureList:
              Array.isArray(plan.featureList) && plan.featureList.length > 0
                ? plan.featureList
                : fallback.featureList || [],
            features:
              Array.isArray(plan.features) && plan.features.length > 0
                ? plan.features
                : fallback.features || [],
          };
        });
      }
      return SUBSCRIPTION_PLANS;
    } catch (error) {
      console.warn('[subscriptionService] Falling back to default plans:', error.message);
      return SUBSCRIPTION_PLANS;
    }
  },

  /**
   * 2. Active clinic subscription details + real-time quota usage
   * GET /api/subscription/current
   */
  getCurrentSubscription: async () => {
    try {
      const response = await axiosInstance.get('/subscription/current');
      if (response.data?.data) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(response.data.data));
        return response.data.data;
      }
      return getLocalSubscription();
    } catch (error) {
      console.warn('[subscriptionService] Falling back to local subscription:', error.message);
      return getLocalSubscription();
    }
  },

  /**
   * 3. Generates payment gateway order payload (Razorpay / Stripe)
   * POST /api/subscription/create-order
   */
  createOrder: async ({ planId, billingCycle = 'monthly', currency = 'INR' }) => {
    try {
      const response = await axiosInstance.post('/subscription/create-order', {
        planId,
        billingCycle,
        currency,
      });
      return response.data?.data || response.data;
    } catch (error) {
      console.warn('[subscriptionService] Backend create-order offline, generating local order payload:', error.message);

      // Graceful fallback order simulation for local preview & testing
      const plan = SUBSCRIPTION_PLANS.find((p) => p.id === planId) || SUBSCRIPTION_PLANS[1];
      const priceUnit = currency.toLowerCase() === 'usd' ? plan.pricing.usd : plan.pricing.inr;
      const amount = billingCycle === 'annual' ? priceUnit.annualTotal : priceUnit.monthly;

      return {
        orderId: `order_sim_${Date.now()}`,
        amount: Math.round(amount * 100), // in paise or cents
        currency,
        key: import.meta.env.VITE_RAZORPAY_KEY_ID || 'rzp_test_placeholder_key',
        planId,
        planName: `${plan.name} (${billingCycle.toUpperCase()})`,
        billingCycle,
      };
    }
  },

  /**
   * 4. Verifies gateway payment signature and activates plan
   * POST /api/subscription/verify
   */
  verifyPayment: async (paymentData) => {
    try {
      const response = await axiosInstance.post('/subscription/verify', paymentData);
      const updated = response.data?.data || response.data;
      if (updated?.tierKey) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      }
      return updated;
    } catch (error) {
      console.warn('[subscriptionService] Backend verify offline, activating local simulated payment:', error.message);

      // Local state simulation
      const current = getLocalSubscription();
      const plan = SUBSCRIPTION_PLANS.find((p) => p.id === paymentData.planId) || SUBSCRIPTION_PLANS[1];
      const currency = paymentData.currency || current.currency || 'INR';
      const isAnnual = paymentData.billingCycle === 'annual';
      const priceObj = currency.toLowerCase() === 'usd' ? plan.pricing.usd : plan.pricing.inr;
      const amount = isAnnual ? priceObj.annualTotal : priceObj.monthly;

      const newPeriodEnd = new Date(Date.now() + (isAnnual ? 365 : 30) * 86400000).toISOString();

      const updatedSubscription = {
        ...current,
        planId: plan.id,
        tierKey: plan.tierKey,
        status: 'active',
        billingCycle: paymentData.billingCycle || 'monthly',
        currentPeriodStart: new Date().toISOString(),
        currentPeriodEnd: newPeriodEnd,
        cancelAtPeriodEnd: false,
        nextBillingAmount: amount,
        currency,
        usage: {
          ...current.usage,
          doctors: { ...current.usage.doctors, limit: plan.limits.doctors },
          patients: { ...current.usage.patients, limit: plan.limits.patients },
          smsCredits: {
            ...current.usage.smsCredits,
            limit: plan.limits.smsCredits,
            remaining: plan.limits.smsCredits - (current.usage.smsCredits?.used || 0),
          },
        },
      };

      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedSubscription));

      // Add receipt to local invoices
      const invoices = getLocalInvoices();
      const newInvoice = {
        id: `INV-SUB-2026-${String(invoices.length + 10).padStart(4, '0')}`,
        date: new Date().toISOString(),
        planName: `${plan.name} Plan (${paymentData.billingCycle === 'annual' ? 'Annual' : 'Monthly'})`,
        tierKey: plan.tierKey,
        billingCycle: paymentData.billingCycle,
        subtotal: +(amount / 1.18).toFixed(2),
        taxPercent: 18,
        taxAmount: +(amount - amount / 1.18).toFixed(2),
        amountPaid: amount,
        currency,
        status: 'Paid',
        paymentMethod: paymentData.razorpay_payment_id ? 'Razorpay Online' : 'Credit Card',
        transactionId: paymentData.razorpay_payment_id || `sim_${Date.now()}`,
        invoicePdfUrl: '#',
      };

      localStorage.setItem(INVOICES_STORAGE_KEY, JSON.stringify([newInvoice, ...invoices]));
      return updatedSubscription;
    }
  },

  /**
   * 5. Cancels auto-renewal at period end
   * POST /api/subscription/cancel
   */
  cancelSubscription: async (reason = 'User requested cancellation') => {
    try {
      const response = await axiosInstance.post('/subscription/cancel', { reason });
      return response.data?.data || response.data;
    } catch (error) {
      console.warn('[subscriptionService] Backend cancel offline, updating local status:', error.message);
      const current = getLocalSubscription();
      const updated = {
        ...current,
        cancelAtPeriodEnd: true,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    }
  },

  /**
   * 6. Returns paginated billing receipts history
   * GET /api/subscription/invoices
   */
  getInvoices: async (params = {}) => {
    try {
      const response = await axiosInstance.get('/subscription/invoices', { params });
      const data = response.data?.data !== undefined ? response.data.data : response.data;
      if (Array.isArray(data)) return data;
      return getLocalInvoices();
    } catch (error) {
      return getLocalInvoices();
    }
  },

  /**
   * 7. Trigger download/print of a printable tax invoice receipt
   */
  printInvoiceReceipt: (invoice, clinicName = 'Aesthetic Skin Clinic') => {
    const printWindow = window.open('', '_blank', 'width=800,height=900');
    if (!printWindow) return;

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Invoice - ${invoice.id}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 40px; color: #1e293b; }
            .header { display: flex; justify-content: space-between; border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; }
            .clinic-name { font-size: 22px; font-weight: 800; color: #0891b2; }
            .badge { display: inline-block; padding: 4px 10px; background: #ecfdf5; color: #059669; border-radius: 9999px; font-size: 12px; font-weight: 700; }
            .details { margin: 24px 0; display: grid; grid-template-columns: 1fr 1fr; gap: 20px; font-size: 13px; }
            table { width: 100%; border-collapse: collapse; margin-top: 24px; font-size: 14px; }
            th { text-align: left; padding: 10px; background: #f8fafc; border-bottom: 1px solid #e2e8f0; }
            td { padding: 12px 10px; border-bottom: 1px solid #f1f5f9; }
            .total-row { font-weight: 700; font-size: 16px; border-top: 2px solid #0f172a; }
            .footer { margin-top: 40px; font-size: 12px; color: #64748b; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 20px; }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <div class="clinic-name">${clinicName}</div>
              <p style="margin: 4px 0 0; color: #64748b; font-size: 13px;">SaaS Subscription Tax Receipt</p>
            </div>
            <div style="text-align: right;">
              <h2 style="margin: 0; font-size: 20px;">${invoice.id}</h2>
              <p style="margin: 4px 0 0; color: #64748b; font-size: 12px;">Date: ${new Date(invoice.date).toLocaleDateString()}</p>
              <div class="badge">${invoice.status}</div>
            </div>
          </div>

          <div class="details">
            <div>
              <strong>Billed To:</strong><br>
              ${clinicName}<br>
              Payment Method: ${invoice.paymentMethod || 'Online'}<br>
              Reference: ${invoice.transactionId || 'N/A'}
            </div>
            <div style="text-align: right;">
              <strong>Subscription Platform:</strong><br>
              Aesthetic Skincare OS Cloud<br>
              GSTIN: 27AABCS1429B1Z8<br>
              Support: billing@skincare-os.com
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Description</th>
                <th>Cycle</th>
                <th style="text-align: right;">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong>${invoice.planName}</strong><br><small style="color: #64748b;">Full multi-tenant dermatology clinic software license</small></td>
                <td>${invoice.billingCycle || 'Monthly'}</td>
                <td style="text-align: right;">₹${Number(invoice.subtotal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
              </tr>
              <tr>
                <td colspan="2" style="text-align: right; color: #64748b;">IGST (18%)</td>
                <td style="text-align: right;">₹${Number(invoice.taxAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
              </tr>
              <tr class="total-row">
                <td colspan="2" style="text-align: right;">Total Paid</td>
                <td style="text-align: right; color: #0891b2;">₹${Number(invoice.amountPaid).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
              </tr>
            </tbody>
          </table>

          <div class="footer">
            Thank you for choosing Aesthetic Skincare OS. This is a computer-generated tax receipt.
          </div>
          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
  },
};
