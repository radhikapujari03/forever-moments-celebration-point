import { Router } from 'express';
import {
  getAdminSettings,
  getPublicSettings,
  resetBusinessSettings,
  updateBusinessSettings,
} from '../controllers/settingsController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validate.js';
import { updateBusinessSettingsSchema } from '../validations/settingsValidation.js';

const router = Router();

// Public: enough configuration for the calendar to render honestly.
router.get('/public', getPublicSettings);
router.get('/business', getPublicSettings);

router.use(protect, authorize('admin'));

router.get('/', getAdminSettings);
router.patch('/', validateBody(updateBusinessSettingsSchema, { partial: true }), updateBusinessSettings);
router.put('/', validateBody(updateBusinessSettingsSchema, { partial: true }), updateBusinessSettings);
router.post('/reset-calendar', resetBusinessSettings);

export default router;
