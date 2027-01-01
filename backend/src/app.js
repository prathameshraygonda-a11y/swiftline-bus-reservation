const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const env = require('./config/env');
const { getDbMode } = require('./config/db');
const { errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth.routes');
const usersRoutes = require('./routes/users.routes');
const routesRoutes = require('./routes/routes.routes');
const schedulesRoutes = require('./routes/schedules.routes');
const bookingsRoutes = require('./routes/bookings.routes');
const adminRoutes = require('./routes/admin.routes');

const app = express();

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        ...helmet.contentSecurityPolicy.getDefaultDirectives(),
        'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'],
        'upgrade-insecure-requests': null,
      },
    },
  })
);
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (env.corsOrigins.includes('*') || env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      if (
        env.nodeEnv !== 'production' &&
        /^http:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/.test(
          origin
        )
      ) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.nodeEnv === 'test' ? 1000 : 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please try again shortly.' },
});

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'swiftline-transit-api',
    databaseMode: getDbMode(),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/download-app', (_req, res) => {
  const candidates = [
    path.resolve(__dirname, '../downloads/swiftline-transit-bus-reservation.zip'),
    path.resolve(__dirname, '../../downloads/swiftline-transit-bus-reservation.zip'),
    path.resolve(__dirname, '../../../swiftline-transit-bus-reservation.zip'),
  ];
  const zipPath = candidates.find((p) => fs.existsSync(p));
  if (!zipPath) {
    return res.status(404).json({ error: 'App package not found' });
  }
  return res.download(zipPath, 'swiftline-transit-bus-reservation.zip');
});

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/routes', routesRoutes);
app.use('/api/schedules', schedulesRoutes);
app.use('/api/bookings', bookingsRoutes);
app.use('/api/admin', adminRoutes);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found' });
});

// Unified All-in-One Server: serve built React frontend when frontend/dist exists
const frontendDistPath = path.resolve(__dirname, '../../frontend/dist');
if (fs.existsSync(path.join(frontendDistPath, 'index.html'))) {
  app.use(express.static(frontendDistPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(frontendDistPath, 'index.html'));
  });
} else {
  app.use((_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });
}

app.use(errorHandler);

module.exports = app;
