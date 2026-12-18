import { Router } from 'express';
import {
  createAddOn,
  deleteAddOn,
  getAddOn,
  listAddOns,
  updateAddOn,
} from '../controllers/addOnController.js';
import {
  getAdminAuditLogs,
  getAdminCustomerBookings,
  getAdminCustomers,
  getAnalytics,
  getBookingStats,
  getDashboard,
  getRevenueStats,
} from '../controllers/adminController.js';
import {
  adminLogin,
  changePassword,
  getMe,
  logout,
} from '../controllers/authController.js';
import {
  getDayAvailability,
  getMonthAvailability,
} from '../controllers/availabilityController.js';
import {
  cancelBooking,
  deleteBooking,
  getBooking,
  listBookings,
  revokeBookingAccessToken,
  updateBooking,
  updateBookingStatus,
  updatePaymentStatus,
} from '../controllers/bookingController.js';
import {
  deleteEnquiry,
  getEnquiry,
  listEnquiries,
  updateEnquiry,
} from '../controllers/enquiryController.js';
import {
  createGalleryItem,
  deleteGalleryItem,
  getGalleryItem,
  listGallery,
  listGalleryCategories,
  updateGalleryItem,
  uploadGalleryImage,
} from '../controllers/galleryController.js';
import {
  deleteMedia,
  getMediaStatus,
  uploadMedia,
} from '../controllers/mediaController.js';
import {
  createPackage,
  deletePackage,
  getPackage,
  listPackages,
  updatePackage,
} from '../controllers/packageController.js';
import {
  deleteReview,
  getReview,
  getReviewSummary,
  listReviews,
  updateReview,
} from '../controllers/reviewController.js';
import {
  getAdminSettings,
  resetBusinessSettings,
  updateBusinessSettings,
} from '../controllers/settingsController.js';
import { authorize, optionalAuth, protect } from '../middleware/authMiddleware.js';
import { normalizeBookingBody } from '../middleware/normalizeBookingBody.js';
import {
  aliasBodyFields,
  validateBody,
  validateObjectIdParam,
} from '../middleware/validate.js';
import {
  createAddOnSchema,
  updateAddOnSchema,
} from '../validations/addOnValidation.js';
import {
  changePasswordSchema,
  loginSchema,
} from '../validations/authValidation.js';
import {
  cancelBookingSchema,
  updateBookingSchema,
  updateBookingStatusSchema,
  updatePaymentStatusSchema,
} from '../validations/bookingValidation.js';
import {
  updateEnquirySchema,
  updateEnquiryStatusSchema,
} from '../validations/enquiryValidation.js';
import {
  createGallerySchema,
  updateGallerySchema,
  uploadGalleryImageSchema,
} from '../validations/galleryValidation.js';
import { uploadMediaSchema } from '../validations/mediaValidation.js';
import {
  createPackageSchema,
  updatePackageSchema,
} from '../validations/packageValidation.js';
import { updateReviewSchema } from '../validations/reviewValidation.js';
import { updateBusinessSettingsSchema } from '../validations/settingsValidation.js';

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

// Admin Authentication (No public admin registration route)
router.post('/auth/login', validateBody(loginSchema), adminLogin);
router.post('/auth/logout', optionalAuth, logout);

// Mandatory authentication + admin role authorization for ALL routes below
router.use(protect, authorize('admin'));

router.get('/auth/me', getMe);
router.patch('/auth/password', validateBody(changePasswordSchema), changePassword);

// Overview & Analytics
router.get('/dashboard', getDashboard);
router.get('/analytics', getAnalytics);
router.get('/audit-logs', getAdminAuditLogs);
router.get('/stats/bookings', getBookingStats);
router.get('/stats/revenue', getRevenueStats);

// Availability inspection for calendar
router.get('/availability', getDayAvailability);
router.get('/availability/month', getMonthAvailability);

// Customer Directory
router.get('/customers', getAdminCustomers);
router.get('/customers/:customerKey/bookings', getAdminCustomerBookings);

