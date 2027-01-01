# SwiftLine Transit — Bus / Shuttle Seat Reservation & Route Scheduler

A complete, responsive, cloud-ready full-stack web application for searching intercity buses and executive shuttles, selecting seats on an interactive visual coach map, calculating fares automatically, booking with PostgreSQL row-level transactions, managing cancellations, and operating fleet/routes via an Admin Analytics Dashboard.

## Tech Stack
- **Frontend**: React 18, Vite, Tailwind CSS, React Router, Recharts, Lucide Icons
- **Backend**: Node.js, Express.js, Zod validation, Helmet, CORS, Express Rate Limit
- **Auth & Security**: `bcryptjs` password hashing, JWT role-based access control (`user` vs `admin`), parameterized SQL, transactional `SELECT ... FOR UPDATE` seat locking
- **Database**: PostgreSQL (`pg` for cloud/production, embedded `@electric-sql/pglite` fallback for zero-config local dev)
- **Cloud Ready**: `frontend/vercel.json` for Vercel + `backend/render.yaml` for Render + Cloud PostgreSQL

## Project Structure
```text
bus-shuttle-reservation/
├── database/
│   ├── schema.sql              # 9-table PostgreSQL schema with constraints & indexes
│   └── seed.sql                # Sample buses and routes SQL
├── backend/
│   ├── render.yaml             # Render Web Service Blueprint
│   ├── .env.example
│   ├── src/
│   │   ├── app.js              # Express app, Helmet, CORS, Rate Limit, routes
│   │   ├── server.js           # Startup schema init + auto-seed + HTTP server
│   │   ├── config/             # env.js & db.js (pg + PGlite unified driver)
│   │   ├── db/                 # init.js & seed.js
│   │   ├── middleware/         # auth.js, validate.js, errorHandler.js
│   │   ├── routes/             # auth, users, routes, schedules, bookings, admin
│   │   ├── services/           # Business logic & DB transactions
│   │   └── utils/              # hash.js & jwt.js
│   └── tests/api.test.js       # Automated API & transaction test suite
├── frontend/
│   ├── vercel.json             # Vercel SPA routing config
│   ├── .env.example
│   └── src/
│       ├── api/client.js       # Fetch client with JWT bearer auth
│       ├── context/AuthContext.jsx
│       ├── components/         # Navbar, Footer, SearchForm, SeatLayout, BookingSummary, TicketModal, RevenueCharts
│       └── pages/              # Home, SearchResults, Booking, BookingsHistory, Profile, Login, Register, AdminLogin, AdminDashboard
└── docs/
    ├── API_DOCUMENTATION.md
    ├── DEPLOYMENT.md
    └── screenshots/
```

## Demo Credentials
| Role | Email | Password |
| --- | --- | --- |
| **Admin** | `admin@swiftline.io` | `Admin@123` |
| **Passenger** | `alex.morgan@example.com` | `User@123` |
| **Passenger 2** | `priya.sharma@example.com` | `User@123` |

## Local Installation & Running

### 1. Backend Setup
```bash
cd backend
npm install
# Optional: copy .env.example to .env and set DATABASE_URL for external PostgreSQL
# If DATABASE_URL is left empty, embedded PGlite PostgreSQL starts automatically.
npm start
```
Backend runs at `http://localhost:5000`.

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Frontend runs at `http://localhost:5173`.

### 3. Run Automated Backend Tests
```bash
cd backend
npm test
```

## Further Documentation
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Cloud Deployment Guide (Vercel + Render + PostgreSQL)](docs/DEPLOYMENT.md)
