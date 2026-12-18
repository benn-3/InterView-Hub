import mongoose from 'mongoose';
import { dataService } from '../services/dataService.js';
import { isDbConnected } from '../config/database.js';
import { getSandboxStatus } from '../services/codeExecutionService.js';
import { detectProviderConfig } from '../services/aiInterviewService.js';
import { ADMIN_PERMISSIONS, USER_ROLES } from '../../../shared/utils/adminRoles.js';
import {
  migrateCanonicalContentToDb,
  getContentSummary,
  listManagedContent,
  createManagedContentItem,
  updateManagedContentItem,
  getContentVersionHistory,
} from '../services/contentManagementService.js';

function getAuditContext(req) {
  return {
    actorId: req.user._id,
    actorEmail: req.user.email,
    actorRole: req.user.role,
    ipAddress: String(req.ip || ''),
    userAgent: String(req.get('user-agent') || '').slice(0, 240),
  };
}

function sanitizePermissions(permissions) {
  if (!Array.isArray(permissions)) return [];
  const allowed = new Set(ADMIN_PERMISSIONS);
  return Array.from(new Set(permissions.filter((p) => allowed.has(p))));
}

export async function getMasterAdminDashboard(req, res, next) {
  try {
    const dashboard = await dataService.getMasterAdminDashboardStats();
    return res.status(200).json({
      success: true,
      dashboard,
    });
  } catch (error) {
    return next(error);
  }
}

export async function listAdminUsers(req, res, next) {
  try {
    const { search = '', role = 'all', status = 'all', page = 1, limit = 20 } = req.query || {};
    const result = await dataService.listUsersForAdmin({ search, role, status, page, limit });
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getAdminUserDetail(req, res, next) {
  try {
    const detail = await dataService.getUserDetailForAdmin(req.params.userId);
    if (!detail) {
      return res.status(404).json({
        success: false,
        error: 'User not found.',
      });
    }
    return res.status(200).json({
      success: true,
      user: detail,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateAdminUserStatus(req, res, next) {
  try {
    const { userId } = req.params;
    const { isActive } = req.body;
    const targetUser = await dataService.findUserById(userId);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        error: 'User not found.',
      });
    }

    if (targetUser.role === USER_ROLES.MASTER_ADMIN) {
      return res.status(403).json({
        success: false,
        error: 'Primary Master Admin account cannot be deactivated.',
      });
    }

    if (targetUser._id.toString() === req.user._id.toString() && isActive === false) {
      return res.status(403).json({
        success: false,
        error: 'You cannot deactivate your own active account.',
      });
    }

    const previousState = targetUser.isActive !== false;
    targetUser.isActive = Boolean(isActive);
    targetUser.deactivatedAt = isActive ? null : new Date();
    targetUser.deactivatedBy = isActive ? null : req.user._id;
    targetUser.sessionVersion = Number(targetUser.sessionVersion || 0) + (isActive ? 0 : 1);
    await targetUser.save();

    if (!isActive) {
      await dataService.revokeUserSessions(targetUser._id);
    }

    await dataService.createAdminAuditLog({
      ...getAuditContext(req),
      action: isActive ? 'USER_REACTIVATED' : 'USER_DEACTIVATED',
      targetType: 'user',
      targetId: targetUser._id.toString(),
      targetSummary: `${isActive ? 'Reactivated' : 'Deactivated'} user ${targetUser.email}`,
      metadata: {
        previousIsActive: previousState,
        newIsActive: Boolean(isActive),
      },
    });

    return res.status(200).json({
      success: true,
      user: targetUser.toPublicProfile(),
      message: isActive ? 'User account reactivated.' : 'User account deactivated and sessions invalidated.',
    });
  } catch (error) {
    return next(error);
  }
}

export async function revokeAdminUserSessions(req, res, next) {
  try {
    const targetUser = await dataService.findUserById(req.params.userId);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        error: 'User not found.',
      });
    }
    if (targetUser._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        error: 'Use sign out to end your own active session.',
      });
    }

    await dataService.revokeUserSessions(targetUser._id);

    await dataService.createAdminAuditLog({
      ...getAuditContext(req),
      action: 'SESSIONS_REVOKED',
      targetType: 'user',
      targetId: targetUser._id.toString(),
      targetSummary: `Revoked active sessions for ${targetUser.email}`,
      metadata: {
        targetRole: targetUser.role || USER_ROLES.USER,
      },
    });

    return res.status(200).json({
      success: true,
      message: `Active sessions revoked for ${targetUser.email}.`,
    });
  } catch (error) {
    return next(error);
  }
}

