import { Navigate, Route } from 'react-router-dom';
import { AdminAuthBoundary } from '../admin/auth/AdminAuthBoundary';
import { AdminProtectedRoute } from './AdminProtectedRoute';
import {
  AdminAnalyticsPage,
  AdminBookingsPage,
  AdminCalendarPage,
  AdminCustomersPage,
  AdminEnquiriesPage,
  AdminGalleryPage,
  AdminLayout,
  AdminLoginPage,
  AdminOverviewPage,
  AdminPackagesPage,
  AdminPaymentsPage,
  AdminReviewsPage,
  AdminSettingsPage,
} from './routePages';

export function renderAdminRoutes() {
  return (
    <Route path="/admin" element={<AdminAuthBoundary />}>
      <Route path="login" element={<AdminLoginPage />} />

      <Route
        element={
          <AdminProtectedRoute>
            <AdminLayout />
          </AdminProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="dashboard" element={<AdminOverviewPage />} />
        <Route path="bookings" element={<AdminBookingsPage />} />
        <Route path="calendar" element={<AdminCalendarPage />} />
        <Route path="customers" element={<AdminCustomersPage />} />
        <Route path="packages" element={<AdminPackagesPage />} />
        <Route path="gallery" element={<AdminGalleryPage />} />
        <Route path="enquiries" element={<AdminEnquiriesPage />} />
        <Route path="payments" element={<AdminPaymentsPage />} />
        <Route path="reviews" element={<AdminReviewsPage />} />
        <Route path="analytics" element={<AdminAnalyticsPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
        <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
      </Route>
    </Route>
  );
}
