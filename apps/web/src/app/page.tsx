import React from 'react';
import Link from 'next/link';
import { headers } from 'next/headers';
import { getApiBaseUrl } from '../lib/api';

const DOCTOR_PHOTOS = [
  'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=600&q=80',
];

async function fetchClinicData(host: string | null) {
  const defaultData = {
    info: {
      name: 'Apex Health Center',
      config: {
        clinicPhone: '(555) 019-2834',
        clinicEmail: 'contact@apexhealth.com',
        clinicAddress: '123 Healthcare Blvd, Suite 100, Medical District',
      }
    },
    doctors: [
      { id: '1', user: { firstName: 'Charles', lastName: 'Aris' }, specialization: 'General Practitioner', consultationFee: 50.00, department: { name: 'General Medicine' } },
      { id: '2', user: { firstName: 'Sarah', lastName: 'Conor' }, specialization: 'Pediatrician', consultationFee: 65.00, department: { name: 'Pediatrics' } },
      { id: '3', user: { firstName: 'John', lastName: 'Doe' }, specialization: 'Physical Therapist', consultationFee: 60.00, department: { name: 'Physical Therapy' } }
    ],
    faqs: [
      { id: '1', title: 'What are your business hours?', content: 'We are open Monday to Friday from 8:00 AM to 6:00 PM, and Saturday from 9:00 AM to 1:00 PM.' },
      { id: '2', title: 'Do you accept insurance?', content: 'Yes, we accept major insurance providers, including Blue Cross Blue Shield, Aetna, Cigna, and UnitedHealthcare.' },
      { id: '3', title: 'Where is the clinic located?', content: 'Apex Health Center is located at 123 Healthcare Blvd, Suite 100, Medical District.' }
    ]
  };

  try {
    const apiBase = getApiBaseUrl();
    const hostHeader = host || 'localhost:3000';
    
    // Fetch clinic info
    const infoRes = await fetch(`${apiBase}/api/public/info`, {
      headers: { host: hostHeader },
      next: { revalidate: 10 }
    });
    const info = infoRes.ok ? await infoRes.json() : defaultData.info;

    // Fetch doctors
    const docRes = await fetch(`${apiBase}/api/public/doctors`, {
      headers: { host: hostHeader },
      next: { revalidate: 10 }
    });
    const doctors = docRes.ok ? await docRes.json() : defaultData.doctors;

    // Fetch FAQs
    const faqRes = await fetch(`${apiBase}/api/public/faqs`, {
      headers: { host: hostHeader },
      next: { revalidate: 10 }
    });
    const faqs = faqRes.ok ? await faqRes.json() : defaultData.faqs;

    return { info, doctors, faqs };
  } catch (err) {
    console.warn('API connection failed during fetch, using fallback seeds:', err);
    return defaultData;
  }
}

