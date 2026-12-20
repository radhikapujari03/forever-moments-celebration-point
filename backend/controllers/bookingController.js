import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { logAdminAction } from '../services/adminAuditService.js';
import { upsertCustomerFromActivity } from '../services/customerService.js';
import { Booking, Package } from '../models/index.js';
import {
  ACTIVE_BOOKING_STATUSES,
  assertBookingDateNotInPast,
  assertGuestCapacity,
  assertSlotBookable,
  computePricing,
  findBookingByIdentifier,
  isBookingOwner,
  needsAvailabilityCheck,
  resolvePackageEndTime,
  resolveRequestedAddOns,
  withBookingLock,
} from '../services/bookingService.js';
import {
  getBusinessSettings,
  getPendingHoldMilliseconds,
} from '../services/businessSettingsService.js';
import {
  backfillNotificationsForClaimedBooking,
  eventTypeForBookingStatus,
  notifyBookingEvent,
} from '../services/notificationService.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { signBookingClaimToken, verifyBookingClaimToken } from '../utils/jwt.js';
import { parsePagination, buildPaginationMeta } from '../utils/pagination.js';
import {
  buildRegexFilter,
  parseBooleanQuery,
  parseDateBoundary,
  parseEnumQuery,
  parseSort,
} from '../utils/query.js';
import { normalizeUtcDate } from '../utils/timeSlot.js';
import { BOOKING_STATUSES, PAYMENT_STATUSES } from '../models/Booking.js';
import { assertNonEmptyUpdate, patterns } from '../middleware/validate.js';

const SORTABLE_FIELDS = [
  'createdAt',
  'bookingDate',
  'totalAmount',
  'bookingStatus',
  'paymentStatus',
];

const BOOKING_POPULATE = { path: 'packageRef', select: 'name price image durationMinutes' };
const ACCESS_TOKEN_PATTERN = /^[a-f0-9]{48}$/i;

function hashAccessToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function maskPhoneNumber(phone = '') {
  const digits = String(phone).replace(/\D/g, '');
  if (digits.length < 4) return '****';
  return `${'*'.repeat(Math.max(4, digits.length - 4))}${digits.slice(-4)}`;
}

function computeAccessTokenExpiry(bookingDate) {
  const ttlMs = (env.bookingTokenTtlDays || 30) * 24 * 60 * 60 * 1000;
  const anchor = Math.max(Date.now(), new Date(bookingDate).getTime());
  return new Date(anchor + ttlMs);
}

function toPublicBookingReceipt(booking) {
  const holdExpired = Boolean(
    booking.bookingStatus === 'Pending' &&
      booking.holdExpiresAt &&
      new Date(booking.holdExpiresAt) <= new Date()
  );
  return {
    bookingId: booking.bookingId,
    bookingStatus: booking.bookingStatus,
    paymentStatus: booking.paymentStatus,
    selectedPackageName: booking.selectedPackageName,
    packageVariantId: booking.packageVariantId,
    packageVariantLabel: booking.packageVariantLabel,
    occasion: booking.occasion,
    bookingDate: booking.bookingDate,
    startTime: booking.startTime,
    endTime: booking.endTime,
    numberOfGuests: booking.numberOfGuests,
    cakePreference: booking.cakePreference,
    additionalServices: booking.additionalServices,
    baseAmount: booking.baseAmount,
    addOnAmount: booking.addOnAmount,
    totalAmount: booking.totalAmount,
    customerName: booking.customerName,
    maskedPhone: maskPhoneNumber(booking.phoneNumber),
    customerMessage: booking.customerMessage,
    holdExpiresAt: booking.holdExpiresAt,
    holdExpired,
    accessTokenExpiresAt: booking.accessTokenExpiresAt,
    createdAt: booking.createdAt,
    updatedAt: booking.updatedAt,
  };
}

async function loadPackage(packageId, { requireActive = false } = {}) {
  const pkg = await Package.findById(packageId);
  if (!pkg) {
    throw new ApiError(404, 'Package not found');
  }
  if (requireActive && !pkg.isActive) {
    throw new ApiError(400, 'This package is not currently available for booking');
  }
  return pkg;
}

