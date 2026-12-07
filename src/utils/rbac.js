/**
 * Role-Based Access Control (RBAC) definitions and helpers.
 * Supported core roles: 'admin', 'doctor', 'staff', 'patient'
 */

export const ROLES = {
  ADMIN: 'admin',
  DOCTOR: 'doctor',
  STAFF: 'staff',
  PATIENT: 'patient',
};

// Map sub-roles or employment types to standard core roles
const ROLE_ALIASES = {
  admin: ROLES.ADMIN,
  administrator: ROLES.ADMIN,
  clinic_admin: ROLES.ADMIN,
  clinicadmin: ROLES.ADMIN,
  doctor: ROLES.DOCTOR,
  dentist: ROLES.DOCTOR,
  staff: ROLES.STAFF,
  nurse: ROLES.STAFF,
  receptionist: ROLES.STAFF,
  technician: ROLES.STAFF,
  billing: ROLES.STAFF,
  patient: ROLES.PATIENT,
  patients: ROLES.PATIENT,
  user: ROLES.PATIENT,
  client: ROLES.PATIENT,
  customer: ROLES.PATIENT,
};

/**
 * Safely extracts user object from localStorage
 */
export const getCurrentUser = () => {
  try {
    const raw = localStorage.getItem('user');
    if (!raw) return null;
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return parsed?.data?.user || parsed?.user || parsed?.data?.patient || parsed?.patient || parsed?.data?.doctor || parsed?.doctor || parsed?.data?.staff || parsed?.staff || parsed?.data || parsed;
  } catch {
    return null;
  }
};

/**
 * Normalizes user role string into a standard core role (admin, doctor, staff, patient)
 */
export const normalizeRole = (role) => {
  if (!role || typeof role !== 'string') return ROLES.STAFF; // safe default fallback
  const cleaned = role.trim().toLowerCase();
  return ROLE_ALIASES[cleaned] || cleaned;
};

/**
 * Returns the currently logged in user's normalized role
 */
export const getUserRole = (user = getCurrentUser()) => {
  const rawRole = user?.role || user?.employment || user?.designation || user?.type || user?.accountType || (user?.patient ? 'patient' : null);
  if (!rawRole) {
    if (Array.isArray(user?.permissions)) return ROLES.STAFF;
    return ROLES.STAFF;
  }
  return normalizeRole(rawRole);
};

/**
 * Checks if a given role is in the allowed roles list
 */
export const isRoleAllowed = (role, allowedRoles = []) => {
  if (!allowedRoles || allowedRoles.length === 0) return true;
  const current = normalizeRole(role);
  return allowedRoles.map(normalizeRole).includes(current);
};

/**
 * Route access permissions mapping by role
 */
export const ROUTE_PERMISSIONS = {
  '/dashboard': [ROLES.ADMIN, ROLES.DOCTOR, ROLES.STAFF, ROLES.PATIENT],
  '/tutorial': [ROLES.ADMIN, ROLES.DOCTOR, ROLES.STAFF, ROLES.PATIENT],
  '/patients': [ROLES.ADMIN, ROLES.DOCTOR, ROLES.STAFF],
  '/appointments': [ROLES.ADMIN, ROLES.DOCTOR, ROLES.STAFF, ROLES.PATIENT],
  '/odontograms': [ROLES.ADMIN, ROLES.DOCTOR, ROLES.STAFF, ROLES.PATIENT],
  '/prescriptions': [ROLES.ADMIN, ROLES.DOCTOR, ROLES.PATIENT],
  '/follow-up': [ROLES.ADMIN, ROLES.DOCTOR, ROLES.STAFF],
  '/billing': [ROLES.ADMIN, ROLES.DOCTOR, ROLES.STAFF, ROLES.PATIENT],
  // Restricted from Doctor (Doctor should only see appointments, patients, skin charts, prescriptions, and billing/services)
  '/queue': [ROLES.ADMIN, ROLES.STAFF, ROLES.PATIENT],
  '/doctors': [ROLES.ADMIN, ROLES.STAFF, ROLES.PATIENT],
  '/staff': [ROLES.ADMIN, ROLES.STAFF],
  '/enquiries': [ROLES.ADMIN, ROLES.STAFF, ROLES.PATIENT],
  '/enquiry-follow-up': [ROLES.ADMIN, ROLES.STAFF],
  '/medical-reps': [ROLES.ADMIN, ROLES.DOCTOR, ROLES.STAFF],
  '/test-reports': [ROLES.ADMIN, ROLES.STAFF, ROLES.PATIENT],
  '/inventory': [ROLES.ADMIN, ROLES.STAFF],
  '/pricing': [ROLES.ADMIN],
  '/settings': [ROLES.ADMIN],
  '/settings/billing': [ROLES.ADMIN],
};

