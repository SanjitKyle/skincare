import React, { useContext, useMemo } from 'react';
import { X, Printer, User, Stethoscope, Clock, ShieldAlert, Sparkles, Building2, CheckCircle2, Ticket } from 'lucide-react';
import { PRIORITY_LEVELS } from '../../services/queueStorage';
import { ContextProvider } from '../../context/store';

// High-fidelity vector thermal barcode generator
const VectorBarcode = ({ code }) => {
  const bars = useMemo(() => {
    const cleanStr = String(code || 'OPD-TOKEN').toUpperCase();
    const pattern = [2, 1, 2, 1]; // Start guard
    for (let i = 0; i < cleanStr.length; i++) {
      const c = cleanStr.charCodeAt(i);
      pattern.push(
        (c % 3) + 1,
        ((c >> 1) % 2) + 1,
        ((c >> 2) % 3) + 1,
        ((c >> 3) % 2) + 1
      );
    }
    pattern.push(2, 1, 2, 2); // Stop guard
    return pattern;
  }, [code]);

  let currentX = 8;
  return (
    <svg viewBox="0 0 260 40" className="w-full max-w-[230px] h-9 mx-auto" preserveAspectRatio="none">
      {bars.map((w, idx) => {
        const x = currentX;
        currentX += w * 2.2;
        if (idx % 2 === 0) {
          return <rect key={idx} x={x} y="0" width={w * 2} height="40" fill="#0f172a" shapeRendering="crispEdges" />;
        }
        return null;
      })}
    </svg>
  );
};

