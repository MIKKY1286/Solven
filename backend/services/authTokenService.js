const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const axios = require('axios');
const env = require('../config/env');
const { getFirebaseAdmin } = require('../config/firebase');
const { AppError } = require('../utils/apiResponse');

const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let cachedCerts = null;
let certsExpiresAt = 0;

async function hashPassword(plainPassword) {
  return bcrypt.hash(plainPassword, 12);
}

async function comparePassword(plainPassword, passwordHash) {
  if (!passwordHash) return false;
  return bcrypt.compare(plainPassword, passwordHash);
}

function signAuthToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      email: user.email,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function verifyAuthToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

async function getGooglePublicCerts() {
  if (cachedCerts && Date.now() < certsExpiresAt) {
    return cachedCerts;
  }
  const res = await axios.get(GOOGLE_CERTS_URL, { timeout: 10000 });
  const cacheControl = res.headers['cache-control'] || '';
  const match = cacheControl.match(/max-age=(\d+)/);
  const maxAgeSeconds = match ? parseInt(match[1], 10) : 3600;
  cachedCerts = res.data;
  certsExpiresAt = Date.now() + maxAgeSeconds * 1000;
  return cachedCerts;
}

/**
 * Verifies a Firebase Google Sign-In ID token.
 * Uses Firebase Admin SDK if configured; otherwise cryptographically verifies
 * RS256 signature & issuer/audience against Google's official public X.509 certificates.
 */
async function verifyFirebaseGoogleIdToken(idToken) {
  const admin = getFirebaseAdmin();
  if (admin) {
    const decoded = await admin.auth().verifyIdToken(idToken);
    return {
      uid: decoded.uid,
      email: decoded.email ? decoded.email.toLowerCase() : '',
      name: decoded.name || '',
      picture: decoded.picture || '',
    };
  }

  if (!env.firebaseProjectId) {
    throw new AppError(
      'Google Sign-In verification requires FIREBASE_PROJECT_ID in backend/.env.',
      503,
      'FIREBASE_NOT_CONFIGURED'
    );
  }

  const decodedHeader = jwt.decode(idToken, { complete: true });
  if (!decodedHeader?.header?.kid || decodedHeader.header.alg !== 'RS256') {
    throw new AppError('Invalid Google authentication token header.', 401, 'INVALID_TOKEN');
  }

  const certs = await getGooglePublicCerts();
  const publicCert = certs[decodedHeader.header.kid];
  if (!publicCert) {
    throw new AppError('Unable to verify Google token signing key.', 401, 'INVALID_TOKEN');
  }

  const verified = jwt.verify(idToken, publicCert, {
    algorithms: ['RS256'],
    audience: env.firebaseProjectId,
    issuer: `https://securetoken.google.com/${env.firebaseProjectId}`,
  });

  if (!verified.sub || !verified.email) {
    throw new AppError('Google token missing required identity claims.', 401, 'INVALID_TOKEN');
  }

  return {
    uid: verified.sub,
    email: String(verified.email).toLowerCase(),
    name: verified.name || '',
    picture: verified.picture || '',
  };
}

module.exports = {
  hashPassword,
  comparePassword,
  signAuthToken,
  verifyAuthToken,
  verifyFirebaseGoogleIdToken,
};
