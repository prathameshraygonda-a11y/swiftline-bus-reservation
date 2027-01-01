-- ============================================================================
-- SwiftLine Transit - Sample Bus, Route, Schedule & Demo Seed Data
-- Note: Password hashes are generated dynamically by backend/src/db/seed.js
--       using bcryptjs on startup. This SQL provides reference sample data.
-- ============================================================================

INSERT INTO buses (bus_number, bus_name, bus_type, operator_name, total_seats, seat_layout_config, amenities)
VALUES
  ('SL-101', 'SwiftLine Silver Arrow', 'Express Coach', 'SwiftLine Transit', 36, '{"cols": 4, "rows": 9, "aisleAfterCol": 2}', ARRAY['WiFi', 'AC', 'USB Charging', 'Live GPS']),
  ('SL-204', 'Metro Executive Shuttle', 'Executive Shuttle', 'SwiftLine Transit', 24, '{"cols": 4, "rows": 6, "aisleAfterCol": 2}', ARRAY['WiFi', 'AC', 'Recliner Seats', 'Power Outlets']),
  ('SL-309', 'NightRider Comfort', 'AC Sleeper', 'SwiftLine Transit', 32, '{"cols": 4, "rows": 8, "aisleAfterCol": 2}', ARRAY['WiFi', 'AC', 'Blanket', 'Reading Light']),
  ('SL-412', 'Coastal Cruiser', 'AC Seater', 'SwiftLine Transit', 40, '{"cols": 4, "rows": 10, "aisleAfterCol": 2}', ARRAY['AC', 'USB Charging', 'Overhead Luggage']),
  ('SL-515', 'Airport Express Shuttle', 'Executive Shuttle', 'SwiftLine Transit', 20, '{"cols": 4, "rows": 5, "aisleAfterCol": 2}', ARRAY['WiFi', 'AC', 'Flight Display', 'Luggage Rack'])
ON CONFLICT (bus_number) DO NOTHING;

INSERT INTO routes (source, destination, distance_km, estimated_duration_minutes, base_fare)
VALUES
  ('New York', 'Boston', 346.00, 270, 32.00),
  ('Boston', 'New York', 346.00, 275, 32.00),
  ('New York', 'Washington DC', 365.00, 260, 35.00),
  ('San Francisco', 'Los Angeles', 615.00, 420, 48.00),
  ('Chicago', 'Detroit', 455.00, 300, 38.00),
  ('Austin', 'Dallas', 314.00, 210, 26.00),
  ('Seattle', 'Portland', 280.00, 195, 24.00)
ON CONFLICT (source, destination) DO NOTHING;