/**
 * Master catalog of permission groups, human labels, actions, and descriptions.
 * Single source of truth for Staff form and Staff detail views.
 */
export const PERMISSION_GROUPS = [
  {
    id: "patients",
    label: "Patients Directory",
    description: "Patient registration, profile details, and records",
    perms: [
      { id: "VIEW_PATIENT", label: "View Patients", action: "view", desc: "View patient directory & profile history" },
      { id: "CREATE_PATIENT", label: "Add Patient", action: "create", desc: "Register new patients into clinic system" },
      { id: "EDIT_PATIENT", label: "Edit Patient", action: "edit", desc: "Update patient records & contact details" },
      { id: "DELETE_PATIENT", label: "Delete Patient", action: "delete", isDestructive: true, desc: "Remove patient record permanently" },
    ],
  },
  {
    id: "appointments",
    label: "Appointments & Scheduling",
    description: "Doctor schedules, patient bookings, and consultations",
    perms: [
      { id: "VIEW_APPOINTMENT", label: "View Appointments", action: "view", desc: "Check doctor calendar & patient slots" },
      { id: "CREATE_APPOINTMENT", label: "Book Appointment", action: "create", desc: "Schedule new visit for a patient" },
      { id: "EDIT_APPOINTMENT", label: "Reschedule / Edit", action: "edit", desc: "Change appointment time or doctor" },
      { id: "CANCEL_APPOINTMENT", label: "Cancel Appointment", action: "delete", isDestructive: true, desc: "Cancel booked appointments" },
    ],
  },
  {
    id: "queue",
    label: "OPD Queue & Tokens",
    description: "Waiting area queue, token issuance, and counter calling",
    perms: [
      { id: "VIEW_QUEUE", label: "View OPD Queue", action: "view", desc: "Inspect live patient waiting room & token board" },
      { id: "MANAGE_QUEUE", label: "Call & Serve Tokens", action: "manage", desc: "Call next patient, mark in-consultation or served" },
      { id: "ISSUE_TOKEN", label: "Issue Walk-in Tokens", action: "create", desc: "Generate OPD token for incoming patients" },
    ],
  },
  {
    id: "skin_chart",
    label: "Skin Treatment Chart",
    description: "Skin assessment areas and recorded concerns",
    perms: [
      { id: "VIEW_ODONTOGRAM", label: "View Skin Treatment Chart", action: "view", desc: "Review skin concerns by treatment area" },
      { id: "CREATE_ODONTOGRAM", label: "Create Skin Chart", action: "create", desc: "Record an initial skin assessment" },
      { id: "EDIT_ODONTOGRAM", label: "Update Skin Chart", action: "edit", desc: "Update recorded skin assessment areas" },
      { id: "DELETE_ODONTOGRAM", label: "Delete Skin Chart", action: "delete", isDestructive: true, desc: "Remove a skin chart entry" },
    ],
  },
  {
    id: "billing",
    label: "Billing & Invoices",
    description: "Invoicing, payment processing, and revenue reporting",
    perms: [
      { id: "PROCESS_BILLING", label: "Process Invoices", action: "manage", desc: "Create, collect, and settle patient bills" },
      { id: "VIEW_REPORTS", label: "View Reports", action: "view", desc: "Access revenue, payment, and test reports" },
    ],
  },
  {
    id: "enquiries",
    label: "Enquiries & Leads",
    description: "Prospective patient inquiries and phone leads",
    perms: [
      { id: "VIEW_ENQUIRY", label: "View Enquiries", action: "view", desc: "Check incoming patient questions & leads" },
      { id: "MANAGE_ENQUIRY", label: "Log New Enquiry", action: "create", desc: "Create and assign new patient leads" },
      { id: "EDIT_ENQUIRY", label: "Update Enquiry", action: "edit", desc: "Update inquiry status and conversion note" },
      { id: "DELETE_ENQUIRY", label: "Delete Enquiry", action: "delete", isDestructive: true, desc: "Remove inquiry record" },
    ],
  },
  {
    id: "followups",
    label: "Patient Follow-ups",
    description: "Post-care check-ins and recall appointments",
    perms: [
      { id: "MANAGE_FOLLOW_UP", label: "Manage Follow-ups", action: "create", desc: "Schedule and view follow-up reminders" },
      { id: "EDIT_FOLLOW_UP", label: "Update Follow-up", action: "edit", desc: "Mark follow-up completed or postponed" },
      { id: "DELETE_FOLLOW_UP", label: "Delete Follow-up", action: "delete", isDestructive: true, desc: "Remove follow-up reminder" },
    ],
  },
  {
    id: "medical_reps",
    label: "Medical Representatives",
    description: "External pharma/skincare reps, visit logs, and sample tracking",
    perms: [
      { id: "VIEW_MR", label: "View Medical Reps", action: "view", desc: "View MR directory, visits, and sample logs" },
      { id: "MANAGE_MR", label: "Add MR & Log Visits", action: "create", desc: "Register MRs and log clinic visits/samples" },
      { id: "EDIT_MR", label: "Edit MR & Visits", action: "edit", desc: "Update MR details and visit statuses" },
      { id: "DELETE_MR", label: "Delete MR & Visits", action: "delete", isDestructive: true, desc: "Remove MR or visit records" },
    ],
  },
  {
    id: "operations",
    label: "Operations & Admin",
    description: "Clinic supplies, inventory, and staff privilege management",
    perms: [
      { id: "MANAGE_INVENTORY", label: "Manage Inventory", action: "manage", desc: "Track stock, supplies, and orders" },
      { id: "MANAGE_STAFF", label: "Manage Staff", action: "manage", isDestructive: true, desc: "Create staff and grant permissions" },
    ],
  },
];

