import { Router } from 'express';
import {
  createAddOn,
  deleteAddOn,
  getAddOn,
  listAddOns,
  updateAddOn,
} from '../controllers/addOnController.js';
import { authorize, optionalAuth, protect } from '../middleware/authMiddleware.js';
import { validateBody, validateObjectIdParam } from '../middleware/validate.js';
import {
  createAddOnSchema,
  updateAddOnSchema,
} from '../validations/addOnValidation.js';

const router = Router();

router.get('/', optionalAuth, listAddOns);
router.get('/:id', optionalAuth, validateObjectIdParam('id'), getAddOn);

router.post(
  '/',
  protect,
  authorize('admin'),
  validateBody(createAddOnSchema),
  createAddOn
);

router
  .route('/:id')
  .put(
    protect,
    authorize('admin'),
    validateObjectIdParam('id'),
    validateBody(updateAddOnSchema, { partial: true }),
    updateAddOn
  )
  .patch(
    protect,
    authorize('admin'),
    validateObjectIdParam('id'),
    validateBody(updateAddOnSchema, { partial: true }),
    updateAddOn
  )
  .delete(protect, authorize('admin'), validateObjectIdParam('id'), deleteAddOn);

export default router;
