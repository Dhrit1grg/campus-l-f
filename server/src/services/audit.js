import AuditLog from '../models/AuditLog.js';

export async function logAudit({ actor = null, action, entityType, entityId, meta = {}, ip = '' }) {
  try {
    await AuditLog.create({
      actor,
      action,
      entityType,
      entityId: String(entityId),
      meta,
      ip
    });
  } catch {
    /* audit logging should never crash primary request flow */
  }
}
