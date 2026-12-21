import { getStoredClinicId } from './enquiries';

const BASE_STORAGE_KEY = 'kydoc_medicine_inventory_v1';
const LEDGER_KEY_SUFFIX = '_ledger';
const INIT_FLAG_SUFFIX = '_initialized';

export const INVENTORY_DOSAGE_FORMS = [
  'Tablet',
  'Capsule',
  'Syrup',
  'Gel',
  'Ointment',
  'Mouthwash',
  'Injection',
  'Drops',
  'Other',
];

export const INVENTORY_UNITS = [
  'Strips',
  'Tablets',
  'Capsules',
  'Bottles',
  'Tubes',
  'Vials',
  'Sachets',
  'Boxes',
  'Units',
];

export const INVENTORY_ROUTES = [
  'Oral',
  'Topical',
  'Sublingual',
  'Intravenous',
  'Intramuscular',
  'Rinse/Gargle',
];

export const INVENTORY_FREQUENCIES = [
  'OD',
  'BD',
  'TDS',
  'QID',
  'SOS',
  'STAT',
  'HS',
  'Custom',
];

export const INVENTORY_MEAL_TIMINGS = [
  'After Food',
  'Before Food',
  'With Food',
  'Empty Stomach',
  'As Directed',
];

export const MEDICINE_CATEGORIES = [
  'Analgesic / Antipyretic',
  'Antibiotic',
  'Antihistamine / Antiallergic',
  'Retinoid / Acne Care',
  'Antifungal',
  'Corticosteroid / Anti-inflammatory',
  'Moisturizer / Barrier Repair',
  'Sunscreen / Photoprotection',
  'Hair Care / Trichology',
  'Pigmentation / Brightening',
  'Vitamin / Supplement',
  'General',
];

export const SCHEDULE_TYPES = ['OTC', 'Rx', 'Schedule H', 'Schedule H1'];

