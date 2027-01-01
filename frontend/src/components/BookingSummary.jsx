import { CreditCard, Lock, Receipt } from 'lucide-react';

export default function BookingSummary({
  schedule,
  selectedSeats = [],
  passengerName,
  setPassengerName,
  passengerEmail,
  setPassengerEmail,
  passengerPhone,
  setPassengerPhone,
  paymentMethod,
  setPaymentMethod,
  submitting,
  error,
  onSubmit,
  isAuthenticated,
}) {
  const pricePerSeat = Number(schedule?.price_per_seat || 0);
  const numSeats = selectedSeats.length;
  const totalFare = (pricePerSeat * numSeats).toFixed(2);

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-5"
    >
      <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
        <Receipt className="h-5 w-5 text-blue-600" />
        <h3 className="text-base font-bold text-slate-900">Booking Summary & Fare</h3>
      </div>

      {/* Fare Calculation Breakdown */}
      <div className="rounded-xl bg-slate-50 p-4 space-y-2.5 text-sm">
        <div className="flex justify-between text-slate-600">
          <span>Route</span>
          <span className="font-semibold text-slate-900">
            {schedule?.source} → {schedule?.destination}
          </span>
        </div>
        <div className="flex justify-between text-slate-600">
          <span>Travel Date & Time</span>
          <span className="font-medium text-slate-900">
            {schedule?.travel_date} · {schedule?.departure_time}
          </span>
        </div>
        <div className="flex justify-between text-slate-600">
          <span>Ticket Price (per seat)</span>
          <span className="font-semibold text-slate-900">${pricePerSeat.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-slate-600">
          <span>Selected Seats</span>
          <span className="font-semibold text-slate-900">
            {numSeats > 0 ? selectedSeats.join(', ') : 'None selected'}
          </span>
        </div>
        <div className="flex justify-between text-slate-600">
          <span>Number of Seats</span>
          <span className="font-semibold text-slate-900">{numSeats}</span>
        </div>

        <div className="border-t border-slate-200 pt-2.5 flex items-center justify-between">
          <div>
            <span className="block text-sm font-bold text-slate-900">Total Amount</span>
            <span className="text-[11px] text-slate-500">
              {numSeats} × ${pricePerSeat.toFixed(2)}
            </span>
          </div>
          <span className="text-2xl font-extrabold text-blue-600">${totalFare}</span>
        </div>
      </div>

      {/* Passenger Details */}
      <div className="space-y-3">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Passenger Contact Details
        </h4>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Full Name</label>
          <input
            type="text"
            required
            value={passengerName}
            onChange={(e) => setPassengerName(e.target.value)}
            placeholder="Alex Morgan"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Email</label>
            <input
              type="email"
              required
              value={passengerEmail}
              onChange={(e) => setPassengerEmail(e.target.value)}
              placeholder="alex@example.com"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Phone</label>
            <input
              type="tel"
              required
              value={passengerPhone}
              onChange={(e) => setPassengerPhone(e.target.value)}
              placeholder="+1-555-0142"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>
      </div>

      {/* Payment Method */}
      <div>
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-500">
          Payment Method
        </label>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { id: 'card', label: 'Card' },
            { id: 'upi', label: 'UPI' },
            { id: 'netbanking', label: 'Bank' },
            { id: 'wallet', label: 'Wallet' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setPaymentMethod(m.id)}
              className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                paymentMethod === m.id
                  ? 'border-blue-600 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting || numSeats === 0}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
      >
        {isAuthenticated ? (
          <>
            <CreditCard className="h-4 w-4" />
            {submitting
              ? 'Confirming Reservation...'
              : `Confirm & Pay $${totalFare}`}
          </>
        ) : (
          <>
            <Lock className="h-4 w-4" />
            Sign In to Confirm Booking
          </>
        )}
      </button>
    </form>
  );
}