export async function listAdmins(req, res, next) {
  try {
    const [masters, admins] = await Promise.all([
      dataService.listUsersForAdmin({ role: USER_ROLES.MASTER_ADMIN, page: 1, limit: 10 }),
      dataService.listUsersForAdmin({ role: USER_ROLES.ADMIN, page: 1, limit: 100 }),
    ]);
    return res.status(200).json({
      success: true,
      admins: [...(masters.users || []), ...(admins.users || [])],
      availablePermissions: ADMIN_PERMISSIONS,
    });
  } catch (error) {
    return next(error);
  }
}

export async function promoteUserToAdmin(req, res, next) {
  try {
    const { userId, permissions = [] } = req.body;
    const targetUser = await dataService.findUserById(userId);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        error: 'User not found.',
      });
    }

    if (targetUser.role === USER_ROLES.MASTER_ADMIN) {
      return res.status(403).json({
        success: false,
        error: 'Primary Master Admin cannot be reassigned.',
      });
    }

    if (targetUser.isActive === false) {
      return res.status(400).json({
        success: false,
        error: 'Reactivate the user account before promoting to admin.',
      });
    }

    const cleanPermissions = sanitizePermissions(permissions);
    const previousRole = targetUser.role || USER_ROLES.USER;
    targetUser.role = USER_ROLES.ADMIN;
    targetUser.permissions = cleanPermissions;
    await targetUser.save();
    await dataService.revokeUserSessions(targetUser._id);

    await dataService.createAdminAuditLog({
      ...getAuditContext(req),
      action: 'ADMIN_PROMOTED',
      targetType: 'admin',
      targetId: targetUser._id.toString(),
      targetSummary: `Promoted ${targetUser.email} from ${previousRole} to admin`,
      metadata: {
        previousRole,
        newRole: USER_ROLES.ADMIN,
        permissions: cleanPermissions,
      },
    });

    return res.status(200).json({
      success: true,
      user: targetUser.toPublicProfile(),
      message: `${targetUser.email} promoted to Admin.`,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateAdminPermissions(req, res, next) {
  try {
    const targetUser = await dataService.findUserById(req.params.userId);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        error: 'User not found.',
      });
    }

    if (targetUser.role === USER_ROLES.MASTER_ADMIN) {
      return res.status(403).json({
        success: false,
        error: 'Primary Master Admin holds immutable universal permissions.',
      });
    }

    if (targetUser.role !== USER_ROLES.ADMIN) {
      return res.status(400).json({
        success: false,
        error: 'Target user must hold admin role before modifying admin permissions.',
      });
    }

    const cleanPermissions = sanitizePermissions(req.body.permissions);
    const previousPermissions = Array.isArray(targetUser.permissions) ? [...targetUser.permissions] : [];
    targetUser.permissions = cleanPermissions;
    await targetUser.save();
    await dataService.revokeUserSessions(targetUser._id);

    await dataService.createAdminAuditLog({
      ...getAuditContext(req),
      action: 'PERMISSIONS_UPDATED',
      targetType: 'admin',
      targetId: targetUser._id.toString(),
      targetSummary: `Updated admin permissions for ${targetUser.email}`,
      metadata: {
        previousPermissions,
        newPermissions: cleanPermissions,
      },
    });

    return res.status(200).json({
      success: true,
      user: targetUser.toPublicProfile(),
      message: 'Admin permissions updated and active sessions invalidated.',
    });
  } catch (error) {
    return next(error);
  }
}

