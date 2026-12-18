import { Router } from 'express';
import addOnRoutes from './addOnRoutes.js';
import adminRoutes from './adminRoutes.js';
import authRoutes from './authRoutes.js';
import availabilityRoutes from './availabilityRoutes.js';
import bookingRoutes from './bookingRoutes.js';
import enquiryRoutes from './enquiryRoutes.js';
import galleryRoutes from './galleryRoutes.js';
import healthRoutes from './healthRoutes.js';
import mediaRoutes from './mediaRoutes.js';
import packageRoutes from './packageRoutes.js';
import publicRoutes from './publicRoutes.js';
import reviewRoutes from './reviewRoutes.js';
import settingsRoutes from './settingsRoutes.js';
import userRoutes from './userRoutes.js';

const apiRouter = Router();

apiRouter.use('/health', healthRoutes);
apiRouter.use('/public', publicRoutes);
apiRouter.use('/admin', adminRoutes);
apiRouter.use('/auth', authRoutes);
apiRouter.use('/users', userRoutes);
apiRouter.use('/packages', packageRoutes);
apiRouter.use('/add-ons', addOnRoutes);
apiRouter.use('/bookings', bookingRoutes);
apiRouter.use('/settings', settingsRoutes);
apiRouter.use('/gallery', galleryRoutes);
apiRouter.use('/media', mediaRoutes);
apiRouter.use('/enquiries', enquiryRoutes);
apiRouter.use('/reviews', reviewRoutes);
apiRouter.use('/availability', availabilityRoutes);

export default apiRouter;
