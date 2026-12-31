import AuditLog from '../models/AuditLog.js';

export const logAudit = async (req, { action, entity, entityId = '', details = '' }) => {
  try {
    if (!req?.user) return;
    await AuditLog.create({
      user: req.user._id,
      userEmail: req.user.email,
      userRole: req.user.role,
      action,
      entity,
      entityId: String(entityId || ''),
      details,
      ipAddress: req.ip || req.headers['x-forwarded-for'] || '',
    });
  } catch (err) {
    console.error('Audit log error:', err.message);
  }
};
