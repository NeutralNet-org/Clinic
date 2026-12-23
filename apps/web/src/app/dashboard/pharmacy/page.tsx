'use client';

import React, { useState, useEffect } from 'react';
import { getApiBaseUrl } from '../../../lib/api';
import { Button, Card, Select, Input } from '@clinic/ui-shared';

interface PrescriptionItem {
  id: string;
  drugName: string;
  dosage: string;
  frequency: string;
  duration: string;
  refillsAllowed: number;
}

interface Prescription {
  id: string;
  status: 'ACTIVE' | 'COMPLETED' | 'DISPENSED' | 'CANCELLED';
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
  dispensationDetails: any;
}

interface InventoryItem {
  id: string;
  drugName: string;
  stockCount: number;
  lowStockThreshold: number;
}

export default function PharmacyDashboardPage() {
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedPharmacy, setSelectedPharmacy] = useState<Record<string, string>>({});

  // Verification Checklist Modal State
  const [dispenseTarget, setDispenseTarget] = useState<Prescription | null>(null);
  const [verifyName, setVerifyName] = useState(false);
  const [verifyDrug, setVerifyDrug] = useState(false);
  const [verifyRefills, setVerifyRefills] = useState(false);
  
  const [lotNumber, setLotNumber] = useState('LOT-2026-09');
  const [expirationDate, setExpirationDate] = useState('2029-12-31');
  const [pharmacistName, setPharmacistName] = useState('Pharmacist Sarah, RPh');
  const [dispenseLoading, setDispenseLoading] = useState(false);

  const fetchPharmacyData = async () => {
    setLoading(true);
    setError(null);
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    try {
      // 1. Fetch Prescriptions
      const rxRes = await fetch(`${getApiBaseUrl()}/api/prescriptions`, { headers });
      if (!rxRes.ok) throw new Error('Authentication required or failed to fetch prescriptions.');
      const rxData = await rxRes.json();
      setPrescriptions(rxData);

      const defaults: Record<string, string> = {};
      rxData.forEach((rx: any) => {
        defaults[rx.id] = rx.pharmacyDispatch?.pharmacyName || 'CVS Pharmacy';
      });
      setSelectedPharmacy(defaults);

      // 2. Fetch Inventory
      const invRes = await fetch(`${getApiBaseUrl()}/api/prescriptions/inventory`, { headers });
      if (invRes.ok) {
        const invData = await invRes.json();
        setInventory(invData);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Error loading dispensary portal.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPharmacyData();
  }, []);

  const handleDispatch = async (rxId: string) => {
    const pharmacy = selectedPharmacy[rxId];
    if (!pharmacy) return;

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = {
      'Content-Type': 'application/json',
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/prescriptions/${rxId}/dispatch`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ pharmacyName: pharmacy }),
      });
      if (!res.ok) throw new Error('Dispatch failed.');
      alert(`Prescription dispatched successfully to ${pharmacy}.`);
      fetchPharmacyData();
    } catch (err: any) {
      alert(err.message || 'Error dispatching prescription.');
    }
  };

  const handleOpenDispenseModal = (rx: Prescription) => {
    setDispenseTarget(rx);
    setVerifyName(false);
    setVerifyDrug(false);
    setVerifyRefills(false);
  };

  const handleDispenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispenseTarget || !verifyName || !verifyDrug || !verifyRefills || !lotNumber || !expirationDate || !pharmacistName) {
      alert('Please complete the verification checklist and fill out all pharmacist fields.');
      return;
    }
    setDispenseLoading(true);

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/prescriptions/${dispenseTarget.id}/dispense`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          lotNumber,
          expirationDate,
          pharmacistName,
        }),
      });
      if (!res.ok) throw new Error('Dispensation failed.');
      alert('Prescription successfully marked as DISPENSED. Inventory updated.');
      setDispenseTarget(null);
      fetchPharmacyData();
    } catch (err: any) {
      alert(err.message || 'Error dispensing prescription.');
    } finally {
      setDispenseLoading(false);
    }
  };

  const handleApproveRefill = async (rxId: string, index: number) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/prescriptions/${rxId}/renew/${index}/approve`, {
        method: 'PUT',
        headers,
      });
      if (!res.ok) throw new Error('Refill approval failed.');
      alert('Refill renewal approved. Refills allowed count has been incremented.');
      fetchPharmacyData();
    } catch (err: any) {
      alert(err.message || 'Error approving refill.');
    }
  };

  const partnerPharmacies = [
    { value: 'CVS Pharmacy', label: 'CVS Pharmacy (Downtown)' },
    { value: 'Walgreens Pharmacy', label: 'Walgreens (Medical District)' },
    { value: 'Rite Aid Pharmacy', label: 'Rite Aid (East)' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-4 gap-8">
      {/* 1. Main Dashboard List Column */}
      <div className="lg:col-span-3 flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Pharmacy & Dispensary</h1>
          <p className="text-sm text-slate-500">Dispatch clinical scripts to partner outlets, process dispensations, and authorize renewals.</p>
        </div>

        {error && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-4 text-xs font-semibold">
            💡 {error} (Ensure you are logged in as doctor or pharmacist first).
          </div>
        )}

        {loading ? (
          <div className="text-center py-10 text-slate-400 text-sm">Loading pharmacy logs...</div>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {prescriptions.map((rx) => {
              const hasPendingRenewal = Array.isArray(rx.renewals) && rx.renewals.some((r: any) => r.status === 'PENDING');
              const pendingRenewalIdx = Array.isArray(rx.renewals) ? rx.renewals.findIndex((r: any) => r.status === 'PENDING') : -1;

              return (
                <Card key={rx.id} className="flex flex-col gap-6 border border-slate-100 hover:shadow-sm transition-all">
                  {/* Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-150/40 pb-4 gap-4">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider font-mono">
                        RX-REF: {rx.id}
                      </span>
                      <span className="text-sm font-bold text-slate-900">
                        Patient: {rx.patient?.user?.firstName} {rx.patient?.user?.lastName} ({rx.patient?.medicalRecordNumber})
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
                      <span className="text-xs text-slate-400 font-semibold">
                        Date: {new Date(rx.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>

                  {/* Grid details */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Left Column (Items) */}
                    <div className="lg:col-span-2 flex flex-col gap-3 bg-slate-50/50 p-4 rounded-xl border border-slate-100/50">
                      <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">Prescribed Items</h4>
                      <ul className="space-y-3 divide-y divide-slate-200/40">
                        {rx.items.map((item) => (
                          <li key={item.id} className="pt-3 first:pt-0 flex justify-between text-xs">
                            <div className="flex flex-col">
                              <span className="font-bold text-slate-800">{item.drugName}</span>
                              <span className="text-slate-400 mt-0.5">{item.dosage} • {item.frequency} for {item.duration}</span>
                            </div>
                            <div className="text-slate-400 font-medium">
                              Refills Allowed: <span className="font-bold text-slate-800">{item.refillsAllowed}</span>
                            </div>
                          </li>
                        ))}
                      </ul>

                      {rx.status === 'DISPENSED' && rx.dispensationDetails && (
                        <div className="border-t border-slate-100 pt-3 mt-2 flex flex-col gap-1.5 text-[10px] text-slate-500">
                          <span className="font-bold text-slate-600">Verification details:</span>
                          <span>Lot Number: <strong className="text-slate-700">{rx.dispensationDetails.lotNumber}</strong> • Expiry: <strong className="text-slate-700">{rx.dispensationDetails.expirationDate}</strong></span>
                          <span>Dispensed by pharmacist: <strong className="text-slate-700">{rx.dispensationDetails.pharmacistName}</strong></span>
                        </div>
                      )}
                    </div>

                    {/* Right Column (Dispatch & Refills Actions) */}
                    <div className="flex flex-col gap-4">
                      {/* Dispatch Form */}
                      {!rx.pharmacyDispatch?.status ? (
                        <div className="flex flex-col gap-2">
                          <Select
                            label="Partner Outlets"
                            value={selectedPharmacy[rx.id] || ''}
                            onChange={(e) => setSelectedPharmacy({ ...selectedPharmacy, [rx.id]: e.target.value })}
                            options={partnerPharmacies}
                          />
                          <Button onClick={() => handleDispatch(rx.id)} className="w-full text-xs py-2">
                            Dispatch to Pharmacy
                          </Button>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-1.5 bg-indigo-50/40 border border-indigo-100 rounded-xl p-4 text-xs">
                          <span className="font-bold text-indigo-700 block">Pharmacy Dispatch Confirmed</span>
                          <span className="text-slate-500 mt-0.5">Outlet: {rx.pharmacyDispatch.pharmacyName}</span>
                          <span className="text-[10px] text-slate-400">Sent: {new Date(rx.pharmacyDispatch.dispatchedAt).toLocaleString()}</span>
                        </div>
                      )}

                      {/* Fulfill Dispensation Action */}
                      {rx.status !== 'DISPENSED' && rx.pharmacyDispatch?.status === 'DISPATCHED' && (
                        <Button onClick={() => handleOpenDispenseModal(rx)} className="w-full text-xs bg-slate-800 text-white hover:brightness-110">
                          Fulfill & Dispense (Checklist)
                        </Button>
                      )}

                      {/* Pending Refill Request Warning */}
                      {hasPendingRenewal && (
                        <div className="flex flex-col gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs mt-2">
                          <span className="font-bold text-amber-800">Pending Refill Request</span>
                          <p className="text-slate-500 leading-normal">Patient has requested 1 additional refill renewal for these medications.</p>
                          <button
                            onClick={() => handleApproveRefill(rx.id, pendingRenewalIdx)}
                            className="w-full py-2 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg text-center shadow-sm"
                          >
                            Authorize & Approve Refill
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}

            {prescriptions.length === 0 && !error && (
              <div className="text-center py-12 text-slate-400 text-sm">
                No prescriptions registered in dispensary.
              </div>
            )}
          </div>
        )}
      </div>

      {/* 2. Right Sidebar (Stock Monitor) */}
      <div className="lg:col-span-1">
        <Card className="flex flex-col gap-4 sticky top-24">
          <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center justify-between">
            Dispensary Stock
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Mock Link</span>
          </h3>

          <div className="flex flex-col gap-3 divide-y divide-slate-100">
            {inventory.map((item) => {
              const isLow = item.stockCount < item.lowStockThreshold;
              return (
                <div key={item.id} className="pt-3 first:pt-0 flex justify-between items-center text-xs">
                  <div className="flex flex-col gap-0.5 max-w-[70%]">
                    <span className="font-bold text-slate-800 leading-normal">{item.drugName}</span>
                    <span className="text-[10px] text-slate-400">Limit: {item.lowStockThreshold} units</span>
                  </div>
                  <span className={`font-mono font-bold px-2 py-0.5 rounded ${
                    isLow
                      ? 'bg-red-50 border border-red-200 text-red-600 animate-pulse'
                      : 'bg-slate-50 border border-slate-200 text-slate-700'
                  }`}>
                    {item.stockCount} Qty
                  </span>
                </div>
              );
            })}

            {inventory.length === 0 && (
              <span className="text-center text-xs text-slate-400 py-6">Stock list not fetched.</span>
            )}
          </div>
        </Card>
      </div>

      {/* Verification Checklist & Lot Logging Modal */}
      {dispenseTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm">
          <form onSubmit={handleDispenseSubmit} className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-100 p-6 flex flex-col gap-5">
            <div className="flex flex-col gap-1 border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">Medication Verification Desk</h3>
              <p className="text-xs text-slate-400">Verify credentials, log manufacturer Lot numbers, and sign-off on dispense.</p>
            </div>

            {/* Checklist */}
            <div className="flex flex-col gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100/50">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-1">Fulfillment Checklist</span>
              <label className="flex items-start gap-3 text-xs font-semibold cursor-pointer text-slate-700">
                <input
                  type="checkbox"
                  checked={verifyName}
                  onChange={() => setVerifyName(!verifyName)}
                  className="rounded border-slate-350 text-[var(--color-primary)] focus:ring-[var(--color-primary)] mt-0.5"
                />
                <span>I have verified the patient's identity matches the prescription card name: <strong className="text-slate-900">{dispenseTarget.patient?.user?.firstName} {dispenseTarget.patient?.user?.lastName}</strong>.</span>
              </label>

              <label className="flex items-start gap-3 text-xs font-semibold cursor-pointer text-slate-700">
                <input
                  type="checkbox"
                  checked={verifyDrug}
                  onChange={() => setVerifyDrug(!verifyDrug)}
                  className="rounded border-slate-350 text-[var(--color-primary)] focus:ring-[var(--color-primary)] mt-0.5"
                />
                <span>I have cross-checked drug names, dosages, frequencies, and durations match medication packages.</span>
              </label>

              <label className="flex items-start gap-3 text-xs font-semibold cursor-pointer text-slate-700">
                <input
                  type="checkbox"
                  checked={verifyRefills}
                  onChange={() => setVerifyRefills(!verifyRefills)}
                  className="rounded border-slate-350 text-[var(--color-primary)] focus:ring-[var(--color-primary)] mt-0.5"
                />
                <span>I have verified there are active refills remaining.</span>
              </label>
            </div>

            {/* Lot details */}
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Manufacturer Lot Number *"
                placeholder="LOT-2026-09"
                value={lotNumber}
                onChange={(e) => setLotNumber(e.target.value)}
                required
              />
              <Input
                label="Expiration Date *"
                type="date"
                value={expirationDate}
                onChange={(e) => setExpirationDate(e.target.value)}
                required
              />
            </div>
            <Input
              label="Dispensing Pharmacist Sign-Off *"
              placeholder="Pharmacist Sarah, RPh"
              value={pharmacistName}
              onChange={(e) => setPharmacistName(e.target.value)}
              required
            />

            <div className="border-t border-slate-100 pt-4 flex justify-end gap-3">
              <Button
                type="button"
                onClick={() => setDispenseTarget(null)}
                className="bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={!verifyName || !verifyDrug || !verifyRefills || dispenseLoading}
                className="bg-emerald-600 hover:bg-emerald-700 text-white disabled:bg-slate-200 disabled:text-slate-400"
              >
                {dispenseLoading ? 'Confirming Dispensation...' : 'Authorize & Dispense'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
