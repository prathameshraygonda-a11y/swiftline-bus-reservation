const { query } = require('../config/db');
const { AppError } = require('../middleware/errorHandler');

async function getActiveRoutes() {
  const result = await query(
    `SELECT id, source, destination, distance_km, estimated_duration_minutes, base_fare
     FROM routes
     WHERE is_active = TRUE
     ORDER BY source ASC, destination ASC`
  );

  const sources = [...new Set(result.rows.map((r) => r.source))].sort();
  const destinations = [...new Set(result.rows.map((r) => r.destination))].sort();

  return {
    routes: result.rows,
    sources,
    destinations,
  };
}

async function searchSchedules({ source, destination, date, busType }) {
  const conditions = [`s.status = 'scheduled'`, `b.is_active = TRUE`, `r.is_active = TRUE`];
  const params = [];

  if (source && source.trim()) {
    params.push(`%${source.trim()}%`);
    conditions.push(`LOWER(r.source) LIKE LOWER($${params.length})`);
  }
  if (destination && destination.trim()) {
    params.push(`%${destination.trim()}%`);
    conditions.push(`LOWER(r.destination) LIKE LOWER($${params.length})`);
  }
  if (date && date.trim()) {
    params.push(date.trim());
    conditions.push(`s.travel_date = $${params.length}::date`);
  }
  if (busType && busType.trim() && busType !== 'all') {
    params.push(busType.trim());
    conditions.push(`b.bus_type = $${params.length}`);
  }

  const sql = `
    SELECT
      s.id,
      s.bus_id,
      s.route_id,
      TO_CHAR(s.travel_date, 'YYYY-MM-DD') AS travel_date,
      TO_CHAR(s.departure_time, 'HH24:MI') AS departure_time,
      TO_CHAR(s.arrival_time, 'HH24:MI') AS arrival_time,
      s.price_per_seat::float AS price_per_seat,
      s.status,
      b.bus_number,
      b.bus_name,
      b.bus_type,
      b.operator_name,
      b.total_seats,
      b.seat_layout_config,
      b.amenities,
      r.source,
      r.destination,
      r.distance_km::float AS distance_km,
      r.estimated_duration_minutes,
      r.base_fare::float AS base_fare,
      COUNT(st.id) FILTER (WHERE st.status = 'available')::int AS available_seats,
      COUNT(st.id) FILTER (WHERE st.status = 'booked')::int AS booked_seats
    FROM schedules s
    JOIN buses b ON b.id = s.bus_id
    JOIN routes r ON r.id = s.route_id
    LEFT JOIN seats st ON st.schedule_id = s.id
    WHERE ${conditions.join(' AND ')}
    GROUP BY s.id, b.id, r.id
    ORDER BY s.travel_date ASC, s.departure_time ASC
  `;

  const result = await query(sql, params);
  return result.rows;
}

async function getScheduleDetails(scheduleId) {
  const result = await query(
    `SELECT
       s.id,
       s.bus_id,
       s.route_id,
       TO_CHAR(s.travel_date, 'YYYY-MM-DD') AS travel_date,
       TO_CHAR(s.departure_time, 'HH24:MI') AS departure_time,
       TO_CHAR(s.arrival_time, 'HH24:MI') AS arrival_time,
       s.price_per_seat::float AS price_per_seat,
       s.status,
       b.bus_number,
       b.bus_name,
       b.bus_type,
       b.operator_name,
       b.total_seats,
       b.seat_layout_config,
       b.amenities,
       r.source,
       r.destination,
       r.distance_km::float AS distance_km,
       r.estimated_duration_minutes,
       r.base_fare::float AS base_fare
     FROM schedules s
     JOIN buses b ON b.id = s.bus_id
     JOIN routes r ON r.id = s.route_id
     WHERE s.id = $1`,
    [scheduleId]
  );

  if (result.rows.length === 0) {
    throw new AppError('Schedule not found', 404);
  }

  return result.rows[0];
}

async function getScheduleSeats(scheduleId) {
  const schedule = await getScheduleDetails(scheduleId);
  const seatsRes = await query(
    `SELECT id, schedule_id, seat_number, row_num, col_num, seat_type, status
     FROM seats
     WHERE schedule_id = $1
     ORDER BY row_num ASC, col_num ASC`,
    [scheduleId]
  );

  return {
    schedule,
    seats: seatsRes.rows,
  };
}

module.exports = {
  getActiveRoutes,
  searchSchedules,
  getScheduleDetails,
  getScheduleSeats,
};
