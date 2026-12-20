import { Booking } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import {
  doTimeRangesOverlap,
  formatMinutesToTime,
  getCurrentMinutesInTimeZone,
  getDateKeyInTimeZone,
  normalizeUtcDate,
  parseTimeToMinutes,
} from '../utils/timeSlot.js';
import {
  DAY_MS,
  dateKey,
  getBusinessWindow,
  getDateBookability,
} from './businessSettingsService.js';

/**
 * A slot is blocked by:
 * - any Confirmed booking, permanently, or
 * - a Pending booking whose temporary hold has not expired yet.
 *
 * Legacy Pending rows without a hold timestamp keep blocking so older data is
 * never silently double-booked.
 */
export function blockingBookingsFilter(now = new Date()) {
  return {
    $or: [
      { bookingStatus: 'Confirmed' },
      { bookingStatus: 'Pending', holdExpiresAt: { $gt: now } },
      { bookingStatus: 'Pending', holdExpiresAt: null },
    ],
  };
}

export function bookingDayBounds(dateInput) {
  const start = normalizeUtcDate(dateInput);
  return { start, end: new Date(start.getTime() + DAY_MS) };
}

export async function loadBlockingBookings(rangeStart, rangeEnd, now = new Date()) {
  return Booking.find({
    bookingDate: { $gte: rangeStart, $lt: rangeEnd },
    ...blockingBookingsFilter(now),
  })
    .select('bookingId bookingDate startTime endTime bookingStatus holdExpiresAt')
    .sort('startTime')
    .lean();
}

function shiftTime(timeStr, deltaMinutes) {
  const minutes = parseTimeToMinutes(timeStr) + deltaMinutes;
  const clamped = Math.min(Math.max(minutes, 0), 24 * 60 - 1);
  return formatMinutesToTime(clamped);
}

/**
 * Adds the configured buffer around an existing booking. A buffer of 15
 * keeps a 15-minute gap on both sides of every reservation.
 */
export function expandBookingRange(booking, bufferMinutes = 0) {
  if (!bufferMinutes) {
    return { startTime: booking.startTime, endTime: booking.endTime };
  }
  return {
    startTime: shiftTime(booking.startTime, -bufferMinutes),
    endTime: shiftTime(booking.endTime, bufferMinutes),
  };
}

export function findSlotBlocker(startTime, endTime, bookings, bufferMinutes = 0) {
  if (parseTimeToMinutes(endTime) <= parseTimeToMinutes(startTime)) {
    return null;
  }

  return (
    bookings.find((booking) => {
      const range = expandBookingRange(booking, bufferMinutes);
      return doTimeRangesOverlap(startTime, endTime, range.startTime, range.endTime);
    }) || null
  );
}

export function isSlotFree(startTime, endTime, bookings, bufferMinutes = 0) {
  if (parseTimeToMinutes(endTime) <= parseTimeToMinutes(startTime)) {
    return false;
  }

  return !findSlotBlocker(startTime, endTime, bookings, bufferMinutes);
}

function currentVenueMinutes(now, settings) {
  return getCurrentMinutesInTimeZone(now, settings?.timezone || 'Asia/Kolkata');
}

function venueTodayKey(now, settings) {
  return getDateKeyInTimeZone(now, settings?.timezone || 'Asia/Kolkata');
}

/**
 * Builds every candidate start time for a day, using the package duration and
 * the admin-configured interval. Closed days, holidays, the horizon and same
 * day notice are all accounted for.
 */
export function generateDaySlots({ date, durationMinutes, settings, bookings, now = new Date() }) {
  const bookability = getDateBookability(settings, date, now);
  if (!bookability.bookable) {
    return { ...bookability, slots: [], durationMinutes };
  }

  const { openMinutes, closeMinutes } = getBusinessWindow(settings);
  const step = settings.slotIntervalMinutes;
  const buffer = settings.bufferMinutes || 0;
  const isToday = dateKey(date) === venueTodayKey(now, settings);
  const earliestStart = isToday
    ? currentVenueMinutes(now, settings) + (settings.minNoticeMinutes || 0)
    : -Infinity;

  const slots = [];
  for (let start = openMinutes; start + durationMinutes <= closeMinutes; start += step) {
    const startTime = formatMinutesToTime(start);
    const endTime = formatMinutesToTime(start + durationMinutes);
    const blocker = findSlotBlocker(startTime, endTime, bookings, buffer);
    const free = !blocker;
    const tooSoon = isToday && start < earliestStart;
    const blockerStatus = blocker
      ? blocker.bookingStatus === 'Pending'
        ? 'hold'
        : 'booked'
      : null;

    slots.push({
      startTime,
      endTime,
      available: free && !tooSoon,
      status: blockerStatus || (tooSoon ? 'closed' : 'available'),
      reason: blocker
        ? blockerStatus === 'hold'
          ? 'Temporarily held (pending confirmation)'
          : 'Already booked'
        : tooSoon
          ? 'Too soon for today'
          : null,
    });
  }

  return { ...bookability, slots, durationMinutes };
}

