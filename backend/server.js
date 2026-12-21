const app = require('./app');
const env = require('./config/env');
const { connectDB } = require('./config/db');
const { initFirebase } = require('./config/firebase');

async function startServer() {
  try {
    await connectDB();
    console.log('[SOLVENN][MongoDB] Connected successfully.');

    initFirebase();

    app.listen(env.port, '0.0.0.0', () => {
      console.log(`[SOLVENN][Server] Running on port ${env.port} (${env.nodeEnv})`);
    });
  } catch (err) {
    console.error('[SOLVENN][Startup] Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
