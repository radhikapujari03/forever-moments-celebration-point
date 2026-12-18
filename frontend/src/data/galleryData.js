/**
 * Centralized gallery configuration using local placeholder assets in public/images/.
 * Replace image files in public/images/ or update paths here to swap venue photography.
 */
export const GALLERY_CATEGORIES = [
  'All',
  'Birthday Celebrations',
  'Anniversary Decorations',
  'Couple Surprises',
  'Balloon Decorations',
  'Private Mini Theatre',
  'Group Celebrations',
];

export const GALLERY_ITEMS = [
  {
    id: 'birthday-sparkler',
    src: '/images/birthday-sparkler-cake.jpg',
    alt: 'Birthday celebration cake with festive warm glow',
    title: 'Midnight Birthday Cake Reveal',
    category: 'Birthday Celebrations',
    aspectClass: 'aspect-[4/5]',
  },
  {
    id: 'anniversary-table',
    src: '/images/anniversary-table.jpg',
    alt: 'Romantic anniversary table decoration with candles',
    title: 'Anniversary Table Styling',
    category: 'Anniversary Decorations',
    aspectClass: 'aspect-[4/3]',
  },
  {
    id: 'couple-candlelight',
    src: '/images/experience-venue.jpg',
    alt: 'Intimate couple surprise candlelit setup',
    title: 'Candlelit Couple Surprise',
    category: 'Couple Surprises',
    aspectClass: 'aspect-square',
  },
  {
    id: 'balloon-decor-pink',
    src: '/images/gallery-balloons.jpg',
    alt: 'Balloon decoration setup with festive birthday cake',
    title: 'Blush & Gold Balloon Setup',
    category: 'Balloon Decorations',
    aspectClass: 'aspect-[3/4]',
  },
  {
    id: 'mini-theatre-seating',
    src: '/images/gallery-theatre.jpg',
    alt: 'Private mini theatre dimmed cinema seating',
    title: 'Private Mini Theatre Lounge',
    category: 'Private Mini Theatre',
    aspectClass: 'aspect-[4/3]',
  },
  {
    id: 'group-movie-party',
    src: '/images/group-movie-night.jpg',
    alt: 'Group movie night and celebration snacks',
    title: 'Group Screening & Party',
    category: 'Group Celebrations',
    aspectClass: 'aspect-[4/5]',
  },
  {
    id: 'birthday-gold-party',
    src: '/images/gallery-gold-party.jpg',
    alt: 'Golden party balloons and celebration confetti',
    title: 'Golden Birthday Styling',
    category: 'Birthday Celebrations',
    aspectClass: 'aspect-[4/3]',
  },
  {
    id: 'anniversary-heart-cake',
    src: '/images/anniversary-heart-cake.jpg',
    alt: 'Heart-shaped anniversary celebration cake',
    title: 'Sweetheart Anniversary Dessert',
    category: 'Anniversary Decorations',
    aspectClass: 'aspect-[3/4]',
  },
  {
    id: 'couple-evening-glow',
    src: '/images/hero-celebration.jpg',
    alt: 'Warm glowing celebration lights for a couple surprise',
    title: 'Warm Fairy-Light Ambience',
    category: 'Couple Surprises',
    aspectClass: 'aspect-[4/3]',
  },
  {
    id: 'balloon-confetti-mix',
    src: '/images/group-confetti-balloons.jpg',
    alt: 'Colorful balloon arrangement with celebration confetti',
    title: 'Festive Balloon & Confetti Cluster',
    category: 'Balloon Decorations',
    aspectClass: 'aspect-square',
  },
  {
    id: 'mini-theatre-screen',
    src: '/images/mini-theatre-screening.jpg',
    alt: 'Private theatre screening atmosphere',
    title: 'Cinema Surprise Screening',
    category: 'Private Mini Theatre',
    aspectClass: 'aspect-[4/5]',
  },
  {
    id: 'group-hall-lounge',
    src: '/images/gallery-lounge.jpg',
    alt: 'Spacious illuminated private celebration hall for groups',
    title: 'Private AC Hall Gathering',
    category: 'Group Celebrations',
    aspectClass: 'aspect-[4/3]',
  },
];

/**
 * Optional video gallery entries.
 * Populate `videoUrl` with local MP4 paths (e.g. '/videos/tour.mp4') once available.
 */
export const GALLERY_VIDEOS = [
  {
    id: 'reel-couple-surprise',
    title: 'Romantic Couple Surprise Reveal',
    category: 'Couple Surprises',
    poster: '/images/hero-celebration.jpg',
    duration: 'Placeholder Reel',
    videoUrl: '',
  },
  {
    id: 'reel-mini-theatre',
    title: 'Private Mini Theatre & Ambient Lights',
    category: 'Private Mini Theatre',
    poster: '/images/gallery-theatre.jpg',
    duration: 'Placeholder Reel',
    videoUrl: '',
  },
  {
    id: 'reel-balloon-decor',
    title: 'Floor Balloon & LED Tag Setup',
    category: 'Balloon Decorations',
    poster: '/images/gallery-balloons.jpg',
    duration: 'Placeholder Reel',
    videoUrl: '',
  },
];
