/**
 * Centralized business configuration for Forever Moments Celebration Point.
 * Empty string values denote details pending confirmation from the business owner.
 */
export const BUSINESS_CONFIG = {
  name: 'Forever Moments Celebration Point',
  shortName: 'Forever Moments',
  type: 'Private celebration and surprise event venue',
  tagline: 'Private celebrations & unforgettable surprise experiences.',
  currency: 'INR',
  currencySymbol: '₹',

  contact: {
    phone: '',
    whatsappNumber: '', // Format: country code + number without '+' (e.g. '91XXXXXXXXXX')
    email: '',
    operatingHours: '',
  },

  address: {
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    landmark: '',
    googleMapsUrl: '',
    googleMapsEmbedUrl: '',
  },

  socialLinks: {
    instagram: '',
    facebook: '',
    youtube: '',
  },

  services: [
    'Birthday celebrations',
    'Anniversary celebrations',
    'Couple surprises',
    'Private celebrations',
    'Group celebrations',
    'Special occasion surprises',
  ],

  facilities: [
    {
      id: 'ac-hall',
      name: 'Air-conditioned private hall',
      category: 'Comfort & Privacy',
      isAdditionalCharge: false,
    },
    {
      id: 'private-venue',
      name: 'Private venue space',
      category: 'Comfort & Privacy',
      isAdditionalCharge: false,
    },
    {
      id: 'balloon-decor',
      name: 'Floor balloon decoration',
      category: 'Decor & Styling',
      isAdditionalCharge: false,
    },
    {
      id: 'mini-theatre',
      name: 'Private mini theatre',
      category: 'Entertainment',
      isAdditionalCharge: false,
    },
    {
      id: 'selfie-mirror',
      name: 'Selfie mirror',
      category: 'Experience',
      isAdditionalCharge: false,
    },
    {
      id: 'ambient-lights',
      name: 'Colorful ambient lights',
      category: 'Decor & Styling',
      isAdditionalCharge: false,
    },
    {
      id: 'music-system',
      name: 'Music system',
      category: 'Entertainment',
      isAdditionalCharge: false,
    },
    {
      id: 'led-tag',
      name: 'LED birthday/anniversary tag',
      category: 'Decor & Styling',
      isAdditionalCharge: false,
    },
    {
      id: 'photo-video',
      name: 'Photography and videography',
      category: 'Add-On Service',
      isAdditionalCharge: true,
      note: 'Available at additional charges',
    },
  ],
};

export default BUSINESS_CONFIG;
