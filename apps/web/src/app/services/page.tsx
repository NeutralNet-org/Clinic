import React from 'react';
import Link from 'next/link';
import { headers } from 'next/headers';
import { Card } from '@clinic/ui-shared';
import { getApiBaseUrl } from '../../lib/api';

async function fetchServices(host: string | null) {
  const defaults = [
    { id: '1', name: 'General Medicine', description: 'Primary care, physicals, and chronic disease management.' },
    { id: '2', name: 'Pediatrics', description: 'Specialized healthcare for infants, children, and adolescents.' },
    { id: '3', name: 'Physical Therapy', description: 'Rehabilitation services, sports injury recovery, and mobility enhancement.' }
  ];

  try {
    const res = await fetch(`${getApiBaseUrl()}/api/public/services`, {
      headers: { host: host || 'localhost:3000' },
      next: { revalidate: 10 }
    });
    return res.ok ? await res.json() : defaults;
  } catch (err) {
    console.warn('Failed to fetch services, using default list:', err);
    return defaults;
  }
}

export default async function ServicesPage() {
  const headersList = await headers();
  const host = headersList.get('host');
  const services = await fetchServices(host);

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 flex flex-col gap-12">
      <div className="flex flex-col gap-4 text-center max-w-3xl mx-auto">
        <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          Clinical Services
        </h1>
        <p className="text-lg text-slate-500 leading-relaxed">
          Discover our range of professional clinical treatments, diagnostic capabilities, and specialized medical programs.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-6">
        {services.map((svc: any) => (
          <Card key={svc.id} className="flex flex-col gap-4 justify-between h-64 hover:shadow-md transition-all">
            <div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest">Medical Department</span>
              <h2 className="text-xl font-bold text-slate-900 mt-2 mb-3">{svc.name}</h2>
              <p className="text-slate-500 text-sm leading-relaxed">{svc.description}</p>
            </div>
            <div className="text-xs text-[var(--color-primary)] font-bold tracking-wider uppercase flex items-center gap-1">
              Active Service <span>→</span>
            </div>
          </Card>
        ))}
      </div>

      <Card className="mt-12 bg-gradient-to-r from-[var(--color-primary)]/10 to-[var(--color-secondary)]/10 border-none p-12 text-center flex flex-col gap-6 items-center">
        <h2 className="text-2xl font-bold text-slate-900">Need to schedule a consultation?</h2>
        <p className="text-slate-600 max-w-lg text-sm leading-relaxed">
          Book an online slot with one of our licensed medical experts in just a few clicks. Get immediate confirmations and SMS updates.
        </p>
        <Link
          href="/booking"
          className="inline-flex h-11 items-center justify-center rounded-xl bg-[var(--color-primary)] px-6 text-sm font-bold text-white shadow-md hover:brightness-110 active:scale-[0.98]"
        >
          Book Appointment Now
        </Link>
      </Card>
    </div>
  );
}
