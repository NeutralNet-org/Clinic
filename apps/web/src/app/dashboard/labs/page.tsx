'use client';

import React, { useState, useEffect } from 'react';
import { getApiBaseUrl } from '../../../lib/api';
import { Button, Card, Input } from '@clinic/ui-shared';

interface LabRequest {
  id: string;
  testName: string;
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED';
  notes: string | null;
  resultFileUrl: string | null;
  sampleStatus: string | null;
  reviewedAt: string | null;
  reviewedBy: string | null;
  createdAt: string;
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
  resultsData: any;
}

export default function LabsDashboardPage() {
  const [labs, setLabs] = useState<LabRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Results Entry Modal State
  const [activeLab, setActiveLab] = useState<LabRequest | null>(null);
  const [pdfUrl, setPdfUrl] = useState('');
  
  // Dynamic parameters based on panels
  const [params, setParams] = useState<Record<string, { value: string; range: string; unit: string }>>({});

  const fetchLabs = () => {
    setLoading(true);
    setError(null);
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    fetch(`${getApiBaseUrl()}/api/labs`, { headers })
      .then((res) => {
        if (!res.ok) throw new Error('Authentication required or failed to fetch lab requests.');
        return res.json();
      })
      .then((data) => setLabs(data))
      .catch((err) => {
        console.error(err);
        setError(err.message || 'Error loading lab registry.');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchLabs();
  }, []);

  const handleUpdateSample = async (labId: string, nextStatus: string) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = {
      'Content-Type': 'application/json',
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/labs/${labId}/sample`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ sampleStatus: nextStatus }),
      });
      if (!res.ok) throw new Error('Failed to update sample status.');
      fetchLabs();
    } catch (err: any) {
      alert(err.message || 'Error updating sample.');
    }
  };

  const handleOpenResults = (lab: LabRequest) => {
    setActiveLab(lab);
    setPdfUrl(lab.resultFileUrl || '');
    
    // Set default panels based on test name
    if (lab.testName.includes('Complete Blood Count')) {
      setParams({
        Hemoglobin: { value: '14.5', range: '13.5 - 17.5', unit: 'g/dL' },
        WBC: { value: '6.2', range: '4.5 - 11.0', unit: 'x10^3/uL' },
      });
    } else if (lab.testName.includes('Lipid Profile')) {
      setParams({
        Cholesterol: { value: '190', range: '< 200', unit: 'mg/dL' },
        Triglycerides: { value: '130', range: '< 150', unit: 'mg/dL' },
      });
    } else if (lab.testName.includes('Thyroid')) {
      setParams({
        TSH: { value: '2.4', range: '0.4 - 4.0', unit: 'mIU/L' },
      });
    } else {
      setParams({
        Result: { value: 'Normal', range: 'Normal', unit: '' },
      });
    }
  };

  const handleParamValueChange = (key: string, val: string) => {
    setParams((prev) => ({
      ...prev,
      [key]: { ...prev[key], value: val },
    }));
  };

  const handleSaveResults = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLab) return;

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = {
      'Content-Type': 'application/json',
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    // Map parameter values to numeric floats where applicable
    const resultsData: Record<string, any> = {};
    Object.keys(params).forEach((k) => {
      const numVal = parseFloat(params[k].value);
      resultsData[k] = {
        value: isNaN(numVal) ? params[k].value : numVal,
        range: params[k].range,
        unit: params[k].unit,
      };
    });

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/labs/${activeLab.id}/results`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          resultsData,
          resultFileUrl: pdfUrl || undefined,
        }),
      });
      if (!res.ok) throw new Error('Failed to enter results.');
      alert('Diagnostic results entered successfully.');
      setActiveLab(null);
      fetchLabs();
    } catch (err: any) {
      alert(err.message || 'Error entering results.');
    }
  };

  const handleReview = async (labId: string) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/labs/${labId}/review`, {
        method: 'PUT',
        headers,
      });
      if (!res.ok) throw new Error('Sign-off failed.');
      alert('Lab results signed off and authorized.');
      fetchLabs();
    } catch (err: any) {
      alert(err.message || 'Error reviewing lab results.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 flex flex-col gap-8">
      {/* Title */}
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Diagnostics & Laboratory Desk</h1>
        <p className="text-sm text-slate-500">Track sample collection pipelines, upload PDF reports, and log diagnostic values.</p>
      </div>

      {error && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-4 text-xs font-semibold">
          💡 {error} (Ensure you are logged in as receptionist, doctor, or lab technician first).
        </div>
      )}

      {loading ? (
        <div className="text-center py-10 text-slate-400 text-sm">Loading laboratory registry...</div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {labs.map((lab) => (
            <Card key={lab.id} className="flex flex-col justify-between gap-6 border border-slate-100 hover:shadow-sm transition-all">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-150/40 pb-4 gap-4">
                <div className="flex flex-col">
                  <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider font-mono">
                    ORDER-REF: {lab.id}
                  </span>
                  <span className="text-sm font-bold text-slate-900">
                    Patient: {lab.patient?.user?.firstName} {lab.patient?.user?.lastName} ({lab.patient?.medicalRecordNumber})
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                    lab.status === 'COMPLETED'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-slate-50 border-slate-200 text-slate-500'
                  }`}>
                    {lab.status}
                  </span>
                  <span className="text-xs text-slate-400 font-semibold">
                    Date: {new Date(lab.createdAt).toLocaleDateString()}
                  </span>
                </div>
              </div>

              {/* Grid content */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
                <div className="md:col-span-2 flex flex-col gap-3">
                  <div className="flex flex-col">
                    <span className="text-xs text-slate-400 font-semibold uppercase">Diagnostic Panel</span>
                    <span className="text-base font-bold text-slate-800">{lab.testName}</span>
                  </div>
                  
                  {lab.notes && (
                    <div className="text-xs text-slate-400 italic bg-slate-50 p-2.5 rounded border border-slate-100">
                      Doctor Intake notes: "{lab.notes}"
                    </div>
                  )}

                  {lab.status === 'COMPLETED' && lab.resultsData && (
                    <div className="mt-2 flex flex-col gap-2">
                      <span className="text-xs font-bold text-slate-700">Lab Results logged:</span>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {Object.keys(lab.resultsData).map((k) => (
                          <div key={k} className="bg-slate-50/50 p-3 rounded-lg border border-slate-100 text-xs flex justify-between">
                            <span className="font-bold text-slate-800">{k}</span>
                            <span className="font-mono text-slate-500">
                              {lab.resultsData[k].value} {lab.resultsData[k].unit} (Ref: {lab.resultsData[k].range})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Tracking Action Section */}
                <div className="flex flex-col gap-4 bg-slate-50/50 p-4 rounded-xl border border-slate-150/40">
                  <div className="flex justify-between text-xs font-semibold">
                    <span className="text-slate-400">Specimen Status:</span>
                    <span className="text-[var(--color-primary)] font-bold">{lab.sampleStatus || 'PENDING'}</span>
                  </div>

                  <div className="flex flex-col gap-2">
                    {lab.sampleStatus === 'PENDING' && (
                      <Button onClick={() => handleUpdateSample(lab.id, 'COLLECTED')} className="w-full text-xs py-2">
                        Mark Sample Collected
                      </Button>
                    )}
                    {lab.sampleStatus === 'COLLECTED' && (
                      <Button onClick={() => handleUpdateSample(lab.id, 'PROCESSING')} className="w-full text-xs bg-slate-800 text-white py-2 hover:brightness-110">
                        Send to Lab (Processing)
                      </Button>
                    )}
                    {lab.sampleStatus === 'PROCESSING' && (
                      <Button onClick={() => handleOpenResults(lab)} className="w-full text-xs py-2">
                        Enter Lab Results
                      </Button>
                    )}
                    
                    {lab.status === 'COMPLETED' && !lab.reviewedAt && (
                      <Button onClick={() => handleReview(lab.id)} className="w-full text-xs py-2 bg-amber-600 hover:bg-amber-700 text-white">
                        Doctor Sign-off (Review)
                      </Button>
                    )}
                    {lab.reviewedAt && (
                      <div className="text-center text-[10px] text-emerald-600 font-bold bg-emerald-50 py-1.5 rounded border border-emerald-250">
                        ✓ Doctor Signed-off on {new Date(lab.reviewedAt).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          ))}

          {labs.length === 0 && !error && (
            <div className="text-center py-12 text-slate-400 text-sm">
              No diagnostic laboratory orders registered.
            </div>
          )}
        </div>
      )}

      {/* Results Entry Modal */}
      {activeLab && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm">
          <form onSubmit={handleSaveResults} className="w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-100 p-6 flex flex-col gap-5">
            <div className="flex flex-col gap-1 border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-slate-900">Enter Results: {activeLab.testName}</h3>
              <p className="text-xs text-slate-400">Log specimen parameter values, normal reference bounds, and attachment links.</p>
            </div>

            <div className="flex flex-col gap-4">
              <Input
                label="PDF Report Link (Optional)"
                placeholder="https://example.com/reports/cbc_blood.pdf"
                value={pdfUrl}
                onChange={(e) => setPdfUrl(e.target.value)}
              />

              <div className="border-t border-slate-100 pt-4 flex flex-col gap-3">
                <span className="text-xs font-bold text-slate-800">Panel Measurements</span>
                <div className="flex flex-col gap-3">
                  {Object.keys(params).map((k) => (
                    <div key={k} className="grid grid-cols-3 gap-3 items-center">
                      <span className="text-xs font-semibold text-slate-600">{k}</span>
                      <Input
                        placeholder="Value"
                        value={params[k].value}
                        onChange={(e) => handleParamValueChange(k, e.target.value)}
                      />
                      <span className="text-[10px] text-slate-400 font-medium">
                        Unit: {params[k].unit} (Ref: {params[k].range})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4 flex justify-end gap-3">
              <Button
                type="button"
                onClick={() => setActiveLab(null)}
                className="bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </Button>
              <Button type="submit">
                Submit & Finalize Order
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
