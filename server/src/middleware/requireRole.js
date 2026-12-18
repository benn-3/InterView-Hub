import crypto from 'crypto';
import { USER_ROLES, hasAdminPermission } from '../../../shared/utils/adminRoles.js';

function timingSafeCompare(a, b) {
  const bufA = Buffer.from(String(a || ''));
  const bufB = Buffer.from(String(b || ''));
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Authorizes requests matching any of the explicitly permitted roles.
 * Always reads fresh req.user populated by requireAuth.
 */
export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required.',
        authenticated: false,
      });
    }

    if (req.user.isActive === false) {
      return res.status(403).json({
        success: false,
        error: 'Account has been deactivated.',
      });
    }

    const userRole = req.user.role || USER_ROLES.USER;
    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        error: 'Insufficient privileges. Access denied.',
      });
    }

    return next();
  };
}

export const requireMasterAdmin = requireRole(USER_ROLES.MASTER_ADMIN);
export const requireAdminOrMaster = requireRole(USER_ROLES.MASTER_ADMIN, USER_ROLES.ADMIN);

export function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required.',
      });
    }
    if (!hasAdminPermission(req.user, permission)) {
      return res.status(403).json({
        success: false,
        error: `Missing required administrative permission: ${permission}`,
      });
    }
    return next();
  };
}

/**
 * CSRF protection for cookie-authenticated administrative mutations.
 * Verifies session-bound X-CSRF-Token header and validates Origin/Referer when provided.
 */
export function requireAdminCsrf(req, res, next) {
  const method = String(req.method || 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return next();
  }

  const originHeader = req.get('origin');
  const refererHeader = req.get('referer');
  const hostHeader = req.get('host');

  if (originHeader || refererHeader) {
    const rawAllowed =
      process.env.ALLOWED_ORIGINS ||
      process.env.CLIENT_URL ||
      process.env.FRONTEND_URL ||
      'https://inter-view-hub.vercel.app,http://localhost:5173,http://localhost:5174';
    const allowedSet = new Set(
      rawAllowed.split(',').map((o) => o.trim().replace(/\/+$/, ''))
    );

    const candidateUrl = originHeader || refererHeader;
    try {
      const parsed = new URL(candidateUrl);
      const parsedOrigin = parsed.origin.replace(/\/+$/, '');
      const sameHost = hostHeader && parsed.host === hostHeader;
      const trustedHost =
        sameHost ||
        allowedSet.has(parsedOrigin) ||
        parsedOrigin.endsWith('.vercel.app') ||
        parsedOrigin.endsWith('.onrender.com');

      if (!trustedHost) {
        return res.status(403).json({
          success: false,
          error: 'CSRF origin check failed.',
        });
      }
    } catch {
      return res.status(403).json({
        success: false,
        error: 'Invalid request origin header.',
      });
    }
  }

  const sessionToken = req.session?.csrfToken;
  const headerToken = req.get('x-csrf-token');

  if (!sessionToken || !headerToken || !timingSafeCompare(sessionToken, headerToken)) {
    return res.status(403).json({
      success: false,
      error: 'Missing or invalid CSRF token for administrative mutation.',
    });
  }

  return next();
}
