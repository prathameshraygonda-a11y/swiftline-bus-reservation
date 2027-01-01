# SwiftLine Transit — REST API Documentation

Base URL (local): `http://localhost:5000/api`  
Base URL (Render): `https://<your-render-service>.onrender.com/api`

All protected routes require:
```http
Authorization: Bearer <jwt_token>
```

---

## 1. Health Check
- **GET `/api/health`**
  - Returns service status and active database mode (`pg` or `pglite`).

---

## 2. Authentication & Profile

### Register Passenger
- **POST `/api/auth/register`**
- Body:
  ```json
  {
    "fullName": "Jordan Lee",
    "email": "jordan@example.com",
    "phone": "+1-555-0199",
    "password": "Password123"
  }
  ```
- Response `201`: `{ "token": "...", "user": { ... } }`

### Passenger Login
- **POST `/api/auth/login`**
- Body: `{ "email": "alex.morgan@example.com", "password": "User@123" }`
- Response `200`: `{ "token": "...", "user": { ... } }`

### Admin Login
- **POST `/api/auth/admin/login`**
- Body: `{ "email": "admin@swiftline.io", "password": "Admin@123" }`
- Response `200`: `{ "token": "...", "user": { ..., "accountType": "admin" } }`

### Current User Session
- **GET `/api/auth/me`** (Auth required)

### User Profile
- **GET `/api/users/profile`** (Passenger auth required)
- **PUT `/api/users/profile`** (Passenger auth required)
  - Body: `{ "fullName": "...", "phone": "...", "currentPassword": "...", "newPassword": "..." }`

---

## 3. Routes & Schedule Search (Public)

### List Active Routes & Cities
- **GET `/api/routes`**
  - Returns `{ routes, sources, destinations }`.

### Search Buses / Schedules
- **GET `/api/schedules/search?source=New%20York&destination=Boston&date=2026-12-18&busType=Express%20Coach`**
  - All query parameters are optional.
  - Returns schedules with bus info, route distance/duration, `price_per_seat`, and `available_seats`.

### Featured Upcoming Schedules
- **GET `/api/schedules/featured`**

### Schedule Details & Interactive Seat Map
- **GET `/api/schedules/:id`**
- **GET `/api/schedules/:id/seats`**
  - Returns `{ schedule, seats }` where each seat has `seat_number`, `row_num`, `col_num`, `seat_type`, and `status` (`available` | `booked` | `blocked`).

---

## 4. Bookings & Cancellations (Passenger Auth)

### Create Transactional Seat Booking
- **POST `/api/bookings`**
- Body:
  ```json
  {
    "scheduleId": 1,
    "seatNumbers": ["3A", "3B"],
    "passengerName": "Alex Morgan",
    "passengerEmail": "alex.morgan@example.com",
    "passengerPhone": "+1-555-0142",
    "paymentMethod": "card"
  }
  ```
- Behavior:
  - Locks requested seat rows using `SELECT ... FOR UPDATE` inside a PostgreSQL transaction.
  - Rejects double bookings with `409 Conflict`.
  - Calculates `total_fare = num_seats * price_per_seat` server-side.
  - Inserts `bookings`, updates `seats.status = 'booked'`, and creates `payments` record.
- Response `201`: `{ "booking": { ... } }`

### User Booking History
- **GET `/api/bookings/my`**

### Single Booking Details
- **GET `/api/bookings/:id`**

### Cancel Booking & Release Seats
- **POST `/api/bookings/:id/cancel`**
- Body: `{ "reason": "Change of travel plans" }`
- Behavior:
  - Atomically releases seats back to `available`, updates `bookings.booking_status = 'cancelled'`, sets `payments.payment_status = 'refunded'`, and inserts a `cancellations` record according to refund tier rules (`90%` ≥24h, `75%` 6–24h, `50%` <6h).

---

## 5. Admin Operations (Admin Auth Required)

All `/api/admin/*` endpoints require an Admin JWT (`accountType === 'admin'`).

- **GET `/api/admin/stats`** — KPIs, daily revenue series, top routes, bus utilization.
- **GET/POST `/api/admin/buses`**, **PUT/DELETE `/api/admin/buses/:id`**
- **GET/POST `/api/admin/routes`**, **PUT/DELETE `/api/admin/routes/:id`**
- **GET/POST `/api/admin/schedules`**, **PUT/DELETE `/api/admin/schedules/:id`**
- **GET `/api/admin/schedules/:id/seats`**
- **PATCH `/api/admin/schedules/:id/seats/:seatNumber`** — Body: `{ "status": "available" | "blocked" }`
- **GET `/api/admin/bookings`** — All passenger reservations.
- **GET `/api/admin/cancellations`** — All cancellation & refund records.
- **GET `/api/admin/users`** — Registered passengers & spend summary.
- **PATCH `/api/admin/users/:id/status`** — Body: `{ "isActive": true | false }`
