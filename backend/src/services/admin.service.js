const { query, withTransaction } = require('../config/db');
const { AppError } = require('../middleware/errorHandler');
const { generateSeatsForSchedule } = require('../db/seed');

async function getDashboardStats() {
  const [summaryRes, revenueByDayRes, topRoutesRes, busUtilizationRes] = await Promise.all([
    query(`
      SELECT
        (SELECT COALESCE(SUM(total_fare), 0)::float FROM bookings WHERE booking_status = 'confirmed') AS confirmed_revenue,
        (SELECT COALESCE(SUM(total_fare), 0)::float FROM bookings) AS gross_revenue,
        (SELECT COALESCE(SUM(refund_amount), 0)::float FROM cancellations) AS total_refunds,
        (SELECT COUNT(*)::int FROM bookings) AS total_bookings,
        (SELECT COUNT(*)::int FROM bookings WHERE booking_status = 'confirmed') AS confirmed_bookings,
        (SELECT COUNT(*)::int FROM bookings WHERE booking_status = 'cancelled') AS cancelled_bookings,
        (SELECT COALESCE(SUM(num_seats), 0)::int FROM bookings WHERE booking_status = 'confirmed') AS seats_sold,
        (SELECT COUNT(*)::int FROM buses WHERE is_active = TRUE) AS active_buses,
        (SELECT COUNT(*)::int FROM routes WHERE is_active = TRUE) AS active_routes,
        (SELECT COUNT(*)::int FROM schedules WHERE status = 'scheduled') AS scheduled_trips,
        (SELECT COUNT(*)::int FROM users) AS total_users
    `),
    query(`
      SELECT
        TO_CHAR(s.travel_date, 'YYYY-MM-DD') AS date,
        COALESCE(SUM(bk.total_fare) FILTER (WHERE bk.booking_status = 'confirmed'), 0)::float AS revenue,
        COUNT(bk.id) FILTER (WHERE bk.booking_status = 'confirmed')::int AS bookings
      FROM schedules s
      LEFT JOIN bookings bk ON bk.schedule_id = s.id
      GROUP BY s.travel_date
      ORDER BY s.travel_date ASC
      LIMIT 10
    `),
    query(`
      SELECT
        CONCAT(r.source, ' -> ', r.destination) AS route_name,
        COUNT(bk.id)::int AS booking_count,
        COALESCE(SUM(bk.total_fare) FILTER (WHERE bk.booking_status = 'confirmed'), 0)::float AS revenue
      FROM routes r
      LEFT JOIN schedules s ON s.route_id = r.id
      LEFT JOIN bookings bk ON bk.schedule_id = s.id
      GROUP BY r.id, r.source, r.destination
      ORDER BY revenue DESC, booking_count DESC
      LIMIT 6
    `),
    query(`
      SELECT
        b.bus_type,
        COUNT(DISTINCT b.id)::int AS bus_count,
        COUNT(st.id) FILTER (WHERE st.status = 'booked')::int AS booked_seats,
        COUNT(st.id)::int AS total_capacity
      FROM buses b
      LEFT JOIN schedules s ON s.bus_id = b.id AND s.status = 'scheduled'
      LEFT JOIN seats st ON st.schedule_id = s.id
      GROUP BY b.bus_type
      ORDER BY booked_seats DESC
    `),
  ]);

  const summary = summaryRes.rows[0];
  summary.net_revenue = Number((summary.gross_revenue - summary.total_refunds).toFixed(2));

  return {
    summary,
    revenueByDay: revenueByDayRes.rows,
    topRoutes: topRoutesRes.rows,
    busUtilization: busUtilizationRes.rows,
  };
}

// --- Buses ---
async function listBuses() {
  const res = await query('SELECT * FROM buses ORDER BY id DESC');
  return res.rows;
}

