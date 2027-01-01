import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bus, Menu, X, User, ShieldCheck, LogOut, Ticket, Download } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-blue-50 text-blue-700'
        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
            <Bus className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-lg font-bold tracking-tight text-slate-900">
              SwiftLine Transit
            </span>
            <span className="block text-[11px] font-medium uppercase tracking-wider text-slate-500">
              Bus & Shuttle Cloud
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          <NavLink to="/" className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/all-in-one" className={navLinkClass}>
            All-in-One Hub
          </NavLink>
          <NavLink to="/search" className={navLinkClass}>
            Find Buses
          </NavLink>
          {user?.accountType === 'user' && (
            <>
              <NavLink to="/bookings" className={navLinkClass}>
                My Bookings
              </NavLink>
              <NavLink to="/profile" className={navLinkClass}>
                Profile
              </NavLink>
            </>
          )}
          {user?.accountType === 'admin' && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin Dashboard
            </NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <a
            href="/api/download-app"
            download="swiftline-transit-bus-reservation.zip"
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
          >
            <Download className="h-3.5 w-3.5" />
            Download App
          </a>
          {!user ? (
            <>
              <Link
                to="/admin/login"
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                <ShieldCheck className="h-4 w-4 text-slate-500" />
                Admin
              </Link>
              <Link
                to="/login"
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
              >
                Create Account
              </Link>
            </>
          ) : (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5">
                {user.accountType === 'admin' ? (
                  <ShieldCheck className="h-4 w-4 text-blue-600" />
                ) : (
                  <User className="h-4 w-4 text-blue-600" />
                )}
                <span className="text-sm font-medium text-slate-800">{user.full_name}</span>
                <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-blue-700">
                  {user.accountType}
                </span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-rose-50 hover:text-rose-700"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            <NavLink to="/" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              Home
            </NavLink>
            <NavLink
              to="/all-in-one"
              onClick={() => setMobileOpen(false)}
              className={navLinkClass}
            >
              All-in-One Hub
            </NavLink>
            <NavLink to="/search" onClick={() => setMobileOpen(false)} className={navLinkClass}>
              Find Buses
            </NavLink>
            {user?.accountType === 'user' && (
              <>
                <NavLink
                  to="/bookings"
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Ticket className="h-4 w-4" /> My Bookings
                  </span>
                </NavLink>
                <NavLink
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className={navLinkClass}
                >
                  Profile
                </NavLink>
              </>
            )}
            {user?.accountType === 'admin' && (
              <NavLink to="/admin" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                Admin Dashboard
              </NavLink>
            )}

            <div className="mt-2 border-t border-slate-100 pt-3">
              {!user ? (
                <div className="flex flex-col gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="w-full rounded-lg border border-slate-200 px-4 py-2 text-center text-sm font-semibold text-slate-700"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="w-full rounded-lg bg-blue-600 px-4 py-2 text-center text-sm font-semibold text-white"
                  >
                    Create Account
                  </Link>
                  <Link
                    to="/admin/login"
                    onClick={() => setMobileOpen(false)}
                    className="w-full rounded-lg bg-slate-100 px-4 py-2 text-center text-sm font-medium text-slate-700"
                  >
                    Admin Portal Login
                  </Link>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full rounded-lg bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700"
                >
                  Logout ({user.full_name})
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
