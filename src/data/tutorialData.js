import { ROLES } from '../utils/rbac';

export const TUTORIAL_CATEGORIES = [
  { id: 'ALL', label: 'All Modules' },
  { id: 'GETTING_STARTED', label: 'Getting Started' },
  { id: 'FRONT_DESK', label: 'Front Desk & OPD' },
  { id: 'CLINICAL', label: 'Clinical Care' },
  { id: 'BILLING_LEADS', label: 'Billing & Leads' },
  { id: 'ADMIN', label: 'Administration' },
];

export const TUTORIAL_MODULES = [
  {
    id: 'getting-started',
    title: 'Workspace & Navigation Basics',
    subtitle: 'Learn the dashboard layout, live header alerts, and role-based menus.',
    category: 'GETTING_STARTED',
    duration: '3 min',
    route: '/dashboard',
    routeLabel: 'Open Dashboard',
    iconName: 'LayoutDashboard',
    accent: 'cyan',
    roles: [ROLES.ADMIN, ROLES.DOCTOR, ROLES.STAFF, ROLES.PATIENT],
    summary:
      'Get oriented with Kydoc Skin Care Clinic Management. Your workspace adapts automatically to your role—showing only the tools, KPIs, and records relevant to your daily responsibilities.',
    keyOutcomes: [
      'Read daily clinic KPIs and appointment trends at a glance',
      'Use the Live OPD Queue badge in the top header from any screen',
      'Navigate seamlessly across desktop sidebar and mobile bottom bar',
    ],
    steps: [
      {
        id: 'gs-1',
        title: 'Explore your role-tailored Dashboard',
        uiPath: 'Sidebar -> Dashboard',
        instruction:
          'Open the Dashboard to view live summary cards (Patients, Appointments, Prescriptions, and Live Queue), quick action tiles, and the 6-month appointment trend chart.',
        tip: 'Click any KPI card on the Dashboard to jump straight into that module.',
      },
      {
        id: 'gs-2',
        title: 'Monitor the Live OPD Queue indicator',
        uiPath: 'Top Header -> Live OPD Queue pill',
        instruction:
          'Look at the center of the top header bar. The Live OPD Queue pill displays how many patients are currently waiting in real time—no matter which page you are working on.',
        tip: 'Click the Live OPD Queue pill at any time to switch immediately to token management.',
      },
      {
        id: 'gs-3',
        title: 'Check your Profile & Role Permissions',
        uiPath: 'Top Right -> Profile Card -> My Profile',
        instruction:
          'Click your avatar card in the top-right corner to inspect your active role (Admin, Doctor, Staff, or Patient), clinic association, and quick shortcuts.',
        tip: 'On mobile devices, use the bottom navigation bar for 1-tap access to Home, Queue, Patients, Appointments, and Prescriptions.',
      },
    ],
    proTips: [
      'Admins have full access across every clinic module, including Staff & Roles and Subscription Plans.',
      'Doctors automatically see filtered views containing their assigned patients, appointments, and prescriptions.',
    ],
  },
  {
    id: 'opd-queue',
    title: 'OPD Queue & Walk-In Token Flow',
    subtitle: 'Issue tokens, manage priorities, call patients, and launch TV waiting display.',
    category: 'FRONT_DESK',
    duration: '5 min',
    route: '/queue',
    routeLabel: 'Open OPD Queue',
    iconName: 'Ticket',
    accent: 'amber',
    roles: [ROLES.ADMIN, ROLES.STAFF, ROLES.PATIENT],
    summary:
      'Keep your clinic reception calm and organized. Issue numbered tokens for walk-in or scheduled patients, prioritize urgent visits, play chime announcements, and mirror a waiting-room TV screen.',
    keyOutcomes: [
      'Issue new OPD tokens with patient & doctor assignment',
      'Prioritize Emergency/VIP/Appointment/Walk-in queues',
      'Call next patient, print token slips, and open TV Display mode',
    ],
    steps: [
      {
        id: 'opd-1',
        title: 'Issue a new walk-in or scheduled token',
        uiPath: 'OPD Queue -> Issue Token button',
        instruction:
          'Click "Issue Token", enter or select the patient, choose the consulting doctor, set priority level (Normal, Appointment, Priority, or Emergency), and generate the token.',
        tip: 'You can print a neat thermal/A4 Token Slip immediately after issuing a token.',
      },
      {
        id: 'opd-2',
        title: 'Call and serve waiting patients',
        uiPath: 'OPD Queue -> Token Row / Card Actions',
        instruction:
          'Use "Call" or "In Consultation" to bring the next patient into the doctor’s room. When the visit wraps up, mark the token as "Served / Completed".',
        tip: 'Enable the sound toggle in the queue toolbar to play a clinic chime when calling a token.',
      },
      {
        id: 'opd-3',
        title: 'Launch the Waiting Area TV Display',
        uiPath: 'OPD Queue -> TV Display button',
        instruction:
          'Click "TV Display" to open a clean full-screen monitor view designed for clinic lobby screens, showing Now Serving and Up Next token numbers.',
        tip: 'Filter by doctor or status (Waiting, In Consultation, Served) during busy peak hours.',
      },
    ],
    proTips: [
      'Queue changes broadcast automatically so the waiting count in the top Header stays synchronized.',
      'Patients logged into the Patient Portal can view Live Queue Status without editing tokens.',
    ],
    crudActions: [
      { action: 'ADD', label: 'Issue Token', how: 'Click "Issue Token", pick patient & doctor, set priority (Normal, Appointment, Priority, Emergency).' },
      { action: 'VIEW', label: 'TV & Slip', how: 'Click "TV Display" for lobby waiting monitor, or open/print any Token Slip.' },
      { action: 'EDIT', label: 'Call & Serve', how: 'Click "Call Next" or row controls to mark Waiting -> In Consultation -> Served.' },
      { action: 'DELETE', label: 'Cancel Token', how: 'Use the remove/cancel icon on a token row if a walk-in patient cancels.' },
    ],
  },
  {
    id: 'patients-records',
    title: 'Patient Registration & Profiles',
    subtitle: 'Add, view, edit, and delete skin care client profiles & clinical histories.',
    category: 'FRONT_DESK',
    duration: '5 min',
    route: '/patients',
    routeLabel: 'Open Patients',
    iconName: 'Users',
    accent: 'sky',
    roles: [ROLES.ADMIN, ROLES.DOCTOR, ROLES.STAFF],
    summary:
      'Complete patient lifecycle management: register new clients, search & filter by gender or assigned doctor, inspect full clinical timelines, update patient details, or remove records safely.',
    keyOutcomes: [
      'Add new patients with demographics, phone, and assigned doctor',
      'View full Patient Detail timelines & edit existing records',
      'Delete records safely with confirmation & RBAC protection',
    ],
    steps: [
      {
        id: 'pat-1',
        title: 'Add a new patient record',
        uiPath: 'Patients -> Add Patient button',
        instruction:
          'Click "Add Patient", enter full name, phone number, age/gender, assigned doctor, and skin/medical notes, then save.',
        tip: 'Always double-check the phone number so duplicate records are avoided during follow-ups and billing.',
      },
      {
        id: 'pat-2',
        title: 'View & filter patient profiles',
        uiPath: 'Patients -> Search / Filters -> Eye icon (View Patient Details)',
        instruction:
          'Search by name/phone or filter by gender/assigned status, then click the Eye icon on any row to open their full Patient Detail page.',
        tip: 'From Patient Detail, you can review past visits, skin charts, and prescriptions.',
      },
      {
        id: 'pat-3',
        title: 'Edit or Delete a patient record',
        uiPath: 'Patients -> Pencil icon (Edit) / Trash icon (Delete)',
        instruction:
          'Click the Pencil icon to update contact info, allergies, or doctor assignment. Click the red Trash icon and confirm to permanently delete a patient.',
        tip: 'Staff members require EDIT_PATIENT or DELETE_PATIENT permissions to see Edit/Delete buttons.',
      },
    ],
    proTips: [
      'When converting a lead from Enquiries, a patient record is created automatically without retyping.',
    ],
    crudActions: [
      { action: 'ADD', label: 'Add Patient', how: 'Click "Add Patient" (top-right or Dashboard) -> fill form -> Save.' },
      { action: 'VIEW', label: 'View Profile', how: 'Click the Eye icon ("View Patient Details") on any row or mobile card.' },
      { action: 'EDIT', label: 'Edit Patient', how: 'Click the Pencil icon ("Edit Patient") -> update details -> Save.' },
      { action: 'DELETE', label: 'Delete Patient', how: 'Click the Trash icon ("Delete Patient") -> confirm dialog.' },
    ],
  },
  {
    id: 'doctors-directory',
    title: 'Doctors & Specialists Directory',
    subtitle: 'Onboard dermatologists, edit schedules/status, and manage specialist profiles.',
    category: 'FRONT_DESK',
    duration: '4 min',
    route: '/doctors',
    routeLabel: 'Open Doctors',
    iconName: 'Stethoscope',
    accent: 'teal',
    roles: [ROLES.ADMIN, ROLES.STAFF, ROLES.PATIENT],
    summary:
      'Manage your clinic’s dermatologists and aesthetic specialists. Add doctors, filter by specialization or on-shift status, view profiles, edit schedules, or remove inactive doctors.',
    keyOutcomes: [
      'Add doctors with specialization, experience, and contact info',
      'View full Doctor Detail profiles and call directly',
      'Edit active status/details or delete doctor records',
    ],
    steps: [
      {
        id: 'doc-1',
        title: 'Add a new doctor or specialist',
        uiPath: 'Doctors -> Add Doctor button',
        instruction:
          'Click "Add Doctor", fill in full name, specialization (e.g., Dermatology), phone/email, years of experience, and status (Active/On Shift), then save.',
        tip: 'If your subscription seat limit is reached, the Add Doctor button shows an Upgrade Plan prompt.',
      },
      {
        id: 'doc-2',
        title: 'View details & filter by specialization',
        uiPath: 'Doctors -> Filters -> Eye icon (View Doctor Details)',
        instruction:
          'Filter the list by Specialization or Status, click the Phone icon to call, or click the Eye icon to open the Doctor Detail page.',
        tip: 'KPI cards at the top display Total Doctors, Active Doctors, On Shift count, and Avg Experience.',
      },
      {
        id: 'doc-3',
        title: 'Edit or Delete a doctor profile',
        uiPath: 'Doctors -> Pencil icon (Edit Doctor) / Trash icon (Delete Doctor)',
        instruction:
          'Click the Pencil icon to update specialization, contact info, or active status. Click the Trash icon to remove a doctor record.',
        tip: 'Keep doctor status updated to Active so they appear cleanly when booking appointments.',
      },
    ],
    proTips: [
      'Doctors added here automatically populate dropdowns in Appointments, OPD Queue, Skin Charts, and Billing.',
    ],
    crudActions: [
      { action: 'ADD', label: 'Add Doctor', how: 'Click "Add Doctor" -> enter specialization, experience & contact -> Save.' },
      { action: 'VIEW', label: 'View & Call', how: 'Click Eye icon ("View Doctor Details") or Phone icon to call directly.' },
      { action: 'EDIT', label: 'Edit Doctor', how: 'Click Pencil icon ("Edit Doctor") -> update info or status -> Save.' },
      { action: 'DELETE', label: 'Delete Doctor', how: 'Click Trash icon ("Delete Doctor") -> confirm removal.' },
    ],
  },
  {
    id: 'appointments-followup',
    title: 'Appointments & Post-Care Follow-Ups',
    subtitle: 'Schedule consultations, manage visit statuses, and track follow-up recalls.',
    category: 'FRONT_DESK',
    duration: '5 min',
    route: '/appointments',
    secondaryRoute: '/follow-up',
    routeLabel: 'Open Appointments',
    secondaryRouteLabel: 'Open Follow Up',
    iconName: 'CalendarDays',
    accent: 'indigo',
    roles: [ROLES.ADMIN, ROLES.DOCTOR, ROLES.STAFF, ROLES.PATIENT],
    summary:
      'Coordinate doctor calendars and ensure patients return on time for multi-session skin treatments such as peels, laser sittings, and post-procedure reviews.',
    keyOutcomes: [
      'Book, reschedule, and filter appointments by doctor, date, or status',
      'Inspect appointment details and update completion status',
      'Manage scheduled follow-ups under Appointments -> Follow Up',
    ],
    steps: [
      {
        id: 'apt-1',
        title: 'Book a new consultation',
        uiPath: 'Appointments -> Book / Add Appointment',
        instruction:
          'Select the patient, assign the consulting dermatologist/specialist, pick date and time slot, and specify the visit reason or skin concern.',
        tip: 'Use the Doctor and Date filters to inspect a specific specialist’s daily schedule.',
      },
      {
        id: 'apt-2',
        title: 'Track and update appointment status',
        uiPath: 'Appointments -> Row Actions / Detail View',
        instruction:
          'Move appointments from Scheduled/Confirmed to Completed once consultation finishes, or reschedule if the patient calls ahead.',
        tip: 'Click an appointment to view full Appointment Details and linked clinical context.',
      },
      {
        id: 'apt-3',
        title: 'Manage patient recall in Follow Up',
        uiPath: 'Sidebar -> Appointments -> Follow Up',
        instruction:
          'Open the Follow Up sub-menu to review upcoming post-treatment check-ins, call patients, and mark follow-ups as completed or postponed.',
        tip: 'Skin treatments like chemical peels and laser therapy often require 2–4 week follow-up reminders.',
      },
    ],
    proTips: [
      'Appointments marked as Follow-Up appear in the Follow Up tracker so reception never misses a recall.',
    ],
    crudActions: [
      { action: 'ADD', label: 'Book Visit', how: 'Click "Book Appointment" -> choose patient, doctor, date/time -> Save.' },
      { action: 'VIEW', label: 'View Details', how: 'Click Eye icon ("View Appointment Details") or Phone icon to call patient.' },
      { action: 'EDIT', label: 'Reschedule / Edit', how: 'Click Pencil icon ("Edit Appointment") -> change slot, doctor, or status.' },
      { action: 'DELETE', label: 'Cancel / Delete', how: 'Click Trash icon ("Delete Appointment") to cancel/remove a booking.' },
    ],
  },
  {
    id: 'skin-treatment-chart',
    title: 'Skin Treatment Chart (Face & Body Map)',
    subtitle: 'Visually map facial and body zones, log skin concerns, and track procedure plans.',
    category: 'CLINICAL',
    duration: '6 min',
    route: '/odontograms',
    routeLabel: 'Open Skin Charts',
    iconName: 'Activity',
    accent: 'teal',
    roles: [ROLES.ADMIN, ROLES.DOCTOR, ROLES.STAFF, ROLES.PATIENT],
    summary:
      'Document dermatology and aesthetic assessments visually. Click interactive Face or Body zones (Forehead, Cheeks, Jawline, Neck, Back, etc.) to log conditions, planned treatments, and estimated costs.',
    keyOutcomes: [
      'Switch between interactive Face and Body (Front/Back) skin maps',
      'Record conditions, procedures, treatment status, and pricing per zone',
      'Track Planned vs. Completed treatments for every patient',
    ],
    steps: [
      {
        id: 'skin-1',
        title: 'Create or open a patient Skin Treatment Chart',
        uiPath: 'Sidebar -> Skin Treatment Chart -> New Chart / Edit',
        instruction:
          'Click to create a new skin chart for a patient or open an existing chart from the list to review affected areas and total estimated cost.',
        tip: 'Summary KPIs at the top show total charts, in-progress plans, and completed treatments.',
      },
      {
        id: 'skin-2',
        title: 'Select Face or Body zones on the interactive map',
        uiPath: 'Skin Chart Modal -> Face / Body View -> Region Pin',
        instruction:
          'Toggle between Face and Body (Front/Back), then click any numbered skin region (e.g., Forehead, Left Cheek, Chin, Upper Back) to record findings.',
        tip: 'Color-coded pins show at a glance which areas have active concerns or completed procedures.',
      },
      {
        id: 'skin-3',
        title: 'Log condition, procedure, status, and cost',
        uiPath: 'Region Details Panel -> Save Chart',
        instruction:
          'Enter the skin condition (e.g., Acne / Breakouts, Pigmentation), recommended procedure (e.g., Laser Therapy, Chemical Peel), mark Diagnosed vs. Completed, and save.',
        tip: 'The chart automatically totals Planned vs. Completed procedures and overall treatment value.',
      },
    ],
    proTips: [
      'Patients can review their own Skin Chart in read-only mode to understand their treatment progress.',
    ],
    crudActions: [
      { action: 'ADD', label: 'New Chart', how: 'Click "New Skin Chart" -> pick patient -> click Face/Body zones -> Save.' },
      { action: 'VIEW', label: 'Inspect Chart', how: 'Click Eye/View on any patient row to see planned vs. completed zones & fees.' },
      { action: 'EDIT', label: 'Update Zones', how: 'Click Edit icon -> add/update zone conditions, procedures, or mark Completed.' },
      { action: 'DELETE', label: 'Delete Chart', how: 'Click Trash icon on a chart record (requires DELETE_ODONTOGRAM) to remove.' },
    ],
  },
  {
    id: 'digital-prescriptions',
    title: 'Digital Prescriptions & Printouts',
    subtitle: 'Write structured dermatology prescriptions, attach files, and print clean Rx sheets.',
    category: 'CLINICAL',
    duration: '4 min',
    route: '/prescriptions',
    routeLabel: 'Open Prescriptions',
    iconName: 'Pill',
    accent: 'purple',
    roles: [ROLES.ADMIN, ROLES.DOCTOR, ROLES.PATIENT],
    summary:
      'Create clear, legible prescriptions with topical creams, oral medications, dosage schedules, skincare routines, and diagnostic attachments—ready to print or download.',
    keyOutcomes: [
      'Issue prescriptions linked to a patient and prescribing doctor',
      'Attach clinical notes or supporting files/images',
      'Print formatted prescription sheets or update status',
    ],
    steps: [
      {
        id: 'rx-1',
        title: 'Create a new prescription',
        uiPath: 'Prescriptions -> New Prescription button',
        instruction:
          'Select the patient and doctor, add medications or skincare products with dosage, frequency, and duration, plus any general aftercare instructions.',
        tip: 'Include morning/evening application order in the notes for topical skincare regimens.',
      },
      {
        id: 'rx-2',
        title: 'View, edit, or update prescription status',
        uiPath: 'Prescriptions -> View / Edit / Status',
        instruction:
          'Use View to inspect the complete prescription card, Edit to adjust medications, or update the dispensing status.',
        tip: 'Filter prescriptions by doctor or status when reviewing past visits.',
      },
      {
        id: 'rx-3',
        title: 'Print a clinic-branded Rx sheet',
        uiPath: 'Prescriptions -> Print icon',
        instruction:
          'Click the Print button on any prescription row to open the Print Preview modal with clinic header, patient details, and clean medication table.',
        tip: 'Patients can access and print their own prescriptions anytime from "My Prescriptions".',
      },
    ],
    proTips: [
      'Doctors only see prescriptions they authored, keeping clinical workspaces focused and secure.',
    ],
    crudActions: [
      { action: 'ADD', label: 'New Rx', how: 'Click "New Prescription" -> select patient, add meds/skincare & notes -> Save.' },
      { action: 'VIEW', label: 'View & Print', how: 'Click Eye ("View Full Prescription Details") or Printer ("Print / View Rx").' },
      { action: 'EDIT', label: 'Edit Rx', how: 'Click Pencil ("Edit Prescription") to adjust medicines, dosage, or status.' },
      { action: 'DELETE', label: 'Delete Rx', how: 'Click Trash ("Delete Prescription") to remove a prescription.' },
    ],
  },
  {
    id: 'billing-invoices',
    title: 'Billing, Services & Invoice Settlement',
    subtitle: 'Generate itemized skin service invoices, apply discounts, and track payments.',
    category: 'BILLING_LEADS',
    duration: '5 min',
    route: '/billing',
    routeLabel: 'Open Billing',
    iconName: 'Receipt',
    accent: 'emerald',
    roles: [ROLES.ADMIN, ROLES.DOCTOR, ROLES.STAFF, ROLES.PATIENT],
    summary:
      'Streamline clinic checkout with pre-configured skin care services, itemized rate & discount calculations, multiple payment methods (Cash, UPI, Card, Insurance), and instant invoice printing.',
    keyOutcomes: [
      'Create itemized invoices using common skin care service presets',
      'Record payments via Cash, UPI, Credit/Debit Card, Bank Transfer, or Insurance',
      'Monitor Paid, Pending, and Overdue balances',
    ],
    steps: [
      {
        id: 'bill-1',
        title: 'Create an itemized patient invoice',
        uiPath: 'Billing & Invoices -> Create Invoice',
        instruction:
          'Choose the patient and doctor, add one or more line items from common skin services (e.g., Chemical peel session, Laser skin treatment, Consultation), and set quantity, rate, and discount.',
        tip: 'You can add multiple procedures on a single invoice and let Kydoc calculate totals automatically.',
      },
      {
        id: 'bill-2',
        title: 'Record payment method and status',
        uiPath: 'Invoice Form -> Payment Method & Status',
        instruction:
          'Select how the patient paid (Cash, UPI, Card, Bank Transfer, or Insurance) and set status to Paid, Pending, or Overdue.',
        tip: 'Use the status filter tabs to follow up quickly on Pending or Overdue invoices at day-end closing.',
      },
      {
        id: 'bill-3',
        title: 'Preview, print, or download receipts',
        uiPath: 'Billing Table -> View / Print actions',
        instruction:
          'Open any invoice to inspect line items or print a clean receipt for the patient.',
        tip: 'Patients can view "My Invoices" in their portal for transparent billing history.',
      },
    ],
    proTips: [
      'Reconcile Pending invoices against completed appointments before closing the front-desk shift.',
    ],
    crudActions: [
      { action: 'ADD', label: 'Create Invoice', how: 'Click "Create Invoice" -> pick patient, add skin services, discount & payment method.' },
      { action: 'VIEW', label: 'View & Print', how: 'Click "View & Print Bill" to preview itemized receipt or print/download.' },
      { action: 'EDIT', label: 'Update Status', how: 'Update invoice payment status between Pending, Paid, Overdue, or Cancelled.' },
      { action: 'DELETE', label: 'Delete Invoice', how: 'Click Trash ("Delete Invoice") and confirm to remove a billing record.' },
    ],
  },
  {
    id: 'enquiries-leads',
    title: 'Enquiries & Lead Conversion',
    subtitle: 'Capture incoming phone/walk-in leads, track follow-ups, and convert to patients.',
    category: 'BILLING_LEADS',
    duration: '4 min',
    route: '/enquiries',
    secondaryRoute: '/enquiry-follow-up',
    routeLabel: 'Open Enquiries',
    secondaryRouteLabel: 'Enquiry Follow Up',
    iconName: 'MessageSquare',
    accent: 'rose',
    roles: [ROLES.ADMIN, ROLES.STAFF, ROLES.PATIENT],
    summary:
      'Never lose a prospective skin care client. Log enquiries from phone calls, walk-ins, or social channels, assign urgency levels, track follow-up notes, and convert leads into patients.',
    keyOutcomes: [
      'Log new enquiries with priority tags (Low, Medium, High, Urgent)',
      'Update lead status and follow-up outcomes',
      'Convert qualified enquiries directly into registered patients',
    ],
    steps: [
      {
        id: 'enq-1',
        title: 'Log a new enquiry or lead',
        uiPath: 'Enquiries -> Add Enquiry',
        instruction:
          'Click "Add Enquiry", record the caller’s name, phone, treatment interest, priority level, and preferred doctor or callback date.',
        tip: 'Tag time-sensitive bridal or procedure enquiries as High or Urgent so they stand out.',
      },
      {
        id: 'enq-2',
        title: 'Track callback progress in Enquiry Follow Up',
        uiPath: 'Sidebar -> Enquiries -> Enquiry follow up',
        instruction:
          'Review pending enquiries, add call notes, and update the enquiry status as your front desk follows up.',
        tip: 'Consistent lead follow-up is one of the fastest ways to boost clinic appointment conversions.',
      },
      {
        id: 'enq-3',
        title: 'Convert an enquiry into a clinic patient',
        uiPath: 'Enquiry Row -> Convert Action',
        instruction:
          'Once the prospect decides to book, use the Convert action to turn the enquiry into an active patient record without re-entering details.',
        tip: 'After conversion, book their first consultation from Appointments or issue an OPD token.',
      },
    ],
    proTips: [
      'Patients see "Help & Enquiries" to submit questions directly to the clinic front desk.',
    ],
    crudActions: [
      { action: 'ADD', label: 'Add Enquiry', how: 'Click "Add Enquiry" -> log caller info, treatment interest & priority.' },
      { action: 'VIEW', label: 'View & Convert', how: 'Click Eye ("View details") or "Convert to patient" to create a patient record.' },
      { action: 'EDIT', label: 'Edit & Priority', how: 'Click Pencil ("Edit enquiry") to add notes, or click Priority badge to change urgency.' },
      { action: 'DELETE', label: 'Delete Lead', how: 'Click Trash ("Delete enquiry") to remove closed or spam enquiries.' },
    ],
  },
  {
    id: 'staff-rbac',
    title: 'Staff Management & Role Permissions',
    subtitle: 'Onboard clinic team members with 1-click presets or custom module permissions.',
    category: 'ADMIN',
    duration: '5 min',
    route: '/staff',
    routeLabel: 'Open Staff & Roles',
    iconName: 'UsersRound',
    accent: 'violet',
    roles: [ROLES.ADMIN, ROLES.STAFF],
    summary:
      'Control exactly what each staff member can see and do. Assign 1-click role templates like Receptionist, Nurse, Billing & Cashier, or fine-tune individual view, create, edit, and delete permissions.',
    keyOutcomes: [
      'Add staff profiles with employment role and status',
      'Apply 1-click role presets (Receptionist, Nurse, Billing, Technician, Manager)',
      'Customize granular per-module permissions safely',
    ],
    steps: [
      {
        id: 'stf-1',
        title: 'Add a new staff member',
        uiPath: 'Management -> Staff & Roles -> Add Staff',
        instruction:
          'Click "Add Staff", enter name, email, phone, employment role (Nurse, Receptionist, Technician, Billing, Admin), and employment type.',
        tip: 'Only Admins or Staff granted the MANAGE_STAFF permission can access Staff & Roles.',
      },
      {
        id: 'stf-2',
        title: 'Apply a 1-click Role Preset',
        uiPath: 'Staff Form -> Role Templates / Presets',
        instruction:
          'Choose a preset like "Receptionist / Front Desk", "Nurse / Assistant", "Billing & Cashier", or "View-Only Auditor" to auto-select standard permissions.',
        tip: 'Presets prevent accidental over-permissioning and save setup time.',
      },
      {
        id: 'stf-3',
        title: 'Fine-tune granular module permissions',
        uiPath: 'Staff Form / Detail -> Permission Groups',
        instruction:
          'Toggle specific capabilities across Patients, Appointments, OPD Queue, Skin Chart, Billing, Enquiries, and Follow-ups. Destructive actions like Delete are clearly highlighted.',
        tip: 'Sidebar links automatically hide modules for which a staff member lacks view permissions.',
      },
    ],
    proTips: [
      'Review staff permissions periodically and set inactive team members to ON_LEAVE or TERMINATED.',
    ],
    crudActions: [
      { action: 'ADD', label: 'Add Staff', how: 'Click "Add Staff" -> enter details, apply 1-click Role Preset -> Save.' },
      { action: 'VIEW', label: 'View & Export', how: 'Click Eye ("View Staff Details") or "Export CSV" to download staff roster.' },
      { action: 'EDIT', label: 'Edit & Privileges', how: 'Click "Edit Staff Profile" or "Quick Manage Privileges" to update access.' },
      { action: 'DELETE', label: 'Delete Staff', how: 'Click Trash ("Delete Staff") to remove a team member account.' },
    ],
  },
  {
    id: 'clinic-settings-plans',
    title: 'Clinic Settings & SaaS Subscription',
    subtitle: 'Configure clinic profile, alerts, and manage your Kydoc subscription plan.',
    category: 'ADMIN',
    duration: '4 min',
    route: '/settings',
    secondaryRoute: '/pricing',
    routeLabel: 'Open Settings',
    secondaryRouteLabel: 'Subscription Plans',
    iconName: 'Settings',
    accent: 'slate',
    roles: [ROLES.ADMIN],
    summary:
      'Keep your clinic branding, contact details, reminder preferences, and SaaS subscription up to date from the Administration panel.',
    keyOutcomes: [
      'Update clinic name, address, phone, and website shown across the app',
      'Configure SMS, WhatsApp, email receipts, and auto-queue toggles',
      'Review current SaaS plan usage, upgrade tiers, and download billing history',
    ],
    steps: [
      {
        id: 'set-1',
        title: 'Complete your Clinic Profile',
        uiPath: 'Management -> Clinic Settings -> Profile Tab',
        instruction:
          'Fill in your clinic name, tagline, contact email, phone, address, city/state, and website, then save changes.',
        tip: 'Your Clinic Name appears in the top header bar and printed clinic documents.',
      },
      {
        id: 'set-2',
        title: 'Configure notifications and security preferences',
        uiPath: 'Clinic Settings -> Preferences & Security',
        instruction:
          'Enable or disable SMS reminders, WhatsApp alerts, email receipts, auto queue calling, and session timeout settings as suited to your workflow.',
        tip: 'Keep email receipts enabled for seamless digital invoice delivery.',
      },
      {
        id: 'set-3',
        title: 'Manage Subscription & Billing Plans',
        uiPath: 'Management -> Subscription & Plans',
        instruction:
          'Inspect your active plan, clinic usage quotas, available upgrade tiers, and past SaaS subscription invoices.',
        tip: 'Subscription & Plans is strictly reserved for Admin accounts.',
      },
    ],
    proTips: [
      'Always verify your clinic phone and address before printing patient prescriptions or invoices.',
    ],
    crudActions: [
      { action: 'ADD', label: 'Upgrade / Plan', how: 'Go to Management -> Subscription & Plans to pick or upgrade a tier.' },
      { action: 'VIEW', label: 'Billing History', how: 'Check SaaS Subscription tab for active plan quotas & invoices.' },
      { action: 'EDIT', label: 'Update Profile', how: 'Edit Clinic Name, phone, address, alerts & working hours -> Save.' },
      { action: 'DELETE', label: 'Cancel Plan', how: 'Manage or cancel active subscription from the Subscription overview.' },
    ],
  },
];

