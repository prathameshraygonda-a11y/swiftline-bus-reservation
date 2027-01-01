const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const { PGlite } = require('@electric-sql/pglite');
const env = require('./env');

let pgPool = null;
let pgliteInstance = null;
let mode = null;

async function getBackend() {
  if (mode === 'pg' && pgPool) return { mode: 'pg', pool: pgPool };
  if (mode === 'pglite' && pgliteInstance) return { mode: 'pglite', db: pgliteInstance };

  if (env.databaseUrl) {
    pgPool = new Pool({
      connectionString: env.databaseUrl,
      ssl: env.dbSsl ? { rejectUnauthorized: false } : false,
      max: 15,
      idleTimeoutMillis: 30000,
    });
    await pgPool.query('SELECT 1');
    mode = 'pg';
    return { mode: 'pg', pool: pgPool };
  }

  const dataDir = env.pgliteDataDir;
  if (dataDir !== 'memory://' && !fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  pgliteInstance = dataDir === 'memory://' ? new PGlite() : new PGlite(dataDir);
  await pgliteInstance.waitReady;
  mode = 'pglite';
  return { mode: 'pglite', db: pgliteInstance };
}

async function query(text, params = []) {
  const backend = await getBackend();
  if (backend.mode === 'pg') {
    return backend.pool.query(text, params);
  }
  return backend.db.query(text, params);
}

async function execSql(sqlText) {
  const backend = await getBackend();
  if (backend.mode === 'pg') {
    return backend.pool.query(sqlText);
  }
  return backend.db.exec(sqlText);
}

async function withTransaction(callback) {
  const backend = await getBackend();
  if (backend.mode === 'pg') {
    const client = await backend.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await callback({
        query: (text, params = []) => client.query(text, params),
      });
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  return backend.db.transaction(async (tx) => {
    return callback({
      query: (text, params = []) => tx.query(text, params),
    });
  });
}

async function closeDb() {
  if (pgPool) {
    await pgPool.end();
    pgPool = null;
  }
  if (pgliteInstance) {
    await pgliteInstance.close();
    pgliteInstance = null;
  }
  mode = null;
}

function getDbMode() {
  return mode || (env.databaseUrl ? 'pg' : 'pglite');
}

module.exports = {
  query,
  execSql,
  withTransaction,
  closeDb,
  getDbMode,
};