export default async function Home() {
  const headersList = await headers();
  const host = headersList.get('host');
  const { info, doctors, faqs } = await fetchClinicData(host);

  return (
    <div className="flex flex-col w-full">
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[var(--color-primary)]/10 via-slate-50 to-slate-100 py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="flex flex-col gap-6">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--color-primary)]/10 px-3 py-1 text-sm font-semibold text-[var(--color-primary)]">
                🚀 Flagship Healthcare Solution
              </span>
              <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-6xl">
                Advanced Patient Care, <br />
                <span className="text-[var(--color-primary)]">Tailored for You</span>
              </h1>
              <p className="text-lg text-slate-600 leading-relaxed max-w-lg">
                Experience healthcare configured to your standards. Register, schedule, and view your consultation history securely online.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 mt-2">
                <Link
                  href="/booking"
                  className="inline-flex h-12 items-center justify-center rounded-xl bg-[var(--color-primary)] px-6 text-sm font-bold text-white shadow-md transition-all hover:brightness-110 active:scale-[0.98]"
                >
                  Schedule Appointment
                </Link>
                <Link
                  href="/about"
                  className="inline-flex h-12 items-center justify-center rounded-xl border border-slate-200 bg-white px-6 text-sm font-bold text-slate-700 shadow-sm transition-all hover:bg-slate-50"
                >
                  Learn More
                </Link>
              </div>
            </div>
            {/* Hero Clinic Photography */}
            <div className="relative h-80 lg:h-[420px] w-full rounded-2xl overflow-hidden shadow-2xl border border-slate-200">
              <img
                src="https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1200&q=80"
                alt="Modern medical consultation lobby at Apex Health Center"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
              <div className="absolute bottom-6 left-6 right-6 text-white flex flex-col gap-1">
                <span className="text-2xl font-bold">{info.name}</span>
                <span className="text-sm text-slate-200">{info.config?.clinicAddress || '123 Healthcare Blvd'}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Departments / Services Section */}
      <section className="py-20 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center flex flex-col gap-3 mb-16">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Our Specialties</h2>
            <p className="text-slate-500 max-w-xl mx-auto">
              Our clinical spaces are configured to offer high-quality primary and specialized treatments.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="group border border-slate-100 rounded-2xl p-8 hover:shadow-md hover:border-slate-200 transition-all">
              <div className="h-12 w-12 rounded-xl bg-[var(--color-primary)]/10 flex items-center justify-center text-[var(--color-primary)] mb-6 font-bold text-lg">
                GP
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">General Medicine</h3>
              <p className="text-slate-500 text-sm leading-relaxed">
                Comprehensive primary health checks, annual physicals, disease management, and standard care consults.
              </p>
            </div>
            <div className="group border border-slate-100 rounded-2xl p-8 hover:shadow-md hover:border-slate-200 transition-all">
              <div className="h-12 w-12 rounded-xl bg-[var(--color-secondary)]/10 flex items-center justify-center text-[var(--color-secondary)] mb-6 font-bold text-lg">
                PED
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Pediatrics</h3>
              <p className="text-slate-500 text-sm leading-relaxed">
                Specialized diagnostic checkups and vaccinations for children, child growth trackers, and emergency support.
              </p>
            </div>
            <div className="group border border-slate-100 rounded-2xl p-8 hover:shadow-md hover:border-slate-200 transition-all">
              <div className="h-12 w-12 rounded-xl bg-[var(--color-primary)]/10 flex items-center justify-center text-[var(--color-primary)] mb-6 font-bold text-lg">
                PT
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Physical Therapy</h3>
              <p className="text-slate-500 text-sm leading-relaxed">
                Post-injury rehabilitation, professional motor skills restoration, athletic conditioning, and massages.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Doctor Roster Grid */}
      <section className="py-20 bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center flex flex-col gap-3 mb-16">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Meet Our Medical Team</h2>
            <p className="text-slate-500 max-w-xl mx-auto">
              Our clinical staff consists of board-certified practitioners registered with licensed medical councils.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {doctors.map((doc: any, idx: number) => (
              <div key={doc.id} className="bg-white border border-slate-100 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
                <div>
                  <div className="h-56 w-full rounded-xl bg-slate-100 mb-6 overflow-hidden">
                    <img
                      src={DOCTOR_PHOTOS[idx % DOCTOR_PHOTOS.length]}
                      alt={`Dr. ${doc.user?.firstName || 'Charles'} ${doc.user?.lastName || 'Aris'} - ${doc.specialization}`}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                  <span className="inline-flex rounded-full bg-[var(--color-primary)]/10 px-2.5 py-0.5 text-xs font-semibold text-[var(--color-primary)] mb-3">
                    {doc.department?.name || 'Practitioner'}
                  </span>
                  <h3 className="text-lg font-bold text-slate-900">Dr. {doc.user?.firstName || 'Charles'} {doc.user?.lastName || 'Aris'}</h3>
                  <p className="text-xs text-slate-400 font-medium uppercase tracking-wider mb-4">{doc.specialization}</p>
                </div>
                <div className="border-t border-slate-100 pt-4 flex items-center justify-between mt-6">
                  <span className="text-sm font-semibold text-slate-500">Consultation Fee</span>
                  <span className="text-lg font-bold text-slate-900">${Number(doc.consultationFee).toFixed(2)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. FAQs Section */}
      <section className="py-20 bg-white">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center flex flex-col gap-3 mb-16">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">Frequently Asked Questions</h2>
            <p className="text-slate-500">Find answers to the most common questions regarding scheduling and insurance.</p>
          </div>
          <div className="flex flex-col gap-6">
            {faqs.map((faq: any) => (
              <div key={faq.id} className="border-b border-slate-100 pb-6">
                <h3 className="text-lg font-bold text-slate-900 mb-2">{faq.title}</h3>
                <p className="text-slate-600 text-sm leading-relaxed">{faq.content}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
