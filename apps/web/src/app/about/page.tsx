import React from 'react';
import { Card } from '@clinic/ui-shared';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 flex flex-col gap-12">
      <div className="flex flex-col gap-4 text-center max-w-3xl mx-auto">
        <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          About Our Clinic
        </h1>
        <p className="text-lg text-slate-500 leading-relaxed">
          We combine advanced digital health systems with compassionate medical expertise to deliver a seamless, high-quality healthcare experience.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center mt-6">
        <div className="flex flex-col gap-6">
          <h2 className="text-2xl font-bold text-slate-900">Configured for Modern Medicine</h2>
          <p className="text-slate-600 leading-relaxed text-sm">
            At our medical facilities, we utilize the **Have Your Business Online™ Clinic Platform** to manage patient appointments, digital health prescriptions, and diagnostic pipelines efficiently. This technology integration allows our doctors to focus entirely on patient care rather than administrative overhead.
          </p>
          <p className="text-slate-600 leading-relaxed text-sm">
            Our mission is to offer immediate, transparent, and structured healthcare. From secure online bookings to vector-indexed AI assistant responses and comprehensive longitudinal medical records, every component is designed around your safety.
          </p>
        </div>
        <div className="h-80 w-full rounded-2xl overflow-hidden shadow-lg border border-slate-100 relative">
          <img
            src="https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&w=1000&q=80"
            alt="Physicians collaborating inside a modern clinical facility"
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
          <div className="absolute bottom-4 left-5 text-white">
            <span className="text-lg font-bold block">Apex Health Systems</span>
            <span className="text-xs text-slate-200 uppercase tracking-wider">Board-Certified Care</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-8 mt-12">
        <h2 className="text-2xl font-bold text-slate-900 text-center">Our Core Values</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <Card className="flex flex-col gap-4">
            <h3 className="text-lg font-bold text-[var(--color-primary)]">Clinical Excellence</h3>
            <p className="text-slate-500 text-sm leading-relaxed">
              We employ board-registered doctors and nurses to provide verified consultations, safe prescriptions, and diagnostics.
            </p>
          </Card>
          <Card className="flex flex-col gap-4">
            <h3 className="text-lg font-bold text-[var(--color-primary)]">Data Privacy & Security</h3>
            <p className="text-slate-500 text-sm leading-relaxed">
              Medical records are secured using AES-256 field encryption and tenant isolation guards to comply with strict health laws.
            </p>
          </Card>
          <Card className="flex flex-col gap-4">
            <h3 className="text-lg font-bold text-[var(--color-primary)]">Configurable Care</h3>
            <p className="text-slate-500 text-sm leading-relaxed">
              Our system scales to match patient needs, supporting specialized care, pediatrics, and physiotherapy under one single roof.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
