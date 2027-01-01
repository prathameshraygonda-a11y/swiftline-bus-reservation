const fs = require('fs');
const path = require('path');
const { execSql } = require('../config/db');

async function initSchema() {
  const candidates = [
    path.resolve(__dirname, '../../../database/schema.sql'),
    path.resolve(__dirname, './schema.sql'),
  ];
  const schemaPath = candidates.find((p) => fs.existsSync(p));
  if (!schemaPath) {
    throw new Error('Could not locate database schema.sql');
  }
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  await execSql(schemaSql);
}

if (require.main === module) {
  initSchema()
    .then(() => {
      console.log('Database schema initialized successfully.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Schema initialization failed:', err);
      process.exit(1);
    });
}

module.exports = { initSchema };
