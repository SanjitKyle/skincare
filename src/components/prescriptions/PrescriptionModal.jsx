import React, { useState, useEffect, useContext, useMemo, useRef } from 'react';
import { 
  X, Plus, Trash2, Pill, Stethoscope, User, Calendar, 
  AlertTriangle, FileText, CheckCircle2, ChevronDown, Clock, ShieldAlert, Heart,
  Upload, Image as ImageIcon, Eye, FileImage, Sparkles, Check, Paperclip, ZoomIn, Download
} from 'lucide-react';
import { toast } from 'react-toastify';
import { ContextProvider } from '../../context/store';
import { 
  createPrescription, 
  updatePrescription, 
  DOSAGE_FORMS, 
  FREQUENCIES, 
  MEAL_TIMINGS, 
  DURATION_UNITS, 
  MEDICATION_ROUTES, 
  PRESCRIPTION_STATUSES
} from '../../services/prescriptions';
import {
  loadInventory,
  addInventoryItem,
  deductInventoryForPrescription,
  getSiblingBrands,
  getStockStatus,
} from '../../services/inventory';
import { MedicineAutocompleteInput } from './MedicineAutocompleteInput';

const emptyMedication = () => ({
  medicineName: '',
  genericName: '',
  dosageForm: 'Tablet',
  strength: '500mg',
  dosage: '1 tablet',
  frequency: 'TDS',
  frequencyDetails: '1-1-1 (Morning, Afternoon, Night)',
  timing: 'After Food',
  duration: { value: 5, unit: 'Days' },
  quantity: 15,
  route: 'Oral',
  instructions: 'Take after food with water',
  isGenericSubstitutable: true
});

