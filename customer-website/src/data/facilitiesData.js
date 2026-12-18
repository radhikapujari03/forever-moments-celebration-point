/**
 * Centralized facility showcase items using local placeholder images from public/images/.
 * Package-specific availability varies by tier; see src/data/packages.js for exact inclusions.
 */
export const FACILITIES_LIST = [
  {
    id: 'air-conditioned-hall',
    title: 'Air-Conditioned Hall',
    description:
      'Step into a cool, climate-controlled celebration space designed for relaxed comfort throughout your event.',
    imageSrc: '/images/gallery-lounge.jpg',
    imageAlt: 'Air-conditioned private celebration hall interior',
    iconName: 'Wind',
    badge: null,
  },
  {
    id: 'private-venue-space',
    title: 'Private Venue Space',
    description:
      'Enjoy an exclusive celebration setting reserved privately for you and your invited guests without outside disturbance.',
    imageSrc: '/images/experience-venue.jpg',
    imageAlt: 'Intimate private venue setup with candlelit seating',
    iconName: 'Lock',
    badge: null,
  },
  {
    id: 'floor-balloon-decoration',
    title: 'Floor Balloon Decoration',
    description:
      'Coordinated balloon styling arranged across the venue floor to create an eye-catching celebration atmosphere.',
    imageSrc: '/images/gallery-balloons.jpg',
    imageAlt: 'Floor balloon decoration with festive styling',
    iconName: 'PartyPopper',
    badge: null,
  },
  {
    id: 'private-mini-theatre',
    title: 'Private Mini Theatre',
    description:
      'Cozy private screening setup ideal for surprise tribute videos, favorite movies, and cherished photo slideshows.',
    imageSrc: '/images/gallery-theatre.jpg',
    imageAlt: 'Private mini theatre seating with screen',
    iconName: 'Film',
    badge: 'Package Dependent',
  },
  {
    id: 'selfie-mirror',
    title: 'Selfie Mirror',
    description:
      'An aesthetic illuminated selfie mirror positioned to capture effortless portraits, reels, and celebration memories.',
    imageSrc: '/images/gallery-gold-party.jpg',
    imageAlt: 'Selfie mirror and golden celebration styling',
    iconName: 'Sparkles',
    badge: null,
  },
  {
    id: 'colorful-ambient-lights',
    title: 'Colorful Ambient Lights',
    description:
      'Warm and vibrant mood lighting tailored to enhance romantic surprises, birthdays, and evening gatherings.',
    imageSrc: '/images/hero-celebration.jpg',
    imageAlt: 'Colorful warm ambient celebration lighting',
    iconName: 'Lightbulb',
    badge: null,
  },
  {
    id: 'music-system',
    title: 'Music System',
    description:
      'Quality audio system ready to play your favorite romantic tracks or upbeat party playlists during the celebration.',
    imageSrc: '/images/mini-theatre-screening.jpg',
    imageAlt: 'Entertainment and music system atmosphere',
    iconName: 'Music',
    badge: null,
  },
  {
    id: 'led-celebration-tag',
    title: 'LED Birthday/Anniversary Tag',
    description:
      'Glowing LED birthday or anniversary signage that elevates your backdrop and highlights the milestone being celebrated.',
    imageSrc: '/images/birthday-sparkler-cake.jpg',
    imageAlt: 'Birthday and anniversary LED celebration backdrop',
    iconName: 'Tag',
    badge: null,
  },
  {
    id: 'photography-videography',
    title: 'Photography and Videography',
    description:
      'Optional professional photography and videography coverage to preserve your surprise reveal and candid moments.',
    imageSrc: '/images/anniversary-table.jpg',
    imageAlt: 'Photography and videography celebration coverage',
    iconName: 'Camera',
    badge: 'Extra Charges',
  },
];
