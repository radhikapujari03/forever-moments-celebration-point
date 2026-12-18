import { Router } from 'express';
import {
  createEnquiry,
  deleteEnquiry,
  getEnquiry,
  listEnquiries,
  updateEnquiry,
} from '../controllers/enquiryController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';
import { aliasBodyFields, validateBody, validateObjectIdParam } from '../middleware/validate.js';
import {
  createEnquirySchema,
  updateEnquirySchema,
  updateEnquiryStatusSchema,
} from '../validations/enquiryValidation.js';

const router = Router();

router.post(
  '/',
  aliasBodyFields({ customerName: ['name'], subject: ['occasion'] }),
  validateBody(createEnquirySchema),
  createEnquiry
);

router.use(protect, authorize('admin'));

router.get('/', listEnquiries);
router.get('/:id', validateObjectIdParam('id'), getEnquiry);

router.patch(
  '/:id/status',
  validateObjectIdParam('id'),
  validateBody(updateEnquiryStatusSchema),
  updateEnquiry
);

router
  .route('/:id')
  .patch(
    validateObjectIdParam('id'),
    validateBody(updateEnquirySchema, { partial: true }),
    updateEnquiry
  )
  .put(
    validateObjectIdParam('id'),
    validateBody(updateEnquirySchema, { partial: true }),
    updateEnquiry
  )
  .delete(validateObjectIdParam('id'), deleteEnquiry);

export default router;
