'use client';

import React, { useState, useEffect } from 'react';
import { Button, Card, Input, Select } from '@clinic/ui-shared';
import { getApiBaseUrl } from '../../lib/api';

interface Doctor {
  id: string;
  user: {
    firstName: string;
    lastName: string;
  };
  specialization: string;
  consultationFee: number;
}

export default function BookingPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    doctorId: '',
    startTime: '',
  });

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${getApiBaseUrl()}/api/public/doctors`)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to load doctors list');
        return res.json();
      })
      .then((data) => {
        setDoctors(data);
        if (data.length > 0) {
          setFormData((prev) => ({ ...prev, doctorId: data[0].id }));
        }
      })
      .catch((err) => {
        console.error(err);
        setError('Failed to fetch clinic staff. Please try again later.');
      });
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    if (!formData.firstName || !formData.lastName || !formData.email || !formData.phone || !formData.doctorId || !formData.startTime) {
      setError('Please fill in all required fields.');
      setLoading(false);
      return;
    }

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/public/book`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.message || 'Booking failed.');
      }

      setSuccess(result);
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  const doctorOptions = doctors.map((doc) => ({
    value: doc.id,
    label: `Dr. ${doc.user.firstName} ${doc.user.lastName} (${doc.specialization}) - $${Number(doc.consultationFee).toFixed(2)}`,
  }));

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8 flex flex-col gap-8">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Online Appointment Booking
        </h1>
        <p className="text-slate-500 text-sm">
          Please fill out the form below. Our team will review your booking and confirm via email/phone.
        </p>
      </div>

      <Card>
        {success ? (
          <div className="flex flex-col gap-6 text-center py-6 items-center">
            <div className="h-16 w-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center font-bold text-2xl">
              ✓
            </div>
            <div className="flex flex-col gap-2">
              <h2 className="text-xl font-bold text-slate-900">Appointment Requested!</h2>
              <p className="text-slate-500 text-sm leading-relaxed max-w-sm">
                Your request has been registered and is currently **PENDING** confirmation.
              </p>
            </div>

            <div className="w-full bg-slate-50 rounded-xl p-4 border border-slate-100 flex flex-col gap-3 text-left text-sm">
              <div className="flex justify-between border-b border-slate-200/60 pb-2">
                <span className="text-slate-500">Medical Record Number (MRN)</span>
                <span className="font-bold text-slate-800 font-mono">{success.mrn}</span>
              </div>
              <div className="flex justify-between border-b border-slate-200/60 pb-2">
                <span className="text-slate-500">Appointment Reference ID</span>
                <span className="font-mono text-slate-600">{success.appointmentId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Current Status</span>
                <span className="font-bold text-amber-600">{success.status}</span>
              </div>
            </div>

            <Button onClick={() => setSuccess(null)} className="mt-2 w-full">
              Book Another Appointment
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-xs font-semibold text-red-600">
                {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <Input
                label="First Name *"
                name="firstName"
                value={formData.firstName}
                onChange={handleChange}
                placeholder="John"
                disabled={loading}
              />
              <Input
                label="Last Name *"
                name="lastName"
                value={formData.lastName}
                onChange={handleChange}
                placeholder="Doe"
                disabled={loading}
              />
            </div>

            <Input
              label="Email Address *"
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="john.doe@example.com"
              disabled={loading}
            />

            <Input
              label="Phone Number *"
              name="phone"
              type="tel"
              value={formData.phone}
              onChange={handleChange}
              placeholder="(555) 000-0000"
              disabled={loading}
            />

            <Select
              label="Select Doctor & Specialization *"
              name="doctorId"
              value={formData.doctorId}
              onChange={handleChange}
              options={doctorOptions}
              disabled={loading || doctors.length === 0}
            />

            <div className="w-full flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                Appointment Date & Time *
              </label>
              <input
                type="datetime-local"
                name="startTime"
                value={formData.startTime}
                onChange={handleChange}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10"
                disabled={loading}
              />
            </div>

            <Button type="submit" disabled={loading} className="w-full mt-4">
              {loading ? 'Submitting Request...' : 'Confirm Request'}
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
