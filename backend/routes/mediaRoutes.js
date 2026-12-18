import { Router } from 'express';
import {
  deleteMedia,
  getMediaStatus,
  uploadMedia,
} from '../controllers/mediaController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validate.js';
import { uploadMediaSchema } from '../validations/mediaValidation.js';

const router = Router();

router.use(protect, authorize('admin'));

router.get('/status', getMediaStatus);
router.post('/upload', validateBody(uploadMediaSchema), uploadMedia);
router.delete('/', deleteMedia);

export default router;
