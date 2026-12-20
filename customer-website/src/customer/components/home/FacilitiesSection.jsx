import {
  Camera,
  Film,
  Lightbulb,
  Music,
  PartyPopper,
  Tag,
  Wind,
} from 'lucide-react';
import { Button } from '../../../components/Button';
import { FacilityCard } from '../FacilityCard';
import { SectionHeading } from '../SectionHeading';

const HOMEPAGE_FACILITIES = [
  {
    id: 'ac-private-hall',
    title: 'AC private hall',
    description:
      'Climate-controlled private celebration hall ensuring complete comfort for you and your guests.',
    icon: Wind,
  },
  {
    id: 'balloon-decoration',
    title: 'Balloon decoration',
    description:
      'Coordinated floor balloon styling tailored to birthdays, anniversaries, and romantic surprises.',
    icon: PartyPopper,
  },
  {
    id: 'private-mini-theatre',
    title: 'Private mini theatre',
    description:
      'Cozy big-screen private viewing experience for custom montages, messages, and movies.',
    icon: Film,
  },
  {
    id: 'selfie-mirror',
    title: 'Selfie mirror',
    description:
      'Illuminated statement mirror crafted for effortless celebration portraits and reels.',
    icon: Camera,
  },
  {
    id: 'ambient-lighting',
    title: 'Ambient lighting',
    description:
      'Warm, colorful mood lighting designed to transform the entire room atmosphere.',
    icon: Lightbulb,
  },
  {
    id: 'music-system',
    title: 'Music system',
    description:
      'Rich sound setup so your favorite celebration playlist sets the tone for the occasion.',
    icon: Music,
  },
  {
    id: 'led-celebration-tags',
    title: 'LED celebration tags',
    description:
      'Glowing LED birthday and anniversary tags to personalize your celebration backdrop.',
    icon: Tag,
  },
];

export function FacilitiesSection() {
  return (
    <section id="facilities" className="scroll-mt-24 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Venue Highlights"
          title="Everything Ready For Your Celebration"
          subtitle="Step into a fully equipped private space crafted for comfort, entertainment, and unforgettable reveals."
        />

        <div className="mt-12 flex flex-wrap justify-center gap-6">
          {HOMEPAGE_FACILITIES.map((facility) => (
            <FacilityCard
              key={facility.id}
              title={facility.title}
              description={facility.description}
              icon={facility.icon}
              className="w-full sm:w-[calc(50%-0.75rem)] lg:w-[calc(25%-1.125rem)]"
            />
          ))}
        </div>

        <div className="mt-10 text-center">
          <Button to="/facilities" variant="outline" size="md">
            Explore All Facilities
          </Button>
        </div>
      </div>
    </section>
  );
}

export default FacilitiesSection;
