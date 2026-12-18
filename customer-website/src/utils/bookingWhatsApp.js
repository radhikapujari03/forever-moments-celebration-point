import { formatCurrency, formatDate, formatTimeRange } from './format';

export const BOOKING_OCCASIONS = [
  'Birthday',
  'Anniversary',
  'Couple Surprise',
  'Group Celebration',
  'Other',
];

export function validateMobileNumber(value) {
  const trimmed = (value || '').trim();
  if (!trimmed) {
    return 'Mobile number is required.';
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) {
    return 'Please enter a valid 10-digit mobile number.';
  }
  if (digits.length === 10 && !/^[6-9]\d{9}$/.test(digits)) {
    return 'Please enter a valid 10-digit mobile number.';
  }
  return '';
}

export function validateEnquiryForm(values) {
  const errors = {};
  if (!values.customerName?.trim()) {
    errors.customerName = 'Full name is required.';
  } else if (values.customerName.trim().length < 2) {
    errors.customerName = 'Please enter at least 2 characters.';
  }

  const mobileError = validateMobileNumber(values.mobileNumber);
  if (mobileError) {
    errors.mobileNumber = mobileError;
  }

  if (!values.occasion) {
    errors.occasion = 'Please select an occasion.';
  }

  if (!values.message?.trim() && !values.packageName) {
    errors.message = 'Please enter a brief enquiry message or select a package.';
  }

  return errors;
}

export function formatSubmittedBookingWhatsAppMessage(booking, businessName = 'Forever Moments Celebration Point') {
  if (!booking) return '';

  const addOnLabels =
    Array.isArray(booking.additionalServices) && booking.additionalServices.length > 0
      ? booking.additionalServices
          .map((service) => {
            if (service.pricingType === 'included') return `${service.name} (Included)`;
            if (service.pricingType === 'quote') return `${service.name} (Extra charges)`;
            return `${service.name} (${formatCurrency(service.price)})`;
          })
          .join(', ')
      : 'None';

  const packageTitle = booking.packageVariantLabel
    ? `${booking.selectedPackageName} (${booking.packageVariantLabel})`
    : booking.selectedPackageName;

  const lines = [
    `Hello ${businessName},`,
    'I have submitted a celebration booking request:',
    '',
    `Booking Reference: ${booking.bookingId || 'Pending'}`,
    booking.customerName ? `Customer Name: ${booking.customerName}` : null,
    `Occasion: ${booking.occasion || 'Celebration'}`,
    `Package: ${packageTitle}`,
    `Booking Date: ${formatDate(booking.bookingDate)}`,
    `Preferred Time: ${formatTimeRange(booking.startTime, booking.endTime)}`,
    `Number of Guests: ${booking.numberOfGuests}`,
    booking.cakePreference ? `Cake Preference: ${booking.cakePreference}` : null,
    `Add-ons: ${addOnLabels}`,
    `Amount: ${formatCurrency(booking.totalAmount)}`,
    `Booking Status: ${booking.bookingStatus || 'Pending'}`,
    booking.customerMessage ? `Additional Requirements: ${booking.customerMessage}` : null,
    '',
    'Please confirm slot availability and next steps.',
  ].filter((line) => line !== null);

  return lines.join('\n');
}

export function buildWhatsAppEnquiryUrl(message, whatsappNumber = '') {
  const digits = String(whatsappNumber || '').replace(/[^\d]/g, '');
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
