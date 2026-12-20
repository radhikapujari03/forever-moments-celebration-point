import { logAdminAction } from '../services/adminAuditService.js';
import {
  getBusinessSettings,
  invalidateBusinessSettingsCache,
  toPublicBusinessSettings,
} from '../services/businessSettingsService.js';
import { deleteMediaImage } from '../services/mediaService.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { normalizeUtcDate, parseTimeToMinutes, isValidTimeZone } from '../utils/timeSlot.js';

function validateSettingsConsistency(settings) {
  if (settings.timezone && !isValidTimeZone(settings.timezone)) {
    throw new ApiError(400, 'Validation failed', [
      { field: 'timezone', message: 'Must be a valid IANA timezone (e.g. Asia/Kolkata)' },
    ]);
  }
  if (parseTimeToMinutes(settings.closeTime) <= parseTimeToMinutes(settings.openTime)) {
    throw new ApiError(400, 'Validation failed', [
      { field: 'closeTime', message: 'Closing time must be after opening time' },
    ]);
  }

  const windowMinutes =
    parseTimeToMinutes(settings.closeTime) - parseTimeToMinutes(settings.openTime);
  if (settings.slotIntervalMinutes > windowMinutes) {
    throw new ApiError(400, 'Validation failed', [
      {
        field: 'slotIntervalMinutes',
        message: 'Slot interval cannot be longer than the business day',
      },
    ]);
  }

  const uniqueDays = [...new Set(settings.weeklyClosedDays || [])];
  if (uniqueDays.length !== (settings.weeklyClosedDays || []).length) {
    throw new ApiError(400, 'Validation failed', [
      { field: 'weeklyClosedDays', message: 'Duplicate days are not allowed' },
    ]);
  }

  if (Array.isArray(settings.holidays)) {
    const seen = new Set();
    settings.holidays = settings.holidays.map((holiday) => {
      const normalized = normalizeUtcDate(holiday.date);
      const key = normalized.toISOString().slice(0, 10);
      if (seen.has(key)) {
        throw new ApiError(400, 'Validation failed', [
          { field: 'holidays', message: `Duplicate holiday date: ${key}` },
        ]);
      }
      seen.add(key);
      return { date: normalized, label: holiday.label || '' };
    });
  }
}

export const getAdminSettings = asyncHandler(async (_req, res) => {
  const settings = await getBusinessSettings();
  res.status(200).json(
    new ApiResponse(200, { settings }, 'Business settings fetched successfully')
  );
});

export const getPublicSettings = asyncHandler(async (_req, res) => {
  const settings = await getBusinessSettings();
  res.status(200).json(
    new ApiResponse(
      200,
      { settings: toPublicBusinessSettings(settings) },
      'Business settings fetched successfully'
    )
  );
});

export const updateBusinessSettings = asyncHandler(async (req, res) => {
  const updates = req.validated;

  if (!updates || Object.keys(updates).length === 0) {
    throw new ApiError(400, 'No valid fields were provided for the update');
  }

  const settings = await getBusinessSettings({ bypassCache: true });
  const previousLogoPublicId = settings.logoPublicId;
  const previousHeroPublicId = settings.heroImagePublicId;

  for (const [field, value] of Object.entries(updates)) {
    settings[field] = value;
  }
  settings.updatedBy = req.user?._id || null;

  validateSettingsConsistency(settings);
  await settings.save();
  invalidateBusinessSettingsCache();

  if (previousLogoPublicId && previousLogoPublicId !== settings.logoPublicId) {
    await deleteMediaImage(previousLogoPublicId).catch(() => {});
  }
  if (previousHeroPublicId && previousHeroPublicId !== settings.heroImagePublicId) {
    await deleteMediaImage(previousHeroPublicId).catch(() => {});
  }

  await logAdminAction({
    admin: req.user,
    action: 'SETTINGS_UPDATED',
    resourceType: 'BusinessSettings',
    resourceId: settings._id,
    summary: 'Updated business and booking configuration',
    req,
  });

  res.status(200).json(
    new ApiResponse(200, { settings }, 'Business settings updated successfully')
  );
});

export const resetBusinessSettings = asyncHandler(async (req, res) => {
  const settings = await getBusinessSettings({ bypassCache: true });
  // Preserve the document but clear the admin overrides is not meaningful
  // without knowing previous values; expose deletion of holidays/days instead.
  settings.weeklyClosedDays = [];
  settings.holidays = [];
  settings.isAcceptingBookings = true;
  await settings.save();
  invalidateBusinessSettingsCache();

  await logAdminAction({
    admin: req.user,
    action: 'CALENDAR_SETTINGS_RESET',
    resourceType: 'BusinessSettings',
    resourceId: settings._id,
    summary: 'Cleared holiday and closed-day calendar overrides',
    req,
  });

  res.status(200).json(
    new ApiResponse(
      200,
      { settings },
      'Holiday calendar cleared. Business hours were left unchanged.'
    )
  );
});