function buildOwnerFilter(user) {
  // Bookings are linked to an account only when created while authenticated.
  // Guest bookings stay under admin control so knowing an email or phone number
  // can never expose somebody else's booking details.
  return { customer: user._id };
}

export const createBooking = asyncHandler(async (req, res) => {
  const data = req.validated;
  const pkg = await loadPackage(data.packageId, { requireActive: true });

  assertGuestCapacity(data.numberOfGuests, pkg);
  const settings = await getBusinessSettings();
  const bookingDate = assertBookingDateNotInPast(data.bookingDate, settings.timezone);

  // The server owns the duration and the pricing. Client-supplied end times,
  // totals and per-service prices are never trusted.
  const endTime = resolvePackageEndTime(data.startTime, pkg.durationMinutes);
  const additionalServices = await resolveRequestedAddOns(
    {
      addOnIds: data.addOnIds,
      additionalServices: data.additionalServices,
    },
    pkg
  );
  const pricing = computePricing({
    pkg,
    variantId: data.variantId,
    additionalServices,
  });

  const holdMs = getPendingHoldMilliseconds(settings);
  const holdExpiresAt = holdMs > 0 ? new Date(Date.now() + holdMs) : null;
  const privateAccessToken = crypto.randomBytes(24).toString('hex');
  const accessTokenHash = hashAccessToken(privateAccessToken);
  const accessTokenExpiresAt = computeAccessTokenExpiry(bookingDate);
  let booking;

  await withBookingLock(bookingDate, async () => {
    await assertSlotBookable({
      date: bookingDate,
      startTime: data.startTime,
      endTime,
      packageDuration: pkg.durationMinutes,
      settings,
    });

    booking = await Booking.create({
      customer: req.user?._id || null,
      customerName: data.customerName,
      phoneNumber: data.phoneNumber,
      email: data.email || '',
      occasion: data.occasion,
      packageRef: pkg._id,
      selectedPackageName: pkg.name,
      packageVariantId: pricing.variantId,
      packageVariantLabel: pricing.variantLabel,
      bookingDate,
      startTime: data.startTime,
      endTime,
      numberOfGuests: data.numberOfGuests,
      cakePreference: data.cakePreference || '',
      additionalServices,
      baseAmount: pricing.baseAmount,
      addOnAmount: pricing.addOnAmount,
      totalAmount: pricing.totalAmount,
      bookingStatus: 'Pending',
      paymentStatus: 'Unpaid',
      customerMessage: data.customerMessage || '',
      adminNotes: '',
      holdExpiresAt,
      accessTokenHash,
      accessTokenExpiresAt,
    });
  });

  await booking.populate(BOOKING_POPULATE);

  const customerRecord = await upsertCustomerFromActivity({
    name: data.customerName,
    phone: data.phoneNumber,
    email: data.email || '',
    activity: 'booking',
  }).catch(() => null);

  if (customerRecord) {
    booking.customerRecord = customerRecord._id;
    await Booking.updateOne(
      { _id: booking._id },
      { $set: { customerRecord: customerRecord._id } }
    );
  }

  const notificationResult = await notifyBookingEvent({
    booking,
    eventType: 'booking_submitted',
  });

  const responseBooking = toPublicBookingReceipt(booking);

  res.status(201).json(
    new ApiResponse(
      201,
      {
        booking: responseBooking,
        holdsUntil: booking.holdExpiresAt,
        accessTokenExpiresAt: booking.accessTokenExpiresAt,
        isEnquiry: true,
        emailStatus: notificationResult.emailStatus,
        accessToken: privateAccessToken,
      },
      'Booking request submitted successfully. It will be confirmed by our team.'
    )
  );
});

export const createPublicBooking = createBooking;

