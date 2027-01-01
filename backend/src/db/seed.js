const { query, withTransaction } = require('../config/db');
const { hashPassword } = require('../utils/hash');
const { initSchema } = require('./init');

function formatDateOffset(daysOffset) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + daysOffset);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function buildSeatRowsForSchedule(scheduleId, totalSeats, layoutConfig) {
  const cols = Number(layoutConfig?.cols) || 4;
  const rows = Math.ceil(totalSeats / cols);
  const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
  const seats = [];

  let count = 0;
  for (let r = 1; r <= rows; r++) {
    for (let c = 1; c <= cols; c++) {
      if (count >= totalSeats) break;
      const seatNumber = `${r}${letters[c - 1]}`;
      const seatType = c === 1 || c === cols ? 'window' : 'aisle';
      seats.push({
        scheduleId,
        seatNumber,
        rowNum: r,
        colNum: c,
        seatType,
      });
      count++;
    }
  }
  return seats;
}

async function generateSeatsForSchedule(client, scheduleId, totalSeats, layoutConfig) {
  const seats = buildSeatRowsForSchedule(scheduleId, totalSeats, layoutConfig);
  for (const s of seats) {
    await client.query(
      `INSERT INTO seats (schedule_id, seat_number, row_num, col_num, seat_type, status)
       VALUES ($1, $2, $3, $4, $5, 'available')
       ON CONFLICT (schedule_id, seat_number) DO NOTHING`,
      [s.scheduleId, s.seatNumber, s.rowNum, s.colNum, s.seatType]
    );
  }
}

