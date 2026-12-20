import mongoose from 'mongoose';
import {
  AdminAuditLog,
  Booking,
  Customer,
  Enquiry,
  Gallery,
  Package,
  Review,
  User,
} from '../models/index.js';
import { BOOKING_STATUSES, PAYMENT_STATUSES } from '../models/Booking.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { normalizeUtcDate } from '../utils/timeSlot.js';

function normalizePhoneDigits(phone = '') {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function mapCounts(rows) {
  const map = {};
  rows.forEach((row) => {
    map[row._id] = row.count;
  });
  return map;
}

function fillCountMap(rows, keys) {
  const map = mapCounts(rows);
  return keys.reduce((result, key) => {
    result[key] = map[key] || 0;
    return result;
  }, {});
}

function monthKey(date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

export const getDashboard = asyncHandler(async (_req, res) => {
  const today = normalizeUtcDate(new Date());
  const inThirtyDays = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

  const [
    userRoleRows,
    packageStatsRows,
    totalGallery,
    enquiryStatusRows,
    pendingReviews,
    bookingFacetRows,
    distinctBookingPhones,
    customerRecordsCount,
  ] = await Promise.all([
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
    Package.aggregate([{ $group: { _id: '$isActive', count: { $sum: 1 } } }]),
    Gallery.countDocuments(),
    Enquiry.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Review.countDocuments({ approvalStatus: 'Pending' }),
    Booking.aggregate([
      {
        $facet: {
          totals: [{ $count: 'count' }],
          paidRevenue: [
            { $match: { paymentStatus: 'Paid' } },
            { $group: { _id: null, total: { $sum: '$totalAmount' } } },
          ],
          upcoming: [
            {
              $match: {
                bookingDate: { $gte: today, $lt: inThirtyDays },
                bookingStatus: { $in: ['Pending', 'Confirmed'] },
              },
            },
            { $count: 'count' },
          ],
          byStatus: [{ $group: { _id: '$bookingStatus', count: { $sum: 1 } } }],
          byPayment: [{ $group: { _id: '$paymentStatus', count: { $sum: 1 } } }],
          recent: [
            { $sort: { createdAt: -1 } },
            { $limit: 8 },
            {
              $project: {
                bookingId: 1,
                customerName: 1,
                phoneNumber: 1,
                occasion: 1,
                selectedPackageName: 1,
                bookingDate: 1,
                startTime: 1,
                bookingStatus: 1,
                paymentStatus: 1,
                totalAmount: 1,
              },
            },
          ],
        },
      },
    ]),
    Booking.distinct('phoneNumber'),
    Customer.countDocuments(),
  ]);

  const userRoleMap = mapCounts(userRoleRows);
  const totalCustomers = userRoleMap.customer || 0;
  const totalAdmins = userRoleMap.admin || 0;
  const totalUsers = userRoleRows.reduce((sum, row) => sum + row.count, 0);

  const packageStatsMap = mapCounts(packageStatsRows);
  const activePackages = packageStatsMap.true || 0;
  const totalPackages = packageStatsRows.reduce((sum, row) => sum + row.count, 0);

  const enquiryMap = mapCounts(enquiryStatusRows);
  const newEnquiries = enquiryMap.New || 0;
  const totalEnquiries = enquiryStatusRows.reduce((sum, row) => sum + row.count, 0);

  const facet = bookingFacetRows[0] || {};
  const totalBookings = facet.totals?.[0]?.count || 0;
  const upcomingBookings = facet.upcoming?.[0]?.count || 0;
  const revenueRows = facet.paidRevenue || [];
  const statusRows = facet.byStatus || [];
  const paymentRows = facet.byPayment || [];
  const recentBookings = facet.recent || [];

  const distinctPhoneKeys = new Set(
    distinctBookingPhones.map((phone) => normalizePhoneDigits(phone)).filter(Boolean)
  );
  const totalDirectoryCustomers = Math.max(
    distinctPhoneKeys.size,
    customerRecordsCount,
    totalCustomers
  );

  res.status(200).json(
    new ApiResponse(
      200,
      {
        overview: {
          totalUsers,
          totalCustomers,
          totalDirectoryCustomers,
          totalAdmins,
          totalPackages,
          activePackages,
          totalBookings,
          totalGallery,
          totalEnquiries,
          newEnquiries,
          pendingReviews,
          upcomingBookings,
          paidRevenue: revenueRows[0]?.total || 0,
        },
        bookingsByStatus: fillCountMap(statusRows, BOOKING_STATUSES),
        bookingsByPaymentStatus: fillCountMap(paymentRows, PAYMENT_STATUSES),
        recentBookings,
      },
      'Dashboard fetched successfully'
    )
  );
});

export const getBookingStats = asyncHandler(async (_req, res) => {
  const [facetRows] = await Booking.aggregate([
    {
      $facet: {
        byStatus: [{ $group: { _id: '$bookingStatus', count: { $sum: 1 } } }],
        byPayment: [{ $group: { _id: '$paymentStatus', count: { $sum: 1 } } }],
        byPackage: [
          {
            $group: {
              _id: '$selectedPackageName',
              count: { $sum: 1 },
              revenue: { $sum: '$totalAmount' },
            },
          },
          { $sort: { count: -1 } },
          { $limit: 10 },
        ],
        guestAvg: [{ $group: { _id: null, averageGuests: { $avg: '$numberOfGuests' } } }],
      },
    },
  ]);

  const statusRows = facetRows?.byStatus || [];
  const paymentRows = facetRows?.byPayment || [];
  const packageRows = facetRows?.byPackage || [];
  const guestRows = facetRows?.guestAvg || [];

  const byStatus = fillCountMap(statusRows, BOOKING_STATUSES);
  const total = Object.values(byStatus).reduce((sum, count) => sum + count, 0);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        summary: {
          total,
          active: byStatus.Pending + byStatus.Confirmed,
          completed: byStatus.Completed,
          cancelled: byStatus.Cancelled,
          rejected: byStatus.Rejected,
          averageGuests: Number((guestRows[0]?.averageGuests || 0).toFixed(2)),
        },
        byStatus,
        byPaymentStatus: fillCountMap(paymentRows, PAYMENT_STATUSES),
        byPackage: packageRows.map((row) => ({
          packageName: row._id || 'Unknown package',
          bookings: row.count,
          revenue: row.revenue,
        })),
      },
      'Booking statistics fetched successfully'
    )
  );
});