export const listBookings = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, {
    page: 1,
    limit: 20,
    maxLimit: 250,
  });
  const sort = parseSort(req.query.sort, SORTABLE_FIELDS);
  const bookingStatus = parseEnumQuery(
    req.query.bookingStatus,
    BOOKING_STATUSES,
    'bookingStatus'
  );
  const paymentStatus = parseEnumQuery(
    req.query.paymentStatus,
    PAYMENT_STATUSES,
    'paymentStatus'
  );
  const from = parseDateBoundary(req.query.from, 'from');
  const to = parseDateBoundary(req.query.to, 'to');

  const filter = {};
  if (bookingStatus) filter.bookingStatus = bookingStatus;
  if (paymentStatus) filter.paymentStatus = paymentStatus;
  if (req.query.packageId) {
    if (!patterns.objectId.test(String(req.query.packageId))) {
      throw new ApiError(400, 'Validation failed', [
        { field: 'packageId', message: 'Must be a valid MongoDB ObjectId' },
      ]);
    }
    filter.packageRef = String(req.query.packageId);
  }
  if (req.query.customerId) {
    if (!patterns.objectId.test(String(req.query.customerId))) {
      throw new ApiError(400, 'Validation failed', [
        { field: 'customerId', message: 'Must be a valid MongoDB ObjectId' },
      ]);
    }
    filter.customer = String(req.query.customerId);
  }

  if (from || to) {
    filter.bookingDate = {};
    if (from) filter.bookingDate.$gte = normalizeUtcDate(from);
    if (to) filter.bookingDate.$lte = normalizeUtcDate(to);
  }

  if (parseBooleanQuery(req.query.upcoming, false)) {
    const today = normalizeUtcDate(new Date());
    filter.bookingDate = { ...(filter.bookingDate || {}), $gte: today };
    filter.bookingStatus = {
      $in: filter.bookingStatus
        ? [filter.bookingStatus].filter((status) => ACTIVE_BOOKING_STATUSES.includes(status))
        : ['Pending', 'Confirmed'],
    };
  }

  const cancellationRequested = parseBooleanQuery(req.query.cancellationRequested, false);
  if (cancellationRequested) {
    filter.cancellationRequested = true;
    filter.bookingStatus = { $in: ACTIVE_BOOKING_STATUSES };
  }

  const searchFilter = buildRegexFilter(req.query.search, [
    'customerName',
    'phoneNumber',
    'email',
    'bookingId',
  ]);
  if (searchFilter) filter.$or = searchFilter;

  const [items, total] = await Promise.all([
    Booking.find(filter)
      .populate(BOOKING_POPULATE)
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Booking.countDocuments(filter),
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      { items, pagination: buildPaginationMeta(total, page, limit) },
      'Bookings fetched successfully'
    )
  );
});

export const getMyBookings = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, {
    page: 1,
    limit: 20,
    maxLimit: 100,
  });
  const filter = buildOwnerFilter(req.user);

  const bookingStatus = parseEnumQuery(
    req.query.bookingStatus,
    BOOKING_STATUSES,
    'bookingStatus'
  );
  const paymentStatus = parseEnumQuery(
    req.query.paymentStatus,
    PAYMENT_STATUSES,
    'paymentStatus'
  );
  if (bookingStatus) filter.bookingStatus = bookingStatus;
  if (paymentStatus) filter.paymentStatus = paymentStatus;

  const [items, total] = await Promise.all([
    Booking.find(filter)
      .populate(BOOKING_POPULATE)
      .sort('-createdAt')
      .skip(skip)
      .limit(limit),
    Booking.countDocuments(filter),
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      { items, pagination: buildPaginationMeta(total, page, limit) },
      'Your bookings fetched successfully'
    )
  );
});

