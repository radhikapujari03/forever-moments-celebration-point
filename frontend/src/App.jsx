import { Suspense, lazy, useCallback, useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { MotionConfig, motion } from 'framer-motion';
import { AppProvider } from './context/AppContext';
import { AuthProvider } from './context/AuthProvider';
import { ProtectedRoute } from './components/ProtectedRoute';
import { MainLayout } from './layouts/MainLayout';
import { AccountLayout } from './layouts/AccountLayout';
import { AdminLayout } from './layouts/AdminLayout';
import { HomePage } from './pages/HomePage';

const AboutPage = lazy(() => import('./pages/AboutPage'));
const PackagesPage = lazy(() => import('./pages/PackagesPage'));
const GalleryPage = lazy(() => import('./pages/GalleryPage'));
const FacilitiesPage = lazy(() => import('./pages/FacilitiesPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const BookingHistoryPage = lazy(() => import('./pages/BookingHistoryPage'));
const BookingDetailsPage = lazy(() => import('./pages/BookingDetailsPage'));
const BookingPage = lazy(() => import('./pages/BookingPage'));
const BookingConfirmationPage = lazy(() => import('./pages/BookingConfirmationPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const AdminOverviewPage = lazy(() => import('./pages/admin/AdminOverviewPage'));
const AdminBookingsPage = lazy(() => import('./pages/admin/AdminBookingsPage'));
const AdminCalendarPage = lazy(() => import('./pages/admin/AdminCalendarPage'));
const AdminCustomersPage = lazy(() => import('./pages/admin/AdminCustomersPage'));
const AdminPackagesPage = lazy(() => import('./pages/admin/AdminPackagesPage'));
const AdminGalleryPage = lazy(() => import('./pages/admin/AdminGalleryPage'));
const AdminEnquiriesPage = lazy(() => import('./pages/admin/AdminEnquiriesPage'));
const AdminReviewsPage = lazy(() => import('./pages/admin/AdminReviewsPage'));
const AdminAnalyticsPage = lazy(() => import('./pages/admin/AdminAnalyticsPage'));
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage'));

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.querySelector(hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname, hash]);

  return null;
}

function PageFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center px-4">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-champagne/30 border-t-champagne" />
    </div>
  );
}

function AppRoutes() {
  const location = useLocation();
  const navigate = useNavigate();

  const goToBooking = useCallback(
    ({ packageId, variantId } = {}) => {
      const params = new URLSearchParams();
      if (packageId) params.set('package', packageId);
      if (variantId) params.set('variant', variantId);
      const query = params.toString();
      navigate(`/book${query ? `?${query}` : ''}`);
    },
    [navigate]
  );

  return (
    <motion.div
      key={location.pathname}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
    >
      <Suspense fallback={<PageFallback />}>
        <Routes location={location}>
          <Route element={<MainLayout />}>
            <Route path="/" element={<HomePage onBookNow={goToBooking} />} />
            <Route path="/about" element={<AboutPage onBookNow={goToBooking} />} />
            <Route path="/packages" element={<PackagesPage />} />
            <Route path="/book" element={<BookingPage />} />
            <Route
              path="/booking/confirmed"
              element={<BookingConfirmationPage />}
            />
            <Route path="/gallery" element={<GalleryPage onBookNow={goToBooking} />} />
            <Route
              path="/facilities"
              element={<FacilitiesPage onBookNow={goToBooking} />}
            />
            <Route path="/contact" element={<ContactPage />} />

            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            <Route
              path="/account"
              element={
                <ProtectedRoute>
                  <AccountLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="bookings" element={<BookingHistoryPage />} />
              <Route path="bookings/:bookingId" element={<BookingDetailsPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>

            <Route path="/dashboard" element={<Navigate to="/account" replace />} />
            <Route path="/my-bookings" element={<Navigate to="/account/bookings" replace />} />
            <Route path="/profile" element={<Navigate to="/account/profile" replace />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminOverviewPage />} />
            <Route path="bookings" element={<AdminBookingsPage />} />
            <Route path="calendar" element={<AdminCalendarPage />} />
            <Route path="customers" element={<AdminCustomersPage />} />
            <Route path="packages" element={<AdminPackagesPage />} />
            <Route path="gallery" element={<AdminGalleryPage />} />
            <Route path="enquiries" element={<AdminEnquiriesPage />} />
            <Route path="reviews" element={<AdminReviewsPage />} />
            <Route path="analytics" element={<AdminAnalyticsPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
          </Route>
        </Routes>
      </Suspense>
    </motion.div>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <AppProvider>
          <BrowserRouter>
            <ScrollManager />
            <AppRoutes />
          </BrowserRouter>
        </AppProvider>
      </AuthProvider>
    </MotionConfig>
  );
}

export default App;
