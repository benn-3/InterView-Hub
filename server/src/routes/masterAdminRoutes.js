import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { requireAuth } from '../middleware/requireAuth.js';
import { requireMasterAdmin, requireAdminCsrf } from '../middleware/requireRole.js';
import {
  getMasterAdminDashboard,
  listAdminUsers,
  getAdminUserDetail,
  updateAdminUserStatus,
  revokeAdminUserSessions,
  listAdmins,
  promoteUserToAdmin,
  updateAdminPermissions,
  revokeAdminRole,
  getRolesMatrix,
  getAdminContentSummary,
  triggerContentMigration,
  listAdminContentItems,
  createAdminContentItem,
  updateAdminContentItem,
  toggleAdminContentPublish,
  softDeleteAdminContentItem,
  restoreAdminContentItem,
  getAdminContentVersions,
  getPlatformAnalytics,
  getSystemMonitoring,
  listAuditLogs,
  getAdminPlatformSettings,
  updateAdminPlatformSettings,
} from '../controllers/masterAdminController.js';
import {
  validateAdminUserIdParam,
  validateAdminUserStatus,
  validateAdminPromote,
  validateAdminPermissionsUpdate,
  validateContentEntityParam,
  validateContentItemParam,
  validateContentPublishToggle,
  validatePlatformSettingsUpdate,
} from '../validators/index.js';

const router = Router();

const masterAdminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 240,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
  message: {
    success: false,
    error: 'Too many administrative requests. Please slow down.',
  },
});

router.use(masterAdminLimiter);
router.use(requireAuth);
router.use(requireMasterAdmin);
router.use(requireAdminCsrf);

router.get('/dashboard', getMasterAdminDashboard);

router.get('/users', listAdminUsers);
router.get('/users/:userId', validateAdminUserIdParam, getAdminUserDetail);
router.patch('/users/:userId/status', validateAdminUserStatus, updateAdminUserStatus);
router.post('/users/:userId/revoke-sessions', validateAdminUserIdParam, revokeAdminUserSessions);

router.get('/admins', listAdmins);
router.post('/admins/promote', validateAdminPromote, promoteUserToAdmin);
router.patch('/admins/:userId/permissions', validateAdminPermissionsUpdate, updateAdminPermissions);
router.post('/admins/:userId/revoke', validateAdminUserIdParam, revokeAdminRole);

router.get('/roles', getRolesMatrix);

router.get('/content/summary', getAdminContentSummary);
router.post('/content/migrate', triggerContentMigration);
router.get('/content/:entityType', validateContentEntityParam, listAdminContentItems);
router.post('/content/:entityType', validateContentEntityParam, createAdminContentItem);
router.patch('/content/:entityType/:itemId', validateContentItemParam, updateAdminContentItem);
router.patch('/content/:entityType/:itemId/publish', validateContentPublishToggle, toggleAdminContentPublish);
router.delete('/content/:entityType/:itemId', validateContentItemParam, softDeleteAdminContentItem);
router.post('/content/:entityType/:itemId/restore', validateContentItemParam, restoreAdminContentItem);
router.get('/content/:entityType/:itemId/versions', validateContentItemParam, getAdminContentVersions);

router.get('/analytics', getPlatformAnalytics);
router.get('/monitoring', getSystemMonitoring);
router.get('/audit-logs', listAuditLogs);
router.get('/settings', getAdminPlatformSettings);
router.patch('/settings', validatePlatformSettingsUpdate, updateAdminPlatformSettings);

export default router;
