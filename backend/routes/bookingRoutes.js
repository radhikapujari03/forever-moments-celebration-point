import { Router } from 'express';
import {
  cancelBooking,
  createPublicBooking,
  deleteBooking,
  getBooking,
  getBookingByAccessToken,
  listBookings,
  revokeBookingAccessToken,
  updateBooking,
  updateBookingStatus,
  updatePaymentStatus,
} from '../controllers/bookingController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';
import { normalizeBookingBody } from '../middleware/normalizeBookingBody.js';
import { aliasBodyFields, validateBody } from '../middleware/validate.js';
import {
  cancelBookingSchema,
  createBookingSchema,
  updateBookingSchema,
  updateBookingStatusSchema,
  updatePaymentStatusSchema,
} from '../validations/bookingValidation.js';

const router = Router();

const bookingAliases = {
  bookingDate: ['date', 'preferredDate'],
  startTime: ['preferredTime', 'time'],
  numberOfGuests: ['guests', 'guestCount'],
  phoneNumber: ['phone', 'mobileNumber'],
  packageId: ['package', 'packageRef'],
  additionalServices: ['addOns', 'addons'],
  customerMessage: ['notes', 'additionalRequirements'],
};

const prepareBookingBody = (schema, options) => [
  aliasBodyFields(bookingAliases),
  normalizeBookingBody,
  validateBody(schema, options),
];

// Public guest submission and private-token status endpoint only
router.post('/', ...prepareBookingBody(createBookingSchema), createPublicBooking);
router.get('/status/:token', getBookingByAccessToken);

// Strictly admin-only for listing, viewing, or mutating any booking
router.use(protect, authorize('admin'));

router.get('/', listBookings);
router.get('/:id', getBooking);
router.patch('/:id/revoke-token', revokeBookingAccessToken);
router.patch(
  '/:id/cancel',
  validateBody(cancelBookingSchema, { partial: true }),
  cancelBooking
);
router.patch(
  '/:id/status',
  validateBody(updateBookingStatusSchema),
  updateBookingStatus
);
router.patch(
  '/:id/payment',
  validateBody(updatePaymentStatusSchema),
  updatePaymentStatus
);
router.patch(
  '/:id',
  ...prepareBookingBody(updateBookingSchema, { partial: true }),
  updateBooking
);
router.put(
  '/:id',
  ...prepareBookingBody(updateBookingSchema, { partial: true }),
  updateBooking
);
router.delete('/:id', deleteBooking);

export default router;
