import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from './ApiError.js';

function getJwtSecret() {
  if (!env.jwtSecret) {
    throw new ApiError(
      500,
      'JWT_SECRET is not configured in environment variables.'
    );
  }
  return env.jwtSecret;
}

export function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      ver: user.tokenVersion ?? 0,
    },
    getJwtSecret(),
    { expiresIn: env.jwtExpiresIn || '7d' }
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, getJwtSecret());
}

export function signBookingClaimToken(booking) {
  return jwt.sign(
    {
      sub: booking._id.toString(),
      bookingId: booking.bookingId,
      scope: 'booking_claim',
    },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

export function verifyBookingClaimToken(token) {
  const payload = jwt.verify(token, getJwtSecret());
  if (payload?.scope !== 'booking_claim' || !payload?.sub) {
    throw new ApiError(403, 'Invalid booking claim token');
  }
  return payload;
}
