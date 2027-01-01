import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Bus, Calendar, Clock } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import SeatLayout from '../components/SeatLayout';
import BookingSummary from '../components/BookingSummary';
import TicketModal from '../components/TicketModal';

export default function BookingPage() {
  const { scheduleId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const [schedule, setSchedule] = useState(null);
  const [seats, setSeats] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  const [passengerName, setPassengerName] = useState('');
  const [passengerEmail, setPassengerEmail] = useState('');
  const [passengerPhone, setPassengerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('card');

  const fetchSeats = async () => {
    setLoading(true);
    try {
      const data = await apiRequest(`/schedules/${scheduleId}/seats`);
      setSchedule(data.schedule);
      setSeats(data.seats || []);
    } catch (err) {
      setError(err.message || 'Failed to load seat map');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSeats();
  }, [scheduleId]);

  useEffect(() => {
    if (user && user.accountType === 'user') {
      setPassengerName((prev) => prev || user.full_name || '');
      setPassengerEmail((prev) => prev || user.email || '');
      setPassengerPhone((prev) => prev || user.phone || '');
    }
  }, [user]);

  const handleToggleSeat = (seat) => {
    setError('');
    setSelectedSeats((prev) =>
      prev.includes(seat.seat_number)
        ? prev.filter((s) => s !== seat.seat_number)
        : [...prev, seat.seat_number]
    );
  };

  const handleBookingSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!user) {
      navigate('/login', { state: { from: location } });
      return;
    }

    if (user.accountType !== 'user') {
      setError('Please sign in with a passenger account to create bookings.');
      return;
    }

    if (selectedSeats.length === 0) {
      setError('Please select at least one available seat.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest('/bookings', {
        method: 'POST',
        body: {
          scheduleId: Number(scheduleId),
          seatNumbers: selectedSeats,
          passengerName,
          passengerEmail,
          passengerPhone,
          paymentMethod,
        },
      });
      setConfirmedBooking(res.booking);
      setSelectedSeats([]);
      await fetchSeats();
    } catch (err) {
      setError(err.message || 'Could not complete reservation');
      await fetchSeats();
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
      </div>
    );
  }

  if (!schedule) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <p className="text-rose-600 font-semibold">{error || 'Schedule not found'}</p>
        <Link to="/search" className="mt-4 inline-block text-sm font-semibold text-blue-600">
          ← Back to Search
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/search"
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Bus Results
      </Link>

      {/* Schedule Header Card */}
      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                {schedule.bus_type}
              </span>
              <span className="font-mono text-xs text-slate-500">{schedule.bus_number}</span>
            </div>
            <h1 className="mt-1.5 text-2xl font-bold text-slate-900">
              {schedule.source} → {schedule.destination}
            </h1>
            <p className="text-sm text-slate-600">{schedule.bus_name}</p>
          </div>

          <div className="flex flex-wrap gap-4 text-sm">
            <div className="rounded-xl bg-slate-50 px-4 py-2.5">
              <span className="flex items-center gap-1 text-xs text-slate-500">
                <Calendar className="h-3.5 w-3.5" /> Date
              </span>
              <p className="font-bold text-slate-900">{schedule.travel_date}</p>
            </div>
            <div className="rounded-xl bg-slate-50 px-4 py-2.5">
              <span className="flex items-center gap-1 text-xs text-slate-500">
                <Clock className="h-3.5 w-3.5" /> Schedule
              </span>
              <p className="font-bold text-slate-900">
                {schedule.departure_time} – {schedule.arrival_time}
              </p>
            </div>
            <div className="rounded-xl bg-blue-50 px-4 py-2.5">
              <span className="flex items-center gap-1 text-xs text-blue-700">
                <Bus className="h-3.5 w-3.5" /> Fare
              </span>
              <p className="font-extrabold text-blue-700">
                ${Number(schedule.price_per_seat).toFixed(2)} / seat
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Two-Column Booking Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <SeatLayout
            seats={seats}
            selectedSeats={selectedSeats}
            onToggleSeat={handleToggleSeat}
            layoutConfig={schedule.seat_layout_config}
          />
        </div>

        <div className="lg:col-span-5">
          <BookingSummary
            schedule={schedule}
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
            error={error}
            onSubmit={handleBookingSubmit}
            isAuthenticated={Boolean(user)}
          />
        </div>
      </div>

      <TicketModal
        booking={confirmedBooking}
        onClose={() => {
          setConfirmedBooking(null);
          navigate('/bookings');
        }}
      />
    </div>
  );
}
