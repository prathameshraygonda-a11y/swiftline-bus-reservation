import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ticket, Calendar, Ban, Eye, AlertTriangle } from 'lucide-react';
import { apiRequest } from '../api/client';
import TicketModal from '../components/TicketModal';

export default function BookingsHistoryPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTicket, setActiveTicket] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('Change of travel plans');
  const [cancelling, setCancelling] = useState(false);
  const [feedback, setFeedback] = useState('');

  const loadBookings = () => {
    setLoading(true);
    apiRequest('/bookings/my')
      .then((res) => setBookings(res.bookings || []))
      .catch(() => setBookings([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const handleConfirmCancel = async (e) => {
    e.preventDefault();
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const res = await apiRequest(`/bookings/${cancelTarget.id}/cancel`, {
        method: 'POST',
        body: { reason: cancelReason },
      });
      setFeedback(
        `Booking ${res.bookingReference} cancelled. Seats (${res.releasedSeats.join(
          ', '
        )}) released. Refund: $${Number(res.cancellation.refund_amount).toFixed(2)} (${
          res.cancellation.refund_percentage
        }%).`
      );
      setCancelTarget(null);
      loadBookings();
    } catch (err) {
      setFeedback(err.message || 'Cancellation failed');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Bookings & Tickets</h1>
          <p className="mt-1 text-sm text-slate-600">
            View boarding passes, fare receipts, or cancel reservations according to refund policy.
          </p>
        </div>
        <Link
          to="/search"
          className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Book New Trip
        </Link>
      </div>

      {feedback && (
        <div className="mb-5 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-medium text-blue-800">
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <Ticket className="mx-auto h-10 w-10 text-slate-400" />
          <h3 className="mt-3 text-base font-bold text-slate-900">No bookings yet</h3>
          <p className="mt-1 text-sm text-slate-500">
            Search available routes and select your preferred seats to get started.
          </p>
          <Link
            to="/search"
            className="mt-4 inline-block rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
          >
            Find Buses
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((bk) => {
            const isConfirmed = bk.booking_status === 'confirmed';
            return (
              <div
                key={bk.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:flex-row md:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-700">
                      {bk.booking_reference}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${
                        isConfirmed
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {bk.booking_status}
                    </span>
                    <span className="text-xs text-slate-500">
                      {bk.bus_name} ({bk.bus_number})
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900">
                    {bk.source} → {bk.destination}
                  </h3>

                  <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      {bk.travel_date} · {bk.departure_time} – {bk.arrival_time}
                    </span>
                    <span>
                      Seats: <strong className="text-slate-900">{bk.seat_numbers.join(', ')}</strong>
                    </span>
                    <span>
                      Payment:{' '}
                      <strong className="uppercase text-slate-900">{bk.payment_status}</strong>
                    </span>
                  </div>

                  {!isConfirmed && bk.refund_amount != null && (
                    <p className="text-xs font-medium text-rose-600">
                      Refund processed: ${Number(bk.refund_amount).toFixed(2)} (
                      {bk.refund_percentage}%) · Reason: {bk.cancellation_reason}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3 md:border-t-0 md:pt-0">
                  <div className="mr-2 text-left md:text-right">
                    <span className="block text-xs text-slate-500">Total Fare</span>
                    <span className="text-xl font-extrabold text-slate-900">
                      ${Number(bk.total_fare).toFixed(2)}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTicket(bk)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Eye className="h-4 w-4" />
                    Ticket
                  </button>

                  {isConfirmed && (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(bk)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                    >
                      <Ban className="h-4 w-4" />
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <TicketModal booking={activeTicket} onClose={() => setActiveTicket(null)} />

      {/* Cancel Confirmation Dialog */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={handleConfirmCancel}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center gap-2.5 text-rose-600">
              <AlertTriangle className="h-6 w-6" />
              <h3 className="text-lg font-bold text-slate-900">Cancel Reservation?</h3>
            </div>
            <p className="text-sm text-slate-600">
              Cancelling <strong>{cancelTarget.booking_reference}</strong> will release seats{' '}
              <strong>{cancelTarget.seat_numbers.join(', ')}</strong> immediately and issue a
              refund per departure-window policy (90% ≥24h, 75% ≥6h, 50% &lt;6h).
            </p>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Cancellation Reason
              </label>
              <input
                type="text"
                required
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="flex-1 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700"
              >
                Keep Booking
              </button>
              <button
                type="submit"
                disabled={cancelling}
                className="flex-1 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
              >
                {cancelling ? 'Cancelling...' : 'Confirm Cancel'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
