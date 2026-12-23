import React from 'react';
import Link from 'next/link';

export interface FooterProps {
  clinicName: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  hours?: any;
}

export function Footer({ clinicName, phone, email, address, hours }: FooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full border-t border-slate-100 bg-white py-12 text-slate-500 mt-auto">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="flex flex-col gap-4">
            <span className="text-lg font-bold text-[var(--color-primary)]">{clinicName}</span>
            <p className="text-sm text-slate-400">
              Providing production-grade patient care and clinic administration systems.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-4">Quick Links</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/" className="hover:text-[var(--color-primary)] transition-colors">Home</Link></li>
              <li><Link href="/about" className="hover:text-[var(--color-primary)] transition-colors">About Us</Link></li>
              <li><Link href="/services" className="hover:text-[var(--color-primary)] transition-colors">Services</Link></li>
              <li><Link href="/booking" className="hover:text-[var(--color-primary)] transition-colors">Book Online</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-4">Contact</h4>
            <ul className="space-y-2 text-sm text-slate-400">
              {address && <li>{address}</li>}
              {phone && <li>Phone: <a href={`tel:${phone}`} className="text-slate-500 hover:text-[var(--color-primary)]">{phone}</a></li>}
              {email && <li>Email: <a href={`mailto:${email}`} className="text-slate-500 hover:text-[var(--color-primary)]">{email}</a></li>}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-900 uppercase tracking-wider mb-4">Hours</h4>
            <ul className="space-y-1 text-sm text-slate-400">
              {hours ? (
                <>
                  {hours.mondayToFriday && <li>Mon - Fri: {hours.mondayToFriday}</li>}
                  {hours.saturday && <li>Sat: {hours.saturday}</li>}
                  {hours.sunday && <li>Sun: {hours.sunday}</li>}
                </>
              ) : (
                <>
                  <li>Mon - Fri: 8:00 AM - 6:00 PM</li>
                  <li>Sat: 9:00 AM - 1:00 PM</li>
                  <li>Sun: Closed</li>
                </>
              )}
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-100 mt-12 pt-6 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {currentYear} {clinicName}. All rights reserved.</p>
          <div className="flex gap-6">
            <Link href="/privacy" className="hover:underline">Privacy Policy</Link>
            <Link href="/terms" className="hover:underline">Terms of Service</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