export async function revokeAdminRole(req, res, next) {
  try {
    const targetUser = await dataService.findUserById(req.params.userId);
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        error: 'User not found.',
      });
    }

    if (targetUser.role === USER_ROLES.MASTER_ADMIN) {
      return res.status(403).json({
        success: false,
        error: 'Primary Master Admin cannot be demoted or removed.',
      });
    }

    if (targetUser.role !== USER_ROLES.ADMIN) {
      return res.status(400).json({
        success: false,
        error: 'Target user is not currently an admin.',
      });
    }

    const previousPermissions = Array.isArray(targetUser.permissions) ? [...targetUser.permissions] : [];
    targetUser.role = USER_ROLES.USER;
    targetUser.permissions = [];
    await targetUser.save();
    await dataService.revokeUserSessions(targetUser._id);

    await dataService.createAdminAuditLog({
      ...getAuditContext(req),
      action: 'ADMIN_REVOKED',
      targetType: 'admin',
      targetId: targetUser._id.toString(),
      targetSummary: `Revoked admin privileges from ${targetUser.email}`,
      metadata: {
        previousRole: USER_ROLES.ADMIN,
        newRole: USER_ROLES.USER,
        previousPermissions,
      },
    });

    return res.status(200).json({
      success: true,
      user: targetUser.toPublicProfile(),
      message: `Admin privileges revoked from ${targetUser.email}.`,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getRolesMatrix(req, res, next) {
  try {
    const counts = await dataService.getRoleCountsForAdmin();
    return res.status(200).json({
      success: true,
      counts,
      availablePermissions: ADMIN_PERMISSIONS,
      roles: [
        {
          id: USER_ROLES.MASTER_ADMIN,
          label: 'Master Admin',
          description:
            'Single primary system owner. Exclusively controls admin lifecycle, user deactivation, content CMS, audit logs, and platform settings.',
          capabilities: [
            'Promote/revoke admins & permissions',
            'Deactivate/reactivate user accounts',
            'Manage all curriculum content & publishing',
            'Access platform analytics, monitoring & audit logs',
            'Configure global platform settings',
          ],
          memberCount: counts.masterAdmins,
        },
        {
          id: USER_ROLES.ADMIN,
          label: 'Delegated Admin',
          description:
            'Optional delegated role configured with explicit permission flags. Blocked from Master Admin exclusive governance routes.',
          capabilities: ADMIN_PERMISSIONS,
          memberCount: counts.admins,
        },
        {
          id: USER_ROLES.USER,
          label: 'Student / Learner',
          description:
            'Default role assigned on Google OAuth sign-in. Accesses curriculum guides, assessments, flashcards, coding workspace, and personal readiness.',
          capabilities: ['study_guides', 'assessments', 'flashcards', 'coding_workspace', 'mock_interviews'],
          memberCount: counts.users,
        },
      ],
    });
  } catch (error) {
    return next(error);
  }
}

export async function getAdminContentSummary(req, res, next) {
  try {
    const summary = await getContentSummary();
    return res.status(200).json({
      success: true,
      summary,
    });
  } catch (error) {
    return next(error);
  }
}

export async function triggerContentMigration(req, res, next) {
  try {
    const result = await migrateCanonicalContentToDb(req.user);
    return res.status(200).json({
      success: true,
      ...result,
      message: 'Canonical curriculum content synchronized to database.',
    });
  } catch (error) {
    return next(error);
  }
}

export async function listAdminContentItems(req, res, next) {
  try {
    const { entityType } = req.params;
    const {
      search = '',
      subject = 'all',
      status = 'all',
      includeDeleted = 'false',
      page = 1,
      limit = 20,
    } = req.query || {};

    const result = await listManagedContent(entityType, {
      search,
      subject,
      status,
      includeDeleted: String(includeDeleted) === 'true',
      page,
      limit,
    });

    return res.status(200).json({
      success: true,
      entityType,
      ...result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function createAdminContentItem(req, res, next) {
  try {
    const { entityType } = req.params;
    const created = await createManagedContentItem(entityType, req.body || {}, req.user);
    return res.status(201).json({
      success: true,
      item: created,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateAdminContentItem(req, res, next) {
  try {
    const { entityType, itemId } = req.params;
    const updated = await updateManagedContentItem(entityType, itemId, req.body || {}, req.user, 'updated');
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Content item not found.' });
    }
    return res.status(200).json({
      success: true,
      item: updated,
    });
  } catch (error) {
    return next(error);
  }
}

export async function toggleAdminContentPublish(req, res, next) {
  try {
    const { entityType, itemId } = req.params;
    const { status } = req.body;
    const action = status === 'published' ? 'published' : 'drafted';
    const updated = await updateManagedContentItem(entityType, itemId, { status }, req.user, action);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Content item not found.' });
    }
    return res.status(200).json({
      success: true,
      item: updated,
    });
  } catch (error) {
    return next(error);
  }
}

export async function softDeleteAdminContentItem(req, res, next) {
  try {
    const { entityType, itemId } = req.params;
    const updated = await updateManagedContentItem(
      entityType,
      itemId,
      { isDeleted: true, deletedAt: new Date(), deletedBy: req.user._id },
      req.user,
      'soft_deleted'
    );
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Content item not found.' });
    }
    return res.status(200).json({
      success: true,
      item: updated,
      message: `${itemId} moved to soft-deleted state.`,
    });
  } catch (error) {
    return next(error);
  }
}

export async function restoreAdminContentItem(req, res, next) {
  try {
    const { entityType, itemId } = req.params;
    const updated = await updateManagedContentItem(
      entityType,
      itemId,
      { isDeleted: false, deletedAt: null, deletedBy: null },
      req.user,
      'restored'
    );
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Content item not found.' });
    }
    return res.status(200).json({
      success: true,
      item: updated,
      message: `${itemId} restored.`,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getAdminContentVersions(req, res, next) {
  try {
    const { entityType, itemId } = req.params;
    const versions = await getContentVersionHistory(entityType, itemId);
    return res.status(200).json({
      success: true,
      versions,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getPlatformAnalytics(req, res, next) {
  try {
    const analytics = await dataService.getPlatformAnalyticsForAdmin();
    return res.status(200).json({
      success: true,
      analytics,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getSystemMonitoring(req, res, next) {
  try {
    const mem = process.memoryUsage();
    const providerCfg = detectProviderConfig();
    const sandboxStatus = await getSandboxStatus();

    return res.status(200).json({
      success: true,
      monitoring: {
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptimeSeconds: Math.round(process.uptime()),
        nodeVersion: process.version,
        environment: process.env.NODE_ENV || 'development',
        database: {
          connected: isDbConnected(),
          mode: isDbConnected() ? 'mongodb_atlas' : 'memory_fallback',
          readyState: mongoose.connection.readyState,
        },
        memory: {
          rssMb: Math.round((mem.rss / 1024 / 1024) * 10) / 10,
          heapUsedMb: Math.round((mem.heapUsed / 1024 / 1024) * 10) / 10,
          heapTotalMb: Math.round((mem.heapTotal / 1024 / 1024) * 10) / 10,
        },
        integrations: {
          aiProvider: {
            provider: providerCfg.provider || 'none',
            configured: Boolean(providerCfg.apiKey),
            model: providerCfg.model || null,
          },
          sandboxStatus,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
}

export async function listAuditLogs(req, res, next) {
  try {
    const { action = 'all', targetType = 'all', page = 1, limit = 25 } = req.query || {};
    const safeLimit = Math.min(Math.max(Number(limit) || 25, 1), 100);
    const safePage = Math.max(Number(page) || 1, 1);
    const skip = (safePage - 1) * safeLimit;
    const result = await dataService.listAdminAuditLogs({
      action,
      targetType,
      limit: safeLimit,
      skip,
    });
    return res.status(200).json({
      success: true,
      logs: result.logs,
      total: result.total,
      page: safePage,
      limit: safeLimit,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getAdminPlatformSettings(req, res, next) {
  try {
    const settings = await dataService.getPlatformSettings();
    return res.status(200).json({
      success: true,
      settings,
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateAdminPlatformSettings(req, res, next) {
  try {
    const settings = await dataService.updatePlatformSettings(req.body || {}, req.user);
    return res.status(200).json({
      success: true,
      settings,
      message: 'Platform settings saved.',
    });
  } catch (error) {
    return next(error);
  }
}
