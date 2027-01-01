const crypto = require('crypto');
const { query, withTransaction } = require('../config/db');
const { AppError } = require('../middleware/errorHandler');

function generateBookingReference() {
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  const year = new Date().getFullYear();
  return `SWL-${year}-${suffix}`;
}

function generateTransactionId() {
  return `TXN-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
}

function computeRefundRule(travelDateStr, departureTimeStr, cancelledByRole = 'user') {
  if (cancelledByRole === 'admin') {
    return { refundPercentage: 100, ruleLabel: 'Full refund (Operator/Admin cancellation)' };
  }
  const departureDate = new Date(`${travelDateStr}T${departureTimeStr}:00`);
  const hoursUntilDeparture = (departureDate.getTime() - Date.now()) / (1000 * 60 * 60);

  if (hoursUntilDeparture >= 24) {
    return { refundPercentage: 90, ruleLabel: '90% refund (24+ hours before departure)' };
  }
  if (hoursUntilDeparture >= 6) {
    return { refundPercentage: 75, ruleLabel: '75% refund (6-24 hours before departure)' };
  }
  return { refundPercentage: 50, ruleLabel: '50% refund (Under 6 hours before departure)' };
}

async function createBooking({
  userId,
  scheduleId,
  seatNumbers,
  passengerName,
  passengerEmail,
  passengerPhone,
  paymentMethod = 'card',
}) {
  const uniqueSeats = [...new Set(seatNumbers.map((s) => s.trim().toUpperCase()))];
  if (uniqueSeats.length === 0) {
    throw new AppError('Select at least one seat to book', 400);
  }
  if (uniqueSeats.length > 10) {
    throw new AppError('You can book at most 10 seats per reservation', 400);
  }

  return withTransaction(async (client) => {
    const schedRes = await client.query(
      `SELECT s.id, TO_CHAR(s.travel_date, 'YYYY-MM-DD') AS travel_date,
              TO_CHAR(s.departure_time, 'HH24:MI') AS departure_time,
              TO_CHAR(s.arrival_time, 'HH24:MI') AS arrival_time,
              s.price_per_seat::float AS price_per_seat, s.status,
              b.bus_number, b.bus_name, b.bus_type,
              r.source, r.destination, r.distance_km::float AS distance_km, r.estimated_duration_minutes
       FROM schedules s
       JOIN buses b ON b.id = s.bus_id
       JOIN routes r ON r.id = s.route_id
       WHERE s.id = $1`,
      [scheduleId]
    );

    if (schedRes.rows.length === 0) {
      throw new AppError('Schedule not found', 404);
    }

    const schedule = schedRes.rows[0];
    if (schedule.status !== 'scheduled') {
      throw new AppError(`Cannot book seats for a ${schedule.status} schedule`, 400);
    }

    // Lock the requested seat rows in deterministic order to prevent deadlocks and double booking
    const seatRes = await client.query(
      `SELECT id, seat_number, status
       FROM seats
       WHERE schedule_id = $1 AND seat_number = ANY($2)
       ORDER BY id ASC
       FOR UPDATE`,
      [scheduleId, uniqueSeats]
    );

    if (seatRes.rows.length !== uniqueSeats.length) {
      const found = new Set(seatRes.rows.map((r) => r.seat_number));
      const missing = uniqueSeats.filter((s) => !found.has(s));
      throw new AppError(`Invalid seat number(s): ${missing.join(', ')}`, 400);
    }

    const unavailable = seatRes.rows.filter((s) => s.status !== 'available');
    if (unavailable.length > 0) {
      throw new AppError(
        `Seat(s) ${unavailable.map((s) => s.seat_number).join(', ')} are no longer available`,
        409
      );
    }

    const seatIds = seatRes.rows.map((s) => s.id);
    const pricePerSeat = Number(schedule.price_per_seat);
    const totalFare = Number((pricePerSeat * uniqueSeats.length).toFixed(2));
    const bookingReference = generateBookingReference();
    const transactionId = generateTransactionId();

    const bookingInsert = await client.query(
      `INSERT INTO bookings (
         booking_reference, user_id, schedule_id, seat_numbers, seat_ids,
         num_seats, price_per_seat, total_fare,
         passenger_name, passenger_email, passenger_phone, booking_status
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, 'confirmed')
       RETURNING id, booking_reference, user_id, schedule_id, seat_numbers, seat_ids,
                 num_seats, price_per_seat::float AS price_per_seat, total_fare::float AS total_fare,
                 passenger_name, passenger_email, passenger_phone, booking_status, created_at`,
      [
        bookingReference,
        userId,
        scheduleId,
        uniqueSeats,
        seatIds,
        uniqueSeats.length,
        pricePerSeat,
        totalFare,
        passengerName.trim(),
        passengerEmail.trim().toLowerCase(),
        passengerPhone.trim(),
      ]
    );

    const booking = bookingInsert.rows[0];

    await client.query(
      `UPDATE seats
       SET status = 'booked', booking_id = $1
       WHERE id = ANY($2)`,
      [booking.id, seatIds]
    );

    const paymentInsert = await client.query(
      `INSERT INTO payments (booking_id, user_id, amount, payment_method, payment_status, transaction_id)
       VALUES ($1, $2, $3, $4, 'paid', $5)
       RETURNING id, amount::float AS amount, payment_method, payment_status, transaction_id, paid_at`,
      [booking.id, userId, totalFare, paymentMethod, transactionId]
    );

    return {
      ...booking,
      schedule,
      payment: paymentInsert.rows[0],
    };
  });
}

async function getUserBookings(userId) {
  const result = await query(
    `SELECT
       bk.id,
       bk.booking_reference,
       bk.schedule_id,
       bk.seat_numbers,
       bk.num_seats,
       bk.price_per_seat::float AS price_per_seat,
       bk.total_fare::float AS total_fare,
       bk.passenger_name,
       bk.passenger_email,
       bk.passenger_phone,
       bk.booking_status,
       bk.created_at,
       TO_CHAR(s.travel_date, 'YYYY-MM-DD') AS travel_date,
       TO_CHAR(s.departure_time, 'HH24:MI') AS departure_time,
       TO_CHAR(s.arrival_time, 'HH24:MI') AS arrival_time,
       s.status AS schedule_status,
       b.bus_number,
       b.bus_name,
       b.bus_type,
       r.source,
       r.destination,
       r.distance_km::float AS distance_km,
       r.estimated_duration_minutes,
       p.payment_method,
       p.payment_status,
       p.transaction_id,
       c.refund_percentage::float AS refund_percentage,
       c.refund_amount::float AS refund_amount,
       c.reason AS cancellation_reason,
       c.cancelled_at
     FROM bookings bk
     JOIN schedules s ON s.id = bk.schedule_id
     JOIN buses b ON b.id = s.bus_id
     JOIN routes r ON r.id = s.route_id
     LEFT JOIN payments p ON p.booking_id = bk.id
     LEFT JOIN cancellations c ON c.booking_id = bk.id
     WHERE bk.user_id = $1
     ORDER BY bk.created_at DESC`,
    [userId]
  );

  return result.rows;
}

async function getBookingById(bookingId, requester) {
  const result = await query(
    `SELECT
       bk.*,
       bk.price_per_seat::float AS price_per_seat,
       bk.total_fare::float AS total_fare,
       TO_CHAR(s.travel_date, 'YYYY-MM-DD') AS travel_date,
       TO_CHAR(s.departure_time, 'HH24:MI') AS departure_time,
       TO_CHAR(s.arrival_time, 'HH24:MI') AS arrival_time,
       s.status AS schedule_status,
       b.bus_number,
       b.bus_name,
       b.bus_type,
       r.source,
       r.destination,
       r.distance_km::float AS distance_km,
       r.estimated_duration_minutes,
       p.payment_method,
       p.payment_status,
       p.transaction_id,
       c.refund_percentage::float AS refund_percentage,
       c.refund_amount::float AS refund_amount,
       c.reason AS cancellation_reason,
       c.cancelled_at
     FROM bookings bk
     JOIN schedules s ON s.id = bk.schedule_id
     JOIN buses b ON b.id = s.bus_id
     JOIN routes r ON r.id = s.route_id
     LEFT JOIN payments p ON p.booking_id = bk.id
     LEFT JOIN cancellations c ON c.booking_id = bk.id
     WHERE bk.id = $1`,
    [bookingId]
  );

  if (result.rows.length === 0) {
    throw new AppError('Booking not found', 404);
  }

  const booking = result.rows[0];
  if (requester.accountType !== 'admin' && booking.user_id !== requester.id) {
    throw new AppError('Not authorized to view this booking', 403);
  }
  return booking;
}

async function cancelBooking(bookingId, requester, reason = 'Cancelled by passenger') {
  return withTransaction(async (client) => {
    const bkRes = await client.query(
      `SELECT * FROM bookings WHERE id = $1 FOR UPDATE`,
      [bookingId]
    );

    if (bkRes.rows.length === 0) {
      throw new AppError('Booking not found', 404);
    }

    const booking = bkRes.rows[0];
    if (requester.accountType !== 'admin' && booking.user_id !== requester.id) {
      throw new AppError('Not authorized to cancel this booking', 403);
    }

    if (booking.booking_status === 'cancelled') {
      throw new AppError('This booking has already been cancelled', 400);
    }

    const schedRes = await client.query(
      `SELECT id, TO_CHAR(travel_date, 'YYYY-MM-DD') AS travel_date,
              TO_CHAR(departure_time, 'HH24:MI') AS departure_time, status
       FROM schedules WHERE id = $1`,
      [booking.schedule_id]
    );
    const schedule = schedRes.rows[0];

    if (schedule && ['departed', 'completed'].includes(schedule.status)) {
      throw new AppError('Cannot cancel a booking for a bus that has already departed', 400);
    }

    const { refundPercentage, ruleLabel } = computeRefundRule(
      schedule.travel_date,
      schedule.departure_time,
      requester.accountType
    );
    const refundAmount = Number(((Number(booking.total_fare) * refundPercentage) / 100).toFixed(2));

    // Release seats atomically
    await client.query(
      `UPDATE seats
       SET status = 'available', booking_id = NULL
       WHERE schedule_id = $1 AND (booking_id = $2 OR id = ANY($3)) AND status = 'booked'`,
      [booking.schedule_id, booking.id, booking.seat_ids]
    );

    await client.query(
      `UPDATE bookings
       SET booking_status = 'cancelled', updated_at = NOW()
       WHERE id = $1`,
      [booking.id]
    );

    await client.query(
      `UPDATE payments
       SET payment_status = 'refunded'
       WHERE booking_id = $1`,
      [booking.id]
    );

    const cancelRes = await client.query(
      `INSERT INTO cancellations (
         booking_id, user_id, cancelled_by_role, reason, refund_percentage, refund_amount, seats_released
       )
       VALUES ($1, $2, $3, $4, $5, $6, TRUE)
       RETURNING id, booking_id, cancelled_by_role, reason,
                 refund_percentage::float AS refund_percentage,
                 refund_amount::float AS refund_amount,
                 seats_released, cancelled_at`,
      [
        booking.id,
        booking.user_id,
        requester.accountType,
        reason?.trim() || 'Cancelled by passenger',
        refundPercentage,
        refundAmount,
      ]
    );

    return {
      bookingId: booking.id,
      bookingReference: booking.booking_reference,
      bookingStatus: 'cancelled',
      releasedSeats: booking.seat_numbers,
      ruleApplied: ruleLabel,
      cancellation: cancelRes.rows[0],
    };
  });
}

module.exports = {
  createBooking,
  getUserBookings,
  getBookingById,
  cancelBooking,
};
