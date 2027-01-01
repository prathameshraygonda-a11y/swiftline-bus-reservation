const app = require('./app');
const env = require('./config/env');
const { initSchema } = require('./db/init');
const { seedDatabase } = require('./db/seed');

async function startServer() {
  try {
    await initSchema();
    if (env.autoSeed) {
      await seedDatabase({ force: false });
    }

    app.listen(env.port, () => {
      console.log(`SwiftLine Transit API listening on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

startServer();
