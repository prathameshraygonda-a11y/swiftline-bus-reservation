import { useEffect, useState } from 'react';
import {
  Bus,
  Calendar,
  MapPin,
  ShieldCheck,
  Sparkles,
  Ticket,
  User,
  ArrowRight,
  Clock,
  Layers,
  Download,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import SearchForm from '../components/SearchForm';
import SeatLayout from '../components/SeatLayout';
import BookingSummary from '../components/BookingSummary';
import TicketModal from '../components/TicketModal';
import BookingsHistoryPage from './BookingsHistoryPage';
import AdminDashboardPage from './AdminDashboardPage';

function formatDuration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${m}m`;
}

export default function AllInOnePage() {
  const { user, login, adminLogin, logout } = useAuth();
  const [section, setSection] = useState('book'); // 'book' | 'bookings' | 'admin'
  const [schedules, setSchedules] = useState([]);
  const [loadingSchedules, setLoadingSchedules] = useState(true);
  const [selectedScheduleId, setSelectedScheduleId] = useState(null);
  const [scheduleDetail, setScheduleDetail] = useState(null);
  const [seats, setSeats] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  const [passengerName, setPassengerName] = useState('');
  const [passengerEmail, setPassengerEmail] = useState('');
  const [passengerPhone, setPassengerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [bookingError, setBookingError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadSchedules = async (filters = {}) => {
    setLoadingSchedules(true);
    try {
      const qs = new URLSearchParams();
      if (filters.source) qs.set('source', filters.source);
      if (filters.destination) qs.set('destination', filters.destination);
      if (filters.date) qs.set('date', filters.date);
      const res = await apiRequest(`/schedules/search?${qs.toString()}`);
      const list = res.schedules || [];
      setSchedules(list);
      if (list.length > 0 && !selectedScheduleId) {
        setSelectedScheduleId(list[0].id);
      }
    } catch {
      setSchedules([]);
    } finally {
      setLoadingSchedules(false);
    }
  };

  const loadSeatMap = async (schedId) => {
    if (!schedId) return;
    try {
      const data = await apiRequest(`/schedules/${schedId}/seats`);
      setScheduleDetail(data.schedule);
      setSeats(data.seats || []);
      setSelectedSeats([]);
      setBookingError('');
    } catch {
      setScheduleDetail(null);
      setSeats([]);
    }
  };

  useEffect(() => {
    loadSchedules();
  }, []);

  useEffect(() => {
    if (selectedScheduleId) {
      loadSeatMap(selectedScheduleId);
    }
  }, [selectedScheduleId]);

  useEffect(() => {
    if (user && user.accountType === 'user') {
      setPassengerName((p) => p || user.full_name || '');
      setPassengerEmail((p) => p || user.email || '');
      setPassengerPhone((p) => p || user.phone || '');
    }
  }, [user]);

  const handleQuickDemoPassenger = async () => {
    await login('alex.morgan@example.com', 'User@123');
  };

  const handleQuickDemoAdmin = async () => {
    await adminLogin('admin@swiftline.io', 'Admin@123');
    setSection('admin');
  };

  const handleToggleSeat = (seat) => {
    setBookingError('');
    setSelectedSeats((prev) =>
      prev.includes(seat.seat_number)
        ? prev.filter((s) => s !== seat.seat_number)
        : [...prev, seat.seat_number]
    );
  };

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    setBookingError('');

    let activeUser = user;
    if (!activeUser || activeUser.accountType !== 'user') {
      setBookingError('Sign in as a Passenger (or click "Demo Passenger" above) to confirm.');
      return;
    }
    if (selectedSeats.length === 0) {
      setBookingError('Select at least one green seat.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest('/bookings', {
        method: 'POST',
        body: {
          scheduleId: Number(selectedScheduleId),
          seatNumbers: selectedSeats,
          passengerName,
          passengerEmail,
          passengerPhone,
          paymentMethod,
        },
      });
      setConfirmedBooking(res.booking);
      await loadSeatMap(selectedScheduleId);
      await loadSchedules();
    } catch (err) {
      setBookingError(err.message || 'Booking failed');
      await loadSeatMap(selectedScheduleId);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* All-in-One Top Control Bar */}
      <div className="mb-6 rounded-2xl bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 p-5 text-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-blue-200">
              <Layers className="h-3.5 w-3.5" />
              All-in-One Command Center
            </span>
            <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight">
              SwiftLine Transit — Unified Booking & Operations Hub
            </h1>
            <p className="text-xs text-slate-300">
              Search buses, pick seats, calculate fares, manage bookings, and operate Admin analytics
              from one place.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/api/download-app"
              download="swiftline-transit-bus-reservation.zip"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-500 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-600"
            >
              <Download className="h-3.5 w-3.5" />
              Download ZIP
            </a>
            <button
              type="button"
              onClick={handleQuickDemoPassenger}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-600"
            >
              <User className="h-3.5 w-3.5" />
              Demo Passenger
            </button>
            <button
              type="button"
              onClick={handleQuickDemoAdmin}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Demo Admin
            </button>
            {user && (
              <button
                type="button"
                onClick={logout}
                className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
              >
                Logout ({user.accountType})
              </button>
            )}
          </div>
        </div>

        {/* Unified Section Switcher */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-white/10 pt-4">
          {[
            { id: 'book', label: '1. Search & Seat Booking', icon: Bus },
            { id: 'bookings', label: '2. My Bookings & Cancel', icon: Ticket },
            { id: 'admin', label: '3. Admin Dashboard & Analytics', icon: ShieldCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: SEARCH + LIVE SEAT LAYOUT + BOOKING SUMMARY */}
      {section === 'book' && (
        <div className="space-y-6">
          <SearchForm compact onSearch={(filters) => loadSchedules(filters)} />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Available Schedules Column */}
            <div className="space-y-3 lg:col-span-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600">
                  Available Buses ({schedules.length})
                </h2>
                <button
                  type="button"
                  onClick={() => loadSchedules({})}
                  className="text-xs font-semibold text-blue-600 hover:underline"
                >
                  Show All
                </button>
              </div>

              {loadingSchedules ? (
                <div className="h-40 animate-pulse rounded-2xl bg-slate-200" />
              ) : schedules.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
                  No schedules matched. Click "Show All".
                </div>
              ) : (
                <div className="max-h-[680px] space-y-3 overflow-y-auto pr-1">
                  {schedules.map((s) => {
                    const active = Number(selectedScheduleId) === Number(s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSelectedScheduleId(s.id)}
                        className={`w-full rounded-2xl border p-4 text-left transition ${
                          active
                            ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20'
                            : 'border-slate-200 bg-white hover:border-blue-300'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="rounded-full bg-blue-100 px-2 py-0.5 font-semibold text-blue-700">
                            {s.bus_type}
                          </span>
                          <span className="font-medium text-slate-500">{s.travel_date}</span>
                        </div>
                        <p className="mt-2 font-bold text-slate-900">
                          {s.source} <ArrowRight className="inline h-3.5 w-3.5" /> {s.destination}
                        </p>
                        <p className="text-xs text-slate-500">
                          {s.bus_name} ({s.bus_number})
                        </p>
                        <div className="mt-2 flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                            <Clock className="h-3.5 w-3.5 text-slate-400" />
                            {s.departure_time} – {s.arrival_time} ({formatDuration(s.estimated_duration_minutes)})
                          </span>
                        </div>
                        <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2">
                          <span className="text-xs font-semibold text-emerald-600">
                            {s.available_seats} seats open
                          </span>
                          <span className="text-sm font-extrabold text-slate-900">
                            ${Number(s.price_per_seat).toFixed(2)}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Interactive Seat Map + Fare Summary */}
            <div className="space-y-6 lg:col-span-8">
              {scheduleDetail ? (
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                  <div className="xl:col-span-7">
                    <SeatLayout
                      seats={seats}
                      selectedSeats={selectedSeats}
                      onToggleSeat={handleToggleSeat}
                      layoutConfig={scheduleDetail.seat_layout_config}
                    />
                  </div>
                  <div className="xl:col-span-5">
                    <BookingSummary
                      schedule={scheduleDetail}
                      selectedSeats={selectedSeats}
                      passengerName={passengerName}
                      setPassengerName={setPassengerName}
                      passengerEmail={passengerEmail}
                      setPassengerEmail={setPassengerEmail}
                      passengerPhone={passengerPhone}
                      setPassengerPhone={setPassengerPhone}
                      paymentMethod={paymentMethod}
                      setPaymentMethod={setPaymentMethod}
                      submitting={submitting}
                      error={bookingError}
                      onSubmit={handleBookSubmit}
                      isAuthenticated={user?.accountType === 'user'}
                    />
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500">
                  Select a bus from the left to view its interactive seat layout.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MY BOOKINGS */}
      {section === 'bookings' && (
        <div>
          {user?.accountType === 'user' ? (
            <BookingsHistoryPage />
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
              <Sparkles className="mx-auto h-10 w-10 text-blue-600" />
              <h2 className="mt-3 text-lg font-bold text-slate-900">
                Sign in as a Passenger to View Bookings
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Click "Demo Passenger" in the bar above or sign in with your passenger account.
              </p>
              <button
                type="button"
                onClick={handleQuickDemoPassenger}
                className="mt-4 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
              >
                Sign In as Demo Passenger
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ADMIN DASHBOARD */}
      {section === 'admin' && (
        <div>
          {user?.accountType === 'admin' ? (
            <AdminDashboardPage />
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
              <ShieldCheck className="mx-auto h-10 w-10 text-slate-800" />
              <h2 className="mt-3 text-lg font-bold text-slate-900">
                Sign in as Admin to Open Operations Dashboard
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Click "Demo Admin" in the bar above to manage buses, routes, schedules, and charts.
              </p>
              <button
                type="button"
                onClick={handleQuickDemoAdmin}
                className="mt-4 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
              >
                Sign In as Demo Admin
              </button>
            </div>
          )}
        </div>
      )}

      <TicketModal
        booking={confirmedBooking}
        onClose={() => {
          setConfirmedBooking(null);
          setSection('bookings');
        }}
      />
    </div>
  );
}
