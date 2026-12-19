import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Award,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Compass,
  ExternalLink,
  Filter,
  GraduationCap,
  HelpCircle,
  LayoutDashboard,
  Lightbulb,
  Lock,
  MessageSquare,
  Pill,
  Play,
  Receipt,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Stethoscope,
  Ticket,
  Users,
  UsersRound,
} from 'lucide-react';
import { ContextProvider } from '../../context/store';
import { canAccessRoute, ROLE_DETAILS } from '../../utils/rbac';
import {
  ROLE_CAPABILITY_SUMMARY,
  TUTORIAL_CATEGORIES,
  TUTORIAL_FAQS,
  TUTORIAL_MODULES,
  WORKFLOW_CHEATSHEET,
} from '../../data/tutorialData';
import { useOnboarding } from '../tutorial/OnboardingWalkthrough';
import { InteractiveCrudSimulator } from '../tutorial/InteractiveCrudSimulator';

const ICON_MAP = {
  LayoutDashboard,
  Ticket,
  Users,
  Stethoscope,
  CalendarDays,
  Activity,
  Pill,
  Receipt,
  MessageSquare,
  UsersRound,
  Settings,
};

const CRUD_BADGE_STYLES = {
  ADD: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  VIEW: 'bg-sky-100 text-sky-800 border-sky-200',
  EDIT: 'bg-amber-100 text-amber-800 border-amber-200',
  DELETE: 'bg-rose-100 text-rose-800 border-rose-200',
};

