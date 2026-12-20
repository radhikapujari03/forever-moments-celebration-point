import { Route } from 'react-router-dom';
import { CustomerBoundary } from '../customer/layouts/CustomerBoundary';
import { CustomerLayout } from '../customer/layouts/CustomerLayout';
import { HomePage } from '../customer/pages/HomePage';
import {
  AboutPage,
  BookingConfirmationPage,
  BookingPage,
  CheckAvailabilityPage,
  ContactPage,
  FacilitiesPage,
  GalleryPage,
  NotFoundPage,
  PackagesPage,
} from './routePages';

export function renderCustomerRoutes(goToBooking) {
  return (
    <Route element={<CustomerBoundary />}>
      <Route element={<CustomerLayout />}>
        <Route path="/" element={<HomePage onBookNow={goToBooking} />} />
        <Route path="/about" element={<AboutPage onBookNow={goToBooking} />} />
        <Route path="/packages" element={<PackagesPage />} />
        <Route path="/gallery" element={<GalleryPage onBookNow={goToBooking} />} />
        <Route path="/facilities" element={<FacilitiesPage onBookNow={goToBooking} />} />
        <Route path="/availability" element={<CheckAvailabilityPage />} />
        <Route path="/book" element={<BookingPage />} />
        <Route path="/booking/confirmed" element={<BookingConfirmationPage />} />
        <Route path="/booking/status" element={<BookingConfirmationPage />} />
        <Route path="/booking/status/:token" element={<BookingConfirmationPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Route>
  );
}
