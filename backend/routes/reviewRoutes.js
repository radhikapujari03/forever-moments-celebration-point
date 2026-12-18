import { Router } from 'express';
import {
  createReview,
  deleteReview,
  getReview,
  getReviewSummary,
  listReviews,
  updateReview,
} from '../controllers/reviewController.js';
import { authorize, optionalAuth, protect } from '../middleware/authMiddleware.js';
import { validateBody, validateObjectIdParam } from '../middleware/validate.js';
import {
  createReviewSchema,
  updateReviewSchema,
} from '../validations/reviewValidation.js';

const router = Router();

router.get('/', optionalAuth, listReviews);
router.get('/summary', getReviewSummary);
router.get('/:id', optionalAuth, validateObjectIdParam('id'), getReview);

router.post('/', validateBody(createReviewSchema), createReview);

router.patch(
  '/:id/approval',
  protect,
  authorize('admin'),
  validateObjectIdParam('id'),
  validateBody(updateReviewSchema, { partial: true }),
  updateReview
);

router
  .route('/:id')
  .patch(
    protect,
    authorize('admin'),
    validateObjectIdParam('id'),
    validateBody(updateReviewSchema, { partial: true }),
    updateReview
  )
  .put(
    protect,
    authorize('admin'),
    validateObjectIdParam('id'),
    validateBody(updateReviewSchema, { partial: true }),
    updateReview
  )
  .delete(protect, authorize('admin'), validateObjectIdParam('id'), deleteReview);

export default router;
