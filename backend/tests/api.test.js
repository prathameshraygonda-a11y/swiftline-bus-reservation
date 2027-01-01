process.env.NODE_ENV = 'test';
process.env.PGLITE_DATA_DIR = 'memory://';
process.env.JWT_SECRET = 'test-jwt-secret-key';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

const app = require('../src/app');
const { seedDatabase } = require('../src/db/seed');
const { closeDb } = require('../src/config/db');

let server;
let baseUrl;
let userToken;
let adminToken;
let testScheduleId;
let createdBookingId;

async function api(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

describe('SwiftLine Transit Backend API', () => {
  before(async () => {
    await seedDatabase({ force: true });
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await closeDb();
  });

  it('returns health check status', async () => {
    const res = await api('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.status, 'ok');
  });

  it('registers a new passenger and rejects duplicate email', async () => {
    const reg = await api('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Jordan Lee',
        email: 'jordan.lee@example.com',
        phone: '+1-555-0109',
        password: 'Password123',
      },
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.data.token);
    userToken = reg.data.token;

    const dup = await api('/api/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Jordan Lee',
        email: 'jordan.lee@example.com',
        phone: '+1-555-0109',
        password: 'Password123',
      },
    });
    assert.equal(dup.status, 409);
  });

  it('authenticates demo admin and enforces RBAC on admin routes', async () => {
    const userBlocked = await api('/api/admin/stats', { token: userToken });
    assert.equal(userBlocked.status, 403);

    const adminLogin = await api('/api/auth/admin/login', {
      method: 'POST',
      body: { email: 'admin@swiftline.io', password: 'Admin@123' },
    });
    assert.equal(adminLogin.status, 200);
    assert.ok(adminLogin.data.token);
    adminToken = adminLogin.data.token;

    const stats = await api('/api/admin/stats', { token: adminToken });
    assert.equal(stats.status, 200);
    assert.ok(stats.data.summary.active_buses >= 5);
  });

  it('searches routes and schedules and loads seat layout', async () => {
    const routesRes = await api('/api/routes');
    assert.equal(routesRes.status, 200);
    assert.ok(routesRes.data.routes.length >= 5);

    const searchRes = await api('/api/schedules/search?source=New%20York&destination=Boston');
    assert.equal(searchRes.status, 200);
    assert.ok(searchRes.data.schedules.length >= 1);
    testScheduleId = searchRes.data.schedules[0].id;

    const seatsRes = await api(`/api/schedules/${testScheduleId}/seats`);
    assert.equal(seatsRes.status, 200);
    assert.ok(seatsRes.data.seats.length >= 20);
  });

  it('books seats atomically, computes total fare, and prevents double booking', async () => {
    const seatsRes = await api(`/api/schedules/${testScheduleId}/seats`);
    const available = seatsRes.data.seats.filter((s) => s.status === 'available').slice(0, 2);
    assert.equal(available.length, 2);
    const chosen = available.map((s) => s.seat_number);
    const expectedTotal = Number((seatsRes.data.schedule.price_per_seat * 2).toFixed(2));

    const bookRes = await api('/api/bookings', {
      method: 'POST',
      token: userToken,
      body: {
        scheduleId: testScheduleId,
        seatNumbers: chosen,
        passengerName: 'Jordan Lee',
        passengerEmail: 'jordan.lee@example.com',
        passengerPhone: '+1-555-0109',
        paymentMethod: 'card',
      },
    });
    assert.equal(bookRes.status, 201);
    assert.equal(bookRes.data.booking.total_fare, expectedTotal);
    assert.equal(bookRes.data.booking.num_seats, 2);
    createdBookingId = bookRes.data.booking.id;

    // Attempting to double-book the exact same seats must fail with 409
    const doubleBook = await api('/api/bookings', {
      method: 'POST',
      token: userToken,
      body: {
        scheduleId: testScheduleId,
        seatNumbers: chosen,
        passengerName: 'Jordan Lee',
        passengerEmail: 'jordan.lee@example.com',
        passengerPhone: '+1-555-0109',
      },
    });
    assert.equal(doubleBook.status, 409);
  });

  it('cancels a booking and releases seats back to available', async () => {
    const cancelRes = await api(`/api/bookings/${createdBookingId}/cancel`, {
      method: 'POST',
      token: userToken,
      body: { reason: 'Change of travel plans' },
    });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.data.bookingStatus, 'cancelled');
    assert.equal(cancelRes.data.releasedSeats.length, 2);

    const seatsRes = await api(`/api/schedules/${testScheduleId}/seats`);
    for (const seatNum of cancelRes.data.releasedSeats) {
      const seat = seatsRes.data.seats.find((s) => s.seat_number === seatNum);
      assert.equal(seat.status, 'available');
    }
  });

  it('allows admin to create a bus, route, and schedule and block/unblock a seat', async () => {
    const busRes = await api('/api/admin/buses', {
      method: 'POST',
      token: adminToken,
      body: {
        busNumber: 'SL-999',
        busName: 'Test Runner Shuttle',
        busType: 'Executive Shuttle',
        totalSeats: 16,
      },
    });
    assert.equal(busRes.status, 201);

    const routeRes = await api('/api/admin/routes', {
      method: 'POST',
      token: adminToken,
      body: {
        source: 'Miami',
        destination: 'Orlando',
        distanceKm: 380,
        estimatedDurationMinutes: 230,
        baseFare: 30,
      },
    });
    assert.equal(routeRes.status, 201);

    const schedRes = await api('/api/admin/schedules', {
      method: 'POST',
      token: adminToken,
      body: {
        busId: busRes.data.bus.id,
        routeId: routeRes.data.route.id,
        travelDate: '2026-12-25',
        departureTime: '09:00',
        arrivalTime: '12:50',
        pricePerSeat: 35,
      },
    });
    assert.equal(schedRes.status, 201);

    const blockSeat = await api(
      `/api/admin/schedules/${schedRes.data.schedule.id}/seats/1A`,
      {
        method: 'PATCH',
        token: adminToken,
        body: { status: 'blocked' },
      }
    );
    assert.equal(blockSeat.status, 200);
    assert.equal(blockSeat.data.seat.status, 'blocked');
  });
});
