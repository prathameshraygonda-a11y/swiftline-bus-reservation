import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  ShieldCheck,
  Sparkles,
  Ticket,
  Wifi,
  Zap,
} from 'lucide-react';
import SearchForm from '../components/SearchForm';
import { apiRequest } from '../api/client';

function formatDuration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${m}m`;
}

export default function HomePage() {
  const navigate = useNavigate();
  const [featured, setFeatured] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([apiRequest('/schedules/featured'), apiRequest('/routes')])
      .then(([schedRes, routeRes]) => {
        setFeatured(schedRes.schedules || []);
        setRoutes((routeRes.routes || []).slice(0, 4));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 pb-20 pt-14 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(37,99,235,0.28),_transparent_50%)]" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-blue-500/15 px-3 py-1 text-xs font-semibold text-blue-200">
              <Sparkles className="h-3.5 w-3.5" />
              Real-Time Seat Reservation & Route Scheduler
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
              Book Intercity Buses & Executive Shuttles in Seconds.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-300 sm:text-lg">
              Pick your exact seat on an interactive coach map, enjoy transparent per-seat pricing,
              and get instant digital boarding passes backed by transactional seat locking.
            </p>
          </div>

          <div className="mt-8">
            <SearchForm />
          </div>

          {/* Popular Routes Quick Picks */}
          {routes.length > 0 && (
            <div className="mt-6 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold uppercase tracking-wider text-slate-400">
                Popular Corridors:
              </span>
              {routes.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() =>
                    navigate(
                      `/search?source=${encodeURIComponent(
                        r.source
                      )}&destination=${encodeURIComponent(r.destination)}`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 font-medium text-white transition hover:bg-white/20"
                >
                  {r.source} <ArrowRight className="h-3 w-3" /> {r.destination}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Feature Highlights */}
      <section className="mx-auto -mt-8 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              icon: ShieldCheck,
              title: 'Zero Double-Booking Guarantee',
              desc: 'PostgreSQL row-level transactions lock your seats the moment you confirm.',
              color: 'text-emerald-600 bg-emerald-50',
            },
            {
              icon: Zap,
              title: 'Instant Fare Calculation',
              desc: 'Automatic live calculation with zero hidden checkout fees.',
              color: 'text-blue-600 bg-blue-50',
            },
            {
              icon: Ticket,
              title: 'Flexible Cancellations',
              desc: 'Self-service ticket cancellation with automatic seat release & refund rules.',
              color: 'text-amber-600 bg-amber-50',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className={`rounded-xl p-2.5 ${item.color}`}>
                <item.icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Upcoming Departures */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Upcoming Scheduled Departures</h2>
            <p className="mt-1 text-sm text-slate-600">
              Live seat availability across our highest-frequency bus & shuttle routes.
            </p>
          </div>
          <Link
            to="/search"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
          >
            Browse All Schedules <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-48 animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {featured.slice(0, 6).map((sched) => (
              <div
                key={sched.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                      {sched.bus_type}
                    </span>
                    <span className="text-xs font-medium text-slate-500">{sched.travel_date}</span>
                  </div>

                  <h3 className="mt-3 text-lg font-bold text-slate-900">
                    {sched.source} → {sched.destination}
                  </h3>
                  <p className="text-xs font-medium text-slate-500">
                    {sched.bus_name} ({sched.bus_number})
                  </p>

                  <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm">
                    <div>
                      <span className="block font-bold text-slate-900">{sched.departure_time}</span>
                      <span className="text-[11px] text-slate-500">Departs</span>
                    </div>
                    <div className="flex flex-col items-center text-xs text-slate-500">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      <span>{formatDuration(sched.estimated_duration_minutes)}</span>
                    </div>
                    <div className="text-right">
                      <span className="block font-bold text-slate-900">{sched.arrival_time}</span>
                      <span className="text-[11px] text-slate-500">Arrives</span>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(sched.amenities || []).slice(0, 3).map((a) => (
                      <span
                        key={a}
                        className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                      >
                        <Wifi className="h-3 w-3 text-slate-400" />
                        {a}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                  <div>
                    <span className="text-xl font-extrabold text-slate-900">
                      ${Number(sched.price_per_seat).toFixed(2)}
                    </span>
                    <span className="text-xs text-slate-500"> / seat</span>
                    <p className="text-xs font-semibold text-emerald-600">
                      {sched.available_seats} seats available
                    </p>
                  </div>
                  <Link
                    to={`/book/${sched.id}`}
                    className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
                  >
                    Select Seats
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
