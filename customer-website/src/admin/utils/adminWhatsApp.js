import { formatCurrency, formatDate, formatTimeRange } from '../../utils/format.js';

export function buildCustomerWhatsAppUrl(phoneNumber, message) {
  const digits = String(phoneNumber || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  const target = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${target}?text=${encodeURIComponent(message)}`;
}

export function formatSubmittedBookingWhatsAppMessage(
  booking,
  businessName = 'Forever Moments Celebration Point'
) {
  if (!booking) return '';
  const packageText = booking.packageVariantLabel
    ? `${booking.selectedPackageName} (${booking.packageVariantLabel})`
    : booking.selectedPackageName;

  const lines = [
    `Hello ${booking.customerName || 'there'},`,
    `Greeting from ${businessName}!`,
    '',
    'Regarding your celebration booking:',
    `Booking ID: ${booking.bookingId}`,
    `Occasion: ${booking.occasion}`,
    `Package: ${packageText}`,
    `Booking Date: ${formatDate(booking.bookingDate)}`,
    `Preferred Time: ${formatTimeRange(booking.startTime, booking.endTime)}`,
    `Number of Guests: ${booking.numberOfGuests}`,
    `Amount: ${formatCurrency(booking.totalAmount)}`,
    `Booking Status: ${booking.bookingStatus}`,
  ];

  if (booking.cakePreference) {
    lines.push(`Cake Preference: ${booking.cakePreference}`);
  }

  return lines.join('\n');
}
