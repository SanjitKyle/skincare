import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ImagePlus,
  Pill,
  Printer,
  RotateCcw,
  Settings2,
  Trash2,
  X,
} from 'lucide-react';
import { ContextProvider } from '../../context/store';
import { getStoredClinicId } from '../../services/enquiries';

const getLetterheadStorageKey = () => {
  const clinicId = getStoredClinicId();
  return clinicId ? `kydoc_rx_letterhead_v1_${clinicId}` : 'kydoc_rx_letterhead_v1_default';
};

const loadLetterheadConfig = () => {
  try {
    const raw = localStorage.getItem(getLetterheadStorageKey());
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const saveLetterheadConfig = (cfg) => {
  try {
    localStorage.setItem(getLetterheadStorageKey(), JSON.stringify(cfg));
  } catch (err) {
    console.warn('Could not save letterhead config:', err);
  }
};

const FREQUENCY_READABLE = {
  OD: 'Once a day',
  BD: 'Twice a day',
  TDS: 'Thrice a day',
  QID: 'Four times a day',
  SOS: 'As needed (SOS)',
  STAT: 'Immediate single dose',
  HS: 'At bedtime',
  Custom: 'As directed',
};

const formatFormPrefix = (form = '') => {
  const f = String(form || '').trim().toLowerCase();
  if (f.includes('tablet')) return 'TAB';
  if (f.includes('capsule')) return 'CAP';
  if (f.includes('syrup')) return 'SYP';
  if (f.includes('gel')) return 'GEL';
  if (f.includes('ointment')) return 'OINT';
  if (f.includes('cream')) return 'CREAM';
  if (f.includes('mouthwash')) return 'MW';
  if (f.includes('injection')) return 'INJ';
  if (f.includes('drop')) return 'DROPS';
  return f ? f.toUpperCase() : 'TAB';
};

const formatDoseDisplay = (med) => {
  const prefix = formatFormPrefix(med.dosageForm);
  if (med.quantity) {
    const unit =
      prefix === 'TAB'
        ? 'Tablet(s)'
        : prefix === 'CAP'
        ? 'Capsule(s)'
        : 'Unit(s)';
    return `${med.quantity} ${unit}`;
  }
  return med.dosage || '1 Unit(s)';
};

export const PrescriptionPrintModal = ({
  isOpen,
  onClose,
  prescription = null,
  clinicName = 'Skin & Multispeciality Clinic',
  clinicAddress = '',
  clinicPhone = '',
  clinicTiming = '',
}) => {
  const printRef = useRef(null);
  const logoInputRef = useRef(null);
  const { Patients, Doctors, currentUser } = useContext(ContextProvider) || {};

  const [showSettings, setShowSettings] = useState(false);
  const [config, setConfig] = useState(() => loadLetterheadConfig());

  useEffect(() => {
    if (isOpen) {
      setConfig(loadLetterheadConfig());
    }
  }, [isOpen]);

  const updateConfigField = (key, value) => {
    setConfig((prev) => {
      const next = { ...prev, [key]: value };
      saveLetterheadConfig(next);
      return next;
    });
  };

  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      updateConfigField('logoDataUrl', ev.target?.result || '');
    };
    reader.readAsDataURL(file);
    if (logoInputRef.current) logoInputRef.current.value = '';
  };

  const handleResetConfig = () => {
    setConfig({});
    saveLetterheadConfig({});
  };

  const safePatients = useMemo(() => {
    if (Array.isArray(Patients)) return Patients;
    if (Array.isArray(Patients?.data)) return Patients.data;
    return [];
  }, [Patients]);

  const safeDoctors = useMemo(() => {
    if (Array.isArray(Doctors)) return Doctors;
    if (Array.isArray(Doctors?.data)) return Doctors.data;
    return [];
  }, [Doctors]);

  if (!isOpen || !prescription) return null;

  // Resolve Patient
  const pId =
    typeof prescription.patientId === 'object'
      ? prescription.patientId?._id || prescription.patientId?.id
      : prescription.patientId;
  const foundP = safePatients.find((p) => String(p._id || p.id) === String(pId));
  const patient =
    foundP || (typeof prescription.patientId === 'object' ? prescription.patientId : null);

  const patientName =
    patient?.full_name || patient?.name || prescription.patientName || 'Patient';
  const patientShortId =
    patient?.uhid ||
    patient?.patientId ||
    (pId ? `PAT-${String(pId).slice(-4).toUpperCase()}` : '—');
  const hasValue = (val) => {
    if (val === null || val === undefined) return false;
    const str = String(val).trim();
    return str !== '' && str !== '—' && str !== '-' && str.toLowerCase() !== 'n/a';
  };

  const patientAge = hasValue(patient?.age || prescription.patientAge) ? (patient?.age || prescription.patientAge) : '';
  const patientGender = hasValue(patient?.gender || prescription.patientGender) ? (patient?.gender || prescription.patientGender) : '';
  const ageGenderStr = [patientAge ? `${patientAge}y` : '', patientGender].filter(Boolean).join(', ');
  const patientPhone = hasValue(patient?.phone || prescription.patientPhone) ? (patient?.phone || prescription.patientPhone) : '';
  const patientBlood = hasValue(patient?.blood_group || prescription.patientBloodGroup) ? (patient?.blood_group || prescription.patientBloodGroup) : '';
  const patientAddress = hasValue(patient?.address || prescription.patientAddress) ? (patient?.address || prescription.patientAddress) : '';
  const patientWeight = hasValue(prescription.vitalsSnapshot?.weight || patient?.weight) ? (prescription.vitalsSnapshot?.weight || patient?.weight) : '';
  const patientHeight = hasValue(prescription.vitalsSnapshot?.height || patient?.height) ? (prescription.vitalsSnapshot?.height || patient?.height) : '';
  const heightWeightStr = [patientHeight, patientWeight].filter(Boolean).join(' / ');
  const consultationType = hasValue(prescription.consultationType) ? prescription.consultationType : 'OPD';

  // Resolve Doctor
  const dId =
    typeof prescription.doctorId === 'object'
      ? prescription.doctorId?._id || prescription.doctorId?.id
      : prescription.doctorId;
  const foundD = safeDoctors.find((d) => String(d._id || d.id) === String(dId));
  const doctor =
    foundD || (typeof prescription.doctorId === 'object' ? prescription.doctorId : null);

  const rawDoctorName =
    doctor?.full_name || doctor?.name || prescription.doctorName || 'Doctor';
  const displayDoctorName = /^dr\.?\s/i.test(rawDoctorName)
    ? rawDoctorName
    : `Dr. ${rawDoctorName}`;
  const doctorReg =
    doctor?.reg_no || doctor?.registrationNumber || prescription.doctorReg || '';

  // Dynamic letterhead values (saved config overrides defaults)
  const effectiveClinicName =
    config.clinicDisplayName ||
    currentUser?.clinicName ||
    clinicName ||
    'Skin & Multispeciality Clinic';
  const effectiveTagline =
    config.clinicTagline !== undefined
      ? config.clinicTagline
      : 'SKIN & MULTISPECIALITY CLINIC';
  const effectiveQualLine1 =
    config.doctorQualLine1 !== undefined
      ? config.doctorQualLine1
      : doctor?.qualification || 'MBBS, MD (Dermatology)';
  const effectiveQualLine2 =
    config.doctorQualLine2 !== undefined
      ? config.doctorQualLine2
      : doctor?.department || '';
  const effectiveQualLine3 =
    config.doctorQualLine3 !== undefined ? config.doctorQualLine3 : '';
  const effectiveSpecialization =
    config.doctorSpecialization !== undefined
      ? config.doctorSpecialization
      : (doctor?.specialization || 'AESTHETIC DERMATOLOGIST & HAIR SPECIALIST').toUpperCase();
  const effectivePhoneRaw =
    config.footerPhone !== undefined
      ? config.footerPhone
      : clinicPhone || currentUser?.phone || '';
  const effectiveEmailRaw =
    config.footerEmail !== undefined
      ? config.footerEmail
      : currentUser?.email || '';
  const effectiveAddressRaw =
    config.footerAddress !== undefined
      ? config.footerAddress
      : clinicAddress || currentUser?.address || '';
  const effectiveWebsiteRaw =
    config.footerWebsite !== undefined
      ? config.footerWebsite
      : '';

  const effectivePhone = hasValue(effectivePhoneRaw) ? effectivePhoneRaw : '';
  const effectiveEmail = hasValue(effectiveEmailRaw) ? effectiveEmailRaw : '';
  const effectiveAddress = hasValue(effectiveAddressRaw) ? effectiveAddressRaw : '';
  const effectiveWebsite = hasValue(effectiveWebsiteRaw) ? effectiveWebsiteRaw : '';

  const footerItems = [
    effectivePhone
      ? {
          key: 'phone',
          value: effectivePhone,
          icon: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#374151">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm3.6 13.7c-.2.5-1.1 1-1.5 1.1-.4.1-.9.1-1.5-.1-.4-.1-.9-.3-1.5-.6-2.5-1.1-4.1-3.6-4.2-3.8-.1-.2-1-1.3-1-2.5s.6-1.8.9-2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.4.2.5.7 1.7.8 1.8.1.1.1.3 0 .4-.1.2-.2.3-.3.4-.1.1-.3.3-.4.4-.1.1-.3.3-.1.5.1.2.6 1 1.4 1.7.9.8 1.7 1.1 2 1.2.2.1.4.1.5-.1.1-.2.6-.7.8-.9.2-.2.3-.2.5-.1.2.1 1.3.6 1.5.7.2.1.4.2.4.3.1.2.1.7-.1 1.2z" />
            </svg>
          ),
          style: { fontSize: '9.5px', fontWeight: '600', color: '#1f2937' },
        }
      : null,
    effectiveEmail
      ? {
          key: 'email',
          value: effectiveEmail,
          icon: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#374151">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 13.5c0 .55-.45 1-1 1H8c-.55 0-1-.45-1-1v-7c0-.55.45-1 1-1h8c.55 0 1 .45 1 1v7zm-1.2-6.2L12 12.1 8.2 9.3 8 9.15V10l4 2.9 4-2.9v-.85l-.2.15z" />
            </svg>
          ),
          style: { fontSize: '9px', fontWeight: '600', color: '#1f2937', wordBreak: 'break-all' },
        }
      : null,
    effectiveAddress
      ? {
          key: 'address',
          value: effectiveAddress,
          icon: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#374151">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 15.5s-4-3.7-4-6.7c0-2.2 1.8-4 4-4s4 1.8 4 4c0 3-4 6.7-4 6.7zm0-5.2c.83 0 1.5-.67 1.5-1.5S12.83 9.3 12 9.3s-1.5.67-1.5 1.5.67 1.5 1.5 1.5z" />
            </svg>
          ),
          style: { fontSize: '9px', fontWeight: '500', color: '#1f2937', lineHeight: '1.3' },
        }
      : null,
    effectiveWebsite
      ? {
          key: 'website',
          value: effectiveWebsite,
          icon: (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="#374151">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm6.93 9h-2.95a15.65 15.65 0 0 0-1.38-5.01A8.03 8.03 0 0 1 18.93 11zM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96zM4.26 14C4.1 13.36 4 12.69 4 12s.1-1.36.26-2h3.38c-.08.66-.14 1.32-.14 2s.06 1.34.14 2H4.26zm.82 2h2.95c.32 1.25.78 2.45 1.38 3.56A7.987 7.987 0 0 1 5.08 16zm2.95-8H5.08a7.987 7.987 0 0 1 4.33-3.56A15.65 15.65 0 0 0 8.03 8zM12 19.96c-.83-1.2-1.48-2.53-1.91-3.96h3.82c-.43 1.43-1.08 2.76-1.91 3.96zM14.34 14H9.66c-.09-.66-.16-1.32-.16-2s.07-1.35.16-2h4.68c.09.65.16 1.32.16 2s-.07 1.34-.16 2zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a8.03 8.03 0 0 1-4.33 3.56zM16.36 14c.08-.66.14-1.32.14-2s-.06-1.34-.14-2h3.38c.16.64.26 1.31.26 2s-.1 1.36-.26 2h-3.38z" />
            </svg>
          ),
          style: { fontSize: '9px', fontWeight: '600', color: '#1f2937' },
        }
      : null,
  ].filter(Boolean);
  const effectiveNotice =
    config.redNoticeText !== undefined
      ? config.redNoticeText
      : 'Free visit is applicable within 15 days.\nNot valid for medico-legal purpose.';
  const logoDataUrl = config.logoDataUrl || currentUser?.clinicLogo || '';

  const rxNumber =
    prescription.prescriptionNumber ||
    `RX-${String(prescription._id || '').slice(-6).toUpperCase()}`;
  const rxDateObj = prescription.createdAt ? new Date(prescription.createdAt) : new Date();
  const rxDateTime = `${rxDateObj
    .toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
    .replace(/\//g, '-')} ${rxDateObj.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })}`;

  const followUpDateStr = prescription.followUpDate
    ? new Date(prescription.followUpDate)
        .toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
        .replace(/\//g, '-')
    : '';

  const diagnosisText = Array.isArray(prescription.diagnosis)
    ? prescription.diagnosis.join(', ')
    : prescription.diagnosis || '';
  const symptomsLine = [prescription.chiefComplaint, diagnosisText]
    .filter(Boolean)
    .join(' — ');

  const medications = Array.isArray(prescription.medications)
    ? prescription.medications
    : [];
  const attachments = Array.isArray(prescription.attachments)
    ? prescription.attachments
    : [];

  // Print using isolated iframe for crisp A4 output
  const handlePrint = () => {
    const content = printRef.current;
    if (!content) return;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow.document;
    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Prescription_${rxNumber}</title>
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet">
        <style>
          @page {
            size: A4 portrait;
            margin: 6mm;
          }
          * {
            box-sizing: border-box;
          }
          html, body {
            margin: 0;
            padding: 0;
            background: #ffffff;
            color: #111827;
            font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .rx-sheet {
            min-height: 282mm;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
          }
        </style>
      </head>
      <body onload="setTimeout(function(){ window.print(); }, 250);">
        ${content.innerHTML}
      </body>
      </html>
    `);
    doc.close();

    iframe.contentWindow.onafterprint = function () {
      document.body.removeChild(iframe);
    };
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/75 backdrop-blur-sm overflow-y-auto animate-[fadeIn_0.2s_ease-out]">
      <div className="bg-white w-full max-w-4xl rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[96vh] my-auto">
        {/* Top Controls Bar */}
        <div className="px-4 sm:px-6 py-3 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center text-cyan-300">
              <Pill className="w-4 h-4" />
            </div>
            <div>
              <span className="font-bold text-sm text-white">Prescription Letterhead</span>
              <span className="text-xs font-mono text-slate-400 ml-2">({rxNumber})</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Hidden dynamic logo input */}
            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              onChange={handleLogoUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              {logoDataUrl ? 'Change Logo' : 'Upload Logo'}
            </button>

            <button
              type="button"
              onClick={() => setShowSettings((s) => !s)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border transition-colors ${
                showSettings
                  ? 'bg-cyan-600 border-cyan-500 text-white'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
              }`}
            >
              <Settings2 className="w-3.5 h-3.5" /> Letterhead
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-1.5 bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-400 hover:to-teal-400 text-slate-950 rounded-xl text-xs font-black flex items-center gap-1.5 shadow-md cursor-pointer transition-all"
            >
              <Printer className="w-4 h-4" /> Print / PDF
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Collapsible Dynamic Letterhead Editor */}
        {showSettings && (
          <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 shrink-0 space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-extrabold text-slate-800 uppercase tracking-wider text-[11px]">
                Customize Clinic Letterhead (Saved automatically for all prescriptions)
              </span>
              <div className="flex items-center gap-2">
                {logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => updateConfigField('logoDataUrl', '')}
                    className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> Remove Logo
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleResetConfig}
                  className="px-2.5 py-1 bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-lg font-bold flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Reset
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                placeholder="Clinic Name (under logo)"
                value={config.clinicDisplayName ?? ''}
                onChange={(e) => updateConfigField('clinicDisplayName', e.target.value)}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-cyan-500"
              />
              <input
                type="text"
                placeholder="Tagline (e.g. SKIN & MULTISPECIALITY CLINIC)"
                value={config.clinicTagline ?? ''}
                onChange={(e) => updateConfigField('clinicTagline', e.target.value)}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-cyan-500"
              />
              <input
                type="text"
                placeholder="Doctor Specialization Headline"
                value={config.doctorSpecialization ?? ''}
                onChange={(e) => updateConfigField('doctorSpecialization', e.target.value)}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-cyan-500"
              />
              <input
                type="text"
                placeholder="Qualification Line 1 (e.g. Medical Officer)"
                value={config.doctorQualLine1 ?? ''}
                onChange={(e) => updateConfigField('doctorQualLine1', e.target.value)}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-cyan-500"
              />
              <input
                type="text"
                placeholder="Qualification Line 2 (e.g. Fellowship in Dermatology)"
                value={config.doctorQualLine2 ?? ''}
                onChange={(e) => updateConfigField('doctorQualLine2', e.target.value)}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-cyan-500"
              />
              <input
                type="text"
                placeholder="Qualification Line 3 (optional)"
                value={config.doctorQualLine3 ?? ''}
                onChange={(e) => updateConfigField('doctorQualLine3', e.target.value)}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-cyan-500"
              />
              <input
                type="text"
                placeholder="Footer Phone / WhatsApp"
                value={config.footerPhone ?? ''}
                onChange={(e) => updateConfigField('footerPhone', e.target.value)}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-cyan-500"
              />
              <input
                type="text"
                placeholder="Footer Email"
                value={config.footerEmail ?? ''}
                onChange={(e) => updateConfigField('footerEmail', e.target.value)}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-cyan-500"
              />
              <input
                type="text"
                placeholder="Footer Website (e.g. www.clinic.com)"
                value={config.footerWebsite ?? ''}
                onChange={(e) => updateConfigField('footerWebsite', e.target.value)}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-cyan-500"
              />
              <input
                type="text"
                placeholder="Footer Full Address"
                value={config.footerAddress ?? ''}
                onChange={(e) => updateConfigField('footerAddress', e.target.value)}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-cyan-500 sm:col-span-2"
              />
              <input
                type="text"
                placeholder="Red Notice Text (above signature)"
                value={config.redNoticeText ?? ''}
                onChange={(e) => updateConfigField('redNoticeText', e.target.value)}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg outline-none focus:border-cyan-500"
              />
            </div>
          </div>
        )}

        {/* ==================== A4 PRINTABLE PREVIEW AREA ==================== */}
        <div className="p-3 sm:p-6 overflow-y-auto bg-slate-200/70 flex justify-center">
          <div className="bg-white shadow-xl border border-slate-300 w-full max-w-[794px]">
            <div ref={printRef}>
              <div
                className="rx-sheet"
                style={{
                  width: '100%',
                  minHeight: '1020px',
                  backgroundColor: '#ffffff',
                  color: '#111827',
                  fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif",
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                {/* TOP + BODY */}
                <div>
                  {/* 1. LETTERHEAD HEADER (Exact layout style matching reference) */}
                  <div
                    style={{
                      position: 'relative',
                      backgroundColor: '#ededed',
                      padding: '22px 26px 18px 26px',
                      borderBottom: '2px solid #262626',
                      overflow: 'hidden',
                    }}
                  >
                    {/* Top-right Decorative Layered Waves SVG */}
                    <svg
                      viewBox="0 0 280 120"
                      preserveAspectRatio="none"
                      style={{
                        position: 'absolute',
                        top: 0,
                        right: 0,
                        width: '260px',
                        height: '112px',
                        pointerEvents: 'none',
                      }}
                    >
                      <path
                        d="M70,0 C110,45 190,30 280,82 L280,0 Z"
                        fill="#737373"
                        opacity="0.88"
                      />
                      <path
                        d="M115,0 C155,38 220,24 280,62 L280,0 Z"
                        fill="#a3a3a3"
                        opacity="0.9"
                      />
                      <path
                        d="M160,0 C195,28 242,16 280,44 L280,0 Z"
                        fill="#525252"
                        opacity="0.9"
                      />
                    </svg>

                    <table
                      style={{
                        width: '100%',
                        borderCollapse: 'collapse',
                        position: 'relative',
                        zIndex: 2,
                      }}
                    >
                      <tbody>
                        <tr>
                          {/* Left: Dynamic Clinic Logo + Clinic Name + Tagline */}
                          <td
                            style={{
                              width: '30%',
                              verticalAlign: 'middle',
                              textAlign: 'center',
                              paddingRight: '18px',
                              borderRight: '1.5px solid #9ca3af',
                            }}
                          >
                            {logoDataUrl ? (
                              <img
                                src={logoDataUrl}
                                alt="Clinic Logo"
                                style={{
                                  maxWidth: '115px',
                                  maxHeight: '68px',
                                  objectFit: 'contain',
                                  display: 'block',
                                  margin: '0 auto 6px auto',
                                }}
                              />
                            ) : (
                              <div
                                style={{
                                  width: '62px',
                                  height: '62px',
                                  margin: '0 auto 6px auto',
                                  borderRadius: '14px',
                                  border: '1.5px dashed #6b7280',
                                  backgroundColor: '#e5e7eb',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '10px',
                                  fontWeight: '700',
                                  color: '#4b5563',
                                  textAlign: 'center',
                                  lineHeight: '1.2',
                                }}
                              >
                                UPLOAD
                                <br />
                                LOGO
                              </div>
                            )}

                            <div
                              style={{
                                fontSize: '18px',
                                fontWeight: '800',
                                color: '#1f2937',
                                lineHeight: '1.15',
                                letterSpacing: '-0.3px',
                              }}
                            >
                              {effectiveClinicName}
                            </div>
                            {effectiveTagline && (
                              <div
                                style={{
                                  fontSize: '7.5px',
                                  fontWeight: '700',
                                  color: '#4b5563',
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.6px',
                                  marginTop: '3px',
                                }}
                              >
                                {effectiveTagline}
                              </div>
                            )}
                          </td>

                          {/* Right: Doctor Name + Qualifications + Divider + Specialization */}
                          <td
                            style={{
                              width: '70%',
                              verticalAlign: 'middle',
                              paddingLeft: '22px',
                            }}
                          >
                            <div
                              style={{
                                fontSize: '26px',
                                fontWeight: '700',
                                color: '#111827',
                                letterSpacing: '-0.3px',
                                lineHeight: '1.15',
                              }}
                            >
                              {displayDoctorName}
                            </div>

                            <div
                              style={{
                                fontSize: '11.5px',
                                fontWeight: '500',
                                color: '#1f2937',
                                marginTop: '6px',
                                lineHeight: '1.45',
                              }}
                            >
                              {effectiveQualLine1 && <div>{effectiveQualLine1}</div>}
                              {effectiveQualLine2 && <div>{effectiveQualLine2}</div>}
                              {effectiveQualLine3 && <div>{effectiveQualLine3}</div>}
                              {doctorReg && !effectiveQualLine3 && (
                                <div style={{ fontSize: '10.5px', color: '#374151' }}>
                                  Reg. No: {doctorReg}
                                </div>
                              )}
                            </div>

                            {/* Thin horizontal ornament line with center diamond */}
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                margin: '10px 0 8px 0',
                                maxWidth: '340px',
                              }}
                            >
                              <div style={{ flex: 1, height: '1px', backgroundColor: '#6b7280' }} />
                              <span
                                style={{
                                  margin: '0 8px',
                                  fontSize: '8px',
                                  color: '#374151',
                                  lineHeight: 1,
                                }}
                              >
                                ◆
                              </span>
                              <div style={{ flex: 1, height: '1px', backgroundColor: '#6b7280' }} />
                            </div>

                            <div
                              style={{
                                fontSize: '11.5px',
                                fontWeight: '600',
                                color: '#1f2937',
                                letterSpacing: '0.6px',
                                textTransform: 'uppercase',
                              }}
                            >
                              {effectiveSpecialization}
                            </div>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* MAIN CONTENT AREA */}
                  <div style={{ padding: '16px 26px 14px 26px' }}>
                    {/* 2. TWO-COLUMN PATIENT DETAILS GRID */}
                    <table
                      style={{
                        width: '100%',
                        borderCollapse: 'collapse',
                        fontSize: '11px',
                        lineHeight: '1.65',
                        color: '#111827',
                        marginBottom: '14px',
                      }}
                    >
                      <tbody>
                        <tr>
                          <td style={{ width: '58%', verticalAlign: 'top', paddingRight: '12px' }}>
                            <div>
                              <strong>Patient Name &amp; Patient ID:</strong>{' '}
                              <span>
                                {patientName}
                                {hasValue(patientShortId) ? ` | ${patientShortId}` : ''}
                              </span>
                            </div>
                            {ageGenderStr && (
                              <div>
                                <strong>Age / Gender:</strong> <span>{ageGenderStr}</span>
                              </div>
                            )}
                            {heightWeightStr && (
                              <div>
                                <strong>Height / Weight:</strong> <span>{heightWeightStr}</span>
                              </div>
                            )}
                            {patientAddress && (
                              <div>
                                <strong>Address:</strong> <span>{patientAddress}</span>
                              </div>
                            )}
                          </td>

                          <td style={{ width: '42%', verticalAlign: 'top' }}>
                            <div>
                              <strong>Date &amp; Time:</strong> <span>{rxDateTime}</span>
                            </div>
                            {patientPhone && (
                              <div>
                                <strong>Mobile No:</strong> <span>{patientPhone}</span>
                              </div>
                            )}
                            {patientBlood && (
                              <div>
                                <strong>Blood Group:</strong> <span>{patientBlood}</span>
                              </div>
                            )}
                            {consultationType && (
                              <div>
                                <strong>Consultation Type:</strong> <span>{consultationType}</span>
                              </div>
                            )}
                          </td>
                        </tr>
                      </tbody>
                    </table>

                    {/* 3. SYMPTOMS / DIAGNOSIS LINE */}
                    {(symptomsLine ||
                      (prescription.patientAllergiesSnapshot &&
                        prescription.patientAllergiesSnapshot.length > 0)) && (
                      <div
                        style={{
                          fontSize: '11px',
                          color: '#111827',
                          marginBottom: '14px',
                          lineHeight: '1.5',
                        }}
                      >
                        {symptomsLine && (
                          <div>
                            <strong>Symptoms / Diagnosis:</strong> {symptomsLine}
                          </div>
                        )}
                        {prescription.patientAllergiesSnapshot &&
                          prescription.patientAllergiesSnapshot.length > 0 && (
                            <div style={{ color: '#991b1b', fontWeight: '700', marginTop: '2px' }}>
                              Known Allergies: {prescription.patientAllergiesSnapshot.join(', ')}
                            </div>
                          )}
                      </div>
                    )}

                    {/* 4. MEDICATION (Rx) LABEL & BORDERED TABLE */}
                    <div
                      style={{
                        fontSize: '11.5px',
                        fontWeight: '700',
                        color: '#111827',
                        marginBottom: '6px',
                      }}
                    >
                      Medication (Rx):
                    </div>

                    {medications.length > 0 && (
                      <table
                        style={{
                          width: '100%',
                          borderCollapse: 'collapse',
                          fontSize: '10.5px',
                          color: '#111827',
                          marginBottom: '16px',
                        }}
                      >
                        <thead>
                          <tr>
                            <th
                              style={{
                                border: '1px solid #374151',
                                padding: '7px 8px',
                                textAlign: 'left',
                                fontWeight: '700',
                                width: '48px',
                                fontSize: '10px',
                              }}
                            >
                              S.NO
                            </th>
                            <th
                              style={{
                                border: '1px solid #374151',
                                padding: '7px 8px',
                                textAlign: 'left',
                                fontWeight: '700',
                                width: '32%',
                                fontSize: '10px',
                              }}
                            >
                              MEDICINE
                            </th>
                            <th
                              style={{
                                border: '1px solid #374151',
                                padding: '7px 8px',
                                textAlign: 'left',
                                fontWeight: '700',
                                width: '13%',
                                fontSize: '10px',
                              }}
                            >
                              DOSE
                            </th>
                            <th
                              style={{
                                border: '1px solid #374151',
                                padding: '7px 8px',
                                textAlign: 'left',
                                fontWeight: '700',
                                width: '17%',
                                fontSize: '10px',
                              }}
                            >
                              FREQUENCY
                            </th>
                            <th
                              style={{
                                border: '1px solid #374151',
                                padding: '7px 8px',
                                textAlign: 'left',
                                fontWeight: '700',
                                width: '13%',
                                fontSize: '10px',
                              }}
                            >
                              DURATION
                            </th>
                            <th
                              style={{
                                border: '1px solid #374151',
                                padding: '7px 8px',
                                textAlign: 'left',
                                fontWeight: '700',
                                width: '20%',
                                fontSize: '10px',
                              }}
                            >
                              NOTES
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {medications.map((m, idx) => {
                            const prefix = formatFormPrefix(m.dosageForm);
                            const freqReadable =
                              FREQUENCY_READABLE[m.frequency] || m.frequency || 'As directed';
                            const timing = m.timing || '';
                            const durationStr = m.duration?.value
                              ? `${m.duration.value} ${m.duration.unit || 'Day(s)'}`
                              : 'To Be Continued';

                            return (
                              <tr key={idx}>
                                <td
                                  style={{
                                    border: '1px solid #374151',
                                    padding: '9px 8px',
                                    verticalAlign: 'top',
                                  }}
                                >
                                  {idx + 1}
                                </td>
                                <td
                                  style={{
                                    border: '1px solid #374151',
                                    padding: '9px 8px',
                                    verticalAlign: 'top',
                                  }}
                                >
                                  <div
                                    style={{
                                      fontWeight: '700',
                                      textTransform: 'uppercase',
                                      fontSize: '10.5px',
                                      lineHeight: '1.3',
                                    }}
                                  >
                                    {prefix} {String(m.medicineName || '').toUpperCase()}
                                    {m.strength ? ` ${m.strength}` : ''}
                                  </div>
                                  {m.genericName && (
                                    <div
                                      style={{
                                        fontSize: '9px',
                                        color: '#4b5563',
                                        marginTop: '2px',
                                        textTransform: 'uppercase',
                                      }}
                                    >
                                      {m.genericName}
                                    </div>
                                  )}
                                </td>
                                <td
                                  style={{
                                    border: '1px solid #374151',
                                    padding: '9px 8px',
                                    verticalAlign: 'top',
                                  }}
                                >
                                  {formatDoseDisplay(m)}
                                </td>
                                <td
                                  style={{
                                    border: '1px solid #374151',
                                    padding: '9px 8px',
                                    verticalAlign: 'top',
                                    lineHeight: '1.35',
                                  }}
                                >
                                  <div>({freqReadable})</div>
                                  {timing && <div>{timing}</div>}
                                </td>
                                <td
                                  style={{
                                    border: '1px solid #374151',
                                    padding: '9px 8px',
                                    verticalAlign: 'top',
                                  }}
                                >
                                  {durationStr}
                                </td>
                                <td
                                  style={{
                                    border: '1px solid #374151',
                                    padding: '9px 8px',
                                    verticalAlign: 'top',
                                    textTransform: 'uppercase',
                                    fontSize: '9.5px',
                                    lineHeight: '1.35',
                                  }}
                                >
                                  {m.instructions || ''}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    )}

                    {/* Attached Scanned Images (if any) */}
                    {attachments.length > 0 && (
                      <div style={{ marginBottom: '16px' }}>
                        {attachments.map((att, aIdx) => (
                          <div
                            key={aIdx}
                            style={{
                              border: '1px solid #cbd5e1',
                              padding: '6px',
                              marginBottom: '8px',
                              textAlign: 'center',
                            }}
                          >
                            <img
                              src={att.fileUrl}
                              alt={att.fileName || 'Prescription Attachment'}
                              style={{
                                maxWidth: '100%',
                                maxHeight: '340px',
                                objectFit: 'contain',
                                display: 'block',
                                margin: '0 auto',
                              }}
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    {/* 5. INVESTIGATION, ADVICE, FOLLOW-UP + HANDWRITTEN SIGNATURE AREA */}
                    <table
                      style={{
                        width: '100%',
                        borderCollapse: 'collapse',
                        marginTop: '8px',
                      }}
                    >
                      <tbody>
                        <tr>
                          {/* Left: Investigation / Advice / Follow-up */}
                          <td
                            style={{
                              width: '56%',
                              verticalAlign: 'top',
                              fontSize: '10.5px',
                              lineHeight: '1.6',
                              paddingRight: '16px',
                            }}
                          >
                            {prescription.diagnosticTestsAdvised &&
                              prescription.diagnosticTestsAdvised.length > 0 && (
                                <div style={{ marginBottom: '8px' }}>
                                  <strong>Investigation:</strong>{' '}
                                  <span style={{ textTransform: 'uppercase' }}>
                                    {prescription.diagnosticTestsAdvised.join(', ')}
                                  </span>
                                </div>
                              )}

                            {prescription.generalAdvice && (
                              <div style={{ marginBottom: '8px' }}>
                                <strong>Advice:</strong> {prescription.generalAdvice}
                              </div>
                            )}

                            {followUpDateStr && (
                              <div style={{ marginBottom: '8px' }}>
                                <strong>Follow-Up:</strong> {followUpDateStr}
                                {prescription.followUpInstructions
                                  ? ` (${prescription.followUpInstructions})`
                                  : ''}
                              </div>
                            )}
                          </td>

                          {/* Right: Optional Red Notice + Blank Handwritten Signature Space */}
                          <td
                            style={{
                              width: '44%',
                              verticalAlign: 'bottom',
                              textAlign: 'center',
                              paddingTop: '18px',
                            }}
                          >
                            {effectiveNotice && (
                              <div
                                style={{
                                  fontSize: '9px',
                                  fontWeight: '600',
                                  color: '#dc2626',
                                  lineHeight: '1.35',
                                  whiteSpace: 'pre-line',
                                  marginBottom: '12px',
                                }}
                              >
                                {effectiveNotice}
                              </div>
                            )}

                            {/* Blank Signature Area — for doctor to sign by hand */}
                            <div
                              style={{
                                height: '62px',
                                width: '190px',
                                margin: '0 auto',
                              }}
                            />
                            <div
                              style={{
                                borderTop: '1px solid #374151',
                                width: '190px',
                                margin: '0 auto',
                                paddingTop: '4px',
                                fontSize: '9.5px',
                                fontWeight: '700',
                                color: '#374151',
                              }}
                            >
                              {displayDoctorName}
                            </div>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 6. BOTTOM CONTACT FOOTER BAND (only shows columns that have values) */}
                {footerItems.length > 0 && (
                  <div
                    style={{
                      backgroundColor: '#e5e7eb',
                      borderTop: '1px solid #d1d5db',
                      padding: '14px 20px',
                      marginTop: '20px',
                    }}
                  >
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                      <tbody>
                        <tr>
                          {footerItems.map((item, idx) => (
                            <td
                              key={item.key}
                              style={{
                                width: `${Math.round(100 / footerItems.length)}%`,
                                textAlign: 'center',
                                verticalAlign: 'top',
                                padding: '0 8px',
                                borderRight:
                                  idx < footerItems.length - 1
                                    ? '1px solid #9ca3af'
                                    : 'none',
                              }}
                            >
                              <div
                                style={{
                                  marginBottom: '4px',
                                  display: 'flex',
                                  justifyContent: 'center',
                                }}
                              >
                                {item.icon}
                              </div>
                              <div style={item.style}>{item.value}</div>
                            </td>
                          ))}
                        </tr>
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
