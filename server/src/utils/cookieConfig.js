/**
 * Shared session cookie configuration helper to keep authController and requireAuth consistent.
 */
export function getSessionCookieName() {
  return process.env.SESSION_COOKIE_NAME || 'interview_hub_sid';
}

export function getSessionCookieOptions() {
  const isDeployed =
    process.env.NODE_ENV === 'production' ||
    Boolean(process.env.RENDER) ||
    Boolean(process.env.VERCEL);

  return {
    path: '/',
    httpOnly: true,
    secure: isDeployed,
    sameSite: isDeployed ? 'none' : 'lax',
  };
}