export const WORKFLOW_CHEATSHEET = [
  {
    id: 'wf-walkin',
    title: 'Standard Walk-In Patient Journey',
    badge: 'Front Desk -> Doctor -> Checkout',
    roles: ['Receptionist', 'Doctor', 'Cashier'],
    steps: [
      'Register patient in Patients (if first visit) or locate existing profile.',
      'Issue an OPD Token in OPD Queue & Tokens and assign the consulting Doctor.',
      'Doctor calls patient, opens Skin Treatment Chart to map concerns & procedures.',
      'Doctor issues a Digital Prescription and schedules a Follow-Up date.',
      'Front desk generates an itemized Invoice in Billing & Invoices and records payment.',
    ],
  },
  {
    id: 'wf-lead',
    title: 'Phone / Social Lead to Booked Visit',
    badge: 'Growth & Conversion',
    roles: ['Admin', 'Front Desk'],
    steps: [
      'Log the incoming caller in Enquiries with skin concern & urgency.',
      'Track callback notes in Enquiries -> Enquiry follow up.',
      'Click Convert when ready to register them as a Patient.',
      'Schedule their consultation slot in Appointments.',
    ],
  },
  {
    id: 'wf-staff-setup',
    title: 'Onboarding a New Clinic Team Member',
    badge: 'Admin Setup',
    roles: ['Admin'],
    steps: [
      'Go to Management -> Staff & Roles and click Add Staff.',
      'Pick a 1-click preset (e.g., Receptionist / Nurse / Billing).',
      'Adjust any granular view/create/edit/delete permissions.',
      'Have the staff member sign in and complete the Learning Tutorial.',
    ],
  },
];

