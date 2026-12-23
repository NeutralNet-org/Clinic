'use client';

import React, { useState, useEffect } from 'react';
import { getApiBaseUrl } from '../../../lib/api';
import { Button, Card, Input, Select } from '@clinic/ui-shared';

interface Appointment {
  id: string;
  startTime: string;
  endTime: string;
  status: 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW';
  notes: string | null;
  patient: {
    id: string;
    medicalRecordNumber: string;
    user: {
      firstName: string;
      lastName: string;
      email: string;
      phone: string | null;
    };
  };
}

interface Doctor {
  id: string;
  user: {
    firstName: string;
    lastName: string;
  };
  specialization: string;
}

interface Patient {
  id: string;
  medicalRecordNumber: string;
  user: {
    firstName: string;
    lastName: string;
  } | null;
}

export default function CalendarPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [selectedDate, setSelectedDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });
  
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Booking Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedSlotTime, setSelectedSlotTime] = useState('');
  const [bookingForm, setBookingForm] = useState({
    patientId: '',
    notes: '',
  });
  const [bookingLoading, setBookingLoading] = useState(false);

  // Fetch doctors and patients on load
  useEffect(() => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    // Fetch doctors
    fetch(`${getApiBaseUrl()}/api/public/doctors`)
      .then((res) => res.json())
      .then((data) => {
        setDoctors(data);
        if (data.length > 0) setSelectedDoctorId(data[0].id);
      })
      .catch((err) => console.error('Failed to load doctors:', err));

    // Fetch patients for booking dropdown
    fetch(`${getApiBaseUrl()}/api/patients`, { headers })
      .then((res) => res.json())
      .then((data) => {
        setPatients(data.data || []);
        if (data.data && data.data.length > 0) {
          setBookingForm((prev) => ({ ...prev, patientId: data.data[0].id }));
        }
      })
      .catch((err) => console.error('Failed to load patients:', err));
  }, []);

  // Fetch appointments when doctor or date changes
  const fetchAppointments = () => {
    if (!selectedDoctorId || !selectedDate) return;
    setLoading(true);
    setError(null);

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const url = `${getApiBaseUrl()}/api/appointments?doctorId=${selectedDoctorId}&date=${selectedDate}`;

    fetch(url, { headers })
      .then((res) => {
        if (!res.ok) throw new Error('Authentication required or failed to fetch calendar.');
        return res.json();
      })
      .then((data) => {
        setAppointments(data);
      })
      .catch((err) => {
        console.error(err);
        setError(err.message || 'Error loading appointments.');
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchAppointments();
  }, [selectedDoctorId, selectedDate]);

  // Update appointment status (Check-In, Check-Out, Cancel)
  const handleStatusUpdate = async (apptId: string, newStatus: string) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = {
      'Content-Type': 'application/json',
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/appointments/${apptId}/status`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error('Status transition failed.');
      fetchAppointments();
    } catch (err: any) {
      alert(err.message || 'Error updating status.');
    }
  };

  const handleOpenBooking = (time: string) => {
    setSelectedSlotTime(time);
    setIsModalOpen(true);
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingForm.patientId || !selectedSlotTime) return;
    setBookingLoading(true);

    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: any = {
      'Content-Type': 'application/json',
    };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    // Combine date and time
    const startDateTime = new Date(`${selectedDate}T${selectedSlotTime}:00Z`);

    try {
      const res = await fetch(`${getApiBaseUrl()}/api/appointments`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          patientId: bookingForm.patientId,
          doctorId: selectedDoctorId,
          startTime: startDateTime.toISOString(),
          notes: bookingForm.notes,
        }),
      });

      const result = await res.json();
      if (!res.ok) throw new Error(result.message || 'Booking failed.');

      setIsModalOpen(false);
      setBookingForm((prev) => ({ ...prev, notes: '' }));
      fetchAppointments();
    } catch (err: any) {
      alert(err.message || 'Error booking appointment.');
    } finally {
      setBookingLoading(false);
    }
  };

  // Generate slots for daily view (9:00 AM to 5:00 PM)
  const timeSlots = [];
  for (let h = 8; h < 18; h++) {
    timeSlots.push(`${h.toString().padStart(2, '0')}:00`);
    timeSlots.push(`${h.toString().padStart(2, '0')}:30`);
  }

  const doctorOptions = doctors.map((doc) => ({
    value: doc.id,
    label: `Dr. ${doc.user.firstName} ${doc.user.lastName} (${doc.specialization})`,
  }));

  const patientOptions = patients.map((pat) => ({
    value: pat.id,
    label: `${pat.user?.firstName} ${pat.user?.lastName} (${pat.medicalRecordNumber})`,
  }));

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 flex flex-col gap-8">
      {/* Title */}
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Clinic Calendar</h1>
        <p className="text-sm text-slate-500">Manage daily schedules, patient arrival check-ins, and consultation slots.</p>
      </div>

      {/* Select Controls */}
      <Card className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Select
          label="Filter by Medical Practitioner"
          value={selectedDoctorId}
          onChange={(e) => setSelectedDoctorId(e.target.value)}
          options={doctorOptions}
          disabled={doctors.length === 0}
        />
        <div className="w-full flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
            Select Calendar Date
          </label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg outline-none focus:border-[var(--color-primary)]"
          />
        </div>
      </Card>

      {/* Main Error */}
      {error && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl p-4 text-xs font-semibold">
          💡 {error} (Ensure you are logged in as receptionist or doctor first).
        </div>
      )}

      {/* Daily Slots Grid */}
      <Card className="flex flex-col gap-4">
        <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
          Schedule Agenda • {new Date(selectedDate).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </h3>

        {loading ? (
          <div className="text-center py-10 text-slate-400 text-sm">Loading daily agenda...</div>
        ) : (
          <div className="flex flex-col gap-4 divide-y divide-slate-100/60">
            {timeSlots.map((slot) => {
              // Find matching appointment for this slot
              const appt = appointments.find((a) => {
                const date = new Date(a.startTime);
                const hr = date.getUTCHours().toString().padStart(2, '0');
                const min = date.getUTCMinutes().toString().padStart(2, '0');
                return `${hr}:${min}` === slot;
              });

              return (
                <div key={slot} className="flex flex-col sm:flex-row sm:items-center gap-4 pt-4 first:pt-0">
                  {/* Slot Time */}
                  <div className="w-20 text-sm font-bold text-slate-400 font-mono">
                    {slot}
                  </div>

                  {/* Slot Content */}
                  <div className="flex-grow">
                    {appt ? (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between border border-slate-100 bg-slate-50/50 rounded-xl p-4 gap-4">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-3">
                            <span className="text-sm font-bold text-slate-900">
                              Patient: {appt.patient?.user?.firstName} {appt.patient?.user?.lastName}
                            </span>
                            <span className="text-[10px] font-mono bg-slate-200/60 text-slate-600 rounded px-1.5 py-0.5">
                              {appt.patient?.medicalRecordNumber}
                            </span>
                          </div>
                          {appt.notes && <p className="text-xs text-slate-400">Intake Notes: {appt.notes}</p>}
                        </div>

                        {/* Status controls */}
                        <div className="flex items-center gap-3">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                            appt.status === 'PENDING'
                              ? 'bg-amber-50 border-amber-200 text-amber-700'
                              : appt.status === 'CONFIRMED'
                              ? 'bg-blue-50 border-blue-200 text-blue-700'
                              : appt.status === 'COMPLETED'
                              ? 'bg-slate-50 border-slate-200 text-slate-500'
                              : 'bg-red-50 border-red-200 text-red-700'
                          }`}>
                            {appt.status}
                          </span>

                          <div className="flex gap-1.5">
                            {appt.status === 'PENDING' && (
                              <button
                                onClick={() => handleStatusUpdate(appt.id, 'CONFIRMED')}
                                className="text-[10px] bg-emerald-50 border border-emerald-200 text-emerald-700 px-2 py-1 rounded hover:bg-emerald-100 transition-colors"
                              >
                                Check-In
                              </button>
                            )}
                            {appt.status === 'CONFIRMED' && (
                              <button
                                onClick={() => handleStatusUpdate(appt.id, 'COMPLETED')}
                                className="text-[10px] bg-slate-600 text-white px-2 py-1 rounded hover:brightness-110 transition-all"
                              >
                                Check-Out
                              </button>
                            )}
                            {appt.status !== 'COMPLETED' && appt.status !== 'CANCELLED' && (
                              <button
                                onClick={() => handleStatusUpdate(appt.id, 'CANCELLED')}
                                className="text-[10px] bg-white border border-red-200 text-red-600 px-2 py-1 rounded hover:bg-red-50 transition-colors"
                              >
                                Cancel
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleOpenBooking(slot)}
                        className="w-full text-left py-3.5 px-4 border border-dashed border-slate-200 rounded-xl text-xs font-semibold text-slate-400 hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] bg-white transition-colors"
                      >
                        + Available Slot (Click to Book)
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Booking Dialog Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-100 animate-in zoom-in-95">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div className="flex flex-col gap-0.5">
                <h2 className="text-lg font-bold text-slate-900">Book Appointment Slot</h2>
                <span className="text-[10px] text-slate-400 font-medium">Time Slot: {selectedSlotTime} on {selectedDate}</span>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                ✕
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleBookingSubmit} className="p-6 flex flex-col gap-4">
              <Select
                label="Select Registry Patient *"
                value={bookingForm.patientId}
                onChange={(e) => setBookingForm({ ...bookingForm, patientId: e.target.value })}
                options={patientOptions}
                disabled={patients.length === 0}
              />

              <div className="w-full flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                  Reason / Intake Notes
                </label>
                <textarea
                  value={bookingForm.notes}
                  onChange={(e) => setBookingForm({ ...bookingForm, notes: e.target.value })}
                  placeholder="Routine follow-up or symptom brief..."
                  rows={3}
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-200 rounded-lg outline-none focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary)]/10"
                />
              </div>

              <div className="border-t border-slate-100 pt-6 mt-4 flex gap-3">
                <Button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-grow bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={bookingLoading} className="flex-grow">
                  {bookingLoading ? 'Booking...' : 'Confirm Appointment'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
