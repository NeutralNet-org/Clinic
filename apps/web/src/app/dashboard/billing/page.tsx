'use client';

import React, { useState, useEffect } from 'react';
import { getApiBaseUrl } from '../../../lib/api';
import { Button, Card, Input, Select } from '@clinic/ui-shared';

interface InvoiceItem {
  id: string;
  description: string;
  unitPrice: string;
  quantity: number;
  total: string;
}

interface Payment {
  id: string;
  amount: string;
  paymentMethod: string;
  paidAt: string;
  status: string;
}

interface Invoice {
  id: string;
  totalAmount: string;
  taxAmount: string;
  discountAmount: string;
  status: 'UNPAID' | 'PAID' | 'PARTIALLY_PAID' | 'VOID';
  dueDate: string;
  createdAt: string;
  items: InvoiceItem[];
  payments: Payment[];
  patient: {
    id: string;
    medicalRecordNumber: string;
    user: {
      firstName: string;
      lastName: string;
    };
  };
  insuranceClaim: any;
}

interface Patient {
  id: string;
  medicalRecordNumber: string;
  user: {
    firstName: string;
    lastName: string;
  } | null;
}

export default function BillingPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal States
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [activeInvoice, setActiveInvoice] = useState<Invoice | null>(null);

  // New Invoice Form State
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [dueDate, setDueDate] = useState('2026-08-31');
  const [newItems, setNewItems] = useState<Array<{ description: string; unitPrice: string; quantity: number }>>([
    { description: 'General Consultation Fee', unitPrice: '75.00', quantity: 1 },
  ]);

  // Payment Form State
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('CASH');

  // Insurance Form State
  const [provider, setProvider] = useState('Blue Cross');
  const [policyNo, setPolicyNo] = useState('POL-991823');
  const [coinsurance, setCoinsurance] = useState('80');

  const fetchBillingData = async () => {
    setLoading(true);
    setError(null);
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    try {
      // 1. Fetch Invoices
      const invRes = await fetch(`${getApiBaseUrl()}/api/billing/invoices`, { headers });
      if (!invRes.ok) throw new Error('Authentication required or failed to fetch invoices.');
      const invData = await invRes.json();
      setInvoices(invData);

      // 2. Fetch Patients list for dropdown
      const patRes = await fetch(`${getApiBaseUrl()}/api/patients`, { headers });
      if (patRes.ok) {
        const patData = await patRes.json();
        setPatients(patData);
        if (patData.length > 0) setSelectedPatientId(patData[0].id);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Error loading billing data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBillingData();
  }, []);

  const handleAddItemRow = () => {
    setNewItems((prev) => [...prev, { description: 'Diagnostics / Services', unitPrice: '50.00', quantity: 1 }]);
  };

  const handleRemoveItemRow = (idx: number) => {
    setNewItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleItemChange = (idx: number, field: string, value: any) => {
    setNewItems((prev) => {
      const updated = [...prev];
      updated[idx] = { ...updated[idx], [field]: value };
      return updated;
    });
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId || newItems.length === 0) return;

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const payload = {
      patientId: selectedPatientId,
      dueDate,
      items: newItems.map((item) => ({
        description: item.description,
        unitPrice: parseFloat(item.unitPrice),
        quantity: item.quantity,
      })),
    };

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/billing/invoices`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Failed to create invoice.');
      alert('Invoice created successfully.');
      setIsCreateOpen(false);
      setNewItems([{ description: 'General Consultation Fee', unitPrice: '75.00', quantity: 1 }]);
      fetchBillingData();
    } catch (err: any) {
      alert(err.message || 'Error creating invoice.');
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeInvoice || !payAmount) return;

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/billing/invoices/${activeInvoice.id}/payments`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          amount: parseFloat(payAmount),
          paymentMethod: payMethod,
        }),
      });
      if (!res.ok) throw new Error('Payment record failed.');
      alert('Payment recorded successfully.');
      setPayAmount('');
      setActiveInvoice(null);
      fetchBillingData();
    } catch (err: any) {
      alert(err.message || 'Error recording payment.');
    }
  };

  const handleSubmitClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeInvoice) return;

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/billing/invoices/${activeInvoice.id}/insurance`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          provider,
          policyNo,
          coinsurancePercent: parseInt(coinsurance, 10),
        }),
      });
      if (!res.ok) throw new Error('Claim adjudication failed.');
      alert('Insurance claim approved. Patient responsibility adjusted.');
      setActiveInvoice(null);
      fetchBillingData();
    } catch (err: any) {
      alert(err.message || 'Error submitting insurance claim.');
    }
  };

  // Metrics
  const totalBilled = invoices.reduce((acc, inv) => acc + Number(inv.totalAmount), 0);
  const totalPaid = invoices.reduce((acc, inv) => {
    const successPayments = inv.payments?.filter(p => p.status === 'SUCCESS') || [];
    return acc + successPayments.reduce((sum, p) => sum + Number(p.amount), 0);
  }, 0);
  const totalOutstanding = totalBilled - totalPaid;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 flex flex-col gap-8 print:p-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 print:hidden">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Billing & Accounts Receivable</h1>
          <p className="text-sm text-slate-500">Generate itemized invoices, record payments, and process insurance claims.</p>
        </div>
        <Button onClick={() => setIsCreateOpen(true)} className="h-10 text-xs font-bold shadow">
          + Create New Invoice
        </Button>
      </div>

      {error && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-4 text-xs font-semibold print:hidden">
          💡 {error} (Ensure you are logged in as doctor, receptionist, or billing clerk first).
        </div>
      )}

      {/* Aggregate Metrics Widgets */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 print:hidden">
        <Card className="flex flex-col gap-1.5 border border-slate-100/60 shadow-sm">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Total Billed</span>
          <span className="text-2xl font-black text-slate-800">${totalBilled.toFixed(2)}</span>
        </Card>
        <Card className="flex flex-col gap-1.5 border border-slate-100/60 shadow-sm">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Total Collected</span>
          <span className="text-2xl font-black text-emerald-600">${totalPaid.toFixed(2)}</span>
        </Card>
        <Card className="flex flex-col gap-1.5 border border-slate-100/60 shadow-sm">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Outstanding Balance</span>
          <span className="text-2xl font-black text-amber-600">${totalOutstanding.toFixed(2)}</span>
        </Card>
      </div>

      {/* Invoices List Table */}
      {loading ? (
        <div className="text-center py-10 text-slate-400 text-sm print:hidden">Loading invoices ledger...</div>
      ) : (
        <Card className="p-0 border border-slate-100 overflow-hidden print:hidden">
          <div className="w-full overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-150/40 text-slate-400 font-bold uppercase tracking-wider">
                  <th className="p-4">Invoice Reference</th>
                  <th className="p-4">Patient Name</th>
                  <th className="p-4">Created Date</th>
                  <th className="p-4">Due Date</th>
                  <th className="p-4">Outstanding</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => {
                  const paid = inv.payments?.filter(p => p.status === 'SUCCESS').reduce((s, p) => s + Number(p.amount), 0) || 0;
                  const balance = Number(inv.totalAmount) - paid;

                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/50">
                      <td className="p-4 font-mono font-bold text-slate-500">INV-{inv.id.slice(0, 8)}</td>
                      <td className="p-4 font-bold text-slate-800">
                        {inv.patient?.user?.firstName} {inv.patient?.user?.lastName}
                      </td>
                      <td className="p-4 text-slate-650">{new Date(inv.createdAt).toLocaleDateString()}</td>
                      <td className="p-4 text-slate-650">{new Date(inv.dueDate).toLocaleDateString()}</td>
                      <td className="p-4 font-bold text-slate-800">${balance.toFixed(2)}</td>
                      <td className="p-4">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                          inv.status === 'PAID'
                            ? 'bg-emerald-50 border-emerald-250 text-emerald-700'
                            : inv.status === 'PARTIALLY_PAID'
                            ? 'bg-blue-50 border-blue-200 text-blue-700'
                            : 'bg-amber-50 border-amber-200 text-amber-700'
                        }`}>
                          {inv.status}
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => setActiveInvoice(inv)}
                          className="text-xs font-bold text-[var(--color-primary)] hover:underline"
                        >
                          View / Pay
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {invoices.length === 0 && !error && (
            <div className="text-center py-12 text-slate-400 text-sm">
              No invoices logged in accounts ledger.
            </div>
          )}
        </Card>
      )}

      {/* New Invoice Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm">
          <form onSubmit={handleCreateInvoice} className="w-full max-w-xl bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-100 p-6 flex flex-col gap-5">
            <div className="flex flex-col gap-1 border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">Create New Invoice</h3>
              <p className="text-xs text-slate-400">Generate a new itemized clinical bill for patient payment.</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <Select
                label="Target Patient User *"
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
                options={patients.map((p) => ({
                  value: p.id,
                  label: `${p.user?.firstName} ${p.user?.lastName} (${p.medicalRecordNumber})`,
                }))}
              />
              <Input
                label="Payment Due Date *"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
              />
            </div>

            {/* Line items list */}
            <div className="border-t border-slate-100 pt-4 flex flex-col gap-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">Line Items</span>
                <button
                  type="button"
                  onClick={handleAddItemRow}
                  className="text-xs font-bold text-[var(--color-primary)] hover:underline"
                >
                  + Add Item
                </button>
              </div>

              <div className="flex flex-col gap-3 max-h-48 overflow-y-auto">
                {newItems.map((item, idx) => (
                  <div key={idx} className="grid grid-cols-6 gap-3 items-end bg-slate-50/50 p-3 rounded-lg border border-slate-100">
                    <div className="col-span-3">
                      <Input
                        label="Description"
                        value={item.description}
                        onChange={(e) => handleItemChange(idx, 'description', e.target.value)}
                        required
                      />
                    </div>
                    <div className="col-span-2">
                      <Input
                        label="Price ($)"
                        placeholder="0.00"
                        value={item.unitPrice}
                        onChange={(e) => handleItemChange(idx, 'unitPrice', e.target.value)}
                        required
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveItemRow(idx)}
                      className="text-xs text-red-500 font-bold hover:underline mb-3 text-center"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 flex justify-end gap-3">
              <Button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </Button>
              <Button type="submit">
                Confirm & Create Invoice
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Invoice Details, Insurance Claim & Checkout Fulfill Modal */}
      {activeInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm print:relative print:inset-auto print:bg-white print:p-0">
          <div className="w-full max-w-3xl bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-100 p-8 flex flex-col gap-6 print:shadow-none print:border-none print:p-0">
            {/* Header */}
            <div className="flex justify-between border-b border-slate-200 pb-6 items-start">
              <div className="flex flex-col">
                <span className="text-xl font-bold tracking-tight text-[var(--color-primary)]">Apex Health Center</span>
                <span className="text-[10px] text-slate-400 font-semibold">123 Healthcare Blvd, Medical District</span>
                <span className="text-[10px] text-slate-400">Phone: (555) 019-2834 | contact@apexhealth.com</span>
              </div>
              <div className="text-right flex flex-col text-xs">
                <span className="font-bold text-slate-800">OFFICIAL MEDICAL RECEIPT</span>
                <span className="text-slate-400 font-semibold mt-0.5">Date: {new Date(activeInvoice.createdAt).toLocaleDateString()}</span>
                <span className="font-mono text-[10px] text-slate-400 mt-1">INV-REF: {activeInvoice.id}</span>
              </div>
            </div>

            {/* Patient Demographics */}
            <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-xl border border-slate-100 print:bg-white print:border-slate-200">
              <div className="flex flex-col gap-1.5">
                <span className="text-slate-400 font-semibold block uppercase">Patient Details</span>
                <span className="font-bold text-slate-800 text-sm">
                  {activeInvoice.patient?.user?.firstName} {activeInvoice.patient?.user?.lastName}
                </span>
                <span className="font-mono text-slate-500">MRN: {activeInvoice.patient?.medicalRecordNumber}</span>
              </div>
              <div className="flex flex-col gap-1.5 text-right">
                <span className="text-slate-400 font-semibold block uppercase">Due Date</span>
                <span className="font-bold text-slate-800 text-sm">
                  {new Date(activeInvoice.dueDate).toLocaleDateString()}
                </span>
                <span className="text-slate-500">Status: {activeInvoice.status}</span>
              </div>
            </div>

            {/* Claim details if active */}
            {activeInvoice.insuranceClaim?.status === 'APPROVED' && (
              <div className="bg-indigo-50 border border-indigo-150 text-indigo-750 p-3 rounded-xl text-xs flex justify-between print:border-indigo-200">
                <div className="flex flex-col gap-0.5">
                  <span className="font-bold">Insurance Claim APPROVED</span>
                  <span className="text-[10px] text-slate-500">Provider: {activeInvoice.insuranceClaim.provider} • Policy: {activeInvoice.insuranceClaim.policyNo}</span>
                </div>
                <div className="text-right flex flex-col">
                  <span>Covered: <strong>${activeInvoice.insuranceClaim.coveredAmount.toFixed(2)}</strong></span>
                  <span>Patient Copay: <strong>${activeInvoice.insuranceClaim.copay.toFixed(2)}</strong></span>
                </div>
              </div>
            )}

            {/* Line Items Table */}
            <div className="flex flex-col gap-2">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-250 text-slate-400 font-bold uppercase">
                    <th className="pb-2">Description</th>
                    <th className="pb-2 text-center">Qty</th>
                    <th className="pb-2 text-right">Unit Price</th>
                    <th className="pb-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeInvoice.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5 font-bold text-slate-800">{item.description}</td>
                      <td className="py-2.5 text-center text-slate-600">{item.quantity}</td>
                      <td className="py-2.5 text-right text-slate-600">${Number(item.unitPrice).toFixed(2)}</td>
                      <td className="py-2.5 text-right text-slate-900 font-bold">${Number(item.total).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="border-t border-slate-200 pt-4 flex flex-col items-end gap-1.5 text-xs text-slate-650">
                <span>Subtotal: <strong className="text-slate-900">${Number(activeInvoice.totalAmount).toFixed(2)}</strong></span>
                <span>Tax: <strong className="text-slate-900">${Number(activeInvoice.taxAmount).toFixed(2)}</strong></span>
                <span>Discount: <strong className="text-slate-950">${Number(activeInvoice.discountAmount).toFixed(2)}</strong></span>
                <span className="text-sm font-bold text-slate-900 mt-1">Total Due: ${Number(activeInvoice.totalAmount).toFixed(2)}</span>
              </div>
            </div>

            {/* Payments History log */}
            {activeInvoice.payments && activeInvoice.payments.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="text-xs font-bold text-slate-700 border-b border-slate-100 pb-2">Payments Received</span>
                <div className="flex flex-col gap-2">
                  {activeInvoice.payments.map((p) => (
                    <div key={p.id} className="flex justify-between text-xs text-slate-500">
                      <span>{new Date(p.paidAt).toLocaleDateString()} - Paid via {p.paymentMethod}</span>
                      <span className="font-bold text-slate-800">${Number(p.amount).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Forms Section (Print hides these) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100 print:hidden">
              {/* Record Payment Form */}
              {activeInvoice.status !== 'PAID' && (
                <form onSubmit={handleRecordPayment} className="flex flex-col gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100">
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider block mb-1">Post Payment</span>
                  <div className="grid grid-cols-2 gap-2">
                    <Input label="Amount ($)" placeholder="0.00" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} required />
                    <Select label="Method" value={payMethod} onChange={(e) => setPayMethod(e.target.value)} options={[{ value: 'CASH', label: 'Cash' }, { value: 'CARD', label: 'Card' }]} />
                  </div>
                  <Button type="submit" className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs shadow-sm">
                    Submit Payment
                  </Button>
                </form>
              )}

              {/* Insurance Form */}
              {!activeInvoice.insuranceClaim?.status && activeInvoice.status !== 'PAID' && (
                <form onSubmit={handleSubmitClaim} className="flex flex-col gap-3 bg-indigo-50/50 p-4 rounded-xl border border-indigo-100">
                  <span className="text-xs font-bold text-indigo-800 uppercase tracking-wider block mb-1">Insurance Adjudicator</span>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <Input label="Provider" placeholder="Blue Cross" value={provider} onChange={(e) => setProvider(e.target.value)} required />
                    </div>
                    <Input label="Coins %" type="number" placeholder="80" value={coinsurance} onChange={(e) => setCoinsurance(e.target.value)} required />
                  </div>
                  <Input label="Policy Number" placeholder="POL-991823" value={policyNo} onChange={(e) => setPolicyNo(e.target.value)} required />
                  <Button type="submit" className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-lg text-xs shadow-sm">
                    Submit Insurance Claim
                  </Button>
                </form>
              )}
            </div>

            {/* Action CTAs */}
            <div className="border-t border-slate-100 pt-6 flex justify-end gap-3 print:hidden">
              <Button
                onClick={() => setActiveInvoice(null)}
                className="bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100"
              >
                Close Receipt
              </Button>
              <Button onClick={() => window.print()}>
                Print Invoice
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
