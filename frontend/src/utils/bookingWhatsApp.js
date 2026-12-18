import { BUSINESS_CONFIG } from '../data/businessConfig.js';
import { PACKAGES, formatINR } from '../data/packages.js';
import { formatCurrency, formatDate, formatTimeRange } from './format.js';

export const BOOKING_OCCASIONS = [
  'Birthday',
  'Anniversary',
  'Couple Surprise',
  'Group Celebration',
  'Other',
];

export const STANDARD_CAKE_OPTIONS = [
  { id: 'without-cake', label: 'Without cake (₹1,999)' },
  { id: 'with-cake', label: 'With cake (₹2,299)' },
];

/**
 * Normalizes and validates a mobile number (10–15 digits, supporting optional +91 / spaces / dashes).
 */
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

export function validateBookingForm(values) {
  const errors = {};

  if (!values.customerName?.trim()) {
    errors.customerName = 'Customer name is required.';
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

  if (!values.packageId) {
    errors.packageId = 'Please select a package.';
  }

  if (!values.preferredDate) {
    errors.preferredDate = 'Preferred date is required.';
  }

  if (!values.preferredTime) {
    errors.preferredTime = 'Preferred time is required.';
  }

  const guestCount = Number(values.guestCount);
  if (!values.guestCount || Number.isNaN(guestCount) || guestCount < 1) {
    errors.guestCount = 'Please enter the number of guests (at least 1).';
  } else if (guestCount > 50) {
    errors.guestCount = 'Please enter a realistic guest count.';
  }

  if (values.packageId === 'standard' && !values.cakePreference) {
    errors.cakePreference = 'Please choose a cake preference for the Standard Package.';
  }

  return errors;
}

export function getPackageDisplayLabel(packageId, cakePreference) {
  const pkg = PACKAGES.find((item) => item.id === packageId) || PACKAGES[0];
  if (pkg.id === 'standard') {
    const variant = pkg.variants?.find((v) => v.id === cakePreference);
    return variant ? `${pkg.name} (${variant.label} - ${formatINR(variant.price)})` : pkg.name;
  }
  return `${pkg.name} (${formatINR(pkg.price)})`;
}

export function getCakePreferenceSummary(packageId, cakePreference, cakeNote) {
  if (packageId === 'standard') {
    const base = cakePreference === 'with-cake' ? 'With cake' : 'Without cake';
    return cakePreference === 'with-cake' && cakeNote?.trim()
      ? `${base} (${cakeNote.trim()})`
      : base;
  }
  return cakeNote?.trim()
    ? `Half kg cake included (${cakeNote.trim()})`
    : 'Half kg cake included';
}

export function formatBookingWhatsAppMessage(values) {
  const packageLabel = getPackageDisplayLabel(values.packageId, values.cakePreference);
  const cakeSummary = getCakePreferenceSummary(
    values.packageId,
    values.cakePreference,
    values.cakeNote
  );

  const extraItems = [];
  if (values.packageId !== 'platinum' && values.includeFogEntry) {
    extraItems.push('Fog entry add-on (₹300)');
  }
  if (values.includePhotoVideo) {
    extraItems.push('Photography & videography enquiry (additional charges)');
  }
  if (values.additionalRequirements?.trim()) {
    extraItems.push(values.additionalRequirements.trim());
  }

  const lines = [
    `Hello ${BUSINESS_CONFIG.name}!`,
    '',
    'I want to enquire about a booking.',
    '',
    `Name: ${values.customerName.trim()}`,
    `Mobile: ${values.mobileNumber.trim()}`,
    `Occasion: ${values.occasion}`,
    `Package: ${packageLabel}`,
    `Date: ${values.preferredDate}`,
    `Time: ${values.preferredTime}`,
    `Guests: ${values.guestCount}`,
    `Cake Preference: ${cakeSummary}`,
  ];

  if (extraItems.length > 0) {
    lines.push(`Additional Requirements: ${extraItems.join('; ')}`);
  }

  lines.push('', 'Please share availability and booking details.');

  return lines.join('\n');
}

export function getSanitizedWhatsAppNumber(overrideNumber = '') {
  const raw = overrideNumber || BUSINESS_CONFIG.contact.whatsappNumber || '';
  return String(raw).replace(/[^\d]/g, '');
}

export function buildWhatsAppEnquiryUrl(message, overrideNumber = '') {
  const number = getSanitizedWhatsAppNumber(overrideNumber);
  if (!number) return '';
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function buildCustomerWhatsAppUrl(phoneNumber, message) {
  const digits = String(phoneNumber || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  const target = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${target}?text=${encodeURIComponent(message)}`;
}

/**
 * Generates a structured WhatsApp message from a real MongoDB booking record.
 */
export function formatSubmittedBookingWhatsAppMessage(booking) {
  if (!booking) return '';
  const packageText = booking.packageVariantLabel
    ? `${booking.selectedPackageName} (${booking.packageVariantLabel})`
    : booking.selectedPackageName;

  const lines = [
    `Hello ${BUSINESS_CONFIG.name}!`,
    '',
    'Booking Enquiry / Details:',
    `Customer Name: ${booking.customerName}`,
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
