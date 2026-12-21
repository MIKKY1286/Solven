const app = require('./app');
const env = require('./config/env');
const { connectDB } = require('./config/db');
const { initFirebase } = require('./config/firebase');

async function startServer() {
  try {
    await connectDB();
    console.log('[SOLVEN][MongoDB] Connected successfully.');

    initFirebase();

    app.listen(env.port, () => {
      console.log(`[SOLVEN][Server] Running on port ${env.port} (${env.nodeEnv})`);
    });
  } catch (err) {
    console.error('[SOLVEN][Startup] Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
