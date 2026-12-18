import { Suspense, lazy, useCallback, useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { MotionConfig, motion } from 'framer-motion';
import { AppProvider } from './context/AppContext';
import { MainLayout } from './layouts/MainLayout';
import { HomePage } from './pages/HomePage';

const AboutPage = lazy(() => import('./pages/AboutPage'));
const PackagesPage = lazy(() => import('./pages/PackagesPage'));
const GalleryPage = lazy(() => import('./pages/GalleryPage'));
const FacilitiesPage = lazy(() => import('./pages/FacilitiesPage'));
const CheckAvailabilityPage = lazy(() => import('./pages/CheckAvailabilityPage'));
const BookingPage = lazy(() => import('./pages/BookingPage'));
const BookingConfirmationPage = lazy(() => import('./pages/BookingConfirmationPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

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
    ({ packageId, variantId, date, time } = {}) => {
      const params = new URLSearchParams();
      if (packageId) params.set('package', packageId);
      if (variantId) params.set('variant', variantId);
      if (date) params.set('date', date);
      if (time) params.set('time', time);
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
            <Route path="/gallery" element={<GalleryPage onBookNow={goToBooking} />} />
            <Route
              path="/facilities"
              element={<FacilitiesPage onBookNow={goToBooking} />}
            />
            <Route path="/availability" element={<CheckAvailabilityPage />} />
            <Route path="/book" element={<BookingPage />} />
            <Route path="/booking/confirmed" element={<BookingConfirmationPage />} />
            <Route path="/booking/status" element={<BookingConfirmationPage />} />
            <Route path="/booking/status/:token" element={<BookingConfirmationPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </Suspense>
    </motion.div>
  );
}

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <BrowserRouter>
          <ScrollManager />
          <AppRoutes />
        </BrowserRouter>
      </AppProvider>
    </MotionConfig>
  );
}

export default App;
