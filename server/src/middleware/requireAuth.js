import { dataService } from '../services/dataService.js';
import { getSessionCookieName, getSessionCookieOptions } from '../utils/cookieConfig.js';

/**
 * Middleware ensuring the request has an active, authenticated session.
 * Derives user ID strictly from the verified server-side session.
 */
export async function requireAuth(req, res, next) {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required. Please sign in with Google.',
      authenticated: false,
    });
  }

  try {
    const user = await dataService.findUserById(req.session.userId);

    if (!user) {
      // Session exists but user was deleted
      const cookieName = getSessionCookieName();
      const cookieOptions = getSessionCookieOptions();
      req.session.destroy(() => {});
      res.clearCookie(cookieName, cookieOptions);
      return res.status(401).json({
        success: false,
        error: 'User account no longer exists. Session invalidated.',
        authenticated: false,
      });
    }

    if (user.isActive === false) {
      const cookieName = getSessionCookieName();
      const cookieOptions = getSessionCookieOptions();
      req.session.destroy(() => {});
      res.clearCookie(cookieName, cookieOptions);
      return res.status(403).json({
        success: false,
        error: 'Your account has been deactivated. Contact the Master Admin.',
        authenticated: false,
      });
    }

    if (
      typeof req.session.sessionVersion === 'number' &&
      req.session.sessionVersion !== Number(user.sessionVersion || 0)
    ) {
      const cookieName = getSessionCookieName();
      const cookieOptions = getSessionCookieOptions();
      req.session.destroy(() => {});
      res.clearCookie(cookieName, cookieOptions);
      return res.status(401).json({
        success: false,
        error: 'Session invalidated due to account status or permission changes. Please sign in again.',
        authenticated: false,
      });
    }

    req.user = user;
    next();
  } catch (error) {
    console.error('requireAuth error:', error);
    return res.status(500).json({
      success: false,
      error: 'Internal authentication validation failure.',
    });
  }
}
