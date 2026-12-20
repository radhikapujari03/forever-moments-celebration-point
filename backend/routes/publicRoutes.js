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

function cacheControl(headerValue) {
  return (_req, res, next) => {
    res.set('Cache-Control', headerValue);
    next();
  };
}

const cacheCatalog = cacheControl('public, max-age=30, stale-while-revalidate=120');
const noStore = cacheControl('no-store');

// Public read endpoints — strictly zero auth & zero private customer records
router.get('/settings', cacheCatalog, getPublicSettings);
router.get('/facilities', cacheCatalog, getPublicFacilities);

router.get('/packages', cacheCatalog, listPackages);
router.get('/packages/:id', cacheCatalog, validateObjectIdParam('id'), getPackage);

router.get('/add-ons', cacheCatalog, listAddOns);
router.get('/add-ons/:id', cacheCatalog, validateObjectIdParam('id'), getAddOn);

router.get('/gallery', cacheCatalog, listGallery);
router.get('/gallery/categories', cacheCatalog, listGalleryCategories);
router.get('/gallery/:id', cacheCatalog, validateObjectIdParam('id'), getGalleryItem);

router.get('/reviews', cacheCatalog, listReviews);
router.get('/reviews/summary', cacheCatalog, getReviewSummary);
router.post('/reviews', validateBody(createReviewSchema), createReview);

router.get('/availability', noStore, getDayAvailability);
router.get('/availability/config', cacheCatalog, getBusinessConfig);
router.get('/availability/dates', noStore, getAvailableDates);
router.get('/availability/month', noStore, getMonthAvailability);
router.post(
  '/availability/check',
  noStore,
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
router.get('/bookings/access/:token', noStore, getBookingByAccessToken);

router.post(
  '/enquiries',
  aliasBodyFields({ customerName: ['name'], subject: ['occasion'] }),
  validateBody(createEnquirySchema),
  createEnquiry
);

export default router;