export function summarizeDay(slots) {
  const totalSlots = slots.length;
  const availableSlots = slots.filter((slot) => slot.available).length;

  let status = 'available';
  if (totalSlots === 0 || availableSlots === 0) status = 'full';
  else if (availableSlots < totalSlots) status = 'limited';

  return { totalSlots, availableSlots, status };
}

export async function findConflictingBooking({
  date,
  startTime,
  endTime,
  excludeId,
  settings,
  now = new Date(),
}) {
  const { start, end } = bookingDayBounds(date);
  const bookings = await loadBlockingBookings(start, end, now);
  const buffer = settings?.bufferMinutes || 0;

  return (
    bookings.find((booking) => {
      if (excludeId && String(booking._id) === String(excludeId)) return false;
      const range = expandBookingRange(booking, buffer);
      return doTimeRangesOverlap(startTime, endTime, range.startTime, range.endTime);
    }) || null
  );
}

/**
 * Full server-side validation performed immediately before a write. This is
 * called inside the per-day lock so availability cannot change between the
 * check and the insert.
 */
export async function assertSlotBookable({
  date,
  startTime,
  endTime,
  packageDuration,
  settings,
  excludeId,
  enforceSlotGrid = true,
  now = new Date(),
}) {
  const bookability = getDateBookability(settings, date, now);
  if (!bookability.bookable) {
    throw new ApiError(409, bookability.label || 'This date is not available for booking', [
      { field: 'bookingDate', message: bookability.label || 'Date unavailable' },
    ]);
  }

  const { openMinutes, closeMinutes } = getBusinessWindow(settings);
  const startMinutes = parseTimeToMinutes(startTime);
  const endMinutes = parseTimeToMinutes(endTime);

  if (endMinutes <= startMinutes) {
    throw new ApiError(400, 'Validation failed', [
      { field: 'startTime', message: 'End time must be after start time' },
    ]);
  }

  if (startMinutes < openMinutes || endMinutes > closeMinutes) {
    throw new ApiError(409, 'The requested time is outside business hours', [
      {
        field: 'startTime',
        message: `Bookings are accepted between ${settings.openTime} and ${settings.closeTime}`,
      },
    ]);
  }

  if (enforceSlotGrid) {
    const step = settings.slotIntervalMinutes;
    if ((startMinutes - openMinutes) % step !== 0) {
      throw new ApiError(409, 'The requested time does not match an available slot', [
        {
          field: 'startTime',
          message: `Slots start every ${step} minutes from ${settings.openTime}`,
        },
      ]);
    }
  }

  if (packageDuration && endMinutes - startMinutes !== packageDuration) {
    throw new ApiError(400, 'Validation failed', [
      {
        field: 'endTime',
        message: 'End time must match the selected package duration',
      },
    ]);
  }

  if (dateKey(date) === venueTodayKey(now, settings)) {
    const earliest = currentVenueMinutes(now, settings) + (settings.minNoticeMinutes || 0);
    if (startMinutes < earliest) {
      throw new ApiError(409, 'This slot is no longer available for today', [
        { field: 'startTime', message: 'Choose a later time slot' },
      ]);
    }
  }

  const conflict = await findConflictingBooking({
    date,
    startTime,
    endTime,
    excludeId,
    settings,
    now,
  });

  if (conflict) {
    throw new ApiError(409, 'The requested time slot is not available', [
      {
        field: 'startTime',
        message: `Another booking already occupies ${conflict.startTime}-${conflict.endTime}`,
      },
    ]);
  }
}
