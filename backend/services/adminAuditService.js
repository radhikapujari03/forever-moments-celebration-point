import { AdminAuditLog } from '../models/AdminAuditLog.js';

export async function logAdminAction({
  admin = null,
  adminEmail = '',
  action,
  resourceType = '',
  resourceId = '',
  summary = '',
  req = null,
} = {}) {
  try {
    if (!action) return null;
    const ipAddress =
      req?.ip ||
      req?.headers?.['x-forwarded-for']?.toString().split(',')[0]?.trim() ||
      '';

    return await AdminAuditLog.create({
      adminId: admin?._id || null,
      adminEmail: admin?.email || adminEmail || '',
      action,
      resourceType,
      resourceId: resourceId ? String(resourceId) : '',
      summary: String(summary || '').slice(0, 300),
      ipAddress,
    });
  } catch {
    // Audit logging should never crash operational requests.
    return null;
  }
}
