/**
 * Booking requests may come from the website form, WhatsApp integration, or
 * third-party clients. Normalize common aliases before validation runs.
 */
export function normalizeBookingBody(req, _res, next) {
  if (req.body && Array.isArray(req.body.additionalServices)) {
    req.body.additionalServices = req.body.additionalServices.map((item) => {
      if (typeof item === 'string') {
        return { name: item, price: 0 };
      }
      return item;
    });
  }
  next();
}
