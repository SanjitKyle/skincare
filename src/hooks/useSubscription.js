import { useState, useEffect, useCallback, useMemo, useContext } from 'react';
import { subscriptionService, SUBSCRIPTION_PLANS } from '../services/subscriptionService';
import { ContextProvider } from '../context/store';
import { toast } from 'react-toastify';
import { triggerConfetti } from '../utils/confetti';

export function useSubscription() {
  const store = useContext(ContextProvider) || {};
  const { Doctors, Patients, currentUser } = store;

  // Real data counts from application store
  const realDoctorCount = Array.isArray(Doctors?.data)
    ? Doctors.data.length
    : Array.isArray(Doctors)
    ? Doctors.length
    : 0;

  const realPatientCount = Array.isArray(Patients?.data)
    ? Patients.data.length
    : Array.isArray(Patients)
    ? Patients.length
    : 0;

  const [plans, setPlans] = useState(SUBSCRIPTION_PLANS);
  const [subscription, setSubscription] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isError, setIsError] = useState(false);
  const [error, setError] = useState(null);

  // Load all subscription data
  const fetchData = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      setIsError(false);

      const [plansData, subData, invoicesData] = await Promise.all([
        subscriptionService.getPlans(),
        subscriptionService.getCurrentSubscription(),
        subscriptionService.getInvoices(),
      ]);

      setPlans(Array.isArray(plansData) ? plansData : SUBSCRIPTION_PLANS);
      setSubscription(subData);
      setInvoices(Array.isArray(invoicesData) ? invoicesData : []);
    } catch (err) {
      console.error('[useSubscription] Error loading subscription:', err);
      setIsError(true);
      setError(err);
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Derive current tier key
  const currentTier = useMemo(() => {
    if (!subscription) return 'TRIAL';
    return subscription.tierKey || 'GROWTH';
  }, [subscription]);

  const currentPlan = useMemo(() => {
    return (
      plans.find((p) => p.tierKey === currentTier || p.id === subscription?.planId) ||
      plans[1]
    );
  }, [plans, currentTier, subscription]);

  const isPastDue = useMemo(() => {
    return subscription?.status === 'past_due';
  }, [subscription]);

  const isTrialing = useMemo(() => {
    return subscription?.status === 'trialing';
  }, [subscription]);

  // Real Quota usage object computed from live database entities
  const usage = useMemo(() => {
    const docLimit =
      subscription?.usage?.doctors?.limit !== undefined
        ? subscription.usage.doctors.limit
        : (currentPlan?.limits?.doctors !== undefined ? currentPlan.limits.doctors : 5);

    const patLimit =
      subscription?.usage?.patients?.limit !== undefined
        ? subscription.usage.patients.limit
        : (currentPlan?.limits?.patients !== undefined ? currentPlan.limits.patients : -1);

    const smsLimit = subscription?.usage?.smsCredits?.limit || currentPlan?.limits?.smsCredits || 1000;
    const smsUsed = subscription?.usage?.smsCredits?.used || 0;

    return {
      doctors: {
        used: realDoctorCount,
        limit: docLimit,
      },
      patients: {
        used: realPatientCount,
        limit: patLimit,
      },
      smsCredits: {
        used: smsUsed,
        limit: smsLimit,
        remaining: Math.max(0, smsLimit - smsUsed),
      },
    };
  }, [subscription, currentPlan, realDoctorCount, realPatientCount]);

  /**
   * Checks if current tier contains a specific feature flag
   * e.g., 'AI_SKIN_ANALYSIS', 'SMS_WHATSAPP_REMINDERS', 'MULTI_STAFF_PERMISSIONS'
   */
  const hasFeature = useCallback(
    (featureKey) => {
      if (!featureKey) return true;
      if (!currentPlan?.features) return true;
      return currentPlan.features.includes(featureKey);
    },
    [currentPlan]
  );

  /**
   * Checks if adding items exceeds plan limit.
   * -1 represents unlimited.
   */
  const isWithinLimit = useCallback(
    (metricKey, countToAdd = 0) => {
      const metric = usage[metricKey];
      if (!metric) return { allowed: true, remaining: Infinity, limit: -1, used: 0 };

      const limit = metric.limit;
      if (limit === -1) {
        return { allowed: true, remaining: Infinity, limit: -1, used: metric.used };
      }

      const projected = metric.used + countToAdd;
      const allowed = projected <= limit;
      const remaining = Math.max(0, limit - metric.used);

      return {
        allowed,
        remaining,
        limit,
        used: metric.used,
      };
    },
    [usage]
  );

  /**
   * Creates gateway order
   */
  const createOrder = useCallback(async ({ planId, billingCycle, currency = 'INR' }) => {
    return await subscriptionService.createOrder({ planId, billingCycle, currency });
  }, []);

  /**
   * Verifies payment and activates tier
   */
  const verifyPayment = useCallback(
    async (paymentData) => {
      try {
        const updated = await subscriptionService.verifyPayment(paymentData);
        setSubscription(updated);
        triggerConfetti(3500);
        toast.success(`Plan upgraded to ${updated.tierKey || 'selected plan'} successfully!`);
        await fetchData(true); // refresh invoices
        return updated;
      } catch (err) {
        toast.error('Payment verification failed. Please try again.');
        throw err;
      }
    },
    [fetchData]
  );

  /**
   * Cancels subscription
   */
  const cancelSubscription = useCallback(async (reason) => {
    try {
      const updated = await subscriptionService.cancelSubscription(reason);
      setSubscription(updated);
      toast.info('Subscription auto-renewal canceled. Access remains active until period end.');
      return updated;
    } catch (err) {
      toast.error('Failed to cancel subscription.');
      throw err;
    }
  }, []);

  return {
    plans,
    subscription,
    currentPlan,
    currentTier,
    isPastDue,
    isTrialing,
    usage,
    invoices,
    loading,
    isError,
    error,
    hasFeature,
    isWithinLimit,
    createOrder,
    verifyPayment,
    cancelSubscription,
    refreshSubscription: () => fetchData(false),
  };
}