async function seedDatabase({ force = false } = {}) {
  await initSchema();

  const existingAdmin = await query('SELECT COUNT(*)::int AS cnt FROM admin');
  const existingBuses = await query('SELECT COUNT(*)::int AS cnt FROM buses');
  if (!force && existingAdmin.rows[0].cnt > 0 && existingBuses.rows[0].cnt > 0) {
    return { seeded: false, reason: 'Database already contains seed data' };
  }

  const adminPassHash = await hashPassword('Admin@123');
  const userPassHash = await hashPassword('User@123');

  return withTransaction(async (client) => {
    // 1. Seed Admin
    await client.query(
      `INSERT INTO admin (full_name, email, password_hash, role)
       VALUES ($1, $2, $3, 'super_admin')
       ON CONFLICT (email) DO NOTHING`,
      ['Elena Vance (Operations Lead)', 'admin@swiftline.io', adminPassHash]
    );

    // 2. Seed Demo Users
    const userRes1 = await client.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, 'user')
       ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name
       RETURNING id, full_name, email, phone`,
      ['Alex Morgan', 'alex.morgan@example.com', '+1-555-0142', userPassHash]
    );
    const userRes2 = await client.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, 'user')
       ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name
       RETURNING id, full_name, email, phone`,
      ['Priya Sharma', 'priya.sharma@example.com', '+1-555-0198', userPassHash]
    );

    const alex = userRes1.rows[0];
    const priya = userRes2.rows[0];

    // 3. Seed Buses
    const busesData = [
      {
        bus_number: 'SL-101',
        bus_name: 'SwiftLine Silver Arrow',
        bus_type: 'Express Coach',
        total_seats: 36,
        layout: { cols: 4, rows: 9, aisleAfterCol: 2 },
        amenities: ['WiFi', 'AC', 'USB Charging', 'Live GPS'],
      },
      {
        bus_number: 'SL-204',
        bus_name: 'Metro Executive Shuttle',
        bus_type: 'Executive Shuttle',
        total_seats: 24,
        layout: { cols: 4, rows: 6, aisleAfterCol: 2 },
        amenities: ['WiFi', 'AC', 'Recliner Seats', 'Power Outlets'],
      },
      {
        bus_number: 'SL-309',
        bus_name: 'NightRider Comfort',
        bus_type: 'AC Sleeper',
        total_seats: 32,
        layout: { cols: 4, rows: 8, aisleAfterCol: 2 },
        amenities: ['WiFi', 'AC', 'Blanket', 'Reading Light'],
      },
      {
        bus_number: 'SL-412',
        bus_name: 'Coastal Cruiser',
        bus_type: 'AC Seater',
        total_seats: 40,
        layout: { cols: 4, rows: 10, aisleAfterCol: 2 },
        amenities: ['AC', 'USB Charging', 'Overhead Luggage'],
      },
      {
        bus_number: 'SL-515',
        bus_name: 'Airport Express Shuttle',
        bus_type: 'Executive Shuttle',
        total_seats: 20,
        layout: { cols: 4, rows: 5, aisleAfterCol: 2 },
        amenities: ['WiFi', 'AC', 'Flight Display', 'Luggage Rack'],
      },
    ];

    const buses = {};
    for (const b of busesData) {
      const res = await client.query(
        `INSERT INTO buses (bus_number, bus_name, bus_type, operator_name, total_seats, seat_layout_config, amenities)
         VALUES ($1, $2, $3, 'SwiftLine Transit', $4, $5::jsonb, $6)
         ON CONFLICT (bus_number) DO UPDATE SET bus_name = EXCLUDED.bus_name
         RETURNING id, bus_number, total_seats, seat_layout_config`,
        [b.bus_number, b.bus_name, b.bus_type, b.total_seats, JSON.stringify(b.layout), b.amenities]
      );
      buses[b.bus_number] = res.rows[0];
    }

    // 4. Seed Routes
    const routesData = [
      { source: 'New York', destination: 'Boston', distance: 346, duration: 270, base_fare: 32 },
      { source: 'Boston', destination: 'New York', distance: 346, duration: 275, base_fare: 32 },
      { source: 'New York', destination: 'Washington DC', distance: 365, duration: 260, base_fare: 35 },
      { source: 'San Francisco', destination: 'Los Angeles', distance: 615, duration: 420, base_fare: 48 },
      { source: 'Chicago', destination: 'Detroit', distance: 455, duration: 300, base_fare: 38 },
      { source: 'Austin', destination: 'Dallas', distance: 314, duration: 210, base_fare: 26 },
      { source: 'Seattle', destination: 'Portland', distance: 280, duration: 195, base_fare: 24 },
    ];

    const routes = {};
    for (const r of routesData) {
      const res = await client.query(
        `INSERT INTO routes (source, destination, distance_km, estimated_duration_minutes, base_fare)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (source, destination) DO UPDATE SET base_fare = EXCLUDED.base_fare
         RETURNING id, source, destination, base_fare`,
        [r.source, r.destination, r.distance, r.duration, r.base_fare]
      );
      routes[`${r.source}->${r.destination}`] = res.rows[0];
    }

    // 5. Seed Schedules for today, +1, +2, +3 days
    const today = formatDateOffset(0);
    const tomorrow = formatDateOffset(1);
    const day2 = formatDateOffset(2);
    const day3 = formatDateOffset(3);

    const schedulesPlan = [
      { bus: 'SL-101', route: 'New York->Boston', date: today, dep: '08:00', arr: '12:30', price: 39.00 },
      { bus: 'SL-204', route: 'New York->Boston', date: today, dep: '14:15', arr: '18:45', price: 49.00 },
      { bus: 'SL-309', route: 'New York->Boston', date: today, dep: '22:00', arr: '02:30', price: 54.00 },
      { bus: 'SL-101', route: 'New York->Boston', date: tomorrow, dep: '08:00', arr: '12:30', price: 39.00 },
      { bus: 'SL-204', route: 'New York->Boston', date: tomorrow, dep: '13:30', arr: '18:00', price: 49.00 },
      { bus: 'SL-412', route: 'Boston->New York', date: today, dep: '09:30', arr: '14:05', price: 36.00 },
      { bus: 'SL-515', route: 'Boston->New York', date: tomorrow, dep: '11:00', arr: '15:35', price: 45.00 },
      { bus: 'SL-412', route: 'New York->Washington DC', date: today, dep: '07:30', arr: '11:50', price: 42.00 },
      { bus: 'SL-515', route: 'New York->Washington DC', date: tomorrow, dep: '16:00', arr: '20:20', price: 52.00 },
      { bus: 'SL-309', route: 'San Francisco->Los Angeles', date: tomorrow, dep: '21:30', arr: '04:30', price: 62.00 },
      { bus: 'SL-101', route: 'San Francisco->Los Angeles', date: day2, dep: '09:00', arr: '16:00', price: 55.00 },
      { bus: 'SL-204', route: 'Chicago->Detroit', date: tomorrow, dep: '10:00', arr: '15:00', price: 44.00 },
      { bus: 'SL-515', route: 'Austin->Dallas', date: today, dep: '15:00', arr: '18:30', price: 29.00 },
      { bus: 'SL-412', route: 'Seattle->Portland', date: day3, dep: '08:45', arr: '12:00', price: 28.00 },
    ];

    const createdSchedules = [];
    for (const sp of schedulesPlan) {
      const bus = buses[sp.bus];
      const route = routes[sp.route];
      const res = await client.query(
        `INSERT INTO schedules (bus_id, route_id, travel_date, departure_time, arrival_time, price_per_seat, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'scheduled')
         ON CONFLICT (bus_id, travel_date, departure_time) DO UPDATE SET price_per_seat = EXCLUDED.price_per_seat
         RETURNING id, bus_id, price_per_seat`,
        [bus.id, route.id, sp.date, sp.dep, sp.arr, sp.price]
      );
      const sched = res.rows[0];
      await generateSeatsForSchedule(client, sched.id, bus.total_seats, bus.seat_layout_config);
      createdSchedules.push({ ...sched, busNumber: sp.bus, routeKey: sp.route, date: sp.date });
    }

    // 6. Seed Sample Bookings, Payments, and 1 Cancellation if none exist
    const existingBookings = await client.query('SELECT COUNT(*)::int AS cnt FROM bookings');
    if (existingBookings.rows[0].cnt === 0 && createdSchedules.length >= 4) {
      const createSampleBooking = async (user, schedule, seatNums, ref, txId, status = 'confirmed') => {
        const seatRes = await client.query(
          `SELECT id, seat_number FROM seats WHERE schedule_id = $1 AND seat_number = ANY($2)`,
          [schedule.id, seatNums]
        );
        const seatIds = seatRes.rows.map((r) => r.id);
        const price = Number(schedule.price_per_seat);
        const total = Number((price * seatIds.length).toFixed(2));

        const bkRes = await client.query(
          `INSERT INTO bookings (
             booking_reference, user_id, schedule_id, seat_numbers, seat_ids,
             num_seats, price_per_seat, total_fare, passenger_name, passenger_email, passenger_phone, booking_status
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
           RETURNING id`,
          [
            ref,
            user.id,
            schedule.id,
            seatNums,
            seatIds,
            seatIds.length,
            price,
            total,
            user.full_name,
            user.email,
            user.phone,
            status,
          ]
        );
        const bookingId = bkRes.rows[0].id;

        if (status === 'confirmed') {
          await client.query(
            `UPDATE seats SET status = 'booked', booking_id = $1 WHERE id = ANY($2)`,
            [bookingId, seatIds]
          );
        }

        await client.query(
          `INSERT INTO payments (booking_id, user_id, amount, payment_method, payment_status, transaction_id)
           VALUES ($1, $2, $3, 'card', $4, $5)`,
          [bookingId, user.id, total, status === 'cancelled' ? 'refunded' : 'paid', txId]
        );

        if (status === 'cancelled') {
          const refundAmount = Number((total * 0.9).toFixed(2));
          await client.query(
            `INSERT INTO cancellations (booking_id, user_id, cancelled_by_role, reason, refund_percentage, refund_amount, seats_released)
             VALUES ($1, $2, 'user', 'Schedule change', 90.00, $3, TRUE)`,
            [bookingId, user.id, refundAmount]
          );
        }
      };

      await createSampleBooking(alex, createdSchedules[0], ['1A', '1B'], 'SWL-2026-1001', 'TXN-900101', 'confirmed');
      await createSampleBooking(priya, createdSchedules[0], ['2C', '2D'], 'SWL-2026-1002', 'TXN-900102', 'confirmed');
      await createSampleBooking(alex, createdSchedules[1], ['1D'], 'SWL-2026-1003', 'TXN-900103', 'confirmed');
      await createSampleBooking(priya, createdSchedules[3], ['3A', '3B'], 'SWL-2026-1004', 'TXN-900104', 'confirmed');
      await createSampleBooking(alex, createdSchedules[7], ['2A', '2B'], 'SWL-2026-1005', 'TXN-900105', 'cancelled');
    }

    return { seeded: true };
  });
}

if (require.main === module) {
  seedDatabase({ force: true })
    .then((res) => {
      console.log('Seed result:', res);
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}

module.exports = {
  seedDatabase,
  generateSeatsForSchedule,
  buildSeatRowsForSchedule,
};