export const ROLE_CAPABILITY_SUMMARY = [
  {
    role: ROLES.ADMIN,
    title: 'Admin / Clinic Owner',
    color: 'violet',
    access: 'Full access to all modules, analytics, Staff & Roles, Clinic Settings, and Subscription Plans.',
  },
  {
    role: ROLES.DOCTOR,
    title: 'Doctor / Specialist',
    color: 'emerald',
    access: 'Focused clinical workspace: My Patients, My Appointments, Follow Up, Skin Treatment Charts, My Prescriptions, and Billing & Services.',
  },
  {
    role: ROLES.STAFF,
    title: 'Staff (Reception / Nurse / Billing)',
    color: 'sky',
    access: 'Permission-driven access across OPD Queue, Patients, Appointments, Enquiries, Skin Charts, Billing, and Inventory.',
  },
  {
    role: ROLES.PATIENT,
    title: 'Patient Portal',
    color: 'cyan',
    access: 'Personal dashboard, Live Queue Status, Our Doctors, My Appointments, My Skin Chart, My Prescriptions, My Invoices, and Help & Enquiries.',
  },
];

export const TUTORIAL_FAQS = [
  {
    q: 'Why do I not see Staff & Roles or Clinic Settings in my sidebar?',
    a: 'Kydoc uses Role-Based Access Control (RBAC). Only Admin accounts (and Staff with the MANAGE_STAFF permission for Staff & Roles) can see administrative configuration menus.',
  },
  {
    q: 'How does the Live OPD Queue badge in the top header stay updated?',
    a: 'The header listens to clinic queue updates and periodically syncs waiting token counts so reception and admins always see real-time waiting numbers.',
  },
  {
    q: 'Where is my tutorial completion progress saved?',
    a: 'Your step checkboxes and completed modules are saved automatically in your browser so you can resume learning anytime or reset progress to re-train.',
  },
  {
    q: 'Can Doctors see patients assigned to other doctors?',
    a: 'No. When signed in as a Doctor, the Dashboard, Patients, Appointments, and Prescriptions views automatically filter to show only your assigned clinical records.',
  },
];

