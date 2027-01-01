const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config();

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5000,
  jwtSecret: process.env.JWT_SECRET || 'dev-swiftline-transit-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  databaseUrl: (process.env.DATABASE_URL || '').trim(),
  dbSsl: process.env.DB_SSL !== 'false',
  pgliteDataDir: process.env.PGLITE_DATA_DIR || path.resolve(__dirname, '../../.pglite-data'),
  corsOrigins: (
    process.env.CORS_ORIGINS ||
    'http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000'
  )
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  autoSeed: process.env.AUTO_SEED !== 'false',
};

module.exports = env;
