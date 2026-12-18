import heroCelebration from './images/hero-celebration.jpg';
import experienceVenue from './images/experience-venue.jpg';
import galleryBalloons from './images/gallery-balloons.jpg';
import galleryTheatre from './images/gallery-theatre.jpg';
import galleryLounge from './images/gallery-lounge.jpg';
import galleryGoldParty from './images/gallery-gold-party.jpg';

/**
 * Centralized media registry.
 * Replace the image files inside src/assets/images/ to update visuals across the site.
 */
export const MEDIA = {
  heroCelebration,
  experienceVenue,
  gallery: [
    {
      id: 'couple-candlelight',
      src: experienceVenue,
      alt: 'Intimate candlelit private celebration table setup',
      title: 'Romantic Candlelit Setup',
      category: 'Couple Surprises',
    },
    {
      id: 'balloon-celebration',
      src: galleryBalloons,
      alt: 'Festive celebration cake and party balloon arrangement',
      title: 'Birthday & Cake Styling',
      category: 'Balloon Decor',
    },
    {
      id: 'private-mini-theatre',
      src: galleryTheatre,
      alt: 'Private mini theatre seating with cozy dimmed lighting',
      title: 'Private Mini Theatre',
      category: 'Mini Theatre',
    },
    {
      id: 'ambient-lounge',
      src: galleryLounge,
      alt: 'Warmly illuminated private lounge celebration hall',
      title: 'Private AC Hall & Lights',
      category: 'Ambient Lighting',
    },
    {
      id: 'golden-party',
      src: galleryGoldParty,
      alt: 'Golden balloons and celebratory party atmosphere',
      title: 'Golden Celebration Moments',
      category: 'Special Occasions',
    },
    {
      id: 'evening-glow',
      src: heroCelebration,
      alt: 'Warm glowing celebration lights in an intimate dark hall',
      title: 'Evening Glow Ambiance',
      category: 'Private Venue',
    },
  ],
};