/**
 * Production-ready Role Templates / Presets.
 * Allows 1-click assignment of standard permissions without ticking individual checkboxes manually.
 */
export const STAFF_ROLE_PRESETS = [
  {
    id: "RECEPTIONIST",
    roleKey: "RECEPTIONIST",
    name: "Receptionist / Front Desk",
    badge: "Front Desk",
    iconName: "UserCheck",
    color: "sky",
    description: "Handles registration, queue tokens, appointments, inquiries, follow-ups, and invoice generation.",
    permissions: [
      "VIEW_PATIENT", "CREATE_PATIENT", "EDIT_PATIENT",
      "VIEW_APPOINTMENT", "CREATE_APPOINTMENT", "EDIT_APPOINTMENT", "CANCEL_APPOINTMENT",
      "VIEW_QUEUE", "MANAGE_QUEUE", "ISSUE_TOKEN",
      "VIEW_ODONTOGRAM",
      "VIEW_ENQUIRY", "MANAGE_ENQUIRY", "EDIT_ENQUIRY",
      "VIEW_MR", "MANAGE_MR", "EDIT_MR",
      "MANAGE_FOLLOW_UP", "EDIT_FOLLOW_UP",
      "PROCESS_BILLING", "VIEW_REPORTS",
    ],
  },
  {
    id: "NURSE",
    roleKey: "NURSE",
    name: "Nurse / Assistant",
    badge: "Clinical Care",
    iconName: "Stethoscope",
    color: "teal",
    description: "Assists doctors, updates patient notes, supports the OPD queue, and tracks clinic supplies.",
    permissions: [
      "VIEW_PATIENT", "EDIT_PATIENT",
      "VIEW_APPOINTMENT", "EDIT_APPOINTMENT",
      "VIEW_QUEUE", "MANAGE_QUEUE",
      "VIEW_ODONTOGRAM", "CREATE_ODONTOGRAM", "EDIT_ODONTOGRAM",
      "VIEW_LAB_TRACKER", "MANAGE_LAB_TRACKER",
      "MANAGE_FOLLOW_UP",
      "VIEW_REPORTS",
      "MANAGE_INVENTORY",
    ],
  },
  {
    id: "BILLING",
    roleKey: "BILLING",
    name: "Billing & Cashier",
    badge: "Accounts",
    iconName: "CreditCard",
    color: "emerald",
    description: "Focuses on billing, generating invoices, collecting payments, and financial reports.",
    permissions: [
      "VIEW_PATIENT",
      "VIEW_ODONTOGRAM",
      "VIEW_APPOINTMENT",
      "PROCESS_BILLING",
      "VIEW_REPORTS",
    ],
  },
  {
    id: "TECHNICIAN",
    roleKey: "TECHNICIAN",
    name: "Clinic Technician",
    badge: "Laboratory",
    iconName: "Wrench",
    color: "amber",
    description: "Tracks clinic product orders, supplies, and patient service logistics.",
    permissions: [
      "VIEW_PATIENT",
      "VIEW_LAB_TRACKER", "MANAGE_LAB_TRACKER",
      "VIEW_REPORTS",
      "MANAGE_INVENTORY",
    ],
  },
  {
    id: "FULL_ACCESS",
    roleKey: "ADMIN",
    name: "Clinic Manager (All Access)",
    badge: "Full Access",
    iconName: "ShieldCheck",
    color: "violet",
    description: "Unrestricted operational access to all clinic capabilities across every module.",
    permissions: [
      "VIEW_PATIENT", "CREATE_PATIENT", "EDIT_PATIENT", "DELETE_PATIENT",
      "VIEW_APPOINTMENT", "CREATE_APPOINTMENT", "EDIT_APPOINTMENT", "CANCEL_APPOINTMENT",
      "VIEW_QUEUE", "MANAGE_QUEUE", "ISSUE_TOKEN",
      "VIEW_ODONTOGRAM", "CREATE_ODONTOGRAM", "EDIT_ODONTOGRAM", "DELETE_ODONTOGRAM",
      "VIEW_LAB_TRACKER", "MANAGE_LAB_TRACKER",
      "PROCESS_BILLING", "VIEW_REPORTS", "MANAGE_INVENTORY", "MANAGE_STAFF",
      "VIEW_ENQUIRY", "MANAGE_ENQUIRY", "EDIT_ENQUIRY", "DELETE_ENQUIRY",
      "VIEW_MR", "MANAGE_MR", "EDIT_MR", "DELETE_MR",
      "MANAGE_FOLLOW_UP", "EDIT_FOLLOW_UP", "DELETE_FOLLOW_UP",
    ],
  },
  {
    id: "READ_ONLY",
    roleKey: null,
    name: "View-Only Auditor",
    badge: "Read Only",
    iconName: "Eye",
    color: "slate",
    description: "Inspection access only. Cannot create, edit, or delete any records.",
    permissions: [
      "VIEW_PATIENT",
      "VIEW_APPOINTMENT",
      "VIEW_QUEUE",
      "VIEW_ODONTOGRAM",
      "VIEW_ENQUIRY",
      "VIEW_MR",
      "VIEW_REPORTS",
    ],
  },
];

