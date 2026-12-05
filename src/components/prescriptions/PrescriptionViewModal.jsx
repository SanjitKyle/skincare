import React, { useState, useContext, useRef } from 'react';
import { 
  X, Pill, Stethoscope, User, Calendar, Phone, Heart, 
  ShieldAlert, Activity, FileText, CheckCircle2, Clock, AlertCircle, 
  Sparkles, Tag, Printer, Layers, AlertTriangle, ArrowRight, MapPin, Droplet,
  Upload, Image as ImageIcon, Download, ExternalLink, ZoomIn, FileImage, Paperclip
} from 'lucide-react';
import { ContextProvider } from '../../context/store';
import { uploadPrescriptionAttachment } from '../../services/prescriptions';

export const PrescriptionViewModal = ({
  isOpen,
  onClose,
  prescription = null,
  onOpenPrint = null,
  onAttachmentAdded = null
}) => {
  const { Patients, Doctors, token, user } = useContext(ContextProvider) || {};
  const [zoomImage, setZoomImage] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef(null);

  if (!isOpen || !prescription) return null;

  const safePatients = Array.isArray(Patients) ? Patients : (Array.isArray(Patients?.data) ? Patients.data : []);
  const safeDoctors = Array.isArray(Doctors) ? Doctors : (Array.isArray(Doctors?.data) ? Doctors.data : []);

  // Resolve Patient Data
  const pId = typeof prescription.patientId === 'object' ? (prescription.patientId?._id || prescription.patientId?.id) : prescription.patientId;
  const foundP = safePatients.find((p) => String(p._id || p.id) === String(pId));
  const patient = foundP || (typeof prescription.patientId === 'object' ? prescription.patientId : null);

  const patientName = patient?.full_name || patient?.name || prescription.patientName || 'Patient';
  const patientAge = patient?.age || prescription.patientAge || '—';
  const patientGender = patient?.gender || prescription.patientGender || '—';
  const patientPhone = patient?.phone || prescription.patientPhone || 'No phone provided';
  const patientAddress = patient?.address || prescription.patientAddress || '—';
  const patientBlood = patient?.blood_group || prescription.patientBloodGroup || '—';

  // Resolve Doctor Data
  const dId = typeof prescription.doctorId === 'object' ? (prescription.doctorId?._id || prescription.doctorId?.id) : prescription.doctorId;
  const foundD = safeDoctors.find((d) => String(d._id || d.id) === String(dId));
  const doctor = foundD || (typeof prescription.doctorId === 'object' ? prescription.doctorId : null);

  const doctorName = doctor?.full_name || doctor?.name || prescription.doctorName || 'Dr. Assigned';
  const doctorSpec = doctor?.specialization || doctor?.department || 'Skin Care Practitioner';

  const rxNumber = prescription.prescriptionNumber || `RX-${(prescription._id || '').slice(-6).toUpperCase()}`;
  const rxDate = prescription.createdAt 
    ? new Date(prescription.createdAt).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) 
    : new Date().toLocaleDateString();

  const status = (prescription.status || 'active').toLowerCase();
  const statusStyles = {
    active: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200', dot: 'bg-emerald-500' },
    dispensed: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', dot: 'bg-blue-500' },
    draft: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200', dot: 'bg-amber-500' },
    cancelled: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', dot: 'bg-rose-500' },
    expired: { bg: 'bg-slate-100', text: 'text-slate-600', border: 'border-slate-200', dot: 'bg-slate-500' }
  };
  const currentStatusStyle = statusStyles[status] || statusStyles.active;

  const attachments = Array.isArray(prescription.attachments) ? prescription.attachments : [];
  const medications = Array.isArray(prescription.medications) ? prescription.medications : [];
  const isScannedOnly = (prescription.isScannedUpload || attachments.length > 0) && medications.length === 0;

  // Handle uploading additional attachment to this prescription
  const handleAddAttachment = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadError('');

    try {
      const reader = new FileReader();
      reader.onload = async (event) => {
        try {
          const parsedUser = typeof user === 'string' ? JSON.parse(user) : user;
          const uploaderName = parsedUser?.name || 'Clinic Staff';

          const attachmentPayload = {
            fileUrl: event.target.result,
            fileName: file.name,
            fileType: file.type || 'image/jpeg',
            fileSize: file.size,
            uploadedByName: uploaderName
          };

          const pId = prescription._id || prescription.id;
          await uploadPrescriptionAttachment(token, pId, attachmentPayload);
          
          if (prescription.attachments) {
            prescription.attachments.push({
              ...attachmentPayload,
              uploadedAt: new Date().toISOString()
            });
          } else {
            prescription.attachments = [attachmentPayload];
          }

          if (onAttachmentAdded) onAttachmentAdded();
        } catch (err) {
          console.error('Error attaching file:', err);
          setUploadError('Failed to upload attachment. ' + (err.response?.data?.message || err.message));
        } finally {
          setIsUploading(false);
          if (fileInputRef.current) fileInputRef.current.value = '';
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      console.error(err);
      setIsUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto animate-[fadeIn_0.2s_ease-out]">
      <div className="bg-white w-full max-w-5xl rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[92vh] my-auto">
        
        {/* Top Header Hero */}
        <div className="px-6 py-4 bg-gradient-to-r from-slate-900 via-cyan-950 to-slate-900 text-white flex items-center justify-between shadow-md">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center backdrop-blur-md shadow-inner">
              <Pill className="w-6 h-6 text-cyan-300" />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-black tracking-tight text-white">
                  Prescription Details
                </h2>
                <span className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-black border uppercase tracking-wider ${currentStatusStyle.bg} ${currentStatusStyle.text} ${currentStatusStyle.border} shadow-2xs`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${currentStatusStyle.dot}`} />
                  {status}
                </span>
                {attachments.length > 0 && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-500/20 text-teal-200 border border-teal-400/30">
                    <Paperclip className="w-3 h-3" /> {attachments.length} Image Doc{attachments.length > 1 ? 's' : ''}
                  </span>
                )}
              </div>
              <p className="text-xs text-cyan-200/90 font-medium mt-0.5 flex items-center gap-2">
                <span className="font-mono font-bold bg-white/10 px-2 py-0.5 rounded-md text-cyan-100">{rxNumber}</span>
                <span>•</span>
                <span>Issued on {rxDate}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onOpenPrint && (
              <button
                onClick={onOpenPrint}
                className="px-4 py-2 bg-cyan-500/20 hover:bg-cyan-500/30 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 backdrop-blur-md transition-all cursor-pointer border border-cyan-400/30"
              >
                <Printer className="w-4 h-4 text-cyan-300" /> Print Letterhead
              </button>
            )}
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors text-slate-200 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 bg-slate-50/50">

          {uploadError && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-3 text-rose-700 text-sm">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}

          {/* 1. Patient & Doctor Info Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Patient Card */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-cyan-50 border border-cyan-200 flex items-center justify-center text-cyan-700 shrink-0">
                <User className="w-6 h-6" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-black uppercase text-cyan-700 tracking-wider block">Patient Details</span>
                <h3 className="text-base font-black text-slate-900 truncate mt-0.5">{patientName}</h3>
                <div className="flex items-center gap-2 text-xs text-slate-500 font-semibold mt-1 flex-wrap">
                  <span>Age: <strong className="text-slate-800">{patientAge}</strong></span>
                  <span>•</span>
                  <span>Gender: <strong className="text-slate-800">{patientGender}</strong></span>
                  <span>•</span>
                  <span>Blood: <strong className="text-slate-800">{patientBlood}</strong></span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium mt-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400" /> {patientPhone}
                </div>
              </div>
            </div>

            {/* Doctor Card */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700 shrink-0">
                <Stethoscope className="w-6 h-6" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-black uppercase text-teal-700 tracking-wider block">Prescribing Practitioner</span>
                <h3 className="text-base font-black text-slate-900 truncate mt-0.5">{doctorName}</h3>
                <p className="text-xs text-teal-700 font-bold mt-0.5">{doctorSpec}</p>
                <p className="text-xs text-slate-400 font-medium mt-1">
                  Consultation Department &bull; Skin Clinic Management
                </p>
              </div>
            </div>
          </div>

          {/* 2. Clinical Vitals & Chief Complaint */}
          <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <Activity className="w-4 h-4 text-cyan-600" /> Clinical Assessment & Vitals
              </h4>
              {prescription.appointmentId && (
                <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-xl">
                  Appointment: #{prescription.appointmentId.slice(-6).toUpperCase()}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Chief Complaint</span>
                <span className="font-bold text-slate-800 text-sm block mt-0.5">
                  {prescription.chiefComplaint || 'Consultation & Review'}
                </span>
              </div>

              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Diagnosis</span>
                <span className="font-bold text-cyan-800 text-sm block mt-0.5">
                  {Array.isArray(prescription.diagnosis) ? prescription.diagnosis.join(', ') : (prescription.diagnosis || 'Clinical evaluation')}
                </span>
              </div>

              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Known Drug Allergies</span>
                <span className="font-bold text-rose-700 text-sm block mt-0.5 flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  {Array.isArray(prescription.patientAllergiesSnapshot) && prescription.patientAllergiesSnapshot.length > 0
                    ? prescription.patientAllergiesSnapshot.join(', ')
                    : 'No Known Allergies'}
                </span>
              </div>
            </div>

            {/* Vitals Snapshot */}
            <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100">
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Blood Pressure</span>
                <span className="font-black text-slate-800 text-sm block mt-0.5">
                  {prescription.vitalsSnapshot?.bloodPressure || '120/80 mmHg'}
                </span>
              </div>

              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Pulse Rate</span>
                <span className="font-black text-slate-800 text-sm block mt-0.5">
                  {prescription.vitalsSnapshot?.pulseRate || '72 bpm'}
                </span>
              </div>

              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Weight</span>
                <span className="font-black text-slate-800 text-sm block mt-0.5">
                  {prescription.vitalsSnapshot?.weight || '—'}
                </span>
              </div>
            </div>
          </div>

          {/* 3. ATTACHED PRESCRIPTION DOCUMENTS / SCANNED IMAGES (IF ANY) */}
          {attachments.length > 0 && (
            <div className="bg-white p-5 rounded-3xl border-2 border-teal-200/80 shadow-xs space-y-4 bg-gradient-to-br from-teal-50/20 to-white">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center font-bold">
                    <ImageIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                      Attached Prescription Documents &amp; Scanned Slips ({attachments.length})
                    </h4>
                    <p className="text-[11px] text-teal-700 font-semibold">
                      Handwritten doctor slips and high-resolution clinical prescription captures
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*,application/pdf"
                    onChange={handleAddAttachment}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    className="px-3.5 py-1.5 bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer border border-teal-200"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {isUploading ? 'Uploading...' : 'Attach Another Image'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {attachments.map((att, idx) => (
                  <div
                    key={idx}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
                  >
                    <div 
                      onClick={() => setZoomImage(att.fileUrl)}
                      className="relative h-44 bg-slate-900 flex items-center justify-center cursor-pointer overflow-hidden"
                    >
                      {att.fileType?.startsWith('image/') || att.fileUrl?.startsWith('data:image') ? (
                        <img
                          src={att.fileUrl}
                          alt={att.fileName}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center text-slate-400">
                          <FileImage className="w-12 h-12 text-teal-400 mb-2" />
                          <span className="text-xs font-bold">PDF / Document</span>
                        </div>
                      )}

                      <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 text-white font-bold text-xs">
                        <ZoomIn className="w-5 h-5 text-white" />
                        <span>Click to Zoom</span>
                      </div>
                    </div>

                    <div className="p-3">
                      <p className="text-xs font-bold text-slate-900 truncate" title={att.fileName}>
                        {att.fileName || `Prescription_Doc_${idx + 1}`}
                      </p>
                      <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                        <span>{att.fileSize ? `${Math.round(att.fileSize / 1024)} KB` : 'Uploaded'}</span>
                        <span>{att.uploadedByName ? `By ${att.uploadedByName}` : ''}</span>
                      </div>

                      <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between">
                        <button
                          type="button"
                          onClick={() => setZoomImage(att.fileUrl)}
                          className="text-xs font-bold text-teal-700 hover:text-teal-900 flex items-center gap-1 cursor-pointer"
                        >
                          <ZoomIn className="w-3.5 h-3.5" /> View Large
                        </button>

                        <a
                          href={att.fileUrl}
                          download={att.fileName || 'Prescription_Document.jpg'}
                          className="text-xs font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1"
                        >
                          <Download className="w-3.5 h-3.5" /> Download
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. Prescribed Medications Cards List (If present) */}
          {medications.length > 0 ? (
            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <Pill className="w-4 h-4 text-cyan-600" /> Prescribed Medications ({medications.length})
                </h4>
                <span className="text-[11px] font-bold text-slate-400">
                  Complete Dosage &amp; Timing Breakdown
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {medications.map((m, idx) => (
                  <div 
                    key={idx}
                    className="p-4 bg-slate-50/80 hover:bg-slate-50 rounded-2xl border border-slate-200/80 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3">
                      <span className="w-8 h-8 rounded-xl bg-gradient-to-r from-cyan-600 to-teal-600 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-xs">
                        {idx + 1}
                      </span>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h5 className="font-black text-slate-900 text-sm">{m.medicineName}</h5>
                          <span className="px-2 py-0.5 bg-cyan-100 text-cyan-800 rounded-md text-[11px] font-black border border-cyan-200">
                            {m.dosageForm || 'Tablet'} {m.strength ? `(${m.strength})` : ''}
                          </span>
                        </div>
                        {m.genericName && (
                          <p className="text-[11px] text-slate-500 font-medium italic mt-0.5">
                            Generic: {m.genericName}
                          </p>
                        )}
                        {m.instructions && (
                          <p className="text-xs text-cyan-700 font-bold mt-1 bg-cyan-50/80 px-2.5 py-1 rounded-lg border border-cyan-100 inline-block">
                            Note: {m.instructions}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap md:justify-end">
                      <div className="px-3 py-1.5 bg-teal-50 border border-teal-200 rounded-xl text-center">
                        <span className="text-[9px] font-black uppercase text-teal-500 block leading-tight">Frequency</span>
                        <span className="text-xs font-black text-teal-800">{m.frequency}</span>
                      </div>

                      <div className="px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-xl text-center">
                        <span className="text-[9px] font-black uppercase text-amber-500 block leading-tight">Timing</span>
                        <span className="text-xs font-black text-amber-800">{m.timing}</span>
                      </div>

                      <div className="px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-xl text-center">
                        <span className="text-[9px] font-black uppercase text-emerald-500 block leading-tight">Duration</span>
                        <span className="text-xs font-black text-emerald-800">{m.duration?.value || 5} {m.duration?.unit || 'Days'}</span>
                      </div>

                      {m.quantity && (
                        <div className="px-3 py-1.5 bg-slate-900 text-white rounded-xl text-center">
                          <span className="text-[9px] font-bold uppercase text-slate-400 block leading-tight">Qty</span>
                          <span className="text-xs font-black text-white">{m.quantity}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : isScannedOnly ? (
            <div className="p-4 bg-teal-50 border border-teal-200 rounded-2xl flex items-center gap-3 text-teal-800 text-xs font-bold">
              <CheckCircle2 className="w-5 h-5 text-teal-600 shrink-0" />
              <span>
                Handwritten prescription document attached above. All clinical dosage and medication instructions are recorded in the attached prescription document.
              </span>
            </div>
          ) : null}

          {/* 5. Advice & Next Appointment Schedule */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Advice */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-2">
              <span className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-cyan-600" /> Care Advice &amp; Instructions
              </span>
              <p className="text-xs text-slate-700 font-semibold leading-relaxed bg-slate-50 p-3 rounded-2xl border border-slate-100">
                {prescription.generalAdvice || 'Follow the skin-care routine and aftercare guidance discussed during your visit.'}
              </p>

              {prescription.diagnosticTestsAdvised && prescription.diagnosticTestsAdvised.length > 0 && (
                <div className="pt-2">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block mb-1">
                    Diagnostic Tests Advised:
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {prescription.diagnosticTestsAdvised.map((test, tIdx) => (
                      <span key={tIdx} className="px-2 py-0.5 bg-slate-100 text-slate-800 font-bold rounded-lg text-xs border border-slate-200">
                        {test}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Next Visit / Follow-up */}
            <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
              <div>
                <span className="text-xs font-black text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-teal-600" /> Next Follow-Up Schedule
                </span>

                {prescription.followUpDate ? (
                  <div className="mt-3 p-4 bg-gradient-to-br from-cyan-50 to-teal-50 rounded-2xl border border-cyan-200/70">
                    <span className="text-[10px] font-bold text-cyan-700 uppercase tracking-wider block">Scheduled Date</span>
                    <p className="text-base font-black text-slate-900 mt-0.5">
                      {new Date(prescription.followUpDate).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                    </p>
                    {prescription.followUpInstructions && (
                      <p className="text-xs text-slate-600 font-semibold mt-1">
                        Purpose: {prescription.followUpInstructions}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 font-medium mt-3 italic">
                    No follow-up visit scheduled.
                  </p>
                )}
              </div>

              <div className="text-[11px] text-slate-400 font-semibold mt-3">
                Created: {prescription.createdAt ? new Date(prescription.createdAt).toLocaleString() : '—'}
              </div>
            </div>
          </div>

        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-white border-t border-slate-200 flex items-center justify-between">
          <div className="text-xs text-slate-400 font-semibold">
            Prescription Record ID: <span className="font-mono text-slate-700 font-bold">{prescription._id || prescription.id}</span>
          </div>

          <div className="flex items-center gap-2">
            {onOpenPrint && (
              <button
                type="button"
                onClick={onOpenPrint}
                className="px-5 py-2.5 bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-700 hover:to-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-md shadow-cyan-600/20 transition-all cursor-pointer"
              >
                <Printer className="w-4 h-4" /> Print Letterhead
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
            >
              Close View
            </button>
          </div>
        </div>

      </div>

      {/* Lightbox / Zoom Modal */}
      {zoomImage && (
        <div 
          onClick={() => setZoomImage(null)}
          className="fixed inset-0 z-60 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-[fadeIn_0.15s_ease-out]"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-5xl max-h-[92vh] bg-slate-950 rounded-3xl overflow-hidden shadow-2xl flex flex-col border border-slate-800"
          >
            <div className="px-5 py-3.5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
              <span className="text-xs font-bold flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-teal-400" /> Prescription Document Zoom View
              </span>
              <div className="flex items-center gap-3">
                <a
                  href={zoomImage}
                  download="Prescription_Document.jpg"
                  className="px-3 py-1 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-bold flex items-center gap-1 text-white"
                >
                  <Download className="w-3.5 h-3.5" /> Download
                </a>
                <button
                  type="button"
                  onClick={() => setZoomImage(null)}
                  className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-3 overflow-auto flex items-center justify-center bg-black/60">
              <img
                src={zoomImage}
                alt="Prescription document full view"
                className="max-h-[82vh] w-auto object-contain rounded-xl shadow-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
