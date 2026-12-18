import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, CloudFog, Sparkles } from 'lucide-react';
import { ADD_ON_SERVICES, PACKAGES } from '../data/packages';
import { usePageMeta } from '../hooks/usePageMeta';
import { fetchAddOns, fetchPackages } from '../services/bookingService';
import { formatCurrency } from '../utils/format';
import { mapApiPackage } from '../utils/packageDisplay';
import { Button, PackageCard, SectionHeading } from '../components';

const ADDON_ICONS = {
  'fog-entry': CloudFog,
  'photography-videography': Camera,
};

function mapApiAddOn(addOn) {
  return {
    id: addOn.key || addOn._id,
    name: addOn.name,
    price: addOn.price,
    priceLabel:
      addOn.pricingType === 'quote'
        ? 'Additional charges'
        : formatCurrency(addOn.price),
    note:
      addOn.description ||
      (addOn.includedPackageNames?.length
        ? `Included in ${addOn.includedPackageNames.join(', ')}.`
        : 'Optional enhancement available upon booking.'),
  };
}

export function PackagesPage() {
  usePageMeta({
    title: 'Celebration Packages | Forever Moments Celebration Point',
    description:
      'Explore Standard (₹1,999 onwards), Premium (₹2,999), and Platinum (₹4,999) private celebration packages plus Fog Entry and Photography add-ons.',
  });

  const navigate = useNavigate();
  const [displayPackages, setDisplayPackages] = useState(PACKAGES);
  const [displayAddOns, setDisplayAddOns] = useState(ADD_ON_SERVICES);

  // Prices, variants and add-ons are served from the database. Static data is
  // only a graceful fallback while the API is unreachable.
  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchPackages(), fetchAddOns().catch(() => null)])
      .then(([pkgResponse, addOnResponse]) => {
        if (cancelled) return;
        const pkgItems = pkgResponse?.data?.items || [];
        if (pkgItems.length > 0) {
          setDisplayPackages(pkgItems.map(mapApiPackage));
        }
        const addOnItems = addOnResponse?.data?.items || [];
        if (addOnItems.length > 0) {
          setDisplayAddOns(addOnItems.map(mapApiAddOn));
        }
      })
      .catch(() => {
        // Keep the static catalogue; the booking page still validates live.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleBookNow = ({ packageId, variantId } = {}) => {
    const params = new URLSearchParams();
    if (packageId) params.set('package', packageId);
    if (variantId) params.set('variant', variantId);
    const query = params.toString();
    navigate(`/book${query ? `?${query}` : ''}`);
  };

  return (
    <div className="py-14 sm:py-20">
      {/* Header */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Forever Moments Celebration Point"
          title="Celebration Packages"
          subtitle="Choose the ideal private celebration package for couples, intimate gatherings, or group surprises. All prices and inclusions are transparently listed below."
        />

        {/* Package Cards */}
        <div className="mt-14 grid items-stretch gap-7 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {displayPackages.map((pkg, idx) => (
            <div
              key={pkg.id}
              id={pkg.id}
              className={`scroll-mt-24 ${pkg.featured ? 'lg:-translate-y-2' : ''} ${
                idx === 2
                  ? 'md:col-span-2 md:mx-auto md:w-full md:max-w-md lg:col-span-1 lg:max-w-none'
                  : ''
              }`}
            >
              <PackageCard
                pkg={pkg}
                onBookNow={handleBookNow}
                showViewDetails={false}
                showVariantBreakdown={true}
                bookButtonLabel="Book Now"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Additional Services */}
      <section className="mx-auto mt-20 max-w-5xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Enhance Your Entry & Memories"
          title="Additional Services"
          subtitle="Customize your celebration further with optional enhancements available upon booking."
        />

        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          {displayAddOns.map((addon) => {
            const Icon = ADDON_ICONS[addon.id] || Sparkles;
            return (
              <div
                key={addon.id}
                className="flex flex-col justify-between rounded-2xl border border-charcoal-border bg-charcoal p-6 shadow-xl shadow-black/30 transition-colors hover:border-champagne/40"
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-champagne/30 bg-champagne/10 text-champagne">
                        <Icon className="h-5 w-5" />
                      </span>
                      <h3 className="font-display text-2xl font-semibold text-white">
                        {addon.name}
                      </h3>
                    </div>
                    <span className="shrink-0 rounded-full border border-champagne/40 bg-champagne/15 px-3.5 py-1 text-xs font-semibold text-champagne-light">
                      {addon.priceLabel}
                    </span>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-muted-text">
                    {addon.note}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom Booking Callout */}
      <section className="mx-auto mt-16 max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-6 rounded-3xl border border-champagne/35 bg-charcoal/80 p-8 text-center sm:flex-row sm:text-left">
          <div>
            <h3 className="font-display text-2xl font-semibold text-white">
              Ready to Reserve Your Celebration?
            </h3>
            <p className="mt-1 text-sm text-muted-text">
              Pick a package, choose a live date and time slot, and reserve your
              celebration in a few guided steps.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Button onClick={() => navigate('/book')} variant="primary" size="md">
              Book Now
            </Button>
            <Button to="/" variant="secondary" size="md">
              Back to Home
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

export default PackagesPage;
