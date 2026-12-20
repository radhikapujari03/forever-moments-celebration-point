import { useCallback, useEffect, useState } from 'react';
import {
  Camera,
  Film,
  Info,
  Lightbulb,
  Lock,
  Music,
  PartyPopper,
  RefreshCw,
  Sparkles,
  Tag,
  Wind,
} from 'lucide-react';
import { usePageMeta } from '../../hooks/usePageMeta';
import { fetchFacilities } from '../../services/publicService';
import { formatCurrency } from '../../utils/format';
import { Alert, Button, FacilityCard, SectionHeading } from '../components';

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
      'Explore our air-conditioned hall, private venue space, floor balloon decoration, mini theatre, selfie mirror, ambient lights, music system, LED tags, and optional add-ons.',
  });

  const [facilities, setFacilities] = useState([]);
  const [addOns, setAddOns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadFacilities = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchFacilities();
      setFacilities(res?.data?.facilities || []);
      setAddOns(res?.data?.addOns || []);
    } catch (requestError) {
      setError(
        requestError?.message ||
          'Unable to load venue facilities from the server right now.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      loadFacilities();
    });
  }, [loadFacilities]);

  return (
    <div className="py-14 sm:py-20">
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Venue Amenities"
          title="Our Celebration Facilities"
          subtitle="Explore the private comfort, decorative styling, and entertainment features available at Forever Moments Celebration Point."
        />

        <div className="mx-auto mt-8 flex max-w-3xl items-start gap-3 rounded-2xl border border-champagne/30 bg-charcoal/80 px-5 py-4 text-xs leading-relaxed text-muted-text sm:text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
          <span>
            Facility availability depends on your selected celebration package.
            {addOns.length > 0 && (
              <>
                {' '}
                Optional enhancements:{' '}
                {addOns.map((item, idx) => (
                  <span key={item._id || item.key}>
                    {idx > 0 ? ', ' : ''}
                    <strong className="font-medium text-white">{item.name}</strong> (
                    {item.pricingType === 'quote'
                      ? 'extra charges'
                      : formatCurrency(item.price)}
                    )
                  </span>
                ))}
                .
              </>
            )}{' '}
            Review our <strong className="font-medium text-champagne">Packages</strong> page for exact inclusions.
          </span>
        </div>

        {loading ? (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((slot) => (
              <div
                key={slot}
                className="h-72 animate-pulse rounded-2xl border border-charcoal-border bg-charcoal/70"
              />
            ))}
          </div>
        ) : error ? (
          <div className="mx-auto mt-12 max-w-xl space-y-4 text-center">
            <Alert variant="error">{error}</Alert>
            <Button onClick={loadFacilities} variant="secondary" size="sm">
              <RefreshCw className="h-4 w-4" />
              Retry Loading Facilities
            </Button>
          </div>
        ) : (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {facilities.map((facility) => {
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
        )}
      </section>

      <section className="mx-auto mt-16 max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-6 rounded-3xl border border-champagne/35 bg-charcoal/80 p-8 text-center sm:flex-row sm:text-left">
          <div>
            <h3 className="font-display text-2xl font-semibold text-white">
              Compare Package Inclusions &amp; Pricing
            </h3>
            <p className="mt-1 text-sm text-muted-text">
              View exact inclusions for each package tier or check live date availability.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Button to="/packages" variant="secondary">
              View Packages
            </Button>
            <Button to="/availability" variant="outline">
              Check Availability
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
