import React, { useContext, useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  Mail,
  MapPin,
  Package,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Stethoscope,
  Trash2,
  X,
  AlertCircle,
  ClipboardList,
  ImagePlus,
} from 'lucide-react';
import { ContextProvider } from '../../context/store';
import { ROLES } from '../../utils/rbac';
import {
  getMedicalReps,
  createMedicalRep,
  updateMedicalRep,
  deleteMedicalRep,
  getMRVisits,
  createMRVisit,
  updateMRVisit,
  updateMRVisitStatus,
  deleteMRVisit,
} from '../../services/medicalReps';
import { DataPageSkeleton } from '../DataPageSkeleton';
import { EmptyStateGuide } from '../common/EmptyStateGuide';

const VISIT_PURPOSES = [
  'Product Detailing',
  'Sample Drop',
  'Order / Restock',
  'Equipment Demo',
  'Follow-up',
];

const VISIT_STATUSES = ['Scheduled', 'Completed', 'Cancelled'];

const VISIT_STATUS_CONFIG = {
  Scheduled: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  Completed: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  Cancelled: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
};

const normalizeList = (res, key) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (key && Array.isArray(res?.data?.[key])) return res.data[key];
  if (key && Array.isArray(res?.[key])) return res[key];
  return [];
};

const formatDate = (val) => {
  if (!val) return '—';
  const d = new Date(val);
  return Number.isNaN(d.getTime())
    ? '—'
    : d.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' });
};

const formatDoctorDisplay = (name) => {
  if (!name) return 'Any / General';
  const str = typeof name === 'object' ? (name.full_name || name.name || '') : String(name);
  const trimmed = str.trim();
  if (!trimmed) return 'Any / General';
  return /^dr\.?\s+/i.test(trimmed) ? trimmed : `Dr. ${trimmed}`;
};

class MRErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, errorMessage: error?.message || 'Unexpected render error' };
  }

  componentDidCatch(error, info) {
    console.error('MedicalReps render error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 max-w-2xl mx-auto mt-10 bg-rose-50 border border-rose-200 rounded-2xl text-rose-900 space-y-3">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-rose-600" />
            Unable to render Medical Representatives
          </h2>
          <p className="text-sm font-mono bg-white/80 p-3 rounded-xl border border-rose-200">
            {this.state.errorMessage}
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, errorMessage: '' })}
            className="px-4 py-2 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700"
          >
            Try Again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const EMPTY_MR_FORM = {
  name: '',
  phone: '',
  email: '',
  companyName: '',
  productsOrBrands: '',
  territory: '',
  assignedDoctorId: '',
  assignedDoctorName: '',
  status: 'Active',
  notes: '',
};

const EMPTY_SAMPLE_ROW = () => ({
  productName: '',
  quantity: 1,
  batchNo: '',
  expiryDate: '',
  sampleImage: '',
});

const EMPTY_VISIT_FORM = () => ({
  mrId: '',
  mrName: '',
  companyName: '',
  doctorId: '',
  doctorName: '',
  visitDate: new Date().toISOString().slice(0, 10),
  visitTime: '11:00',
  purpose: 'Product Detailing',
  status: 'Scheduled',
  nextFollowUpDate: '',
  discussionNotes: '',
  samplesGiven: [],
});

