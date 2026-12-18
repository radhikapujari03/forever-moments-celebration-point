import { Customer, normalizeCustomerPhone } from '../models/Customer.js';

/**
 * Creates or updates a Customer CRM record when a booking or enquiry arrives.
 * Customer records never hold passwords or authentication tokens.
 */
export async function upsertCustomerFromActivity({
  name,
  phone,
  email = '',
  activity = 'booking',
} = {}) {
  const cleanName = String(name || '').trim();
  const cleanPhone = String(phone || '').trim();
  const normalizedPhone = normalizeCustomerPhone(cleanPhone);

  if (!cleanName || !normalizedPhone) {
    return null;
  }

  const now = new Date();
  const setFields = {
    name: cleanName,
    phone: cleanPhone,
    normalizedPhone,
    lastActivityAt: now,
  };
  if (String(email || '').trim()) {
    setFields.email = String(email).trim().toLowerCase();
  }

  const incFields =
    activity === 'enquiry' ? { totalEnquiries: 1 } : { totalBookings: 1 };

  return Customer.findOneAndUpdate(
    { normalizedPhone },
    {
      $set: setFields,
      $inc: incFields,
    },
    {
      upsert: true,
      returnDocument: 'after',
      setDefaultsOnInsert: true,
    }
  );
}
