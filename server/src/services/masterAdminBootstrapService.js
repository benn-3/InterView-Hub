import { dataService } from './dataService.js';
import { USER_ROLES } from '../../../shared/utils/adminRoles.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * One-time bootstrap that promotes an existing verified account matching MASTER_ADMIN_EMAIL
 * to the sole primary `master_admin`. Refuses to create a second Master Admin.
 */
export async function bootstrapMasterAdmin({ email }) {
  const normalizedEmail = String(email || '').toLowerCase().trim();
  if (!normalizedEmail || !EMAIL_RE.test(normalizedEmail)) {
    const err = new Error('Valid MASTER_ADMIN_EMAIL is required to bootstrap the Master Admin.');
    err.statusCode = 400;
    throw err;
  }

  const existingMaster = await dataService.findMasterAdmin();
  if (existingMaster) {
    const err = new Error(
      `Primary Master Admin is already initialized (${existingMaster.email}). Duplicate Master Admin creation is forbidden.`
    );
    err.statusCode = 409;
    throw err;
  }

  const targetUser = await dataService.findUserByEmail(normalizedEmail);
  if (!targetUser) {
    const err = new Error(
      `No existing user account found for ${normalizedEmail}. Sign in once with Google OAuth first, then run bootstrap again.`
    );
    err.statusCode = 404;
    throw err;
  }

  const previousRole = targetUser.role || USER_ROLES.USER;
  targetUser.role = USER_ROLES.MASTER_ADMIN;
  targetUser.permissions = [];
  targetUser.isActive = true;
  targetUser.deactivatedAt = null;
  targetUser.deactivatedBy = null;
  targetUser.sessionVersion = Number(targetUser.sessionVersion || 0) + 1;
  await targetUser.save();

  await dataService.createAdminAuditLog({
    actorId: targetUser._id,
    actorEmail: targetUser.email,
    actorRole: USER_ROLES.MASTER_ADMIN,
    action: 'MASTER_ADMIN_BOOTSTRAPPED',
    targetType: 'user',
    targetId: targetUser._id.toString(),
    targetSummary: `Bootstrapped primary Master Admin (${targetUser.email}) from role "${previousRole}"`,
    metadata: {
      previousRole,
      newRole: USER_ROLES.MASTER_ADMIN,
      method: 'cli_bootstrap',
    },
  });

  return targetUser;
}
