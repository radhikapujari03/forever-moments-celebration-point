import { ApiError } from './ApiError.js';

const DATE_ISO_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_24H_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function normalizeUtcDate(dateInput) {
  if (!dateInput) {
    throw new ApiError(400, 'Date is required');
  }

  let dateStr = '';
  if (dateInput instanceof Date) {
    if (Number.isNaN(dateInput.getTime())) {
      throw new ApiError(400, 'Invalid date value');
    }
    dateStr = dateInput.toISOString().slice(0, 10);
  } else {
    const trimmed = String(dateInput).trim();
    if (DATE_ISO_REGEX.test(trimmed)) {
      dateStr = trimmed;
    } else {
      const parsed = new Date(trimmed);
      if (Number.isNaN(parsed.getTime())) {
        throw new ApiError(400, 'Invalid date format. Use YYYY-MM-DD');
      }
      dateStr = parsed.toISOString().slice(0, 10);
    }
  }

  return new Date(`${dateStr}T00:00:00.000Z`);
}

export function parseTimeToMinutes(timeStr) {
  const trimmed = String(timeStr || '').trim();
  const match = TIME_24H_REGEX.exec(trimmed);
  if (!match) {
    throw new ApiError(400, `Invalid time "${timeStr}". Use HH:MM (24-hour) format`);
  }
  return Number(match[1]) * 60 + Number(match[2]);
}

export function doTimeRangesOverlap(startA, endA, startB, endB) {
  const a1 = parseTimeToMinutes(startA);
  const a2 = parseTimeToMinutes(endA);
  const b1 = parseTimeToMinutes(startB);
  const b2 = parseTimeToMinutes(endB);

  return a1 < b2 && b1 < a2;
}

export function formatMinutesToTime(totalMinutes) {
  if (!Number.isInteger(totalMinutes) || totalMinutes < 0 || totalMinutes >= 24 * 60) {
    throw new ApiError(400, 'Time value is outside the valid 24-hour range');
  }
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

export function addMinutesToTime(timeStr, minutes) {
  const start = parseTimeToMinutes(timeStr);
  if (!Number.isInteger(minutes) || minutes <= 0) {
    throw new ApiError(400, 'Duration must be a positive number of minutes');
  }
  const end = start + minutes;
  if (end >= 24 * 60) {
    throw new ApiError(400, 'Booking duration cannot cross midnight');
  }
  return formatMinutesToTime(end);
}

export function startOfUtcDay(dateInput) {
  const date = normalizeUtcDate(dateInput);
  return date;
}

export function endOfUtcDay(dateInput) {
  const start = normalizeUtcDate(dateInput);
  return new Date(start.getTime() + 24 * 60 * 60 * 1000);
}

export function isValidTimeZone(timeZone) {
  if (!timeZone || typeof timeZone !== 'string') return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: timeZone.trim() }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

export function getDateKeyInTimeZone(dateInput = new Date(), timeZone = 'Asia/Kolkata') {
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    throw new ApiError(400, 'Invalid date value');
  }
  const safeZone = isValidTimeZone(timeZone) ? timeZone : 'UTC';
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: safeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const byType = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${byType.year}-${byType.month}-${byType.day}`;
}

export function getVenueTodayUtcDate(now = new Date(), timeZone = 'Asia/Kolkata') {
  return new Date(`${getDateKeyInTimeZone(now, timeZone)}T00:00:00.000Z`);
}

export function getCurrentMinutesInTimeZone(now = new Date(), timeZone = 'Asia/Kolkata') {
  const safeZone = isValidTimeZone(timeZone) ? timeZone : 'UTC';
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: safeZone,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);
  const byType = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const hours = Number(byType.hour) % 24;
  const minutes = Number(byType.minute);
  return hours * 60 + minutes;
}