export const getRevenueStats = asyncHandler(async (req, res) => {
  const months = Number.parseInt(req.query.months, 10) || 6;
  if (months < 1 || months > 24) {
    throw new ApiError(400, 'Validation failed', [
      { field: 'months', message: 'Must be between 1 and 24' },
    ]);
  }

  const now = new Date();
  const rangeStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (months - 1), 1));

  const rows = await Booking.aggregate([
    {
      $match: {
        paymentStatus: 'Paid',
        createdAt: { $gte: rangeStart },
      },
    },
    {
      $group: {
        _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
        revenue: { $sum: '$totalAmount' },
        bookings: { $sum: 1 },
      },
    },
  ]);

  const lookup = new Map(
    rows.map((row) => [
      `${row._id.year}-${String(row._id.month).padStart(2, '0')}`,
      row,
    ])
  );

  const timeline = [];
  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const date = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1)
    );
    const key = monthKey(date);
    const row = lookup.get(key);
    timeline.push({
      month: key,
      revenue: row?.revenue || 0,
      bookings: row?.bookings || 0,
    });
  }

  res.status(200).json(
    new ApiResponse(
      200,
      {
        months,
        totalRevenue: timeline.reduce((sum, item) => sum + item.revenue, 0),
        totalPaidBookings: timeline.reduce((sum, item) => sum + item.bookings, 0),
        timeline,
      },
      'Revenue statistics fetched successfully'
    )
  );
});

