import { CheckCircle2, Printer, X, Bus, Calendar, MapPin, Ticket } from 'lucide-react';

export default function TicketModal({ booking, onClose }) {
  if (!booking) return null;

  const schedule = booking.schedule || booking;
  const seats = Array.isArray(booking.seat_numbers) ? booking.seat_numbers : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-6 py-5 text-white">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 rounded-full bg-white/15 p-1.5 text-white hover:bg-white/25"
            aria-label="Close confirmation modal"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-7 w-7 text-emerald-300" />
            <div>
              <h3 className="text-lg font-bold">Booking Confirmed</h3>
              <p className="text-xs text-blue-100">
                Reference: <span className="font-mono font-bold">{booking.booking_reference}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="space-y-4 p-6">
          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div>
              <span className="text-xs font-semibold uppercase text-slate-500">From</span>
              <p className="text-lg font-bold text-slate-900">{schedule.source}</p>
              <p className="text-xs text-slate-600">{schedule.departure_time}</p>
            </div>
            <div className="flex flex-col items-center text-blue-600">
              <Bus className="h-5 w-5" />
              <span className="mt-1 text-[11px] font-semibold text-slate-500">
                {schedule.bus_number}
              </span>
            </div>
            <div className="text-right">
              <span className="text-xs font-semibold uppercase text-slate-500">To</span>
              <p className="text-lg font-bold text-slate-900">{schedule.destination}</p>
              <p className="text-xs text-slate-600">{schedule.arrival_time}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <span className="flex items-center gap-1 text-xs text-slate-500">
                <Calendar className="h-3.5 w-3.5" /> Travel Date
              </span>
              <p className="mt-1 font-semibold text-slate-900">{schedule.travel_date}</p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <span className="flex items-center gap-1 text-xs text-slate-500">
                <Ticket className="h-3.5 w-3.5" /> Seat(s)
              </span>
              <p className="mt-1 font-semibold text-slate-900">{seats.join(', ')}</p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <span className="flex items-center gap-1 text-xs text-slate-500">
                <MapPin className="h-3.5 w-3.5" /> Passenger
              </span>
              <p className="mt-1 font-semibold text-slate-900">{booking.passenger_name}</p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <span className="text-xs text-slate-500">Total Fare Paid</span>
              <p className="mt-1 text-base font-extrabold text-emerald-600">
                ${Number(booking.total_fare).toFixed(2)}
              </p>
            </div>
          </div>

          {booking.payment?.transaction_id || booking.transaction_id ? (
            <p className="text-center text-xs text-slate-500">
              Transaction ID:{' '}
              <span className="font-mono font-semibold text-slate-700">
                {booking.payment?.transaction_id || booking.transaction_id}
              </span>
            </p>
          ) : null}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-4 w-4" />
              Print Ticket
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
