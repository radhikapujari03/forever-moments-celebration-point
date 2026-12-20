import { lazy } from 'react';

// Customer lazy pages
export const AboutPage = lazy(() => import('../customer/pages/AboutPage'));
export const PackagesPage = lazy(() => import('../customer/pages/PackagesPage'));
export const GalleryPage = lazy(() => import('../customer/pages/GalleryPage'));
export const FacilitiesPage = lazy(() => import('../customer/pages/FacilitiesPage'));
export const CheckAvailabilityPage = lazy(() => import('../customer/pages/CheckAvailabilityPage'));
export const BookingPage = lazy(() => import('../customer/pages/BookingPage'));
export const BookingConfirmationPage = lazy(() => import('../customer/pages/BookingConfirmationPage'));
export const ContactPage = lazy(() => import('../customer/pages/ContactPage'));
export const NotFoundPage = lazy(() => import('../customer/pages/NotFoundPage'));

// Admin lazy layout & pages (code-split separately from public routes)
export const AdminLoginPage = lazy(() => import('../admin/auth/AdminLoginPage'));
export const AdminLayout = lazy(() => import('../admin/layouts/AdminLayout'));
export const AdminOverviewPage = lazy(() => import('../admin/pages/AdminOverviewPage'));
export const AdminBookingsPage = lazy(() => import('../admin/pages/AdminBookingsPage'));
export const AdminCalendarPage = lazy(() => import('../admin/pages/AdminCalendarPage'));
export const AdminCustomersPage = lazy(() => import('../admin/pages/AdminCustomersPage'));
export const AdminPackagesPage = lazy(() => import('../admin/pages/AdminPackagesPage'));
export const AdminGalleryPage = lazy(() => import('../admin/pages/AdminGalleryPage'));
export const AdminEnquiriesPage = lazy(() => import('../admin/pages/AdminEnquiriesPage'));
export const AdminPaymentsPage = lazy(() => import('../admin/pages/AdminPaymentsPage'));
export const AdminReviewsPage = lazy(() => import('../admin/pages/AdminReviewsPage'));
export const AdminAnalyticsPage = lazy(() => import('../admin/pages/AdminAnalyticsPage'));
export const AdminSettingsPage = lazy(() => import('../admin/pages/AdminSettingsPage'));
