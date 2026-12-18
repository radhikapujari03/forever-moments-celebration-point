import { Router } from 'express';
import {
  createPackage,
  deletePackage,
  getPackage,
  listPackages,
  updatePackage,
} from '../controllers/packageController.js';
import { authorize, optionalAuth, protect } from '../middleware/authMiddleware.js';
import { validateBody, validateObjectIdParam } from '../middleware/validate.js';
import {
  createPackageSchema,
  updatePackageSchema,
} from '../validations/packageValidation.js';

const router = Router();

router.get('/', optionalAuth, listPackages);
router.get('/:id', optionalAuth, validateObjectIdParam('id'), getPackage);

router.post(
  '/',
  protect,
  authorize('admin'),
  validateBody(createPackageSchema),
  createPackage
);

router
  .route('/:id')
  .put(
    protect,
    authorize('admin'),
    validateObjectIdParam('id'),
    validateBody(updatePackageSchema, { partial: true }),
    updatePackage
  )
  .patch(
    protect,
    authorize('admin'),
    validateObjectIdParam('id'),
    validateBody(updatePackageSchema, { partial: true }),
    updatePackage
  )
  .delete(
    protect,
    authorize('admin'),
    validateObjectIdParam('id'),
    deletePackage
  );

export default router;
