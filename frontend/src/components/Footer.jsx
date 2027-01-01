import { Link } from 'react-router-dom';
import { Bus, ShieldCheck, Globe } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2.5 text-white">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600">
              <Bus className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold">SwiftLine Transit</span>
          </div>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
            Cloud-native Bus & Shuttle Seat Reservation and Route Scheduler platform. Real-time
            transactional seat locking, transparent fares, and instant digital boarding passes.
          </p>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Passenger</h4>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link to="/search" className="hover:text-white">
                Search Routes
              </Link>
            </li>
            <li>
              <Link to="/bookings" className="hover:text-white">
                Booking History
              </Link>
            </li>
            <li>
              <Link to="/register" className="hover:text-white">
                Create Account
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Operations</h4>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link to="/admin/login" className="inline-flex items-center gap-1.5 hover:text-white">
                <ShieldCheck className="h-4 w-4 text-blue-400" />
                Admin Dashboard
              </Link>
            </li>
            <li className="inline-flex items-center gap-1.5 text-slate-400">
              <Globe className="h-4 w-4 text-emerald-400" />
              Vercel + Render + PostgreSQL
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} SwiftLine Transit Cloud. All rights reserved.
      </div>
    </footer>
  );
}
