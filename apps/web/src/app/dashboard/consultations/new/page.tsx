'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { getApiBaseUrl } from '../../../../lib/api';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button, Card, Input, Select } from '@clinic/ui-shared';

interface Patient {
  id: string;
  medicalRecordNumber: string;
  bloodGroup: string | null;
  allergies: string[];
  chronicConditions: string[];
  user: {
    firstName: string;
    lastName: string;
  } | null;
}

interface Icd10Code {
  code: string;
  description: string;
}

interface Drug {
  name: string;
  class: string;
}

function ConsultationForm() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const appointmentId = searchParams.get('appointmentId') || '';
  const patientId = searchParams.get('patientId') || '';

  const [patient, setPatient] = useState<Patient | null>(null);
  const [icdCodes, setIcdCodes] = useState<Icd10Code[]>([]);
  const [drugs, setDrugs] = useState<Drug[]>([]);
  const [loading, setLoading] = useState(true);

  // Form State
  const [symptoms, setSymptoms] = useState('');
  const [bp, setBp] = useState('');
  const [hr, setHr] = useState('');
  const [temp, setTemp] = useState('');
  const [weight, setWeight] = useState('');
  const [height, setHeight] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [treatmentPlan, setTreatmentPlan] = useState('');
  const [referralNotes, setReferralNotes] = useState('');

  // Prescription items state
  const [prescriptions, setPrescriptions] = useState<Array<{
    drugName: string;
    dosage: string;
    frequency: string;
    duration: string;
    instructions: string;
    refillsAllowed: number;
  }>>([]);

  // Lab requests state
  const [labRequests, setLabRequests] = useState<Array<{ testName: string; notes: string }>>([]);

  const [submitLoading, setSubmitLoading] = useState(false);

  useEffect(() => {
    if (!patientId) return;

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    // 1. Fetch Patient
    fetch(`${getApiBaseUrl()}/api/patients/${patientId}`, { headers })
      .then((res) => res.json())
      .then((data) => setPatient(data))
      .catch((err) => console.error('Error fetching patient:', err));

    // 2. Fetch ICD10
    fetch(`${getApiBaseUrl()}/api/consultations/icd10`, { headers })
      .then((res) => res.json())
      .then((data) => {
        setIcdCodes(data);
        if (data.length > 0) setDiagnosis(`${data[0].code} - ${data[0].description}`);
      })
      .catch((err) => console.error('Error fetching ICD15:', err));

    // 3. Fetch Drugs
    fetch(`${getApiBaseUrl()}/api/consultations/drugs`, { headers })
      .then((res) => res.json())
      .then((data) => setDrugs(data))
      .catch((err) => console.error('Error fetching drugs:', err))
      .finally(() => setLoading(false));
  }, [patientId]);

  const handleAddRxItem = () => {
    setPrescriptions((prev) => [
      ...prev,
      {
        drugName: drugs[0]?.name || '',
        dosage: '500mg',
        frequency: 'Once daily',
        duration: '7 days',
        instructions: 'Take after food',
        refillsAllowed: 0,
      },
    ]);
  };

  const handleRemoveRxItem = (index: number) => {
    setPrescriptions((prev) => prev.filter((_, i) => i !== index));
  };

  const handleRxItemChange = (index: number, field: string, value: any) => {
    setPrescriptions((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleAddLabItem = (testName: string) => {
    // Check if already selected
    if (labRequests.some((l) => l.testName === testName)) {
      setLabRequests((prev) => prev.filter((l) => l.testName !== testName));
    } else {
      setLabRequests((prev) => [...prev, { testName, notes: '' }]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appointmentId || !patientId || !symptoms || !diagnosis) {
      alert('Please complete Subjective symptoms, Objective vitals, and Assessment Diagnosis.');
      return;
    }
    setSubmitLoading(true);

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = {
      'Content-Type': 'application/json',
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const payload = {
      appointmentId,
      patientId,
      symptoms,
      vitals: {
        bp: bp || undefined,
        hr: hr ? parseInt(hr, 10) : undefined,
        temp: temp ? parseFloat(temp) : undefined,
        weight: weight ? parseFloat(weight) : undefined,
        height: height ? parseFloat(height) : undefined,
      },
      diagnosis,
      clinicalNotes: clinicalNotes || 'Recorded SOAP Consultation.',
      treatmentPlan: treatmentPlan || undefined,
      referralNotes: referralNotes || undefined,
      prescriptions: prescriptions.length > 0 ? prescriptions : undefined,
      labRequests: labRequests.length > 0 ? labRequests : undefined,
    };

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/consultations`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error('Failed to record consultation.');
      router.push('/dashboard/calendar');
    } catch (err: any) {
      alert(err.message || 'Error recording consultation.');
    } finally {
      setSubmitLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-20 text-slate-500 text-sm">Initializing doctor workspace...</div>;
  }

  const patientName = patient ? `${patient.user?.firstName} ${patient.user?.lastName}` : 'Intake Patient';

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* 1. Left Form Column (SOAP) */}
      <div className="lg:col-span-2 flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Practitioner Workspace</h1>
          <p className="text-sm text-slate-500">Record a structured SOAP medical note and e-prescribe medications.</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          {/* S - Subjective */}
          <Card className="flex flex-col gap-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <span className="h-6 w-6 rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)] flex items-center justify-center font-bold text-xs">S</span>
              Subjective (Symptoms)
            </h2>
            <div className="w-full flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                Patient Presentation & Symptoms *
              </label>
              <textarea
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                placeholder="Patient presents with persistent cough and mild congestion..."
                rows={4}
                required
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg outline-none focus:border-[var(--color-primary)]"
              />
            </div>
          </Card>

          {/* O - Objective */}
          <Card className="flex flex-col gap-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <span className="h-6 w-6 rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)] flex items-center justify-center font-bold text-xs">O</span>
              Objective (Vitals Logging)
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
              <Input label="BP (mmHg)" placeholder="120/80" value={bp} onChange={(e) => setBp(e.target.value)} />
              <Input label="HR (bpm)" placeholder="72" type="number" value={hr} onChange={(e) => setHr(e.target.value)} />
              <Input label="Temp (°C)" placeholder="36.8" type="number" step="0.1" value={temp} onChange={(e) => setTemp(e.target.value)} />
              <Input label="Weight (kg)" placeholder="70" type="number" value={weight} onChange={(e) => setWeight(e.target.value)} />
              <Input label="Height (cm)" placeholder="175" type="number" value={height} onChange={(e) => setHeight(e.target.value)} />
            </div>
          </Card>

          {/* A - Assessment */}
          <Card className="flex flex-col gap-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <span className="h-6 w-6 rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)] flex items-center justify-center font-bold text-xs">A</span>
              Assessment (Diagnosis)
            </h2>
            <Select
              label="Primary ICD-10 Code & Diagnostic Classification *"
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              options={icdCodes.map((c) => ({
                value: `${c.code} - ${c.description}`,
                label: `[${c.code}] ${c.description}`,
              }))}
            />
            <Input
              label="Practitioner Clinical Assessment Notes"
              placeholder="Clinical impression and general health notes..."
              value={clinicalNotes}
              onChange={(e) => setClinicalNotes(e.target.value)}
            />
          </Card>

          {/* P - Plan */}
          <Card className="flex flex-col gap-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3 flex items-center gap-2">
              <span className="h-6 w-6 rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)] flex items-center justify-center font-bold text-xs">P</span>
              Plan (Treatment, Referrals & Orders)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  Treatment / Care Plan
                </label>
                <textarea
                  value={treatmentPlan}
                  onChange={(e) => setTreatmentPlan(e.target.value)}
                  placeholder="Increase fluid intake, bed rest..."
                  rows={3}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg outline-none focus:border-[var(--color-primary)]"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  Referral Letters / Notes
                </label>
                <textarea
                  value={referralNotes}
                  onChange={(e) => setReferralNotes(e.target.value)}
                  placeholder="Referral to cardiology for diagnostic scan..."
                  rows={3}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg outline-none focus:border-[var(--color-primary)]"
                />
              </div>
            </div>

            {/* E-Prescriptions */}
            <div className="border-t border-slate-100 pt-6 mt-2 flex flex-col gap-4">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-bold text-slate-800">Electronic Prescribing (Rx)</h3>
                <button
                  type="button"
                  onClick={handleAddRxItem}
                  className="text-xs font-bold text-[var(--color-primary)] hover:underline"
                >
                  + Add Medication
                </button>
              </div>

              {prescriptions.map((rx, idx) => (
                <div key={idx} className="grid grid-cols-2 sm:grid-cols-6 gap-3 items-end bg-slate-50/50 p-4 border border-slate-100 rounded-xl">
                  <div className="col-span-2">
                    <Select
                      label="Medication"
                      value={rx.drugName}
                      onChange={(e) => handleRxItemChange(idx, 'drugName', e.target.value)}
                      options={drugs.map((d) => ({ value: d.name, label: d.name }))}
                    />
                  </div>
                  <Input
                    label="Dose"
                    value={rx.dosage}
                    onChange={(e) => handleRxItemChange(idx, 'dosage', e.target.value)}
                  />
                  <Select
                    label="Freq"
                    value={rx.frequency}
                    onChange={(e) => handleRxItemChange(idx, 'frequency', e.target.value)}
                    options={[
                      { value: 'Once daily', label: '1x Daily' },
                      { value: 'Twice daily', label: '2x Daily' },
                      { value: 'Three times daily', label: '3x Daily' },
                      { value: 'Every 8 hours', label: 'q8h' },
                    ]}
                  />
                  <Input
                    label="Days"
                    value={rx.duration}
                    onChange={(e) => handleRxItemChange(idx, 'duration', e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveRxItem(idx)}
                    className="text-xs text-red-500 font-bold hover:underline mb-3 text-center"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            {/* Diagnostic Lab Orders */}
            <div className="border-t border-slate-100 pt-6 mt-2 flex flex-col gap-3">
              <h3 className="text-sm font-bold text-slate-800">Diagnostic Laboratory Orders</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {['Complete Blood Count (CBC)', 'Lipid Profile Panel', 'Thyroid Panel (TSH)'].map((lab) => {
                  const isChecked = labRequests.some((l) => l.testName === lab);
                  return (
                    <label key={lab} className="flex items-center gap-3 bg-slate-50/40 p-3 rounded-lg border border-slate-200/50 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleAddLabItem(lab)}
                        className="rounded border-slate-350 text-[var(--color-primary)] focus:ring-[var(--color-primary)]"
                      />
                      <span>{lab}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </Card>

          <Button type="submit" disabled={submitLoading} className="w-full h-12 text-sm font-bold shadow-md">
            {submitLoading ? 'Recording Consultation...' : 'Submit & Check-Out Patient'}
          </Button>
        </form>
      </div>

      {/* 2. Right Demographics Card */}
      <div>
        <Card className="flex flex-col gap-4 sticky top-24">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-2">
            <div className="h-10 w-10 rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)] flex items-center justify-center font-bold text-sm uppercase">
              {patientName?.[0] || 'P'}
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-slate-900">{patientName}</span>
              <span className="text-[10px] font-mono text-slate-400">{patient?.medicalRecordNumber}</span>
            </div>
          </div>

          <div className="flex flex-col gap-4 text-xs">
            <div>
              <span className="text-slate-400 font-semibold uppercase block mb-1">Documented Allergies</span>
              {patient?.allergies && patient.allergies.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {patient.allergies.map((a, i) => (
                    <span key={i} className="bg-red-50 text-red-700 px-2 py-0.5 rounded border border-red-100">
                      {a}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-slate-500">None documented.</span>
              )}
            </div>

            <div>
              <span className="text-slate-400 font-semibold uppercase block mb-1">Chronic Conditions</span>
              {patient?.chronicConditions && patient.chronicConditions.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {patient.chronicConditions.map((c, i) => (
                    <span key={i} className="bg-amber-50 text-amber-700 px-2 py-0.5 rounded border border-amber-100">
                      {c}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-slate-500">None documented.</span>
              )}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

export default function NewConsultationPage() {
  return (
    <Suspense fallback={<div className="text-center py-20 text-slate-500 text-sm">Loading workspace parameters...</div>}>
      <ConsultationForm />
    </Suspense>
  );
}
