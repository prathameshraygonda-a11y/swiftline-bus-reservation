// Client-side fallback store used ONLY when the frontend is hosted statically
// (e.g., drag-and-drop on Vercel) without a connected backend API / VITE_API_BASE_URL.

const STORAGE_KEY = 'swiftline_static_demo_v1';

function todayOffset(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function makeSeats(scheduleId, totalSeats) {
  const letters = ['A', 'B', 'C', 'D'];
  const seats = [];
  const rows = Math.ceil(totalSeats / 4);
  let count = 0;
  for (let r = 1; r <= rows; r++) {
    for (let c = 1; c <= 4; c++) {
      if (count >= totalSeats) break;
      seats.push({
        id: scheduleId * 100 + count + 1,
        schedule_id: scheduleId,
        seat_number: `${r}${letters[c - 1]}`,
        row_num: r,
        col_num: c,
        seat_type: c === 1 || c === 4 ? 'window' : 'aisle',
        status: 'available',
      });
      count++;
    }
  }
  return seats;
}

function createInitialStore() {
  const buses = [
    {
      id: 1,
      bus_number: 'SL-101',
      bus_name: 'SwiftLine Silver Arrow',
      bus_type: 'Express Coach',
      operator_name: 'SwiftLine Transit',
      total_seats: 36,
      seat_layout_config: { cols: 4, rows: 9, aisleAfterCol: 2 },
      amenities: ['WiFi', 'AC', 'USB Charging', 'Live GPS'],
      is_active: true,
    },
    {
      id: 2,
      bus_number: 'SL-204',
      bus_name: 'Metro Executive Shuttle',
      bus_type: 'Executive Shuttle',
      operator_name: 'SwiftLine Transit',
      total_seats: 24,
      seat_layout_config: { cols: 4, rows: 6, aisleAfterCol: 2 },
      amenities: ['WiFi', 'AC', 'Recliner Seats', 'Power Outlets'],
      is_active: true,
    },
    {
      id: 3,
      bus_number: 'SL-309',
      bus_name: 'NightRider Comfort',
      bus_type: 'AC Sleeper',
      operator_name: 'SwiftLine Transit',
      total_seats: 32,
      seat_layout_config: { cols: 4, rows: 8, aisleAfterCol: 2 },
      amenities: ['WiFi', 'AC', 'Blanket', 'Reading Light'],
      is_active: true,
    },
  ];

  const routes = [
    {
      id: 1,
      source: 'New York',
      destination: 'Boston',
      distance_km: 346,
      estimated_duration_minutes: 270,
      base_fare: 32,
      is_active: true,
    },
    {
      id: 2,
      source: 'New York',
      destination: 'Washington DC',
      distance_km: 365,
      estimated_duration_minutes: 260,
      base_fare: 35,
      is_active: true,
    },
    {
      id: 3,
      source: 'San Francisco',
      destination: 'Los Angeles',
      distance_km: 615,
      estimated_duration_minutes: 420,
      base_fare: 48,
      is_active: true,
    },
    {
      id: 4,
      source: 'Austin',
      destination: 'Dallas',
      distance_km: 314,
      estimated_duration_minutes: 210,
      base_fare: 26,
      is_active: true,
    },
  ];

  const schedules = [
    {
      id: 1,
      bus_id: 1,
      route_id: 1,
      travel_date: todayOffset(0),
      departure_time: '08:00',
      arrival_time: '12:30',
      price_per_seat: 39,
      status: 'scheduled',
    },
    {
      id: 2,
      bus_id: 2,
      route_id: 1,
      travel_date: todayOffset(0),
      departure_time: '14:15',
      arrival_time: '18:45',
      price_per_seat: 49,
      status: 'scheduled',
    },
    {
      id: 3,
      bus_id: 3,
      route_id: 2,
      travel_date: todayOffset(1),
      departure_time: '09:00',
      arrival_time: '13:20',
      price_per_seat: 44,
      status: 'scheduled',
    },
    {
      id: 4,
      bus_id: 1,
      route_id: 3,
      travel_date: todayOffset(1),
      departure_time: '21:30',
      arrival_time: '04:30',
      price_per_seat: 58,
      status: 'scheduled',
    },
    {
      id: 5,
      bus_id: 2,
      route_id: 4,
      travel_date: todayOffset(0),
      departure_time: '15:00',
      arrival_time: '18:30',
      price_per_seat: 29,
      status: 'scheduled',
    },
  ];

  const seatsBySchedule = {};
  for (const s of schedules) {
    const bus = buses.find((b) => b.id === s.bus_id);
    seatsBySchedule[s.id] = makeSeats(s.id, bus.total_seats);
  }
  // Mark a few initial seats booked on schedule 1
  for (const num of ['1A', '1B', '2C', '2D']) {
    const st = seatsBySchedule[1].find((x) => x.seat_number === num);
    if (st) st.status = 'booked';
  }

  const users = [
    {
      id: 1,
      full_name: 'Alex Morgan',
      email: 'alex.morgan@example.com',
      phone: '+1-555-0142',
      role: 'user',
      accountType: 'user',
      is_active: true,
    },
  ];

  const bookings = [
    {
      id: 1,
      booking_reference: 'SWL-2027-1001',
      user_id: 1,
      schedule_id: 1,
      seat_numbers: ['1A', '1B'],
      num_seats: 2,
      price_per_seat: 39,
      total_fare: 78,
      passenger_name: 'Alex Morgan',
      passenger_email: 'alex.morgan@example.com',
      passenger_phone: '+1-555-0142',
      booking_status: 'confirmed',
      payment_method: 'card',
      payment_status: 'paid',
      transaction_id: 'TXN-900101',
      created_at: new Date().toISOString(),
    },
  ];

  return { buses, routes, schedules, seatsBySchedule, users, bookings, cancellations: [] };
}

function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  const fresh = createInitialStore();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  return fresh;
}