export const GUIDED_TOUR_STEPS = [
  {
    id: 'tour-welcome',
    badge: 'Step 1 of 5',
    title: 'Welcome to Kydoc Skin Care Clinic',
    description:
      'Kydoc brings your front desk, dermatologists, skin charts, prescriptions, and billing together in one calm, role-aware workspace.',
    highlightArea: 'Full Workspace Overview',
    targetPath: '/dashboard',
    tips: [
      'Your interface automatically adapts to your signed-in role.',
      'Use the Learning Tutorial anytime for step-by-step guides.',
    ],
  },
  {
    id: 'tour-header',
    badge: 'Step 2 of 5',
    title: 'Top Bar: Live OPD & Profile Controls',
    description:
      'Keep an eye on waiting room volume from anywhere using the Live OPD Queue pill in the center of the header, and access your profile or Tutorial shortcut on the right.',
    highlightArea: 'Top Navigation Header',
    targetPath: '/queue',
    tips: [
      'The amber badge shows how many patients are currently waiting.',
      'Click your Profile Card to inspect role details or sign out safely.',
    ],
  },
  {
    id: 'tour-sidebar',
    badge: 'Step 3 of 5',
    title: 'Left Sidebar: Role-Filtered Modules',
    description:
      'Navigate cleanly between Dashboard, OPD Queue, Patients, Doctors, Appointments (+ Follow Up), Skin Treatment Chart, Prescriptions, Billing, and Enquiries.',
    highlightArea: 'Sidebar Navigation Rail',
    targetPath: '/patients',
    tips: [
      'Nested sub-items like Follow Up and Enquiry follow up appear as tree branches.',
      'Admins also see the Management section for Staff & Roles, Settings, and Plans.',
    ],
  },
  {
    id: 'tour-clinical',
    badge: 'Step 4 of 5',
    title: 'Interactive Skin Charts & Digital Rx',
    description:
      'Map facial and body treatment regions visually in Skin Treatment Chart, log procedures & pricing, and issue printable prescriptions in seconds.',
    highlightArea: 'Clinical Care Modules',
    targetPath: '/odontograms',
    tips: [
      'Switch between Face and Body (Front/Back) views inside Skin Chart.',
      'Print clean prescriptions and itemized invoices directly from any record.',
    ],
  },
  {
    id: 'tour-tutorial',
    badge: 'Step 5 of 5',
    title: 'Track Your Mastery in Learning Tutorial',
    description:
      'Check off steps as you practice each module, explore end-to-end clinic workflows in the Cheat Sheet, and jump straight into any live screen.',
    highlightArea: 'Training & Help Center',
    targetPath: '/tutorial',
    tips: [
      'Filter lessons by "Recommended for my role" to focus on what matters most.',
      'You can relaunch this Quick Tour anytime from the Learning Tutorial header.',
    ],
  },
];

