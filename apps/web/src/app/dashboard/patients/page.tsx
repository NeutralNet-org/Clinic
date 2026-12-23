'use client';

import React, { useState, useEffect } from 'react';
import { getApiBaseUrl } from '../../../lib/api';
import Link from 'next/link';
import { Button, Card, Input, Select } from '@clinic/ui-shared';

interface Patient {
  id: string;
  medicalRecordNumber: string;
  bloodGroup: string | null;
  user: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string | null;
  } | null;
}

export default function PatientsRegistryPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Registration Form Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [registerForm, setRegisterForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    bloodGroup: '',
    allergies: '',
    chronicConditions: '',
    insuranceProvider: '',
    insurancePolicyNumber: '',
  });
  const [registerLoading, setRegisterLoading] = useState(false);
  const [registerError, setRegisterError] = useState<string | null>(null);

  // Fetch function
  const fetchPatients = (queryText = '') => {
    setLoading(true);
    setError(null);
    
    // Read JWT token if stored or rely on HTTP-only cookies
    // For development convenience, we also check local storage for a token
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const url = `${getApiBaseUrl()}/api/patients${queryText ? `?q=${encodeURIComponent(queryText)}` : ''}`;

    fetch(url, { headers })
      .then((res) => {
        if (res.status === 401 || res.status === 403) {
          throw new Error('Authentication required. Please login first.');
        }
        if (!res.ok) throw new Error('Failed to fetch patient records.');
        return res.json();
      })
      .then((data) => {
        setPatients(data.data || []);
      })
      .catch((err) => {
        console.error(err);
        setError(err.message || 'Error connecting to server.');
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchPatients();
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchPatients(search);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegisterLoading(true);
    setRegisterError(null);

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    // Prepare payload
    const payload = {
      ...registerForm,
      allergies: registerForm.allergies ? registerForm.allergies.split(',').map(s => s.trim()) : [],
      chronicConditions: registerForm.chronicConditions ? registerForm.chronicConditions.split(',').map(s => s.trim()) : [],
    };

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/patients`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.message || 'Registration failed.');
      }

      setIsModalOpen(false);
      setRegisterForm({
        firstName: '',
        lastName: '',
        email: '',
        phone: '',
        bloodGroup: '',
        allergies: '',
        chronicConditions: '',
        insuranceProvider: '',
        insurancePolicyNumber: '',
      });
      fetchPatients(search); // Refresh list
    } catch (err: any) {
      setRegisterError(err.message || 'Failed to register patient.');
    } finally {
      setRegisterLoading(false);
    }
  };

  const handleRegisterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setRegisterForm(prev => ({ ...prev, [name]: value }));
  };

  const bloodGroupOptions = [
    { value: '', label: 'Select Blood Group' },
    { value: 'A+', label: 'A+' },
    { value: 'A-', label: 'A-' },
    { value: 'B+', label: 'B+' },
    { value: 'B-', label: 'B-' },
    { value: 'AB+', label: 'AB+' },
    { value: 'AB-', label: 'AB-' },
    { value: 'O+', label: 'O+' },
    { value: 'O-', label: 'O-' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 flex flex-col gap-8">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Patient Registry</h1>
          <p className="text-sm text-slate-500">Search, manage, and audit clinical patient demographic cards.</p>
        </div>
        <Button onClick={() => setIsModalOpen(true)}>
          + Register Patient
        </Button>
      </div>

      {/* Search Bar */}
      <Card>
        <form onSubmit={handleSearchSubmit} className="flex gap-3">
          <div className="flex-grow">
            <Input
              name="search"
              placeholder="Search by Patient Name, MRN, Email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={loading}>
            {loading ? 'Searching...' : 'Search'}
          </Button>
        </form>
      </Card>

      {/* Main Error */}
      {error && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-4 text-xs font-semibold">
          💡 {error} (Ensure you are logged in to the dashboard first).
        </div>
      )}

      {/* Patients List Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {patients.map((pat) => (
          <Card key={pat.id} className="flex flex-col justify-between hover:shadow-md transition-all">
            <div>
              <div className="flex justify-between items-start border-b border-slate-100 pb-3 mb-4">
                <span className="text-xs font-mono font-bold bg-slate-100 text-slate-600 rounded px-2 py-0.5">
                  {pat.medicalRecordNumber}
                </span>
                {pat.bloodGroup && (
                  <span className="text-[10px] font-bold bg-rose-50 text-rose-600 rounded px-1.5 py-0.5 border border-rose-100">
                    Type {pat.bloodGroup}
                  </span>
                )}
              </div>

              <h3 className="text-lg font-bold text-slate-900">
                {pat.user?.firstName || 'Unknown'} {pat.user?.lastName || 'Patient'}
              </h3>
              <p className="text-xs text-slate-400 mt-1">{pat.user?.email}</p>
              {pat.user?.phone && <p className="text-xs text-slate-500 mt-0.5">Phone: {pat.user.phone}</p>}
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 flex gap-3">
              <Link
                href={`/dashboard/patients/${pat.id}`}
                className="flex-grow text-center text-xs font-bold text-white bg-[var(--color-primary)] py-2 rounded-lg hover:brightness-110 transition-all"
              >
                Open Medical File
              </Link>
              <Link
                href={`/booking?doctorId=doc1-id`}
                className="text-center text-xs font-bold text-slate-600 bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg hover:bg-slate-100 transition-all"
              >
                Book Visit
              </Link>
            </div>
          </Card>
        ))}

        {!loading && patients.length === 0 && !error && (
          <div className="col-span-full text-center py-12 text-slate-400 text-sm">
            No patient files found. Search query returned 0 results.
          </div>
        )}
      </div>

      {/* Registration Modal Overlay */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm">
          <div className="w-full max-w-xl bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-100 max-h-[90vh] flex flex-col animate-in zoom-in-95">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <h2 className="text-xl font-bold text-slate-900">Register New Patient File</h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleRegisterSubmit} className="flex-1 overflow-y-auto p-6 flex flex-col gap-4">
              {registerError && (
                <div className="bg-red-50 border border-red-200 text-red-600 rounded-lg p-3 text-xs font-semibold">
                  {registerError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="First Name *"
                  name="firstName"
                  value={registerForm.firstName}
                  onChange={handleRegisterChange}
                  required
                />
                <Input
                  label="Last Name *"
                  name="lastName"
                  value={registerForm.lastName}
                  onChange={handleRegisterChange}
                  required
                />
              </div>

              <Input
                label="Email Address *"
                name="email"
                type="email"
                value={registerForm.email}
                onChange={handleRegisterChange}
                required
              />

              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Phone Number"
                  name="phone"
                  value={registerForm.phone}
                  onChange={handleRegisterChange}
                />
                <Select
                  label="Blood Group"
                  name="bloodGroup"
                  value={registerForm.bloodGroup}
                  onChange={handleRegisterChange}
                  options={bloodGroupOptions}
                />
              </div>

              <Input
                label="Allergies (comma-separated)"
                name="allergies"
                value={registerForm.allergies}
                onChange={handleRegisterChange}
                placeholder="Penicillin, Peanuts"
              />

              <Input
                label="Chronic Conditions (comma-separated)"
                name="chronicConditions"
                value={registerForm.chronicConditions}
                onChange={handleRegisterChange}
                placeholder="Asthma, Hypertension"
              />

              <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4">
                <Input
                  label="Insurance Provider"
                  name="insuranceProvider"
                  value={registerForm.insuranceProvider}
                  onChange={handleRegisterChange}
                  placeholder="Blue Cross"
                />
                <Input
                  label="Policy Number"
                  name="insurancePolicyNumber"
                  value={registerForm.insurancePolicyNumber}
                  onChange={handleRegisterChange}
                  placeholder="POL-12345"
                />
              </div>

              <div className="border-t border-slate-100 pt-6 mt-2 flex gap-4">
                <Button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-grow bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={registerLoading} className="flex-grow">
                  {registerLoading ? 'Registering...' : 'Confirm Registration'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
