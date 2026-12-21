const { AuditLog } = require('../models');

async function logAudit({ req, actor, action, resourceType, resourceId = '', summary = '', details = {} }) {
  try {
    const user = actor || req?.user || null;
    await AuditLog.create({
      actor: user?._id || null,
      actorEmail: user?.email || 'system',
      actorRole: user?.role || 'system',
      action,
      resourceType,
      resourceId: resourceId ? String(resourceId) : '',
      summary,
      details,
      ipAddress: req?.ip || req?.headers?.['x-forwarded-for'] || '',
      userAgent: req?.headers?.['user-agent'] || '',
    });
  } catch (err) {
    console.error('[SOLVENN][Audit] Failed to write audit log:', err.message);
  }
}

module.exports = { logAudit };
