-- ============================================================================
-- SwiftLine Transit - Bus / Shuttle Seat Reservation & Route Scheduler
-- PostgreSQL Database Schema (9 Core Tables)
-- ============================================================================

-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  phone VARCHAR(30) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'user' CHECK (role IN ('user')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Admin Table
CREATE TABLE IF NOT EXISTS admin (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(30) NOT NULL DEFAULT 'super_admin' CHECK (role IN ('admin', 'super_admin')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Buses Table
CREATE TABLE IF NOT EXISTS buses (
  id SERIAL PRIMARY KEY,
  bus_number VARCHAR(40) UNIQUE NOT NULL,
  bus_name VARCHAR(120) NOT NULL,
  bus_type VARCHAR(40) NOT NULL CHECK (
    bus_type IN ('AC Sleeper', 'AC Seater', 'Executive Shuttle', 'Express Coach', 'Standard')
  ),
  operator_name VARCHAR(120) NOT NULL DEFAULT 'SwiftLine Transit',
  total_seats INT NOT NULL CHECK (total_seats >= 8 AND total_seats <= 60),
  seat_layout_config JSONB NOT NULL DEFAULT '{"cols": 4, "rows": 10, "aisleAfterCol": 2}',
  amenities TEXT[] NOT NULL DEFAULT ARRAY['WiFi', 'AC', 'USB Charging'],
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Routes Table
CREATE TABLE IF NOT EXISTS routes (
  id SERIAL PRIMARY KEY,
  source VARCHAR(100) NOT NULL,
  destination VARCHAR(100) NOT NULL,
  distance_km NUMERIC(8, 2) NOT NULL CHECK (distance_km > 0),
  estimated_duration_minutes INT NOT NULL CHECK (estimated_duration_minutes > 0),
  base_fare NUMERIC(10, 2) NOT NULL CHECK (base_fare >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (source, destination),
  CHECK (LOWER(source) <> LOWER(destination))
);

-- 5. Schedules Table
CREATE TABLE IF NOT EXISTS schedules (
  id SERIAL PRIMARY KEY,
  bus_id INT NOT NULL REFERENCES buses(id) ON DELETE CASCADE,
  route_id INT NOT NULL REFERENCES routes(id) ON DELETE CASCADE,
  travel_date DATE NOT NULL,
  departure_time TIME NOT NULL,
  arrival_time TIME NOT NULL,
  price_per_seat NUMERIC(10, 2) NOT NULL CHECK (price_per_seat > 0),
  status VARCHAR(20) NOT NULL DEFAULT 'scheduled' CHECK (
    status IN ('scheduled', 'departed', 'cancelled', 'completed')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (bus_id, travel_date, departure_time)
);

-- 6. Seats Table (Per-schedule seat inventory)
CREATE TABLE IF NOT EXISTS seats (
  id SERIAL PRIMARY KEY,
  schedule_id INT NOT NULL REFERENCES schedules(id) ON DELETE CASCADE,
  seat_number VARCHAR(10) NOT NULL,
  row_num INT NOT NULL CHECK (row_num >= 1),
  col_num INT NOT NULL CHECK (col_num >= 1),
  seat_type VARCHAR(20) NOT NULL DEFAULT 'standard' CHECK (
    seat_type IN ('window', 'aisle', 'standard')
  ),
  status VARCHAR(20) NOT NULL DEFAULT 'available' CHECK (
    status IN ('available', 'booked', 'blocked')
  ),
  booking_id INT,
  UNIQUE (schedule_id, seat_number)
);

-- 7. Bookings Table
CREATE TABLE IF NOT EXISTS bookings (
  id SERIAL PRIMARY KEY,
  booking_reference VARCHAR(30) UNIQUE NOT NULL,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  schedule_id INT NOT NULL REFERENCES schedules(id) ON DELETE CASCADE,
  seat_numbers TEXT[] NOT NULL,
  seat_ids INT[] NOT NULL,
  num_seats INT NOT NULL CHECK (num_seats > 0),
  price_per_seat NUMERIC(10, 2) NOT NULL CHECK (price_per_seat > 0),
  total_fare NUMERIC(10, 2) NOT NULL CHECK (total_fare > 0),
  passenger_name VARCHAR(120) NOT NULL,
  passenger_email VARCHAR(160) NOT NULL,
  passenger_phone VARCHAR(30) NOT NULL,
  booking_status VARCHAR(20) NOT NULL DEFAULT 'confirmed' CHECK (
    booking_status IN ('confirmed', 'cancelled')
  ),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Link seats.booking_id -> bookings.id (added after bookings table exists)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_seats_booking'
  ) THEN
    ALTER TABLE seats
      ADD CONSTRAINT fk_seats_booking
      FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE SET NULL;
  END IF;
END $$;

-- 8. Payments Table
CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  booking_id INT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
  payment_method VARCHAR(30) NOT NULL DEFAULT 'card' CHECK (
    payment_method IN ('card', 'upi', 'netbanking', 'wallet')
  ),
  payment_status VARCHAR(20) NOT NULL DEFAULT 'paid' CHECK (
    payment_status IN ('pending', 'paid', 'refunded', 'failed')
  ),
  transaction_id VARCHAR(60) UNIQUE NOT NULL,
  paid_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Cancellations Table
CREATE TABLE IF NOT EXISTS cancellations (
  id SERIAL PRIMARY KEY,
  booking_id INT UNIQUE NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cancelled_by_role VARCHAR(20) NOT NULL DEFAULT 'user' CHECK (
    cancelled_by_role IN ('user', 'admin')
  ),
  reason TEXT NOT NULL DEFAULT 'Cancelled by passenger',
  refund_percentage NUMERIC(5, 2) NOT NULL DEFAULT 90.00 CHECK (
    refund_percentage >= 0 AND refund_percentage <= 100
  ),
  refund_amount NUMERIC(10, 2) NOT NULL CHECK (refund_amount >= 0),
  seats_released BOOLEAN NOT NULL DEFAULT TRUE,
  cancelled_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Helpful Indexes for Fast Search & Analytics
CREATE INDEX IF NOT EXISTS idx_routes_source_dest ON routes (LOWER(source), LOWER(destination));
CREATE INDEX IF NOT EXISTS idx_schedules_date ON schedules (travel_date, status);
CREATE INDEX IF NOT EXISTS idx_schedules_route ON schedules (route_id, travel_date);
CREATE INDEX IF NOT EXISTS idx_seats_schedule_status ON seats (schedule_id, status);
CREATE INDEX IF NOT EXISTS idx_bookings_user ON bookings (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_schedule ON bookings (schedule_id);
CREATE INDEX IF NOT EXISTS idx_payments_booking ON payments (booking_id);
CREATE INDEX IF NOT EXISTS idx_cancellations_user ON cancellations (user_id);