export const LEDGER_TYPES = {
  INITIAL_STOCK: { label: 'Initial Stock', badgeClass: 'bg-slate-100 text-slate-700 border-slate-200' },
  RESTOCK: { label: 'Restock (IN)', badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  DISPENSED_RX: { label: 'Dispensed (Rx)', badgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  ADJUSTMENT_IN: { label: 'Adjustment (+)', badgeClass: 'bg-blue-50 text-blue-700 border-blue-200' },
  ADJUSTMENT_OUT: { label: 'Adjustment (-)', badgeClass: 'bg-amber-50 text-amber-700 border-amber-200' },
  EXPIRED_WRITE_OFF: { label: 'Expired / Damaged', badgeClass: 'bg-rose-50 text-rose-700 border-rose-200' },
};

// Starter real-world catalog seeded once per clinic so doctors immediately see
// multi-brand generic grouping (e.g. 3 Paracetamol brands).
export const SAMPLE_INVENTORY_SEED = [
  {
    id: 'med-seed-dolo-650',
    sku: 'PARA-650-DOLO',
    brandName: 'Dolo 650',
    genericName: 'Paracetamol',
    category: 'Analgesic / Antipyretic',
    scheduleType: 'OTC',
    manufacturer: 'Micro Labs Ltd',
    supplier: 'Apex Pharma Distributors',
    rackLocation: 'Rack A - Shelf 1',
    hsnCode: '3004',
    gstPercent: 12,
    strength: '650mg',
    dosageForm: 'Tablet',
    route: 'Oral',
    stockQty: 120,
    unit: 'Strips',
    minStockLevel: 25,
    purchasePrice: 24,
    price: 34,
    batchNumber: 'DL26A01',
    expiryDate: '2027-10-31',
    status: 'active',
    defaultDosage: '1 tablet',
    defaultFrequency: 'SOS',
    defaultTiming: 'After Food',
    defaultInstructions: 'Take with water after food for fever or pain (max 3-4 tabs/day).',
  },
  {
    id: 'med-seed-crocin-500',
    sku: 'PARA-500-CROC',
    brandName: 'Crocin Advance',
    genericName: 'Paracetamol',
    category: 'Analgesic / Antipyretic',
    scheduleType: 'OTC',
    manufacturer: 'GSK Consumer Healthcare',
    supplier: 'Apex Pharma Distributors',
    rackLocation: 'Rack A - Shelf 1',
    hsnCode: '3004',
    gstPercent: 12,
    strength: '500mg',
    dosageForm: 'Tablet',
    route: 'Oral',
    stockQty: 85,
    unit: 'Strips',
    minStockLevel: 20,
    purchasePrice: 15,
    price: 22,
    batchNumber: 'CR26B14',
    expiryDate: '2027-08-31',
    status: 'active',
    defaultDosage: '1 tablet',
    defaultFrequency: 'TDS',
    defaultTiming: 'After Food',
    defaultInstructions: 'Take after meals with a full glass of water.',
  },
  {
    id: 'med-seed-calpol-500',
    sku: 'PARA-500-CALP',
    brandName: 'Calpol 500',
    genericName: 'Paracetamol',
    category: 'Analgesic / Antipyretic',
    scheduleType: 'OTC',
    manufacturer: 'GlaxoSmithKline',
    supplier: 'MedLine Wholesale',
    rackLocation: 'Rack A - Shelf 2',
    hsnCode: '3004',
    gstPercent: 12,
    strength: '500mg',
    dosageForm: 'Tablet',
    route: 'Oral',
    stockQty: 12,
    unit: 'Strips',
    minStockLevel: 20,
    purchasePrice: 12,
    price: 18,
    batchNumber: 'CP26C09',
    expiryDate: '2027-01-15',
    status: 'active',
    defaultDosage: '1 tablet',
    defaultFrequency: 'SOS',
    defaultTiming: 'After Food',
    defaultInstructions: 'Use as needed for mild to moderate fever or body ache.',
  },
  {
    id: 'med-seed-cetrizine-okacet',
    sku: 'CET-10-OKAC',
    brandName: 'Okacet',
    genericName: 'Cetirizine',
    category: 'Antihistamine / Antiallergic',
    scheduleType: 'Schedule H',
    manufacturer: 'Cipla Ltd',
    supplier: 'MedLine Wholesale',
    rackLocation: 'Rack B - Shelf 1',
    hsnCode: '3004',
    gstPercent: 12,
    strength: '10mg',
    dosageForm: 'Tablet',
    route: 'Oral',
    stockQty: 60,
    unit: 'Strips',
    minStockLevel: 15,
    purchasePrice: 13,
    price: 20,
    batchNumber: 'OK26D05',
    expiryDate: '2027-12-31',
    status: 'active',
    defaultDosage: '1 tablet',
    defaultFrequency: 'HS',
    defaultTiming: 'After Food',
    defaultInstructions: 'Take at bedtime. May cause mild drowsiness.',
  },
  {
    id: 'med-seed-tretinoin-retinoa',
    sku: 'TRET-005-RETA',
    brandName: 'Retino-A 0.05%',
    genericName: 'Tretinoin',
    category: 'Retinoid / Acne Care',
    scheduleType: 'Schedule H',
    manufacturer: 'Johnson & Johnson',
    supplier: 'DermaCare Supply Co.',
    rackLocation: 'Rack C - Shelf 3',
    hsnCode: '3004',
    gstPercent: 12,
    strength: '0.05%',
    dosageForm: 'Gel',
    route: 'Topical',
    stockQty: 18,
    unit: 'Tubes',
    minStockLevel: 6,
    purchasePrice: 155,
    price: 215,
    batchNumber: 'RA26E02',
    expiryDate: '2027-09-30',
    status: 'active',
    defaultDosage: 'Pea-sized amount',
    defaultFrequency: 'HS',
    defaultTiming: 'As Directed',
    defaultInstructions: 'Apply thinly at night on dry skin. Use SPF 50 sunscreen during the day.',
  },
  {
    id: 'med-seed-adapalene-adaferin',
    sku: 'ADAP-01-ADAF',
    brandName: 'Adaferin 0.1%',
    genericName: 'Adapalene',
    category: 'Retinoid / Acne Care',
    scheduleType: 'Schedule H',
    manufacturer: 'Galderma',
    supplier: 'DermaCare Supply Co.',
    rackLocation: 'Rack C - Shelf 3',
    hsnCode: '3004',
    gstPercent: 12,
    strength: '0.1%',
    dosageForm: 'Gel',
    route: 'Topical',
    stockQty: 0,
    unit: 'Tubes',
    minStockLevel: 5,
    purchasePrice: 240,
    price: 335,
    batchNumber: 'AD26F08',
    expiryDate: '2027-07-31',
    status: 'active',
    defaultDosage: 'Thin film',
    defaultFrequency: 'HS',
    defaultTiming: 'As Directed',
    defaultInstructions: 'Apply at night to affected acne areas after washing and drying face.',
  },
];

const getStorageKey = () => {
  const clinicId = getStoredClinicId();
  return clinicId ? `${BASE_STORAGE_KEY}_${clinicId}` : `${BASE_STORAGE_KEY}_default`;
};

const getLedgerKey = () => `${getStorageKey()}${LEDGER_KEY_SUFFIX}`;

const getCurrentActorName = () => {
  try {
    const raw = localStorage.getItem('user');
    if (!raw) return 'Clinic User';
    const parsed = JSON.parse(raw);
    const u =
      parsed?.data?.user ||
      parsed?.user ||
      parsed?.data?.doctor ||
      parsed?.doctor ||
      parsed?.data?.staff ||
      parsed?.staff ||
      parsed;
    return u?.full_name || u?.name || u?.email || 'Clinic User';
  } catch {
    return 'Clinic User';
  }
};

const emitUpdate = () => {
  try {
    window.dispatchEvent(new Event('medicineInventoryUpdated'));
  } catch {
    // ignore outside browser
  }
};

const generateSku = (brandName = '', genericName = '', strength = '') => {
  const clean = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  const parts = [clean(genericName), clean(strength), clean(brandName)].filter(Boolean);
  return parts.length > 0 ? parts.join('-') : `SKU-${Date.now().toString().slice(-5)}`;
};

const normalizeItem = (item = {}) => {
  const brandName = String(item.brandName || '').trim();
  const genericName = String(item.genericName || '').trim();
  const strength = String(item.strength || '').trim();
  return {
    id: item.id || `med-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    sku: String(item.sku || '').trim() || generateSku(brandName, genericName, strength),
    brandName,
    genericName,
    category: item.category || 'General',
    scheduleType: item.scheduleType || 'Rx',
    manufacturer: String(item.manufacturer || '').trim(),
    supplier: String(item.supplier || '').trim(),
    rackLocation: String(item.rackLocation || '').trim(),
    hsnCode: String(item.hsnCode || '').trim(),
    gstPercent:
      item.gstPercent !== '' && item.gstPercent !== undefined && item.gstPercent !== null
        ? Math.max(0, Number(item.gstPercent) || 0)
        : 12,
    strength,
    dosageForm: item.dosageForm || 'Tablet',
    route: item.route || (['Gel', 'Ointment'].includes(item.dosageForm) ? 'Topical' : 'Oral'),
    stockQty: Math.max(0, Number(item.stockQty) || 0),
    unit: item.unit || 'Strips',
    minStockLevel: Math.max(0, Number(item.minStockLevel) || 0),
    purchasePrice:
      item.purchasePrice !== '' && item.purchasePrice !== undefined && item.purchasePrice !== null
        ? Math.max(0, Number(item.purchasePrice) || 0)
        : '',
    price:
      item.price !== '' && item.price !== undefined && item.price !== null
        ? Math.max(0, Number(item.price) || 0)
        : '',
    batchNumber: String(item.batchNumber || '').trim(),
    expiryDate: item.expiryDate || '',
    status: item.status === 'discontinued' ? 'discontinued' : 'active',
    defaultDosage: String(item.defaultDosage || '').trim(),
    defaultFrequency: item.defaultFrequency || 'TDS',
    defaultTiming: item.defaultTiming || 'After Food',
    defaultInstructions: String(item.defaultInstructions || '').trim(),
    createdAt: item.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
};

// ==================== LEDGER HELPERS ====================

export const loadStockLedger = () => {
  try {
    const raw = localStorage.getItem(getLedgerKey());
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Failed to load stock ledger:', err);
    return [];
  }
};

const saveStockLedger = (entries = []) => {
  try {
    // Keep latest 500 entries to prevent unbounded storage growth
    localStorage.setItem(getLedgerKey(), JSON.stringify(entries.slice(0, 500)));
  } catch (err) {
    console.error('Failed to save stock ledger:', err);
  }
};

export const appendLedgerEntry = ({
  medicineId,
  brandName,
  genericName,
  unit = 'Units',
  type = 'ADJUSTMENT_IN',
  qtyChange = 0,
  previousQty = 0,
  newQty = 0,
  batchNumber = '',
  reference = '',
  note = '',
  performedBy = '',
}) => {
  const ledger = loadStockLedger();
  const entry = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    medicineId,
    brandName,
    genericName,
    unit,
    type,
    qtyChange: Number(qtyChange) || 0,
    previousQty: Number(previousQty) || 0,
    newQty: Number(newQty) || 0,
    batchNumber: String(batchNumber || '').trim(),
    reference: String(reference || '').trim(),
    note: String(note || '').trim(),
    performedBy: performedBy || getCurrentActorName(),
    timestamp: new Date().toISOString(),
  };
  saveStockLedger([entry, ...ledger]);
  return entry;
};

// ==================== INVENTORY CRUD ====================

export const loadInventory = () => {
  try {
    const key = getStorageKey();
    const initKey = `${key}${INIT_FLAG_SUFFIX}`;
    const raw = localStorage.getItem(key);

    if (!raw && !localStorage.getItem(initKey)) {
      const seeded = SAMPLE_INVENTORY_SEED.map((item) => normalizeItem(item));
      localStorage.setItem(key, JSON.stringify(seeded));
      localStorage.setItem(initKey, '1');

      // Seed matching initial stock ledger entries
      const initLogs = seeded.map((item) => ({
        id: `log-init-${item.id}`,
        medicineId: item.id,
        brandName: item.brandName,
        genericName: item.genericName,
        unit: item.unit,
        type: 'INITIAL_STOCK',
        qtyChange: item.stockQty,
        previousQty: 0,
        newQty: item.stockQty,
        batchNumber: item.batchNumber,
        reference: 'OPENING-STOCK',
        note: 'Opening clinic catalog balance',
        performedBy: 'System',
        timestamp: item.createdAt,
      }));
      saveStockLedger(initLogs);
      return seeded;
    }

    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map((p) => normalizeItem(p)) : [];
  } catch (err) {
    console.error('Failed to load medicine inventory:', err);
    return [];
  }
};

export const saveInventory = (items = []) => {
  try {
    const key = getStorageKey();
    const initKey = `${key}${INIT_FLAG_SUFFIX}`;
    localStorage.setItem(key, JSON.stringify(items));
    localStorage.setItem(initKey, '1');
    emitUpdate();
  } catch (err) {
    console.error('Failed to save medicine inventory:', err);
  }
};

export const addInventoryItem = (data, { source = 'Manual Entry' } = {}) => {
  const list = loadInventory();
  const item = normalizeItem(data);
  const updated = [item, ...list];
  saveInventory(updated);

  if (item.stockQty > 0) {
    appendLedgerEntry({
      medicineId: item.id,
      brandName: item.brandName,
      genericName: item.genericName,
      unit: item.unit,
      type: 'INITIAL_STOCK',
      qtyChange: item.stockQty,
      previousQty: 0,
      newQty: item.stockQty,
      batchNumber: item.batchNumber,
      reference: item.sku,
      note: source,
    });
  }

  return item;
};

export const updateInventoryItem = (id, data) => {
  const list = loadInventory();
  let updatedItem = null;
  let prevStock = 0;

  const updated = list.map((entry) => {
    if (entry.id !== id) return entry;
    prevStock = Number(entry.stockQty) || 0;
    updatedItem = normalizeItem({
      ...entry,
      ...data,
      id: entry.id,
      createdAt: entry.createdAt,
    });
    return updatedItem;
  });

  saveInventory(updated);

  if (updatedItem && updatedItem.stockQty !== prevStock) {
    const diff = updatedItem.stockQty - prevStock;
    appendLedgerEntry({
      medicineId: updatedItem.id,
      brandName: updatedItem.brandName,
      genericName: updatedItem.genericName,
      unit: updatedItem.unit,
      type: diff > 0 ? 'ADJUSTMENT_IN' : 'ADJUSTMENT_OUT',
      qtyChange: diff,
      previousQty: prevStock,
      newQty: updatedItem.stockQty,
      batchNumber: updatedItem.batchNumber,
      reference: 'EDIT',
      note: 'Updated via Edit Medicine form',
    });
  }

  return updatedItem;
};

export const deleteInventoryItem = (id) => {
  const list = loadInventory();
  const updated = list.filter((entry) => entry.id !== id);
  saveInventory(updated);
  return updated;
};

/**
 * Adjust stock with full audit trail (supports Restock, Correction, Expired/Damaged Write-Off).
 */
export const adjustInventoryStock = (
  id,
  delta,
  {
    type = null,
    reference = '',
    note = '',
    batchNumber = '',
    expiryDate = '',
  } = {}
) => {
  const list = loadInventory();
  let changedItem = null;
  let prevQty = 0;
  let nextQty = 0;

  const updated = list.map((entry) => {
    if (entry.id !== id) return entry;
    prevQty = Number(entry.stockQty) || 0;
    nextQty = Math.max(0, prevQty + Number(delta || 0));
    changedItem = {
      ...entry,
      stockQty: nextQty,
      batchNumber: batchNumber ? String(batchNumber).trim() : entry.batchNumber,
      expiryDate: expiryDate || entry.expiryDate,
      updatedAt: new Date().toISOString(),
    };
    return changedItem;
  });

  saveInventory(updated);

  if (changedItem && nextQty !== prevQty) {
    const actualDelta = nextQty - prevQty;
    appendLedgerEntry({
      medicineId: changedItem.id,
      brandName: changedItem.brandName,
      genericName: changedItem.genericName,
      unit: changedItem.unit,
      type: type || (actualDelta > 0 ? 'ADJUSTMENT_IN' : 'ADJUSTMENT_OUT'),
      qtyChange: actualDelta,
      previousQty: prevQty,
      newQty: nextQty,
      batchNumber: changedItem.batchNumber,
      reference,
      note,
    });
  }

  return updated;
};

/**
 * Auto-deduct prescribed quantities from clinic inventory when a prescription is saved.
 * Writes DISPENSED_RX entries to the stock ledger.
 */
export const deductInventoryForPrescription = ({
  medications = [],
  reference = 'RX',
  patientName = '',
}) => {
  if (!Array.isArray(medications) || medications.length === 0) return [];
  const list = loadInventory();
  const deductions = [];

  const updated = list.map((item) => {
    const matchingMeds = medications.filter((m) => {
      if (m.inventoryItemId && m.inventoryItemId === item.id) return true;
      if (!m.inventoryItemId && m.medicineName) {
        return (
          m.medicineName.trim().toLowerCase() === (item.brandName || '').trim().toLowerCase()
        );
      }
      return false;
    });

    if (matchingMeds.length === 0) return item;

    const totalRequested = matchingMeds.reduce(
      (sum, m) => sum + Math.max(0, Number(m.quantity) || 0),
      0
    );
    if (totalRequested <= 0) return item;

    const prevQty = Number(item.stockQty) || 0;
    const deducted = Math.min(prevQty, totalRequested);
    const nextQty = prevQty - deducted;

    if (deducted > 0) {
      deductions.push({
        item,
        deducted,
        prevQty,
        nextQty,
      });
    }

    return {
      ...item,
      stockQty: nextQty,
      updatedAt: new Date().toISOString(),
    };
  });

  if (deductions.length > 0) {
    saveInventory(updated);
    deductions.forEach(({ item, deducted, prevQty, nextQty }) => {
      appendLedgerEntry({
        medicineId: item.id,
        brandName: item.brandName,
        genericName: item.genericName,
        unit: item.unit,
        type: 'DISPENSED_RX',
        qtyChange: -deducted,
        previousQty: prevQty,
        newQty: nextQty,
        batchNumber: item.batchNumber,
        reference,
        note: patientName ? `Prescribed to ${patientName}` : 'Auto-deducted from prescription',
      });
    });
  }

  return deductions;
};

// ==================== STATUS & SEARCH HELPERS ====================

export const getStockStatus = (item) => {
  const qty = Number(item?.stockQty) || 0;
  const min = Number(item?.minStockLevel) || 0;
  if (qty <= 0) return 'OUT';
  if (qty <= min) return 'LOW';
  return 'IN_STOCK';
};

export const isExpiringSoon = (expiryDate, daysThreshold = 90) => {
  if (!expiryDate) return false;
  const exp = new Date(expiryDate);
  if (Number.isNaN(exp.getTime())) return false;
  const now = new Date();
  const diffDays = (exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays <= daysThreshold;
};

export const isExpired = (expiryDate) => {
  if (!expiryDate) return false;
  const exp = new Date(expiryDate);
  if (Number.isNaN(exp.getTime())) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return exp < today;
};

export const getDaysToExpiry = (expiryDate) => {
  if (!expiryDate) return null;
  const exp = new Date(expiryDate);
  if (Number.isNaN(exp.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
};

/**
 * Returns other active brands sharing the same generic medicine name (for 1-click brand switching in Rx).
 */
export const getSiblingBrands = (genericName = '', excludeId = '', items = null) => {
  const g = String(genericName || '').trim().toLowerCase();
  if (!g) return [];
  const list = Array.isArray(items) ? items : loadInventory();
  return list
    .filter(
      (i) =>
        i.status !== 'discontinued' &&
        i.id !== excludeId &&
        (i.genericName || '').trim().toLowerCase() === g
    )
    .sort((a, b) => (Number(b.stockQty) || 0) - (Number(a.stockQty) || 0));
};

/**
 * Search active stored medicines by brand name, generic name, SKU, category, manufacturer, or strength.
 */
export const searchInventoryMedicines = (query = '', items = null) => {
  const list = (Array.isArray(items) ? items : loadInventory()).filter(
    (i) => i.status !== 'discontinued'
  );
  const q = String(query || '').trim().toLowerCase();

  if (!q) {
    return [...list].sort((a, b) => {
      const gCmp = (a.genericName || '').localeCompare(b.genericName || '');
      if (gCmp !== 0) return gCmp;
      return (a.brandName || '').localeCompare(b.brandName || '');
    });
  }

  const scored = list
    .map((item) => {
      const brand = (item.brandName || '').toLowerCase();
      const generic = (item.genericName || '').toLowerCase();
      const mfg = (item.manufacturer || '').toLowerCase();
      const strength = (item.strength || '').toLowerCase();
      const sku = (item.sku || '').toLowerCase();
      const category = (item.category || '').toLowerCase();

      let score = 0;
      if (brand.startsWith(q)) score = 100;
      else if (generic.startsWith(q)) score = 95;
      else if (sku === q) score = 90;
      else if (brand.includes(q)) score = 75;
      else if (generic.includes(q)) score = 65;
      else if (strength.includes(q)) score = 45;
      else if (mfg.includes(q)) score = 35;
      else if (category.includes(q)) score = 25;

      return score > 0 ? { item, score } : null;
    })
    .filter(Boolean)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      // Tie-break: higher stock first (FEFO / availability preference)
      return (Number(b.item.stockQty) || 0) - (Number(a.item.stockQty) || 0);
    });

  return scored.map((entry) => entry.item);
};

export const loadSampleInventory = () => {
  const existing = loadInventory();
  const existingIds = new Set(existing.map((i) => i.id));
  const additions = SAMPLE_INVENTORY_SEED
    .filter((s) => !existingIds.has(s.id))
    .map((s) => normalizeItem(s));
  const merged = [...existing, ...additions];
  saveInventory(merged);
  additions.forEach((item) => {
    appendLedgerEntry({
      medicineId: item.id,
      brandName: item.brandName,
      genericName: item.genericName,
      unit: item.unit,
      type: 'INITIAL_STOCK',
      qtyChange: item.stockQty,
      previousQty: 0,
      newQty: item.stockQty,
      batchNumber: item.batchNumber,
      reference: 'SAMPLE-SEED',
      note: 'Loaded from sample catalog',
    });
  });
  return merged;
};

// ==================== CSV IMPORT / EXPORT ====================

const escapeCsv = (val) => {
  const str = String(val ?? '');
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

export const CSV_TEMPLATE_HEADERS = [
  'brandName',
  'genericName',
  'strength',
  'dosageForm',
  'route',
  'category',
  'scheduleType',
  'manufacturer',
  'supplier',
  'rackLocation',
  'sku',
  'hsnCode',
  'gstPercent',
  'stockQty',
  'unit',
  'minStockLevel',
  'purchasePrice',
  'price',
  'batchNumber',
  'expiryDate',
  'defaultDosage',
  'defaultFrequency',
  'defaultTiming',
  'defaultInstructions',
];

export const exportInventoryToCsv = (items = null) => {
  const list = Array.isArray(items) ? items : loadInventory();
  const headerLine = CSV_TEMPLATE_HEADERS.join(',');
  const rows = list.map((item) =>
    CSV_TEMPLATE_HEADERS.map((h) => escapeCsv(item[h])).join(',')
  );
  return [headerLine, ...rows].join('\n');
};

export const exportLedgerToCsv = (entries = null) => {
  const list = Array.isArray(entries) ? entries : loadStockLedger();
  const headers = [
    'timestamp',
    'type',
    'brandName',
    'genericName',
    'qtyChange',
    'previousQty',
    'newQty',
    'unit',
    'batchNumber',
    'reference',
    'note',
    'performedBy',
  ];
  const rows = list.map((e) => headers.map((h) => escapeCsv(e[h])).join(','));
  return [headers.join(','), ...rows].join('\n');
};

export const getCsvTemplateContent = () => {
  const headerLine = CSV_TEMPLATE_HEADERS.join(',');
  const sampleRow = [
    'Dolo 650',
    'Paracetamol',
    '650mg',
    'Tablet',
    'Oral',
    'Analgesic / Antipyretic',
    'OTC',
    'Micro Labs Ltd',
    'Apex Pharma',
    'Rack A - Shelf 1',
    'PARA-650-DOLO',
    '3004',
    '12',
    '100',
    'Strips',
    '20',
    '24',
    '34',
    'DL26X01',
    '2027-12-31',
    '1 tablet',
    'SOS',
    'After Food',
    'Take after food with water',
  ]
    .map(escapeCsv)
    .join(',');
  return `${headerLine}\n${sampleRow}`;
};

const parseCsvLine = (line) => {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
};

export const parseInventoryCsv = (csvText = '') => {
  const lines = String(csvText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    return { items: [], errors: ['CSV must contain a header row and at least one medicine row.'] };
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.trim());
  const items = [];
  const errors = [];

  for (let i = 1; i < lines.length; i += 1) {
    const cols = parseCsvLine(lines[i]);
    const row = {};
    headers.forEach((h, idx) => {
      row[h] = cols[idx] ?? '';
    });

    if (!row.brandName || !row.genericName) {
      errors.push(`Row ${i + 1}: missing required brandName or genericName.`);
      continue;
    }
    items.push(normalizeItem(row));
  }

  return { items, errors };
};

export const bulkImportInventoryItems = (parsedItems = []) => {
  if (!Array.isArray(parsedItems) || parsedItems.length === 0) return 0;
  const existing = loadInventory();
  const normalized = parsedItems.map((i) => normalizeItem(i));
  saveInventory([...normalized, ...existing]);

  normalized.forEach((item) => {
    if (item.stockQty > 0) {
      appendLedgerEntry({
        medicineId: item.id,
        brandName: item.brandName,
        genericName: item.genericName,
        unit: item.unit,
        type: 'RESTOCK',
        qtyChange: item.stockQty,
        previousQty: 0,
        newQty: item.stockQty,
        batchNumber: item.batchNumber,
        reference: 'CSV-IMPORT',
        note: 'Bulk imported via CSV',
      });
    }
  });

  return normalized.length;
};