const ACCENT_STYLES = {
  cyan: {
    iconBg: 'bg-cyan-50 text-cyan-700 border-cyan-200/80',
    activeRing: 'border-cyan-500 bg-cyan-50/50 shadow-md shadow-cyan-500/10',
    pill: 'bg-cyan-100 text-cyan-800 border-cyan-200',
  },
  amber: {
    iconBg: 'bg-amber-50 text-amber-700 border-amber-200/80',
    activeRing: 'border-amber-500 bg-amber-50/40 shadow-md shadow-amber-500/10',
    pill: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  sky: {
    iconBg: 'bg-sky-50 text-sky-700 border-sky-200/80',
    activeRing: 'border-sky-500 bg-sky-50/40 shadow-md shadow-sky-500/10',
    pill: 'bg-sky-100 text-sky-800 border-sky-200',
  },
  indigo: {
    iconBg: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
    activeRing: 'border-indigo-500 bg-indigo-50/40 shadow-md shadow-indigo-500/10',
    pill: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  },
  teal: {
    iconBg: 'bg-teal-50 text-teal-700 border-teal-200/80',
    activeRing: 'border-teal-500 bg-teal-50/40 shadow-md shadow-teal-500/10',
    pill: 'bg-teal-100 text-teal-800 border-teal-200',
  },
  purple: {
    iconBg: 'bg-purple-50 text-purple-700 border-purple-200/80',
    activeRing: 'border-purple-500 bg-purple-50/40 shadow-md shadow-purple-500/10',
    pill: 'bg-purple-100 text-purple-800 border-purple-200',
  },
  emerald: {
    iconBg: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    activeRing: 'border-emerald-500 bg-emerald-50/40 shadow-md shadow-emerald-500/10',
    pill: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  rose: {
    iconBg: 'bg-rose-50 text-rose-700 border-rose-200/80',
    activeRing: 'border-rose-500 bg-rose-50/40 shadow-md shadow-rose-500/10',
    pill: 'bg-rose-100 text-rose-800 border-rose-200',
  },
  violet: {
    iconBg: 'bg-violet-50 text-violet-700 border-violet-200/80',
    activeRing: 'border-violet-500 bg-violet-50/40 shadow-md shadow-violet-500/10',
    pill: 'bg-violet-100 text-violet-800 border-violet-200',
  },
  slate: {
    iconBg: 'bg-slate-100 text-slate-700 border-slate-200/80',
    activeRing: 'border-slate-500 bg-slate-50/80 shadow-md shadow-slate-500/10',
    pill: 'bg-slate-100 text-slate-800 border-slate-200',
  },
};

const ROLE_CARD_STYLES = {
  violet: 'border-violet-200/80 bg-violet-50/40 text-violet-900',
  emerald: 'border-emerald-200/80 bg-emerald-50/40 text-emerald-900',
  sky: 'border-sky-200/80 bg-sky-50/40 text-sky-900',
  cyan: 'border-cyan-200/80 bg-cyan-50/40 text-cyan-900',
};

const loadTutorialProgress = (storageKey) => {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return { completedSteps: [], tourCompleted: false };
    const parsed = JSON.parse(raw);
    return {
      completedSteps: Array.isArray(parsed?.completedSteps) ? parsed.completedSteps : [],
      tourCompleted: Boolean(parsed?.tourCompleted),
    };
  } catch {
    return { completedSteps: [], tourCompleted: false };
  }
};

export const SoftwareTutorial = () => {
  const navigate = useNavigate();
  const { currentUser, userRole } = useContext(ContextProvider);
  const { startWalkthrough, openChecklist } = useOnboarding();

  const userKey = currentUser?._id || currentUser?.id || currentUser?.email || userRole || 'default';
  const storageKey = `kydoc_tutorial_progress_${userKey}`;

  const [progress, setProgress] = useState(() => loadTutorialProgress(storageKey));
  const [activeTab, setActiveTab] = useState('lessons'); // 'lessons' | 'cheatsheet'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [onlyMyRole, setOnlyMyRole] = useState(true);
  const [selectedModuleId, setSelectedModuleId] = useState(TUTORIAL_MODULES[0].id);
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const detailRef = useRef(null);

  // Sync progress if user switches account in same browser
  useEffect(() => {
    setProgress(loadTutorialProgress(storageKey));
  }, [storageKey]);

  const persistProgress = (nextProgress) => {
    setProgress(nextProgress);
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextProgress));
    } catch {
      // ignore storage quota errors
    }
  };

  const completedSet = useMemo(() => new Set(progress.completedSteps), [progress.completedSteps]);

  const roleRelevantModules = useMemo(() => {
    return TUTORIAL_MODULES.filter((mod) => !userRole || mod.roles.includes(userRole));
  }, [userRole]);

  const filteredModules = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return TUTORIAL_MODULES.filter((mod) => {
      if (onlyMyRole && userRole && !mod.roles.includes(userRole)) return false;
      if (selectedCategory !== 'ALL' && mod.category !== selectedCategory) return false;
      if (!query) return true;
      const haystack = [
        mod.title,
        mod.subtitle,
        mod.summary,
        ...mod.steps.map((s) => `${s.title} ${s.instruction} ${s.uiPath} ${s.tip}`),
        ...mod.proTips,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [onlyMyRole, userRole, selectedCategory, searchQuery]);

  // Ensure selectedModuleId always points to an available module when filters change
  useEffect(() => {
    if (filteredModules.length > 0 && !filteredModules.some((m) => m.id === selectedModuleId)) {
      setSelectedModuleId(filteredModules[0].id);
    }
  }, [filteredModules, selectedModuleId]);

  const activeModule = useMemo(() => {
    return (
      filteredModules.find((m) => m.id === selectedModuleId) ||
      filteredModules[0] ||
      TUTORIAL_MODULES[0]
    );
  }, [filteredModules, selectedModuleId]);

  const activeModuleIndex = filteredModules.findIndex((m) => m.id === activeModule?.id);
  const nextModule =
    activeModuleIndex >= 0 && activeModuleIndex < filteredModules.length - 1
      ? filteredModules[activeModuleIndex + 1]
      : null;

  const isModuleCompleted = (mod) =>
    mod.steps.length > 0 && mod.steps.every((step) => completedSet.has(step.id));

  const getModuleStepStats = (mod) => {
    const done = mod.steps.filter((s) => completedSet.has(s.id)).length;
    return { done, total: mod.steps.length };
  };

  // Overall progress is calculated against modules relevant to the user's role
  const overallStats = useMemo(() => {
    const targetList = roleRelevantModules.length > 0 ? roleRelevantModules : TUTORIAL_MODULES;
    const totalSteps = targetList.reduce((acc, m) => acc + m.steps.length, 0);
    const doneSteps = targetList.reduce(
      (acc, m) => acc + m.steps.filter((s) => completedSet.has(s.id)).length,
      0
    );
    const completedModules = targetList.filter((m) =>
      m.steps.every((s) => completedSet.has(s.id))
    ).length;
    const percent = totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 100) : 0;
    return {
      totalModules: targetList.length,
      completedModules,
      totalSteps,
      doneSteps,
      percent,
    };
  }, [roleRelevantModules, completedSet]);

  const toggleStep = (stepId) => {
    const next = new Set(completedSet);
    if (next.has(stepId)) next.delete(stepId);
    else next.add(stepId);
    persistProgress({ ...progress, completedSteps: Array.from(next) });
  };

  const toggleModuleComplete = (mod) => {
    const next = new Set(completedSet);
    const allDone = isModuleCompleted(mod);
    mod.steps.forEach((step) => {
      if (allDone) next.delete(step.id);
      else next.add(step.id);
    });
    persistProgress({ ...progress, completedSteps: Array.from(next) });
  };

  const handleResetProgress = () => {
    persistProgress({ completedSteps: [], tourCompleted: false });
  };

  const roleMeta = ROLE_DETAILS[userRole] || {
    label: userRole || 'Clinic Member',
    badgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  };

  const ActiveIcon = ICON_MAP[activeModule?.iconName] || BookOpen;
  const activeAccent = ACCENT_STYLES[activeModule?.accent] || ACCENT_STYLES.cyan;
  const canOpenPrimaryRoute =
    activeModule?.route && canAccessRoute(activeModule.route, userRole, currentUser);
  const canOpenSecondaryRoute =
    activeModule?.secondaryRoute && canAccessRoute(activeModule.secondaryRoute, userRole, currentUser);

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-7 pb-24 sm:pb-8 space-y-5 sm:space-y-6">
      {/* ===================================================================== */}
      {/* HERO HEADER & OVERALL TRAINING PROGRESS                               */}
      {/* ===================================================================== */}
      <section className="relative overflow-hidden rounded-[26px] sm:rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-cyan-950 text-white p-5 sm:p-7 lg:p-8 shadow-xl shadow-slate-950/15 border border-slate-800/90 ring-1 ring-white/10">
        {/* Decorative ambient glow */}
        <div className="absolute -top-24 -right-16 w-72 h-72 rounded-full bg-cyan-500/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-10 w-64 h-64 rounded-full bg-teal-500/15 blur-3xl pointer-events-none" />
        <div
          className="absolute inset-0 opacity-[0.04] pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5 sm:gap-7">
          <div className="space-y-3.5 max-w-2xl">
            {/* Compact inline pill row */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] sm:text-[11px] font-black uppercase tracking-wider bg-cyan-500/15 text-cyan-200 border border-cyan-400/30 backdrop-blur-xs">
                <GraduationCap className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                Learning Hub
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] sm:text-[11px] font-bold bg-white/10 text-slate-200 border border-white/10">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                {roleMeta.label} Track
              </span>
              {progress.tourCompleted && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] sm:text-[11px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Tour Completed
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-black tracking-tight leading-[1.15] text-white">
                Master Your Clinic in Minutes
              </h1>
              <p className="text-xs sm:text-sm text-slate-300/95 leading-relaxed max-w-xl font-medium">
                Guided walkthroughs, safe practice tools, and daily playbooks for patients, OPD queue tokens, skin charts, prescriptions, and billing.
              </p>
            </div>

            {/* Clean responsive CTA bar */}
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={startWalkthrough}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 sm:py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 via-teal-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 text-slate-950 font-black text-xs sm:text-[13px] shadow-lg shadow-cyan-500/25 transition-all cursor-pointer active:scale-[0.98]"
              >
                <Play className="w-3.5 h-3.5 fill-current shrink-0" />
                <span>Start Whole-App Tour</span>
              </button>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={openChecklist}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs border border-white/15 backdrop-blur-xs transition-all cursor-pointer active:scale-[0.98]"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  <span>Setup Checklist</span>
                </button>

                {overallStats.doneSteps > 0 && (
                  <button
                    type="button"
                    onClick={handleResetProgress}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold transition-colors cursor-pointer"
                    title="Reset tutorial progress"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Elevated Training Progress Card */}
          <div className="w-full lg:w-[340px] bg-white/[0.07] backdrop-blur-xl border border-white/15 rounded-2xl p-4 sm:p-5 space-y-3.5 shrink-0 shadow-inner">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-cyan-300">
                  Training Progress
                </p>
                <div className="flex items-baseline gap-1.5 mt-0.5">
                  <span className="text-3xl font-black tracking-tight text-white">
                    {overallStats.percent}%
                  </span>
                  <span className="text-xs font-bold text-slate-300">Complete</span>
                </div>
              </div>
              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center border shrink-0 shadow-sm ${
                overallStats.percent === 100
                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                  : 'bg-cyan-500/20 border-cyan-400/35 text-cyan-200'
              }`}>
                <Award className="w-5 h-5" />
              </div>
            </div>

            <div className="w-full h-2.5 bg-slate-900/90 rounded-full overflow-hidden border border-white/10 p-0.5">
              <div
                className="h-full bg-gradient-to-r from-cyan-400 via-teal-400 to-emerald-400 rounded-full transition-all duration-500"
                style={{ width: `${overallStats.percent}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <div className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
                <span className="text-[10px] font-semibold text-slate-300">Modules</span>
                <span className="text-xs font-black text-white">
                  {overallStats.completedModules}/{overallStats.totalModules}
                </span>
              </div>
              <div className="px-3 py-2 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between">
                <span className="text-[10px] font-semibold text-slate-300">Steps</span>
                <span className="text-xs font-black text-white">
                  {overallStats.doneSteps}/{overallStats.totalSteps}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* VIEW MODE SWITCHER TABS                                               */}
      {/* ===================================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="w-full sm:w-auto grid grid-cols-3 sm:inline-flex p-1 rounded-2xl bg-white border border-slate-200/90 shadow-xs gap-1">
          <button
            type="button"
            onClick={() => setActiveTab('lessons')}
            className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'lessons'
                ? 'bg-gradient-to-r from-cyan-600 to-teal-600 text-white shadow-sm shadow-cyan-600/20'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">Guides</span>
            <span className="hidden sm:inline">Step-by-Step Guides</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
              activeTab === 'lessons' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
            }`}>
              {filteredModules.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('sandbox')}
            className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'sandbox'
                ? 'bg-gradient-to-r from-cyan-600 to-teal-600 text-white shadow-sm shadow-cyan-600/20'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Play className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">Practice</span>
            <span className="hidden sm:inline">Try It Safely</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('cheatsheet')}
            className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2.5 sm:px-4 py-2.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-extrabold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'cheatsheet'
                ? 'bg-gradient-to-r from-cyan-600 to-teal-600 text-white shadow-sm shadow-cyan-600/20'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Compass className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">Workflows</span>
            <span className="hidden sm:inline">Daily Workflows &amp; FAQs</span>
          </button>
        </div>

        {activeTab === 'lessons' && (
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setOnlyMyRole((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                onlyMyRole
                  ? 'bg-cyan-50 text-cyan-800 border-cyan-200 shadow-2xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>{onlyMyRole ? `Recommended for ${roleMeta.label}` : 'Showing All Modules'}</span>
            </button>
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: INTERACTIVE LESSONS                                            */}
      {/* ===================================================================== */}
      {activeTab === 'lessons' ? (
        <div className="space-y-4">
          {/* Search & Category Filters */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-3.5 sm:p-4 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search lessons, buttons, or topics (e.g. token, skin chart, invoice)..."
                className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/30 focus:border-cyan-500"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 md:pb-0">
              {TUTORIAL_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer border ${
                    selectedCategory === cat.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {filteredModules.length === 0 ? (
            <div className="bg-white border border-slate-200/90 rounded-3xl p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
                <Search className="w-5 h-5" />
              </div>
              <h3 className="text-base font-black text-slate-900">No matching tutorial modules</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Try clearing your search filter or toggling off the role filter to browse all Kydoc lessons.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('ALL');
                  setOnlyMyRole(false);
                }}
                className="px-4 py-2 rounded-xl bg-cyan-600 text-white text-xs font-extrabold hover:bg-cyan-700 transition-colors cursor-pointer"
              >
                Show All Lessons
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Mobile Quick Lesson Jump Bar */}
              <div className="lg:hidden -mx-1 px-1 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {filteredModules.map((mod, idx) => {
                  const Icon = ICON_MAP[mod.iconName] || BookOpen;
                  const isActive = activeModule?.id === mod.id;
                  const done = isModuleCompleted(mod);
                  return (
                    <button
                      key={`mob-${mod.id}`}
                      type="button"
                      onClick={() => setSelectedModuleId(mod.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                        isActive
                          ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                          : done
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-white text-slate-700 border-slate-200'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{idx + 1}. {mod.title.split(' ')[0]}</span>
                      {done && <Check className="w-3 h-3 text-emerald-500" />}
                    </button>
                  );
                })}
              </div>

              {/* LEFT: Desktop Module Curriculum List */}
              <div className="hidden lg:block lg:col-span-5 space-y-2.5">
                {filteredModules.map((mod, idx) => {
                  const Icon = ICON_MAP[mod.iconName] || BookOpen;
                  const accent = ACCENT_STYLES[mod.accent] || ACCENT_STYLES.cyan;
                  const isActive = activeModule?.id === mod.id;
                  const done = isModuleCompleted(mod);
                  const stats = getModuleStepStats(mod);

                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => {
                        setSelectedModuleId(mod.id);
                        if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                          setTimeout(() => detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
                        }
                      }}
                      className={`w-full text-left p-4 rounded-2xl border transition-all duration-200 cursor-pointer group ${
                        isActive
                          ? `${accent.activeRing}`
                          : 'bg-white border-slate-200/90 hover:border-cyan-300 hover:shadow-xs'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${accent.iconBg}`}>
                          <Icon className="w-5 h-5" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                              Lesson {idx + 1} &bull; {mod.duration}
                            </span>
                            {done ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-700 border border-emerald-200">
                                <Check className="w-3 h-3" />
                                Done
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold text-slate-500">
                                {stats.done}/{stats.total} steps
                              </span>
                            )}
                          </div>

                          <h3 className="text-sm font-black text-slate-900 mt-0.5 group-hover:text-cyan-700 transition-colors">
                            {mod.title}
                          </h3>
                          <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                            {mod.subtitle}
                          </p>
                        </div>

                        <ChevronRight
                          className={`w-4 h-4 shrink-0 mt-1 transition-transform ${
                            isActive ? 'text-cyan-600 translate-x-0.5' : 'text-slate-300 group-hover:text-cyan-500'
                          }`}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* RIGHT: Active Lesson Detail & Interactive Checklist */}
              {activeModule && (
                <div ref={detailRef} className="lg:col-span-7 bg-white border border-slate-200/90 rounded-3xl shadow-sm overflow-hidden scroll-mt-4">
                  {/* Lesson Header */}
                  <div className="p-5 sm:p-6 border-b border-slate-100 bg-gradient-to-br from-slate-50 via-white to-cyan-50/40 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                      <div className="flex items-start gap-3.5">
                        <div className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${activeAccent.iconBg}`}>
                          <ActiveIcon className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${activeAccent.pill}`}>
                              {TUTORIAL_CATEGORIES.find((c) => c.id === activeModule.category)?.label || 'Lesson'}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500">
                              <Clock className="w-3.5 h-3.5" />
                              {activeModule.duration}
                            </span>
                          </div>
                          <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight mt-1">
                            {activeModule.title}
                          </h2>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap shrink-0">
                        {canOpenPrimaryRoute ? (
                          <button
                            type="button"
                            onClick={() => navigate(activeModule.route)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-700 hover:to-teal-700 text-white text-xs font-extrabold shadow-sm shadow-cyan-600/20 transition-all cursor-pointer"
                          >
                            <span>{activeModule.routeLabel}</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 text-slate-500 border border-slate-200 text-xs font-bold">
                            <Lock className="w-3.5 h-3.5" />
                            <span>Restricted for your role</span>
                          </span>
                        )}

                        {canOpenSecondaryRoute && (
                          <button
                            type="button"
                            onClick={() => navigate(activeModule.secondaryRoute)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold transition-colors cursor-pointer"
                          >
                            <span>{activeModule.secondaryRouteLabel}</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {activeModule.summary}
                    </p>
                  </div>

                  {/* Interactive Step-by-Step Guide */}
                  <div className="p-5 sm:p-6 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-black text-slate-900">
                        Step-by-Step Walkthrough
                      </h3>
                      <span className="text-[11px] font-bold text-slate-500">
                        Click steps to mark complete
                      </span>
                    </div>

                    <div className="space-y-3">
                      {activeModule.steps.map((step, sIdx) => {
                        const checked = completedSet.has(step.id);
                        return (
                          <div
                            key={step.id}
                            onClick={() => toggleStep(step.id)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                toggleStep(step.id);
                              }
                            }}
                            className={`rounded-2xl border p-4 transition-all cursor-pointer ${
                              checked
                                ? 'bg-emerald-50/50 border-emerald-200/90'
                                : 'bg-slate-50/70 border-slate-200/90 hover:border-cyan-300 hover:bg-white'
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <div
                                className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 mt-0.5 border transition-colors ${
                                  checked
                                    ? 'bg-emerald-600 border-emerald-600 text-white'
                                    : 'bg-white border-slate-300 text-slate-500 font-black text-xs'
                                }`}
                              >
                                {checked ? <Check className="w-3.5 h-3.5" /> : sIdx + 1}
                              </div>

                              <div className="flex-1 min-w-0 space-y-1.5">
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <h4
                                    className={`text-sm font-extrabold ${
                                      checked ? 'text-emerald-950 line-through decoration-emerald-400/70' : 'text-slate-900'
                                    }`}
                                  >
                                    {step.title}
                                  </h4>
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-bold text-slate-600">
                                    {step.uiPath}
                                  </span>
                                </div>

                                <p className="text-xs text-slate-600 leading-relaxed">
                                  {step.instruction}
                                </p>

                                {step.tip && (
                                  <div className="flex items-start gap-1.5 pt-1 text-[11px] font-semibold text-cyan-800">
                                    <Lightbulb className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                                    <span>Tip: {step.tip}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Pro Tips */}
                    {activeModule.proTips?.length > 0 && (
                      <div className="rounded-2xl bg-cyan-50/60 border border-cyan-200/80 p-4 space-y-1.5">
                        <p className="text-[11px] font-black uppercase tracking-wider text-cyan-800 flex items-center gap-1.5">
                          <Lightbulb className="w-3.5 h-3.5 text-cyan-600" />
                          Clinic Best Practices
                        </p>
                        <ul className="space-y-1">
                          {activeModule.proTips.map((tip, idx) => (
                            <li key={idx} className="text-xs text-cyan-950 font-medium flex items-start gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-cyan-600 mt-1.5 shrink-0" />
                              <span>{tip}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Complete Add / View / Edit / Delete Reference */}
                    {activeModule.crudActions?.length > 0 && (
                      <div className="rounded-2xl bg-slate-50 border border-slate-200/90 p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[11px] font-black uppercase tracking-wider text-slate-700">
                            Quick Actions: Add, View, Edit &amp; Delete
                          </p>
                          <span className="text-[10px] font-semibold text-slate-400">
                            Full module reference
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {activeModule.crudActions.map((item) => (
                            <div
                              key={item.action}
                              className="rounded-xl bg-white border border-slate-200/80 p-3 space-y-1"
                            >
                              <div className="flex items-center gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase border ${
                                    CRUD_BADGE_STYLES[item.action] || 'bg-slate-100 text-slate-700 border-slate-200'
                                  }`}
                                >
                                  {item.action}
                                </span>
                                <span className="text-xs font-extrabold text-slate-900">
                                  {item.label}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                                {item.how}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Lesson Footer Actions */}
                  <div className="px-5 py-4 bg-slate-50/80 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleModuleComplete(activeModule)}
                      className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                        isModuleCompleted(activeModule)
                          ? 'bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700'
                          : 'bg-white text-slate-800 border-slate-300 hover:border-cyan-500 hover:text-cyan-700'
                      }`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {isModuleCompleted(activeModule) ? 'Module Completed' : 'Mark Module Complete'}
                      </span>
                    </button>

                    {nextModule && (
                      <button
                        type="button"
                        onClick={() => setSelectedModuleId(nextModule.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold transition-colors cursor-pointer"
                      >
                        <span>Next: {nextModule.title}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      ) : activeTab === 'sandbox' ? (
        <InteractiveCrudSimulator />
      ) : (
        /* =================================================================== */
        /* TAB 2: QUICK WORKFLOW CHEAT SHEET, ROLES & FAQS                     */
        /* =================================================================== */
        <div className="space-y-6">
          {/* End-to-End Clinic Playbooks */}
          <section className="space-y-3">
            <div>
              <h2 className="text-lg font-black text-slate-900 tracking-tight">
                End-to-End Daily Clinic Workflows
              </h2>
              <p className="text-xs text-slate-500 font-medium">
                Follow these quick playbooks for smooth handoffs between Front Desk, Doctors, and Billing.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {WORKFLOW_CHEATSHEET.map((wf) => (
                <div
                  key={wf.id}
                  className="bg-white border border-slate-200/90 rounded-3xl p-5 shadow-xs flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-cyan-50 text-cyan-800 border border-cyan-200">
                      {wf.badge}
                    </span>
                    <h3 className="text-base font-black text-slate-900">{wf.title}</h3>
                    <div className="flex flex-wrap gap-1">
                      {wf.roles.map((r) => (
                        <span
                          key={r}
                          className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600"
                        >
                          {r}
                        </span>
                      ))}
                    </div>
                  </div>

                  <ol className="space-y-2.5">
                    {wf.steps.map((text, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 font-medium">
                        <span className="w-5 h-5 rounded-full bg-cyan-600 text-white font-black text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <span>{text}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          </section>

          {/* Role Capabilities Overview */}
          <section className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-cyan-50 text-cyan-700 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-black text-slate-900">Role Access Guide</h2>
                <p className="text-xs text-slate-500 font-medium">
                  Summary of what each account type sees inside Kydoc.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {ROLE_CAPABILITY_SUMMARY.map((item) => {
                const isCurrent = item.role === userRole;
                return (
                  <div
                    key={item.role}
                    className={`rounded-2xl border p-4 space-y-2 ${
                      ROLE_CARD_STYLES[item.color] || 'border-slate-200 bg-slate-50 text-slate-900'
                    } ${isCurrent ? 'ring-2 ring-cyan-500/40' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-black uppercase tracking-wide">{item.title}</h3>
                      {isCurrent && (
                        <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded-full bg-white text-cyan-700 border border-cyan-200">
                          You
                        </span>
                      )}
                    </div>
                    <p className="text-xs leading-relaxed opacity-90 font-medium">{item.access}</p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Frequently Asked Questions */}
          <section className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                <HelpCircle className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-black text-slate-900">Frequently Asked Questions</h2>
                <p className="text-xs text-slate-500 font-medium">
                  Quick answers to common clinic setup and usage questions.
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {TUTORIAL_FAQS.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={idx}
                    className="rounded-2xl border border-slate-200/90 overflow-hidden bg-slate-50/50"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                      className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-100/60 transition-colors cursor-pointer"
                    >
                      <span className="text-xs sm:text-sm font-extrabold text-slate-900">
                        {faq.q}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-500 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-4 text-xs text-slate-600 leading-relaxed font-medium border-t border-slate-200/60 pt-3 bg-white">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export default SoftwareTutorial;
