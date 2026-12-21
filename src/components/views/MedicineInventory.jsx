import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  CalendarClock,
  CheckCircle2,
  Download,
  Edit2,
  History,
  IndianRupee,
  List,
  MapPin,
  Minus,
  Package,
  PackagePlus,
  Pill,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { AppointmentKpi } from './SharedKpis';
import {
  INVENTORY_DOSAGE_FORMS,
  INVENTORY_FREQUENCIES,
  INVENTORY_MEAL_TIMINGS,
  INVENTORY_ROUTES,
  INVENTORY_UNITS,
  LEDGER_TYPES,
  MEDICINE_CATEGORIES,
  SCHEDULE_TYPES,
  addInventoryItem,
  adjustInventoryStock,
  bulkImportInventoryItems,
  deleteInventoryItem,
  exportInventoryToCsv,
  exportLedgerToCsv,
  getCsvTemplateContent,
  getDaysToExpiry,
  getStockStatus,
  isExpired,
  isExpiringSoon,
  loadInventory,
  loadSampleInventory,
  loadStockLedger,
  parseInventoryCsv,
  updateInventoryItem,
} from '../../services/inventory';

const EMPTY_FORM = {
  sku: '',
  brandName: '',
  genericName: '',
  category: 'General',
  scheduleType: 'Rx',
  manufacturer: '',
  supplier: '',
  rackLocation: '',
  hsnCode: '3004',
  gstPercent: 12,
  strength: '',
  dosageForm: 'Tablet',
  route: 'Oral',
  stockQty: 0,
  unit: 'Strips',
  minStockLevel: 10,
  purchasePrice: '',
  price: '',
  batchNumber: '',
  expiryDate: '',
  status: 'active',
  defaultDosage: '1 tablet',
  defaultFrequency: 'TDS',
  defaultTiming: 'After Food',
  defaultInstructions: '',
};

