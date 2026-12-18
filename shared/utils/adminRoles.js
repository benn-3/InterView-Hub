export const USER_ROLES = Object.freeze({
  MASTER_ADMIN: 'master_admin',
  ADMIN: 'admin',
  USER: 'user',
});

export const VALID_ROLES = Object.freeze([
  USER_ROLES.MASTER_ADMIN,
  USER_ROLES.ADMIN,
  USER_ROLES.USER,
]);

export const ADMIN_PERMISSIONS = Object.freeze([
  'manage_content',
  'view_analytics',
  'view_users',
  'view_monitoring',
]);

export function isMasterAdminUser(user) {
  return Boolean(user && user.role === USER_ROLES.MASTER_ADMIN && user.isActive !== false);
}

export function isAdminOrMasterUser(user) {
  return Boolean(
    user &&
      user.isActive !== false &&
      (user.role === USER_ROLES.MASTER_ADMIN || user.role === USER_ROLES.ADMIN)
  );
}

export function hasAdminPermission(user, permission) {
  if (!user || user.isActive === false) return false;
  if (user.role === USER_ROLES.MASTER_ADMIN) return true;
  if (user.role !== USER_ROLES.ADMIN) return false;
  return Array.isArray(user.permissions) && user.permissions.includes(permission);
}