async function createBus(data) {
  const cols = Number(data.cols) || 4;
  const rows = Math.ceil(data.totalSeats / cols);
  const layoutConfig = { cols, rows, aisleAfterCol: Math.floor(cols / 2) };

  const res = await query(
    `INSERT INTO buses (bus_number, bus_name, bus_type, operator_name, total_seats, seat_layout_config, amenities)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)
     RETURNING *`,
    [
      data.busNumber.trim().toUpperCase(),
      data.busName.trim(),
      data.busType,
      data.operatorName?.trim() || 'SwiftLine Transit',
      data.totalSeats,
      JSON.stringify(layoutConfig),
      data.amenities?.length ? data.amenities : ['WiFi', 'AC', 'USB Charging'],
    ]
  );
  return res.rows[0];
}

async function updateBus(id, data) {
  const existing = await query('SELECT * FROM buses WHERE id = $1', [id]);
  if (existing.rows.length === 0) throw new AppError('Bus not found', 404);
  const cur = existing.rows[0];

  const totalSeats = data.totalSeats ?? cur.total_seats;
  const cols = Number(data.cols) || cur.seat_layout_config?.cols || 4;
  const layoutConfig = { cols, rows: Math.ceil(totalSeats / cols), aisleAfterCol: Math.floor(cols / 2) };

  const res = await query(
    `UPDATE buses
     SET bus_number = $1, bus_name = $2, bus_type = $3, operator_name = $4,
         total_seats = $5, seat_layout_config = $6::jsonb, amenities = $7, is_active = $8
     WHERE id = $9
     RETURNING *`,
    [
      data.busNumber?.trim().toUpperCase() || cur.bus_number,
      data.busName?.trim() || cur.bus_name,
      data.busType || cur.bus_type,
      data.operatorName?.trim() || cur.operator_name,
      totalSeats,
      JSON.stringify(layoutConfig),
      data.amenities ?? cur.amenities,
      data.isActive ?? cur.is_active,
      id,
    ]
  );
  return res.rows[0];
}

async function deleteBus(id) {
  const res = await query('DELETE FROM buses WHERE id = $1 RETURNING id', [id]);
  if (res.rows.length === 0) throw new AppError('Bus not found', 404);
  return { deleted: true, id: Number(id) };
}

// --- Routes ---
async function listRoutes() {
  const res = await query(
    `SELECT id, source, destination, distance_km::float AS distance_km,
            estimated_duration_minutes, base_fare::float AS base_fare, is_active, created_at
     FROM routes ORDER BY id DESC`
  );
  return res.rows;
}

async function createRoute(data) {
  if (data.source.trim().toLowerCase() === data.destination.trim().toLowerCase()) {
    throw new AppError('Source and destination must be different', 400);
  }
  const res = await query(
    `INSERT INTO routes (source, destination, distance_km, estimated_duration_minutes, base_fare)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, source, destination, distance_km::float AS distance_km,
               estimated_duration_minutes, base_fare::float AS base_fare, is_active, created_at`,
    [data.source.trim(), data.destination.trim(), data.distanceKm, data.estimatedDurationMinutes, data.baseFare]
  );
  return res.rows[0];
}

async function updateRoute(id, data) {
  const existing = await query('SELECT * FROM routes WHERE id = $1', [id]);
  if (existing.rows.length === 0) throw new AppError('Route not found', 404);
  const cur = existing.rows[0];

  const source = data.source?.trim() || cur.source;
  const destination = data.destination?.trim() || cur.destination;
  if (source.toLowerCase() === destination.toLowerCase()) {
    throw new AppError('Source and destination must be different', 400);
  }

  const res = await query(
    `UPDATE routes
     SET source = $1, destination = $2, distance_km = $3,
         estimated_duration_minutes = $4, base_fare = $5, is_active = $6
     WHERE id = $7
     RETURNING id, source, destination, distance_km::float AS distance_km,
               estimated_duration_minutes, base_fare::float AS base_fare, is_active, created_at`,
    [
      source,
      destination,
      data.distanceKm ?? cur.distance_km,
      data.estimatedDurationMinutes ?? cur.estimated_duration_minutes,
      data.baseFare ?? cur.base_fare,
      data.isActive ?? cur.is_active,
      id,
    ]
  );
  return res.rows[0];
}

async function deleteRoute(id) {
  const res = await query('DELETE FROM routes WHERE id = $1 RETURNING id', [id]);
  if (res.rows.length === 0) throw new AppError('Route not found', 404);
  return { deleted: true, id: Number(id) };
}

