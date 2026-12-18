import { Router } from 'express';
import {
  createUser,
  deleteUser,
  getUser,
  getUserBookings,
  listUsers,
  updateUser,
} from '../controllers/userController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';
import { validateBody, validateObjectIdParam } from '../middleware/validate.js';
import { createUserSchema, updateUserSchema } from '../validations/userValidation.js';

const router = Router();

// Strictly admin-only: customers have no login or user-lookup access.
router.use(protect, authorize('admin'));

router
  .route('/')
  .get(listUsers)
  .post(validateBody(createUserSchema), createUser);

router
  .route('/:id/bookings')
  .get(validateObjectIdParam('id'), getUserBookings);

router
  .route('/:id')
  .get(validateObjectIdParam('id'), getUser)
  .patch(
    validateObjectIdParam('id'),
    validateBody(updateUserSchema, { partial: true }),
    updateUser
  )
  .put(
    validateObjectIdParam('id'),
    validateBody(updateUserSchema, { partial: true }),
    updateUser
  )
  .delete(validateObjectIdParam('id'), deleteUser);

export default router;
