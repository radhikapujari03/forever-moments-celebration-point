import {
  Camera,
  Film,
  Info,
  Lightbulb,
  Lock,
  Music,
  PartyPopper,
  Sparkles,
  Tag,
  Wind,
} from 'lucide-react';
import { FACILITIES_LIST } from '../data/facilitiesData';
import { usePageMeta } from '../hooks/usePageMeta';
import { Button, FacilityCard, SectionHeading } from '../components';

const ICON_MAP = {
  Wind,
  Lock,
  PartyPopper,
  Film,
  Sparkles,
  Lightbulb,
  Music,
  Tag,
  Camera,
};

export function FacilitiesPage({ onBookNow }) {
  usePageMeta({
    title: 'Venue Facilities | Forever Moments Celebration Point',
    description:
      'Explore our air-conditioned hall, private venue space, floor balloon decoration, mini theatre, selfie mirror, ambient lights, music system, LED tags, and photography options.',
  });

  return (
    <div className="py-14 sm:py-20">
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Venue Amenities"
          title="Our Celebration Facilities"
          subtitle="Explore the private comfort, decorative styling, and entertainment features available at Forever Moments Celebration Point."
        />

        {/* Package Availability Disclaimer */}
        <div className="mx-auto mt-8 flex max-w-3xl items-start gap-3 rounded-2xl border border-champagne/30 bg-charcoal/80 px-5 py-4 text-xs leading-relaxed text-muted-text sm:text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
          <span>
            Facility availability depends on your selected package tier (Standard, Premium, or
            Platinum). Optional services such as{' '}
            <strong className="font-medium text-white">Photography and Videography</strong>{' '}
            carry extra charges. Please review our{' '}
            <strong className="font-medium text-champagne">Packages</strong> page for exact
            per-package inclusions.
          </span>
        </div>

        {/* 9 Facility Cards */}
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {FACILITIES_LIST.map((facility) => {
            const IconComponent = ICON_MAP[facility.iconName] || Sparkles;
            return (
              <FacilityCard
                key={facility.id}
                title={facility.title}
                description={facility.description}
                imageSrc={facility.imageSrc}
                imageAlt={facility.imageAlt}
                badge={facility.badge}
                icon={IconComponent}
              />
            );
          })}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto mt-16 max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-6 rounded-3xl border border-champagne/35 bg-charcoal/80 p-8 text-center sm:flex-row sm:text-left">
          <div>
            <h3 className="font-display text-2xl font-semibold text-white">
              Compare Package Inclusions &amp; Pricing
            </h3>
            <p className="mt-1 text-sm text-muted-text">
              View exact inclusions for Standard, Premium, and Platinum packages or send an enquiry.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Button to="/packages" variant="secondary">
              View Packages
            </Button>
            <Button onClick={() => onBookNow?.()} variant="primary">
              Book Now
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

export default FacilitiesPage;
