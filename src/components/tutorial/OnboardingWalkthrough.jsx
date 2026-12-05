import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  GraduationCap,
  HelpCircle,
  ListChecks,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { ContextProvider } from '../../context/store';
import { canAccessRoute, ROLES } from '../../utils/rbac';
import { LIVE_WALKTHROUGH_STEPS, TUTORIAL_MODULES } from '../../data/tutorialData';

export const ONBOARDING_TRIGGER_KEY = 'kydoc_trigger_onboarding_tour';

const OnboardingContext = createContext({
  isWalkthroughOpen: false,
  hasCompletedOnboarding: false,
  isChecklistVisible: false,
  isPageHelpOpen: false,
  startWalkthrough: () => {},
  stopWalkthrough: () => {},
  openChecklist: () => {},
  hideChecklist: () => {},
  openPageHelp: () => {},
  autoOpenPageHelp: () => {},
  closePageHelp: () => {},
});

export const useOnboarding = () => useContext(OnboardingContext);

const asList = (val) =>
  Array.isArray(val?.data) ? val.data : Array.isArray(val) ? val : [];

const PAGE_SPOTLIGHT_MAP = {
  '/dashboard': {
    moduleId: 'getting-started',
    selectors: [
      '[data-tour="dashboard-add-patient-btn"]',
      '[data-tour="dashboard-mobile-add-patient-btn"]',
      '[data-tour="header-opd-pill"]',
    ],
    badge: 'Getting Started',
    title: 'Start Here: Add Your First Patient',
    description:
      'Click this Add Patient button to register a new client, or use the left menu to open Doctors, OPD Queue, Appointments, Prescriptions, Billing & Staff.',
    crudSummary: {
      add: 'Add Patient button',
      view: 'Sidebar modules',
      edit: 'Edit inside any tab',
      del: 'Delete inside any tab',
    },
  },
  '/patients': {
    moduleId: 'patients-records',
    selectors: ['[data-tour="add-patient-btn"]'],
    badge: 'Patients',
    title: 'Click "Add Patient" to Register Clients',
    description:
      'Use this button to add a new patient. Once added, use the Eye icon to view history, Pencil to edit, or Trash to delete.',
    crudSummary: {
      add: 'Add Patient button',
      view: 'Eye icon',
      edit: 'Pencil icon',
      del: 'Trash icon',
    },
  },
  '/doctors': {
    moduleId: 'doctors-directory',
    selectors: ['[data-tour="add-doctor-btn"]'],
    badge: 'Doctors',
    title: 'Click "Add Doctor" to Add Specialists',
    description:
      'Add dermatologists with specialization & duty shifts here. Use Eye/Phone to view or call, Pencil to edit, and Trash to delete.',
    crudSummary: {
      add: 'Add Doctor button',
      view: 'Eye & Phone icons',
      edit: 'Pencil icon',
      del: 'Trash icon',
    },
  },
  '/queue': {
    moduleId: 'opd-queue',
    selectors: ['[data-tour="issue-token-btn"]'],
    badge: 'OPD Queue',
    title: 'Click "Issue Token" for Walk-In Patients',
    description:
      'Generate numbered OPD tokens here, click Call Next when ready, open TV Display for your waiting room, or cancel tokens anytime.',
    crudSummary: {
      add: 'Issue Token button',
      view: 'TV Display / Slip',
      edit: 'Call Next / Serve',
      del: 'Cancel Token',
    },
  },
  '/appointments': {
    moduleId: 'appointments-followup',
    selectors: ['[data-tour="add-appointment-btn"]'],
    badge: 'Appointments',
    title: 'Click "Book Appointment" to Schedule Visits',
    description:
      'Schedule consultations by doctor and slot. Use Eye for visit details, Pencil to reschedule or mark done, and Trash to cancel.',
    crudSummary: {
      add: 'Book Appointment',
      view: 'Eye / Call icon',
      edit: 'Pencil (Reschedule)',
      del: 'Trash (Cancel)',
    },
  },
  '/follow-up': {
    moduleId: 'appointments-followup',
    selectors: ['[data-tour="add-followup-btn"]'],
    badge: 'Follow Up',
    title: 'Click "Book Follow-Up" for Check-Ins',
    description:
      'Track post-treatment recalls here, send WhatsApp reminders in 1 click, update visit status, or remove cancelled follow-ups.',
    crudSummary: {
      add: 'Book Follow-Up',
      view: 'WhatsApp / Phone',
      edit: 'Update Status',
      del: 'Trash icon',
    },
  },
  '/odontograms': {
    moduleId: 'skin-treatment-chart',
    selectors: ['[data-tour="add-skin-chart-btn"]'],
    badge: 'Skin Chart',
    title: 'Click "New Skin Chart" to Map Skin Zones',
    description:
      'Tap interactive Face or Body zones to log skin conditions, procedures, completion status, and fees.',
    crudSummary: {
      add: 'New Skin Chart',
      view: 'Face & Body Map',
      edit: 'Update Zones',
      del: 'Delete Chart',
    },
  },
  '/prescriptions': {
    moduleId: 'digital-prescriptions',
    selectors: ['[data-tour="add-prescription-btn"]'],
    badge: 'Prescriptions',
    title: 'Click "New Prescription" to Write Rx',
    description:
      'Add skincare regimens and oral meds here, then use Eye to view, Printer to print Rx sheets, Pencil to edit, or Trash to delete.',
    crudSummary: {
      add: 'New Prescription',
      view: 'Eye & Print Rx',
      edit: 'Pencil (Edit Rx)',
      del: 'Trash (Delete)',
    },
  },
  '/billing': {
    moduleId: 'billing-invoices',
    selectors: ['[data-tour="add-invoice-btn"]'],
    badge: 'Billing',
    title: 'Click "Create Invoice" to Bill Patients',
    description:
      'Add skin care services, apply discounts, record Cash/UPI/Card payment, print receipts, or delete bills.',
    crudSummary: {
      add: 'Create Invoice',
      view: 'View & Print Bill',
      edit: 'Paid / Pending',
      del: 'Trash (Delete)',
    },
  },
  '/enquiries': {
    moduleId: 'enquiries-leads',
    selectors: ['[data-tour="add-enquiry-btn"]'],
    badge: 'Enquiries',
    title: 'Click "Add Enquiry" to Capture Leads',
    description:
      'Log enquiries (Manual, Social Media, Website), set status (Contacted, Call Back Later), save Internal Notes in View Details, and convert leads into Patients.',
    crudSummary: {
      add: 'Add Enquiry',
      view: 'Eye & Internal Note',
      edit: 'Status & Priority',
      del: 'Trash (Delete)',
    },
  },
  '/enquiry-follow-up': {
    moduleId: 'enquiries-leads',
    selectors: ['[data-tour="add-enquiry-btn"]'],
    badge: 'Enquiry Follow Up',
    title: 'Track & Follow Up on Enquiries',
    description:
      'Review leads needing follow-up, update status (Contacted, Call Back Later), save Internal Notes of what the customer said, or convert to Patient.',
    crudSummary: {
      add: 'Add Enquiry',
      view: 'Eye & Internal Note',
      edit: 'Status & Priority',
      del: 'Trash (Delete)',
    },
  },
  '/staff': {
    moduleId: 'staff-rbac',
    selectors: ['[data-tour="add-staff-btn"]'],
    badge: 'Staff & Roles',
    title: 'Click "Add Staff" to Add Team Members',
    description:
      'Use 1-click presets (Receptionist, Nurse, Billing) to grant permissions, export CSV, edit privileges anytime, or delete accounts.',
    crudSummary: {
      add: 'Add Staff (+ Preset)',
      view: 'Eye & Export CSV',
      edit: 'Manage Privileges',
      del: 'Trash (Delete)',
    },
  },
  '/settings': {
    moduleId: 'clinic-settings-plans',
    selectors: ['[data-tour="clinic-settings-header"]'],
    badge: 'Settings',
    title: 'Manage Clinic Info & Subscription',
    description:
      'Update clinic profile, SMS/WhatsApp notifications, doctor working hours, and subscription plans here.',
    crudSummary: {
      add: 'Upgrade Plan',
      view: 'Plan & Invoices',
      edit: 'Save Clinic Info',
      del: 'Cancel Plan',
    },
  },
};