// Helper to optimize/compress image to lightweight Base64
const processImageFile = (file) => {
  return new Promise((resolve, reject) => {
    // If not an image (e.g. PDF), read directly as DataURL
    if (!file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        resolve({
          fileUrl: e.target.result,
          fileName: file.name,
          fileType: file.type || 'application/pdf',
          fileSize: file.size
        });
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = (readerEvent) => {
      const img = new window.Image();
      img.onload = () => {
        const maxWidth = 1600;
        const maxHeight = 1600;
        let width = img.width;
        let height = img.height;

        if (width > maxWidth || height > maxHeight) {
          if (width > height) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          } else {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        resolve({
          fileUrl: dataUrl,
          fileName: file.name,
          fileType: 'image/jpeg',
          fileSize: Math.round((dataUrl.length * 3) / 4)
        });
      };
      img.onerror = reject;
      img.src = readerEvent.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

export const PrescriptionModal = ({
  isOpen,
  onClose,
  initialData = null,
  onSuccess
}) => {
  const { user, token, Patients, Doctors, isDoctor, currentDoctor, isDoctorPatient } = useContext(ContextProvider);

  const safePatients = useMemo(() => {
    let list = [];
    if (Array.isArray(Patients)) list = Patients;
    else if (Array.isArray(Patients?.data)) list = Patients.data;
    else if (Array.isArray(Patients?.patients)) list = Patients.patients;
    else if (Array.isArray(Patients?.data?.data)) list = Patients.data.data;
    if (isDoctor && isDoctorPatient) {
      return list.filter((p) => isDoctorPatient(p));
    }
    return list;
  }, [Patients, isDoctor, isDoctorPatient]);

  const safeDoctors = useMemo(() => {
    if (Array.isArray(Doctors)) return Doctors;
    if (Array.isArray(Doctors?.data)) return Doctors.data;
    if (Array.isArray(Doctors?.doctors)) return Doctors.doctors;
    if (Array.isArray(Doctors?.data?.data)) return Doctors.data.data;
    return [];
  }, [Doctors]);

  // Tab State: 'digital' (write manually) vs 'scanned' (upload prescription image)
  const [activeTab, setActiveTab] = useState('digital');

  // Form State
  const [patientId, setPatientId] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [appointmentId, setAppointmentId] = useState('');
  const [chiefComplaint, setChiefComplaint] = useState('');
  const [diagnosisText, setDiagnosisText] = useState('');
  const [toothNumbersText, setToothNumbersText] = useState('');
  const [allergiesText, setAllergiesText] = useState('');
  const [bloodPressure, setBloodPressure] = useState('120/80 mmHg');
  const [pulseRate, setPulseRate] = useState('72 bpm');
  const [weight, setWeight] = useState('65 kg');
  const [medications, setMedications] = useState([emptyMedication()]);
  const [diagnosticTestsText, setDiagnosticTestsText] = useState('');
  const [generalAdvice, setGeneralAdvice] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [followUpInstructions, setFollowUpInstructions] = useState('');
  const [status, setStatus] = useState('active');

  // Scanned Attachments State
  const [attachments, setAttachments] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessingFiles, setIsProcessingFiles] = useState(false);
  const [previewModalImage, setPreviewModalImage] = useState(null);
  const fileInputRef = useRef(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [inventoryItems, setInventoryItems] = useState([]);
  const [deductStockOnSave, setDeductStockOnSave] = useState(true);

  // Keep clinic medicine inventory in sync while modal is open
  useEffect(() => {
    if (!isOpen) return;
    setDeductStockOnSave(!initialData);
    const syncInventory = () => setInventoryItems(loadInventory());
    syncInventory();
    window.addEventListener('medicineInventoryUpdated', syncInventory);
    return () => window.removeEventListener('medicineInventoryUpdated', syncInventory);
  }, [isOpen, initialData]);

  // Auto-fill form on open or when initialData changes
  useEffect(() => {
    if (!isOpen) return;

    const defaultDoctorId = isDoctor && currentDoctor?._id 
      ? currentDoctor._id 
      : (safeDoctors[0]?._id || safeDoctors[0]?.id || '');

    if (initialData) {
      setPatientId(initialData.patientId?._id || initialData.patientId || '');
      setDoctorId(isDoctor && currentDoctor?._id ? currentDoctor._id : (initialData.doctorId?._id || initialData.doctorId || defaultDoctorId));
      setAppointmentId(initialData.appointmentId || '');
      setChiefComplaint(initialData.chiefComplaint || '');
      setDiagnosisText(Array.isArray(initialData.diagnosis) ? initialData.diagnosis.join(', ') : (initialData.diagnosis || ''));
      setToothNumbersText(Array.isArray(initialData.toothNumbers) ? initialData.toothNumbers.join(', ') : '');
      setAllergiesText(Array.isArray(initialData.patientAllergiesSnapshot) ? initialData.patientAllergiesSnapshot.join(', ') : '');
      setBloodPressure(initialData.vitalsSnapshot?.bloodPressure || '');
      setPulseRate(initialData.vitalsSnapshot?.pulseRate || '');
      setWeight(initialData.vitalsSnapshot?.weight || '');
      setMedications(Array.isArray(initialData.medications) && initialData.medications.length > 0 ? initialData.medications : [emptyMedication()]);
      setDiagnosticTestsText(Array.isArray(initialData.diagnosticTestsAdvised) ? initialData.diagnosticTestsAdvised.join(', ') : '');
      setGeneralAdvice(initialData.generalAdvice || '');
      setFollowUpDate(initialData.followUpDate ? initialData.followUpDate.split('T')[0] : '');
      setFollowUpInstructions(initialData.followUpInstructions || '');
      setStatus(initialData.status || 'active');

      const existingAttachments = Array.isArray(initialData.attachments) ? initialData.attachments : [];
      setAttachments(existingAttachments);

      // If initialData is a scanned upload or only has attachments, switch to scanned tab
      if (initialData.isScannedUpload || (existingAttachments.length > 0 && (!initialData.medications || initialData.medications.length === 0))) {
        setActiveTab('scanned');
      } else {
        setActiveTab('digital');
      }
    } else {
      setPatientId(safePatients[0]?._id || safePatients[0]?.id || '');
      setDoctorId(defaultDoctorId);
      setAppointmentId('');
      setChiefComplaint('');
      setDiagnosisText('');
      setToothNumbersText('');
      setAllergiesText('');
      setBloodPressure('120/80 mmHg');
      setPulseRate('72 bpm');
      setWeight('65 kg');
      setMedications([emptyMedication()]);
      setDiagnosticTestsText('');
      setGeneralAdvice('Follow the skin-care routine and aftercare guidance discussed during your visit.');
      const d = new Date();
      d.setDate(d.getDate() + 5);
      setFollowUpDate(d.toISOString().split('T')[0]);
      setFollowUpInstructions('Follow-up review for treatment evaluation');
      setStatus('active');
      setAttachments([]);
      setActiveTab('digital');
    }
    setErrorMsg('');
  }, [isOpen, initialData, safePatients, safeDoctors, isDoctor, currentDoctor]);

  if (!isOpen) return null;

  // Selected Patient Details
  const activePatient = safePatients.find((p) => String(p?._id || p?.id) === String(patientId));

  // Medication Handlers
  const handleAddMedication = () => {
    setMedications([...medications, emptyMedication()]);
  };

  const handleRemoveMedication = (index) => {
    if (medications.length === 1) return;
    setMedications(medications.filter((_, i) => i !== index));
  };

  const handleMedicationChange = (index, field, value) => {
    const updated = [...medications];
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      updated[index] = {
        ...updated[index],
        [parent]: {
          ...updated[index][parent],
          [child]: value
        }
      };
    } else {
      updated[index] = {
        ...updated[index],
        [field]: value
      };
    }

    if (field === 'frequency') {
      const freqObj = FREQUENCIES.find((f) => f.value === value);
      if (freqObj) {
        updated[index].frequencyDetails = freqObj.details;
      }
    }

    setMedications(updated);
  };

  const handleSelectInventoryMedicine = (index, invItem) => {
    const updated = [...medications];
    const current = updated[index] || emptyMedication();
    const matchedFreq = FREQUENCIES.find((f) => f.value === invItem.defaultFrequency);
    const validForm = DOSAGE_FORMS.includes(invItem.dosageForm) ? invItem.dosageForm : current.dosageForm;
    const validRoute = MEDICATION_ROUTES.includes(invItem.route) ? invItem.route : current.route;
    const validTiming = MEAL_TIMINGS.includes(invItem.defaultTiming) ? invItem.defaultTiming : current.timing;

    updated[index] = {
      ...current,
      inventoryItemId: invItem.id,
      medicineName: invItem.brandName || current.medicineName,
      genericName: invItem.genericName || current.genericName,
      strength: invItem.strength || current.strength,
      dosageForm: validForm,
      route: validRoute,
      dosage: invItem.defaultDosage || current.dosage,
      frequency: matchedFreq ? matchedFreq.value : current.frequency,
      frequencyDetails: matchedFreq ? matchedFreq.details : current.frequencyDetails,
      timing: validTiming,
      instructions: invItem.defaultInstructions || current.instructions,
    };

    setMedications(updated);
  };

  const handleQuickAddToInventory = (index, brandName) => {
    const med = medications[index] || {};
    const saved = addInventoryItem({
      brandName: brandName.trim(),
      genericName: med.genericName?.trim() || brandName.trim(),
      strength: med.strength?.trim() || '',
      dosageForm: med.dosageForm || 'Tablet',
      route: med.route || 'Oral',
      stockQty: 0,
      unit: 'Strips',
      minStockLevel: 10,
      defaultDosage: med.dosage || '1 tablet',
      defaultFrequency: med.frequency || 'TDS',
      defaultTiming: med.timing || 'After Food',
      defaultInstructions: med.instructions || '',
    });
    setInventoryItems(loadInventory());
    toast.success(`Saved "${saved.brandName}" to Medicine Inventory`);
  };

  // Scanned Attachments Handlers
  const handleFilesAdded = async (files) => {
    if (!files || files.length === 0) return;
    setIsProcessingFiles(true);
    setErrorMsg('');

    try {
      const parsedUser = typeof user === 'string' ? JSON.parse(user) : user;
      const uploaderName = parsedUser?.name || (isDoctor ? (currentDoctor?.full_name || 'Doctor') : 'Clinic Staff');

      const processedList = [];
      for (const file of Array.from(files)) {
        if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
          setErrorMsg('Please upload valid image files (JPG, PNG, WEBP) or PDF.');
          continue;
        }
        const processed = await processImageFile(file);
        processedList.push({
          ...processed,
          uploadedByName: uploaderName,
          uploadedAt: new Date().toISOString()
        });
      }

      setAttachments((prev) => [...prev, ...processedList]);
    } catch (err) {
      console.error('Error reading prescription image:', err);
      setErrorMsg('Failed to process image file. Please try a different photo.');
    } finally {
      setIsProcessingFiles(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemoveAttachment = (index) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  // Submit Handler
  const handleSubmit = async (e) => {
    if (e) e.preventDefault();

    // 1. Mandatory Patient Selection (Strict requirement for both tabs)
    if (!patientId) {
      setErrorMsg('Please select a Patient. Patient ID is required.');
      return;
    }

    // 2. Mandatory Doctor Selection (Strict requirement for both tabs)
    if (!doctorId) {
      setErrorMsg('Please select a Prescribing Doctor. Doctor ID is required.');
      return;
    }

    // 3. Tab-specific validations
    if (activeTab === 'scanned') {
      if (attachments.length === 0) {
        setErrorMsg('Please upload at least one prescription image or scanned document.');
        return;
      }
    } else {
      if (medications.some((m) => !m.medicineName.trim())) {
        setErrorMsg('All medication items must have a medicine name.');
        return;
      }
    }

    setIsSubmitting(true);
    setErrorMsg('');

    const diagnosisArray = diagnosisText
      .split(',')
      .map((d) => d.trim())
      .filter(Boolean);

    const toothNumbersArray = toothNumbersText
      .split(',')
      .map((t) => Number(t.trim()))
      .filter((n) => !isNaN(n) && n > 0);

    const allergiesArray = allergiesText
      .split(',')
      .map((a) => a.trim())
      .filter(Boolean);

    const diagnosticTestsArray = diagnosticTestsText
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const payload = {
      patientId,
      doctorId,
      appointmentId: appointmentId || undefined,
      chiefComplaint: chiefComplaint.trim() || (activeTab === 'scanned' ? 'Handwritten Prescription Upload' : 'Skin Care Consultation'),
      diagnosis: diagnosisArray.length > 0 
        ? diagnosisArray 
        : (activeTab === 'scanned' ? ['Handwritten Prescription Attached'] : ['Skin Care Assessment']),
      toothNumbers: toothNumbersArray,
      patientAllergiesSnapshot: allergiesArray,
      vitalsSnapshot: {
        bloodPressure: bloodPressure.trim(),
        pulseRate: pulseRate.trim(),
        weight: weight.trim()
      },
      // If scanned, medications is empty; if digital, use mapped medications
      medications: activeTab === 'scanned' ? [] : medications.map((m) => ({
        medicineName: m.medicineName.trim(),
        genericName: m.genericName?.trim() || '',
        dosageForm: m.dosageForm || 'Tablet',
        strength: m.strength?.trim() || '500mg',
        dosage: m.dosage?.trim() || '1 tablet',
        frequency: m.frequency || 'TDS',
        frequencyDetails: m.frequencyDetails || '1-1-1 (Morning, Afternoon, Night)',
        timing: m.timing || 'After Food',
        duration: {
          value: Number(m.duration?.value) || 5,
          unit: m.duration?.unit || 'Days'
        },
        quantity: Number(m.quantity) || 15,
        route: m.route || 'Oral',
        instructions: m.instructions?.trim() || '',
        isGenericSubstitutable: !!m.isGenericSubstitutable
      })),
      attachments: attachments.map((att) => ({
        fileUrl: att.fileUrl,
        fileName: att.fileName || 'Prescription_Document.jpg',
        fileType: att.fileType || 'image/jpeg',
        fileSize: att.fileSize || 0,
        uploadedByName: att.uploadedByName || 'Clinic Staff'
      })),
      isScannedUpload: activeTab === 'scanned' || attachments.length > 0,
      diagnosticTestsAdvised: diagnosticTestsArray,
      generalAdvice: generalAdvice.trim(),
      followUpDate: followUpDate || undefined,
      followUpInstructions: followUpInstructions.trim(),
      status
    };

    try {
      let savedRx = null;
      if (initialData?._id || initialData?.id) {
        savedRx = await updatePrescription(token, initialData._id || initialData.id, payload);
      } else {
        savedRx = await createPrescription(token, payload);
      }

      // Real-world pharmacy sync: deduct prescribed qty from inventory & record ledger entry
      if (activeTab === 'digital' && deductStockOnSave) {
        const rxRef =
          savedRx?.data?.prescriptionNumber ||
          savedRx?.prescriptionNumber ||
          `RX-${Date.now().toString().slice(-6)}`;
        const pName = activePatient?.full_name || activePatient?.name || '';
        const deductions = deductInventoryForPrescription({
          medications,
          reference: rxRef,
          patientName: pName,
        });
        if (deductions.length > 0) {
          toast.info(`Updated inventory stock for ${deductions.length} medicine(s)`);
        }
      }

      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      console.error('Prescription save error:', err);
      setErrorMsg(err.response?.data?.message || err.message || 'Failed to save prescription.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-[fadeIn_0.2s_ease-out]">
      <div className="bg-white w-full sm:max-w-5xl rounded-t-[28px] sm:rounded-3xl shadow-2xl border-t sm:border border-slate-200/90 overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[94vh] animate-slide-up sm:animate-[fadeIn_0.2s_ease-out]">
        {/* Mobile Drag Indicator */}
        <div className="sm:hidden pt-2.5 pb-1 bg-gradient-to-r from-blue-600 via-indigo-600 to-teal-700 flex justify-center shrink-0">
          <div className="w-11 h-1.5 bg-white/35 rounded-full" />
        </div>

        {/* Modal Header */}
        <div className="px-4 sm:px-6 pt-2 pb-3.5 sm:py-4 bg-gradient-to-r from-blue-600 via-indigo-600 to-teal-700 text-white flex items-center justify-between shadow-md shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/15 flex items-center justify-center backdrop-blur-md shrink-0">
              {activeTab === 'scanned' ? (
                <Upload className="w-5 h-5 text-teal-200" />
              ) : (
                <Pill className="w-5 h-5 text-white" />
              )}
            </div>
            <div className="min-w-0">
              <h2 className="text-[15px] sm:text-lg font-bold text-white flex items-center gap-2 flex-wrap">
                <span>{initialData ? 'Edit Prescription' : 'New Prescription'}</span>
                <span className="text-[10px] sm:text-[11px] font-semibold bg-white/20 px-2 py-0.5 rounded-full text-white/95 whitespace-nowrap">
                  {activeTab === 'scanned' ? 'Scanned Mode' : 'Digital Rx'}
                </span>
              </h2>
              <p className="text-[11px] sm:text-xs text-blue-100 font-medium truncate sm:whitespace-normal">
                {activeTab === 'scanned'
                  ? 'Attach an image of a handwritten prescription slip'
                  : 'Write clinical details, instructions, and medications'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close prescription modal"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors text-white cursor-pointer shrink-0 ml-2"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Tab Selection Bar */}
        <div className="px-4 sm:px-6 pt-3 pb-2.5 bg-slate-100/80 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-1.5 sm:gap-2 bg-slate-200/80 p-1 rounded-2xl w-full sm:w-auto">
            {/* Tab 1: Write Everything (Digital) */}
            <button
              type="button"
              onClick={() => { setActiveTab('digital'); setErrorMsg(''); }}
              className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer ${
                activeTab === 'digital'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              <FileText className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="truncate">Write Digital Rx</span>
            </button>

            {/* Tab 2: Upload Image */}
            <button
              type="button"
              onClick={() => { setActiveTab('scanned'); setErrorMsg(''); }}
              className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer ${
                activeTab === 'scanned'
                  ? 'bg-white text-teal-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              <Upload className="w-4 h-4 text-teal-600 shrink-0" />
              <span className="truncate">Upload Image</span>
              {attachments.length > 0 && (
                <span className="w-5 h-5 rounded-full bg-teal-600 text-white text-[10px] flex items-center justify-center font-bold shrink-0">
                  {attachments.length}
                </span>
              )}
            </button>
          </div>

          <div className="hidden sm:flex items-center text-xs text-slate-500 font-medium">
            {activeTab === 'scanned' ? (
              <span className="flex items-center gap-1.5 text-teal-700 font-bold">
                <Sparkles className="w-3.5 h-3.5" /> Fast image scan upload
              </span>
            ) : (
              <span className="flex items-center gap-1.5 text-blue-700 font-bold">
                <Pill className="w-3.5 h-3.5" /> Structured medication order
              </span>
            )}
          </div>
        </div>

        {/* Modal Form Body */}
        <form id="prescription-form" onSubmit={handleSubmit} className="p-4 sm:p-6 overflow-y-auto overscroll-contain space-y-5 sm:space-y-6 flex-1 bg-slate-50/50">
          {errorMsg && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-3 text-rose-700 text-sm animate-[shake_0.2s_ease-in-out]">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span className="font-semibold">{errorMsg}</span>
            </div>
          )}

          {/* Section 1: Patient & Doctor Selection (MANDATORY ON BOTH TABS) */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-blue-600" /> Patient Name / UHID *
              </label>
              <select
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none cursor-pointer"
              >
                <option value="">Select Patient</option>
                {safePatients.map((p) => (
                  <option key={p._id || p.id} value={p._id || p.id}>
                    {p.full_name || p.name} {p.age ? `(${p.age}y)` : ''} - {p.phone || 'No Phone'}
                  </option>
                ))}
              </select>
              {activePatient && (
                <p className="text-[11px] text-slate-500 font-semibold mt-1">
                  Gender: {activePatient.gender || '—'} &bull; Blood: {activePatient.blood_group || '—'}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <Stethoscope className="w-3.5 h-3.5 text-blue-600" /> Prescribing Doctor *
              </label>
              {isDoctor ? (
                <div className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 flex items-center gap-2">
                  <Stethoscope className="w-4 h-4 text-teal-600 shrink-0" />
                  <span className="truncate">Dr. {currentDoctor?.full_name || currentDoctor?.name || 'Assigned'} ({currentDoctor?.specialization || 'Skin Care Practitioner'})</span>
                </div>
              ) : (
                <select
                  value={doctorId}
                  onChange={(e) => setDoctorId(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none cursor-pointer"
                >
                  <option value="">Select Doctor</option>
                  {safeDoctors.map((d) => (
                    <option key={d._id || d.id} value={d._id || d.id}>
                      {d.full_name || d.name} ({d.specialization || 'Skin Care Practitioner'})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" /> Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none cursor-pointer"
              >
                {PRESCRIPTION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* ==================== TAB 2: UPLOAD PRESCRIPTION IMAGE ==================== */}
          {activeTab === 'scanned' && (
            <div className="space-y-6">
              {/* Image Upload Drop Zone */}
              <div className="bg-white p-6 rounded-2xl border-2 border-dashed border-teal-300 hover:border-teal-500 transition-colors bg-teal-50/20 shadow-xs">
                <input
                  type="file"
                  ref={fileInputRef}
                  accept="image/png, image/jpeg, image/jpg, image/webp, application/pdf"
                  multiple
                  onChange={(e) => handleFilesAdded(e.target.files)}
                  className="hidden"
                />

                <div 
                  onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    handleFilesAdded(e.dataTransfer.files);
                  }}
                  className={`flex flex-col items-center justify-center text-center p-6 rounded-xl transition-all ${
                    isDragging ? 'bg-teal-100/50 scale-[0.99]' : ''
                  }`}
                >
                  <div className="w-16 h-16 rounded-2xl bg-teal-100 text-teal-700 flex items-center justify-center mb-3 shadow-inner">
                    <Upload className="w-8 h-8" />
                  </div>
                  <h4 className="text-base font-bold text-slate-900">
                    Upload Handwritten Prescription or Doctor Slip
                  </h4>
                  <p className="text-xs text-slate-500 max-w-md mt-1">
                    Drag and drop photos or camera captures here, or click to browse. Supports JPG, PNG, WEBP, or PDF.
                  </p>

                  <div className="mt-4 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isProcessingFiles}
                      className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-md shadow-teal-600/20 transition-all cursor-pointer disabled:opacity-50"
                    >
                      <ImageIcon className="w-4 h-4" />
                      {isProcessingFiles ? 'Optimizing photo...' : 'Browse Image Files'}
                    </button>
                  </div>
                </div>

                {/* Uploaded Attachments Grid */}
                {attachments.length > 0 && (
                  <div className="mt-6 pt-6 border-t border-teal-100">
                    <h5 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3 flex items-center justify-between">
                      <span>Attached Prescription Documents ({attachments.length})</span>
                      <span className="text-[11px] text-teal-600 font-semibold lowercase">
                        Ready to attach with patient & doctor
                      </span>
                    </h5>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                      {attachments.map((att, idx) => (
                        <div
                          key={idx}
                          className="group relative bg-white p-3 rounded-2xl border border-slate-200 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                        >
                          <div className="flex items-center gap-3">
                            {att.fileType?.startsWith('image/') || att.fileUrl?.startsWith('data:image') ? (
                              <img
                                src={att.fileUrl}
                                alt={att.fileName}
                                className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0 bg-slate-50"
                              />
                            ) : (
                              <div className="w-14 h-14 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700 shrink-0">
                                <FileImage className="w-7 h-7" />
                              </div>
                            )}

                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-slate-900 truncate" title={att.fileName}>
                                {att.fileName || `Prescription_Doc_${idx + 1}`}
                              </p>
                              <p className="text-[10px] text-slate-500 mt-0.5">
                                {att.fileSize ? `${Math.round(att.fileSize / 1024)} KB` : 'Attached'}
                              </p>
                              <span className="inline-block mt-1 px-2 py-0.5 rounded-md text-[9px] font-bold bg-teal-50 text-teal-700">
                                Ready
                              </span>
                            </div>
                          </div>

                          <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between">
                            <button
                              type="button"
                              onClick={() => setPreviewModalImage(att.fileUrl)}
                              className="text-xs font-bold text-teal-600 hover:text-teal-800 flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" /> Preview
                            </button>

                            <button
                              type="button"
                              onClick={() => handleRemoveAttachment(idx)}
                              className="text-xs font-bold text-rose-600 hover:text-rose-800 flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Remove
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Optional Clinical Notes & Follow-up for Scanned Upload */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Chief Complaint / Clinical Notes (Optional)
                  </label>
                  <textarea
                    rows="3"
                    value={chiefComplaint}
                    onChange={(e) => setChiefComplaint(e.target.value)}
                    placeholder="e.g. Patient visited for recurring acne. Handwritten Rx attached by doctor..."
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white outline-none resize-none"
                  />
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Diagnosis / Impression (Optional)
                    </label>
                    <input
                      type="text"
                      value={diagnosisText}
                      onChange={(e) => setDiagnosisText(e.target.value)}
                      placeholder="e.g. Alopecia Areata, Melasma, Acne Vulgaris"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-blue-600" /> Next Follow-up Date
                      </label>
                      <input
                        type="date"
                        value={followUpDate}
                        onChange={(e) => setFollowUpDate(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Follow-up Note</label>
                      <input
                        type="text"
                        value={followUpInstructions}
                        onChange={(e) => setFollowUpInstructions(e.target.value)}
                        placeholder="e.g. Check skin response"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 1: WRITE DIGITAL PRESCRIPTION ==================== */}
          {activeTab === 'digital' && (
            <div className="space-y-6">
              {/* Section 2: Clinical Details & Vitals */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-600" /> Clinical Assessment & Vitals
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Chief Complaint</label>
                    <input
                      type="text"
                      placeholder="e.g. Skin rash, facial pigmentation, hair fall"
                      value={chiefComplaint}
                      onChange={(e) => setChiefComplaint(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1">Diagnosis (comma-separated)</label>
                    <input
                      type="text"
                      placeholder="e.g. Melasma, Acne Grade II"
                      value={diagnosisText}
                      onChange={(e) => setDiagnosisText(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1 flex items-center gap-1">
                      <ShieldAlert className="w-3.5 h-3.5 text-rose-500" /> Known Drug Allergies
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Sulfa drugs, Penicillin, None"
                      value={allergiesText}
                      onChange={(e) => setAllergiesText(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white outline-none"
                    />
                  </div>
                </div>

                {/* Vitals Row */}
                <div className="pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Blood Pressure</span>
                    <input
                      type="text"
                      value={bloodPressure}
                      onChange={(e) => setBloodPressure(e.target.value)}
                      placeholder="120/80 mmHg"
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-800 outline-none"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Pulse Rate</span>
                    <input
                      type="text"
                      value={pulseRate}
                      onChange={(e) => setPulseRate(e.target.value)}
                      placeholder="72 bpm"
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-800 outline-none"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">Patient Weight</span>
                    <input
                      type="text"
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                      placeholder="65 kg"
                      className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-800 outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Prescribed Medications */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <Pill className="w-4 h-4 text-blue-600" /> Prescribed Medications ({medications.length})
                  </h3>
                  <button
                    type="button"
                    onClick={handleAddMedication}
                    className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Medicine
                  </button>
                </div>

                <div className="space-y-4">
                  {medications.map((med, index) => (
                    <div
                      key={index}
                      className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3 relative group"
                    >
                      <div className="flex items-center justify-between">
                        <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
                          {index + 1}
                        </span>

                        <div className="flex items-center gap-2">
                          {medications.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveMedication(index)}
                              className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 flex items-center justify-center transition-colors cursor-pointer"
                              title="Remove Medicine"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Main Medicine Name, Composition & Strength */}
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-bold text-slate-700 mb-1 flex items-center justify-between gap-2">
                            <span>Medicine Name *</span>
                            <span className="text-[10px] font-semibold text-cyan-700">
                              Type name or generic (e.g. Paracetamol)
                            </span>
                          </label>
                          <MedicineAutocompleteInput
                            value={med.medicineName}
                            inventory={inventoryItems}
                            required
                            onChange={(val) => handleMedicationChange(index, 'medicineName', val)}
                            onSelectMedicine={(invItem) => handleSelectInventoryMedicine(index, invItem)}
                            onQuickAddToInventory={(brandName) => handleQuickAddToInventory(index, brandName)}
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Generic / Active</label>
                          <input
                            type="text"
                            placeholder="e.g. Tretinoin / Minoxidil"
                            value={med.genericName}
                            onChange={(e) => handleMedicationChange(index, 'genericName', e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Strength</label>
                          <input
                            type="text"
                            placeholder="e.g. 500mg, 5%, 0.05%"
                            value={med.strength}
                            onChange={(e) => handleMedicationChange(index, 'strength', e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 outline-none"
                          />
                        </div>
                      </div>

                      {/* Dosage, Route & Schedule */}
                      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Form</label>
                          <select
                            value={med.dosageForm}
                            onChange={(e) => handleMedicationChange(index, 'dosageForm', e.target.value)}
                            className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none"
                          >
                            {DOSAGE_FORMS.map((form) => (
                              <option key={form} value={form}>{form}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Dose</label>
                          <input
                            type="text"
                            placeholder="1 pea-sized drop"
                            value={med.dosage}
                            onChange={(e) => handleMedicationChange(index, 'dosage', e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Frequency</label>
                          <select
                            value={med.frequency}
                            onChange={(e) => handleMedicationChange(index, 'frequency', e.target.value)}
                            className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-blue-700 outline-none"
                          >
                            {FREQUENCIES.map((f) => (
                              <option key={f.value} value={f.value}>{f.label}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Timing</label>
                          <select
                            value={med.timing}
                            onChange={(e) => handleMedicationChange(index, 'timing', e.target.value)}
                            className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none"
                          >
                            {MEAL_TIMINGS.map((t) => (
                              <option key={t} value={t}>{t}</option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Duration</label>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min="1"
                              value={med.duration?.value || 5}
                              onChange={(e) => handleMedicationChange(index, 'duration.value', e.target.value)}
                              className="w-12 px-2 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-900 outline-none text-center"
                            />
                            <select
                              value={med.duration?.unit || 'Days'}
                              onChange={(e) => handleMedicationChange(index, 'duration.unit', e.target.value)}
                              className="flex-1 px-1.5 py-2 bg-white border border-slate-200 rounded-xl text-[11px] font-semibold text-slate-800 outline-none"
                            >
                              {DURATION_UNITS.map((u) => (
                                <option key={u} value={u}>{u}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">Quantity</label>
                          <input
                            type="number"
                            min="1"
                            placeholder="1"
                            value={med.quantity || ''}
                            onChange={(e) => handleMedicationChange(index, 'quantity', e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-900 outline-none"
                          />
                        </div>
                      </div>

                      {/* Specific Instruction */}
                      <div>
                        <input
                          type="text"
                          placeholder="Special instructions (e.g. Apply at bedtime only, use sunscreen during daytime)..."
                          value={med.instructions}
                          onChange={(e) => handleMedicationChange(index, 'instructions', e.target.value)}
                          className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-600 focus:bg-white outline-none"
                        />
                      </div>

                      {/* Real-world Inventory Stock Status & 1-Click Same-Generic Brand Switcher */}
                      {(() => {
                        const linkedItem =
                          inventoryItems.find((i) => med.inventoryItemId && i.id === med.inventoryItemId) ||
                          inventoryItems.find(
                            (i) =>
                              med.medicineName &&
                              (i.brandName || '').toLowerCase() === med.medicineName.trim().toLowerCase()
                          );
                        const siblings = linkedItem
                          ? getSiblingBrands(linkedItem.genericName, linkedItem.id, inventoryItems)
                          : getSiblingBrands(med.genericName, '', inventoryItems);

                        if (!linkedItem && siblings.length === 0) return null;

                        const status = linkedItem ? getStockStatus(linkedItem) : null;
                        const requestedQty = Number(med.quantity) || 0;
                        const isOverStock = linkedItem && requestedQty > (Number(linkedItem.stockQty) || 0);

                        return (
                          <div className="pt-2 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <div className="flex flex-wrap items-center gap-2">
                              {linkedItem && (
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold border ${
                                    status === 'OUT'
                                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                                      : status === 'LOW'
                                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  }`}
                                >
                                  Stock: {linkedItem.stockQty} {linkedItem.unit}
                                  {linkedItem.rackLocation ? ` • ${linkedItem.rackLocation}` : ''}
                                </span>
                              )}
                              {isOverStock && (
                                <span className="text-amber-700 font-bold">
                                  Requested ({requestedQty}) exceeds stock ({linkedItem.stockQty})
                                </span>
                              )}
                            </div>

                            {siblings.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-[10px] font-bold text-slate-500">
                                  Switch {linkedItem?.genericName || med.genericName} brand:
                                </span>
                                {siblings.slice(0, 4).map((alt) => (
                                  <button
                                    key={alt.id}
                                    type="button"
                                    onClick={() => handleSelectInventoryMedicine(index, alt)}
                                    className="px-2 py-0.5 rounded-lg bg-white hover:bg-cyan-50 border border-slate-200 hover:border-cyan-300 text-slate-700 hover:text-cyan-800 text-[10px] font-bold transition-colors cursor-pointer"
                                    title={`Switch to ${alt.brandName} (${alt.strength})`}
                                  >
                                    {alt.brandName} ({alt.stockQty})
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  ))}
                </div>

                {/* Auto-deduct Inventory Toggle */}
                <label className="flex items-center justify-between gap-3 p-3 bg-cyan-50/60 border border-cyan-100 rounded-xl cursor-pointer select-none">
                  <div>
                    <span className="text-xs font-extrabold text-cyan-950 block">
                      Auto-deduct prescribed quantity from clinic inventory
                    </span>
                    <span className="text-[11px] text-cyan-800/80 font-medium">
                      Automatically updates brand stock &amp; records a DISPENSED_RX entry in the Stock Ledger when saved.
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={deductStockOnSave}
                    onChange={(e) => setDeductStockOnSave(e.target.checked)}
                    className="w-4 h-4 accent-cyan-600 rounded cursor-pointer shrink-0"
                  />
                </label>
              </div>

              {/* Section 4: Advice, Diagnostic Tests & Follow-Up */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">General Advice & Home Care</label>
                  <textarea
                    rows="3"
                    value={generalAdvice}
                    onChange={(e) => setGeneralAdvice(e.target.value)}
                    placeholder="e.g. Apply sunscreen SPF 50 every 3 hours, avoid direct sun exposure..."
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white outline-none resize-none"
                  />
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Diagnostic Tests Advised (comma separated)</label>
                    <input
                      type="text"
                      value={diagnosticTestsText}
                      onChange={(e) => setDiagnosticTestsText(e.target.value)}
                      placeholder="e.g. Serum Ferritin, Vitamin D3, Skin Biopsy"
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:bg-white outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-blue-600" /> Next Follow-up Date
                      </label>
                      <input
                        type="date"
                        value={followUpDate}
                        onChange={(e) => setFollowUpDate(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-900 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">Follow-up Note</label>
                      <input
                        type="text"
                        value={followUpInstructions}
                        onChange={(e) => setFollowUpInstructions(e.target.value)}
                        placeholder="e.g. Review response"
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </form>

        {/* Modal Footer */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 pb-[max(0.875rem,env(safe-area-inset-bottom))] bg-white border-t border-slate-200 flex items-center justify-between gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-1/3 sm:w-auto px-4 sm:px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs sm:text-sm font-bold hover:bg-slate-50 transition-colors cursor-pointer text-center"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className={`w-2/3 sm:w-auto px-5 sm:px-7 py-2.5 text-white rounded-xl text-xs sm:text-sm font-bold shadow-lg flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer active:scale-[0.98] ${
              activeTab === 'scanned'
                ? 'bg-teal-600 hover:bg-teal-700 shadow-teal-600/25'
                : 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/25'
            }`}
          >
            {isSubmitting ? (
              <>Saving Prescription...</>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 shrink-0" /> 
                <span>{activeTab === 'scanned' ? 'Save Scanned Rx' : 'Save Prescription'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Lightbox / Zoom Modal for Uploaded Image */}
      {previewModalImage && (
        <div 
          onClick={() => setPreviewModalImage(null)}
          className="fixed inset-0 z-60 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-[fadeIn_0.15s_ease-out]"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl max-h-[90vh] bg-slate-900 rounded-2xl overflow-hidden shadow-2xl flex flex-col"
          >
            <div className="px-4 py-3 bg-slate-800/90 text-white flex items-center justify-between">
              <span className="text-xs font-bold flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-teal-400" /> Prescription Document Preview
              </span>
              <button
                type="button"
                onClick={() => setPreviewModalImage(null)}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-2 overflow-auto flex items-center justify-center bg-black/40">
              <img
                src={previewModalImage}
                alt="Prescription preview"
                className="max-h-[80vh] w-auto object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