// --- Schedules ---
async function listSchedules() {
  const res = await query(
    `SELECT
       s.id, s.bus_id, s.route_id,
       TO_CHAR(s.travel_date, 'YYYY-MM-DD') AS travel_date,
       TO_CHAR(s.departure_time, 'HH24:MI') AS departure_time,
       TO_CHAR(s.arrival_time, 'HH24:MI') AS arrival_time,
       s.price_per_seat::float AS price_per_seat,
       s.status,
       b.bus_number, b.bus_name, b.bus_type, b.total_seats,
       r.source, r.destination, r.distance_km::float AS distance_km, r.estimated_duration_minutes,
       COUNT(st.id) FILTER (WHERE st.status = 'available')::int AS available_seats,
       COUNT(st.id) FILTER (WHERE st.status = 'booked')::int AS booked_seats,
       COUNT(st.id) FILTER (WHERE st.status = 'blocked')::int AS blocked_seats
     FROM schedules s
     JOIN buses b ON b.id = s.bus_id
     JOIN routes r ON r.id = s.route_id
     LEFT JOIN seats st ON st.schedule_id = s.id
     GROUP BY s.id, b.id, r.id
     ORDER BY s.travel_date DESC, s.departure_time ASC`
  );
  return res.rows;
}

async function createSchedule(data) {
  return withTransaction(async (client) => {
    const busRes = await client.query('SELECT * FROM buses WHERE id = $1', [data.busId]);
    if (busRes.rows.length === 0) throw new AppError('Bus not found', 404);
    const bus = busRes.rows[0];

    const routeRes = await client.query('SELECT * FROM routes WHERE id = $1', [data.routeId]);
    if (routeRes.rows.length === 0) throw new AppError('Route not found', 404);

    const schedRes = await client.query(
      `INSERT INTO schedules (bus_id, route_id, travel_date, departure_time, arrival_time, price_per_seat, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'scheduled')
       RETURNING id, bus_id, route_id, TO_CHAR(travel_date, 'YYYY-MM-DD') AS travel_date,
                 TO_CHAR(departure_time, 'HH24:MI') AS departure_time,
                 TO_CHAR(arrival_time, 'HH24:MI') AS arrival_time,
                 price_per_seat::float AS price_per_seat, status`,
      [data.busId, data.routeId, data.travelDate, data.departureTime, data.arrivalTime, data.pricePerSeat]
    );
    const schedule = schedRes.rows[0];
    await generateSeatsForSchedule(client, schedule.id, bus.total_seats, bus.seat_layout_config);
    return schedule;
  });
}

async function updateSchedule(id, data) {
  const existing = await query('SELECT * FROM schedules WHERE id = $1', [id]);
  if (existing.rows.length === 0) throw new AppError('Schedule not found', 404);
  const cur = existing.rows[0];

  const res = await query(
    `UPDATE schedules
     SET travel_date = COALESCE($1::date, travel_date),
         departure_time = COALESCE($2::time, departure_time),
         arrival_time = COALESCE($3::time, arrival_time),
         price_per_seat = COALESCE($4, price_per_seat),
         status = COALESCE($5, status)
     WHERE id = $6
     RETURNING id, bus_id, route_id, TO_CHAR(travel_date, 'YYYY-MM-DD') AS travel_date,
               TO_CHAR(departure_time, 'HH24:MI') AS departure_time,
               TO_CHAR(arrival_time, 'HH24:MI') AS arrival_time,
               price_per_seat::float AS price_per_seat, status`,
    [
      data.travelDate || null,
      data.departureTime || null,
      data.arrivalTime || null,
      data.pricePerSeat ?? cur.price_per_seat,
      data.status || cur.status,
      id,
    ]
  );
  return res.rows[0];
}

async function deleteSchedule(id) {
  const res = await query('DELETE FROM schedules WHERE id = $1 RETURNING id', [id]);
  if (res.rows.length === 0) throw new AppError('Schedule not found', 404);
  return { deleted: true, id: Number(id) };
}