/**
 * Returns flat list of all active permission IDs
 */
export const getAllPermissions = () => {
  return PERMISSION_GROUPS.flatMap((g) => g.perms.map((p) => p.id));
};

/**
 * Normalizes a permission string for consistent comparison
 */
export const normalizePerm = (p) => String(p || '').toUpperCase().replace(/[\s-]+/g, '_').trim();

/**
 * Counts how many catalog permissions are enabled in a user's permissions array.
 * Filters out internal backend capability aliases and duplicates, capping at total catalog count.
 */
export const countCatalogPermissions = (perms) => {
  if (!Array.isArray(perms) || perms.length === 0) return 0;
  const catalog = getAllPermissions();
  const catalogSet = new Set(catalog.map((p) => normalizePerm(p)));
  const matched = new Set();
  perms.forEach((p) => {
    const norm = normalizePerm(p);
    if (catalogSet.has(norm)) {
      matched.add(norm);
    }
  });
  return Math.min(matched.size, catalog.length);
};

/**
 * Returns only the distinct permissions from perms that belong to the UI catalog.
 */
export const filterCatalogPermissions = (perms) => {
  if (!Array.isArray(perms) || perms.length === 0) return [];
  const catalog = getAllPermissions();
  const catalogSet = new Set(catalog.map((p) => normalizePerm(p)));
  const seen = new Set();
  const result = [];
  perms.forEach((p) => {
    const norm = normalizePerm(p);
    if (catalogSet.has(norm) && !seen.has(norm)) {
      seen.add(norm);
      result.push(norm);
    }
  });
  return result;
};