function formatMonthLabel(date) {
  return date.toLocaleDateString('en-IN', {
    month: 'short',
    year: '2-digit',
    timeZone: 'UTC',
  });
}

export const getAnalytics = asyncHandler(async (req, res) => {
  const months = Number.parseInt(req.query.months, 10) || 6;
  if (months < 1 || months > 24) {
    throw new ApiError(400, 'Validation failed', [
      { field: 'months', message: 'Must be between 1 and 24' },
    ]);
  }

  const now = new Date();
  const rangeStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (months - 1), 1)
  );

  const [monthlyBookingRows, bookingSummaryRows, userSummaryRows, crmSummaryRows] =
    await Promise.all([
    Booking.aggregate([
      { $match: { createdAt: { $gte: rangeStart } } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          totalBookings: { $sum: 1 },
          confirmedBookings: {
            $sum: {
              $cond: [{ $in: ['$bookingStatus', ['Confirmed', 'Completed']] }, 1, 0],
            },
          },
          paidBookings: {
            $sum: { $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, 1, 0] },
          },
          paidRevenue: {
            $sum: {
              $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, '$totalAmount', 0],
            },
          },
        },
      },
    ]),
    Booking.aggregate([
      {
        $facet: {
          totals: [{ $count: 'count' }],
          byPackage: [
            {
              $group: {
                _id: '$selectedPackageName',
                bookings: { $sum: 1 },
                confirmedBookings: {
                  $sum: {
                    $cond: [
                      { $in: ['$bookingStatus', ['Confirmed', 'Completed']] },
                      1,
                      0,
                    ],
                  },
                },
                paidRevenue: {
                  $sum: {
                    $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, '$totalAmount', 0],
                  },
                },
              },
            },
            { $sort: { bookings: -1 } },
            { $limit: 12 },
          ],
          byStatus: [{ $group: { _id: '$bookingStatus', count: { $sum: 1 } } }],
          paidSummary: [
            { $match: { paymentStatus: 'Paid' } },
            { $group: { _id: null, revenue: { $sum: '$totalAmount' }, count: { $sum: 1 } } },
          ],
        },
      },
    ]),
    User.aggregate([
      { $match: { role: 'customer' } },
      {
        $facet: {
          total: [{ $count: 'count' }],
          prior: [{ $match: { createdAt: { $lt: rangeStart } } }, { $count: 'count' }],
          monthly: [
            { $match: { createdAt: { $gte: rangeStart } } },
            {
              $group: {
                _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
                newCustomers: { $sum: 1 },
              },
            },
          ],
        },
      },
    ]),
    Customer.aggregate([
      {
        $facet: {
          total: [{ $count: 'count' }],
          prior: [{ $match: { createdAt: { $lt: rangeStart } } }, { $count: 'count' }],
          monthly: [
            { $match: { createdAt: { $gte: rangeStart } } },
            {
              $group: {
                _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
                newCustomers: { $sum: 1 },
              },
            },
          ],
        },
      },
    ]),
  ]);

  const bookingFacet = bookingSummaryRows[0] || {};
  const packageRows = bookingFacet.byPackage || [];
  const statusRows = bookingFacet.byStatus || [];
  const paidSummaryRows = bookingFacet.paidSummary || [];
  const totalBookings = bookingFacet.totals?.[0]?.count || 0;

  const userFacet = userSummaryRows[0] || {};
  const crmFacet = crmSummaryRows[0] || {};
  const useCrmSource = (crmFacet.total?.[0]?.count || 0) >= (userFacet.total?.[0]?.count || 0);
  const activeCustomerFacet = useCrmSource ? crmFacet : userFacet;
  const monthlyCustomerRows = activeCustomerFacet.monthly || [];
  const priorCustomerCount = activeCustomerFacet.prior?.[0]?.count || 0;
  const totalCustomers = activeCustomerFacet.total?.[0]?.count || 0;

  const bookingLookup = new Map(
    monthlyBookingRows.map((row) => [
      `${row._id.year}-${String(row._id.month).padStart(2, '0')}`,
      row,
    ])
  );
  const customerLookup = new Map(
    monthlyCustomerRows.map((row) => [
      `${row._id.year}-${String(row._id.month).padStart(2, '0')}`,
      row.newCustomers,
    ])
  );

  const monthlyTimeline = [];
  let runningCustomers = priorCustomerCount;

  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const date = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1)
    );
    const key = monthKey(date);
    const bookingRow = bookingLookup.get(key);
    const newCustomers = customerLookup.get(key) || 0;
    runningCustomers += newCustomers;

    monthlyTimeline.push({
      month: key,
      label: formatMonthLabel(date),
      totalBookings: bookingRow?.totalBookings || 0,
      confirmedBookings: bookingRow?.confirmedBookings || 0,
      paidBookings: bookingRow?.paidBookings || 0,
      paidRevenue: bookingRow?.paidRevenue || 0,
      newCustomers,
      cumulativeCustomers: runningCustomers,
    });
  }

  const statusMap = fillCountMap(statusRows, BOOKING_STATUSES);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        months,
        summary: {
          totalBookings,
          paidBookings: paidSummaryRows[0]?.count || 0,
          totalPaidRevenue: paidSummaryRows[0]?.revenue || 0,
          totalCustomers,
        },
        monthlyTimeline,
        packagePopularity: packageRows.map((row) => ({
          packageName: row._id || 'Unknown package',
          bookings: row.bookings,
          confirmedBookings: row.confirmedBookings,
          paidRevenue: row.paidRevenue,
        })),
        statusDistribution: BOOKING_STATUSES.map((status) => ({
          status,
          count: statusMap[status] || 0,
        })),
      },
      'Analytics fetched successfully'
    )
  );
});

