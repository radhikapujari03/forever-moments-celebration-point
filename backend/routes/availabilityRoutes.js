import { Router } from 'express';
import {
  checkAvailability,
  getAvailableDates,
  getBusinessConfig,
  getDayAvailability,
  getMonthAvailability,
} from '../controllers/availabilityController.js';
import { validateBody } from '../middleware/validate.js';
import { availabilityCheckSchema } from '../validations/availabilityValidation.js';

const router = Router();

router.get('/config', getBusinessConfig);
router.get('/dates', getAvailableDates);
router.get('/month', getMonthAvailability);
router.get('/', getDayAvailability);
router.post('/check', validateBody(availabilityCheckSchema), checkAvailability);

export default router;