export const TokenSlipModal = ({ tokenData, onClose }) => {
  const { currentUser, Doctors, Patients } = useContext(ContextProvider) || {};

  if (!tokenData) return null;

  const priorityMeta = PRIORITY_LEVELS[tokenData.priority] || PRIORITY_LEVELS.NORMAL;

  // Resolve clinic branding dynamically
  const clinicName = (
    currentUser?.clinicName || 
    localStorage.getItem('clinicName') || 
    tokenData.clinicName || 
    'Skin Care Clinic'
  ).trim();

  // Format date & time cleanly
  const formattedDate = useMemo(() => {
    const d = tokenData.createdAt ? new Date(tokenData.createdAt) : new Date();
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }, [tokenData.createdAt]);

  const formattedTime = useMemo(() => {
    if (tokenData.issuedTime && String(tokenData.issuedTime).trim()) {
      return String(tokenData.issuedTime).trim();
    }
    if (tokenData.createdAt) {
      try {
        return new Date(tokenData.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
      } catch {}
    }
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  }, [tokenData.issuedTime, tokenData.createdAt]);

  // Generate authentic slip reference & patient ID (instead of raw MongoDB ObjectId)
  const slipRef = useMemo(() => {
    const rawId = String(tokenData._id || tokenData.id || '');
    const shortHash = rawId.length > 6 ? rawId.slice(-6).toUpperCase() : '84391E';
    const dateNum = new Date().toISOString().slice(2, 10).replace(/-/g, '');
    const code = (tokenData.tokenCode || `T-${String(tokenData.tokenNumber || 1).padStart(2, '0')}`).replace(/[^A-Z0-9]/gi, '');
    return `OPD-${dateNum}-${code}-${shortHash}`;
  }, [tokenData]);

  const shortSlipNumber = useMemo(() => {
    const rawId = String(tokenData._id || tokenData.id || '');
    return rawId.length > 4 ? rawId.slice(-4).toUpperCase() : String(tokenData.tokenNumber || '01').padStart(3, '0');
  }, [tokenData]);

  const patientUHID = useMemo(() => {
    if (tokenData.patientId) {
      const pid = String(tokenData.patientId);
      return `UHID-SKN-${pid.slice(-5).toUpperCase()}`;
    }
    return `WALK-IN-${shortSlipNumber}`;
  }, [tokenData.patientId, shortSlipNumber]);

  // Resolve Doctor Details
  const doctorDisplayName = useMemo(() => {
    if (tokenData.doctorName && tokenData.doctorName.trim()) {
      return tokenData.doctorName.startsWith('Dr.') ? tokenData.doctorName : `Dr. ${tokenData.doctorName}`;
    }
    return 'Consultant Doctor';
  }, [tokenData.doctorName]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/70 backdrop-blur-xs animate-[fadeIn_0.15s_ease-out] overflow-y-auto">
      {/* Print-Only Style Isolation */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #printable-token-slip, #printable-token-slip * {
            visibility: visible !important;
          }
          #printable-token-slip {
            position: fixed !important;
            left: 50% !important;
            top: 20px !important;
            transform: translateX(-50%) !important;
            width: 80mm !important;
            max-width: 80mm !important;
            margin: 0 auto !important;
            padding: 8px !important;
            background: #ffffff !important;
            color: #000000 !important;
            box-shadow: none !important;
            border: 1px dashed #475569 !important;
            border-radius: 4px !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      {/* Modal Card with constrained max-height to avoid bottom clipping */}
      <div className="bg-white w-full max-w-[390px] rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] my-auto relative">
        
        {/* Top App Header (Screen-only) */}
        <div className="no-print bg-gradient-to-r from-cyan-700 via-teal-700 to-cyan-800 px-5 py-3 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-white/15 backdrop-blur-xs flex items-center justify-center text-base border border-white/20">
              <Ticket className="w-4 h-4 text-cyan-200" />
            </div>
            <div>
              <h3 className="text-sm font-black tracking-tight leading-tight">Clinic OPD Token</h3>
              <p className="text-[10px] text-cyan-100/90 font-medium truncate max-w-[200px]">{clinicName}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/25 text-white flex items-center justify-center transition-all cursor-pointer border border-white/10"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Printable Slip Container */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 bg-slate-100/80 print:p-0 print:bg-white print:overflow-visible">
          
          {/* Authentic Thermal Receipt Slip Paper */}
          <div 
            id="printable-token-slip" 
            className="bg-white rounded-2xl border border-slate-200/90 shadow-md p-4 sm:p-5 relative space-y-3.5 font-sans"
          >
            
            {/* Top Cutout Notch Accent */}
            <div className="no-print absolute -top-3 left-1/2 -translate-x-1/2 w-6 h-3 bg-slate-100/80 rounded-b-full border-b border-x border-slate-200/90" />

            {/* Clinic Official Header */}
            <div className="text-center pb-3 border-b-2 border-dashed border-slate-300">
              <div className="inline-flex items-center justify-center gap-1.5 mb-0.5">
                <span className="w-2 h-2 rounded-full bg-cyan-600" />
                <h2 className="text-base font-black tracking-tight text-slate-900 uppercase">
                  {clinicName}
                </h2>
                <span className="w-2 h-2 rounded-full bg-cyan-600" />
              </div>
              <p className="text-[10.5px] font-bold text-slate-600 uppercase tracking-wider">
                Outpatient Department (OPD)
              </p>
              <div className="flex items-center justify-center gap-2 text-[10px] text-slate-500 font-medium mt-1">
                <span>📅 {formattedDate}</span>
                <span>•</span>
                <span>⏰ {formattedTime}</span>
              </div>
              <p className="text-[9.5px] text-slate-400 font-mono mt-0.5">
                Slip Ref: #{shortSlipNumber}
              </p>
            </div>

            {/* Token Badge Section */}
            <div className="text-center py-2 bg-gradient-to-b from-slate-50 to-cyan-50/30 rounded-xl border border-slate-200/70 p-3">
              <span className="text-[9.5px] font-black uppercase tracking-widest text-slate-400 block">
                Queue Token Number
              </span>
              <div className="text-5xl font-black tracking-tight text-cyan-600 font-mono drop-shadow-xs my-0.5">
                {tokenData.tokenCode || `T-${String(tokenData.tokenNumber || 1).padStart(2, '0')}`}
              </div>
              
              {/* Priority Indicator Pill */}
              <div className="mt-1.5 flex justify-center">
                <span className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-black border shadow-2xs ${priorityMeta.badgeClass}`}>
                  <span className={`w-2 h-2 rounded-full ${priorityMeta.dotClass} animate-pulse`} />
                  <span>{priorityMeta.iconText} {priorityMeta.label} Priority</span>
                </span>
              </div>
              <div className="mt-2 text-[10px] font-semibold text-slate-500">
                Department: <span className="text-slate-800">Dermatology & Skin Care</span>
              </div>
            </div>

            {/* Patient & Consultation Details (Clean Monospace/Clinical Key-Value Table) */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 divide-y divide-slate-200/80 text-[11px]">
              
              {/* Patient Name */}
              <div className="p-2.5 flex justify-between items-center">
                <span className="text-slate-500 font-medium flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-slate-400" /> Patient:
                </span>
                <span className="font-bold text-slate-900 text-right truncate max-w-[190px]">
                  {tokenData.patientName || tokenData.patientSnapshot?.name || 'Walk-in Patient'}
                </span>
              </div>

              {/* UHID & Demographics */}
              <div className="p-2.5 flex justify-between items-center text-[10.5px]">
                <span className="text-slate-500 font-medium">UHID / Age / Gender:</span>
                <span className="font-semibold text-slate-700 text-right font-mono">
                  {patientUHID} • {(tokenData.age || tokenData.patientSnapshot?.age) ? `${tokenData.age || tokenData.patientSnapshot?.age}Y` : 'Adult'} / {(tokenData.gender || tokenData.patientSnapshot?.gender)?.[0]?.toUpperCase() || 'M'}
                </span>
              </div>

              {/* Consulting Doctor */}
              <div className="p-2.5 flex justify-between items-center">
                <span className="text-slate-500 font-medium flex items-center gap-1.5">
                  <Stethoscope className="w-3.5 h-3.5 text-slate-400" /> Doctor:
                </span>
                <span className="font-bold text-cyan-900 text-right truncate max-w-[190px]">
                  {doctorDisplayName}
                </span>
              </div>

              {/* Service Requested */}
              <div className="p-2.5 flex justify-between items-center">
                <span className="text-slate-500 font-medium flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" /> Service:
                </span>
                <span className="font-bold text-teal-700 text-right truncate max-w-[190px]">
                  {tokenData.service || 'General Dermatology Consultation'}
                </span>
              </div>

              {/* Patient Category */}
              <div className="p-2.5 flex justify-between items-center text-[10.5px]">
                <span className="text-slate-500 font-medium">Category:</span>
                <span className="font-semibold text-slate-700">
                  {tokenData.isNewPatient ? '🆕 New Walk-in Registration' : '📂 Registered Existing Patient'}
                </span>
              </div>

              {/* Queue Status */}
              <div className="p-2.5 flex justify-between items-center text-[10.5px] bg-cyan-50/30">
                <span className="text-cyan-800 font-medium">Status:</span>
                <span className="font-bold text-cyan-700">
                  Waiting (Est. wait: ~5-10 min)
                </span>
              </div>
            </div>

            {/* Realistic Clinical Barcode & Security Ref */}
            <div className="text-center pt-2.5 pb-1 border-t-2 border-dashed border-slate-300 space-y-1.5">
              <VectorBarcode code={slipRef} />
              
              <p className="text-[10px] text-slate-600 font-mono font-bold tracking-widest uppercase">
                * {slipRef} *
              </p>
              
              <div className="bg-slate-50 rounded-lg p-2 border border-slate-200/60 mt-1">
                <p className="text-[9.5px] text-slate-600 font-medium leading-relaxed">
                  Please be seated in the waiting area. You will be called when your token number appears on the display.
                </p>
                <p className="text-[8.5px] text-slate-400 font-medium mt-1">
                  Valid for today's session only • Non-transferable
                </p>
              </div>
            </div>

            {/* Serrated Receipt Bottom Notch Effect */}
            <div className="no-print pt-1 flex justify-center items-center gap-1 text-slate-300">
              <span className="text-[9px] font-mono tracking-widest text-slate-400">
                ----------------- ✂ TEAR HERE -----------------
              </span>
            </div>
          </div>
        </div>

        {/* Modal Action Buttons (Locked to bottom, guaranteed visible) */}
        <div className="no-print px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center gap-3 shrink-0">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 text-xs font-bold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-100 transition-all cursor-pointer shadow-2xs active:scale-[0.98]"
          >
            Done
          </button>
          <button
            onClick={handlePrint}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-700 hover:to-teal-700 text-white rounded-xl text-xs font-bold shadow-md shadow-cyan-600/25 transition-all cursor-pointer active:scale-[0.98]"
          >
            <Printer className="w-4 h-4" /> Print Slip
          </button>
        </div>
      </div>
    </div>
  );
};
