import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminAuthProvider } from './context/AdminAuthProvider';
import { ProtectedAdminRoute } from './components/ProtectedAdminRoute';
import { AdminLayout } from './layouts/AdminLayout';

const AdminLoginPage = lazy(() => import('./pages/AdminLoginPage'));
const AdminOverviewPage = lazy(() => import('./pages/AdminOverviewPage'));
const AdminBookingsPage = lazy(() => import('./pages/AdminBookingsPage'));
const AdminCalendarPage = lazy(() => import('./pages/AdminCalendarPage'));
const AdminCustomersPage = lazy(() => import('./pages/AdminCustomersPage'));
const AdminPackagesPage = lazy(() => import('./pages/AdminPackagesPage'));
const AdminGalleryPage = lazy(() => import('./pages/AdminGalleryPage'));
const AdminEnquiriesPage = lazy(() => import('./pages/AdminEnquiriesPage'));
const AdminPaymentsPage = lazy(() => import('./pages/AdminPaymentsPage'));
const AdminAnalyticsPage = lazy(() => import('./pages/AdminAnalyticsPage'));
const AdminSettingsPage = lazy(() => import('./pages/AdminSettingsPage'));

function PageFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center px-4">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-champagne/30 border-t-champagne" />
    </div>
  );
}

export function App() {
  return (
    <AdminAuthProvider>
      <BrowserRouter>
        <Suspense fallback={<PageFallback />}>
          <Routes>
            <Route path="/login" element={<AdminLoginPage />} />

            <Route
              path="/"
              element={
                <ProtectedAdminRoute>
                  <AdminLayout />
                </ProtectedAdminRoute>
              }
            >
              <Route index element={<AdminOverviewPage />} />
              <Route path="bookings" element={<AdminBookingsPage />} />
              <Route path="calendar" element={<AdminCalendarPage />} />
              <Route path="customers" element={<AdminCustomersPage />} />
              <Route path="packages" element={<AdminPackagesPage />} />
              <Route path="gallery" element={<AdminGalleryPage />} />
              <Route path="enquiries" element={<AdminEnquiriesPage />} />
              <Route path="payments" element={<AdminPaymentsPage />} />
              <Route path="analytics" element={<AdminAnalyticsPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AdminAuthProvider>
  );
}

export default App;
