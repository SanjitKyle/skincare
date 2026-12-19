import React, { useState } from 'react';
import {
  CheckCircle2,
  Edit,
  Eye,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';

const INITIAL_DEMO_PATIENTS = [
  {
    id: 'demo-1',
    name: 'Aarav Mehta',
    phone: '+91 98201 44510',
    concern: 'Acne Care Plan',
    doctor: 'Dr. Sarah Jenkins',
    status: 'Active',
  },
  {
    id: 'demo-2',
    name: 'Priya Sharma',
    phone: '+91 98112 77890',
    concern: 'Laser Toning',
    doctor: 'Dr. Alex Rivera',
    status: 'Follow-Up',
  },
];

export const InteractiveCrudSimulator = () => {
  const [records, setRecords] = useState(INITIAL_DEMO_PATIENTS);
  const [practiced, setPracticed] = useState({
    add: false,
    view: false,
    edit: false,
    delete: false,
  });

  const [viewingRecord, setViewingRecord] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [formState, setFormState] = useState({
    name: '',
    phone: '',
    concern: 'Skin Consultation',
    doctor: 'Dr. Sarah Jenkins',
    status: 'Active',
  });
  const [lastFeedback, setLastFeedback] = useState(
    'Try clicking "Add Sample Patient", then test View (Eye), Edit (Pencil), and Delete (Trash) on any row below!'
  );

  const openAddForm = () => {
    setEditingId(null);
    setFormState({
      name: '',
      phone: '',
      concern: 'Skin Consultation',
      doctor: 'Dr. Sarah Jenkins',
      status: 'Active',
    });
    setIsFormOpen(true);
  };

  const openEditForm = (record) => {
    setEditingId(record.id);
    setFormState({
      name: record.name,
      phone: record.phone,
      concern: record.concern,
      doctor: record.doctor,
      status: record.status,
    });
    setIsFormOpen(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    if (!formState.name.trim()) return;
    if (editingId) {
      setRecords((prev) =>
        prev.map((r) => (r.id === editingId ? { ...r, ...formState } : r))
      );
      setPracticed((p) => ({ ...p, edit: true }));
      setLastFeedback(`Edited "${formState.name}"! In the real app, changes save directly to your clinic database.`);
    } else {
      const newRec = {
        id: `demo-${Date.now()}`,
        ...formState,
        phone: formState.phone || '+91 90000 12345',
      };
      setRecords((prev) => [newRec, ...prev]);
      setPracticed((p) => ({ ...p, add: true }));
      setLastFeedback(`Added "${newRec.name}"! Next, try the Eye (View), Pencil (Edit), or Trash (Delete) icons.`);
    }
    setIsFormOpen(false);
    setEditingId(null);
  };

  const handleView = (record) => {
    setViewingRecord(record);
    setPracticed((p) => ({ ...p, view: true }));
    setLastFeedback(`Viewed "${record.name}" profile! The Eye icon opens full patient details across the app.`);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    setRecords((prev) => prev.filter((r) => r.id !== deleteTarget.id));
    setPracticed((p) => ({ ...p, delete: true }));
    setLastFeedback(`Deleted "${deleteTarget.name}" from the sandbox! Real deletions always ask for confirmation first.`);
    setDeleteTarget(null);
  };

  const handleReset = () => {
    setRecords(INITIAL_DEMO_PATIENTS);
    setPracticed({ add: false, view: false, edit: false, delete: false });
    setViewingRecord(null);
    setIsFormOpen(false);
    setDeleteTarget(null);
    setLastFeedback('Sandbox reset! Practice Add, View, Edit, and Delete safely anytime.');
  };

  const doneCount = Object.values(practiced).filter(Boolean).length;

  return (
    <div className="bg-white border border-slate-200/90 rounded-3xl shadow-xs overflow-hidden">
      {/* Top Bar */}
      <div className="p-5 sm:p-6 border-b border-slate-100 bg-gradient-to-br from-slate-50 via-white to-cyan-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-cyan-100 text-cyan-800 border border-cyan-200">
              <Sparkles className="w-3 h-3" />
              Try It Safely
            </span>
            <span className="text-xs font-bold text-slate-500">
              {doneCount}/4 tried
            </span>
          </div>
          <h2 className="text-lg font-black text-slate-900 tracking-tight">
            Practice Adding, Editing &amp; Deleting Patients
          </h2>
          <p className="text-xs text-slate-500 font-medium">
            Feel free to click around! This practice table does not change your real clinic records.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-teal-600 hover:from-cyan-700 hover:to-teal-700 text-white text-xs font-black uppercase tracking-wider shadow-sm shadow-cyan-600/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Sample Patient</span>
          </button>
        </div>
      </div>

      {/* Practice Status Pills + Live Feedback */}
      <div className="px-5 sm:px-6 py-3.5 bg-slate-50/80 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          {[
            { key: 'add', label: '1. Add' },
            { key: 'view', label: '2. View' },
            { key: 'edit', label: '3. Edit' },
            { key: 'delete', label: '4. Delete' },
          ].map((step) => (
            <span
              key={step.key}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black border transition-all ${
                practiced[step.key]
                  ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                  : 'bg-white text-slate-500 border-slate-200'
              }`}
            >
              <CheckCircle2
                className={`w-3.5 h-3.5 ${
                  practiced[step.key] ? 'text-emerald-600' : 'text-slate-300'
                }`}
              />
              {step.label}
            </span>
          ))}
        </div>
        <p className="text-xs font-semibold text-cyan-900">{lastFeedback}</p>
      </div>

      {/* Practice Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[10px] font-black uppercase tracking-wider text-slate-500">
              <th className="py-3 px-5">Patient</th>
              <th className="py-3 px-4">Skin Concern</th>
              <th className="py-3 px-4">Doctor</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-5 text-right">Actions (View / Edit / Delete)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {records.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-slate-400 font-medium">
                  All sample rows deleted! Click &ldquo;Add Sample Patient&rdquo; or &ldquo;Reset&rdquo; to keep practicing.
                </td>
              </tr>
            ) : (
              records.map((rec) => (
                <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3.5 px-5">
                    <p className="font-extrabold text-slate-900">{rec.name}</p>
                    <p className="text-[11px] text-slate-400 font-medium">{rec.phone}</p>
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-700">{rec.concern}</td>
                  <td className="py-3.5 px-4 font-semibold text-slate-600">{rec.doctor}</td>
                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-cyan-50 text-cyan-800 border border-cyan-200">
                      {rec.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleView(rec)}
                        className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-sky-50 text-sky-600 transition-colors cursor-pointer"
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditForm(rec)}
                        className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-amber-50 text-amber-600 transition-colors cursor-pointer"
                        title="Edit Record"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(rec)}
                        className="p-1.5 rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 transition-colors cursor-pointer"
                        title="Delete Record"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Modal */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-[10010] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
          onClick={() => setIsFormOpen(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSave}
            className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between">
              <h3 className="text-sm font-black">
                {editingId ? 'Edit Sample Patient' : 'Add Sample Patient'}
              </h3>
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={formState.name}
                  onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                  placeholder="e.g. Ananya Kapoor"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-cyan-600"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Phone Number</label>
                <input
                  type="text"
                  value={formState.phone}
                  onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-cyan-600"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Skin Concern</label>
                  <input
                    type="text"
                    value={formState.concern}
                    onChange={(e) => setFormState({ ...formState, concern: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-cyan-600"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Status</label>
                  <select
                    value={formState.status}
                    onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-cyan-600"
                  >
                    <option value="Active">Active</option>
                    <option value="Follow-Up">Follow-Up</option>
                    <option value="Completed">Completed</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white text-xs font-extrabold cursor-pointer"
              >
                {editingId ? 'Save Changes' : 'Create Patient'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* View Detail Modal */}
      {viewingRecord && (
        <div
          className="fixed inset-0 z-[10010] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
          onClick={() => setViewingRecord(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white rounded-3xl border border-slate-200 shadow-2xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900">{viewingRecord.name}</h3>
              <button
                type="button"
                onClick={() => setViewingRecord(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 space-y-1.5 text-xs">
              <p><span className="font-bold text-slate-500">Phone:</span> {viewingRecord.phone}</p>
              <p><span className="font-bold text-slate-500">Skin Concern:</span> {viewingRecord.concern}</p>
              <p><span className="font-bold text-slate-500">Assigned Doctor:</span> {viewingRecord.doctor}</p>
              <p><span className="font-bold text-slate-500">Status:</span> {viewingRecord.status}</p>
            </div>
            <button
              type="button"
              onClick={() => setViewingRecord(null)}
              className="w-full py-2 rounded-xl bg-slate-900 text-white text-xs font-extrabold cursor-pointer"
            >
              Close Preview
            </button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-[10010] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-white rounded-3xl border border-slate-200 shadow-2xl p-5 space-y-4"
          >
            <div className="space-y-1">
              <h3 className="text-base font-black text-slate-900">Confirm Delete</h3>
              <p className="text-xs text-slate-600">
                Are you sure you want to remove <strong>{deleteTarget.name}</strong> from the practice sandbox?
              </p>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
