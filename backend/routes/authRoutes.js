import { Router } from 'express';
import {
  adminLogin,
  changePassword,
  getMe,
  logout,
  updateMe,
} from '../controllers/authController.js';
import { authorize, optionalAuth, protect } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validate.js';
import {
  changePasswordSchema,
  loginSchema,
  updateProfileSchema,
} from '../validations/authValidation.js';

const router = Router();

// Admin authentication only; public registration is intentionally disabled (404).
router.post('/login', validateBody(loginSchema), adminLogin);
router.post('/logout', optionalAuth, logout);

router.get('/me', protect, authorize('admin'), getMe);
router.patch(
  '/me',
  protect,
  authorize('admin'),
  validateBody(updateProfileSchema, { partial: true }),
  updateMe
);
router.put(
  '/me',
  protect,
  authorize('admin'),
  validateBody(updateProfileSchema, { partial: true }),
  updateMe
);
router.patch(
  '/password',
  protect,
  authorize('admin'),
  validateBody(changePasswordSchema),
  changePassword
);

export default router;