const findVisibleElement = (selectors = []) => {
  for (const sel of selectors) {
    if (!sel) continue;
    const el = document.querySelector(sel);
    if (!el) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      return { el, rect };
    }
  }
  return null;
};

const ActionLegend = ({ summary }) => {
  if (!summary) return null;
  const items = [
    {
      label: 'Add',
      text: summary.add,
      icon: Plus,
      cardCls: 'bg-emerald-50/75 border-emerald-200/75',
      iconCls: 'bg-emerald-600 text-white',
      labelCls: 'text-emerald-700',
    },
    {
      label: 'View',
      text: summary.view,
      icon: Eye,
      cardCls: 'bg-sky-50/75 border-sky-200/75',
      iconCls: 'bg-sky-600 text-white',
      labelCls: 'text-sky-700',
    },
    {
      label: 'Edit',
      text: summary.edit,
      icon: Pencil,
      cardCls: 'bg-amber-50/75 border-amber-200/75',
      iconCls: 'bg-amber-500 text-white',
      labelCls: 'text-amber-700',
    },
    {
      label: 'Delete',
      text: summary.del,
      icon: Trash2,
      cardCls: 'bg-rose-50/75 border-rose-200/75',
      iconCls: 'bg-rose-500 text-white',
      labelCls: 'text-rose-700',
    },
  ];
  return (
    <div className="space-y-1.5">
      <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
        Quick Actions
      </p>
      <div className="grid grid-cols-2 gap-2">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className={`flex items-center gap-2 p-2 rounded-xl border ${item.cardCls}`}
            >
              <span className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 shadow-2xs ${item.iconCls}`}>
                <Icon className="w-3.5 h-3.5 stroke-[2.4]" />
              </span>
              <div className="min-w-0 leading-tight">
                <span className={`block text-[9px] font-black uppercase tracking-wider ${item.labelCls}`}>
                  {item.label}
                </span>
                <span className="block text-[11px] font-bold text-slate-800 truncate">
                  {item.text}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const OnboardingProvider = ({ children, onAddPatient, onAddDoctor }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    currentUser,
    userRole,
    Patients,
    Doctors,
    Appointments,
    Prescriptions,
    dashboardLoading,
  } = useContext(ContextProvider);

  const userKey = currentUser?._id || currentUser?.id || currentUser?.email || userRole || 'default';
  const completedStorageKey = `kydoc_onboarding_completed_${userKey}`;
  const disableAutoSpotlightsKey = `kydoc_disable_auto_spotlights_v2_${userKey}`;
  const dismissedRoutesRef = useRef(new Set());

  const [isWalkthroughOpen, setIsWalkthroughOpen] = useState(false);
  const [isPageHelpOpen, setIsPageHelpOpen] = useState(false);
  const [spotlightRoute, setSpotlightRoute] = useState(null);
  const [spotlightRect, setSpotlightRect] = useState(null);
  const [isChecklistMinimized, setIsChecklistMinimized] = useState(false);
  const [isChecklistVisible, setIsChecklistVisible] = useState(false);

  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState(null);
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(() => {
    try {
      return localStorage.getItem(completedStorageKey) === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      setHasCompletedOnboarding(localStorage.getItem(completedStorageKey) === 'true');
    } catch {
      setHasCompletedOnboarding(false);
    }
  }, [completedStorageKey]);

  const steps = useMemo(() => {
    return LIVE_WALKTHROUGH_STEPS.filter((step) => {
      if (userRole && Array.isArray(step.roles) && !step.roles.includes(userRole)) {
        return false;
      }
      if (step.route && !canAccessRoute(step.route, userRole, currentUser)) {
        return false;
      }
      return true;
    });
  }, [userRole, currentUser]);

  const activeStep = steps[stepIndex] || steps[0] || null;

  const markOnboardingFinished = useCallback(() => {
    try {
      localStorage.removeItem(ONBOARDING_TRIGGER_KEY);
      localStorage.setItem(completedStorageKey, 'true');
    } catch {
      // ignore storage errors
    }
    setHasCompletedOnboarding(true);
  }, [completedStorageKey]);

  const startWalkthrough = useCallback(() => {
    setIsPageHelpOpen(false);
    setSpotlightRoute(null);
    setSpotlightRect(null);
    setStepIndex(0);
    setTargetRect(null);
    setIsWalkthroughOpen(true);
  }, []);

  const stopWalkthrough = useCallback(
    (markDone = true) => {
      setIsWalkthroughOpen(false);
      setTargetRect(null);
      if (markDone) {
        markOnboardingFinished();
      }
    },
    [markOnboardingFinished]
  );

  const openChecklist = useCallback(() => {
    setIsChecklistVisible(true);
    setIsChecklistMinimized(false);
  }, []);

  const hideChecklist = useCallback(() => {
    setIsChecklistVisible(false);
  }, []);

  const resolveRouteKey = useCallback(
    (moduleIdOrRoute) => {
      const currentBase = '/' + (location.pathname.split('/')[1] || '');
      const normalizedCurrent = currentBase === '/' ? '/dashboard' : currentBase;

      if (typeof moduleIdOrRoute === 'string') {
        if (PAGE_SPOTLIGHT_MAP[moduleIdOrRoute]) return moduleIdOrRoute;
        if (
          PAGE_SPOTLIGHT_MAP[normalizedCurrent] &&
          PAGE_SPOTLIGHT_MAP[normalizedCurrent].moduleId === moduleIdOrRoute
        ) {
          return normalizedCurrent;
        }
        const foundEntry = Object.entries(PAGE_SPOTLIGHT_MAP).find(
          ([, cfg]) => cfg.moduleId === moduleIdOrRoute
        );
        if (foundEntry) return foundEntry[0];
        const mod = TUTORIAL_MODULES.find((m) => m.id === moduleIdOrRoute);
        if (mod && PAGE_SPOTLIGHT_MAP[mod.route]) return mod.route;
      }
      return PAGE_SPOTLIGHT_MAP[normalizedCurrent] ? normalizedCurrent : '/dashboard';
    },
    [location.pathname]
  );

  const openPageHelp = useCallback(
    (moduleId = null) => {
      const routeKey = resolveRouteKey(moduleId);
      setIsWalkthroughOpen(false);
      setTargetRect(null);
      setSpotlightRoute(routeKey);
      setIsPageHelpOpen(true);
    },
    [resolveRouteKey]
  );

  const autoOpenPageHelp = useCallback(
    (moduleId) => {
      if (!moduleId || isWalkthroughOpen) return;
      try {
        if (localStorage.getItem(disableAutoSpotlightsKey) === 'true') return;
      } catch {
        // ignore storage errors
      }
      const routeKey = resolveRouteKey(moduleId);
      if (dismissedRoutesRef.current.has(routeKey)) return;
      setSpotlightRoute(routeKey);
      setIsPageHelpOpen(true);
    },
    [disableAutoSpotlightsKey, isWalkthroughOpen, resolveRouteKey]
  );

  const closePageHelp = useCallback(
    (permanent = false) => {
      if (spotlightRoute) {
        dismissedRoutesRef.current.add(spotlightRoute);
      }
      if (permanent === true) {
        try {
          localStorage.setItem(disableAutoSpotlightsKey, 'true');
        } catch {
          // ignore
        }
      }
      setIsPageHelpOpen(false);
      setSpotlightRoute(null);
      setSpotlightRect(null);
    },
    [spotlightRoute, disableAutoSpotlightsKey]
  );

  // Close single-tab spotlight automatically when navigating to a different route
  useEffect(() => {
    if (!isPageHelpOpen || !spotlightRoute) return;
    const base = '/' + (location.pathname.split('/')[1] || '');
    if (base !== spotlightRoute && !(spotlightRoute === '/dashboard' && location.pathname === '/')) {
      setIsPageHelpOpen(false);
      setSpotlightRoute(null);
      setSpotlightRect(null);
    }
  }, [location.pathname, isPageHelpOpen, spotlightRoute]);

  // Navigate to the step's route automatically during full walkthrough
  useEffect(() => {
    if (!isWalkthroughOpen || !activeStep?.route) return;
    if (location.pathname !== activeStep.route) {
      navigate(activeStep.route);
    }
  }, [isWalkthroughOpen, activeStep, location.pathname, navigate]);

  // Track viewport size
  useEffect(() => {
    const handleResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Measure target button for the single-page Button-Anchored Spotlight Pop-Up
  const pageSpotlightCfg = spotlightRoute ? PAGE_SPOTLIGHT_MAP[spotlightRoute] : null;

  useEffect(() => {
    if (!isPageHelpOpen || !pageSpotlightCfg || isWalkthroughOpen) {
      setSpotlightRect(null);
      return;
    }

    let cancelled = false;
    let attempts = 0;
    let boundEl = null;

    const handleTargetClick = () => {
      closePageHelp();
    };

    const measure = () => {
      if (cancelled) return;
      const found = findVisibleElement(pageSpotlightCfg.selectors);
      if (found) {
        const isSmallViewport = window.innerWidth < 640;
        const isOffscreen =
          found.rect.top < (isSmallViewport ? 64 : 0) ||
          found.rect.bottom > window.innerHeight - (isSmallViewport ? 96 : 0);
        if (isOffscreen) {
          found.el.scrollIntoView({
            behavior: 'auto',
            block: isSmallViewport ? 'start' : 'center',
            inline: 'nearest',
          });
        }
        boundEl = found.el;
        boundEl.addEventListener('click', handleTargetClick, { once: true });
        requestAnimationFrame(() => {
          if (!cancelled) {
            const updated = findVisibleElement(pageSpotlightCfg.selectors);
            setSpotlightRect(updated ? updated.rect : found.el.getBoundingClientRect());
          }
        });
        return;
      }
      attempts += 1;
      if (attempts < 20) {
        setTimeout(measure, 120);
      } else {
        setSpotlightRect(null);
      }
    };

    const initialTimer = setTimeout(measure, 80);

    const handleReposition = () => {
      if (!cancelled) {
        const updated = findVisibleElement(pageSpotlightCfg.selectors);
        setSpotlightRect(updated ? updated.rect : null);
      }
    };

    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    return () => {
      cancelled = true;
      clearTimeout(initialTimer);
      if (boundEl) {
        boundEl.removeEventListener('click', handleTargetClick);
      }
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isPageHelpOpen, pageSpotlightCfg, isWalkthroughOpen, closePageHelp]);

  // Measure target element for the full-app walkthrough
  useEffect(() => {
    if (!isWalkthroughOpen || !activeStep) {
      setTargetRect(null);
      return;
    }

    if (!activeStep.targetSelector) {
      setTargetRect(null);
      return;
    }

    let cancelled = false;
    let attempts = 0;

    const measure = () => {
      if (cancelled) return;
      const found = findVisibleElement([activeStep.targetSelector]);
      if (found) {
        const isSmallViewport = window.innerWidth < 640;
        const isOffscreen =
          found.rect.top < (isSmallViewport ? 64 : 0) ||
          found.rect.bottom > window.innerHeight - (isSmallViewport ? 96 : 0);
        if (isOffscreen) {
          found.el.scrollIntoView({
            behavior: 'auto',
            block: isSmallViewport ? 'start' : 'center',
            inline: 'nearest',
          });
        }
        requestAnimationFrame(() => {
          if (!cancelled) {
            const updated = findVisibleElement([activeStep.targetSelector]);
            setTargetRect(updated ? updated.rect : found.el.getBoundingClientRect());
          }
        });
        return;
      }
      attempts += 1;
      if (attempts < 20) {
        setTimeout(measure, 120);
      } else {
        setTargetRect(null);
      }
    };

    const initialTimer = setTimeout(measure, 160);

    const handleReposition = () => {
      if (!cancelled) {
        const updated = findVisibleElement([activeStep.targetSelector]);
        setTargetRect(updated ? updated.rect : null);
      }
    };

    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    return () => {
      cancelled = true;
      clearTimeout(initialTimer);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
  }, [isWalkthroughOpen, activeStep, location.pathname]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!isWalkthroughOpen && !isPageHelpOpen) return;
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.key === 'Escape') {
        if (isPageHelpOpen) closePageHelp();
        else if (isWalkthroughOpen) stopWalkthrough(true);
        return;
      }
      if (!isWalkthroughOpen) return;
      if (e.key === 'ArrowRight') {
        if (stepIndex < steps.length - 1) setStepIndex((prev) => prev + 1);
        else stopWalkthrough(true);
      } else if (e.key === 'ArrowLeft') {
        setStepIndex((prev) => Math.max(prev - 1, 0));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isWalkthroughOpen, isPageHelpOpen, stepIndex, steps.length, stopWalkthrough, closePageHelp]);

  const handleNext = () => {
    if (stepIndex < steps.length - 1) {
      setStepIndex((prev) => prev + 1);
    } else {
      stopWalkthrough(true);
      navigate('/dashboard');
    }
  };

  const handleBack = () => {
    setStepIndex((prev) => Math.max(prev - 1, 0));
  };

  // Real-time Clinic Setup Checklist Tasks
  const patientsList = asList(Patients);
  const doctorsList = asList(Doctors);
  const appointmentsList = asList(Appointments);
  const prescriptionsList = asList(Prescriptions);

  // Automatically open Dashboard spotlight ONLY when clinic data is completely empty
  useEffect(() => {
    if (!currentUser || dashboardLoading || isWalkthroughOpen) return;
    if (location.pathname !== '/dashboard' && location.pathname !== '/') return;
    if (patientsList.length > 0 || doctorsList.length > 0 || appointmentsList.length > 0) return;
    if (dismissedRoutesRef.current.has('/dashboard')) return;
    try {
      if (localStorage.getItem(disableAutoSpotlightsKey) === 'true') return;
    } catch {
      // ignore storage errors
    }

    const timer = setTimeout(() => {
      if (dismissedRoutesRef.current.has('/dashboard')) return;
      setSpotlightRoute('/dashboard');
      setIsPageHelpOpen(true);
    }, 400);

    return () => clearTimeout(timer);
  }, [
    currentUser,
    dashboardLoading,
    isWalkthroughOpen,
    location.pathname,
    patientsList.length,
    doctorsList.length,
    appointmentsList.length,
    disableAutoSpotlightsKey,
  ]);

  const setupTasks = useMemo(() => {
    const list = [
      {
        id: 'task-doctor',
        label: 'Add Your First Doctor',
        desc: 'Onboard a dermatologist or specialist',
        done: doctorsList.length > 0,
        actionLabel: 'Add Doctor',
        onAction: () => {
          if (onAddDoctor) onAddDoctor();
          else navigate('/doctors');
        },
        visible: canAccessRoute('/doctors', userRole, currentUser) && userRole !== ROLES.PATIENT,
      },
      {
        id: 'task-patient',
        label: 'Register Your First Patient',
        desc: 'Add a client profile to your clinic directory',
        done: patientsList.length > 0,
        actionLabel: 'Add Patient',
        onAction: () => {
          if (onAddPatient) onAddPatient();
          else navigate('/patients');
        },
        visible: canAccessRoute('/patients', userRole, currentUser) && userRole !== ROLES.PATIENT,
      },
      {
        id: 'task-appointment',
        label: 'Book First Appointment',
        desc: 'Schedule a consultation or follow-up',
        done: appointmentsList.length > 0,
        actionLabel: 'Book Visit',
        onAction: () => navigate('/appointments'),
        visible: canAccessRoute('/appointments', userRole, currentUser),
      },
      {
        id: 'task-rx',
        label: 'Issue First Prescription',
        desc: 'Create & print a digital skincare Rx',
        done: prescriptionsList.length > 0,
        actionLabel: 'Open Rx',
        onAction: () => navigate('/prescriptions'),
        visible: canAccessRoute('/prescriptions', userRole, currentUser) && userRole !== ROLES.PATIENT,
      },
      {
        id: 'task-settings',
        label: 'Verify Clinic Profile & Settings',
        desc: 'Confirm clinic name, phone & alerts',
        done: Boolean(currentUser?.clinicName),
        actionLabel: 'Settings',
        onAction: () => navigate('/settings'),
        visible: userRole === ROLES.ADMIN,
      },
    ];
    return list.filter((t) => t.visible);
  }, [
    doctorsList.length,
    patientsList.length,
    appointmentsList.length,
    prescriptionsList.length,
    currentUser,
    userRole,
    onAddDoctor,
    onAddPatient,
    navigate,
  ]);

  const completedTaskCount = setupTasks.filter((t) => t.done).length;
  const setupPercent = setupTasks.length > 0 ? Math.round((completedTaskCount / setupTasks.length) * 100) : 0;

  // Smart positioning helper for anchored popover cards
  const getAnchoredStyle = useCallback(
    (rect, placement = 'bottom', cardWidth = 380, estimatedHeight = 290) => {
      const isMobile = viewport.width < 640;
      if (isMobile) {
        const bottomNavClearance = 82;
        const rectVisibleOnMobile =
          rect &&
          rect.bottom > 0 &&
          rect.top < viewport.height &&
          rect.right > 0 &&
          rect.left < viewport.width;

        if (rectVisibleOnMobile && placement !== 'center') {
          const gap = 14;
          const spaceBelow = viewport.height - bottomNavClearance - (rect.bottom + gap);
          const spaceAbove = rect.top - gap - 14;

          if (spaceBelow >= spaceAbove) {
            const top = Math.max(14, Math.round(rect.bottom + gap));
            return {
              position: 'fixed',
              top,
              left: 10,
              right: 10,
              maxWidth: 'calc(100vw - 20px)',
              maxHeight: `${Math.max(200, viewport.height - top - bottomNavClearance)}px`,
            };
          }

          const bottom = Math.max(bottomNavClearance, Math.round(viewport.height - rect.top + gap));
          return {
            position: 'fixed',
            bottom,
            left: 10,
            right: 10,
            maxWidth: 'calc(100vw - 20px)',
            maxHeight: `${Math.max(200, viewport.height - bottom - 14)}px`,
          };
        }

        return {
          position: 'fixed',
          bottom: 'calc(5rem + env(safe-area-inset-bottom))',
          left: 10,
          right: 10,
          maxWidth: 'calc(100vw - 20px)',
          maxHeight: '72dvh',
        };
      }

      const margin = 16;

      const rectVisibleInViewport =
        rect &&
        rect.bottom > 0 &&
        rect.top < viewport.height &&
        rect.right > 0 &&
        rect.left < viewport.width;

      if (!rectVisibleInViewport || placement === 'center') {
        return {
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: cardWidth,
          maxWidth: 'calc(100vw - 32px)',
        };
      }

      if (placement === 'right') {
        const left = Math.max(margin, Math.min(rect.right + 18, viewport.width - cardWidth - margin));
        const top = Math.max(
          margin,
          Math.min(rect.top + 40, viewport.height - estimatedHeight - margin)
        );
        return { position: 'fixed', top, left, width: cardWidth };
      }

      const spaceBelow = viewport.height - rect.bottom;
      const preferTop = spaceBelow < estimatedHeight + 24 && rect.top > estimatedHeight + 24;
      const top = preferTop
        ? Math.max(margin, rect.top - estimatedHeight - 16)
        : Math.max(margin, Math.min(rect.bottom + 16, viewport.height - estimatedHeight - margin));

      const idealLeft = rect.left + rect.width / 2 - cardWidth / 2;
      const left = Math.max(margin, Math.min(idealLeft, viewport.width - cardWidth - margin));

      return { position: 'fixed', top, left, width: cardWidth };
    },
    [viewport]
  );

  const walkthroughCardStyle = useMemo(
    () => getAnchoredStyle(targetRect, activeStep?.placement || 'bottom', 410, 390),
    [getAnchoredStyle, targetRect, activeStep]
  );

  const pageSpotlightCardStyle = useMemo(
    () => getAnchoredStyle(spotlightRect, 'bottom', 400, 360),
    [getAnchoredStyle, spotlightRect]
  );

  const isSpotlightRectOnScreen = Boolean(
    spotlightRect &&
      spotlightRect.width > 0 &&
      spotlightRect.height > 0 &&
      spotlightRect.bottom > 0 &&
      spotlightRect.top < viewport.height
  );

  const progressPercent = steps.length > 0 ? Math.round(((stepIndex + 1) / steps.length) * 100) : 0;
  const padding = 8;

  return (
    <OnboardingContext.Provider
      value={{
        isWalkthroughOpen,
        hasCompletedOnboarding,
        isChecklistVisible,
        isPageHelpOpen,
        startWalkthrough,
        stopWalkthrough,
        openChecklist,
        hideChecklist,
        openPageHelp,
        autoOpenPageHelp,
        closePageHelp,
      }}
    >
      {children}

      {/* ===================================================================== */}
      {/* 1. BUTTON-ANCHORED PAGE SPOTLIGHT POP-UP (Pops right on Add Patient,  */}
      {/*    Add Doctor, Book Appointment, New Prescription, Add Staff, etc.)   */}
      {/* ===================================================================== */}
      {isPageHelpOpen && !isWalkthroughOpen && pageSpotlightCfg && (
        <div className="fixed inset-0 z-[9990] pointer-events-none">
          {isSpotlightRectOnScreen ? (
            <div
              className="fixed rounded-2xl border-2 border-cyan-400 ring-4 ring-cyan-400/25 shadow-[0_0_0_9999px_rgba(2,6,23,0.72)] transition-all duration-300 ease-out pointer-events-none"
              style={{
                top: Math.max(0, spotlightRect.top - padding),
                left: Math.max(0, spotlightRect.left - padding),
                width: spotlightRect.width + padding * 2,
                height: spotlightRect.height + padding * 2,
              }}
            >
              <span className="absolute -inset-1.5 rounded-2xl border-2 border-cyan-400/60 animate-pulse pointer-events-none" />
            </div>
          ) : (
            <div
              className="fixed inset-0 bg-slate-950/70 backdrop-blur-[2px] pointer-events-auto"
              onClick={() => closePageHelp(false)}
            />
          )}

          <div
            style={pageSpotlightCardStyle}
            className="pointer-events-auto bg-white/95 backdrop-blur-xl rounded-[24px] border border-slate-200/90 ring-1 ring-slate-900/5 shadow-[0_24px_60px_-15px_rgba(2,6,23,0.42)] flex flex-col animate-[fadeIn_0.2s_ease-out]"
          >
            {/* Top gradient hairline */}
            <div className="h-1 w-full rounded-t-[24px] bg-gradient-to-r from-cyan-500 via-teal-400 to-emerald-400" />

            {/* Pointer arrow pointing up to the highlighted button */}
            {isSpotlightRectOnScreen && typeof pageSpotlightCardStyle.top === 'number' && pageSpotlightCardStyle.top > spotlightRect.bottom && (
              <span
                className="w-3.5 h-3.5 bg-cyan-50 border-l border-t border-slate-200/90 rotate-45 absolute -top-1.5 pointer-events-none"
                style={{
                  left: Math.min(
                    Math.max(
                      24,
                      spotlightRect.left + spotlightRect.width / 2 - (pageSpotlightCardStyle.left || 10) - 7
                    ),
                    (viewport.width < 640 ? viewport.width - 20 : pageSpotlightCardStyle.width || 400) - 32
                  ),
                }}
              />
            )}

            {/* Header */}
            <div className="px-4 sm:px-5 pt-4 pb-3.5 bg-gradient-to-b from-cyan-50/75 via-white to-white border-b border-slate-100 flex items-start justify-between gap-3 shrink-0">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-cyan-600 to-teal-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-cyan-600/25 ring-4 ring-cyan-50">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-50 text-cyan-700 border border-cyan-200/80">
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse" />
                    {pageSpotlightCfg.badge}
                  </span>
                  <h3 className="text-[15px] sm:text-base font-black text-slate-900 tracking-tight mt-1.5 leading-snug">
                    {pageSpotlightCfg.title}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => closePageHelp(false)}
                className="w-8 h-8 rounded-full bg-slate-100/90 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                title="Close (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto overscroll-contain flex-1 min-h-0">
              <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed font-medium">
                {pageSpotlightCfg.description}
              </p>
              <ActionLegend summary={pageSpotlightCfg.crudSummary} />
            </div>

            {/* Footer */}
            <div className="px-4 sm:px-5 py-3 rounded-b-[24px] bg-slate-50/90 border-t border-slate-100 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => closePageHelp(true)}
                  className="text-xs font-semibold text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                >
                  Don&apos;t show tips
                </button>
                <span className="text-slate-300 text-xs">•</span>
                <button
                  type="button"
                  onClick={startWalkthrough}
                  className="text-xs font-bold text-cyan-700 hover:text-cyan-800 transition-colors cursor-pointer"
                >
                  Full Tour
                </button>
              </div>

              <button
                type="button"
                onClick={() => closePageHelp(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-700 hover:to-teal-700 text-white text-xs font-extrabold shadow-md shadow-cyan-600/25 cursor-pointer active:scale-95 transition-all"
              >
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Got it</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 2. OPT-IN FLOATING CLINIC SETUP CHECKLIST                             */}
      {/* ===================================================================== */}
      {isChecklistVisible && !isWalkthroughOpen && setupTasks.length > 0 && (
        <div className="fixed right-3 sm:right-5 bottom-20 md:bottom-5 z-[9900] max-w-[calc(100vw-24px)]">
          {isChecklistMinimized ? (
            <button
              type="button"
              onClick={() => setIsChecklistMinimized(false)}
              className="group flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white shadow-xl shadow-slate-950/25 border border-slate-700/80 transition-all cursor-pointer active:scale-95"
              title="Open Getting Started Checklist"
            >
              <div className="w-7 h-7 rounded-xl bg-gradient-to-tr from-cyan-500 to-teal-400 flex items-center justify-center text-slate-950 font-black text-xs shrink-0">
                <ListChecks className="w-4 h-4" />
              </div>
              <div className="text-left">
                <span className="text-xs font-black tracking-tight block leading-none">
                  Setup Guide
                </span>
                <span className="text-[10px] font-bold text-cyan-300 mt-0.5 block">
                  {completedTaskCount}/{setupTasks.length} completed ({setupPercent}%)
                </span>
              </div>
              <ChevronUp className="w-4 h-4 text-slate-400 group-hover:text-white ml-1" />
            </button>
          ) : (
            <div className="w-80 sm:w-96 bg-white rounded-3xl border border-slate-200/95 shadow-2xl overflow-hidden animate-[fadeIn_0.2s_ease-out]">
              <div className="p-4 bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950 text-white">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-cyan-500 to-teal-400 text-slate-950 flex items-center justify-center shrink-0">
                      <ListChecks className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-black tracking-tight">
                        Clinic Setup Checklist
                      </h4>
                      <p className="text-[10px] font-semibold text-cyan-200">
                        {completedTaskCount} of {setupTasks.length} milestones complete
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setIsChecklistMinimized(true)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                      title="Minimize"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={hideChecklist}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                      title="Close Checklist"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 via-teal-400 to-emerald-400 transition-all duration-500"
                    style={{ width: `${setupPercent}%` }}
                  />
                </div>
              </div>

              <div className="p-3 space-y-1.5 max-h-72 overflow-y-auto bg-slate-50/60">
                {setupTasks.map((task) => (
                  <div
                    key={task.id}
                    className={`flex items-center justify-between gap-2.5 p-2.5 rounded-2xl border transition-all ${
                      task.done
                        ? 'bg-emerald-50/60 border-emerald-200/80'
                        : 'bg-white border-slate-200/90 hover:border-cyan-300'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                          task.done
                            ? 'bg-emerald-600 text-white'
                            : 'border-2 border-slate-300 bg-white'
                        }`}
                      >
                        {task.done && <Check className="w-3 h-3" />}
                      </div>
                      <div className="min-w-0">
                        <p
                          className={`text-xs font-extrabold truncate ${
                            task.done ? 'text-emerald-900 line-through decoration-emerald-400' : 'text-slate-900'
                          }`}
                        >
                          {task.label}
                        </p>
                        <p className="text-[10px] text-slate-500 truncate">{task.desc}</p>
                      </div>
                    </div>

                    {!task.done && (
                      <button
                        type="button"
                        onClick={task.onAction}
                        className="px-2.5 py-1 rounded-lg bg-cyan-50 hover:bg-cyan-600 text-cyan-700 hover:text-white border border-cyan-200 hover:border-cyan-600 text-[10px] font-black whitespace-nowrap transition-colors cursor-pointer shrink-0"
                      >
                        {task.actionLabel}
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="px-3.5 py-2.5 bg-white border-t border-slate-200/80 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => openPageHelp()}
                  className="text-[11px] font-bold text-slate-600 hover:text-cyan-700 flex items-center gap-1 cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  <span>Help on this page</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/tutorial')}
                  className="text-[11px] font-extrabold text-cyan-700 hover:text-cyan-800 flex items-center gap-1 cursor-pointer"
                >
                  <span>Full Tutorial</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* 3. FULL-SOFTWARE GUIDED SPOTLIGHT TOUR                                */}
      {/* ===================================================================== */}
      {isWalkthroughOpen && activeStep && (
        <div className="fixed inset-0 z-[9990] pointer-events-none">
          {targetRect ? (
            <div
              className="fixed rounded-2xl border-2 border-cyan-400 ring-4 ring-cyan-400/25 shadow-[0_0_0_9999px_rgba(2,6,23,0.75)] transition-all duration-300 ease-out pointer-events-none"
              style={{
                top: Math.max(0, targetRect.top - padding),
                left: Math.max(0, targetRect.left - padding),
                width: targetRect.width + padding * 2,
                height: targetRect.height + padding * 2,
              }}
            >
              <span className="absolute -inset-1.5 rounded-2xl border-2 border-cyan-400/60 animate-pulse pointer-events-none" />
            </div>
          ) : (
            <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-[2px] pointer-events-auto" />
          )}

          <div
            style={walkthroughCardStyle}
            className="pointer-events-auto bg-white/95 backdrop-blur-xl rounded-[24px] border border-slate-200/90 ring-1 ring-slate-900/5 shadow-[0_24px_60px_-15px_rgba(2,6,23,0.45)] overflow-hidden flex flex-col animate-[fadeIn_0.2s_ease-out]"
          >
            <div className="h-1.5 w-full bg-slate-100 shrink-0">
              <div
                className="h-full bg-gradient-to-r from-cyan-500 via-teal-400 to-emerald-400 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="px-4 sm:px-5 pt-4 pb-3.5 bg-gradient-to-b from-cyan-50/75 via-white to-white border-b border-slate-100 flex items-start justify-between gap-3 shrink-0">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-cyan-600 to-teal-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-cyan-600/25 ring-4 ring-cyan-50">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-50 text-cyan-700 border border-cyan-200/80">
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse" />
                      {activeStep.badge}
                    </span>
                    <span className="text-[11px] font-bold text-slate-400">
                      Step {stepIndex + 1} of {steps.length}
                    </span>
                  </div>
                  <h3 className="text-[15px] sm:text-base font-black text-slate-900 tracking-tight mt-1.5 leading-snug">
                    {activeStep.title}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => stopWalkthrough(true)}
                className="w-8 h-8 rounded-full bg-slate-100/90 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                title="Skip Tour (Esc)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-3.5 overflow-y-auto overscroll-contain flex-1 min-h-0">
              <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed font-medium">
                {activeStep.description}
              </p>

              <ActionLegend summary={activeStep.crudSummary} />
            </div>

            <div className="px-4 sm:px-5 py-3 bg-slate-50/90 border-t border-slate-100 flex items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => stopWalkthrough(true)}
                className="text-xs font-bold text-slate-400 hover:text-slate-700 px-2 py-1.5 rounded-lg hover:bg-slate-200/50 transition-colors cursor-pointer"
              >
                Skip tour
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={stepIndex === 0}
                  onClick={handleBack}
                  className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
                    stepIndex === 0
                      ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 cursor-pointer shadow-2xs'
                  }`}
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>

                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-700 hover:to-teal-700 text-white text-xs font-extrabold shadow-md shadow-cyan-600/25 transition-all cursor-pointer active:scale-95"
                >
                  <span>{stepIndex === steps.length - 1 ? 'Finish Tour' : 'Next'}</span>
                  {stepIndex === steps.length - 1 ? (
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  ) : (
                    <ArrowRight className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </OnboardingContext.Provider>
  );
};
