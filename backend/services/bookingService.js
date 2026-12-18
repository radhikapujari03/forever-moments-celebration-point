import crypto from 'node:crypto';
import { AddOn, Booking, BookingLock } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import {
  addMinutesToTime,
  getVenueTodayUtcDate,
  normalizeUtcDate,
  parseTimeToMinutes,
} from '../utils/timeSlot.js';
import {
  assertSlotBookable,
  findConflictingBooking,
  loadBlockingBookings,
} from './availabilityService.js';

export const ACTIVE_BOOKING_STATUSES = ['Pending', 'Confirmed'];

/**
 * True when moving to an active status requires the slot to be re-checked.
 * Pending -> Confirmed is the critical case: a hold may have expired and the
 * slot may have been taken by someone else in the meantime.
 */
export function needsAvailabilityCheck(currentStatus, nextStatus) {
  return (
    ACTIVE_BOOKING_STATUSES.includes(nextStatus) && currentStatus !== 'Confirmed'
  );
}
const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

export { findConflictingBooking, loadBlockingBookings };

export function bookingDayRange(dateInput) {
  const start = normalizeUtcDate(dateInput);
  return { start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
}

/**
 * The end time is always derived from the package duration on the server.
 * A client-supplied end time is ignored so a booking cannot claim a shorter
 * or longer window than the package allows.
 */
export function resolvePackageEndTime(startTime, durationMinutes) {
  return addMinutesToTime(startTime, durationMinutes);
}

/** Backwards-compatible helper retained for older call sites. */
export function resolveEndTime(startTime, _requestedEndTime, durationMinutes) {
  return resolvePackageEndTime(startTime, durationMinutes);
}

export function assertBookingDateNotInPast(bookingDate, timeZone = 'Asia/Kolkata') {
  const normalized = normalizeUtcDate(bookingDate);
  const today = getVenueTodayUtcDate(new Date(), timeZone);
  if (normalized.getTime() < today.getTime()) {
    throw new ApiError(400, 'Booking date cannot be in the past', [
      { field: 'bookingDate', message: 'Choose today or a future date' },
    ]);
  }
  return normalized;
}

export function assertGuestCapacity(numberOfGuests, pkg) {
  if (!pkg) return;
  if (numberOfGuests < pkg.minGuests || numberOfGuests > pkg.maxGuests) {
    throw new ApiError(
      400,
      `${pkg.name} accepts between ${pkg.minGuests} and ${pkg.maxGuests} guests`,
      [
        {
          field: 'numberOfGuests',
          message: `Allowed range for ${pkg.name}: ${pkg.minGuests}-${pkg.maxGuests}`,
        },
      ]
    );
  }
}

export function resolvePackageVariant(pkg, variantId) {
  const variants = Array.isArray(pkg.variants) ? pkg.variants : [];

  if (variants.length === 0) {
    if (variantId) {
      throw new ApiError(400, 'Validation failed', [
        {
          field: 'variantId',
          message: `${pkg.name} does not have selectable variants`,
        },
      ]);
    }
    return {
      variant: null,
      unitPrice: Number(pkg.price) || 0,
      originalPrice: pkg.originalPrice ?? null,
      variantId: '',
      variantLabel: '',
    };
  }

  const variant = variantId
    ? variants.find((item) => item.id === String(variantId).trim().toLowerCase())
    : variants[0];

  if (!variant) {
    throw new ApiError(400, 'Validation failed', [
      {
        field: 'variantId',
        message: `Choose one of: ${variants.map((item) => item.id).join(', ')}`,
      },
    ]);
  }

  return {
    variant,
    unitPrice: Number(variant.price) || 0,
    originalPrice: variant.originalPrice ?? null,
    variantId: variant.id,
    variantLabel: variant.label,
  };
}

function isAddOnIncluded(addOn, pkg) {
  return (addOn.includedPackageNames || []).some(
    (name) => String(name).trim().toLowerCase() === String(pkg.name).trim().toLowerCase()
  );
}

function toAddOnLine(addOn, pkg) {
  if (isAddOnIncluded(addOn, pkg)) {
    return {
      key: addOn.key,
      name: addOn.name,
      price: 0,
      pricingType: 'included',
    };
  }

  if (addOn.pricingType === 'quote') {
    return {
      key: addOn.key,
      name: addOn.name,
      price: 0,
      pricingType: 'quote',
    };
  }

  return {
    key: addOn.key,
    name: addOn.name,
    price: Number(addOn.price) || 0,
    pricingType: 'fixed',
  };
}

/**
 * Resolves the add-ons selected by the customer against the database.
 *
 * `addOnIds` is the canonical API. Legacy `additionalServices` entries are
 * matched by key/name only; their client-supplied price is never used.
 */
export async function resolveRequestedAddOns({ addOnIds = [], additionalServices = [] }, pkg) {
  const activeAddOns = await AddOn.find({ isActive: true }).lean();

  if (Array.isArray(addOnIds) && addOnIds.length > 0) {
    const uniqueIds = [...new Set(addOnIds.map((id) => String(id).trim()))];
    const invalid = uniqueIds.find((id) => !OBJECT_ID_PATTERN.test(id));
    if (invalid) {
      throw new ApiError(400, 'Validation failed', [
        { field: 'addOnIds', message: 'Each add-on id must be a valid MongoDB ObjectId' },
      ]);
    }
    const byId = new Map(activeAddOns.map((item) => [String(item._id), item]));
    return uniqueIds.map((id) => {
      const addOn = byId.get(id);
      if (!addOn) {
        throw new ApiError(400, 'Validation failed', [
          { field: 'addOnIds', message: 'One or more selected add-ons are unavailable' },
        ]);
      }
      return toAddOnLine(addOn, pkg);
    });
  }

  if (!Array.isArray(additionalServices) || additionalServices.length === 0) {
    return [];
  }

  return additionalServices.map((service) => {
    const name = String(service?.name || '').trim();
    const matched = activeAddOns.find(
      (item) =>
        item.key === String(service?.key || '').trim().toLowerCase() ||
        item.name.toLowerCase() === name.toLowerCase()
    );

    if (matched) {
      return toAddOnLine(matched, pkg);
    }

    // Unknown legacy add-on: record it as a quote request with zero monetary
    // value. The admin quotes the real price, so a forged price is ignored.
    return {
      key: String(service?.key || '').trim().toLowerCase(),
      name: name || 'Additional service',
      price: 0,
      pricingType: 'quote',
    };
  });
}

export function calculateBookingTotal(baseAmount, additionalServices = []) {
  const addOnAmount = additionalServices.reduce(
    (sum, service) => sum + (Number(service.price) || 0),
    0
  );
  return {
    baseAmount: Number(baseAmount) || 0,
    addOnAmount,
    totalAmount: (Number(baseAmount) || 0) + addOnAmount,
  };
}

export function computePricing({ pkg, variantId, additionalServices = [] }) {
  const variant = resolvePackageVariant(pkg, variantId);
  const totals = calculateBookingTotal(variant.unitPrice, additionalServices);
  return {
    ...totals,
    variantId: variant.variantId,
    variantLabel: variant.variantLabel,
  };
}

export async function ensureSlotAvailable(params) {
  const conflict = await findConflictingBooking(params);
  if (conflict) {
    throw new ApiError(409, 'The requested time slot is not available', [
      {
        field: 'startTime',
        message: `Another booking already occupies ${conflict.startTime}-${conflict.endTime}`,
      },
    ]);
  }
}

/**
 * Serializes writes for a single venue day using an atomic MongoDB lock with
 * an automatic lease. This prevents two simultaneous requests from both
 * passing the availability check and then inserting overlapping bookings.
 */
export async function withBookingLock(dateInput, task, { timeoutMs = 8000, leaseMs = 10000 } = {}) {
  const lockKey = normalizeUtcDate(dateInput).toISOString().slice(0, 10);
  const owner = crypto.randomUUID();
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    const now = new Date();
    try {
      const lock = await BookingLock.findOneAndUpdate(
        {
          _id: lockKey,
          $or: [{ expiresAt: { $lte: now } }, { owner }],
        },
        {
          $set: {
            owner,
            expiresAt: new Date(Date.now() + leaseMs),
          },
        },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
      );

      if (lock && lock.owner === owner) {
        try {
          return await task();
        } finally {
          await BookingLock.deleteOne({ _id: lockKey, owner }).catch(() => {});
        }
      }
    } catch (error) {
      if (error?.code !== 11000) throw error;
    }

    await new Promise((resolve) => {
      setTimeout(resolve, 25 + Math.floor(Math.random() * 25));
    });
  }

  throw new ApiError(
    503,
    'The booking calendar is busy right now. Please try again in a moment.'
  );
}

export function assertSlotIsWithinHours(startTime, durationMinutes, settings) {
  const startMinutes = parseTimeToMinutes(startTime);
  const endMinutes = startMinutes + durationMinutes;
  const openMinutes = parseTimeToMinutes(settings.openTime);
  const closeMinutes = parseTimeToMinutes(settings.closeTime);

  if (startMinutes < openMinutes || endMinutes > closeMinutes) {
    throw new ApiError(409, 'The requested time is outside business hours', [
      {
        field: 'startTime',
        message: `Bookings are accepted between ${settings.openTime} and ${settings.closeTime}`,
      },
    ]);
  }
}

export { assertSlotBookable };

export function findBookingByIdentifier(identifier) {
  if (typeof identifier !== 'string' || !identifier.trim()) return null;
  if (OBJECT_ID_PATTERN.test(identifier)) {
    return Booking.findById(identifier);
  }
  return Booking.findOne({ bookingId: identifier.trim().toUpperCase() });
}

export function isBookingOwner(booking, user) {
  if (!booking || !user) return false;
  if (!booking.customer) return false;
  return booking.customer.toString() === user.id;
}
