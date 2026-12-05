import React, { useContext } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  CalendarDays,
  Pill,
  Ticket,
  LayoutGrid,
} from 'lucide-react';
import { ContextProvider } from '../context/store';
import { canAccessRoute } from '../utils/rbac';

const MobileBottomNav = ({ onOpenMenu }) => {
  const { userRole, currentUser } = useContext(ContextProvider);

  const rawNavItems = [
    { id: 'dashboard', label: 'Home', icon: LayoutDashboard, path: '/dashboard' },
    { id: 'queue', label: 'Queue', icon: Ticket, path: '/queue' },
    { id: 'patients', label: 'Patients', icon: Users, path: '/patients' },
    { id: 'appointments', label: 'Appts', icon: CalendarDays, path: '/appointments' },
    { id: 'prescriptions', label: 'Rx', icon: Pill, path: '/prescriptions' },
  ];

  // Show up to 4 primary tabs + the "More" drawer tab for a clean 5-slot native mobile tab bar
  const primaryNavItems = rawNavItems
    .filter((item) => canAccessRoute(item.path, userRole, currentUser))
    .slice(0, 4);

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-2xl border-t border-slate-200/90 shadow-[0_-6px_28px_rgba(15,23,42,0.08)] px-1.5 pt-1.5 safe-bottom flex items-center justify-around"
    >
      {primaryNavItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.id}
            to={item.path}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center py-1 px-2 rounded-2xl transition-all duration-150 relative group flex-1 min-w-0 active:scale-95 ${
                isActive ? 'text-cyan-600' : 'text-slate-400 hover:text-slate-700'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <div
                  className={`px-3 py-1 rounded-xl transition-all ${
                    isActive ? 'bg-cyan-50 text-cyan-600 shadow-2xs' : ''
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span
                  className={`text-[10px] tracking-tight mt-0.5 truncate max-w-full ${
                    isActive ? 'font-black text-cyan-700' : 'text-slate-500 font-semibold'
                  }`}
                >
                  {item.label}
                </span>
              </>
            )}
          </NavLink>
        );
      })}

      {onOpenMenu && (
        <button
          type="button"
          onClick={onOpenMenu}
          className="flex flex-col items-center justify-center py-1 px-2 rounded-2xl transition-all duration-150 text-slate-500 hover:text-cyan-700 active:scale-95 flex-1 min-w-0 cursor-pointer"
          aria-label="Open all modules menu"
        >
          <div className="px-3 py-1 rounded-xl bg-slate-100/80 text-slate-600">
            <LayoutGrid className="w-5 h-5" />
          </div>
          <span className="text-[10px] tracking-tight mt-0.5 font-bold text-slate-600">
            More
          </span>
        </button>
      )}
    </nav>
  );
};

export default MobileBottomNav;