export const getAdminCustomers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, {
    page: 1,
    limit: 50,
    maxLimit: 200,
  });
  const search = String(req.query.search || '').trim().toLowerCase();

  const [bookings, customerDocs, customerUsers] = await Promise.all([
    Booking.find()
      .select('customer customerRecord customerName phoneNumber email bookingDate totalAmount paymentStatus bookingStatus createdAt')
      .sort('-createdAt')
      .lean(),
    Customer.find()
      .select('name phone normalizedPhone email totalBookings totalEnquiries lastActivityAt createdAt')
      .sort('-lastActivityAt -createdAt')
      .lean(),
    User.find({ role: 'customer' })
      .select('fullName email phone createdAt')
      .sort('-createdAt')
      .lean(),
  ]);

  const map = new Map();

  for (const record of customerDocs) {
    const key = record.normalizedPhone || normalizePhoneDigits(record.phone) || String(record._id);
    map.set(key, {
      _id: String(record._id),
      customerKey: key,
      customerRecordId: String(record._id),
      userId: null,
      fullName: record.name,
      name: record.name,
      phone: record.phone,
      email: record.email || '',
      bookingCount: 0,
      enquiryCount: record.totalEnquiries || 0,
      paidTotal: 0,
      lastBookingAt: null,
      createdAt: record.createdAt,
    });
  }

  for (const booking of bookings) {
    const phoneKey = normalizePhoneDigits(booking.phoneNumber);
    const key =
      phoneKey ||
      (booking.email ? `email:${booking.email.toLowerCase()}` : `booking:${booking._id}`);

    const existing = map.get(key);
    const isPaid = booking.paymentStatus === 'Paid';
    const bookingDate = booking.bookingDate || booking.createdAt;

    if (!existing) {
      map.set(key, {
        _id: key,
        customerKey: key,
        customerRecordId: booking.customerRecord ? String(booking.customerRecord) : null,
        userId: booking.customer ? String(booking.customer) : null,
        fullName: booking.customerName || 'Guest Customer',
        name: booking.customerName || 'Guest Customer',
        phone: booking.phoneNumber || '',
        email: booking.email || '',
        bookingCount: 1,
        paidTotal: isPaid ? Number(booking.totalAmount) || 0 : 0,
        lastBookingAt: bookingDate,
        createdAt: booking.createdAt,
      });
    } else {
      existing.bookingCount += 1;
      if (isPaid) existing.paidTotal += Number(booking.totalAmount) || 0;
      if (!existing.email && booking.email) existing.email = booking.email;
      if (!existing.userId && booking.customer) existing.userId = String(booking.customer);
      if (
        bookingDate &&
        (!existing.lastBookingAt || new Date(bookingDate) > new Date(existing.lastBookingAt))
      ) {
        existing.lastBookingAt = bookingDate;
      }
    }
  }

  for (const user of customerUsers) {
    const phoneKey = normalizePhoneDigits(user.phone);
    const emailKey = user.email ? `email:${user.email.toLowerCase()}` : '';
    const existing =
      (phoneKey && map.get(phoneKey)) ||
      (emailKey && map.get(emailKey)) ||
      Array.from(map.values()).find(
        (row) =>
          row.userId === String(user._id) ||
          (user.email && row.email && row.email.toLowerCase() === user.email.toLowerCase())
      );

    if (!existing) {
      const key = phoneKey || emailKey || String(user._id);
      map.set(key, {
        _id: key,
        customerKey: key,
        userId: String(user._id),
        fullName: user.fullName || 'Customer',
        phone: user.phone || '',
        email: user.email || '',
        bookingCount: 0,
        paidTotal: 0,
        lastBookingAt: null,
        createdAt: user.createdAt,
      });
    } else if (!existing.email && user.email) {
      existing.email = user.email;
    }
  }

  let items = Array.from(map.values());
  if (search) {
    items = items.filter((item) => {
      const haystack = `${item.fullName} ${item.phone} ${item.email}`.toLowerCase();
      return haystack.includes(search);
    });
  }

  items.sort((a, b) => {
    const aTime = new Date(a.lastBookingAt || a.createdAt || 0).getTime();
    const bTime = new Date(b.lastBookingAt || b.createdAt || 0).getTime();
    return bTime - aTime;
  });

  const total = items.length;
  const paged = items.slice(skip, skip + limit);

  res.status(200).json(
    new ApiResponse(
      200,
      { items: paged, pagination: buildPaginationMeta(total, page, limit) },
      'Customers fetched successfully'
    )
  );
});

