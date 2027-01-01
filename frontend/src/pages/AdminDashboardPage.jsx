import { useEffect, useState } from 'react';
import {
  BarChart3,
  Bus,
  CalendarClock,
  DollarSign,
  Map,
  Plus,
  Ticket,
  Trash2,
  Users,
  XCircle,
  Armchair,
  Pencil,
  X,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import RevenueCharts from '../components/RevenueCharts';
import SeatLayout from '../components/SeatLayout';

const TABS = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'buses', label: 'Buses', icon: Bus },
  { id: 'routes', label: 'Routes', icon: Map },
  { id: 'schedules', label: 'Schedules & Seats', icon: CalendarClock },
  { id: 'bookings', label: 'Bookings', icon: Ticket },
  { id: 'cancellations', label: 'Cancellations', icon: XCircle },
  { id: 'users', label: 'Users', icon: Users },
];

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [cancellations, setCancellations] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState('');

  // Bus form state
  const [busForm, setBusForm] = useState({
    id: null,
    busNumber: '',
    busName: '',
    busType: 'Express Coach',
    totalSeats: 36,
  });

  // Route form state
  const [routeForm, setRouteForm] = useState({
    id: null,
    source: '',
    destination: '',
    distanceKm: 300,
    estimatedDurationMinutes: 240,
    baseFare: 30,
  });

  // Schedule form state
  const [scheduleForm, setScheduleForm] = useState({
    busId: '',
    routeId: '',
    travelDate: new Date().toISOString().slice(0, 10),
    departureTime: '09:00',
    arrivalTime: '13:30',
    pricePerSeat: 42,
  });

  // Seat manager modal state
  const [seatModal, setSeatModal] = useState({
    open: false,
    schedule: null,
    seats: [],
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [statsRes, busRes, routeRes, schedRes, bkRes, cancelRes, userRes] = await Promise.all([
        apiRequest('/admin/stats'),
        apiRequest('/admin/buses'),
        apiRequest('/admin/routes'),
        apiRequest('/admin/schedules'),
        apiRequest('/admin/bookings'),
        apiRequest('/admin/cancellations'),
        apiRequest('/admin/users'),
      ]);
      setStats(statsRes);
      setBuses(busRes.buses || []);
      setRoutes(routeRes.routes || []);
      setSchedules(schedRes.schedules || []);
      setBookings(bkRes.bookings || []);
      setCancellations(cancelRes.cancellations || []);
      setUsers(userRes.users || []);
      if (busRes.buses?.length && !scheduleForm.busId) {
        setScheduleForm((p) => ({ ...p, busId: String(busRes.buses[0].id) }));
      }
      if (routeRes.routes?.length && !scheduleForm.routeId) {
        setScheduleForm((p) => ({ ...p, routeId: String(routeRes.routes[0].id) }));
      }
    } catch (err) {
      setBanner(err.message || 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const notify = (msg) => {
    setBanner(msg);
    setTimeout(() => setBanner(''), 4000);
  };

  // --- Bus Actions ---
  const handleSaveBus = async (e) => {
    e.preventDefault();
    try {
      if (busForm.id) {
        await apiRequest(`/admin/buses/${busForm.id}`, {
          method: 'PUT',
          body: {
            busNumber: busForm.busNumber,
            busName: busForm.busName,
            busType: busForm.busType,
            totalSeats: Number(busForm.totalSeats),
          },
        });
        notify('Bus updated successfully.');
      } else {
        await apiRequest('/admin/buses', {
          method: 'POST',
          body: {
            busNumber: busForm.busNumber,
            busName: busForm.busName,
            busType: busForm.busType,
            totalSeats: Number(busForm.totalSeats),
          },
        });
        notify('New bus added to fleet.');
      }
      setBusForm({ id: null, busNumber: '', busName: '', busType: 'Express Coach', totalSeats: 36 });
      await loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteBus = async (id) => {
    if (!window.confirm('Delete this bus and its schedules?')) return;
    try {
      await apiRequest(`/admin/buses/${id}`, { method: 'DELETE' });
      notify('Bus deleted.');
      await loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  // --- Route Actions ---
  const handleSaveRoute = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        source: routeForm.source,
        destination: routeForm.destination,
        distanceKm: Number(routeForm.distanceKm),
        estimatedDurationMinutes: Number(routeForm.estimatedDurationMinutes),
        baseFare: Number(routeForm.baseFare),
      };
      if (routeForm.id) {
        await apiRequest(`/admin/routes/${routeForm.id}`, { method: 'PUT', body: payload });
        notify('Route updated.');
      } else {
        await apiRequest('/admin/routes', { method: 'POST', body: payload });
        notify('Route added.');
      }
      setRouteForm({
        id: null,
        source: '',
        destination: '',
        distanceKm: 300,
        estimatedDurationMinutes: 240,
        baseFare: 30,
      });
      await loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteRoute = async (id) => {
    if (!window.confirm('Delete this route and associated schedules?')) return;
    try {
      await apiRequest(`/admin/routes/${id}`, { method: 'DELETE' });
      notify('Route deleted.');
      await loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  // --- Schedule & Seat Actions ---
  const handleCreateSchedule = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/schedules', {
        method: 'POST',
        body: {
          busId: Number(scheduleForm.busId),
          routeId: Number(scheduleForm.routeId),
          travelDate: scheduleForm.travelDate,
          departureTime: scheduleForm.departureTime,
          arrivalTime: scheduleForm.arrivalTime,
          pricePerSeat: Number(scheduleForm.pricePerSeat),
        },
      });
      notify('Schedule created and seat map generated.');
      await loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const handleDeleteSchedule = async (id) => {
    if (!window.confirm('Delete this schedule?')) return;
    try {
      await apiRequest(`/admin/schedules/${id}`, { method: 'DELETE' });
      notify('Schedule deleted.');
      await loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const openSeatManager = async (schedId) => {
    try {
      const data = await apiRequest(`/admin/schedules/${schedId}/seats`);
      setSeatModal({ open: true, schedule: data.schedule, seats: data.seats });
    } catch (err) {
      notify(err.message);
    }
  };

  const handleToggleSeatBlock = async (seat) => {
    const nextStatus = seat.status === 'blocked' ? 'available' : 'blocked';
    try {
      await apiRequest(
        `/admin/schedules/${seatModal.schedule.id}/seats/${seat.seat_number}`,
        { method: 'PATCH', body: { status: nextStatus } }
      );
      await openSeatManager(seatModal.schedule.id);
      await loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  // --- User Actions ---
  const handleToggleUserActive = async (u) => {
    try {
      await apiRequest(`/admin/users/${u.id}/status`, {
        method: 'PATCH',
        body: { isActive: !u.is_active },
      });
      notify(`User ${u.full_name} ${u.is_active ? 'suspended' : 'reactivated'}.`);
      await loadAll();
    } catch (err) {
      notify(err.message);
    }
  };

  const summary = stats?.summary || {};

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Operations Dashboard</h1>
          <p className="text-sm text-slate-600">
            Fleet, route scheduling, seat inventory, bookings, and revenue analytics.
          </p>
        </div>
      </div>

      {banner && (
        <div className="mb-5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-800">
          {banner}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                active
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {loading && !stats ? (
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
      ) : (
        <>
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  {
                    label: 'Confirmed Revenue',
                    value: `$${Number(summary.confirmed_revenue || 0).toFixed(2)}`,
                    sub: `Net incl. cancellation fees: $${Number(summary.net_revenue || 0).toFixed(
                      2
                    )}`,
                    icon: DollarSign,
                    color: 'bg-emerald-50 text-emerald-600',
                  },
                  {
                    label: 'Total Bookings',
                    value: summary.total_bookings || 0,
                    sub: `${summary.confirmed_bookings || 0} confirmed · ${
                      summary.cancelled_bookings || 0
                    } cancelled`,
                    icon: Ticket,
                    color: 'bg-blue-50 text-blue-600',
                  },
                  {
                    label: 'Active Fleet & Routes',
                    value: `${summary.active_buses || 0} Buses`,
                    sub: `${summary.active_routes || 0} routes · ${
                      summary.scheduled_trips || 0
                    } schedules`,
                    icon: Bus,
                    color: 'bg-indigo-50 text-indigo-600',
                  },
                  {
                    label: 'Registered Users',
                    value: summary.total_users || 0,
                    sub: `${summary.seats_sold || 0} total seats sold`,
                    icon: Users,
                    color: 'bg-amber-50 text-amber-600',
                  },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        {kpi.label}
                      </span>
                      <div className={`rounded-xl p-2 ${kpi.color}`}>
                        <kpi.icon className="h-4 w-4" />
                      </div>
                    </div>
                    <p className="mt-2 text-2xl font-extrabold text-slate-900">{kpi.value}</p>
                    <p className="mt-1 text-xs text-slate-500">{kpi.sub}</p>
                  </div>
                ))}
              </div>

              <RevenueCharts
                revenueByDay={stats?.revenueByDay || []}
                topRoutes={stats?.topRoutes || []}
              />
            </div>
          )}

          {/* BUSES TAB */}
          {activeTab === 'buses' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <form
                onSubmit={handleSaveBus}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4 lg:col-span-4 h-fit"
              >
                <h2 className="text-base font-bold text-slate-900">
                  {busForm.id ? 'Edit Bus' : 'Add New Bus'}
                </h2>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Bus Number
                  </label>
                  <input
                    type="text"
                    required
                    value={busForm.busNumber}
                    onChange={(e) => setBusForm({ ...busForm, busNumber: e.target.value })}
                    placeholder="SL-601"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Bus Name
                  </label>
                  <input
                    type="text"
                    required
                    value={busForm.busName}
                    onChange={(e) => setBusForm({ ...busForm, busName: e.target.value })}
                    placeholder="Metro Express Shuttle"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Coach Type
                  </label>
                  <select
                    value={busForm.busType}
                    onChange={(e) => setBusForm({ ...busForm, busType: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="Express Coach">Express Coach</option>
                    <option value="Executive Shuttle">Executive Shuttle</option>
                    <option value="AC Sleeper">AC Sleeper</option>
                    <option value="AC Seater">AC Seater</option>
                    <option value="Standard">Standard</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Total Seats (8–60)
                  </label>
                  <input
                    type="number"
                    min={8}
                    max={60}
                    required
                    value={busForm.totalSeats}
                    onChange={(e) => setBusForm({ ...busForm, totalSeats: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    <Plus className="h-4 w-4" />
                    {busForm.id ? 'Update Bus' : 'Add Bus'}
                  </button>
                  {busForm.id && (
                    <button
                      type="button"
                      onClick={() =>
                        setBusForm({
                          id: null,
                          busNumber: '',
                          busName: '',
                          busType: 'Express Coach',
                          totalSeats: 36,
                        })
                      }
                      className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-8">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Number</th>
                        <th className="px-4 py-3">Bus Name</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">Seats</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {buses.map((b) => (
                        <tr key={b.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-mono font-semibold text-slate-800">
                            {b.bus_number}
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-900">{b.bus_name}</td>
                          <td className="px-4 py-3 text-slate-600">{b.bus_type}</td>
                          <td className="px-4 py-3 text-slate-700">{b.total_seats}</td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setBusForm({
                                  id: b.id,
                                  busNumber: b.bus_number,
                                  busName: b.bus_name,
                                  busType: b.bus_type,
                                  totalSeats: b.total_seats,
                                })
                              }
                              className="mr-2 rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteBus(b.id)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ROUTES TAB */}
          {activeTab === 'routes' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <form
                onSubmit={handleSaveRoute}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4 lg:col-span-4 h-fit"
              >
                <h2 className="text-base font-bold text-slate-900">
                  {routeForm.id ? 'Edit Route' : 'Create Route'}
                </h2>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Source</label>
                  <input
                    type="text"
                    required
                    value={routeForm.source}
                    onChange={(e) => setRouteForm({ ...routeForm, source: e.target.value })}
                    placeholder="Denver"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Destination
                  </label>
                  <input
                    type="text"
                    required
                    value={routeForm.destination}
                    onChange={(e) => setRouteForm({ ...routeForm, destination: e.target.value })}
                    placeholder="Boulder"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Distance (km)
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={routeForm.distanceKm}
                      onChange={(e) => setRouteForm({ ...routeForm, distanceKm: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Duration (mins)
                    </label>
                    <input
                      type="number"
                      min={1}
                      required
                      value={routeForm.estimatedDurationMinutes}
                      onChange={(e) =>
                        setRouteForm({ ...routeForm, estimatedDurationMinutes: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Base Fare ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={1}
                    required
                    value={routeForm.baseFare}
                    onChange={(e) => setRouteForm({ ...routeForm, baseFare: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                >
                  <Plus className="h-4 w-4" />
                  {routeForm.id ? 'Update Route' : 'Add Route'}
                </button>
              </form>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-8">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Corridor</th>
                        <th className="px-4 py-3">Distance</th>
                        <th className="px-4 py-3">Duration</th>
                        <th className="px-4 py-3">Base Fare</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {routes.map((r) => (
                        <tr key={r.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-semibold text-slate-900">
                            {r.source} → {r.destination}
                          </td>
                          <td className="px-4 py-3 text-slate-600">{r.distance_km} km</td>
                          <td className="px-4 py-3 text-slate-600">
                            {r.estimated_duration_minutes} min
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-900">
                            ${Number(r.base_fare).toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                setRouteForm({
                                  id: r.id,
                                  source: r.source,
                                  destination: r.destination,
                                  distanceKm: r.distance_km,
                                  estimatedDurationMinutes: r.estimated_duration_minutes,
                                  baseFare: r.base_fare,
                                })
                              }
                              className="mr-2 rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteRoute(r.id)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* SCHEDULES & SEATS TAB */}
          {activeTab === 'schedules' && (
            <div className="space-y-6">
              <form
                onSubmit={handleCreateSchedule}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <h2 className="mb-4 text-base font-bold text-slate-900">
                  Schedule a New Trip (Auto-generates Seat Map)
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Bus</label>
                    <select
                      value={scheduleForm.busId}
                      onChange={(e) => setScheduleForm({ ...scheduleForm, busId: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    >
                      {buses.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.bus_number} · {b.bus_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Route</label>
                    <select
                      value={scheduleForm.routeId}
                      onChange={(e) =>
                        setScheduleForm({ ...scheduleForm, routeId: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    >
                      {routes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.source} → {r.destination}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Date</label>
                    <input
                      type="date"
                      required
                      value={scheduleForm.travelDate}
                      onChange={(e) =>
                        setScheduleForm({ ...scheduleForm, travelDate: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Dep / Arr
                    </label>
                    <div className="flex gap-1.5">
                      <input
                        type="time"
                        required
                        value={scheduleForm.departureTime}
                        onChange={(e) =>
                          setScheduleForm({ ...scheduleForm, departureTime: e.target.value })
                        }
                        className="w-1/2 rounded-xl border border-slate-200 px-2 py-2 text-xs"
                      />
                      <input
                        type="time"
                        required
                        value={scheduleForm.arrivalTime}
                        onChange={(e) =>
                          setScheduleForm({ ...scheduleForm, arrivalTime: e.target.value })
                        }
                        className="w-1/2 rounded-xl border border-slate-200 px-2 py-2 text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Price/Seat ($)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min={1}
                      required
                      value={scheduleForm.pricePerSeat}
                      onChange={(e) =>
                        setScheduleForm({ ...scheduleForm, pricePerSeat: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                      + Add Schedule
                    </button>
                  </div>
                </div>
              </form>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Date & Time</th>
                        <th className="px-4 py-3">Route</th>
                        <th className="px-4 py-3">Bus</th>
                        <th className="px-4 py-3">Price</th>
                        <th className="px-4 py-3">Seats (Avail / Booked)</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {schedules.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50">
                          <td className="px-4 py-3">
                            <span className="font-semibold text-slate-900">{s.travel_date}</span>
                            <span className="block text-xs text-slate-500">
                              {s.departure_time} – {s.arrival_time}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-900">
                            {s.source} → {s.destination}
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {s.bus_number} · {s.bus_name}
                          </td>
                          <td className="px-4 py-3 font-bold text-slate-900">
                            ${Number(s.price_per_seat).toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <span className="font-semibold text-emerald-600">
                              {s.available_seats} open
                            </span>{' '}
                            / <span className="text-rose-600">{s.booked_seats} booked</span>
                            {s.blocked_seats > 0 && (
                              <span className="text-slate-500"> · {s.blocked_seats} blocked</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => openSeatManager(s.id)}
                              className="mr-2 inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                            >
                              <Armchair className="h-3.5 w-3.5" />
                              Seats
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSchedule(s.id)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* BOOKINGS TAB */}
          {activeTab === 'bookings' && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Ref</th>
                      <th className="px-4 py-3">Passenger</th>
                      <th className="px-4 py-3">Route & Date</th>
                      <th className="px-4 py-3">Seats</th>
                      <th className="px-4 py-3">Total</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {bookings.map((bk) => (
                      <tr key={bk.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono text-xs font-bold text-slate-800">
                          {bk.booking_reference}
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-medium text-slate-900">{bk.passenger_name}</span>
                          <span className="block text-xs text-slate-500">{bk.passenger_email}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-medium text-slate-800">
                            {bk.source} → {bk.destination}
                          </span>
                          <span className="block text-xs text-slate-500">
                            {bk.travel_date} · {bk.bus_number}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-700">
                          {bk.seat_numbers.join(', ')}
                        </td>
                        <td className="px-4 py-3 font-bold text-slate-900">
                          ${Number(bk.total_fare).toFixed(2)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${
                              bk.booking_status === 'confirmed'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {bk.booking_status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CANCELLATIONS TAB */}
          {activeTab === 'cancellations' && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Booking Ref</th>
                      <th className="px-4 py-3">Passenger</th>
                      <th className="px-4 py-3">Route</th>
                      <th className="px-4 py-3">Released Seats</th>
                      <th className="px-4 py-3">Refund</th>
                      <th className="px-4 py-3">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {cancellations.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono text-xs font-bold text-slate-800">
                          {c.booking_reference}
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-medium text-slate-900">{c.passenger_name}</span>
                          <span className="block text-xs text-slate-500">{c.passenger_email}</span>
                        </td>
                        <td className="px-4 py-3 text-slate-700">
                          {c.source} → {c.destination} ({c.travel_date})
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-800">
                          {c.seat_numbers.join(', ')}
                        </td>
                        <td className="px-4 py-3">
                          <span className="font-bold text-rose-600">
                            ${Number(c.refund_amount).toFixed(2)}
                          </span>
                          <span className="block text-xs text-slate-500">
                            {c.refund_percentage}% of ${Number(c.original_fare).toFixed(2)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">{c.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* USERS TAB */}
          {activeTab === 'users' && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Passenger</th>
                      <th className="px-4 py-3">Phone</th>
                      <th className="px-4 py-3">Bookings</th>
                      <th className="px-4 py-3">Total Spent</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3">
                          <span className="font-semibold text-slate-900">{u.full_name}</span>
                          <span className="block text-xs text-slate-500">{u.email}</span>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{u.phone}</td>
                        <td className="px-4 py-3 text-slate-700">{u.total_bookings}</td>
                        <td className="px-4 py-3 font-bold text-slate-900">
                          ${Number(u.total_spent).toFixed(2)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              u.is_active
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {u.is_active ? 'Active' : 'Suspended'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleToggleUserActive(u)}
                            className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            {u.is_active ? 'Suspend' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Admin Seat Manager Modal */}
      {seatModal.open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-950/60 p-4 py-8">
          <div className="relative my-auto w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setSeatModal({ open: false, schedule: null, seats: [] })}
              className="absolute right-4 top-4 rounded-full bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="mb-4">
              <h3 className="text-lg font-bold text-slate-900">
                {seatModal.schedule?.source} → {seatModal.schedule?.destination}
              </h3>
              <p className="text-xs text-slate-500">
                {seatModal.schedule?.bus_name} ({seatModal.schedule?.bus_number}) ·{' '}
                {seatModal.schedule?.travel_date} {seatModal.schedule?.departure_time}
              </p>
            </div>
            <SeatLayout
              seats={seatModal.seats}
              layoutConfig={seatModal.schedule?.seat_layout_config}
              adminMode
              onToggleSeat={handleToggleSeatBlock}
            />
          </div>
        </div>
      )}
    </div>
  );
}
