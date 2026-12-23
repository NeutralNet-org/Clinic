'use client';

import React, { useState, useEffect } from 'react';
import { getApiBaseUrl } from '../../../../lib/api';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Button, Card, Input, Select } from '@clinic/ui-shared';

interface Patient {
  id: string;
  medicalRecordNumber: string;
  bloodGroup: string | null;
  allergies: string[];
  chronicConditions: string[];
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  emergencyContactRelation: string | null;
  insuranceProvider: string | null;
  insurancePolicyNumber: string | null;
  familyHistory: any;
  vaccinationHistory: any;
  user: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string | null;
  } | null;
}

export default function PatientDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [activeTab, setActiveTab] = useState<'profile' | 'timeline' | 'documents' | 'trends'>('profile');
  const [patient, setPatient] = useState<Patient | null>(null);
  const [trends, setTrends] = useState<any[]>([]);
  const [trendsLoading, setTrendsLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Edit State
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<any>({});
  const [editLoading, setEditLoading] = useState(false);

  // Timeline States
  const [timeline, setTimeline] = useState<any>({
    appointments: [],
    consultations: [],
    prescriptions: [],
    labRequests: []
  });
  const [timelineLoading, setTimelineLoading] = useState(false);

  // Document States
  const [documents, setDocuments] = useState<any[]>([]);
  const [docLoading, setDocLoading] = useState(false);
  const [docForm, setDocForm] = useState({ title: '', fileUrl: '', fileType: 'CONSENT' });
  const [docSubmitting, setDocSubmitting] = useState(false);

  // Fetch Patient Details
  const fetchPatientDetails = () => {
    setLoading(true);
    setError(null);
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    fetch(`${getApiBaseUrl()}/api/patients/${id}`, { headers })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load patient record.');
        return res.json();
      })
      .then((data) => {
        setPatient(data);
        setEditForm({
          firstName: data.user?.firstName || '',
          lastName: data.user?.lastName || '',
          phone: data.user?.phone || '',
          bloodGroup: data.bloodGroup || '',
          allergies: data.allergies?.join(', ') || '',
          chronicConditions: data.chronicConditions?.join(', ') || '',
          emergencyContactName: data.emergencyContactName || '',
          emergencyContactPhone: data.emergencyContactPhone || '',
          emergencyContactRelation: data.emergencyContactRelation || '',
          insuranceProvider: data.insuranceProvider || '',
          insurancePolicyNumber: data.insurancePolicyNumber || '',
          familyHistory: Array.isArray(data.familyHistory) ? data.familyHistory.join(', ') : '',
          vaccinationHistory: Array.isArray(data.vaccinationHistory) ? data.vaccinationHistory.join(', ') : '',
        });
      })
      .catch((err) => {
        console.error(err);
        setError(err.message || 'Error loading patient record.');
      })
      .finally(() => {
        setLoading(false);
      });
  };

  // Fetch Timeline Data
  const fetchTimeline = () => {
    setTimelineLoading(true);
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    fetch(`${getApiBaseUrl()}/api/patients/${id}/timeline`, { headers })
      .then((res) => res.json())
      .then((data) => setTimeline(data))
      .catch((err) => console.error('Failed to load timeline:', err))
      .finally(() => setTimelineLoading(false));
  };

  // Fetch Documents
  const fetchDocs = () => {
    setDocLoading(true);
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    fetch(`${getApiBaseUrl()}/api/patients/${id}/documents`, { headers })
      .then((res) => res.json())
      .then((data) => setDocuments(data))
      .catch((err) => console.error('Failed to load docs:', err))
      .finally(() => setDocLoading(false));
  };

  useEffect(() => {
    fetchPatientDetails();
  }, [id]);

  const fetchTrends = () => {
    setTrendsLoading(true);
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    fetch(`${getApiBaseUrl()}/api/labs/patient/${id}/trends`, { headers })
      .then((res) => res.json())
      .then((data) => setTrends(data))
      .catch((err) => console.error('Failed to load trends:', err))
      .finally(() => setTrendsLoading(false));
  };

  useEffect(() => {
    if (activeTab === 'timeline') fetchTimeline();
    if (activeTab === 'documents') fetchDocs();
    if (activeTab === 'trends') fetchTrends();
  }, [activeTab]);

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditLoading(true);
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const payload = {
      ...editForm,
      allergies: editForm.allergies ? editForm.allergies.split(',').map((s: string) => s.trim()) : [],
      chronicConditions: editForm.chronicConditions ? editForm.chronicConditions.split(',').map((s: string) => s.trim()) : [],
      familyHistory: editForm.familyHistory ? editForm.familyHistory.split(',').map((s: string) => s.trim()) : [],
      vaccinationHistory: editForm.vaccinationHistory ? editForm.vaccinationHistory.split(',').map((s: string) => s.trim()) : [],
    };

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/patients/${id}`, {
        method: 'PUT',
        headers,
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error('Failed to update record.');
      setIsEditing(false);
      fetchPatientDetails();
    } catch (err: any) {
      alert(err.message || 'Error updating record.');
    } finally {
      setEditLoading(false);
    }
  };

  const handleDocSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDocSubmitting(true);
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/patients/${id}/documents`, {
        method: 'POST',
        headers,
        body: JSON.stringify(docForm),
      });
      if (!res.ok) throw new Error('Upload failed.');
      setDocForm({ title: '', fileUrl: '', fileType: 'CONSENT' });
      fetchDocs();
    } catch (err: any) {
      alert(err.message || 'Error uploading document.');
    } finally {
      setDocSubmitting(false);
    }
  };

  if (loading) {
    return <div className="text-center py-20 text-slate-500 text-sm">Loading patient file...</div>;
  }

  if (error || !patient) {
    return (
      <div className="mx-auto max-w-xl py-20 text-center flex flex-col gap-4">
        <div className="text-red-500 font-bold">Error loading record</div>
        <p className="text-slate-500 text-sm">{error || 'Record not found.'}</p>
        <Link href="/dashboard/patients" className="text-[var(--color-primary)] font-bold text-sm underline">
          Back to Registry
        </Link>
      </div>
    );
  }

  const patientInitials = `${patient.user?.firstName?.[0] || ''}${patient.user?.lastName?.[0] || ''}`;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 flex flex-col gap-8">
      {/* 1. Header Card (Demographics) */}
      <Card className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="h-16 w-16 rounded-full bg-[var(--color-primary)]/10 text-[var(--color-primary)] flex items-center justify-center font-bold text-xl uppercase">
            {patientInitials}
          </div>
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold text-slate-900">
              {patient.user?.firstName} {patient.user?.lastName}
            </h1>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span className="font-mono bg-slate-100 px-2 py-0.5 rounded font-semibold text-slate-600">
                {patient.medicalRecordNumber}
              </span>
              <span>•</span>
              <span>{patient.user?.email}</span>
              {patient.user?.phone && (
                <>
                  <span>•</span>
                  <span>{patient.user.phone}</span>
                </>
              )}
            </div>
          </div>
        </div>
        <div className="flex gap-3">
          <Link
            href="/dashboard/patients"
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 shadow-sm hover:bg-slate-50"
          >
            ← Back to Registry
          </Link>
          <Button onClick={() => setIsEditing(!isEditing)}>
            {isEditing ? 'Cancel Edit' : 'Edit Profile'}
          </Button>
        </div>
      </Card>

      {/* 2. Tabs Selector */}
      <div className="flex border-b border-slate-200 gap-6">
        {(['profile', 'timeline', 'documents', 'trends'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`pb-3 text-sm font-semibold capitalize border-b-2 transition-colors ${
              activeTab === tab
                ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                : 'border-transparent text-slate-400 hover:text-slate-600'
            }`}
          >
            {tab === 'profile'
              ? 'Medical Summary'
              : tab === 'timeline'
              ? 'Clinical Timeline'
              : tab === 'documents'
              ? 'Intake Files'
              : 'Diagnostic Trends'}
          </button>
        ))}
      </div>

      {/* 3. Tab Contents */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main profile form or view */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            {isEditing ? (
              <Card>
                <form onSubmit={handleEditSubmit} className="flex flex-col gap-4">
                  <h3 className="text-base font-bold text-slate-900 pb-2 border-b border-slate-100">
                    Edit Patient Record
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <Input
                      label="First Name"
                      value={editForm.firstName}
                      onChange={(e) => setEditForm({ ...editForm, firstName: e.target.value })}
                    />
                    <Input
                      label="Last Name"
                      value={editForm.lastName}
                      onChange={(e) => setEditForm({ ...editForm, lastName: e.target.value })}
                    />
                  </div>
                  <Input
                    label="Phone Number"
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  />
                  <div className="grid grid-cols-3 gap-4">
                    <Input
                      label="Blood Group"
                      value={editForm.bloodGroup}
                      onChange={(e) => setEditForm({ ...editForm, bloodGroup: e.target.value })}
                    />
                    <Input
                      label="Insurance Provider"
                      value={editForm.insuranceProvider}
                      onChange={(e) => setEditForm({ ...editForm, insuranceProvider: e.target.value })}
                    />
                    <Input
                      label="Policy Number"
                      value={editForm.insurancePolicyNumber}
                      onChange={(e) => setEditForm({ ...editForm, insurancePolicyNumber: e.target.value })}
                    />
                  </div>
                  <Input
                    label="Allergies (comma-separated)"
                    value={editForm.allergies}
                    onChange={(e) => setEditForm({ ...editForm, allergies: e.target.value })}
                  />
                  <Input
                    label="Chronic Conditions (comma-separated)"
                    value={editForm.chronicConditions}
                    onChange={(e) => setEditForm({ ...editForm, chronicConditions: e.target.value })}
                  />
                  <Input
                    label="Family History (comma-separated)"
                    value={editForm.familyHistory}
                    onChange={(e) => setEditForm({ ...editForm, familyHistory: e.target.value })}
                  />
                  <Input
                    label="Vaccination History (comma-separated)"
                    value={editForm.vaccinationHistory}
                    onChange={(e) => setEditForm({ ...editForm, vaccinationHistory: e.target.value })}
                  />
                  <div className="grid grid-cols-3 gap-4 border-t border-slate-100 pt-4 mt-2">
                    <Input
                      label="Emergency Contact Name"
                      value={editForm.emergencyContactName}
                      onChange={(e) => setEditForm({ ...editForm, emergencyContactName: e.target.value })}
                    />
                    <Input
                      label="Relation"
                      value={editForm.emergencyContactRelation}
                      onChange={(e) => setEditForm({ ...editForm, emergencyContactRelation: e.target.value })}
                    />
                    <Input
                      label="Contact Phone"
                      value={editForm.emergencyContactPhone}
                      onChange={(e) => setEditForm({ ...editForm, emergencyContactPhone: e.target.value })}
                    />
                  </div>
                  <Button type="submit" disabled={editLoading} className="mt-4">
                    {editLoading ? 'Saving...' : 'Save Profile Changes'}
                  </Button>
                </form>
              </Card>
            ) : (
              <div className="flex flex-col gap-6">
                {/* Clinical Notes Summary Card */}
                <Card className="flex flex-col gap-4">
                  <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
                    Active Allergies & Conditions
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="text-xs font-semibold uppercase text-slate-400 tracking-wider mb-2">
                        Allergies
                      </h4>
                      {patient.allergies?.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {patient.allergies.map((a, i) => (
                            <span key={i} className="text-xs bg-red-50 text-red-700 px-2.5 py-1 rounded-full border border-red-100">
                              {a}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-400 text-sm">No documented allergies.</span>
                      )}
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold uppercase text-slate-400 tracking-wider mb-2">
                        Chronic Conditions
                      </h4>
                      {patient.chronicConditions?.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {patient.chronicConditions.map((c, i) => (
                            <span key={i} className="text-xs bg-amber-50 text-amber-700 px-2.5 py-1 rounded-full border border-amber-100">
                              {c}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-slate-400 text-sm">No documented conditions.</span>
                      )}
                    </div>
                  </div>
                </Card>

                {/* History Lists */}
                <Card className="flex flex-col gap-4">
                  <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
                    Longitudinal History
                  </h2>
                  <div className="flex flex-col gap-6">
                    <div>
                      <h4 className="text-xs font-semibold uppercase text-slate-400 tracking-wider mb-2">
                        Family Medical History
                      </h4>
                      <p className="text-slate-600 text-sm leading-relaxed">
                        {Array.isArray(patient.familyHistory) && patient.familyHistory.length > 0
                          ? patient.familyHistory.join(', ')
                          : 'No family medical history registered.'}
                      </p>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold uppercase text-slate-400 tracking-wider mb-2">
                        Vaccinations & Immunizations
                      </h4>
                      <p className="text-slate-600 text-sm leading-relaxed">
                        {Array.isArray(patient.vaccinationHistory) && patient.vaccinationHistory.length > 0
                          ? patient.vaccinationHistory.join(', ')
                          : 'No immunization history registered.'}
                      </p>
                    </div>
                  </div>
                </Card>
              </div>
            )}
          </div>

          {/* Right Sidebar (Demographics & Insurance) */}
          <div className="flex flex-col gap-6">
            <Card className="flex flex-col gap-4">
              <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
                Insurance Details
              </h3>
              <div className="flex flex-col gap-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Provider</span>
                  <span className="font-semibold text-slate-800">
                    {patient.insuranceProvider || 'Self Pay'}
                  </span>
                </div>
                {patient.insurancePolicyNumber && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">Policy Number</span>
                    <span className="font-mono text-slate-800">{patient.insurancePolicyNumber}</span>
                  </div>
                )}
              </div>
            </Card>

            <Card className="flex flex-col gap-4">
              <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
                Emergency Contact
              </h3>
              {patient.emergencyContactName ? (
                <div className="flex flex-col gap-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Name</span>
                    <span className="font-semibold text-slate-800">{patient.emergencyContactName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Relation</span>
                    <span className="text-slate-600">{patient.emergencyContactRelation}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Phone</span>
                    <a href={`tel:${patient.emergencyContactPhone}`} className="text-[var(--color-primary)] font-bold">
                      {patient.emergencyContactPhone}
                    </a>
                  </div>
                </div>
              ) : (
                <span className="text-slate-400 text-sm">No emergency contact registered.</span>
              )}
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'timeline' && (
        <div className="max-w-3xl mx-auto w-full">
          {timelineLoading ? (
            <div className="text-center py-10 text-slate-400 text-sm">Loading care timeline...</div>
          ) : (
            <div className="flex flex-col gap-8 relative border-l-2 border-slate-100 pl-6 ml-4">
              {/* Combine and sort chronological elements */}
              {[
                ...timeline.appointments.map((a: any) => ({ ...a, type: 'APPT', date: new Date(a.startTime) })),
                ...timeline.consultations.map((c: any) => ({ ...c, type: 'CONSULT', date: new Date(c.createdAt) })),
                ...timeline.prescriptions.map((p: any) => ({ ...p, type: 'RX', date: new Date(p.createdAt) })),
                ...timeline.labRequests.map((l: any) => ({ ...l, type: 'LAB', date: new Date(l.createdAt) })),
              ]
                .sort((a, b) => b.date.getTime() - a.date.getTime())
                .map((item: any, idx: number) => (
                  <div key={idx} className="relative">
                    {/* Timeline Node Point */}
                    <span className="absolute -left-10 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-white border-2 border-[var(--color-primary)] text-xs text-[var(--color-primary)] font-bold">
                      {item.type[0]}
                    </span>
                    <div className="flex flex-col gap-1.5 bg-white border border-slate-100 rounded-xl p-5 shadow-sm">
                      <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
                        {item.date.toLocaleDateString()} at {item.date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900">
                        {item.type === 'APPT'
                          ? `Scheduled Appointment with Dr. ${item.doctor?.user?.lastName}`
                          : item.type === 'CONSULT'
                          ? `Clinical Consultation: ${item.diagnosis || 'General'}`
                          : item.type === 'RX'
                          ? `Prescription Authored: ${item.medications || 'Medicines'}`
                          : `Laboratory Diagnostics Ordered: ${item.testType}`}
                      </h4>
                      {item.notes && <p className="text-xs text-slate-500 leading-relaxed mt-1">{item.notes}</p>}
                      {item.clinicalNotes && <p className="text-xs text-slate-500 leading-relaxed mt-1">{item.clinicalNotes}</p>}
                      {item.instructions && <p className="text-xs text-slate-500 italic mt-0.5">Instructions: {item.instructions}</p>}
                    </div>
                  </div>
                ))}

              {timeline.appointments.length === 0 &&
                timeline.consultations.length === 0 &&
                timeline.prescriptions.length === 0 &&
                timeline.labRequests.length === 0 && (
                  <div className="text-center py-10 text-slate-400 text-sm">
                    No clinical interactions recorded in timeline registry yet.
                  </div>
                )}
            </div>
          )}
        </div>
      )}

      {activeTab === 'documents' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Document list */}
          <div className="lg:col-span-2 flex flex-col gap-4">
            <h3 className="text-base font-bold text-slate-900">Documents Library</h3>
            {docLoading ? (
              <div className="text-center py-10 text-slate-400 text-sm">Loading library files...</div>
            ) : (
              <div className="flex flex-col gap-3">
                {documents.map((doc) => (
                  <Card key={doc.id} className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs">
                        {doc.fileType[0]}
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm font-bold text-slate-800">{doc.title}</span>
                        <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">
                          Type: {doc.fileType} • Uploaded {new Date(doc.uploadedAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                    <a
                      href={doc.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-[var(--color-primary)] font-bold hover:underline"
                    >
                      Download File
                    </a>
                  </Card>
                ))}

                {documents.length === 0 && (
                  <div className="text-center py-10 text-slate-400 text-sm border-2 border-dashed border-slate-200 rounded-2xl">
                    No documents uploaded.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Upload Form */}
          <div>
            <Card className="flex flex-col gap-4">
              <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
                Upload New Document
              </h3>
              <form onSubmit={handleDocSubmit} className="flex flex-col gap-4">
                <Input
                  label="Document Title *"
                  value={docForm.title}
                  onChange={(e) => setDocForm({ ...docForm, title: e.target.value })}
                  placeholder="Consent Form Scanner"
                  required
                />
                <Input
                  label="File URL (Mock PDF Link) *"
                  value={docForm.fileUrl}
                  onChange={(e) => setDocForm({ ...docForm, fileUrl: e.target.value })}
                  placeholder="https://example.com/files/consent.pdf"
                  required
                />
                <Select
                  label="File Classification *"
                  value={docForm.fileType}
                  onChange={(e) => setDocForm({ ...docForm, fileType: e.target.value })}
                  options={[
                    { value: 'CONSENT', label: 'Consent Form' },
                    { value: 'INTAKE_FORM', label: 'Intake Questionnaire' },
                    { value: 'LAB_RESULT', label: 'Diagnostic Lab Scans' },
                    { value: 'OLD_REPORT', label: 'Prior Medical Record' },
                  ]}
                />
                <Button type="submit" disabled={docSubmitting} className="w-full mt-2">
                  {docSubmitting ? 'Uploading...' : 'Confirm Upload'}
                </Button>
              </form>
            </Card>
          </div>
        </div>
      )}

      {activeTab === 'trends' && (
        <div className="flex flex-col gap-6">
          <Card className="flex flex-col gap-6">
            <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
              Longitudinal Diagnostic Trends (Cholesterol / Hemoglobin / TSH)
            </h3>
            
            {trendsLoading ? (
              <div className="text-center py-10 text-slate-400 text-sm">Querying longitudinal history...</div>
            ) : trends.length === 0 ? (
              <div className="text-center py-10 text-slate-400 text-sm">
                No completed lab result parameters available to plot.
              </div>
            ) : (
              <div className="flex flex-col gap-8">
                {/* Visual SVG Line Chart */}
                <div className="bg-slate-50/50 p-6 rounded-2xl border border-slate-100 flex flex-col gap-4">
                  <span className="text-xs font-bold text-slate-700">Diagnostic progression plot:</span>
                  
                  <div className="relative w-full overflow-x-auto">
                    <svg className="w-full min-w-[600px] h-64 bg-white border border-slate-100 rounded-xl p-4" viewBox="0 0 600 240">
                      {/* Grid Lines */}
                      <line x1="50" y1="30" x2="550" y2="30" stroke="#f1f5f9" strokeWidth="1" />
                      <line x1="50" y1="80" x2="550" y2="80" stroke="#f1f5f9" strokeWidth="1" />
                      <line x1="50" y1="130" x2="550" y2="130" stroke="#f1f5f9" strokeWidth="1" />
                      <line x1="50" y1="180" x2="550" y2="180" stroke="#f1f5f9" strokeWidth="1" />
                      
                      {/* Render line points dynamically */}
                      {(() => {
                        const dataPoints: Array<{ x: number; y: number; val: number; date: string }> = [];
                        trends.forEach((t: any, idx: number) => {
                          const valKey = Object.keys(t.results)[0];
                          if (valKey && t.results[valKey] && typeof t.results[valKey].value === 'number') {
                            const numericVal = t.results[valKey].value;
                            // scale to fit viewBox
                            const x = 50 + (idx * (500 / Math.max(1, trends.length - 1)));
                            // let's assume bounds of 0 to 250
                            const y = 200 - (numericVal * (150 / 250));
                            dataPoints.push({ x, y, val: numericVal, date: t.date });
                          }
                        });

                        if (dataPoints.length === 0) return null;

                        const pathStr = dataPoints.map(p => `${p.x},${p.y}`).join(' ');

                        return (
                          <>
                            {/* Line path */}
                            {dataPoints.length > 1 && (
                              <polyline fill="none" stroke="var(--color-primary)" strokeWidth="3" points={pathStr} strokeLinecap="round" />
                            )}
                            
                            {/* Points and labels */}
                            {dataPoints.map((p, i) => (
                              <g key={i}>
                                <circle cx={p.x} cy={p.y} r="5" fill="var(--color-primary)" className="transition-all hover:r-7 cursor-pointer" />
                                <text x={p.x} y={p.y - 12} textAnchor="middle" className="text-[10px] font-bold fill-slate-800 font-mono">
                                  {p.val}
                                </text>
                                <text x={p.x} y="220" textAnchor="middle" className="text-[9px] fill-slate-400 font-semibold font-mono">
                                  {p.date}
                                </text>
                              </g>
                            ))}
                          </>
                        );
                      })()}
                    </svg>
                  </div>
                </div>

                {/* Progression Table */}
                <div className="flex flex-col gap-3">
                  <span className="text-xs font-bold text-slate-700">Chronological history registry:</span>
                  <table className="w-full text-left text-xs border-collapse border border-slate-100 rounded-xl overflow-hidden">
                    <thead>
                      <tr className="bg-slate-50 text-slate-400 font-semibold uppercase border-b border-slate-100">
                        <th className="p-3">Test Date</th>
                        <th className="p-3">Panel Name</th>
                        <th className="p-3">Diagnostic parameters</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {trends.map((t) => (
                        <tr key={t.id}>
                          <td className="p-3 font-semibold text-slate-600">{t.date}</td>
                          <td className="p-3 font-bold text-slate-800">{t.testName}</td>
                          <td className="p-3">
                            <div className="flex flex-wrap gap-2">
                              {Object.keys(t.results).map((k) => (
                                <span key={k} className="bg-slate-100/60 border border-slate-200/50 px-2 py-0.5 rounded font-mono text-[10px]">
                                  {k}: {t.results[k].value} {t.results[k].unit} (Ref: {t.results[k].range})
                                </span>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
