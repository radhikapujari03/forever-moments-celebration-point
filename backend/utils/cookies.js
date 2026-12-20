import { env } from '../config/env.js';

export const AUTH_COOKIE_NAME = env.cookie.name;

function baseCookieOptions() {
  return {
    httpOnly: true,
    secure: env.cookie.secure,
    sameSite: env.cookie.sameSite,
    path: '/',
  };
}

export function setAuthCookie(res, token) {
  // Issue a browser session cookie (no Max-Age/Expires) so sessions end when the browser closes.
  res.cookie(AUTH_COOKIE_NAME, token, baseCookieOptions());
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, baseCookieOptions());
}
