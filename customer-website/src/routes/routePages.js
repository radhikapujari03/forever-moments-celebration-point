import { lazy } from 'react';

const customerLoaders = {
  '/about': () => import('../customer/pages/AboutPage'),
  '/packages': () => import('../customer/pages/PackagesPage'),
  '/gallery': () => import('../customer/pages/GalleryPage'),
  '/facilities': () => import('../customer/pages/FacilitiesPage'),
  '/availability': () => import('../customer/pages/CheckAvailabilityPage'),
  '/book': () => import('../customer/pages/BookingPage'),
  '/booking/confirmed': () => import('../customer/pages/BookingConfirmationPage'),
  '/booking/status': () => import('../customer/pages/BookingConfirmationPage'),
  '/contact': () => import('../customer/pages/ContactPage'),
};

const prefetchedRoutes = new Set();

export function prefetchRoute(pathname) {
  const loader = customerLoaders[pathname];
  if (!loader || prefetchedRoutes.has(pathname)) return;
  prefetchedRoutes.add(pathname);
  loader().catch(() => {
    prefetchedRoutes.delete(pathname);
  });
}

// Customer lazy pages
export const AboutPage = lazy(customerLoaders['/about']);
export const PackagesPage = lazy(customerLoaders['/packages']);
export const GalleryPage = lazy(customerLoaders['/gallery']);
export const FacilitiesPage = lazy(customerLoaders['/facilities']);
export const CheckAvailabilityPage = lazy(customerLoaders['/availability']);
export const BookingPage = lazy(customerLoaders['/book']);
export const BookingConfirmationPage = lazy(customerLoaders['/booking/confirmed']);
export const ContactPage = lazy(customerLoaders['/contact']);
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