export const getMyBookingStats = asyncHandler(async (req, res) => {
  const filter = buildOwnerFilter(req.user);
  const today = normalizeUtcDate(new Date());

  const [summary] = await Booking.aggregate([
    { $match: filter },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        pending: {
          $sum: { $cond: [{ $eq: ['$bookingStatus', 'Pending'] }, 1, 0] },
        },
        confirmed: {
          $sum: { $cond: [{ $eq: ['$bookingStatus', 'Confirmed'] }, 1, 0] },
        },
        completed: {
          $sum: { $cond: [{ $eq: ['$bookingStatus', 'Completed'] }, 1, 0] },
        },
        cancelled: {
          $sum: { $cond: [{ $eq: ['$bookingStatus', 'Cancelled'] }, 1, 0] },
        },
        rejected: {
          $sum: { $cond: [{ $eq: ['$bookingStatus', 'Rejected'] }, 1, 0] },
        },
        cancellationRequests: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $eq: ['$cancellationRequested', true] },
                  { $in: ['$bookingStatus', ACTIVE_BOOKING_STATUSES] },
                ],
              },
              1,
              0,
            ],
          },
        },
        upcoming: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $gte: ['$bookingDate', today] },
                  { $in: ['$bookingStatus', ACTIVE_BOOKING_STATUSES] },
                ],
              },
              1,
              0,
            ],
          },
        },
        totalBookingValue: { $sum: '$totalAmount' },
        paidAmount: {
          $sum: {
            $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, '$totalAmount', 0],
          },
        },
        pendingPaymentAmount: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $in: ['$bookingStatus', ACTIVE_BOOKING_STATUSES] },
                  { $ne: ['$paymentStatus', 'Paid'] },
                ],
              },
              '$totalAmount',
              0,
            ],
          },
        },
      },
    },
    { $project: { _id: 0 } },
  ]);

  const stats = summary || {
    total: 0,
    pending: 0,
    confirmed: 0,
    completed: 0,
    cancelled: 0,
    rejected: 0,
    cancellationRequests: 0,
    upcoming: 0,
    totalBookingValue: 0,
    paidAmount: 0,
    pendingPaymentAmount: 0,
  };

  const nextBooking = await Booking.findOne({
    ...filter,
    bookingDate: { $gte: today },
    bookingStatus: { $in: ACTIVE_BOOKING_STATUSES },
  })
    .populate(BOOKING_POPULATE)
    .sort('bookingDate startTime');

  res.status(200).json(
    new ApiResponse(
      200,
      { stats, nextBooking },
      'Booking statistics fetched successfully'
    )
  );
});

export const getBookingByAccessToken = asyncHandler(async (req, res) => {
  const token = String(req.params.token || '').trim();
  if (!ACCESS_TOKEN_PATTERN.test(token)) {
    throw new ApiError(404, 'Booking enquiry status link is invalid or unavailable');
  }

  const booking = await Booking.findOne({
    accessTokenHash: hashAccessToken(token),
  }).populate(BOOKING_POPULATE);

  if (
    !booking ||
    booking.accessTokenRevokedAt ||
    (booking.accessTokenExpiresAt && new Date(booking.accessTokenExpiresAt) <= new Date())
  ) {
    throw new ApiError(404, 'Booking enquiry status link is invalid, expired, or has been revoked');
  }

  res.status(200).json(
    new ApiResponse(
      200,
      { booking: toPublicBookingReceipt(booking) },
      'Booking enquiry status fetched successfully'
    )
  );
});

export const revokeBookingAccessToken = asyncHandler(async (req, res) => {
  const booking = await findBookingByIdentifier(req.params.id);
  if (!booking) {
    throw new ApiError(404, 'Booking not found');
  }

  booking.accessTokenHash = null;
  booking.accessTokenRevokedAt = new Date();
  await booking.save();

  await logAdminAction({
    admin: req.user,
    action: 'BOOKING_TOKEN_REVOKED',
    resourceType: 'Booking',
    resourceId: booking.bookingId || booking._id,
    summary: `Revoked private access link for booking ${booking.bookingId}`,
    req,
  });

  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { bookingId: booking.bookingId, revokedAt: booking.accessTokenRevokedAt },
        'Private booking access token has been revoked'
      )
    );
});

export const getBooking = asyncHandler(async (req, res) => {
  const booking = await findBookingByIdentifier(req.params.id);
  if (!booking) {
    throw new ApiError(404, 'Booking not found');
  }
  await booking.populate(BOOKING_POPULATE);

  const isAdmin = req.user.role === 'admin';
  if (!isAdmin && !isBookingOwner(booking, req.user)) {
    throw new ApiError(403, 'You do not have permission to view this booking');
  }

  res.status(200).json(new ApiResponse(200, { booking }, 'Booking fetched successfully'));
});

