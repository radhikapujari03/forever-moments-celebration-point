import { Package } from '../models/index.js';
import {
  assertBookingDateNotInPast,
  assertGuestCapacity,
} from '../services/bookingService.js';
import {
  bookingDayBounds,
  findConflictingBooking,
  generateDaySlots,
  loadBlockingBookings,
  summarizeDay,
} from '../services/availabilityService.js';
import {
  dateKey,
  getBusinessSettings,
  getBusinessWindow,
  getDateBookability,
  toPublicBusinessSettings,
} from '../services/businessSettingsService.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { patterns } from '../middleware/validate.js';
import {
  addMinutesToTime,
  getCurrentMinutesInTimeZone,
  getDateKeyInTimeZone,
  normalizeUtcDate,
  parseTimeToMinutes,
} from '../utils/timeSlot.js';

async function resolvePackage(packageId) {
  if (!packageId) return null;

  if (!patterns.objectId.test(String(packageId))) {
    throw new ApiError(400, 'Validation failed', [
      { field: 'packageId', message: 'Must be a valid MongoDB ObjectId' },
    ]);
  }

  const pkg = await Package.findById(packageId).lean();
  if (!pkg || !pkg.isActive) {
    throw new ApiError(404, 'Package not found or inactive');
  }
  return pkg;
}

function parseMonthParam(month) {
  if (!month || !patterns.month.test(String(month))) {
    throw new ApiError(400, 'Validation failed', [
      { field: 'month', message: 'Must use YYYY-MM format' },
    ]);
  }
  const [year, monthNumber] = String(month).split('-').map(Number);
  const start = new Date(Date.UTC(year, monthNumber - 1, 1));
  const end = new Date(Date.UTC(year, monthNumber, 1));
  return { start, end, year, monthNumber };
}

function parseGuestsQuery(value, pkg) {
  if (value === undefined || value === '') return undefined;
  const guests = Number(value);
  if (!Number.isInteger(guests) || guests < 1) {
    throw new ApiError(400, 'Validation failed', [
      { field: 'guests', message: 'Must be a positive whole number' },
    ]);
  }
  if (pkg) assertGuestCapacity(guests, pkg);
  return guests;
}

export const getBusinessConfig = asyncHandler(async (_req, res) => {
  const settings = await getBusinessSettings();
  res.status(200).json(
    new ApiResponse(
      200,
      { settings: toPublicBusinessSettings(settings) },
      'Business configuration fetched successfully'
    )
  );
});

export const getDayAvailability = asyncHandler(async (req, res) => {
  if (!req.query.date) {
    throw new ApiError(400, 'Validation failed', [
      { field: 'date', message: 'Date query parameter is required (YYYY-MM-DD)' },
    ]);
  }

  const now = new Date();
  const date = normalizeUtcDate(req.query.date);
  const settings = await getBusinessSettings();
  const pkg = await resolvePackage(req.query.packageId);
  parseGuestsQuery(req.query.guests, pkg);

  const durationMinutes = pkg?.durationMinutes || settings.slotIntervalMinutes;
  const { start, end } = bookingDayBounds(date);
  const bookings = await loadBlockingBookings(start, end, now);
  const day = generateDaySlots({ date, durationMinutes, settings, bookings, now });

  res.status(200).json(
    new ApiResponse(
      200,
      {
        date: dateKey(date),
        bookable: day.bookable,
        reason: day.reason,
        message: day.label,
        businessHours: {
          openTime: settings.openTime,
          closeTime: settings.closeTime,
        },
        bufferMinutes: settings.bufferMinutes,
        pendingHoldMinutes: settings.pendingHoldMinutes,
        bookingHorizonDays: settings.bookingHorizonDays,
        minNoticeMinutes: settings.minNoticeMinutes,
        timezone: settings.timezone || 'Asia/Kolkata',
        isAcceptingBookings: settings.isAcceptingBookings,
        durationMinutes,
        packageId: pkg?._id || null,
        hasAvailability: day.slots.some((slot) => slot.available),
        slots: day.slots,
        bookedRanges: bookings.map((booking) => ({
          startTime: booking.startTime,
          endTime: booking.endTime,
        })),
      },
      'Availability fetched successfully'
    )
  );
});

async function buildMonthAvailability({ month, packageId, now }) {
  const { start, end, year, monthNumber } = parseMonthParam(month);
  const settings = await getBusinessSettings();
  const pkg = await resolvePackage(packageId);
  const durationMinutes = pkg?.durationMinutes || settings.slotIntervalMinutes;

  const bookings = await loadBlockingBookings(start, end, now);
  const bookingsByDay = new Map();
  bookings.forEach((booking) => {
    const key = dateKey(booking.bookingDate);
    const list = bookingsByDay.get(key) || [];
    list.push(booking);
    bookingsByDay.set(key, list);
  });

  const daysInMonth = new Date(
    Date.UTC(year, monthNumber, 0)
  ).getUTCDate();
  const days = [];

  const todayKey = getDateKeyInTimeZone(now, settings?.timezone || 'Asia/Kolkata');

  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(Date.UTC(year, monthNumber - 1, day));
    const key = dateKey(date);
    const dayBookings = bookingsByDay.get(key) || [];
    const generated = generateDaySlots({
      date,
      durationMinutes,
      settings,
      bookings: dayBookings,
      now,
    });
    const summary = summarizeDay(generated.slots);

    days.push({
      date: key,
      status: generated.bookable ? summary.status : 'closed',
      reason: generated.reason,
      message: generated.label,
      isBookable: generated.bookable,
      isPast: generated.reason === 'past',
      isToday: key === todayKey,
      holidayLabel: generated.holidayLabel || '',
      bookedCount: dayBookings.length,
      availableSlots: summary.availableSlots,
      totalSlots: summary.totalSlots,
    });
  }

  return {
    settings,
    pkg,
    durationMinutes,
    start,
    days,
  };
}

