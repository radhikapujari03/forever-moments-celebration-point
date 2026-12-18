import { Booking, User } from '../models/index.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';
import { buildRegexFilter, parseEnumQuery, parseSort } from '../utils/query.js';

const SORTABLE_FIELDS = ['createdAt', 'fullName', 'email', 'role'];

function ensureCanManageUser(req, targetId) {
  const isAdmin = req.user.role === 'admin';
  const isSelf = String(req.user._id) === String(targetId);
  if (!isAdmin && !isSelf) {
    throw new ApiError(403, 'You do not have permission to access this user');
  }
}

async function countRemainingAdmins(excludeId) {
  return User.countDocuments({ role: 'admin', _id: { $ne: excludeId } });
}

export const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, {
    page: 1,
    limit: 20,
    maxLimit: 100,
  });
  const role = parseEnumQuery(req.query.role, ['customer', 'admin'], 'role');
  const sort = parseSort(req.query.sort, SORTABLE_FIELDS);

  const filter = {};
  if (role) filter.role = role;

  const searchFilter = buildRegexFilter(req.query.search, [
    'fullName',
    'email',
    'phone',
  ]);
  if (searchFilter) filter.$or = searchFilter;

  const [items, total] = await Promise.all([
    User.find(filter)
      .select('-password')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean({ virtuals: false }),
    User.countDocuments(filter),
  ]);

  const userIds = items.map((item) => item._id);
  const bookingStats = userIds.length
    ? await Booking.aggregate([
        { $match: { customer: { $in: userIds } } },
        {
          $group: {
            _id: '$customer',
            bookingCount: { $sum: 1 },
            paidTotal: {
              $sum: {
                $cond: [{ $eq: ['$paymentStatus', 'Paid'] }, '$totalAmount', 0],
              },
            },
            lastBookingAt: { $max: '$bookingDate' },
          },
        },
      ])
    : [];

  const statsMap = new Map(bookingStats.map((row) => [String(row._id), row]));
  const enrichedItems = items.map((user) => {
    const stat = statsMap.get(String(user._id));
    return {
      ...user,
      bookingCount: stat?.bookingCount || 0,
      paidTotal: stat?.paidTotal || 0,
      lastBookingAt: stat?.lastBookingAt || null,
    };
  });

  res.status(200).json(
    new ApiResponse(
      200,
      { items: enrichedItems, pagination: buildPaginationMeta(total, page, limit) },
      'Users fetched successfully'
    )
  );
});

export const getUser = asyncHandler(async (req, res) => {
  ensureCanManageUser(req, req.params.id);

  const user = await User.findById(req.params.id).select('-password');
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  res.status(200).json(new ApiResponse(200, { user }, 'User fetched successfully'));
});

export const createUser = asyncHandler(async (req, res) => {
  const { fullName, email, phone, password, role } = req.validated;

  const existing = await User.exists({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const user = await User.create({
    fullName,
    email,
    phone: phone || '',
    password,
    role,
  });

  res
    .status(201)
    .json(new ApiResponse(201, { user }, 'User created successfully'));
});

export const updateUser = asyncHandler(async (req, res) => {
  ensureCanManageUser(req, req.params.id);
  const updates = req.validated;
  const isAdmin = req.user.role === 'admin';
  const isSelf = String(req.user._id) === String(req.params.id);

  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const allowedFields = isAdmin
    ? ['fullName', 'email', 'phone', 'role', 'password']
    : ['fullName', 'email', 'phone'];

  if (updates.role !== undefined && !isAdmin) {
    throw new ApiError(403, 'Only administrators can change roles');
  }
  if (updates.password !== undefined && !isAdmin) {
    throw new ApiError(403, 'Use /api/auth/password to change your own password');
  }
  if (isSelf && updates.role !== undefined && updates.role !== user.role) {
    throw new ApiError(400, 'You cannot change your own role');
  }

  if (
    isAdmin &&
    updates.role &&
    updates.role !== 'admin' &&
    user.role === 'admin' &&
    (await countRemainingAdmins(user._id)) === 0
  ) {
    throw new ApiError(400, 'At least one administrator account must remain');
  }

  if (updates.email && updates.email !== user.email) {
    const existing = await User.exists({ email: updates.email, _id: { $ne: user._id } });
    if (existing) {
      throw new ApiError(409, 'An account with this email already exists');
    }
  }

  for (const field of allowedFields) {
    if (updates[field] !== undefined) user[field] = updates[field];
  }

  await user.save();

  res.status(200).json(new ApiResponse(200, { user }, 'User updated successfully'));
});

export const deleteUser = asyncHandler(async (req, res) => {
  if (String(req.user._id) === String(req.params.id)) {
    throw new ApiError(400, 'You cannot delete your own account');
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (user.role === 'admin' && (await countRemainingAdmins(user._id)) === 0) {
    throw new ApiError(400, 'At least one administrator account must remain');
  }

  await Booking.updateMany({ customer: user._id }, { $set: { customer: null } });
  await user.deleteOne();

  res.status(204).send();
});

export const getUserBookings = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-password').lean();
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const orConditions = [{ customer: user._id }];
  if (user.email) {
    orConditions.push({ customer: null, email: user.email.toLowerCase() });
  }
  if (user.phone) {
    orConditions.push({ customer: null, phoneNumber: user.phone });
  }

  const bookings = await Booking.find({ $or: orConditions })
    .populate('packageRef', 'name price durationMinutes')
    .sort('-bookingDate -createdAt')
    .lean();

  res.status(200).json(
    new ApiResponse(
      200,
      { user, items: bookings },
      'Customer booking history fetched successfully'
    )
  );
});
