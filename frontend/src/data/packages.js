/**
 * Centralized packages and add-on services data for Forever Moments Celebration Point.
 * Update prices, durations, or inclusions here to reflect changes across the entire site.
 */
export const PACKAGES = [
  {
    id: 'standard',
    name: 'Standard Package',
    theme: 'pink',
    badge: 'Couples Special',
    audience: 'For couples only',
    duration: '1 hour',
    durationConfirmed: true,
    includes: ['AC hall', 'Decoration setup', 'Bubble entry'],
    variants: [
      {
        id: 'without-cake',
        label: 'Without cake',
        price: 1999,
        originalPrice: 2299,
      },
      {
        id: 'with-cake',
        label: 'With cake',
        price: 2299,
        originalPrice: 2499,
      },
    ],
    featured: false,
  },
  {
    id: 'premium',
    name: 'Premium Package',
    theme: 'premium',
    badge: 'Most Popular',
    audience: 'For 2–5 people',
    // Original draft listed "1/2 Hour"; awaiting owner confirmation before displaying a specific duration.
    duration: 'Duration to be confirmed',
    durationConfirmed: false,
    includes: ['Bubble entry', 'Half kg cake', 'AC hall', 'Private mini theatre'],
    price: 2999,
    originalPrice: 3499,
    featured: true,
  },
  {
    id: 'platinum',
    name: 'Platinum Package',
    theme: 'gold',
    badge: 'Luxury Gold',
    audience: 'Up to 10 people',
    duration: '3 hours',
    durationConfirmed: true,
    includes: ['Fog entry', 'Bubble entry', 'Half kg cake', 'AC hall', 'Projector screen'],
    price: 4999,
    originalPrice: 5999,
    featured: false,
  },
];

export const ADD_ON_SERVICES = [
  {
    id: 'fog-entry',
    name: 'Fog entry',
    price: 300,
    priceLabel: '₹300',
    note: 'Available as an add-on for Standard and Premium packages (already included in Platinum).',
  },
  {
    id: 'photography-videography',
    name: 'Photography and videography',
    price: null,
    priceLabel: 'Additional charges',
    note: 'Professional photography and videography coverage available at additional charges.',
  },
];

export function formatINR(amount) {
  if (typeof amount !== 'number') return '';
  return `₹${amount.toLocaleString('en-IN')}`;
}
