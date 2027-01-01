import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Bus, Clock, MapPin, ArrowRight } from 'lucide-react';
import SearchForm from '../components/SearchForm';
import { apiRequest } from '../api/client';

const BUS_TYPES = ['all', 'Express Coach', 'Executive Shuttle', 'AC Sleeper', 'AC Seater'];

function formatDuration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${m}m`;
}

export default function SearchResultsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busType, setBusType] = useState('all');

  const source = searchParams.get('source') || '';
  const destination = searchParams.get('destination') || '';
  const date = searchParams.get('date') || '';

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams();
    if (source) qs.set('source', source);
    if (destination) qs.set('destination', destination);
    if (date) qs.set('date', date);
    if (busType !== 'all') qs.set('busType', busType);

    apiRequest(`/schedules/search?${qs.toString()}`)
      .then((res) => setSchedules(res.schedules || []))
      .catch(() => setSchedules([]))
      .finally(() => setLoading(false));
  }, [source, destination, date, busType]);

  const handleSearch = (next) => {
    const params = new URLSearchParams();
    if (next.source) params.set('source', next.source);
    if (next.destination) params.set('destination', next.destination);
    if (next.date) params.set('date', next.date);
    setSearchParams(params);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Search Buses & Shuttle Schedules</h1>
        <p className="mt-1 text-sm text-slate-600">
          Compare departure times, coach amenities, and real-time seat availability.
        </p>
      </div>

      <SearchForm
        initialSource={source}
        initialDestination={destination}
        initialDate={date}
        compact
        onSearch={handleSearch}
      />

      {/* Bus Type Filters */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Coach Type:
        </span>
        {BUS_TYPES.map((type) => (
          <button
            key={type}
            type="button"
            onClick={() => setBusType(type)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              busType === type
                ? 'bg-blue-600 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {type === 'all' ? 'All Coaches' : type}
          </button>
        ))}
      </div>

      {/* Results List */}
      <div className="mt-6 space-y-4">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-36 animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
        ) : schedules.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <Bus className="mx-auto h-10 w-10 text-slate-400" />
            <h3 className="mt-3 text-base font-bold text-slate-900">No matching buses found</h3>
            <p className="mt-1 text-sm text-slate-500">
              Try clearing the travel date filter or searching another route corridor.
            </p>
            <button
              type="button"
              onClick={() => {
                setBusType('all');
                setSearchParams({});
              }}
              className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Show All Available Schedules
            </button>
          </div>
        ) : (
          schedules.map((s) => (
            <div
              key={s.id}
              className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 md:flex-row md:items-center"
            >
              <div className="flex-1 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                    {s.bus_type}
                  </span>
                  <span className="text-sm font-bold text-slate-900">{s.bus_name}</span>
                  <span className="font-mono text-xs text-slate-500">({s.bus_number})</span>
                  <span className="ml-auto rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 md:ml-2">
                    {s.travel_date}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-6">
                  <div>
                    <p className="text-xl font-extrabold text-slate-900">{s.departure_time}</p>
                    <p className="flex items-center gap-1 text-xs font-medium text-slate-600">
                      <MapPin className="h-3.5 w-3.5 text-blue-600" />
                      {s.source}
                    </p>
                  </div>

                  <div className="flex flex-col items-center text-xs text-slate-500">
                    <span className="flex items-center gap-1 font-medium">
                      <Clock className="h-3.5 w-3.5" />
                      {formatDuration(s.estimated_duration_minutes)}
                    </span>
                    <div className="my-1 flex items-center gap-1 text-slate-300">
                      <span className="h-px w-12 bg-slate-300" />
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                      <span className="h-px w-12 bg-slate-300" />
                    </div>
                    <span>{s.distance_km} km</span>
                  </div>

                  <div>
                    <p className="text-xl font-extrabold text-slate-900">{s.arrival_time}</p>
                    <p className="flex items-center gap-1 text-xs font-medium text-slate-600">
                      <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                      {s.destination}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(s.amenities || []).map((a) => (
                    <span
                      key={a}
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                    >
                      {a}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-row items-center justify-between gap-4 border-t border-slate-100 pt-4 md:flex-col md:items-end md:border-l md:border-t-0 md:pl-6 md:pt-0">
                <div className="md:text-right">
                  <span className="text-2xl font-extrabold text-slate-900">
                    ${Number(s.price_per_seat).toFixed(2)}
                  </span>
                  <span className="text-xs text-slate-500"> / seat</span>
                  <p className="mt-0.5 text-xs font-semibold text-emerald-600">
                    {s.available_seats} of {s.total_seats} seats open
                  </p>
                </div>

                <Link
                  to={`/book/${s.id}`}
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                >
                  Select Seats
                </Link>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