const STOCK_BADGE = {
  IN_STOCK: { label: 'In Stock', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  LOW: { label: 'Low Stock', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  OUT: { label: 'Out of Stock', className: 'bg-rose-50 text-rose-700 border-rose-200' },
};

const SCHEDULE_BADGE = {
  OTC: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rx: 'bg-blue-50 text-blue-700 border-blue-200',
  'Schedule H': 'bg-amber-50 text-amber-700 border-amber-200',
  'Schedule H1': 'bg-rose-50 text-rose-700 border-rose-200',
};

const downloadCsvFile = (filename, csvContent) => {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const MedicineInventory = () => {
  const [items, setItems] = useState([]);
  const [ledger, setLedger] = useState([]);
  const [activeTab, setActiveTab] = useState('catalog'); // catalog | low-stock | expiry | ledger
  const [viewMode, setViewMode] = useState('grouped'); // grouped | list

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [formFilter, setFormFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [stockFilter, setStockFilter] = useState('ALL');
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerTypeFilter, setLedgerTypeFilter] = useState('ALL');

  // Add/Edit Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  // Restock / Adjust Modal
  const [adjustModalItem, setAdjustModalItem] = useState(null);
  const [adjustMode, setAdjustMode] = useState('RESTOCK'); // RESTOCK | ADJUSTMENT_IN | ADJUSTMENT_OUT | EXPIRED_WRITE_OFF
  const [adjustQty, setAdjustQty] = useState(10);
  const [adjustBatch, setAdjustBatch] = useState('');
  const [adjustExpiry, setAdjustExpiry] = useState('');
  const [adjustReference, setAdjustReference] = useState('');
  const [adjustNote, setAdjustNote] = useState('');

  // CSV Import Modal
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importPreview, setImportPreview] = useState([]);
  const [importErrors, setImportErrors] = useState([]);
  const csvInputRef = useRef(null);

  const refreshAll = () => {
    setItems(loadInventory());
    setLedger(loadStockLedger());
  };

  useEffect(() => {
    refreshAll();
    const handleSync = () => refreshAll();
    window.addEventListener('medicineInventoryUpdated', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('medicineInventoryUpdated', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  // KPI metrics
  const kpis = useMemo(() => {
    const activeItems = items.filter((i) => i.status !== 'discontinued');
    const totalBrands = activeItems.length;
    const uniqueGenerics = new Set(
      activeItems.map((i) => (i.genericName || '').trim().toLowerCase()).filter(Boolean)
    ).size;
    const lowStock = activeItems.filter((i) => {
      const st = getStockStatus(i);
      return st === 'LOW' || st === 'OUT';
    }).length;
    const expiringCount = activeItems.filter(
      (i) => i.expiryDate && (isExpired(i.expiryDate) || isExpiringSoon(i.expiryDate, 90))
    ).length;
    const mrpValue = activeItems.reduce(
      (sum, i) => sum + (Number(i.stockQty) || 0) * (Number(i.price) || 0),
      0
    );
    return { totalBrands, uniqueGenerics, lowStock, expiringCount, mrpValue };
  }, [items]);

  const existingGenericNames = useMemo(() => {
    const set = new Set();
    items.forEach((i) => {
      if (i.genericName) set.add(i.genericName.trim());
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [items]);

  // Catalog filtered items
  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return items.filter((item) => {
      const matchesSearch =
        !q ||
        (item.brandName || '').toLowerCase().includes(q) ||
        (item.genericName || '').toLowerCase().includes(q) ||
        (item.manufacturer || '').toLowerCase().includes(q) ||
        (item.supplier || '').toLowerCase().includes(q) ||
        (item.sku || '').toLowerCase().includes(q) ||
        (item.strength || '').toLowerCase().includes(q) ||
        (item.batchNumber || '').toLowerCase().includes(q);

      const matchesForm = formFilter === 'ALL' || item.dosageForm === formFilter;
      const matchesCat = categoryFilter === 'ALL' || item.category === categoryFilter;
      const st = getStockStatus(item);
      const matchesStock = stockFilter === 'ALL' || st === stockFilter;

      return matchesSearch && matchesForm && matchesCat && matchesStock;
    });
  }, [items, searchTerm, formFilter, categoryFilter, stockFilter]);

  const groupedByGeneric = useMemo(() => {
    const map = new Map();
    filteredItems.forEach((item) => {
      const key = (item.genericName || 'Uncategorized').trim();
      const mapKey = key.toLowerCase();
      if (!map.has(mapKey)) {
        map.set(mapKey, { genericName: key, category: item.category || 'General', brands: [] });
      }
      map.get(mapKey).brands.push(item);
    });
    return Array.from(map.values())
      .map((group) => ({
        ...group,
        totalStock: group.brands.reduce((acc, b) => acc + (Number(b.stockQty) || 0), 0),
        brands: group.brands.sort((a, b) => (a.brandName || '').localeCompare(b.brandName || '')),
      }))
      .sort((a, b) => a.genericName.localeCompare(b.genericName));
  }, [filteredItems]);

  const lowStockItems = useMemo(() => {
    return items
      .filter((i) => i.status !== 'discontinued' && ['LOW', 'OUT'].includes(getStockStatus(i)))
      .sort((a, b) => (Number(a.stockQty) || 0) - (Number(b.stockQty) || 0));
  }, [items]);

  const expiryItems = useMemo(() => {
    return items
      .filter((i) => i.expiryDate && (isExpired(i.expiryDate) || isExpiringSoon(i.expiryDate, 90)))
      .sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime());
  }, [items]);

  const filteredLedger = useMemo(() => {
    const q = ledgerSearch.trim().toLowerCase();
    return ledger.filter((entry) => {
      const matchesType = ledgerTypeFilter === 'ALL' || entry.type === ledgerTypeFilter;
      const matchesSearch =
        !q ||
        (entry.brandName || '').toLowerCase().includes(q) ||
        (entry.genericName || '').toLowerCase().includes(q) ||
        (entry.reference || '').toLowerCase().includes(q) ||
        (entry.note || '').toLowerCase().includes(q) ||
        (entry.performedBy || '').toLowerCase().includes(q);
      return matchesType && matchesSearch;
    });
  }, [ledger, ledgerSearch, ledgerTypeFilter]);

  // Handlers
  const openAddModal = (prefillGeneric = '', prefillCategory = 'General') => {
    setEditingItem(null);
    setFormData({
      ...EMPTY_FORM,
      genericName: prefillGeneric,
      category: prefillCategory,
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setFormData({
      ...EMPTY_FORM,
      ...item,
      price: item.price ?? '',
      purchasePrice: item.purchasePrice ?? '',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const openAdjustModal = (item, defaultMode = 'RESTOCK') => {
    setAdjustModalItem(item);
    setAdjustMode(defaultMode);
    setAdjustQty(defaultMode === 'EXPIRED_WRITE_OFF' ? Math.max(1, item.stockQty || 1) : 20);
    setAdjustBatch(item.batchNumber || '');
    setAdjustExpiry(item.expiryDate || '');
    setAdjustReference('');
    setAdjustNote('');
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!formData.brandName.trim()) {
      setFormError('Brand Name is required (e.g. Dolo 650, Crocin Advance).');
      return;
    }
    if (!formData.genericName.trim()) {
      setFormError('Generic / Salt Name is required (e.g. Paracetamol).');
      return;
    }

    if (editingItem) {
      updateInventoryItem(editingItem.id, formData);
      toast.success(`Updated ${formData.brandName.trim()}`);
    } else {
      addInventoryItem(formData, { source: 'Added via Inventory Catalog' });
      toast.success(`Added ${formData.brandName.trim()} to inventory`);
    }

    setIsModalOpen(false);
    setEditingItem(null);
    refreshAll();
  };

  const handleApplyAdjustment = (e) => {
    e.preventDefault();
    if (!adjustModalItem) return;
    const qty = Math.max(1, Number(adjustQty) || 0);
    const isOut = adjustMode === 'ADJUSTMENT_OUT' || adjustMode === 'EXPIRED_WRITE_OFF';
    const delta = isOut ? -qty : qty;

    adjustInventoryStock(adjustModalItem.id, delta, {
      type: adjustMode,
      batchNumber: adjustBatch,
      expiryDate: adjustExpiry,
      reference: adjustReference || (adjustMode === 'RESTOCK' ? 'PO-RESTOCK' : 'MANUAL'),
      note:
        adjustNote ||
        (adjustMode === 'RESTOCK'
          ? 'Stock replenished'
          : adjustMode === 'EXPIRED_WRITE_OFF'
          ? 'Expired / damaged stock write-off'
          : 'Manual stock adjustment'),
    });

    toast.success(
      `${adjustModalItem.brandName} stock updated (${delta > 0 ? `+${delta}` : delta})`
    );
    setAdjustModalItem(null);
    refreshAll();
  };

  const handleDelete = (item) => {
    if (!window.confirm(`Remove "${item.brandName}" (${item.genericName}) from inventory?`)) return;
    deleteInventoryItem(item.id);
    toast.success(`Removed ${item.brandName}`);
    refreshAll();
  };

  const handleQuickDelta = (item, delta) => {
    adjustInventoryStock(item.id, delta, {
      type: delta > 0 ? 'ADJUSTMENT_IN' : 'ADJUSTMENT_OUT',
      reference: 'QUICK-ADJ',
      note: 'Quick +/- button adjustment',
    });
    refreshAll();
  };

  const handleExportCatalog = () => {
    const csv = exportInventoryToCsv(items);
    downloadCsvFile(`medicine-inventory-${new Date().toISOString().split('T')[0]}.csv`, csv);
    toast.success('Inventory catalog exported as CSV');
  };

  const handleExportLedger = () => {
    const csv = exportLedgerToCsv(filteredLedger);
    downloadCsvFile(`stock-ledger-${new Date().toISOString().split('T')[0]}.csv`, csv);
    toast.success('Stock ledger exported as CSV');
  };

  const handleDownloadTemplate = () => {
    downloadCsvFile('medicine-inventory-template.csv', getCsvTemplateContent());
  };

  const handleCsvFileSelected = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const { items: parsed, errors } = parseInventoryCsv(ev.target?.result || '');
      setImportPreview(parsed);
      setImportErrors(errors);
    };
    reader.readAsText(file);
    if (csvInputRef.current) csvInputRef.current.value = '';
  };

  const handleConfirmImport = () => {
    if (importPreview.length === 0) return;
    const count = bulkImportInventoryItems(importPreview);
    toast.success(`Imported ${count} medicine brand(s) into inventory`);
    setImportPreview([]);
    setImportErrors([]);
    setIsImportOpen(false);
    refreshAll();
  };

  const renderExpiryBadge = (expiryDate) => {
    if (!expiryDate) return <span className="text-slate-400 text-xs">—</span>;
    const days = getDaysToExpiry(expiryDate);
    const formatted = new Date(expiryDate).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    if (days !== null && days < 0) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
          Expired • {formatted}
        </span>
      );
    }
    if (days !== null && days <= 90) {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
          {days}d left • {formatted}
        </span>
      );
    }
    return <span className="text-xs font-medium text-slate-600">{formatted}</span>;
  };

  return (
    <div className="p-3 sm:p-4 md:p-6 max-w-[1600px] mx-auto space-y-4 pb-28 sm:pb-32 md:pb-6 animate-[fadeIn_0.5s_ease-out]">
      {/* Hero Header */}
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-slate-900 to-cyan-950 text-white rounded-3xl p-5 sm:p-7 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-5 shadow-[0_14px_38px_rgba(15,23,42,0.16)] border border-slate-800/80">
        {/* Decorative ambient lights */}
        <div className="pointer-events-none absolute -top-24 -right-20 w-72 h-72 rounded-full bg-cyan-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 w-64 h-64 rounded-full bg-teal-500/15 blur-3xl" />

        <div className="relative z-10">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-cyan-400 to-teal-500 text-slate-950 flex items-center justify-center shadow-lg shadow-cyan-500/30">
              <Package className="w-5 h-5 stroke-[2.25]" />
            </div>
            <h2 className="text-xl sm:text-2xl md:text-3xl font-black tracking-tight text-white">
              Medicine Inventory
            </h2>
            <span className="text-[10px] sm:text-xs px-2.5 py-0.5 rounded-full bg-cyan-400/15 text-cyan-200 font-bold border border-cyan-400/30 backdrop-blur-xs">
              Pharmacy &amp; Stock Control
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-300/90 mt-2 font-medium max-w-2xl">
            Multi-brand generic catalog, batch &amp; expiry tracking, audit ledger, and instant autocomplete sync with doctor prescriptions.
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2 w-full lg:w-auto justify-end">
          <button
            type="button"
            onClick={() => setIsImportOpen(true)}
            className="px-3.5 py-2.5 bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl text-white text-xs font-bold flex items-center gap-1.5 backdrop-blur-xs transition-all cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-cyan-300" /> Import CSV
          </button>

          <button
            type="button"
            onClick={handleExportCatalog}
            className="px-3.5 py-2.5 bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl text-white text-xs font-bold flex items-center gap-1.5 backdrop-blur-xs transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-teal-300" /> Export CSV
          </button>

          <button
            type="button"
            onClick={refreshAll}
            className="p-2.5 bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl text-white transition-all cursor-pointer backdrop-blur-xs"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => openAddModal()}
            className="px-4 py-2.5 bg-gradient-to-r from-cyan-400 to-teal-400 hover:from-cyan-300 hover:to-teal-300 text-slate-950 rounded-xl text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/30 transition-all cursor-pointer whitespace-nowrap active:scale-95"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" /> Add Medicine Brand
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <AppointmentKpi
          title="Active Brands"
          value={String(kpis.totalBrands)}
          subtext={`${kpis.uniqueGenerics} generic groups`}
          icon={Package}
          accent="cyan"
        />
        <AppointmentKpi
          title="Stock Value (MRP)"
          value={`₹${kpis.mrpValue.toLocaleString('en-IN')}`}
          subtext="Estimated retail inventory"
          icon={IndianRupee}
          accent="emerald"
        />
        <AppointmentKpi
          title="Low / Out of Stock"
          value={String(kpis.lowStock)}
          subtext="Action required to reorder"
          icon={AlertTriangle}
          accent="amber"
        />
        <AppointmentKpi
          title="Expiry Alerts (90d)"
          value={String(kpis.expiringCount)}
          subtext="Expired or expiring soon"
          icon={CalendarClock}
          accent="rose"
        />
      </div>

      {/* Main Module Card with Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden flex flex-col min-h-[440px]">
        {/* Navigation Tabs */}
        <div className="px-3 sm:px-4 pt-3 border-b border-slate-200 bg-slate-50/70 flex items-center gap-1.5 overflow-x-auto scrollbar-none">
          {[
            { id: 'catalog', label: 'Catalog & Brands', count: items.length, icon: Boxes },
            { id: 'low-stock', label: 'Low Stock & Reorder', count: lowStockItems.length, icon: AlertTriangle, alert: lowStockItems.length > 0 },
            { id: 'expiry', label: 'Expiry Tracker', count: expiryItems.length, icon: CalendarClock, alert: expiryItems.length > 0 },
            { id: 'ledger', label: 'Stock Ledger', count: ledger.length, icon: History },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-3 rounded-t-xl text-[13px] font-bold flex items-center gap-2 whitespace-nowrap transition-all border-b-2 cursor-pointer ${
                  active
                    ? 'bg-white text-cyan-700 border-cyan-600 shadow-2xs'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-white/60'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                    active
                      ? 'bg-cyan-100 text-cyan-800'
                      : tab.alert
                      ? 'bg-amber-100 text-amber-800'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* ==================== TAB 1: CATALOG ==================== */}
        {activeTab === 'catalog' && (
          <>
            <div className="p-3.5 sm:p-4 border-b border-slate-200/80 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between bg-slate-50/40">
              <div className="relative flex-1 max-w-md w-full">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search brand, generic (e.g. Paracetamol), SKU, supplier..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 font-medium"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none cursor-pointer"
                >
                  <option value="ALL">All Categories</option>
                  {MEDICINE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>

                <select
                  value={formFilter}
                  onChange={(e) => setFormFilter(e.target.value)}
                  className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none cursor-pointer"
                >
                  <option value="ALL">All Forms</option>
                  {INVENTORY_DOSAGE_FORMS.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>

                <select
                  value={stockFilter}
                  onChange={(e) => setStockFilter(e.target.value)}
                  className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none cursor-pointer"
                >
                  <option value="ALL">All Stock</option>
                  <option value="IN_STOCK">In Stock</option>
                  <option value="LOW">Low Stock</option>
                  <option value="OUT">Out of Stock</option>
                </select>

                <div className="flex items-center bg-slate-200/80 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setViewMode('grouped')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                      viewMode === 'grouped' ? 'bg-white text-cyan-700 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    <Boxes className="w-3.5 h-3.5" /> Grouped
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                      viewMode === 'list' ? 'bg-white text-cyan-700 shadow-2xs' : 'text-slate-600'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" /> Table
                  </button>
                </div>
              </div>
            </div>

            <div className="flex-1 p-3 sm:p-4">
              {filteredItems.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center px-4">
                  <div className="w-14 h-14 bg-cyan-50 text-cyan-600 rounded-2xl flex items-center justify-center mb-4 border border-cyan-100">
                    <Pill className="w-7 h-7" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900">
                    {items.length === 0 ? 'No Medicines in Inventory' : 'No Matching Medicines Found'}
                  </h3>
                  <p className="text-xs text-slate-500 max-w-md mt-1">
                    {items.length === 0
                      ? 'Add medicine brands manually, import from CSV, or load our starter sample catalog.'
                      : 'Try adjusting your search query or filters.'}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => openAddModal()}
                      className="px-4 py-2.5 bg-gradient-to-r from-cyan-600 to-teal-600 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> Add Medicine Brand
                    </button>
                    {items.length === 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          loadSampleInventory();
                          toast.success('Sample catalog loaded');
                          refreshAll();
                        }}
                        className="px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="w-4 h-4 text-cyan-600" /> Load Sample Brands
                      </button>
                    )}
                  </div>
                </div>
              ) : viewMode === 'grouped' ? (
                <div className="space-y-4">
                  {groupedByGeneric.map((group) => (
                    <div
                      key={group.genericName}
                      className="border border-slate-200/90 rounded-2xl overflow-hidden bg-white shadow-2xs"
                    >
                      <div className="px-4 py-3 bg-gradient-to-r from-slate-50 to-cyan-50/40 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-cyan-600/10 text-cyan-700 flex items-center justify-center">
                            <Pill className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="text-base font-extrabold text-slate-900">
                                {group.genericName}
                              </h3>
                              <span className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-600">
                                {group.category}
                              </span>
                            </div>
                            <p className="text-xs font-medium text-slate-500 mt-0.5">
                              {group.brands.length} {group.brands.length === 1 ? 'brand' : 'brands'} &bull; Combined stock: <strong className="text-slate-700">{group.totalStock} units</strong>
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => openAddModal(group.genericName, group.category)}
                          className="px-3 py-1.5 bg-white hover:bg-cyan-50 border border-cyan-200 text-cyan-700 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add Brand
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 p-3.5 bg-slate-50/40">
                        {group.brands.map((item) => {
                          const status = getStockStatus(item);
                          const badge = STOCK_BADGE[status];
                          const schedClass = SCHEDULE_BADGE[item.scheduleType] || SCHEDULE_BADGE.Rx;
                          return (
                            <div
                              key={item.id}
                              className={`bg-white border rounded-xl p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                                item.status === 'discontinued'
                                  ? 'border-slate-200 opacity-65'
                                  : 'border-slate-200/90 hover:border-cyan-300'
                              }`}
                            >
                              <div className="space-y-2">
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <h4 className="font-extrabold text-slate-900 text-[15px] truncate">
                                        {item.brandName}
                                      </h4>
                                      {item.strength && (
                                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-bold">
                                          {item.strength}
                                        </span>
                                      )}
                                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${schedClass}`}>
                                        {item.scheduleType}
                                      </span>
                                    </div>
                                    <p className="text-xs font-medium text-slate-500 truncate mt-1">
                                      {item.dosageForm} &bull; {item.route}
                                      {item.manufacturer ? ` • ${item.manufacturer}` : ''}
                                    </p>
                                  </div>
                                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border shrink-0 ${badge.className}`}>
                                    {badge.label}
                                  </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                                  {item.price !== '' && (
                                    <span className="font-bold text-slate-900">
                                      MRP ₹{item.price}
                                      {item.gstPercent ? (
                                        <span className="font-medium text-slate-400"> (GST {item.gstPercent}%)</span>
                                      ) : null}
                                    </span>
                                  )}
                                  {item.sku && (
                                    <span className="font-mono text-[10px] text-slate-400">{item.sku}</span>
                                  )}
                                  {item.rackLocation && (
                                    <span className="inline-flex items-center gap-0.5 text-slate-600 font-medium">
                                      <MapPin className="w-3 h-3 text-slate-400" /> {item.rackLocation}
                                    </span>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600">
                                  {item.batchNumber && (
                                    <span>Batch: <strong className="text-slate-800">{item.batchNumber}</strong></span>
                                  )}
                                  {item.expiryDate && <span>Exp: {renderExpiryBadge(item.expiryDate)}</span>}
                                </div>

                                {/* Visual Stock Level Bar */}
                                {(() => {
                                  const target = Math.max(10, (Number(item.minStockLevel) || 10) * 3);
                                  const pct = Math.min(100, Math.round(((Number(item.stockQty) || 0) / target) * 100));
                                  const barColor =
                                    status === 'OUT'
                                      ? 'bg-rose-500'
                                      : status === 'LOW'
                                      ? 'bg-amber-500'
                                      : 'bg-gradient-to-r from-cyan-500 to-emerald-500';
                                  return (
                                    <div className="pt-1">
                                      <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                                        <div
                                          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                                          style={{ width: `${Math.max(status === 'OUT' ? 0 : 6, pct)}%` }}
                                        />
                                      </div>
                                    </div>
                                  );
                                })()}
                              </div>

                              <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => handleQuickDelta(item, -1)}
                                    className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center cursor-pointer"
                                    title="Decrease stock by 1"
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </button>
                                  <span className="min-w-[56px] text-center text-xs font-extrabold text-slate-900">
                                    {item.stockQty}{' '}
                                    <span className="font-medium text-slate-500 text-[10px]">{item.unit}</span>
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleQuickDelta(item, 1)}
                                    className="w-7 h-7 rounded-lg bg-cyan-50 hover:bg-cyan-100 text-cyan-700 border border-cyan-200 flex items-center justify-center cursor-pointer"
                                    title="Increase stock by 1"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => openAdjustModal(item, 'RESTOCK')}
                                    className="px-2 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                                    title="Restock / Adjust batch"
                                  >
                                    <PackagePlus className="w-3 h-3" /> Restock
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(item)}
                                    className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg cursor-pointer"
                                    title="Edit Brand"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDelete(item)}
                                    className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                                    title="Delete Brand"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200/80 rounded-2xl">
                  <table className="w-full text-left text-sm border-collapse">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-black text-slate-500 uppercase tracking-wider">
                        <th className="py-3 px-4">Brand / SKU</th>
                        <th className="py-3 px-4">Generic / Category</th>
                        <th className="py-3 px-4">Form &amp; Rack</th>
                        <th className="py-3 px-4">Stock</th>
                        <th className="py-3 px-4">Cost / MRP</th>
                        <th className="py-3 px-4">Batch / Expiry</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredItems.map((item) => {
                        const status = getStockStatus(item);
                        const badge = STOCK_BADGE[status];
                        return (
                          <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3 px-4">
                              <div className="font-extrabold text-slate-900">{item.brandName}</div>
                              <div className="text-[10px] font-mono text-slate-400">
                                {item.sku} {item.manufacturer ? `• ${item.manufacturer}` : ''}
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-semibold text-cyan-800">{item.genericName}</div>
                              <div className="text-[10px] text-slate-500">{item.category}</div>
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-700 font-medium">
                              <div>{item.dosageForm} {item.strength ? `• ${item.strength}` : ''}</div>
                              {item.rackLocation && (
                                <div className="text-[10px] text-slate-400">{item.rackLocation}</div>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-bold text-slate-900 text-xs">
                                {item.stockQty} {item.unit}
                              </div>
                              <div className="text-[10px] text-slate-400">Min: {item.minStockLevel}</div>
                            </td>
                            <td className="py-3 px-4 text-xs">
                              <div className="font-bold text-slate-900">
                                {item.price !== '' ? `₹${item.price}` : '—'}
                              </div>
                              {item.purchasePrice !== '' && (
                                <div className="text-[10px] text-slate-400">Cost: ₹{item.purchasePrice}</div>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              <div className="text-[11px] font-medium text-slate-700">{item.batchNumber || '—'}</div>
                              <div className="mt-0.5">{renderExpiryBadge(item.expiryDate)}</div>
                            </td>
                            <td className="py-3 px-4">
                              <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${badge.className}`}>
                                {badge.label}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => openAdjustModal(item, 'RESTOCK')}
                                  className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg cursor-pointer"
                                  title="Restock"
                                >
                                  <PackagePlus className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditModal(item)}
                                  className="p-2 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg cursor-pointer"
                                  title="Edit"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(item)}
                                  className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                                  title="Delete"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {/* ==================== TAB 2: LOW STOCK & REORDER ==================== */}
        {activeTab === 'low-stock' && (
          <div className="p-4">
            {lowStockItems.length === 0 ? (
              <div className="py-16 text-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                <h3 className="text-base font-bold text-slate-900">All Stock Levels Healthy</h3>
                <p className="text-xs text-slate-500 mt-1">
                  No medicine brands are currently below their minimum reorder threshold.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-amber-50/70 border-b border-amber-100 text-[11px] font-black text-amber-800 uppercase tracking-wider">
                      <th className="py-3 px-4">Brand / Generic</th>
                      <th className="py-3 px-4">Supplier</th>
                      <th className="py-3 px-4">Current Stock</th>
                      <th className="py-3 px-4">Min Level</th>
                      <th className="py-3 px-4">Suggested Reorder</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {lowStockItems.map((item) => {
                      const suggested = Math.max(10, (Number(item.minStockLevel) || 10) * 2 - (Number(item.stockQty) || 0));
                      return (
                        <tr key={item.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4">
                            <div className="font-extrabold text-slate-900">{item.brandName} {item.strength}</div>
                            <div className="text-xs text-cyan-700 font-semibold">{item.genericName}</div>
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600">{item.supplier || item.manufacturer || '—'}</td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-extrabold border ${STOCK_BADGE[getStockStatus(item)].className}`}>
                              {item.stockQty} {item.unit}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-xs font-bold text-slate-700">{item.minStockLevel} {item.unit}</td>
                          <td className="py-3 px-4 text-xs font-extrabold text-cyan-700">+{suggested} {item.unit}</td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => openAdjustModal(item, 'RESTOCK')}
                              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <PackagePlus className="w-3.5 h-3.5" /> Restock Now
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 3: EXPIRY TRACKER ==================== */}
        {activeTab === 'expiry' && (
          <div className="p-4">
            {expiryItems.length === 0 ? (
              <div className="py-16 text-center">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                <h3 className="text-base font-bold text-slate-900">No Upcoming Expiries</h3>
                <p className="text-xs text-slate-500 mt-1">
                  No stored medicine batches are expired or expiring within the next 90 days.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="bg-rose-50/60 border-b border-rose-100 text-[11px] font-black text-rose-800 uppercase tracking-wider">
                      <th className="py-3 px-4">Brand / Generic</th>
                      <th className="py-3 px-4">Batch</th>
                      <th className="py-3 px-4">Stock On Hand</th>
                      <th className="py-3 px-4">Expiry Status</th>
                      <th className="py-3 px-4">At-Risk Value</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {expiryItems.map((item) => {
                      const riskVal = (Number(item.stockQty) || 0) * (Number(item.price) || 0);
                      return (
                        <tr key={item.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4">
                            <div className="font-extrabold text-slate-900">{item.brandName}</div>
                            <div className="text-xs text-slate-500">{item.genericName}</div>
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-slate-700">{item.batchNumber || '—'}</td>
                          <td className="py-3 px-4 font-bold text-xs text-slate-900">{item.stockQty} {item.unit}</td>
                          <td className="py-3 px-4">{renderExpiryBadge(item.expiryDate)}</td>
                          <td className="py-3 px-4 font-bold text-xs text-slate-800">₹{riskVal.toLocaleString('en-IN')}</td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => openAdjustModal(item, 'EXPIRED_WRITE_OFF')}
                              className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold cursor-pointer"
                            >
                              Write Off
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 4: STOCK LEDGER ==================== */}
        {activeTab === 'ledger' && (
          <div className="p-4 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5 justify-between items-stretch sm:items-center">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search ledger by medicine, reference, patient, user..."
                  value={ledgerSearch}
                  onChange={(e) => setLedgerSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium outline-none"
                />
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={ledgerTypeFilter}
                  onChange={(e) => setLedgerTypeFilter(e.target.value)}
                  className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none cursor-pointer"
                >
                  <option value="ALL">All Movements</option>
                  {Object.entries(LEDGER_TYPES).map(([k, v]) => (
                    <option key={k} value={k}>{v.label}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleExportLedger}
                  className="px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Export Ledger
                </button>
              </div>
            </div>

            {filteredLedger.length === 0 ? (
              <div className="py-14 text-center text-xs text-slate-500">
                No stock movement entries found yet.
              </div>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-2xl">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-black text-slate-500 uppercase tracking-wider">
                      <th className="py-2.5 px-3.5">Date &amp; Time</th>
                      <th className="py-2.5 px-3.5">Medicine</th>
                      <th className="py-2.5 px-3.5">Movement</th>
                      <th className="py-2.5 px-3.5">Qty Change</th>
                      <th className="py-2.5 px-3.5">Balance</th>
                      <th className="py-2.5 px-3.5">Ref / Note</th>
                      <th className="py-2.5 px-3.5">By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredLedger.map((entry) => {
                      const meta = LEDGER_TYPES[entry.type] || LEDGER_TYPES.ADJUSTMENT_IN;
                      const isPositive = entry.qtyChange >= 0;
                      return (
                        <tr key={entry.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3.5 whitespace-nowrap text-slate-500 font-medium">
                            {new Date(entry.timestamp).toLocaleString('en-GB', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </td>
                          <td className="py-2.5 px-3.5">
                            <div className="font-bold text-slate-900">{entry.brandName}</div>
                            <div className="text-[10px] text-slate-500">{entry.genericName}</div>
                          </td>
                          <td className="py-2.5 px-3.5 whitespace-nowrap">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${meta.badgeClass}`}>
                              {meta.label}
                            </span>
                          </td>
                          <td className="py-2.5 px-3.5 font-extrabold whitespace-nowrap">
                            <span className={`inline-flex items-center gap-0.5 ${isPositive ? 'text-emerald-700' : 'text-rose-700'}`}>
                              {isPositive ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                              {isPositive ? `+${entry.qtyChange}` : entry.qtyChange} {entry.unit}
                            </span>
                          </td>
                          <td className="py-2.5 px-3.5 whitespace-nowrap text-slate-600 font-semibold">
                            {entry.previousQty} → <strong className="text-slate-900">{entry.newQty}</strong>
                          </td>
                          <td className="py-2.5 px-3.5">
                            <div className="font-mono text-[10px] font-bold text-slate-700">{entry.reference || '—'}</div>
                            {entry.note && <div className="text-[10px] text-slate-500">{entry.note}</div>}
                          </td>
                          <td className="py-2.5 px-3.5 text-slate-600 font-medium whitespace-nowrap">
                            {entry.performedBy}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ==================== MODAL: ADD / EDIT BRAND ==================== */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white w-full sm:max-w-3xl rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92dvh]">
            <div className="px-5 py-4 bg-gradient-to-r from-cyan-600 to-teal-600 text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                  <Pill className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold">
                    {editingItem ? 'Edit Medicine Brand' : 'Add Medicine Brand'}
                  </h3>
                  <p className="text-[11px] text-cyan-100 font-medium">
                    Instantly searchable inside Doctor Prescriptions
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 overflow-y-auto space-y-4 flex-1 bg-slate-50/40">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-1">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Brand Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dolo 650"
                    value={formData.brandName}
                    onChange={(e) => setFormData({ ...formData, brandName: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none focus:border-cyan-500"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Generic / Salt Name *</label>
                  <input
                    type="text"
                    required
                    list="inv-generics"
                    placeholder="e.g. Paracetamol"
                    value={formData.genericName}
                    onChange={(e) => setFormData({ ...formData, genericName: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 outline-none focus:border-cyan-500"
                  />
                  <datalist id="inv-generics">
                    {existingGenericNames.map((g) => (
                      <option key={g} value={g} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Strength</label>
                  <input
                    type="text"
                    placeholder="e.g. 650mg, 0.05%"
                    value={formData.strength}
                    onChange={(e) => setFormData({ ...formData, strength: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold outline-none"
                  >
                    {MEDICINE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Dosage Form</label>
                  <select
                    value={formData.dosageForm}
                    onChange={(e) => setFormData({ ...formData, dosageForm: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold outline-none"
                  >
                    {INVENTORY_DOSAGE_FORMS.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Route</label>
                  <select
                    value={formData.route}
                    onChange={(e) => setFormData({ ...formData, route: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold outline-none"
                  >
                    {INVENTORY_ROUTES.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Manufacturer</label>
                  <input
                    type="text"
                    placeholder="e.g. Micro Labs Ltd"
                    value={formData.manufacturer}
                    onChange={(e) => setFormData({ ...formData, manufacturer: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Supplier / Distributor</label>
                  <input
                    type="text"
                    placeholder="e.g. Apex Pharma"
                    value={formData.supplier}
                    onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Schedule / Rx Type</label>
                  <select
                    value={formData.scheduleType}
                    onChange={(e) => setFormData({ ...formData, scheduleType: e.target.value })}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold outline-none"
                  >
                    {SCHEDULE_TYPES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Stock, Tax, Pricing & Location */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
                <h4 className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                  Stock, Batch, Location &amp; Tax (HSN / GST)
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Stock Qty</label>
                    <input
                      type="number"
                      min="0"
                      value={formData.stockQty}
                      onChange={(e) => setFormData({ ...formData, stockQty: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Unit</label>
                    <select
                      value={formData.unit}
                      onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none"
                    >
                      {INVENTORY_UNITS.map((u) => (
                        <option key={u} value={u}>{u}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Low Stock Alert</label>
                    <input
                      type="number"
                      min="0"
                      value={formData.minStockLevel}
                      onChange={(e) => setFormData({ ...formData, minStockLevel: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Rack / Shelf</label>
                    <input
                      type="text"
                      placeholder="Rack A - S1"
                      value={formData.rackLocation}
                      onChange={(e) => setFormData({ ...formData, rackLocation: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Purchase Cost (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={formData.purchasePrice}
                      onChange={(e) => setFormData({ ...formData, purchasePrice: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">MRP / Price (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">HSN Code</label>
                    <input
                      type="text"
                      value={formData.hsnCode}
                      onChange={(e) => setFormData({ ...formData, hsnCode: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">GST %</label>
                    <select
                      value={formData.gstPercent}
                      onChange={(e) => setFormData({ ...formData, gstPercent: Number(e.target.value) })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none"
                    >
                      {[0, 5, 12, 18].map((g) => (
                        <option key={g} value={g}>{g}%</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">SKU / Code</label>
                    <input
                      type="text"
                      placeholder="Auto-generated"
                      value={formData.sku}
                      onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Batch No.</label>
                    <input
                      type="text"
                      placeholder="e.g. DL26A01"
                      value={formData.batchNumber}
                      onChange={(e) => setFormData({ ...formData, batchNumber: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Expiry Date</label>
                    <input
                      type="date"
                      value={formData.expiryDate}
                      onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Status</label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none"
                    >
                      <option value="active">Active</option>
                      <option value="discontinued">Discontinued</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Default Rx Prefill */}
              <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
                <h4 className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                  Default Prescription Prefill (Optional)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input
                    type="text"
                    placeholder="Default Dose (e.g. 1 tablet)"
                    value={formData.defaultDosage}
                    onChange={(e) => setFormData({ ...formData, defaultDosage: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none"
                  />
                  <select
                    value={formData.defaultFrequency}
                    onChange={(e) => setFormData({ ...formData, defaultFrequency: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none"
                  >
                    {INVENTORY_FREQUENCIES.map((f) => (
                      <option key={f} value={f}>{f}</option>
                    ))}
                  </select>
                  <select
                    value={formData.defaultTiming}
                    onChange={(e) => setFormData({ ...formData, defaultTiming: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none"
                  >
                    {INVENTORY_MEAL_TIMINGS.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  placeholder="Default instructions (e.g. Take with water after food)"
                  value={formData.defaultInstructions}
                  onChange={(e) => setFormData({ ...formData, defaultInstructions: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-600 to-teal-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {editingItem ? 'Update Brand' : 'Save Brand'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: RESTOCK / ADJUST ==================== */}
      {adjustModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold">Stock Adjustment</h3>
                <p className="text-[11px] text-slate-300">
                  {adjustModalItem.brandName} ({adjustModalItem.genericName}) • Current: {adjustModalItem.stockQty} {adjustModalItem.unit}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustModalItem(null)}
                className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleApplyAdjustment} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Operation Type</label>
                <select
                  value={adjustMode}
                  onChange={(e) => setAdjustMode(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                >
                  <option value="RESTOCK">Restock Purchase (+)</option>
                  <option value="ADJUSTMENT_IN">Manual Add (+)</option>
                  <option value="ADJUSTMENT_OUT">Manual Reduce (-)</option>
                  <option value="EXPIRED_WRITE_OFF">Expired / Damaged Write-Off (-)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Quantity ({adjustModalItem.unit})</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={adjustQty}
                    onChange={(e) => setAdjustQty(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-extrabold outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Ref / Invoice No.</label>
                  <input
                    type="text"
                    placeholder="e.g. PO-1042"
                    value={adjustReference}
                    onChange={(e) => setAdjustReference(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none"
                  />
                </div>
              </div>

              {adjustMode === 'RESTOCK' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Batch No.</label>
                    <input
                      type="text"
                      value={adjustBatch}
                      onChange={(e) => setAdjustBatch(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Expiry Date</label>
                    <input
                      type="date"
                      value={adjustExpiry}
                      onChange={(e) => setAdjustExpiry(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Reason / Note</label>
                <input
                  type="text"
                  placeholder="Optional audit note..."
                  value={adjustNote}
                  onChange={(e) => setAdjustNote(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs outline-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAdjustModalItem(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-bold cursor-pointer"
                >
                  Apply &amp; Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: CSV IMPORT ==================== */}
      {isImportOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 bg-gradient-to-r from-cyan-600 to-teal-600 text-white flex items-center justify-between">
              <div>
                <h3 className="text-sm font-extrabold">Bulk Import Medicines (CSV)</h3>
                <p className="text-[11px] text-cyan-100">Upload Excel-exported CSV to onboard multiple brands fast</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsImportOpen(false);
                  setImportPreview([]);
                  setImportErrors([]);
                }}
                className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-2xl p-3.5">
                <div className="text-xs text-slate-600">
                  <strong className="text-slate-900">Need the format?</strong> Download our ready-to-use CSV template.
                </div>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 rounded-xl text-xs font-bold text-cyan-700 flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Template
                </button>
              </div>

              <input
                ref={csvInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleCsvFileSelected}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => csvInputRef.current?.click()}
                className="w-full py-6 border-2 border-dashed border-cyan-300 hover:border-cyan-500 rounded-2xl bg-cyan-50/30 text-cyan-800 text-xs font-bold flex flex-col items-center justify-center gap-2 cursor-pointer"
              >
                <Upload className="w-6 h-6" />
                <span>Click to choose CSV file</span>
              </button>

              {importErrors.length > 0 && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-[11px] text-rose-700 space-y-1 max-h-24 overflow-y-auto">
                  {importErrors.map((err, i) => (
                    <div key={i}>• {err}</div>
                  ))}
                </div>
              )}

              {importPreview.length > 0 && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 space-y-2">
                  <p className="text-xs font-bold text-emerald-800">
                    Ready to import {importPreview.length} medicine brand(s):
                  </p>
                  <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                    {importPreview.slice(0, 12).map((p, i) => (
                      <span key={i} className="px-2 py-0.5 bg-white border border-emerald-200 rounded-md text-[10px] font-bold text-slate-700">
                        {p.brandName} ({p.genericName})
                      </span>
                    ))}
                    {importPreview.length > 12 && (
                      <span className="text-[10px] font-bold text-emerald-700">
                        +{importPreview.length - 12} more
                      </span>
                    )}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsImportOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={importPreview.length === 0}
                  onClick={handleConfirmImport}
                  className="px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                >
                  Import {importPreview.length || ''} Items
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