export const updateBooking = asyncHandler(async (req, res) => {
  const updates = req.validated;
  assertNonEmptyUpdate(updates);

  const booking = await findBookingByIdentifier(req.params.id);
  if (!booking) {
    throw new ApiError(404, 'Booking not found');
  }

  const settings = await getBusinessSettings();
  const currentPackage = booking.packageRef
    ? await Package.findById(booking.packageRef)
    : null;

  let effectivePackage = currentPackage;
  const packageChanged = updates.packageId !== undefined;
  if (packageChanged) {
    effectivePackage = await loadPackage(updates.packageId);
  }

  if (!effectivePackage) {
    throw new ApiError(400, 'This booking has no package and cannot be rescheduled');
  }

  if (updates.numberOfGuests !== undefined) {
    assertGuestCapacity(updates.numberOfGuests, effectivePackage);
  }

  const dateChanged = updates.bookingDate !== undefined;
  const startChanged = updates.startTime !== undefined;
  const variantChanged = updates.variantId !== undefined;

  let effectiveDate = booking.bookingDate;
  if (dateChanged) {
    effectiveDate = assertBookingDateNotInPast(updates.bookingDate, settings.timezone);
  }

  const effectiveStart = updates.startTime ?? booking.startTime;
  const effectiveEnd = resolvePackageEndTime(
    effectiveStart,
    effectivePackage.durationMinutes
  );

  // Preserve the current variant when only editing other fields. Changing the
  // package resets the variant unless one was explicitly supplied.
  const effectiveVariantId = packageChanged
    ? updates.variantId
    : updates.variantId ?? booking.packageVariantId;

  let additionalServices = Array.isArray(booking.additionalServices)
    ? booking.additionalServices.map((service) =>
        typeof service.toObject === 'function' ? service.toObject() : service
      )
    : [];

  if (updates.addOnIds !== undefined || updates.additionalServices !== undefined) {
    additionalServices = await resolveRequestedAddOns(
      {
        addOnIds: updates.addOnIds || [],
        additionalServices: updates.additionalServices || [],
      },
      effectivePackage
    );
  } else if (packageChanged) {
    additionalServices = await resolveRequestedAddOns(
      { additionalServices },
      effectivePackage
    );
  }

  const pricing = computePricing({
    pkg: effectivePackage,
    variantId: effectiveVariantId,
    additionalServices,
  });

  const previousStatus = booking.bookingStatus;
  const effectiveStatus = updates.bookingStatus ?? booking.bookingStatus;
  const becomingActive = needsAvailabilityCheck(booking.bookingStatus, effectiveStatus);
  const slotChanged = dateChanged || startChanged || packageChanged;

  await withBookingLock(effectiveDate, async () => {
    if (
      ACTIVE_BOOKING_STATUSES.includes(effectiveStatus) &&
      (slotChanged || becomingActive)
    ) {
      await assertSlotBookable({
        date: effectiveDate,
        startTime: effectiveStart,
        endTime: effectiveEnd,
        packageDuration: effectivePackage.durationMinutes,
        settings,
        excludeId: booking._id,
      });
    }

    booking.packageRef = effectivePackage._id;
    booking.selectedPackageName = effectivePackage.name;
    booking.packageVariantId = pricing.variantId;
    booking.packageVariantLabel = pricing.variantLabel;
    booking.bookingDate = effectiveDate;
    booking.startTime = effectiveStart;
    booking.endTime = effectiveEnd;
    booking.additionalServices = additionalServices;
    booking.baseAmount = pricing.baseAmount;
    booking.addOnAmount = pricing.addOnAmount;
    booking.totalAmount = pricing.totalAmount;
    booking.bookingStatus = effectiveStatus;

    const directFields = [
      'customerName',
      'phoneNumber',
      'email',
      'occasion',
      'numberOfGuests',
      'cakePreference',
      'paymentStatus',
      'customerMessage',
      'adminNotes',
    ];
    for (const field of directFields) {
      if (updates[field] !== undefined) booking[field] = updates[field];
    }

    if (effectiveStatus === 'Pending') {
      if (becomingActive || slotChanged || !booking.holdExpiresAt) {
        booking.holdExpiresAt = new Date(
          Date.now() + getPendingHoldMilliseconds(settings)
        );
      }
    } else {
      booking.holdExpiresAt = null;
    }

    if (updates.bookingStatus && booking.cancellationRequested) {
      booking.cancellationRequested = false;
    }

    await booking.save();
  });

  await booking.populate(BOOKING_POPULATE);

  if (updates.bookingStatus && updates.bookingStatus !== previousStatus) {
    const eventType = eventTypeForBookingStatus(booking.bookingStatus);
    if (eventType && eventType !== 'booking_submitted') {
      await notifyBookingEvent({ booking, eventType });
    }
  }

  await logAdminAction({
    admin: req.user,
    action: 'BOOKING_UPDATED',
    resourceType: 'Booking',
    resourceId: booking.bookingId || booking._id,
    summary: `Updated booking ${booking.bookingId} (${booking.bookingStatus})`,
    req,
  });

  res.status(200).json(new ApiResponse(200, { booking }, 'Booking updated successfully'));
});