async function updateSeatAvailability(scheduleId, seatNumber, status) {
  if (!['available', 'blocked'].includes(status)) {
    throw new AppError('Admin can only set seat status to available or blocked', 400);
  }
  const seatRes = await query(
    'SELECT * FROM seats WHERE schedule_id = $1 AND seat_number = $2',
    [scheduleId, seatNumber.toUpperCase()]
  );
  if (seatRes.rows.length === 0) {
    throw new AppError('Seat not found on this schedule', 404);
  }
  if (seatRes.rows[0].status === 'booked') {
    throw new AppError('Cannot modify a seat that is currently booked', 409);
  }

  const updated = await query(
    `UPDATE seats SET status = $1 WHERE id = $2 RETURNING *`,
    [status, seatRes.rows[0].id]
  );
  return updated.rows[0];
}

// --- Bookings, Cancellations, Users ---
async function listAllBookings() {
  const res = await query(
    `SELECT
       bk.id, bk.booking_reference, bk.seat_numbers, bk.num_seats,
       bk.price_per_seat::float AS price_per_seat, bk.total_fare::float AS total_fare,
       bk.passenger_name, bk.passenger_email, bk.passenger_phone, bk.booking_status, bk.created_at,
       u.full_name AS account_user_name, u.email AS account_user_email,
       TO_CHAR(s.travel_date, 'YYYY-MM-DD') AS travel_date,
       TO_CHAR(s.departure_time, 'HH24:MI') AS departure_time,
       b.bus_number, b.bus_name,
       r.source, r.destination,
       p.payment_method, p.payment_status, p.transaction_id
     FROM bookings bk
     JOIN users u ON u.id = bk.user_id
     JOIN schedules s ON s.id = bk.schedule_id
     JOIN buses b ON b.id = s.bus_id
     JOIN routes r ON r.id = s.route_id
     LEFT JOIN payments p ON p.booking_id = bk.id
     ORDER BY bk.created_at DESC`
  );
  return res.rows;
}

async function listCancellations() {
  const res = await query(
    `SELECT
       c.id, c.booking_id, c.cancelled_by_role, c.reason,
       c.refund_percentage::float AS refund_percentage,
       c.refund_amount::float AS refund_amount,
       c.seats_released, c.cancelled_at,
       bk.booking_reference, bk.seat_numbers, bk.total_fare::float AS original_fare,
       bk.passenger_name, bk.passenger_email,
       TO_CHAR(s.travel_date, 'YYYY-MM-DD') AS travel_date,
       r.source, r.destination, b.bus_number
     FROM cancellations c
     JOIN bookings bk ON bk.id = c.booking_id
     JOIN schedules s ON s.id = bk.schedule_id
     JOIN routes r ON r.id = s.route_id
     JOIN buses b ON b.id = s.bus_id
     ORDER BY c.cancelled_at DESC`
  );
  return res.rows;
}

async function listUsers() {
  const res = await query(
    `SELECT
       u.id, u.full_name, u.email, u.phone, u.role, u.is_active, u.created_at,
       COUNT(bk.id)::int AS total_bookings,
       COALESCE(SUM(bk.total_fare) FILTER (WHERE bk.booking_status = 'confirmed'), 0)::float AS total_spent
     FROM users u
     LEFT JOIN bookings bk ON bk.user_id = u.id
     GROUP BY u.id
     ORDER BY u.created_at DESC`
  );
  return res.rows;
}

async function toggleUserStatus(userId, isActive) {
  const res = await query(
    `UPDATE users SET is_active = $1, updated_at = NOW() WHERE id = $2
     RETURNING id, full_name, email, phone, role, is_active`,
    [Boolean(isActive), userId]
  );
  if (res.rows.length === 0) throw new AppError('User not found', 404);
  return res.rows[0];
}

module.exports = {
  getDashboardStats,
  listBuses,
  createBus,
  updateBus,
  deleteBus,
  listRoutes,
  createRoute,
  updateRoute,
  deleteRoute,
  listSchedules,
  createSchedule,
  updateSchedule,
  deleteSchedule,
  updateSeatAvailability,
  listAllBookings,
  listCancellations,
  listUsers,
  toggleUserStatus,
};