export const getAdminCustomerBookings = asyncHandler(async (req, res) => {
  const key = decodeURIComponent(String(req.params.customerKey || '').trim());
  if (!key) {
    throw new ApiError(400, 'Customer identifier is required');
  }

  const orConditions = [];
  if (mongoose.Types.ObjectId.isValid(key)) {
    orConditions.push({ customer: new mongoose.Types.ObjectId(key) });
  }
  if (key.startsWith('email:')) {
    orConditions.push({ email: key.slice(6).toLowerCase() });
  } else {
    const digits = normalizePhoneDigits(key);
    if (digits) {
      const escaped = digits.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      orConditions.push({ phoneNumber: { $regex: `${escaped}$` } });
    }
    orConditions.push({ phoneNumber: key });
  }

  const items = await Booking.find({ $or: orConditions })
    .populate('packageRef', 'name price durationMinutes')
    .sort('-bookingDate -startTime -createdAt')
    .lean();

  res.status(200).json(
    new ApiResponse(
      200,
      { items, total: items.length },
      'Customer booking history fetched successfully'
    )
  );
});

export const getAdminAuditLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, {
    page: 1,
    limit: 50,
    maxLimit: 200,
  });

  const filter = {};
  if (req.query.action) {
    filter.action = String(req.query.action).trim().toUpperCase();
  }

  const [items, total] = await Promise.all([
    AdminAuditLog.find(filter).sort('-createdAt').skip(skip).limit(limit).lean(),
    AdminAuditLog.countDocuments(filter),
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      { items, pagination: buildPaginationMeta(total, page, limit) },
      'Admin audit logs fetched successfully'
    )
  );
});
