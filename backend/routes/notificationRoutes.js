import { Router } from 'express';
import {
  listMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../controllers/notificationController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validateObjectIdParam } from '../middleware/validate.js';

const router = Router();

router.use(protect);

router.get('/', listMyNotifications);
router.patch('/read-all', markAllNotificationsRead);
router.patch('/:id/read', validateObjectIdParam('id'), markNotificationRead);

export default router;