const MedicalRepsContent = () => {
  const { token, Doctors, hasPermission, userRole, currentUser, currentDoctor } =
    useContext(ContextProvider);

  const isDoctor = userRole === ROLES.DOCTOR;
  const doctorCandidateIds = useMemo(() => {
    return new Set(
      [
        currentDoctor?._id,
        currentDoctor?.id,
        currentDoctor?.userId,
        currentDoctor?.user_id,
        currentUser?.doctorId,
        currentUser?._id,
        currentUser?.id,
      ]
        .filter(Boolean)
        .map(String)
    );
  }, [currentDoctor, currentUser]);

  const loggedInDoctorId = String(
    currentDoctor?._id ||
      currentDoctor?.id ||
      currentUser?.doctorId ||
      currentUser?._id ||
      currentUser?.id ||
      ''
  );
  const loggedInDoctorName = String(
    currentDoctor?.full_name ||
      currentDoctor?.name ||
      currentUser?.full_name ||
      currentUser?.name ||
      ''
  ).trim();
  const normalizedDocName = loggedInDoctorName.replace(/^dr\.?\s*/i, '').toLowerCase();

  const doctorsList = useMemo(() => {
    if (Array.isArray(Doctors)) return Doctors;
    if (Array.isArray(Doctors?.data)) return Doctors.data;
    if (Array.isArray(Doctors?.doctors)) return Doctors.doctors;
    if (Array.isArray(Doctors?.data?.doctors)) return Doctors.data.doctors;
    return [];
  }, [Doctors]);

  const canManage = hasPermission ? Boolean(hasPermission('MANAGE_MR')) : false;
  const canEdit = hasPermission ? Boolean(hasPermission('EDIT_MR')) : false;
  const canDelete = hasPermission ? Boolean(hasPermission('DELETE_MR')) : false;

  const [activeTab, setActiveTab] = useState('directory'); // 'directory' | 'visits'
  const [reps, setReps] = useState([]);
  const [visits, setVisits] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [backendMissing, setBackendMissing] = useState(false);
  const [error, setError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');

  // Filters
  const [search, setSearch] = useState('');
  const [repStatusFilter, setRepStatusFilter] = useState('ALL');
  const [visitStatusFilter, setVisitStatusFilter] = useState('ALL');
  const [visitPurposeFilter, setVisitPurposeFilter] = useState('ALL');

  // Modals
  const [isMrModalOpen, setIsMrModalOpen] = useState(false);
  const [editingMr, setEditingMr] = useState(null);
  const [mrForm, setMrForm] = useState(EMPTY_MR_FORM);
  const [submittingMr, setSubmittingMr] = useState(false);

  const [isVisitModalOpen, setIsVisitModalOpen] = useState(false);
  const [editingVisit, setEditingVisit] = useState(null);
  const [visitForm, setVisitForm] = useState(EMPTY_VISIT_FORM);
  const [submittingVisit, setSubmittingVisit] = useState(false);

  const [viewingMr, setViewingMr] = useState(null);
  const [previewSampleImage, setPreviewSampleImage] = useState(null);

  useEffect(() => {
    if (!actionSuccess) return;
    const t = setTimeout(() => setActionSuccess(''), 3500);
    return () => clearTimeout(t);
  }, [actionSuccess]);

  const fetchAllData = async (silent = false) => {
    if (!silent) setIsLoading(true);
    setError('');
    try {
      const [repsRes, visitsRes] = await Promise.all([
        getMedicalReps(token),
        getMRVisits(token),
      ]);
      setReps(normalizeList(repsRes, 'medicalReps'));
      setVisits(normalizeList(visitsRes, 'visits'));
      setBackendMissing(false);
    } catch (err) {
      if (err?.response?.status === 404) {
        setBackendMissing(true);
      } else {
        const msg = err?.response?.data?.message;
        setError(typeof msg === 'string' ? msg : 'Failed to load Medical Representatives data.');
      }
    } finally {
      if (!silent) setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [token]);

  // Scope MRs & Visits to the logged-in doctor when role is Doctor
  const scopedVisits = useMemo(() => {
    if (!isDoctor) return visits;
    return visits.filter((v) => {
      const vDocId =
        typeof v.doctorId === 'object' ? v.doctorId?._id || v.doctorId?.id : v.doctorId;
      if (vDocId && doctorCandidateIds.has(String(vDocId))) {
        return true;
      }
      if (normalizedDocName && v.doctorName) {
        const vDocName = String(v.doctorName).replace(/^dr\.?\s*/i, '').trim().toLowerCase();
        if (vDocName && (vDocName.includes(normalizedDocName) || normalizedDocName.includes(vDocName))) {
          return true;
        }
      }
      return false;
    });
  }, [visits, isDoctor, doctorCandidateIds, normalizedDocName]);

  const scopedReps = useMemo(() => {
    if (!isDoctor) return reps;
    const visitMrIds = new Set(
      scopedVisits
        .map((v) => (typeof v.mrId === 'object' ? v.mrId?._id || v.mrId?.id : v.mrId))
        .filter(Boolean)
        .map(String)
    );
    return reps.filter((rep) => {
      const repId = String(rep._id || rep.id || '');
      if (repId && visitMrIds.has(repId)) {
        return true;
      }
      const repDocId =
        typeof rep.assignedDoctorId === 'object'
          ? rep.assignedDoctorId?._id || rep.assignedDoctorId?.id
          : rep.assignedDoctorId;
      if (repDocId && doctorCandidateIds.has(String(repDocId))) {
        return true;
      }
      if (normalizedDocName && rep.assignedDoctorName) {
        const repDocName = String(rep.assignedDoctorName)
          .replace(/^dr\.?\s*/i, '')
          .trim()
          .toLowerCase();
        if (
          repDocName &&
          (repDocName.includes(normalizedDocName) || normalizedDocName.includes(repDocName))
        ) {
          return true;
        }
      }
      return false;
    });
  }, [reps, scopedVisits, isDoctor, doctorCandidateIds, normalizedDocName]);

  // Filtered lists
  const filteredReps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedReps.filter((rep) => {
      const matchesStatus =
        repStatusFilter === 'ALL' ||
        String(rep.status || 'Active').toLowerCase() === repStatusFilter.toLowerCase();
      if (!matchesStatus) return false;
      if (!q) return true;
      const productsStr = Array.isArray(rep.productsOrBrands)
        ? rep.productsOrBrands.join(' ')
        : String(rep.productsOrBrands || '');
      return (
        String(rep.name || '').toLowerCase().includes(q) ||
        String(rep.companyName || '').toLowerCase().includes(q) ||
        String(rep.phone || '').toLowerCase().includes(q) ||
        String(rep.territory || '').toLowerCase().includes(q) ||
        productsStr.toLowerCase().includes(q)
      );
    });
  }, [scopedReps, search, repStatusFilter]);

  const filteredVisits = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedVisits.filter((v) => {
      const matchesStatus =
        visitStatusFilter === 'ALL' ||
        String(v.status || 'Scheduled').toLowerCase() === visitStatusFilter.toLowerCase();
      const matchesPurpose =
        visitPurposeFilter === 'ALL' ||
        String(v.purpose || '').toLowerCase() === visitPurposeFilter.toLowerCase();
      if (!matchesStatus || !matchesPurpose) return false;
      if (!q) return true;
      const samplesStr = Array.isArray(v.samplesGiven)
        ? v.samplesGiven.map((s) => `${s.productName || ''} ${s.batchNo || ''}`).join(' ')
        : '';
      return (
        String(v.mrName || v.mr?.name || '').toLowerCase().includes(q) ||
        String(v.companyName || v.mr?.companyName || '').toLowerCase().includes(q) ||
        String(v.doctorName || '').toLowerCase().includes(q) ||
        String(v.discussionNotes || '').toLowerCase().includes(q) ||
        samplesStr.toLowerCase().includes(q)
      );
    });
  }, [scopedVisits, search, visitStatusFilter, visitPurposeFilter]);

  // KPI metrics
  const stats = useMemo(() => {
    const activeReps = scopedReps.filter((r) => (r.status || 'Active') === 'Active').length;
    const scheduledVisits = scopedVisits.filter((v) => v.status === 'Scheduled').length;
    const totalSamples = scopedVisits.reduce((acc, v) => {
      if (!Array.isArray(v.samplesGiven)) return acc;
      return acc + v.samplesGiven.reduce((sAcc, s) => sAcc + (Number(s.quantity) || 0), 0);
    }, 0);
    return {
      totalReps: scopedReps.length,
      activeReps,
      totalVisits: scopedVisits.length,
      scheduledVisits,
      totalSamples,
    };
  }, [scopedReps, scopedVisits]);

  // MR Handlers
  const openAddMrModal = () => {
    setEditingMr(null);
    setMrForm({
      ...EMPTY_MR_FORM,
      ...(isDoctor && loggedInDoctorId
        ? { assignedDoctorId: loggedInDoctorId, assignedDoctorName: loggedInDoctorName }
        : {}),
    });
    setIsMrModalOpen(true);
  };

  const openEditMrModal = (rep) => {
    setEditingMr(rep);
    setMrForm({
      name: rep.name || '',
      phone: rep.phone || '',
      email: rep.email || '',
      companyName: rep.companyName || '',
      productsOrBrands: Array.isArray(rep.productsOrBrands)
        ? rep.productsOrBrands.join(', ')
        : rep.productsOrBrands || '',
      territory: rep.territory || '',
      assignedDoctorId: rep.assignedDoctorId || '',
      assignedDoctorName: rep.assignedDoctorName || '',
      status: rep.status || 'Active',
      notes: rep.notes || '',
    });
    setIsMrModalOpen(true);
  };

  const handleSaveMr = async (e) => {
    e.preventDefault();
    if (editingMr && !canEdit) {
      alert('Permission denied: You do not have privilege to edit Medical Representatives.');
      return;
    }
    if (!editingMr && !canManage) {
      alert('Permission denied: You do not have privilege to add Medical Representatives.');
      return;
    }

    const selectedDoc = doctorsList.find(
      (d) => String(d._id || d.id) === String(mrForm.assignedDoctorId)
    );
    const payload = {
      ...mrForm,
      assignedDoctorName: selectedDoc
        ? selectedDoc.full_name || selectedDoc.name || ''
        : mrForm.assignedDoctorName,
      productsOrBrands: mrForm.productsOrBrands
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    };

    setSubmittingMr(true);
    try {
      if (editingMr) {
        const id = editingMr._id || editingMr.id;
        await updateMedicalRep(token, id, payload);
        setActionSuccess('Medical Representative updated!');
      } else {
        await createMedicalRep(token, payload);
        setActionSuccess('Medical Representative added!');
      }
      setIsMrModalOpen(false);
      fetchAllData(true);
    } catch (err) {
      alert(err?.response?.data?.message || 'Failed to save Medical Representative.');
    } finally {
      setSubmittingMr(false);
    }
  };

  const handleDeleteMr = async (rep) => {
    if (!canDelete) {
      alert('Permission denied: You do not have privilege to delete Medical Representatives.');
      return;
    }
    if (!window.confirm(`Delete Medical Representative "${rep.name}"?`)) return;
    try {
      await deleteMedicalRep(token, rep._id || rep.id);
      setActionSuccess('Medical Representative removed.');
      if (viewingMr && (viewingMr._id || viewingMr.id) === (rep._id || rep.id)) {
        setViewingMr(null);
      }
      fetchAllData(true);
    } catch (err) {
      alert(err?.response?.data?.message || 'Failed to delete Medical Representative.');
    }
  };

  // Visit Handlers
  const openAddVisitModal = (preselectedRep = null) => {
    setEditingVisit(null);
    const base = EMPTY_VISIT_FORM();
    if (preselectedRep) {
      base.mrId = preselectedRep._id || preselectedRep.id || '';
      base.mrName = preselectedRep.name || '';
      base.companyName = preselectedRep.companyName || '';
      base.doctorId = preselectedRep.assignedDoctorId || (isDoctor ? loggedInDoctorId : '');
      base.doctorName = preselectedRep.assignedDoctorName || (isDoctor ? loggedInDoctorName : '');
    } else if (isDoctor && loggedInDoctorId) {
      base.doctorId = loggedInDoctorId;
      base.doctorName = loggedInDoctorName;
    }
    setVisitForm(base);
    setIsVisitModalOpen(true);
  };

  const openEditVisitModal = (visit) => {
    setEditingVisit(visit);
    setVisitForm({
      mrId: visit.mrId || visit.mr?._id || '',
      mrName: visit.mrName || visit.mr?.name || '',
      companyName: visit.companyName || visit.mr?.companyName || '',
      doctorId: visit.doctorId || '',
      doctorName: visit.doctorName || '',
      visitDate: visit.visitDate ? String(visit.visitDate).slice(0, 10) : '',
      visitTime: visit.visitTime || '11:00',
      purpose: visit.purpose || 'Product Detailing',
      status: visit.status || 'Scheduled',
      nextFollowUpDate: visit.nextFollowUpDate ? String(visit.nextFollowUpDate).slice(0, 10) : '',
      discussionNotes: visit.discussionNotes || '',
      samplesGiven: Array.isArray(visit.samplesGiven)
        ? visit.samplesGiven.map((s) => ({
            productName: s.productName || '',
            quantity: s.quantity || 1,
            batchNo: s.batchNo || '',
            expiryDate: s.expiryDate ? String(s.expiryDate).slice(0, 10) : '',
            sampleImage: s.sampleImage || s.imageUrl || s.image || '',
          }))
        : [],
    });
    setIsVisitModalOpen(true);
  };

  const handleSaveVisit = async (e) => {
    e.preventDefault();
    if (editingVisit && !canEdit) {
      alert('Permission denied: You do not have privilege to edit visits.');
      return;
    }
    if (!editingVisit && !canManage) {
      alert('Permission denied: You do not have privilege to log visits.');
      return;
    }

    const selectedRep = reps.find((r) => String(r._id || r.id) === String(visitForm.mrId));
    const selectedDoc = doctorsList.find((d) => String(d._id || d.id) === String(visitForm.doctorId));

    const payload = {
      ...visitForm,
      mrName: selectedRep ? selectedRep.name : visitForm.mrName,
      companyName: selectedRep ? selectedRep.companyName : visitForm.companyName,
      doctorName: selectedDoc ? selectedDoc.full_name || selectedDoc.name : visitForm.doctorName,
      samplesGiven: visitForm.samplesGiven
        .filter((s) => s.productName && s.productName.trim() !== '')
        .map((s) => ({
          ...s,
          quantity: Number(s.quantity) || 1,
        })),
    };

    setSubmittingVisit(true);
    try {
      if (editingVisit) {
        await updateMRVisit(token, editingVisit._id || editingVisit.id, payload);
        setActionSuccess('MR visit updated!');
      } else {
        await createMRVisit(token, payload);
        setActionSuccess('MR visit & samples logged!');
      }
      setIsVisitModalOpen(false);
      fetchAllData(true);
    } catch (err) {
      alert(err?.response?.data?.message || 'Failed to save MR visit.');
    } finally {
      setSubmittingVisit(false);
    }
  };

  const handleQuickVisitStatus = async (visit, newStatus) => {
    if (!canEdit) {
      alert('Permission denied: You do not have privilege to update visit status.');
      return;
    }
    const id = visit._id || visit.id;
    const prevStatus = visit.status;
    setVisits((prev) =>
      prev.map((v) => ((v._id || v.id) === id ? { ...v, status: newStatus } : v))
    );
    try {
      await updateMRVisitStatus(token, id, { status: newStatus });
      setActionSuccess(`Visit marked as "${newStatus}"!`);
      fetchAllData(true);
    } catch (err) {
      setVisits((prev) =>
        prev.map((v) => ((v._id || v.id) === id ? { ...v, status: prevStatus } : v))
      );
      alert(err?.response?.data?.message || 'Failed to update visit status.');
    }
  };

  const handleDeleteVisit = async (visit) => {
    if (!canDelete) {
      alert('Permission denied: You do not have privilege to delete visits.');
      return;
    }
    if (!window.confirm('Delete this MR visit record?')) return;
    try {
      await deleteMRVisit(token, visit._id || visit.id);
      setActionSuccess('Visit record deleted.');
      fetchAllData(true);
    } catch (err) {
      alert(err?.response?.data?.message || 'Failed to delete visit record.');
    }
  };

  const addSampleRow = () => {
    setVisitForm((prev) => ({
      ...prev,
      samplesGiven: [...prev.samplesGiven, EMPTY_SAMPLE_ROW()],
    }));
  };

  const updateSampleRow = (idx, field, value) => {
    setVisitForm((prev) => ({
      ...prev,
      samplesGiven: prev.samplesGiven.map((row, i) =>
        i === idx ? { ...row, [field]: value } : row
      ),
    }));
  };

  const removeSampleRow = (idx) => {
    setVisitForm((prev) => ({
      ...prev,
      samplesGiven: prev.samplesGiven.filter((_, i) => i !== idx),
    }));
  };

  const handleSampleImageChange = (idx, file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      alert('Sample image size should be under 2MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      updateSampleRow(idx, 'sampleImage', String(reader.result || ''));
    };
    reader.readAsDataURL(file);
  };

  if (isLoading) {
    return <DataPageSkeleton />;
  }

  return (
    <div className="p-3 sm:p-6 pb-24 md:pb-6 max-w-7xl mx-auto space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <Briefcase className="w-5 h-5 sm:w-6 sm:h-6 text-cyan-600 shrink-0" />
            Medical Representatives
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Manage pharma & skincare company reps, doctor detailing visits, and sample drops.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          <button
            onClick={() => fetchAllData()}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs sm:text-sm font-semibold hover:bg-slate-50 transition"
          >
            <RefreshCw className="w-4 h-4 shrink-0" />
            <span>Refresh</span>
          </button>
          {canManage && (
            <>
              <button
                onClick={() => openAddVisitModal()}
                className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl border border-cyan-200 bg-cyan-50 text-cyan-700 text-xs sm:text-sm font-semibold hover:bg-cyan-100 transition"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span className="truncate">Add Visit</span>
              </button>
              <button
                onClick={openAddMrModal}
                className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-teal-600 text-white text-xs sm:text-sm font-semibold hover:from-cyan-700 hover:to-teal-700 shadow-sm transition"
              >
                <Plus className="w-4 h-4 shrink-0" />
                <span>Add Medical Rep</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Feedback Banners */}
      {actionSuccess && (
        <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {backendMissing && (
        <div className="flex items-start gap-3 px-4 py-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 text-amber-600 mt-0.5" />
          <div>
            <p className="font-semibold">Backend endpoints not active yet (`404`)</p>
            <p className="text-xs text-amber-800 mt-0.5">
              Deploy <code className="font-mono">/api/medical-reps</code> and{' '}
              <code className="font-mono">/api/mr-visits</code> on your backend server to persist
              MR profiles, visits, and sample drops.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total MRs</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{stats.totalReps}</p>
          <p className="text-xs text-emerald-600 font-medium mt-1">{stats.activeReps} Active</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Visits</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{stats.totalVisits}</p>
          <p className="text-xs text-slate-500 mt-1">All logged interactions</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Scheduled</p>
          <p className="text-2xl font-bold text-blue-700 mt-1">{stats.scheduledVisits}</p>
          <p className="text-xs text-slate-500 mt-1">Upcoming MR visits</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Samples Logged
          </p>
          <p className="text-2xl font-bold text-cyan-700 mt-1">{stats.totalSamples}</p>
          <p className="text-xs text-slate-500 mt-1">Total units received</p>
        </div>
      </div>

      {/* Tabs + Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3 sm:p-4 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="grid grid-cols-2 sm:inline-flex p-1 bg-slate-100 rounded-xl w-full sm:w-fit">
            <button
              onClick={() => setActiveTab('directory')}
              className={`px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition whitespace-nowrap text-center ${
                activeTab === 'directory'
                  ? 'bg-white text-cyan-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              MR Directory ({scopedReps.length})
            </button>
            <button
              onClick={() => setActiveTab('visits')}
              className={`px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition whitespace-nowrap text-center ${
                activeTab === 'visits'
                  ? 'bg-white text-cyan-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Visits & Samples ({scopedVisits.length})
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
            <div className="relative flex-1 min-w-0 sm:min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  activeTab === 'directory'
                    ? 'Search name, company, brand, territory...'
                    : 'Search MR, company, doctor, sample...'
                }
                className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500"
              />
            </div>

            {activeTab === 'directory' ? (
              <select
                value={repStatusFilter}
                onChange={(e) => setRepStatusFilter(e.target.value)}
                className="w-full sm:w-auto px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white text-slate-700 font-medium"
              >
                <option value="ALL">All Status</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            ) : (
              <div className="grid grid-cols-2 sm:flex items-center gap-2.5">
                <select
                  value={visitStatusFilter}
                  onChange={(e) => setVisitStatusFilter(e.target.value)}
                  className="w-full sm:w-auto px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white text-slate-700 font-medium"
                >
                  <option value="ALL">All Statuses</option>
                  {VISIT_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <select
                  value={visitPurposeFilter}
                  onChange={(e) => setVisitPurposeFilter(e.target.value)}
                  className="w-full sm:w-auto px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white text-slate-700 font-medium"
                >
                  <option value="ALL">All Purposes</option>
                  {VISIT_PURPOSES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Tab 1: MR Directory */}
        {activeTab === 'directory' && (
          <>
            {filteredReps.length === 0 ? (
              <EmptyStateGuide
                icon={Briefcase}
                title="No Medical Representatives Yet"
                description="Add pharmaceutical and skincare representatives to track their company, brands, assigned doctors, and clinic visits."
                actionLabel={canManage ? 'Add First Medical Rep' : undefined}
                onAction={canManage ? openAddMrModal : undefined}
              />
            ) : (
              <>
                {/* Mobile Cards: MR Directory */}
                <div className="md:hidden space-y-3">
                  {filteredReps.map((rep) => {
                    const repId = rep._id || rep.id;
                    const brands = Array.isArray(rep.productsOrBrands)
                      ? rep.productsOrBrands
                      : String(rep.productsOrBrands || '')
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean);
                    return (
                      <div
                        key={repId}
                        className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="font-bold text-slate-900 text-sm truncate">
                              {rep.name}
                            </h3>
                            <p className="text-xs font-medium text-cyan-700 flex items-center gap-1 mt-0.5 truncate">
                              <Building2 className="w-3.5 h-3.5 shrink-0" />
                              {rep.companyName || '—'}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                              (rep.status || 'Active') === 'Active'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            {rep.status || 'Active'}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                          {rep.phone && (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="w-3 h-3 text-slate-400" /> {rep.phone}
                            </span>
                          )}
                          {rep.territory && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-slate-400" /> {rep.territory}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1">
                            <Stethoscope className="w-3 h-3 text-emerald-600" />
                            {formatDoctorDisplay(rep.assignedDoctorName)}
                          </span>
                        </div>

                        {brands.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {brands.slice(0, 3).map((b, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 rounded-md bg-cyan-50 text-cyan-700 text-[11px] font-medium"
                              >
                                {b}
                              </span>
                            ))}
                            {brands.length > 3 && (
                              <span className="text-[11px] text-slate-400">
                                +{brands.length - 3}
                              </span>
                            )}
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-2 border-t border-slate-200/70">
                          {canManage ? (
                            <button
                              onClick={() => openAddVisitModal(rep)}
                              className="px-2.5 py-1.5 rounded-lg bg-cyan-50 text-cyan-700 hover:bg-cyan-100 text-xs font-semibold transition"
                            >
                              + Add Visit
                            </button>
                          ) : (
                            <span />
                          )}
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={() => setViewingMr(rep)}
                              title="View Details"
                              className="p-1.5 rounded-lg text-slate-500 hover:bg-white hover:text-slate-800 transition"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {canEdit && (
                              <button
                                onClick={() => openEditMrModal(rep)}
                                title="Edit MR"
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-white hover:text-cyan-600 transition"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                onClick={() => handleDeleteMr(rep)}
                                title="Delete MR"
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Table: MR Directory */}
                <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">Representative</th>
                      <th className="py-3 px-4">Company & Brands</th>
                      <th className="py-3 px-4">Assigned Doctor</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredReps.map((rep) => {
                      const repId = rep._id || rep.id;
                      const brands = Array.isArray(rep.productsOrBrands)
                        ? rep.productsOrBrands
                        : String(rep.productsOrBrands || '')
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean);
                      return (
                        <tr key={repId} className="hover:bg-slate-50/80 transition">
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-slate-900">{rep.name}</div>
                            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mt-1">
                              {rep.phone && (
                                <span className="inline-flex items-center gap-1">
                                  <Phone className="w-3 h-3" /> {rep.phone}
                                </span>
                              )}
                              {rep.email && (
                                <span className="inline-flex items-center gap-1">
                                  <Mail className="w-3 h-3" /> {rep.email}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-medium text-slate-800 flex items-center gap-1.5">
                              <Building2 className="w-3.5 h-3.5 text-cyan-500" />
                              {rep.companyName || '—'}
                            </div>
                            {rep.territory && (
                              <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                                <MapPin className="w-3 h-3" /> {rep.territory}
                              </div>
                            )}
                            {brands.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-1.5">
                                {brands.slice(0, 3).map((b, idx) => (
                                  <span
                                    key={idx}
                                    className="px-2 py-0.5 rounded-md bg-cyan-50 text-cyan-700 text-[11px] font-medium"
                                  >
                                    {b}
                                  </span>
                                ))}
                                {brands.length > 3 && (
                                  <span className="text-[11px] text-slate-400">
                                    +{brands.length - 3}
                                  </span>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-slate-700">
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                              <Stethoscope className="w-3.5 h-3.5 text-emerald-600" />
                              {formatDoctorDisplay(rep.assignedDoctorName)}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                                (rep.status || 'Active') === 'Active'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-slate-100 text-slate-600 border-slate-200'
                              }`}
                            >
                              {rep.status || 'Active'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {canManage && (
                                <button
                                  onClick={() => openAddVisitModal(rep)}
                                  title="Log Visit / Sample"
                                  className="px-2.5 py-1.5 rounded-lg bg-cyan-50 text-cyan-700 hover:bg-cyan-100 text-xs font-semibold transition"
                                >
                                  + Visit
                                </button>
                              )}
                              <button
                                onClick={() => setViewingMr(rep)}
                                title="View Details"
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              {canEdit && (
                                <button
                                  onClick={() => openEditMrModal(rep)}
                                  title="Edit MR"
                                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-cyan-600 transition"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  onClick={() => handleDeleteMr(rep)}
                                  title="Delete MR"
                                  className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>
              </>
            )}
          </>
        )}

        {/* Tab 2: Visit & Sample Log */}
        {activeTab === 'visits' && (
          <>
            {filteredVisits.length === 0 ? (
              <EmptyStateGuide
                icon={ClipboardList}
                title="No MR Visits Logged"
                description="Log detailing visits, product demos, and sample drops with batch & expiry details."
                actionLabel={canManage ? 'Log First Visit' : undefined}
                onAction={canManage ? () => openAddVisitModal() : undefined}
              />
            ) : (
              <>
                {/* Mobile Cards: Visit & Sample Log */}
                <div className="md:hidden space-y-3">
                  {filteredVisits.map((visit) => {
                    const visitId = visit._id || visit.id;
                    const statusCfg =
                      VISIT_STATUS_CONFIG[visit.status] || VISIT_STATUS_CONFIG.Scheduled;
                    const samples = Array.isArray(visit.samplesGiven) ? visit.samplesGiven : [];
                    return (
                      <div
                        key={visitId}
                        className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="font-bold text-slate-900 text-sm truncate">
                              {visit.mrName || visit.mr?.name || '—'}
                            </h3>
                            <p className="text-xs text-slate-500 truncate">
                              {visit.companyName || visit.mr?.companyName || ''}
                            </p>
                          </div>
                          {canEdit ? (
                            <select
                              value={visit.status || 'Scheduled'}
                              onChange={(e) => handleQuickVisitStatus(visit, e.target.value)}
                              className={`shrink-0 px-2 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}
                            >
                              {VISIT_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span
                              className={`shrink-0 inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold border ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}
                            >
                              {visit.status || 'Scheduled'}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1 font-medium text-slate-800">
                            <Calendar className="w-3 h-3 text-cyan-600" />
                            {formatDate(visit.visitDate)}
                            {visit.visitTime ? ` • ${visit.visitTime}` : ''}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Stethoscope className="w-3 h-3 text-emerald-600" />
                            {formatDoctorDisplay(visit.doctorName)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-md bg-slate-200/70 text-slate-700 text-[11px] font-medium">
                            {visit.purpose || 'Product Detailing'}
                          </span>
                          {samples.map((s, idx) => {
                            const imgSrc = s.sampleImage || s.imageUrl || s.image;
                            return (
                              <span
                                key={idx}
                                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200/70 text-amber-800 text-[11px] font-medium"
                              >
                                {imgSrc ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPreviewSampleImage({
                                        src: imgSrc,
                                        title: s.productName || 'Sample Image',
                                        quantity: s.quantity,
                                        batchNo: s.batchNo,
                                      })
                                    }
                                    className="shrink-0 rounded overflow-hidden border border-amber-300"
                                    title="View sample image"
                                  >
                                    <img
                                      src={imgSrc}
                                      alt={s.productName || 'Sample'}
                                      className="w-4 h-4 object-cover"
                                    />
                                  </button>
                                ) : (
                                  <Package className="w-3 h-3" />
                                )}
                                <span>
                                  {s.productName} × {s.quantity}
                                </span>
                              </span>
                            );
                          })}
                        </div>

                        {visit.discussionNotes && (
                          <p className="text-xs text-slate-500 line-clamp-2">
                            {visit.discussionNotes}
                          </p>
                        )}

                        {(canEdit || canDelete) && (
                          <div className="flex justify-end gap-1 pt-2 border-t border-slate-200/70">
                            {canEdit && (
                              <button
                                onClick={() => openEditVisitModal(visit)}
                                title="Edit Visit"
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-white hover:text-cyan-600 transition"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                            )}
                            {canDelete && (
                              <button
                                onClick={() => handleDeleteVisit(visit)}
                                title="Delete Visit"
                                className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Table: Visit & Sample Log */}
                <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      <th className="py-3 px-4">Date & Time</th>
                      <th className="py-3 px-4">Representative</th>
                      <th className="py-3 px-4">Doctor & Purpose</th>
                      <th className="py-3 px-4">Samples Given</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filteredVisits.map((visit) => {
                      const visitId = visit._id || visit.id;
                      const statusCfg =
                        VISIT_STATUS_CONFIG[visit.status] || VISIT_STATUS_CONFIG.Scheduled;
                      const samples = Array.isArray(visit.samplesGiven) ? visit.samplesGiven : [];
                      return (
                        <tr key={visitId} className="hover:bg-slate-50/80 transition">
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-cyan-500" />
                              {formatDate(visit.visitDate)}
                            </div>
                            {visit.visitTime && (
                              <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                                <Clock className="w-3 h-3" /> {visit.visitTime}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-slate-900">
                              {visit.mrName || visit.mr?.name || '—'}
                            </div>
                            <div className="text-xs text-slate-500">
                              {visit.companyName || visit.mr?.companyName || ''}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="text-xs font-semibold text-slate-800">
                              {formatDoctorDisplay(visit.doctorName)}
                            </div>
                            <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium">
                              {visit.purpose || 'Product Detailing'}
                            </span>
                            {visit.discussionNotes && (
                              <p className="text-xs text-slate-500 mt-1 line-clamp-1 max-w-xs">
                                {visit.discussionNotes}
                              </p>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            {samples.length === 0 ? (
                              <span className="text-xs text-slate-400">No samples</span>
                            ) : (
                              <div className="space-y-1">
                                {samples.map((s, idx) => {
                                  const imgSrc = s.sampleImage || s.imageUrl || s.image;
                                  return (
                                    <div
                                      key={idx}
                                      className="inline-flex items-center gap-1.5 px-2 py-0.5 mr-1 rounded-md bg-amber-50 border border-amber-200/70 text-amber-800 text-[11px] font-medium"
                                    >
                                      {imgSrc ? (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setPreviewSampleImage({
                                              src: imgSrc,
                                              title: s.productName || 'Sample Image',
                                              quantity: s.quantity,
                                              batchNo: s.batchNo,
                                            })
                                          }
                                          className="shrink-0 rounded overflow-hidden border border-amber-300 hover:opacity-80"
                                          title="View sample image"
                                        >
                                          <img
                                            src={imgSrc}
                                            alt={s.productName || 'Sample'}
                                            className="w-5 h-5 object-cover"
                                          />
                                        </button>
                                      ) : (
                                        <Package className="w-3 h-3" />
                                      )}
                                      <span>
                                        {s.productName} × {s.quantity}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            {canEdit ? (
                              <select
                                value={visit.status || 'Scheduled'}
                                onChange={(e) => handleQuickVisitStatus(visit, e.target.value)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border cursor-pointer ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}
                              >
                                {VISIT_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span
                                className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusCfg.bg} ${statusCfg.text} ${statusCfg.border}`}
                              >
                                {visit.status || 'Scheduled'}
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {canEdit && (
                                <button
                                  onClick={() => openEditVisitModal(visit)}
                                  title="Edit Visit"
                                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-cyan-600 transition"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  onClick={() => handleDeleteVisit(visit)}
                                  title="Delete Visit"
                                  className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                </div>
              </>
            )}
          </>
        )}
      </div>

      {/* Add / Edit MR Modal */}
      {isMrModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">
                {editingMr ? 'Edit Medical Representative' : 'Add Medical Representative'}
              </h2>
              <button
                onClick={() => setIsMrModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveMr} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Full Name *</label>
                  <input
                    required
                    type="text"
                    value={mrForm.name}
                    onChange={(e) => setMrForm({ ...mrForm, name: e.target.value })}
                    placeholder="e.g. Rahul Verma"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Company / Pharma *
                  </label>
                  <input
                    required
                    type="text"
                    value={mrForm.companyName}
                    onChange={(e) => setMrForm({ ...mrForm, companyName: e.target.value })}
                    placeholder="e.g. Galderma / Cipla"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Phone *</label>
                  <input
                    required
                    type="tel"
                    value={mrForm.phone}
                    onChange={(e) => setMrForm({ ...mrForm, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={mrForm.email}
                    onChange={(e) => setMrForm({ ...mrForm, email: e.target.value })}
                    placeholder="mr@company.com"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Products / Brands (comma-separated)
                </label>
                <input
                  type="text"
                  value={mrForm.productsOrBrands}
                  onChange={(e) => setMrForm({ ...mrForm, productsOrBrands: e.target.value })}
                  placeholder="e.g. Cetaphil, Benzac AC, Epiduo"
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Territory</label>
                  <input
                    type="text"
                    value={mrForm.territory}
                    onChange={(e) => setMrForm({ ...mrForm, territory: e.target.value })}
                    placeholder="e.g. South Zone"
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Assigned Doctor
                  </label>
                  <select
                    value={mrForm.assignedDoctorId}
                    onChange={(e) => setMrForm({ ...mrForm, assignedDoctorId: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="">Any / General</option>
                    {doctorsList.map((doc) => (
                      <option key={doc._id || doc.id} value={doc._id || doc.id}>
                        {formatDoctorDisplay(doc.full_name || doc.name)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
                  <select
                    value={mrForm.status}
                    onChange={(e) => setMrForm({ ...mrForm, status: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={mrForm.notes}
                  onChange={(e) => setMrForm({ ...mrForm, notes: e.target.value })}
                  placeholder="Preferred visiting days, special terms, etc."
                  className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsMrModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingMr}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-teal-600 text-white text-sm font-semibold hover:from-cyan-700 hover:to-teal-700 disabled:opacity-60"
                >
                  {submittingMr ? 'Saving...' : editingMr ? 'Update MR' : 'Save MR'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log / Edit Visit & Samples Modal */}
      {isVisitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-900">
                {editingVisit ? 'Edit MR Visit' : 'Log MR Visit & Samples'}
              </h2>
              <button
                onClick={() => setIsVisitModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveVisit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Medical Representative *
                  </label>
                  <select
                    required
                    value={visitForm.mrId}
                    onChange={(e) => {
                      const rep = reps.find((r) => String(r._id || r.id) === e.target.value);
                      setVisitForm({
                        ...visitForm,
                        mrId: e.target.value,
                        mrName: rep?.name || '',
                        companyName: rep?.companyName || '',
                      });
                    }}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="">Select Active Medical Rep...</option>
                    {scopedReps
                      .filter(
                        (r) =>
                          (r.status || 'Active') === 'Active' ||
                          String(r._id || r.id) === String(visitForm.mrId)
                      )
                      .map((r) => (
                        <option key={r._id || r.id} value={r._id || r.id}>
                          {r.name} ({r.companyName})
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Doctor Visited
                  </label>
                  <select
                    value={visitForm.doctorId}
                    onChange={(e) => setVisitForm({ ...visitForm, doctorId: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="">General / Reception</option>
                    {doctorsList.map((doc) => (
                      <option key={doc._id || doc.id} value={doc._id || doc.id}>
                        {formatDoctorDisplay(doc.full_name || doc.name)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Visit Date *</label>
                  <input
                    required
                    type="date"
                    value={visitForm.visitDate}
                    onChange={(e) => setVisitForm({ ...visitForm, visitDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Time</label>
                  <input
                    type="time"
                    value={visitForm.visitTime}
                    onChange={(e) => setVisitForm({ ...visitForm, visitTime: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Purpose</label>
                  <select
                    value={visitForm.purpose}
                    onChange={(e) => setVisitForm({ ...visitForm, purpose: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
                  >
                    {VISIT_PURPOSES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
                  <select
                    value={visitForm.status}
                    onChange={(e) => setVisitForm({ ...visitForm, status: e.target.value })}
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-white"
                  >
                    {VISIT_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Samples Given */}
              <div className="border border-slate-200 rounded-xl p-4 bg-slate-50/70 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                    <Package className="w-4 h-4 text-amber-600" /> Samples Given
                  </span>
                  <button
                    type="button"
                    onClick={addSampleRow}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-cyan-700 hover:bg-cyan-50"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Sample
                  </button>
                </div>

                {visitForm.samplesGiven.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No samples added yet. Click &quot;Add Sample&quot; to log trial packs or products.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {visitForm.samplesGiven.map((row, idx) => (
                      <div key={idx} className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-center bg-white sm:bg-transparent p-2.5 sm:p-0 rounded-lg border sm:border-0 border-slate-200">
                        <input
                          type="text"
                          placeholder="Product name"
                          value={row.productName}
                          onChange={(e) => updateSampleRow(idx, 'productName', e.target.value)}
                          className="col-span-2 sm:col-span-4 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                        />
                        <input
                          type="number"
                          min="1"
                          placeholder="Qty"
                          value={row.quantity}
                          onChange={(e) => updateSampleRow(idx, 'quantity', e.target.value)}
                          className="col-span-1 sm:col-span-2 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                        />
                        <input
                          type="text"
                          placeholder="Batch #"
                          value={row.batchNo}
                          onChange={(e) => updateSampleRow(idx, 'batchNo', e.target.value)}
                          className="col-span-1 sm:col-span-2 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                        />
                        <input
                          type="date"
                          title="Expiry Date"
                          value={row.expiryDate}
                          onChange={(e) => updateSampleRow(idx, 'expiryDate', e.target.value)}
                          className="col-span-1 sm:col-span-2 px-2 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                        />
                        <div className="col-span-1 sm:col-span-1 flex items-center justify-center">
                          {row.sampleImage ? (
                            <div className="relative group">
                              <img
                                src={row.sampleImage}
                                alt="Sample"
                                onClick={() =>
                                  setPreviewSampleImage({
                                    src: row.sampleImage,
                                    title: row.productName || 'Sample Preview',
                                  })
                                }
                                className="w-8 h-8 rounded-lg object-cover border border-slate-200 cursor-pointer"
                              />
                              <button
                                type="button"
                                onClick={() => updateSampleRow(idx, 'sampleImage', '')}
                                title="Remove image"
                                className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-rose-600 text-white flex items-center justify-center text-[10px]"
                              >
                                <X className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          ) : (
                            <label
                              title="Upload sample image"
                              className="cursor-pointer inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg border border-dashed border-cyan-300 bg-cyan-50/70 text-cyan-700 hover:bg-cyan-100 text-[11px] font-semibold"
                            >
                              <ImagePlus className="w-3.5 h-3.5" />
                              <span className="sm:hidden">Photo</span>
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) =>
                                  handleSampleImageChange(idx, e.target.files?.[0])
                                }
                              />
                            </label>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeSampleRow(idx)}
                          className="col-span-2 sm:col-span-1 p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg justify-self-end sm:justify-self-center"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Discussion Notes
                  </label>
                  <textarea
                    rows={2}
                    value={visitForm.discussionNotes}
                    onChange={(e) =>
                      setVisitForm({ ...visitForm, discussionNotes: e.target.value })
                    }
                    placeholder="Key takeaways, pricing schemes, doctor feedback..."
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Next Follow-up
                  </label>
                  <input
                    type="date"
                    value={visitForm.nextFollowUpDate}
                    onChange={(e) =>
                      setVisitForm({ ...visitForm, nextFollowUpDate: e.target.value })
                    }
                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsVisitModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingVisit}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-teal-600 text-white text-sm font-semibold hover:from-cyan-700 hover:to-teal-700 disabled:opacity-60"
                >
                  {submittingVisit ? 'Saving...' : editingVisit ? 'Update Visit' : 'Save Visit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View MR Detail Modal */}
      {viewingMr && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[85vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{viewingMr.name}</h2>
                <p className="text-sm text-cyan-600 font-medium">{viewingMr.companyName}</p>
              </div>
              <button
                onClick={() => setViewingMr(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm bg-slate-50 rounded-xl p-4">
              <div>
                <span className="text-xs text-slate-500">Phone</span>
                <p className="font-medium text-slate-900">{viewingMr.phone || '—'}</p>
              </div>
              <div>
                <span className="text-xs text-slate-500">Email</span>
                <p className="font-medium text-slate-900">{viewingMr.email || '—'}</p>
              </div>
              <div>
                <span className="text-xs text-slate-500">Territory</span>
                <p className="font-medium text-slate-900">{viewingMr.territory || '—'}</p>
              </div>
              <div>
                <span className="text-xs text-slate-500">Assigned Doctor</span>
                <p className="font-medium text-slate-900">
                  {formatDoctorDisplay(viewingMr.assignedDoctorName)}
                </p>
              </div>
            </div>

            {viewingMr.notes && (
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Notes
                </h3>
                <p className="text-sm text-slate-700 bg-slate-50 rounded-xl p-3">
                  {viewingMr.notes}
                </p>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Recent Visits
                </h3>
                {canManage && (
                  <button
                    onClick={() => {
                      const rep = viewingMr;
                      setViewingMr(null);
                      openAddVisitModal(rep);
                    }}
                    className="text-xs font-semibold text-cyan-600 hover:underline"
                  >
                    + Log Visit
                  </button>
                )}
              </div>
              <div className="space-y-2">
                {scopedVisits
                  .filter(
                    (v) =>
                      String(v.mrId || v.mr?._id) === String(viewingMr._id || viewingMr.id)
                  )
                  .slice(0, 5)
                  .map((v) => (
                    <div
                      key={v._id || v.id}
                      className="flex items-center justify-between p-2.5 rounded-xl border border-slate-100 bg-slate-50/50 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-slate-800">{v.purpose}</span>
                        <span className="text-slate-500 ml-2">{formatDate(v.visitDate)}</span>
                      </div>
                      <span className="font-semibold text-cyan-700">{v.status}</span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Sample Image Preview Lightbox */}
      {previewSampleImage && (
        <div
          onClick={() => setPreviewSampleImage(null)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/75 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 truncate">
                  {previewSampleImage.title}
                </h3>
                {(previewSampleImage.quantity || previewSampleImage.batchNo) && (
                  <p className="text-xs text-slate-500 mt-0.5">
                    {previewSampleImage.quantity ? `Qty: ${previewSampleImage.quantity}` : ''}
                    {previewSampleImage.quantity && previewSampleImage.batchNo ? ' • ' : ''}
                    {previewSampleImage.batchNo ? `Batch: ${previewSampleImage.batchNo}` : ''}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPreviewSampleImage(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-slate-50 flex items-center justify-center">
              <img
                src={previewSampleImage.src}
                alt={previewSampleImage.title}
                className="max-h-[65vh] w-auto rounded-xl object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const MedicalReps = () => (
  <MRErrorBoundary>
    <MedicalRepsContent />
  </MRErrorBoundary>
);
