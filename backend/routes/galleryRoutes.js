import { Router } from 'express';
import {
  createGalleryItem,
  deleteGalleryItem,
  getGalleryItem,
  listGallery,
  listGalleryCategories,
  updateGalleryItem,
  uploadGalleryImage,
} from '../controllers/galleryController.js';
import { authorize, optionalAuth, protect } from '../middleware/authMiddleware.js';
import { validateBody, validateObjectIdParam } from '../middleware/validate.js';
import {
  createGallerySchema,
  updateGallerySchema,
  uploadGalleryImageSchema,
} from '../validations/galleryValidation.js';

const router = Router();

router.get('/', optionalAuth, listGallery);
router.get('/categories', optionalAuth, listGalleryCategories);
router.get('/:id', optionalAuth, validateObjectIdParam('id'), getGalleryItem);

router.post(
  '/upload',
  protect,
  authorize('admin'),
  validateBody(uploadGalleryImageSchema),
  uploadGalleryImage
);

router.post(
  '/',
  protect,
  authorize('admin'),
  validateBody(createGallerySchema),
  createGalleryItem
);

router
  .route('/:id')
  .put(
    protect,
    authorize('admin'),
    validateObjectIdParam('id'),
    validateBody(updateGallerySchema, { partial: true }),
    updateGalleryItem
  )
  .patch(
    protect,
    authorize('admin'),
    validateObjectIdParam('id'),
    validateBody(updateGallerySchema, { partial: true }),
    updateGalleryItem
  )
  .delete(
    protect,
    authorize('admin'),
    validateObjectIdParam('id'),
    deleteGalleryItem
  );

export default router;