/**
 * Finds matching preset by role key or permission list match
 */
export const getPresetByRole = (roleKey) => {
  if (!roleKey) return null;
  const normalized = String(roleKey).toUpperCase().trim();
  return STAFF_ROLE_PRESETS.find((p) => p.roleKey === normalized) || null;
};

/**
 * Route to granular permission requirement for staff.
 * If a staff member is not given the required permission, they will not see or access the route.
 */
export const STAFF_ROUTE_PERMISSIONS = {
  '/patients': ['VIEW_PATIENT'],
  '/appointments': ['VIEW_APPOINTMENT'],
  '/queue': ['VIEW_QUEUE', 'MANAGE_QUEUE', 'ISSUE_TOKEN'],
  '/odontograms': ['VIEW_ODONTOGRAM'],
  '/follow-up': ['MANAGE_FOLLOW_UP'],
  '/enquiries': ['VIEW_ENQUIRY'],
  '/enquiry-follow-up': ['VIEW_ENQUIRY'],
  '/medical-reps': ['VIEW_MR'],
  '/billing': ['PROCESS_BILLING'],
  '/staff': ['MANAGE_STAFF'],
  '/inventory': ['MANAGE_INVENTORY'],
  '/test-reports': ['VIEW_REPORTS'],
};

/**
 * Normalizes permission key (converts spaces and hyphens to underscores, uppercase)
 */
export const normalizePermission = (perm) => {
  return String(perm || '').toUpperCase().replace(/[\s-]+/g, '_').trim();
};

/**
 * Bidirectional permission expansion map.
 * Ensures that both high-level backend capability tokens (e.g. MANAGE_APPOINTMENT)
 * and granular UI tokens (e.g. CREATE_APPOINTMENT, EDIT_APPOINTMENT, CANCEL_APPOINTMENT, VIEW_APPOINTMENT)
 * are always harmonized and present together.
 */
