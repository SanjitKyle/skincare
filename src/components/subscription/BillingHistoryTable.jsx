import React, { useState } from 'react';
import {
  FileText,
  Download,
  Printer,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  RotateCw,
  ExternalLink,
  Receipt,
  Calendar,
} from 'lucide-react';
import { subscriptionService } from '../../services/subscriptionService';

const STATUS_CONFIG = {
  Paid: {
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    dot: 'bg-emerald-500',
  },
  Refunded: {
    badge: 'bg-blue-100 text-blue-800 border-blue-300',
    dot: 'bg-blue-500',
  },
  Failed: {
    badge: 'bg-rose-100 text-rose-800 border-rose-300',
    dot: 'bg-rose-500',
  },
};

export const BillingHistoryTable = ({ invoices = [], clinicName = 'Aesthetic Skin Clinic' }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filteredInvoices = (Array.isArray(invoices) ? invoices : []).filter((inv) => {
    if (!inv) return false;
    const invId = String(inv.id || '');
    const planName = String(inv.planName || '');
    const txId = String(inv.transactionId || '');
    const matchesSearch =
      invId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      planName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      txId.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = statusFilter === 'ALL' || inv.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleDownload = (invoice) => {
    subscriptionService.printInvoiceReceipt(invoice, clinicName);
  };

  return (
    <div className="w-full rounded-3xl bg-white border border-slate-200/90 shadow-lg overflow-hidden">
      {/* Table Header Controls */}
      <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50/50">
        <div>
          <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Receipt className="w-5 h-5 text-cyan-600" />
            Billing Receipts & Tax Invoices
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Download compliant tax invoices and inspect payment references for all recurring cycles.
          </p>
        </div>

        {/* Search & Filter Inputs */}
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search invoice #..."
              className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-cyan-500/20 focus:border-cyan-500 bg-white"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 focus:outline-none bg-white cursor-pointer"
          >
            <option value="ALL">All Status</option>
            <option value="Paid">Paid</option>
            <option value="Refunded">Refunded</option>
            <option value="Failed">Failed</option>
          </select>
        </div>
      </div>

      {/* Table Body */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-slate-600">
          <thead className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-200">
            <tr>
              <th className="py-3.5 px-6">Invoice #</th>
              <th className="py-3.5 px-6">Date</th>
              <th className="py-3.5 px-6">Plan Description</th>
              <th className="py-3.5 px-6">Method / Ref</th>
              <th className="py-3.5 px-6">Amount (Incl. 18% GST)</th>
              <th className="py-3.5 px-6">Status</th>
              <th className="py-3.5 px-6 text-right">Receipt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium">
            {filteredInvoices.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-16 text-slate-400">
                  <div className="flex flex-col items-center justify-center space-y-2.5 max-w-sm mx-auto">
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
                      <Receipt className="w-6 h-6" />
                    </div>
                    <p className="font-bold text-slate-700 text-sm">No Billing Receipts Yet</p>
                    <p className="text-xs text-slate-400 leading-relaxed text-center">
                      Official tax receipts and GST breakdown invoices will automatically appear here once an upgrade or renewal is processed through the payment gateway.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredInvoices.map((inv) => {
                const statusMeta = STATUS_CONFIG[inv.status] || STATUS_CONFIG.Paid;
                const dateStr = new Date(inv.date).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                });

                return (
                  <tr key={inv.id} className="hover:bg-cyan-50/20 transition-colors">
                    {/* Invoice ID */}
                    <td className="py-4 px-6 font-bold text-slate-900">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-cyan-600" />
                        <span>{inv.id}</span>
                      </div>
                    </td>

                    {/* Date */}
                    <td className="py-4 px-6 text-slate-500 whitespace-nowrap">
                      {dateStr}
                    </td>

                    {/* Plan */}
                    <td className="py-4 px-6">
                      <p className="font-bold text-slate-800">{inv.planName}</p>
                      <p className="text-[11px] text-slate-400 capitalize">{inv.billingCycle} billing</p>
                    </td>

                    {/* Payment Method / Ref */}
                    <td className="py-4 px-6">
                      <p className="text-slate-800">{inv.paymentMethod}</p>
                      <p className="text-[10px] text-slate-400 font-mono">{inv.transactionId}</p>
                    </td>

                    {/* Amount */}
                    <td className="py-4 px-6">
                      <span className="font-black text-slate-900 text-sm">
                        ₹{Number(inv.amountPaid).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </span>
                      <p className="text-[10px] text-slate-400">
                        (GST: ₹{Number(inv.taxAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })})
                      </p>
                    </td>

                    {/* Status Badge */}
                    <td className="py-4 px-6">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusMeta.badge}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
                        {inv.status}
                      </span>
                    </td>

                    {/* Action Download */}
                    <td className="py-4 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => handleDownload(inv)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-cyan-700 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 transition-all cursor-pointer shadow-2xs"
                      >
                        <Printer className="w-3.5 h-3.5 text-cyan-600" />
                        <span>Download PDF</span>
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
