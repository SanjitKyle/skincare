import React, { useState, useEffect } from 'react';
import { AlertTriangle, ArrowRight, X, Sparkles, ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getUserRole, ROLES } from '../../utils/rbac';

export const SubscriptionExpiredBanner = () => {
  const navigate = useNavigate();
  const [alertInfo, setAlertInfo] = useState(null);
  const currentRole = getUserRole();

  useEffect(() => {
    const handleSubscriptionExpired = (e) => {
      // Only Admin should receive and view subscription alerts
      if (getUserRole() !== ROLES.ADMIN) return;
      const msg = e?.detail?.message || 'Clinic subscription is EXPIRED. Please renew or upgrade your subscription plan to continue.';
      setAlertInfo({ message: msg });
    };

    window.addEventListener('subscription_expired', handleSubscriptionExpired);
    return () => {
      window.removeEventListener('subscription_expired', handleSubscriptionExpired);
    };
  }, []);

  // Do not show to Doctor or Staff under any circumstances
  if (currentRole !== ROLES.ADMIN || !alertInfo) return null;

  return (
    <div className="relative z-50 bg-gradient-to-r from-rose-600 via-rose-700 to-amber-600 text-white shadow-lg border-b border-rose-500/50 animate-[fadeIn_0.3s_ease-out]">
      <div className="max-w-7xl mx-auto px-4 py-3 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0 border border-white/20 shadow-inner">
            <ShieldAlert className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] uppercase font-black tracking-widest bg-white text-rose-700 px-2 py-0.5 rounded-full shadow-2xs">
                Subscription Alert
              </span>
              <p className="text-xs sm:text-sm font-bold tracking-tight">
                {alertInfo.message}
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end shrink-0">
          <button
            onClick={() => {
              navigate('/pricing');
            }}
            className="px-4 py-1.5 bg-white text-rose-700 hover:bg-rose-50 rounded-xl text-xs font-black shadow-md transition-all flex items-center gap-1.5 cursor-pointer active:scale-95 whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Renew / Upgrade Plan</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setAlertInfo(null)}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title="Dismiss notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