export const expandStaffPermissions = (perms = []) => {
  if (!Array.isArray(perms)) return [];
  const set = new Set(perms.map((p) => normalizePermission(p)).filter(Boolean));

  // Appointments
  if (
    set.has('VIEW_APPOINTMENT') ||
    set.has('CREATE_APPOINTMENT') ||
    set.has('EDIT_APPOINTMENT') ||
    set.has('CANCEL_APPOINTMENT') ||
    set.has('MANAGE_APPOINTMENT') ||
    set.has('MANAGE_APPOINTMENTS')
  ) {
    set.add('MANAGE_APPOINTMENT');
    set.add('MANAGE_APPOINTMENTS');
    set.add('VIEW_APPOINTMENT');
    set.add('CREATE_APPOINTMENT');
    set.add('EDIT_APPOINTMENT');
    set.add('CANCEL_APPOINTMENT');
  }

  // Patients
  if (
    set.has('VIEW_PATIENT') ||
    set.has('CREATE_PATIENT') ||
    set.has('EDIT_PATIENT') ||
    set.has('DELETE_PATIENT') ||
    set.has('MANAGE_PATIENTS') ||
    set.has('MANAGE_PATIENT')
  ) {
    set.add('VIEW_PATIENT');
    set.add('CREATE_PATIENT');
    set.add('EDIT_PATIENT');
    set.add('DELETE_PATIENT');
    set.add('MANAGE_PATIENTS');
    set.add('MANAGE_PATIENT');
  }

  // Follow-ups
  if (
    set.has('MANAGE_FOLLOW_UP') ||
    set.has('EDIT_FOLLOW_UP') ||
    set.has('DELETE_FOLLOW_UP') ||
    set.has('VIEW_FOLLOW_UP')
  ) {
    set.add('MANAGE_FOLLOW_UP');
    set.add('EDIT_FOLLOW_UP');
    set.add('DELETE_FOLLOW_UP');
    set.add('VIEW_FOLLOW_UP');
  }

  // Billing
  if (
    set.has('PROCESS_BILLING') ||
    set.has('MANAGE_BILLING') ||
    set.has('VIEW_REPORTS')
  ) {
    set.add('MANAGE_BILLING');
    set.add('PROCESS_BILLING');
    set.add('VIEW_REPORTS');
  }

  // Enquiries
  if (
    set.has('VIEW_ENQUIRY') ||
    set.has('MANAGE_ENQUIRY') ||
    set.has('EDIT_ENQUIRY') ||
    set.has('DELETE_ENQUIRY') ||
    set.has('MANAGE_ENQUIRIES')
  ) {
    set.add('MANAGE_ENQUIRIES');
    set.add('MANAGE_ENQUIRY');
    set.add('VIEW_ENQUIRY');
    set.add('EDIT_ENQUIRY');
    set.add('DELETE_ENQUIRY');
  }

  // Medical Representatives
  if (
    set.has('MANAGE_MR') ||
    set.has('EDIT_MR') ||
    set.has('DELETE_MR')
  ) {
    set.add('VIEW_MR');
  }

  // Queue
  if (
    set.has('VIEW_QUEUE') ||
    set.has('MANAGE_QUEUE') ||
    set.has('ISSUE_TOKEN')
  ) {
    set.add('MANAGE_QUEUE');
    set.add('VIEW_QUEUE');
    set.add('ISSUE_TOKEN');
  }

  // Lab / Inventory
  if (
    set.has('MANAGE_INVENTORY') ||
    set.has('MANAGE_LAB') ||
    set.has('VIEW_LAB_TRACKER') ||
    set.has('MANAGE_LAB_TRACKER')
  ) {
    set.add('MANAGE_LAB');
    set.add('MANAGE_INVENTORY');
    set.add('VIEW_LAB_TRACKER');
    set.add('MANAGE_LAB_TRACKER');
  }

  // Staff & Settings
  if (
    set.has('MANAGE_STAFF') ||
    set.has('MANAGE_SETTINGS')
  ) {
    set.add('MANAGE_STAFF');
    set.add('MANAGE_SETTINGS');
  }

  // Skin Chart / Prescriptions
  if (
    set.has('VIEW_ODONTOGRAM') ||
    set.has('CREATE_ODONTOGRAM') ||
    set.has('EDIT_ODONTOGRAM') ||
    set.has('DELETE_ODONTOGRAM') ||
    set.has('VIEW_PRESCRIPTIONS') ||
    set.has('CREATE_PRESCRIPTIONS')
  ) {
    set.add('VIEW_ODONTOGRAM');
    set.add('CREATE_ODONTOGRAM');
    set.add('EDIT_ODONTOGRAM');
    set.add('DELETE_ODONTOGRAM');
    set.add('VIEW_PRESCRIPTIONS');
    set.add('CREATE_PRESCRIPTIONS');
  }

  return Array.from(set);
};

/**
 * Checks if a user has a specific granular permission.
 * - If user has an assigned permissions array (e.g. staff profile), check against it directly.
 * - Admin without restricted permissions has all permissions.
 * - Doctor has standard clinical permissions.
 * - Patient has false.
 */
