import { env } from '../config/env.js';
import { User } from '../models/index.js';
import { logAdminAction } from '../services/adminAuditService.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { clearAuthCookie, setAuthCookie } from '../utils/cookies.js';
import { signAccessToken } from '../utils/jwt.js';

function buildAuthPayload(user) {
  return {
    user: user.toJSON(),
    accessToken: signAccessToken(user),
  };
}

async function performAdminLogin(req, res) {
  const { email, password } = req.validated;

  const user = await User.findOne({ email }).select(
    '+password +tokenVersion +failedLoginAttempts +lockUntil'
  );

  if (user && user.lockUntil && new Date(user.lockUntil) > new Date()) {
    await logAdminAction({
      admin: user,
      action: 'ADMIN_LOGIN_LOCKED_ATTEMPT',
      resourceType: 'Admin',
      resourceId: user._id,
      summary: 'Login attempted while account is temporarily locked',
      req,
    });
    throw new ApiError(
      423,
      'Account temporarily locked due to repeated failed login attempts. Please try again later.'
    );
  }

  if (!user || !(await user.comparePassword(password))) {
    if (user) {
      const nextAttempts = (user.failedLoginAttempts || 0) + 1;
      const reachedLimit = nextAttempts >= env.maxFailedLoginAttempts;
      user.failedLoginAttempts = nextAttempts;
      if (reachedLimit) {
        user.lockUntil = new Date(
          Date.now() + env.loginLockoutMinutes * 60 * 1000
        );
      }
      await user.save();

      await logAdminAction({
        admin: user,
        action: reachedLimit ? 'ADMIN_ACCOUNT_LOCKED' : 'ADMIN_LOGIN_FAILED',
        resourceType: 'Admin',
        resourceId: user._id,
        summary: reachedLimit
          ? `Account locked after ${nextAttempts} failed login attempts`
          : `Failed login attempt ${nextAttempts}/${env.maxFailedLoginAttempts}`,
        req,
      });

      if (reachedLimit) {
        throw new ApiError(
          423,
          'Account temporarily locked due to repeated failed login attempts. Please try again later.'
        );
      }
    } else {
      await logAdminAction({
        adminEmail: email,
        action: 'ADMIN_LOGIN_FAILED',
        resourceType: 'Admin',
        summary: 'Failed login attempt for unknown email',
        req,
      });
    }
    throw new ApiError(401, 'Invalid email or password');
  }

  if (user.role !== 'admin') {
    await logAdminAction({
      admin: user,
      action: 'NON_ADMIN_LOGIN_REJECTED',
      resourceType: 'Admin',
      resourceId: user._id,
      summary: 'Rejected non-admin authentication attempt',
      req,
    });
    throw new ApiError(403, 'Administrator privileges are required to sign in');
  }

  if (user.isActive === false) {
    throw new ApiError(403, 'This administrator account is inactive');
  }

  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  user.lastLoginAt = new Date();
  await user.save();

  const payload = buildAuthPayload(user);
  setAuthCookie(res, payload.accessToken);

  await logAdminAction({
    admin: user,
    action: 'ADMIN_LOGIN_SUCCESS',
    resourceType: 'Admin',
    resourceId: user._id,
    summary: 'Administrator signed in',
    req,
  });

  res
    .status(200)
    .json(new ApiResponse(200, payload, 'Admin authenticated successfully'));
}

export const login = asyncHandler(performAdminLogin);
export const adminLogin = asyncHandler(performAdminLogin);

export const getMe = asyncHandler(async (req, res) => {
  res
    .status(200)
    .json(new ApiResponse(200, { user: req.user.toJSON() }, 'Profile fetched'));
});

export const updateMe = asyncHandler(async (req, res) => {
  const updates = req.validated;
  const user = await User.findById(req.user._id);

  if (!user) {
    throw new ApiError(404, 'Administrator account not found');
  }

  if (updates.email && updates.email !== user.email) {
    const existing = await User.exists({
      email: updates.email,
      _id: { $ne: user._id },
    });
    if (existing) {
      throw new ApiError(409, 'An account with this email already exists');
    }
  }

  for (const field of ['fullName', 'email', 'phone']) {
    if (updates[field] !== undefined) user[field] = updates[field];
  }

  await user.save();

  res
    .status(200)
    .json(new ApiResponse(200, { user: user.toJSON() }, 'Profile updated'));
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.validated;

  const user = await User.findById(req.user._id).select('+password +tokenVersion');
  if (!user) {
    throw new ApiError(404, 'Administrator account not found');
  }

  const matches = await user.comparePassword(currentPassword);
  if (!matches) {
    throw new ApiError(401, 'Current password is incorrect');
  }

  user.password = newPassword;
  user.tokenVersion = (user.tokenVersion ?? 0) + 1;
  user.failedLoginAttempts = 0;
  user.lockUntil = null;
  await user.save();

  const payload = buildAuthPayload(user);
  setAuthCookie(res, payload.accessToken);

  await logAdminAction({
    admin: user,
    action: 'ADMIN_PASSWORD_CHANGED',
    resourceType: 'Admin',
    resourceId: user._id,
    summary: 'Administrator rotated password and invalidated old sessions',
    req,
  });

  res
    .status(200)
    .json(new ApiResponse(200, payload, 'Password changed successfully'));
});

export const logout = asyncHandler(async (req, res) => {
  if (req.user) {
    const user = await User.findById(req.user._id).select('+tokenVersion');
    if (user) {
      user.tokenVersion = (user.tokenVersion ?? 0) + 1;
      await user.save();
    }
    await logAdminAction({
      admin: req.user,
      action: 'ADMIN_LOGOUT',
      resourceType: 'Admin',
      resourceId: req.user._id,
      summary: 'Administrator logged out and invalidated session',
      req,
    });
  }

  clearAuthCookie(res);
  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        null,
        'Logged out successfully. Your session cookie has been cleared.'
      )
    );
});