export const getMonthAvailability = asyncHandler(async (req, res) => {
  const now = new Date();
  const { settings, pkg, durationMinutes, start, days } =
    await buildMonthAvailability({
      month: req.query.month,
      packageId: req.query.packageId,
      now,
    });

  res.status(200).json(
    new ApiResponse(
      200,
      {
        month: `${start.getUTCFullYear()}-${String(start.getUTCMonth() + 1).padStart(2, '0')}`,
        businessHours: {
          openTime: settings.openTime,
          closeTime: settings.closeTime,
        },
        bufferMinutes: settings.bufferMinutes,
        pendingHoldMinutes: settings.pendingHoldMinutes,
        bookingHorizonDays: settings.bookingHorizonDays,
        minNoticeMinutes: settings.minNoticeMinutes,
        timezone: settings.timezone || 'Asia/Kolkata',
        isAcceptingBookings: settings.isAcceptingBookings,
        durationMinutes,
        packageId: pkg?._id || null,
        bookingStepMinutes: settings.slotIntervalMinutes,
        workingWindowMinutes:
          getBusinessWindow(settings).closeMinutes -
          getBusinessWindow(settings).openMinutes,
        days,
      },
      'Monthly availability fetched successfully'
    )
  );
});

// Alias kept for clients that ask for "available dates".
export const getAvailableDates = getMonthAvailability;

export const checkAvailability = asyncHandler(async (req, res) => {
  const { date: dateInput, startTime, endTime, packageId, numberOfGuests } =
    req.validated;
  const now = new Date();

  const settings = await getBusinessSettings();
  const date = assertBookingDateNotInPast(dateInput, settings.timezone);
  const pkg = packageId ? await resolvePackage(packageId) : null;

  if (pkg && numberOfGuests !== undefined) {
    assertGuestCapacity(numberOfGuests, pkg);
  }

  const durationMinutes = pkg?.durationMinutes || settings.slotIntervalMinutes;
  const resolvedEnd = endTime || addMinutesToTime(startTime, durationMinutes);

  if (parseTimeToMinutes(resolvedEnd) <= parseTimeToMinutes(startTime)) {
    throw new ApiError(400, 'Validation failed', [
      { field: 'endTime', message: 'End time must be after start time' },
    ]);
  }

  const bookability = getDateBookability(settings, date, now);
  if (!bookability.bookable) {
    res.status(200).json(
      new ApiResponse(
        200,
        {
          available: false,
          date: dateKey(date),
          startTime,
          endTime: resolvedEnd,
          reason: bookability.label,
          code: bookability.reason,
          conflict: null,
        },
        'Availability checked'
      )
    );
    return;
  }

  const { openMinutes, closeMinutes } = getBusinessWindow(settings);
  const startMinutes = parseTimeToMinutes(startTime);
  const endMinutes = parseTimeToMinutes(resolvedEnd);
  const withinBusinessHours =
    startMinutes >= openMinutes && endMinutes <= closeMinutes;

  if (!withinBusinessHours) {
    res.status(200).json(
      new ApiResponse(
        200,
        {
          available: false,
          date: dateKey(date),
          startTime,
          endTime: resolvedEnd,
          reason: `Outside business hours (${settings.openTime}-${settings.closeTime})`,
          code: 'outside_hours',
          conflict: null,
        },
        'Availability checked'
      )
    );
    return;
  }

  const todayKey = getDateKeyInTimeZone(now, settings?.timezone || 'Asia/Kolkata');
  if (dateKey(date) === todayKey) {
    const earliest =
      getCurrentMinutesInTimeZone(now, settings?.timezone || 'Asia/Kolkata') +
      (settings.minNoticeMinutes || 0);
    if (startMinutes < earliest) {
      res.status(200).json(
        new ApiResponse(
          200,
          {
            available: false,
            date: dateKey(date),
            startTime,
            endTime: resolvedEnd,
            reason: 'This slot is too soon for today. Please choose a later time.',
            code: 'too_soon',
            conflict: null,
          },
          'Availability checked'
        )
      );
      return;
    }
  }

  const conflict = await findConflictingBooking({
    date,
    startTime,
    endTime: resolvedEnd,
    settings,
    now,
  });

  res.status(200).json(
    new ApiResponse(
      200,
      {
        available: !conflict,
        date: dateKey(date),
        startTime,
        endTime: resolvedEnd,
        reason: conflict ? 'Requested slot overlaps an existing booking' : null,
        code: conflict ? 'conflict' : null,
        conflict: conflict
          ? { startTime: conflict.startTime, endTime: conflict.endTime }
          : null,
      },
      'Availability checked'
    )
  );
});