export const hasPermission = (permission, user = getCurrentUser()) => {
  if (!user) return false;

  // 1. ADMIN BYPASS: Permission-based access is NOT for admin! Admin ALWAYS has 100% full access
  const rawRole = String(user?.role || user?.employment || user?.designation || user?.accountType || user?.type || '').toLowerCase().trim();
  const normalizedRole = normalizeRole(rawRole);

  if (normalizedRole === ROLES.ADMIN || rawRole === 'admin' || rawRole === 'administrator' || user?.isAdmin === true) {
    return true;
  }

  const targetPerm = normalizePermission(permission);

  // 2. STAFF: Permission-based access applies ONLY to staff, reading directly from their staff profile
  if (normalizedRole === ROLES.STAFF) {
    const rawPerms = user?.permissions || user?.data?.permissions || user?.data?.user?.permissions || user?.staff?.permissions;
    if (Array.isArray(rawPerms)) {
      const expanded = expandStaffPermissions(rawPerms);
      return expanded.some((p) => normalizePermission(p) === targetPerm);
    }
    // If a staff member has no permissions array assigned, they have no access
    return false;
  }

  // 3. DOCTOR: Standard clinical permissions
  if (normalizedRole === ROLES.DOCTOR) {
    const doctorAllowed = [
      'VIEW_PATIENT', 'CREATE_PATIENT', 'EDIT_PATIENT',
      'VIEW_APPOINTMENT', 'CREATE_APPOINTMENT', 'EDIT_APPOINTMENT', 'CANCEL_APPOINTMENT',
      'VIEW_QUEUE', 'MANAGE_QUEUE', 'ISSUE_TOKEN',
      'VIEW_ODONTOGRAM', 'CREATE_ODONTOGRAM', 'EDIT_ODONTOGRAM',
      'VIEW_MR', 'MANAGE_MR', 'EDIT_MR',
      'MANAGE_FOLLOW_UP', 'EDIT_FOLLOW_UP', 'VIEW_REPORTS'
    ];
    return doctorAllowed.includes(targetPerm);
  }

  if (normalizedRole === ROLES.PATIENT) {
    return false;
  }

  return false;
};

/**
 * Checks whether the current user can access a specific route path
 */
export const canAccessRoute = (path, role, user = getCurrentUser()) => {
  const currentRole = role || getUserRole();
  const basePath = '/' + (path.split('/')[1] || '');

  // Admin has access to all application routes
  if (currentRole === ROLES.ADMIN) {
    return true;
  }

  const allowed = ROUTE_PERMISSIONS[path] || ROUTE_PERMISSIONS[basePath];
  if (!allowed) return true;
  if (!isRoleAllowed(currentRole, allowed)) return false;

  // Granular check for Staff role based on assigned privileges
  if (currentRole === ROLES.STAFF) {
    const requiredPerms = STAFF_ROUTE_PERMISSIONS[path] || STAFF_ROUTE_PERMISSIONS[basePath];
    if (requiredPerms && requiredPerms.length > 0) {
      const hasAny = requiredPerms.some((perm) => hasPermission(perm, user));
      if (!hasAny) return false;
    }
  }

  return true;
};

/**
 * Styling and badge details for UI
 */
export const ROLE_DETAILS = {
  [ROLES.ADMIN]: {
    label: 'Admin',
    badgeClass: 'bg-violet-100 text-violet-700 border-violet-200',
    description: 'Full Clinic Management & System Access',
  },
  [ROLES.DOCTOR]: {
    label: 'Doctor',
    badgeClass: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    description: 'Clinical Care, Appointments & Prescriptions',
  },
  [ROLES.STAFF]: {
    label: 'Staff',
    badgeClass: 'bg-sky-100 text-sky-700 border-sky-200',
    description: 'Reception, Patient Intake & Operations',
  },
  [ROLES.PATIENT]: {
    label: 'Patient',
    badgeClass: 'bg-indigo-100 text-indigo-700 border-indigo-200',
    description: 'Personal Appointments, Records & History',
  },
};
