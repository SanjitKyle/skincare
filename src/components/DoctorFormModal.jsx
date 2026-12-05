import React, { useContext, useState } from 'react';
import { Stethoscope, X, Calendar, Check, Clock, Sparkles, Key } from 'lucide-react';
import { toast } from 'react-toastify';
import { ContextProvider } from '../context/store';

const DAYS_OF_WEEK = [
  { key: 'Mon', label: 'Mon', full: 'Monday', letter: 'M', weekend: false },
  { key: 'Tue', label: 'Tue', full: 'Tuesday', letter: 'T', weekend: false },
  { key: 'Wed', label: 'Wed', full: 'Wednesday', letter: 'W', weekend: false },
  { key: 'Thu', label: 'Thu', full: 'Thursday', letter: 'T', weekend: false },
  { key: 'Fri', label: 'Fri', full: 'Friday', letter: 'F', weekend: false },
  { key: 'Sat', label: 'Sat', full: 'Saturday', letter: 'S', weekend: true },
  { key: 'Sun', label: 'Sun', full: 'Sunday', letter: 'S', weekend: true },
];

const parseWorkingDays = (raw) => {
  if (!raw) return [];
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
      ? raw.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

  return list.map((item) => {
    const itemLower = item.toLowerCase();
    const match = DAYS_OF_WEEK.find(
      (d) => d.key.toLowerCase() === itemLower || d.full.toLowerCase() === itemLower
    );
    return match ? match.key : item;
  });
};