export const updateBookingStatus = asyncHandler(async (req, res) => {
  const { bookingStatus, adminNotes } = req.validated;

  const booking = await findBookingByIdentifier(req.params.id);
  if (!booking) {
    throw new ApiError(404, 'Booking not found');
  }

  const previousStatus = booking.bookingStatus;

  if (bookingStatus === 'Confirmed' && previousStatus === 'Confirmed') {
    throw new ApiError(409, 'Booking is already confirmed');
  }
  if (
    bookingStatus === 'Confirmed' &&
    ['Completed', 'Cancelled', 'Rejected'].includes(previousStatus)
  ) {
    throw new ApiError(
      409,
      `Cannot confirm a booking with status ${previousStatus}`
    );
  }

  const settings = await getBusinessSettings();
  const becomingActive = needsAvailabilityCheck(
    booking.bookingStatus,
    bookingStatus
  );

  await withBookingLock(booking.bookingDate, async () => {
    // Confirmation is the authoritative availability check. An expired
    // pending hold can now be taken, but an overlapping confirmed booking
    // still blocks it.
    if (becomingActive) {
      await assertSlotBookable({
        date: booking.bookingDate,
        startTime: booking.startTime,
        endTime: booking.endTime,
        settings,
        excludeId: booking._id,
        enforceSlotGrid: false,
      });
    }

    booking.bookingStatus = bookingStatus;
    if (adminNotes !== undefined) booking.adminNotes = adminNotes;

    if (bookingStatus === 'Confirmed') {
      booking.holdExpiresAt = null;
    } else if (bookingStatus === 'Pending') {
      if (becomingActive || !booking.holdExpiresAt) {
        booking.holdExpiresAt = new Date(
          Date.now() + getPendingHoldMilliseconds(settings)
        );
      }
    } else if (!ACTIVE_BOOKING_STATUSES.includes(bookingStatus)) {
      booking.holdExpiresAt = null;
    }

    if (booking.cancellationRequested) {
      booking.cancellationRequested = false;
    }

    await booking.save();
  });

  await booking.populate(BOOKING_POPULATE);

  let emailStatus = 'not_applicable';
  if (bookingStatus !== previousStatus) {
    const eventType = eventTypeForBookingStatus(bookingStatus);
    if (eventType) {
      const outcome = await notifyBookingEvent({ booking, eventType });
      emailStatus = outcome.emailStatus;
    }
  }

  await logAdminAction({
    admin: req.user,
    action: 'BOOKING_STATUS_UPDATED',
    resourceType: 'Booking',
    resourceId: booking.bookingId || booking._id,
    summary: `Changed ${booking.bookingId} status from ${previousStatus} to ${bookingStatus}`,
    req,
  });

  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { booking, emailStatus },
        'Booking status updated successfully'
      )
    );
});

export const updatePaymentStatus = asyncHandler(async (req, res) => {
  const booking = await findBookingByIdentifier(req.params.id);
  if (!booking) {
    throw new ApiError(404, 'Booking not found');
  }

  const previousPayment = booking.paymentStatus;
  booking.paymentStatus = req.validated.paymentStatus;
  await booking.save();
  await booking.populate(BOOKING_POPULATE);

  await logAdminAction({
    admin: req.user,
    action: 'BOOKING_PAYMENT_UPDATED',
    resourceType: 'Booking',
    resourceId: booking.bookingId || booking._id,
    summary: `Changed ${booking.bookingId} payment from ${previousPayment} to ${booking.paymentStatus}`,
    req,
  });

  res
    .status(200)
    .json(new ApiResponse(200, { booking }, 'Payment status updated successfully'));
});

