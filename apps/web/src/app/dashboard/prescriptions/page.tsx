'use client';

import React, { useState, useEffect } from 'react';
import { getApiBaseUrl } from '../../../lib/api';
import { Button, Card } from '@clinic/ui-shared';

interface PrescriptionItem {
  id: string;
  drugName: string;
  dosage: string;
  frequency: string;
  duration: string;
  instructions: string | null;
  refillsAllowed: number;
}

interface Prescription {
  id: string;
  status: 'ACTIVE' | 'COMPLETED' | 'DISPENSED' | 'CANCELLED';
  notes: string | null;
  createdAt: string;
  items: PrescriptionItem[];
  patient: {
    medicalRecordNumber: string;
    user: {
      firstName: string;
      lastName: string;
    };
  };
  consultation: {
    doctor: {
      user: {
        firstName: string;
        lastName: string;
      };
    };
  };
  pharmacyDispatch: any;
  renewals: any;
}

export default function PrescriptionsPage() {
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Print Modal States
  const [printRx, setPrintRx] = useState<Prescription | null>(null);

  const fetchRx = () => {
    setLoading(true);
    setError(null);
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    // Fetch all prescriptions for patient (we can filter on server, or list all)
    fetch(`${getApiBaseUrl()}/api/prescriptions`, { headers })
      .then((res) => {
        if (!res.ok) throw new Error('Authentication required or failed to fetch prescriptions.');
        return res.json();
      })
      .then((data) => setPrescriptions(data))
      .catch((err) => {
        console.error(err);
        setError(err.message || 'Error loading prescriptions.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchRx();
  }, []);

  const handleRefillRequest = async (rxId: string) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = {
      'Content-Type': 'application/json',
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/prescriptions/${rxId}/renew`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ refills: 1 }),
      });
      if (!res.ok) throw new Error('Refill request failed.');
      alert('Refill renewal request submitted to your doctor.');
      fetchRx();
    } catch (err: any) {
      alert(err.message || 'Error requesting refill.');
    }
  };

  const handleTriggerPrint = () => {
    window.print();
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 flex flex-col gap-8 print:p-0 print:bg-white print:text-black">
      {/* Title */}
      <div className="flex flex-col gap-1 print:hidden">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">My Prescriptions</h1>
        <p className="text-sm text-slate-500">View active drug prescriptions, remaining refills, and dispatch statuses.</p>
      </div>

      {error && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-4 text-xs font-semibold print:hidden">
          💡 {error} (Ensure you are logged in as receptionist, doctor, or patient first).
        </div>
      )}

      {loading ? (
        <div className="text-center py-10 text-slate-400 text-sm print:hidden">Loading prescriptions list...</div>
      ) : (
        <div className="grid grid-cols-1 gap-6 print:hidden">
          {prescriptions.map((rx) => {
            const hasPendingRenewal = Array.isArray(rx.renewals) && rx.renewals.some((r: any) => r.status === 'PENDING');
            return (
              <Card key={rx.id} className="flex flex-col justify-between gap-6 border border-slate-100 hover:shadow-sm transition-all">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-150/40 pb-4 gap-4">
                  <div className="flex flex-col">
                    <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                      Prescribed on {new Date(rx.createdAt).toLocaleDateString()}
                    </span>
                    <span className="text-sm font-bold text-slate-900">
                      By Dr. {rx.consultation?.doctor?.user?.firstName} {rx.consultation?.doctor?.user?.lastName}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                      rx.status === 'ACTIVE'
                        ? 'bg-emerald-50 border-emerald-250 text-emerald-700'
                        : rx.status === 'DISPENSED'
                        ? 'bg-blue-50 border-blue-250 text-blue-700'
                        : 'bg-slate-50 border-slate-200 text-slate-500'
                    }`}>
                      {rx.status}
                    </span>
                    {rx.pharmacyDispatch?.status === 'DISPATCHED' && (
                      <span className="text-[10px] font-bold bg-indigo-50 border border-indigo-200 text-indigo-700 px-2 py-0.5 rounded">
                        Dispatched to {rx.pharmacyDispatch.pharmacyName}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-col gap-4">
                  <h4 className="text-xs font-bold text-slate-800">Medications List</h4>
                  <div className="flex flex-col gap-3 divide-y divide-slate-100/60">
                    {rx.items.map((item) => (
                      <div key={item.id} className="pt-3 first:pt-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-slate-900">{item.drugName}</span>
                          <span className="text-xs text-slate-500">
                            {item.dosage} • {item.frequency} for {item.duration}
                          </span>
                          {item.instructions && <span className="text-xs text-slate-400 italic">"{item.instructions}"</span>}
                        </div>
                        <div className="text-xs text-slate-400 font-semibold">
                          Refills Remaining: <span className="text-slate-800 font-bold">{item.refillsAllowed}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-4 flex justify-end gap-3">
                  <Button
                    onClick={() => setPrintRx(rx)}
                    className="bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100"
                  >
                    Print Rx
                  </Button>
                  <Button
                    onClick={() => handleRefillRequest(rx.id)}
                    disabled={hasPendingRenewal}
                  >
                    {hasPendingRenewal ? 'Refill Pending' : 'Request Refill Renewal'}
                  </Button>
                </div>
              </Card>
            );
          })}

          {prescriptions.length === 0 && !error && (
            <div className="text-center py-12 text-slate-400 text-sm">
              No drug prescriptions logged in registry chart.
            </div>
          )}
        </div>
      )}

      {/* Official Printable Script Overlay Modal */}
      {printRx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm print:relative print:inset-auto print:bg-white print:p-0">
          <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-100 p-8 flex flex-col gap-6 print:shadow-none print:border-none print:p-0">
            {/* Print Header */}
            <div className="flex justify-between border-b border-slate-200 pb-6 items-start">
              <div className="flex flex-col">
                <span className="text-xl font-bold tracking-tight text-[var(--color-primary)]">Apex Health Center</span>
                <span className="text-[10px] text-slate-400 font-semibold">123 Healthcare Blvd, Medical District</span>
                <span className="text-[10px] text-slate-400">Phone: (555) 019-2834 | contact@apexhealth.com</span>
              </div>
              <div className="text-right flex flex-col text-xs">
                <span className="font-bold text-slate-800">OFFICIAL MEDICAL PRESCRIPTION</span>
                <span className="text-slate-400 font-semibold mt-0.5">Date: {new Date(printRx.createdAt).toLocaleDateString()}</span>
                <span className="font-mono text-[10px] text-slate-400 mt-1">RX-REF: {printRx.id}</span>
              </div>
            </div>

            {/* Patient Demographics */}
            <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-xl border border-slate-100 print:bg-white print:border-slate-200">
              <div className="flex flex-col gap-1.5">
                <span className="text-slate-400 font-semibold block uppercase">Patient Details</span>
                <span className="font-bold text-slate-800 text-sm">
                  {printRx.patient?.user?.firstName} {printRx.patient?.user?.lastName}
                </span>
                <span className="font-mono text-slate-500">MRN: {printRx.patient?.medicalRecordNumber}</span>
              </div>
              <div className="flex flex-col gap-1.5 text-right">
                <span className="text-slate-400 font-semibold block uppercase">Prescribing Doctor</span>
                <span className="font-bold text-slate-800 text-sm">
                  Dr. {printRx.consultation?.doctor?.user?.firstName} {printRx.consultation?.doctor?.user?.lastName}
                </span>
                <span className="text-slate-500">Apex Clinical Staff</span>
              </div>
            </div>

            {/* Rx Symbol & Items */}
            <div className="flex flex-col gap-4">
              <span className="text-2xl font-serif font-bold text-[var(--color-primary)]">℞</span>
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-400 font-semibold uppercase">
                    <th className="pb-2">Medication & Strength</th>
                    <th className="pb-2 text-center">Frequency</th>
                    <th className="pb-2 text-center">Duration</th>
                    <th className="pb-2 text-right">Refills</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {printRx.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 font-bold text-slate-900">
                        {item.drugName}
                        {item.instructions && <span className="block text-[10px] text-slate-400 font-normal italic mt-0.5">Instructions: {item.instructions}</span>}
                      </td>
                      <td className="py-3 text-center text-slate-600">{item.frequency}</td>
                      <td className="py-3 text-center text-slate-600">{item.duration}</td>
                      <td className="py-3 text-right text-slate-800 font-bold">{item.refillsAllowed}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Doctor Signature Block */}
            <div className="flex justify-between items-end mt-12 border-t border-slate-100 pt-6">
              <div className="text-[9px] text-slate-400 max-w-xs leading-normal">
                This prescription document is electronically authored and authorized by the licensed practitioner named above. Dispensing pharmacist should verify credentials via HIS portal.
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <div className="h-8 w-36 border-b border-slate-300 flex items-center justify-center italic text-xs text-slate-400 font-serif">
                  Dr. {printRx.consultation?.doctor?.user?.lastName}
                </div>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Authorized Signature</span>
              </div>
            </div>

            {/* Action Buttons for print controls */}
            <div className="border-t border-slate-100 pt-6 flex justify-end gap-3 print:hidden">
              <Button
                onClick={() => setPrintRx(null)}
                className="bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100"
              >
                Close View
              </Button>
              <Button onClick={handleTriggerPrint}>
                Print Document
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