const DoctorFormModal = ({ isOpen, onClose }) => {
  const { Doctors, CreateDoctor, selectedPatientData, DoctorEdit } = useContext(ContextProvider);
  const [isLoading, setisLoading] = useState(false);
  const [formData, setFormData] = useState({
    full_name: "",
    specialization: "",
    phone: "",
    email: "",
    experience_years: "",
    shift_start_time: "",
    shift_end_time: "",
    working_days: "Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday",
    consultation_fee: "",
    status: "Active"
  });

  React.useEffect(() => {
    if (isOpen && selectedPatientData) {
      const parsed = parseWorkingDays(selectedPatientData.working_days);
      const ordered = DAYS_OF_WEEK.filter((d) => parsed.includes(d.key));
      setFormData({
        ...selectedPatientData,
        working_days: ordered.length > 0
          ? ordered.map((d) => d.full).join(', ')
          : (typeof selectedPatientData.working_days === 'string' ? selectedPatientData.working_days : '')
      });
    } else if (isOpen && !selectedPatientData) {
      setFormData({
        full_name: "",
        specialization: "",
        phone: "",
        email: "",
        experience_years: "",
        shift_start_time: "",
        shift_end_time: "",
        working_days: "Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday",
        consultation_fee: "",
        status: "Active"
      });
    }
  }, [isOpen, selectedPatientData]);

  if (!isOpen) return null;

  function handleChange(e) {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  }

  const selectedDayKeys = parseWorkingDays(formData.working_days);

  const isWeekdaysActive =
    selectedDayKeys.length === 5 &&
    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].every((k) => selectedDayKeys.includes(k));

  const isMonSatActive =
    selectedDayKeys.length === 6 &&
    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].every((k) => selectedDayKeys.includes(k));

  const isAllActive = selectedDayKeys.length === 7;

  const getScheduleSummary = () => {
    if (selectedDayKeys.length === 0) {
      return { text: 'No consulting days selected — doctor will be marked unavailable', isWarning: true };
    }
    if (isAllActive) {
      return { text: 'Available all 7 days (Monday through Sunday)', isWarning: false };
    }
    if (isWeekdaysActive) {
      return { text: 'Standard Weekdays (Monday through Friday)', isWarning: false };
    }
    if (isMonSatActive) {
      return { text: 'Six-Day Practice (Monday through Saturday)', isWarning: false };
    }
    return {
      text: `Available ${selectedDayKeys.length} days: ${selectedDayKeys.join(', ')}`,
      isWarning: false
    };
  };

  const toggleDay = (dayKey) => {
    const exists = selectedDayKeys.includes(dayKey);
    const updated = exists
      ? selectedDayKeys.filter((k) => k !== dayKey)
      : [...selectedDayKeys, dayKey];

    // Maintain natural Mon -> Sun order with full day names e.g. "Monday, Tuesday, Wednesday"
    const ordered = DAYS_OF_WEEK.filter((d) => updated.includes(d.key));
    setFormData((prev) => ({
      ...prev,
      working_days: ordered.map((d) => d.full).join(', ')
    }));
  };

  const handlePresetSelect = (preset) => {
    let days = [];
    if (preset === 'weekdays') {
      days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    } else if (preset === 'mon-sat') {
      days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    } else if (preset === 'all') {
      days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    } else if (preset === 'clear') {
      days = [];
    }
    setFormData((prev) => ({
      ...prev,
      working_days: days.join(', ')
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setisLoading(true);
      // Ensure working_days is a comma-separated string e.g. "Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday"
      const workingDaysString = Array.isArray(formData.working_days)
        ? formData.working_days.join(', ')
        : String(formData.working_days || '').trim();

      const payload = {
        ...formData,
        working_days: workingDaysString,
        qualifications: formData.qualifications || ["MD (Dermatology)", "BDS"]
      };
      if (selectedPatientData) {
        await DoctorEdit(selectedPatientData._id, payload);
        toast.success("Doctor updated successfully!");
      } else {
        await CreateDoctor(payload);
        toast.success("Doctor added successfully!");
      }
      if (onClose) onClose();
      setFormData({
        full_name: "",
        specialization: "",
        phone: "",
        email: "",
        experience_years: "",
        shift_start_time: "",
        shift_end_time: "",
        working_days: "Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday",
        consultation_fee: "",
        status: "Active"
      });
    } catch (error) {
      console.error('Error saving doctor:', error);
      if (!error?._toastShown) {
        const msg = error?.response?.data?.message || 
                    error?.response?.data?.errors?.[0]?.message || 
                    error?.message || 
                    'Failed to save doctor. Please check your subscription or details.';
        toast.error(msg, { toastId: msg });
      }
    } finally {
      setisLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/50 backdrop-blur-xs transition-all animate-[fadeIn_0.2s_ease-out]">
      <div className="bg-white border-t sm:border border-slate-200/90 rounded-t-[28px] sm:rounded-2xl shadow-2xl w-full sm:max-w-3xl overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[92vh] animate-slide-up sm:animate-[fadeIn_0.2s_ease-out]">
        {/* Mobile Drag Indicator */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-11 h-1.5 bg-slate-300 rounded-full" />
        </div>

        {/* Header */}
        <div className="px-4 sm:px-7 py-3 sm:py-4 border-b border-slate-200 flex justify-between items-center bg-white shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-700 border border-teal-100 flex items-center justify-center shrink-0">
              <Stethoscope className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[15px] sm:text-lg font-black text-slate-900 truncate">
                {selectedPatientData ? 'Edit Doctor' : 'Add New Doctor'}
              </h2>
              <p className="text-[11px] font-medium text-slate-500 truncate">
                {selectedPatientData ? 'Update professional and schedule details' : 'Professional and schedule details'}
              </p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close doctor form" className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 hover:text-slate-700 hover:bg-slate-200 flex items-center justify-center transition-all cursor-pointer shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <div className="px-4 sm:px-7 py-5 sm:py-6 overflow-y-auto bg-slate-50/40 flex-1 overscroll-contain">
          <form id="doctor-form" onSubmit={handleSubmit} className="space-y-7 [&_input]:border-slate-200 [&_input]:shadow-xs [&_select]:border-slate-200 [&_select]:shadow-xs">
            {/* Professional Info */}
            <div>
              <h3 className="text-sm font-black text-slate-800 mb-4 border-b border-slate-200 pb-2.5">Professional Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name *</label>
                  <input type="text" name="full_name" value={formData.full_name} onChange={handleChange} required className="w-full border border-slate-200/60 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 transition-all shadow-sm bg-white" placeholder="Dr. Sarah Jenkins" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Specialization *</label>
                  <select name="specialization" value={formData.specialization} onChange={handleChange} required className="w-full border border-slate-200/60 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 transition-all shadow-sm bg-white">
                    <option value="">Select Specialization</option>
                    <option value="Dermatology">Dermatology</option>
                    <option value="Aesthetic Dermatology">Aesthetic Dermatology</option>
                    <option value="Cosmetology">Cosmetology</option>
                    <option value="Trichology & Hair">Trichology & Hair</option>
                    <option value="Laser Specialist">Laser Specialist</option>
                    <option value="Pediatric Dermatology">Pediatric Dermatology</option>
                    <option value="Skin Care">Skin Care</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Experience (Years) *</label>
                  <input type="number" name="experience_years" value={formData.experience_years} onChange={handleChange} required min="0" className="w-full border border-slate-200/60 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 transition-all shadow-sm bg-white" placeholder="e.g. 8" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Consultation Fee (₹)</label>
                  <input type="number" name="consultation_fee" value={formData.consultation_fee} onChange={handleChange} min="0" className="w-full border border-slate-200/60 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 transition-all shadow-sm bg-white" placeholder="e.g. 500" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Status</label>
                  <select name="status" value={formData.status} onChange={handleChange} className="w-full border border-slate-200/60 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 transition-all shadow-sm bg-white">
                    <option value="Active">Active</option>
                    <option value="On Leave">On Leave</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Schedule & Contact */}
            <div>
              <h3 className="text-sm font-black text-slate-800 mb-4 border-b border-slate-200 pb-2.5">Schedule & Contact</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Phone Number *</label>
                  <input type="tel" name="phone" value={formData.phone} onChange={handleChange} required className="w-full border border-slate-200/60 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 transition-all shadow-sm bg-white" placeholder="(555) 000-0000" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Email Address *</label>
                  <input type="email" name="email" value={formData.email} onChange={handleChange} required className="w-full border border-slate-200/60 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 transition-all shadow-sm bg-white" placeholder="doctor@hospital.com" />
                </div>
                {/* Doctor Login Access Note */}
                <div className="md:col-span-2 p-3 bg-cyan-50/70 border border-cyan-200/70 rounded-xl flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-cyan-600 text-white flex items-center justify-center shrink-0">
                      <Key className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">Portal Login Access</p>
                      <p className="text-[11px] text-slate-500">
                        Doctor signs in with their email and default password <span className="font-mono font-bold text-cyan-800">doctor123</span>
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono font-bold text-cyan-800 bg-white border border-cyan-200 px-2 py-1 rounded-md shrink-0 shadow-2xs">
                    Pass: doctor123
                  </span>
                </div>
                {/* Selectable Working Days Card */}
                <div className="md:col-span-2 rounded-2xl border border-slate-200/90 bg-gradient-to-b from-slate-50/70 via-white to-slate-50/30 p-4 sm:p-5 shadow-xs transition-all">
                  {/* Card Header & Presets */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-cyan-50 border border-cyan-100 flex items-center justify-center text-cyan-600 shadow-2xs">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <label className="text-xs font-black text-slate-800 tracking-tight">Working Days</label>
                          <span className="text-[10px] font-bold text-cyan-800 bg-cyan-50/80 border border-cyan-200/70 px-2 py-0.5 rounded-md">
                            Clinical Schedule
                          </span>
                        </div>
                        <p className="text-[11px] font-medium text-slate-500 mt-0.5">
                          Select days this practitioner is available for consultations
                        </p>
                      </div>
                    </div>

                    {/* Sleek Segmented Preset Toggle */}
                    <div className="inline-flex items-center self-start sm:self-auto bg-slate-100/90 p-1 rounded-xl border border-slate-200/70 shadow-2xs">
                      <button
                        type="button"
                        onClick={() => handlePresetSelect('weekdays')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                          isWeekdaysActive
                            ? 'bg-white text-cyan-700 shadow-xs font-black'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                        }`}
                      >
                        Mon–Fri
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePresetSelect('mon-sat')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                          isMonSatActive
                            ? 'bg-white text-cyan-700 shadow-xs font-black'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                        }`}
                      >
                        Mon–Sat
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePresetSelect('all')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                          isAllActive
                            ? 'bg-white text-cyan-700 shadow-xs font-black'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                        }`}
                      >
                        All 7 Days
                      </button>
                      {selectedDayKeys.length > 0 && (
                        <button
                          type="button"
                          onClick={() => handlePresetSelect('clear')}
                          className="px-2 py-1 rounded-lg text-[11px] font-bold text-rose-500 hover:bg-rose-50 transition-all cursor-pointer ml-0.5"
                          title="Clear all selected days"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Day Selection Grid */}
                  <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5 my-2">
                    {DAYS_OF_WEEK.map((day) => {
                      const isSelected = selectedDayKeys.includes(day.key);
                      return (
                        <button
                          key={day.key}
                          type="button"
                          onClick={() => toggleDay(day.key)}
                          title={`${day.full} • Click to ${isSelected ? 'remove' : 'add'}`}
                          className={`group relative rounded-xl sm:rounded-2xl p-2 sm:p-2.5 transition-all duration-200 cursor-pointer flex flex-col items-center justify-between min-h-[68px] sm:min-h-[74px] border select-none ${
                            isSelected
                              ? 'bg-gradient-to-b from-cyan-600 via-teal-600 to-cyan-700 text-white border-cyan-400/50 shadow-md shadow-cyan-600/25 ring-2 ring-cyan-500/20 -translate-y-0.5'
                              : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200/90 hover:border-cyan-300/80 shadow-2xs hover:-translate-y-0.5'
                          }`}
                        >
                          {/* Day Abbreviation */}
                          <span
                            className={`text-[11px] sm:text-xs font-black tracking-tight ${
                              isSelected ? 'text-white' : 'text-slate-800 group-hover:text-cyan-700'
                            }`}
                          >
                            {day.label}
                          </span>

                          {/* Indicator badge */}
                          <div
                            className={`w-6 h-6 rounded-lg sm:rounded-xl flex items-center justify-center text-[11px] font-black transition-all ${
                              isSelected
                                ? 'bg-white text-teal-700 shadow-xs ring-1 ring-white/50'
                                : day.weekend
                                ? 'bg-amber-50 text-amber-700 border border-amber-200/60'
                                : 'bg-slate-100 text-slate-500 group-hover:bg-cyan-50 group-hover:text-cyan-700'
                            }`}
                          >
                            {isSelected ? (
                              <Check className="w-3.5 h-3.5 stroke-[3]" />
                            ) : (
                              <span>{day.letter}</span>
                            )}
                          </div>

                          {/* Mini footer tag */}
                          <span
                            className={`text-[8px] font-black uppercase tracking-wider ${
                              isSelected
                                ? 'text-cyan-100'
                                : day.weekend
                                ? 'text-amber-600'
                                : 'text-slate-400 group-hover:text-cyan-600'
                            }`}
                          >
                            {isSelected ? 'Active' : day.weekend ? 'Wknd' : day.letter}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Summary Footer */}
                  <div className="mt-3 pt-3 border-t border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          selectedDayKeys.length > 0
                            ? 'bg-emerald-500 ring-4 ring-emerald-100 animate-pulse'
                            : 'bg-amber-500'
                        }`}
                      />
                      <p className="text-slate-700 font-bold truncate text-[11px] sm:text-xs">
                        {getScheduleSummary().text}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Selected:</span>
                      <span className="px-2.5 py-0.5 rounded-full bg-cyan-50 border border-cyan-200 text-cyan-800 text-[11px] font-black">
                        {selectedDayKeys.length} of 7 days
                      </span>
                    </div>
                  </div>
                </div>

                {/* Shift Start & End Time */}
                <div className="block">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Shift Start Time </label>
                  <div className="relative">
                    <Clock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="time"
                      name="shift_start_time"
                      value={formData.shift_start_time}
                      onChange={handleChange}
                      className="w-full border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 transition-all shadow-xs bg-white"
                    />
                  </div>
                </div>
                <div className="block">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Shift End Time </label>
                  <div className="relative">
                    <Clock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="time"
                      name="shift_end_time"
                      value={formData.shift_end_time}
                      onChange={handleChange}
                      className="w-full border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 transition-all shadow-xs bg-white"
                    />
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-7 py-3.5 sm:py-4 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-slate-200 flex justify-between items-center gap-3 bg-white shrink-0">
          <p className="hidden sm:block text-[11px] font-medium text-slate-500">Fields marked with * are required</p>
          <div className="flex items-center gap-2.5 w-full sm:w-auto sm:ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="w-1/2 sm:w-auto px-5 py-2.5 bg-white border border-slate-200 text-slate-700 rounded-xl text-xs sm:text-sm font-bold hover:bg-slate-50 shadow-xs transition-colors cursor-pointer text-center"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="doctor-form"
              disabled={isLoading}
              className="w-1/2 sm:w-auto px-5 py-2.5 bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-700 hover:to-teal-700 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-xs shadow-cyan-600/20 disabled:opacity-70 cursor-pointer text-center transition-all"
            >
              {isLoading ? 'Saving...' : selectedPatientData ? 'Save Changes' : 'Add Doctor'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DoctorFormModal;