export const LIVE_WALKTHROUGH_STEPS = [
  {
    id: 'wt-welcome',
    badge: 'Welcome',
    title: 'Welcome! Let’s Take a Quick Tour',
    description:
      'We’ll show you each main screen in a few seconds—how to add, view, edit, and delete records.',
    route: '/dashboard',
    targetSelector: null,
    placement: 'center',
    roles: [ROLES.ADMIN, ROLES.DOCTOR, ROLES.STAFF, ROLES.PATIENT],
  },
  {
    id: 'wt-patients',
    badge: 'Patients',
    title: 'Manage Your Patients',
    description:
      'Click "Add Patient" to register someone new. Use the row icons to view, edit, or delete anytime.',
    route: '/patients',
    targetSelector: '[data-tour="add-patient-btn"]',
    placement: 'bottom',
    roles: [ROLES.ADMIN, ROLES.DOCTOR, ROLES.STAFF],
    crudSummary: {
      add: 'Add Patient',
      view: 'Eye icon',
      edit: 'Pencil icon',
      del: 'Trash icon',
    },
  },
  {
    id: 'wt-doctors',
    badge: 'Doctors',
    title: 'Add Your Doctors',
    description:
      'Click "Add Doctor" to add specialists. You can call, view, edit, or remove doctors from the table.',
    route: '/doctors',
    targetSelector: '[data-tour="add-doctor-btn"]',
    placement: 'bottom',
    roles: [ROLES.ADMIN, ROLES.STAFF],
    crudSummary: {
      add: 'Add Doctor',
      view: 'Eye & Phone',
      edit: 'Pencil icon',
      del: 'Trash icon',
    },
  },
  {
    id: 'wt-queue',
    badge: 'OPD Queue',
    title: 'Run Your Waiting Queue',
    description:
      'Click "Issue Token" for walk-ins, click "Call Next" when ready, or open TV Display for your lobby.',
    route: '/queue',
    targetSelector: '[data-tour="issue-token-btn"]',
    placement: 'bottom',
    roles: [ROLES.ADMIN, ROLES.STAFF],
    crudSummary: {
      add: 'Issue Token',
      view: 'TV / Slip',
      edit: 'Call Next',
      del: 'Cancel',
    },
  },
  {
    id: 'wt-appointments',
    badge: 'Appointments',
    title: 'Book Visits & Follow-Ups',
    description:
      'Click "Book Appointment" to schedule a visit. Use Follow Up in the sidebar for repeat check-ins.',
    route: '/appointments',
    targetSelector: '[data-tour="add-appointment-btn"]',
    placement: 'bottom',
    roles: [ROLES.ADMIN, ROLES.DOCTOR, ROLES.STAFF],
    crudSummary: {
      add: 'Book Visit',
      view: 'Eye icon',
      edit: 'Pencil icon',
      del: 'Trash icon',
    },
  },
  {
    id: 'wt-skin-chart',
    badge: 'Skin Chart',
    title: 'Map Skin Treatments',
    description:
      'Click "New Skin Chart" and tap any Face or Body area to record concerns, treatments, and fees.',
    route: '/odontograms',
    targetSelector: '[data-tour="add-skin-chart-btn"]',
    placement: 'bottom',
    roles: [ROLES.ADMIN, ROLES.DOCTOR, ROLES.STAFF],
    crudSummary: {
      add: 'New Chart',
      view: 'Face/Body Map',
      edit: 'Update Zones',
      del: 'Delete Chart',
    },
  },
  {
    id: 'wt-prescriptions',
    badge: 'Prescriptions',
    title: 'Write & Print Prescriptions',
    description:
      'Click "New Prescription" to add medicines or skincare routines, and print clean Rx sheets in 1 click.',
    route: '/prescriptions',
    targetSelector: '[data-tour="add-prescription-btn"]',
    placement: 'bottom',
    roles: [ROLES.ADMIN, ROLES.DOCTOR],
    crudSummary: {
      add: 'New Rx',
      view: 'Eye & Print',
      edit: 'Pencil icon',
      del: 'Trash icon',
    },
  },
  {
    id: 'wt-billing',
    badge: 'Billing',
    title: 'Create Bills & Receipts',
    description:
      'Click "Create Invoice" to bill for treatments, select Cash/UPI/Card, and print patient receipts.',
    route: '/billing',
    targetSelector: '[data-tour="add-invoice-btn"]',
    placement: 'bottom',
    roles: [ROLES.ADMIN, ROLES.DOCTOR, ROLES.STAFF],
    crudSummary: {
      add: 'Create Invoice',
      view: 'View & Print',
      edit: 'Paid / Pending',
      del: 'Trash icon',
    },
  },
  {
    id: 'wt-enquiries',
    badge: 'Enquiries',
    title: 'Track & Convert Leads',
    description:
      'Click "Add Enquiry" to save phone or walk-in inquiries, and convert them into Patients in 1 click.',
    route: '/enquiries',
    targetSelector: '[data-tour="add-enquiry-btn"]',
    placement: 'bottom',
    roles: [ROLES.ADMIN, ROLES.STAFF],
    crudSummary: {
      add: 'Add Enquiry',
      view: 'Eye & Convert',
      edit: 'Pencil icon',
      del: 'Trash icon',
    },
  },
  {
    id: 'wt-staff',
    badge: 'Staff & Settings',
    title: 'Add Staff & Clinic Settings',
    description:
      'Click "Add Staff" to invite team members with 1-click role presets, and update your clinic info in Settings.',
    route: '/staff',
    targetSelector: '[data-tour="add-staff-btn"]',
    placement: 'bottom',
    roles: [ROLES.ADMIN],
    crudSummary: {
      add: 'Add Staff',
      view: 'Eye / CSV',
      edit: 'Permissions',
      del: 'Trash icon',
    },
  },
  {
    id: 'wt-complete',
    badge: 'All Set!',
    title: 'You’re Ready to Go!',
    description:
      'That’s it! Click "?" in the top bar anytime if you need help on any screen.',
    route: '/tutorial',
    targetSelector: null,
    placement: 'center',
    roles: [ROLES.ADMIN, ROLES.DOCTOR, ROLES.STAFF, ROLES.PATIENT],
  },
];