export const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await findBookingByIdentifier(req.params.id);
  if (!booking) {
    throw new ApiError(404, 'Booking not found');
  }

  const isAdmin = req.user.role === 'admin';
  if (!isAdmin && !isBookingOwner(booking, req.user)) {
    throw new ApiError(403, 'You do not have permission to cancel this booking');
  }

  if (!ACTIVE_BOOKING_STATUSES.includes(booking.bookingStatus)) {
    throw new ApiError(
      400,
      `Only Pending or Confirmed bookings can be cancelled. Current status: ${booking.bookingStatus}`
    );
  }

  booking.bookingStatus = 'Cancelled';
  booking.cancellationRequested = false;
  booking.holdExpiresAt = null;
  const reason = req.validated.reason;
  if (reason) {
    const prefix = isAdmin ? 'Cancelled by admin' : 'Cancelled by customer';
    booking.adminNotes = `${prefix}: ${reason}`;
  }

  await booking.save();
  await booking.populate(BOOKING_POPULATE);

  const outcome = await notifyBookingEvent({
    booking,
    eventType: 'booking_cancelled',
  });

  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { booking, emailStatus: outcome.emailStatus },
        'Booking cancelled successfully'
      )
    );
});

export const requestCancellation = asyncHandler(async (req, res) => {
  const booking = await findBookingByIdentifier(req.params.id);
  if (!booking) {
    throw new ApiError(404, 'Booking not found');
  }

  const isAdmin = req.user.role === 'admin';
  if (!isAdmin && !isBookingOwner(booking, req.user)) {
    throw new ApiError(403, 'You do not have permission to request cancellation for this booking');
  }

  if (!ACTIVE_BOOKING_STATUSES.includes(booking.bookingStatus)) {
    throw new ApiError(
      400,
      `Cancellation can only be requested for Pending or Confirmed bookings. Current status: ${booking.bookingStatus}`
    );
  }

  if (booking.cancellationRequested) {
    throw new ApiError(409, 'A cancellation request is already pending for this booking');
  }

  booking.cancellationRequested = true;
  booking.cancellationReason = req.validated.reason;
  booking.cancellationRequestedAt = new Date();

  await booking.save();
  await booking.populate(BOOKING_POPULATE);

  res.status(200).json(
    new ApiResponse(
      200,
      { booking },
      'Cancellation request submitted. Our team will review it shortly.'
    )
  );
});

export const deleteBooking = asyncHandler(async (req, res) => {
  const booking = await findBookingByIdentifier(req.params.id);
  if (!booking) {
    throw new ApiError(404, 'Booking not found');
  }

  const ref = booking.bookingId || booking._id;
  await booking.deleteOne();

  await logAdminAction({
    admin: req.user,
    action: 'BOOKING_DELETED',
    resourceType: 'Booking',
    resourceId: ref,
    summary: `Deleted booking ${ref}`,
    req,
  });

  res.status(204).send();
});

export const claimBooking = asyncHandler(async (req, res) => {
  const booking = await findBookingByIdentifier(req.params.id);
  if (!booking) {
    throw new ApiError(404, 'Booking not found');
  }

  let payload;
  try {
    payload = verifyBookingClaimToken(req.validated.claimToken);
  } catch {
    throw new ApiError(403, 'Invalid or expired booking claim token');
  }

  if (payload.sub !== booking._id.toString()) {
    throw new ApiError(403, 'This claim token does not belong to the requested booking');
  }

  if (booking.customer && booking.customer.toString() !== req.user._id.toString()) {
    throw new ApiError(409, 'This booking is already linked to another account');
  }

  if (!booking.customer) {
    booking.customer = req.user._id;
    await booking.save();
  }

  await backfillNotificationsForClaimedBooking(booking, req.user._id);
  await booking.populate(BOOKING_POPULATE);

  res
    .status(200)
    .json(new ApiResponse(200, { booking }, 'Booking linked to your account'));
});
