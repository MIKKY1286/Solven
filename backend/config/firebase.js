const admin = require('firebase-admin');
const env = require('./env');

let firebaseInitialized = false;
let initError = null;

function parseServiceAccount(raw) {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) {
    return JSON.parse(trimmed);
  }
  const decoded = Buffer.from(trimmed, 'base64').toString('utf8');
  return JSON.parse(decoded);
}

function initFirebase() {
  if (firebaseInitialized || admin.apps.length > 0) {
    firebaseInitialized = true;
    return admin;
  }

  if (!env.firebaseServiceAccount) {
    initError = 'FIREBASE_SERVICE_ACCOUNT is not configured.';
    if (env.firebaseProjectId) {
      console.log(`[SOLVENN][Auth] MongoDB JWT auth active; Google Sign-In verified via Google public certs (${env.firebaseProjectId}).`);
    } else {
      console.warn('[SOLVENN][Firebase] Warning: Neither FIREBASE_SERVICE_ACCOUNT nor FIREBASE_PROJECT_ID is set. Google Sign-In will return 503 until configured.');
    }
    return null;
  }

  try {
    const serviceAccount = parseServiceAccount(env.firebaseServiceAccount);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    });
    firebaseInitialized = true;
    initError = null;
    console.log('[SOLVENN][Firebase] Admin SDK initialized.');
    return admin;
  } catch (err) {
    initError = `Invalid FIREBASE_SERVICE_ACCOUNT configuration: ${err.message}`;
    console.error(`[SOLVENN][Firebase] ${initError}`);
    return null;
  }
}

function getFirebaseAdmin() {
  if (!firebaseInitialized && admin.apps.length === 0) {
    initFirebase();
  }
  return firebaseInitialized ? admin : null;
}

function isFirebaseConfigured() {
  return firebaseInitialized || admin.apps.length > 0;
}

function getFirebaseInitError() {
  return initError;
}

module.exports = {
  initFirebase,
  getFirebaseAdmin,
  isFirebaseConfigured,
  getFirebaseInitError,
};