// Booking Management
router.get('/bookings', listBookings);
router.get('/bookings/:id', getBooking);
router.patch('/bookings/:id/revoke-token', revokeBookingAccessToken);
router.patch(
  '/bookings/:id/status',
  validateBody(updateBookingStatusSchema),
  updateBookingStatus
);
router.patch(
  '/bookings/:id/payment',
  validateBody(updatePaymentStatusSchema),
  updatePaymentStatus
);
router.patch(
  '/bookings/:id/cancel',
  validateBody(cancelBookingSchema, { partial: true }),
  cancelBooking
);
router.patch(
  '/bookings/:id',
  aliasBodyFields(bookingAliases),
  normalizeBookingBody,
  validateBody(updateBookingSchema, { partial: true }),
  updateBooking
);
router.put(
  '/bookings/:id',
  aliasBodyFields(bookingAliases),
  normalizeBookingBody,
  validateBody(updateBookingSchema, { partial: true }),
  updateBooking
);
router.delete('/bookings/:id', deleteBooking);

// Package Management
router.get('/packages', listPackages);
router.get('/packages/:id', validateObjectIdParam('id'), getPackage);
router.post('/packages', validateBody(createPackageSchema), createPackage);
router.put(
  '/packages/:id',
  validateObjectIdParam('id'),
  validateBody(updatePackageSchema, { partial: true }),
  updatePackage
);
router.patch(
  '/packages/:id',
  validateObjectIdParam('id'),
  validateBody(updatePackageSchema, { partial: true }),
  updatePackage
);
router.delete('/packages/:id', validateObjectIdParam('id'), deletePackage);

// Add-ons Management
router.get('/add-ons', listAddOns);
router.get('/add-ons/:id', validateObjectIdParam('id'), getAddOn);
router.post('/add-ons', validateBody(createAddOnSchema), createAddOn);
router.put(
  '/add-ons/:id',
  validateObjectIdParam('id'),
  validateBody(updateAddOnSchema, { partial: true }),
  updateAddOn
);
router.patch(
  '/add-ons/:id',
  validateObjectIdParam('id'),
  validateBody(updateAddOnSchema, { partial: true }),
  updateAddOn
);
router.delete('/add-ons/:id', validateObjectIdParam('id'), deleteAddOn);

// Gallery & Media Management
router.get('/gallery', listGallery);
router.get('/gallery/categories', listGalleryCategories);
router.get('/gallery/:id', validateObjectIdParam('id'), getGalleryItem);
router.post('/gallery/upload', validateBody(uploadGalleryImageSchema), uploadGalleryImage);
router.post('/gallery', validateBody(createGallerySchema), createGalleryItem);
router.put(
  '/gallery/:id',
  validateObjectIdParam('id'),
  validateBody(updateGallerySchema, { partial: true }),
  updateGalleryItem
);
router.patch(
  '/gallery/:id',
  validateObjectIdParam('id'),
  validateBody(updateGallerySchema, { partial: true }),
  updateGalleryItem
);
router.delete('/gallery/:id', validateObjectIdParam('id'), deleteGalleryItem);

router.get('/media/status', getMediaStatus);
router.post('/media/upload', validateBody(uploadMediaSchema), uploadMedia);
router.delete('/media', deleteMedia);

// Enquiries Management
router.get('/enquiries', listEnquiries);
router.get('/enquiries/:id', validateObjectIdParam('id'), getEnquiry);
router.patch(
  '/enquiries/:id/status',
  validateObjectIdParam('id'),
  validateBody(updateEnquiryStatusSchema),
  updateEnquiry
);
router.patch(
  '/enquiries/:id',
  validateObjectIdParam('id'),
  validateBody(updateEnquirySchema, { partial: true }),
  updateEnquiry
);
router.delete('/enquiries/:id', validateObjectIdParam('id'), deleteEnquiry);

// Reviews Moderation
router.get('/reviews', listReviews);
router.get('/reviews/summary', getReviewSummary);
router.get('/reviews/:id', validateObjectIdParam('id'), getReview);
router.patch(
  '/reviews/:id/approval',
  validateObjectIdParam('id'),
  validateBody(updateReviewSchema, { partial: true }),
  updateReview
);
router.delete('/reviews/:id', validateObjectIdParam('id'), deleteReview);

// Business Settings Management
router.get('/settings', getAdminSettings);
router.put(
  '/settings',
  validateBody(updateBusinessSettingsSchema, { partial: true }),
  updateBusinessSettings
);
router.patch(
  '/settings',
  validateBody(updateBusinessSettingsSchema, { partial: true }),
  updateBusinessSettings
);
router.post('/settings/reset-calendar', resetBusinessSettings);

export default router;
