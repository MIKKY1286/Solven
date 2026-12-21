/**
 * Secure Super Admin Provisioning Script (MongoDB Authentication)
 *
 * Usage:
 *   Set SUPER_ADMIN_EMAIL, SUPER_ADMIN_NAME, SUPER_ADMIN_PASSWORD in backend/.env
 *   Run: npm run provision:super-admin
 */
require('dotenv').config();
const { connectDB } = require('../config/db');
const { User, AuditLog } = require('../models');
const { hashPassword } = require('../services/authTokenService');
const { ROLES, ADMIN_PERMISSIONS } = require('../utils/constants');

async function provisionSuperAdmin() {
  const email = (process.env.SUPER_ADMIN_EMAIL || '').toLowerCase().trim();
  const fullName = (process.env.SUPER_ADMIN_NAME || 'SOLVENN Super Admin').trim();
  const password = process.env.SUPER_ADMIN_PASSWORD || '';

  if (!email) {
    console.error('[SOLVENN][Provision] SUPER_ADMIN_EMAIL is required in .env');
    process.exit(1);
  }
  if (!password || password.length < 8) {
    console.error('[SOLVENN][Provision] SUPER_ADMIN_PASSWORD (min 8 chars) is required in .env');
    process.exit(1);
  }

  await connectDB();

  const passwordHash = await hashPassword(password);

  let user = await User.findOne({ email });
  if (user) {
    user.fullName = fullName;
    user.passwordHash = passwordHash;
    user.authProvider = user.firebaseUid && !user.firebaseUid.startsWith('pending_') ? 'both' : 'local';
    if (user.firebaseUid && user.firebaseUid.startsWith('pending_')) {
      user.firebaseUid = undefined;
    }
    user.role = ROLES.SUPER_ADMIN;
    user.permissions = ADMIN_PERMISSIONS;
    user.status = 'active';
    await user.save();
    console.log(`[SOLVENN][Provision] Updated existing SUPER_ADMIN in MongoDB: ${email}`);
  } else {
    user = await User.create({
      email,
      passwordHash,
      authProvider: 'local',
      fullName,
      role: ROLES.SUPER_ADMIN,
      permissions: ADMIN_PERMISSIONS,
      status: 'active',
    });
    console.log(`[SOLVENN][Provision] Provisioned new SUPER_ADMIN in MongoDB: ${email}`);
  }

  await AuditLog.create({
    actor: user._id,
    actorEmail: user.email,
    actorRole: ROLES.SUPER_ADMIN,
    action: 'super_admin.provision',
    resourceType: 'User',
    resourceId: String(user._id),
    summary: `Provisioned Super Admin account ${email} (MongoDB Auth)`,
  });

  process.exit(0);
}

provisionSuperAdmin().catch((err) => {
  console.error('[SOLVENN][Provision] Failed:', err.message);
  process.exit(1);
});