function saveStore(store) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

function enrichSchedule(store, s) {
  const bus = store.buses.find((b) => b.id === s.bus_id) || store.buses[0];
  const route = store.routes.find((r) => r.id === s.route_id) || store.routes[0];
  const seats = store.seatsBySchedule[s.id] || [];
  return {
    ...s,
    ...bus,
    ...route,
    id: s.id,
    available_seats: seats.filter((x) => x.status === 'available').length,
    booked_seats: seats.filter((x) => x.status === 'booked').length,
    blocked_seats: seats.filter((x) => x.status === 'blocked').length,
  };
}

function currentSessionUser(store, token) {
  if (token === 'demo-admin-token') {
    return {
      id: 1,
      full_name: 'Elena Vance (Operations Lead)',
      email: 'admin@swiftline.io',
      role: 'super_admin',
      accountType: 'admin',
      is_active: true,
    };
  }
  if (token && token.startsWith('demo-user-')) {
    const id = Number(token.replace('demo-user-', '')) || 1;
    return store.users.find((u) => u.id === id) || store.users[0];
  }
  return null;
}

export async function handleDemoFallback(path, { method = 'GET', body, token } = {}) {
  const store = loadStore();
  const [cleanPath, queryString = ''] = path.split('?');
  const params = new URLSearchParams(queryString);
  const user = currentSessionUser(store, token);

  // Auth
  if (cleanPath === '/auth/login' && method === 'POST') {
    const email = (body?.email || '').trim().toLowerCase();
    const u = store.users.find((x) => x.email.toLowerCase() === email) || store.users[0];
    return { token: `demo-user-${u.id}`, user: u };
  }
  if (cleanPath === '/auth/register' && method === 'POST') {
    const nextId = store.users.length + 1;
    const u = {
      id: nextId,
      full_name: body.fullName,
      email: body.email,
      phone: body.phone,
      role: 'user',
      accountType: 'user',
      is_active: true,
    };
    store.users.push(u);
    saveStore(store);
    return { token: `demo-user-${u.id}`, user: u };
  }
  if (cleanPath === '/auth/admin/login' && method === 'POST') {
    return {
      token: 'demo-admin-token',
      user: currentSessionUser(store, 'demo-admin-token'),
    };
  }
  if (cleanPath === '/auth/me') {
    if (!user) throw new Error('Not authenticated');
    return { user };
  }
  if (cleanPath === '/users/profile') {
    if (method === 'PUT' && user) {
      const idx = store.users.findIndex((u) => u.id === user.id);
      if (idx >= 0) {
        store.users[idx] = { ...store.users[idx], full_name: body.fullName || user.full_name, phone: body.phone || user.phone };
        saveStore(store);
        return { profile: store.users[idx] };
      }
    }
    return { profile: user };
  }

  // Routes & Schedules
  if (cleanPath === '/routes') {
    const active = store.routes.filter((r) => r.is_active !== false);
    return {
      routes: active,
      sources: [...new Set(active.map((r) => r.source))].sort(),
      destinations: [...new Set(active.map((r) => r.destination))].sort(),
    };
  }
  if (cleanPath === '/schedules/featured') {
    return { schedules: store.schedules.map((s) => enrichSchedule(store, s)) };
  }
  if (cleanPath === '/schedules/search') {
    const src = (params.get('source') || '').toLowerCase();
    const dst = (params.get('destination') || '').toLowerCase();
    const dt = params.get('date') || '';
    const bt = params.get('busType') || '';
    const list = store.schedules
      .map((s) => enrichSchedule(store, s))
      .filter((s) => (!src || s.source.toLowerCase().includes(src)))
      .filter((s) => (!dst || s.destination.toLowerCase().includes(dst)))
      .filter((s) => (!dt || s.travel_date === dt))
      .filter((s) => (!bt || bt === 'all' || s.bus_type === bt));
    return { schedules: list };
  }

  const seatsMatch = cleanPath.match(/^\/schedules\/(\d+)\/seats$/);
  if (seatsMatch) {
    const sid = Number(seatsMatch[1]);
    const sched = store.schedules.find((s) => s.id === sid);
    if (!sched) throw new Error('Schedule not found');
    return { schedule: enrichSchedule(store, sched), seats: store.seatsBySchedule[sid] || [] };
  }

  // Bookings
  if (cleanPath === '/bookings' && method === 'POST') {
    const sched = store.schedules.find((s) => s.id === Number(body.scheduleId));
    const seats = store.seatsBySchedule[sched.id] || [];
    for (const num of body.seatNumbers) {
      const seat = seats.find((x) => x.seat_number === num);
      if (!seat || seat.status !== 'available') {
        throw new Error(`Seat ${num} is no longer available`);
      }
    }
    const id = store.bookings.length + 1;
    const total = Number((sched.price_per_seat * body.seatNumbers.length).toFixed(2));
    const bk = {
      id,
      booking_reference: `SWL-2027-${1000 + id}`,
      user_id: user?.id || 1,
      schedule_id: sched.id,
      seat_numbers: body.seatNumbers,
      num_seats: body.seatNumbers.length,
      price_per_seat: sched.price_per_seat,
      total_fare: total,
      passenger_name: body.passengerName,
      passenger_email: body.passengerEmail,
      passenger_phone: body.passengerPhone,
      booking_status: 'confirmed',
      payment_method: body.paymentMethod || 'card',
      payment_status: 'paid',
      transaction_id: `TXN-${Date.now().toString().slice(-6)}`,
      created_at: new Date().toISOString(),
    };
    for (const num of body.seatNumbers) {
      const seat = seats.find((x) => x.seat_number === num);
      seat.status = 'booked';
    }
    store.bookings.unshift(bk);
    saveStore(store);
    return { booking: { ...bk, schedule: enrichSchedule(store, sched), payment: { transaction_id: bk.transaction_id } } };
  }

  if (cleanPath === '/bookings/my') {
    const list = store.bookings.map((b) => {
      const sched = store.schedules.find((s) => s.id === b.schedule_id);
      return { ...enrichSchedule(store, sched), ...b };
    });
    return { bookings: list };
  }

  const cancelMatch = cleanPath.match(/^\/bookings\/(\d+)\/cancel$/);
  if (cancelMatch && method === 'POST') {
    const bid = Number(cancelMatch[1]);
    const bk = store.bookings.find((b) => b.id === bid);
    if (!bk || bk.booking_status === 'cancelled') throw new Error('Booking cannot be cancelled');
    const seats = store.seatsBySchedule[bk.schedule_id] || [];
    for (const num of bk.seat_numbers) {
      const s = seats.find((x) => x.seat_number === num);
      if (s) s.status = 'available';
    }
    bk.booking_status = 'cancelled';
    bk.payment_status = 'refunded';
    bk.refund_percentage = 90;
    bk.refund_amount = Number((bk.total_fare * 0.9).toFixed(2));
    bk.cancellation_reason = body?.reason || 'Cancelled by passenger';
    const sched = store.schedules.find((s) => s.id === bk.schedule_id);
    const enriched = enrichSchedule(store, sched);
    store.cancellations.unshift({
      id: store.cancellations.length + 1,
      booking_reference: bk.booking_reference,
      passenger_name: bk.passenger_name,
      passenger_email: bk.passenger_email,
      source: enriched.source,
      destination: enriched.destination,
      travel_date: enriched.travel_date,
      seat_numbers: bk.seat_numbers,
      original_fare: bk.total_fare,
      refund_percentage: 90,
      refund_amount: bk.refund_amount,
      reason: bk.cancellation_reason,
    });
    saveStore(store);
    return {
      bookingId: bk.id,
      bookingReference: bk.booking_reference,
      bookingStatus: 'cancelled',
      releasedSeats: bk.seat_numbers,
      cancellation: { refund_percentage: 90, refund_amount: bk.refund_amount },
    };
  }

  // Admin
  if (cleanPath === '/admin/stats') {
    const confirmed = store.bookings.filter((b) => b.booking_status === 'confirmed');
    const confirmedRev = confirmed.reduce((sum, b) => sum + b.total_fare, 0);
    const refunds = store.cancellations.reduce((sum, c) => sum + c.refund_amount, 0);
    const gross = store.bookings.reduce((sum, b) => sum + b.total_fare, 0);
    const byDateMap = {};
    for (const s of store.schedules) {
      byDateMap[s.travel_date] = byDateMap[s.travel_date] || { date: s.travel_date, revenue: 0, bookings: 0 };
    }
    for (const b of confirmed) {
      const s = store.schedules.find((x) => x.id === b.schedule_id);
      if (s) {
        byDateMap[s.travel_date].revenue += b.total_fare;
        byDateMap[s.travel_date].bookings += 1;
      }
    }
    return {
      summary: {
        confirmed_revenue: confirmedRev,
        net_revenue: Math.max(0, gross - refunds),
        total_bookings: store.bookings.length,
        confirmed_bookings: confirmed.length,
        cancelled_bookings: store.bookings.length - confirmed.length,
        seats_sold: confirmed.reduce((sum, b) => sum + b.num_seats, 0),
        active_buses: store.buses.length,
        active_routes: store.routes.length,
        scheduled_trips: store.schedules.length,
        total_users: store.users.length,
      },
      revenueByDay: Object.values(byDateMap),
      topRoutes: store.routes.map((r) => ({
        route_name: `${r.source} -> ${r.destination}`,
        revenue: confirmed
          .filter((b) => store.schedules.find((s) => s.id === b.schedule_id)?.route_id === r.id)
          .reduce((sum, b) => sum + b.total_fare, 0),
      })),
    };
  }
  if (cleanPath === '/admin/buses') {
    if (method === 'POST') {
      const bus = {
        id: Date.now(),
        bus_number: body.busNumber,
        bus_name: body.busName,
        bus_type: body.busType,
        total_seats: Number(body.totalSeats),
        seat_layout_config: { cols: 4, rows: Math.ceil(body.totalSeats / 4), aisleAfterCol: 2 },
        amenities: ['WiFi', 'AC'],
        is_active: true,
      };
      store.buses.unshift(bus);
      saveStore(store);
      return { bus };
    }
    return { buses: store.buses };
  }
  if (cleanPath === '/admin/routes') {
    if (method === 'POST') {
      const route = {
        id: Date.now(),
        source: body.source,
        destination: body.destination,
        distance_km: Number(body.distanceKm),
        estimated_duration_minutes: Number(body.estimatedDurationMinutes),
        base_fare: Number(body.baseFare),
        is_active: true,
      };
      store.routes.unshift(route);
      saveStore(store);
      return { route };
    }
    return { routes: store.routes };
  }
  if (cleanPath === '/admin/schedules') {
    if (method === 'POST') {
      const id = Date.now();
      const bus = store.buses.find((b) => b.id === Number(body.busId)) || store.buses[0];
      const sched = {
        id,
        bus_id: bus.id,
        route_id: Number(body.routeId),
        travel_date: body.travelDate,
        departure_time: body.departureTime,
        arrival_time: body.arrivalTime,
        price_per_seat: Number(body.pricePerSeat),
        status: 'scheduled',
      };
      store.schedules.unshift(sched);
      store.seatsBySchedule[id] = makeSeats(id, bus.total_seats);
      saveStore(store);
      return { schedule: sched };
    }
    return { schedules: store.schedules.map((s) => enrichSchedule(store, s)) };
  }
  const adminSeatsMatch = cleanPath.match(/^\/admin\/schedules\/(\d+)\/seats$/);
  if (adminSeatsMatch) {
    const sid = Number(adminSeatsMatch[1]);
    const sched = store.schedules.find((s) => s.id === sid);
    return { schedule: enrichSchedule(store, sched), seats: store.seatsBySchedule[sid] || [] };
  }
  if (cleanPath === '/admin/bookings') {
    return {
      bookings: store.bookings.map((b) => {
        const s = store.schedules.find((x) => x.id === b.schedule_id);
        return { ...enrichSchedule(store, s), ...b };
      }),
    };
  }
  if (cleanPath === '/admin/cancellations') return { cancellations: store.cancellations };
  if (cleanPath === '/admin/users') {
    return {
      users: store.users.map((u) => ({
        ...u,
        total_bookings: store.bookings.filter((b) => b.user_id === u.id).length,
        total_spent: store.bookings
          .filter((b) => b.user_id === u.id && b.booking_status === 'confirmed')
          .reduce((sum, b) => sum + b.total_fare, 0),
      })),
    };
  }

  return {};
}
