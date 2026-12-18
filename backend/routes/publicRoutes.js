import { Router } from 'express';
import { getAddOn, listAddOns } from '../controllers/addOnController.js';
import {
  checkAvailability,
  getAvailableDates,
  getBusinessConfig,
  getDayAvailability,
  getMonthAvailability,
} from '../controllers/availabilityController.js';
import {
  createBooking,
  getBookingByAccessToken,
} from '../controllers/bookingController.js';
import { createEnquiry } from '../controllers/enquiryController.js';
import {
  getGalleryItem,
  listGallery,
  listGalleryCategories,
} from '../controllers/galleryController.js';
import { getPackage, listPackages } from '../controllers/packageController.js';
import { getPublicFacilities } from '../controllers/publicController.js';
import {
  createReview,
  getReviewSummary,
  listReviews,
} from '../controllers/reviewController.js';
import { getPublicSettings } from '../controllers/settingsController.js';
import { normalizeBookingBody } from '../middleware/normalizeBookingBody.js';
import {
  aliasBodyFields,
  validateBody,
  validateObjectIdParam,
} from '../middleware/validate.js';
import { availabilityCheckSchema } from '../validations/availabilityValidation.js';
import { createBookingSchema } from '../validations/bookingValidation.js';
import { createEnquirySchema } from '../validations/enquiryValidation.js';
import { createReviewSchema } from '../validations/reviewValidation.js';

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

// Public read endpoints — strictly zero auth & zero private customer records
router.get('/settings', getPublicSettings);
router.get('/facilities', getPublicFacilities);

router.get('/packages', listPackages);
router.get('/packages/:id', validateObjectIdParam('id'), getPackage);

router.get('/add-ons', listAddOns);
router.get('/add-ons/:id', validateObjectIdParam('id'), getAddOn);

router.get('/gallery', listGallery);
router.get('/gallery/categories', listGalleryCategories);
router.get('/gallery/:id', validateObjectIdParam('id'), getGalleryItem);

router.get('/reviews', listReviews);
router.get('/reviews/summary', getReviewSummary);
router.post('/reviews', validateBody(createReviewSchema), createReview);

router.get('/availability', getDayAvailability);
router.get('/availability/config', getBusinessConfig);
router.get('/availability/dates', getAvailableDates);
router.get('/availability/month', getMonthAvailability);
router.post(
  '/availability/check',
  validateBody(availabilityCheckSchema),
  checkAvailability
);

// Public write & private-token status endpoints
router.post(
  '/bookings',
  aliasBodyFields(bookingAliases),
  normalizeBookingBody,
  validateBody(createBookingSchema),
  createBooking
);
router.get('/bookings/access/:token', getBookingByAccessToken);

router.post(
  '/enquiries',
  aliasBodyFields({ customerName: ['name'], subject: ['occasion'] }),
  validateBody(createEnquirySchema),
  createEnquiry
);

export default router;
