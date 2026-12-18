import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { ADD_ON_SERVICES, PACKAGES } from '../../data/packages';
import { fetchAddOns, fetchPackages } from '../../services/bookingService';
import { formatCurrency } from '../../utils/format';
import { mapApiPackage } from '../../utils/packageDisplay';
import { PackageCard } from '../PackageCard';
import { SectionHeading } from '../SectionHeading';

export function PackagesPreviewSection({ onBookNow }) {
  const [displayPackages, setDisplayPackages] = useState(PACKAGES);
  const [displayAddOns, setDisplayAddOns] = useState(ADD_ON_SERVICES);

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
          setDisplayAddOns(
            addOnItems.map((addOn) => ({
              id: addOn.key || addOn._id,
              name: addOn.name,
              priceLabel:
                addOn.pricingType === 'quote'
                  ? 'Available at additional charges'
                  : formatCurrency(addOn.price),
            }))
          );
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section id="packages" className="scroll-mt-24 bg-charcoal/40 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Curated Celebrations"
          title="Celebration Packages"
          subtitle="Thoughtfully designed private celebration tiers for couples, close friends, and group surprises."
        />

        <div className="mt-12 grid items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
          {displayPackages.map((pkg, idx) => (
            <div
              key={pkg.id}
              className={
                idx === 2
                  ? 'md:col-span-2 md:mx-auto md:w-full md:max-w-md lg:col-span-1 lg:max-w-none'
                  : ''
              }
            >
              <PackageCard
                pkg={{
                  ...pkg,
                  priceSuffix:
                    pkg.variants?.length > 0 || /standard/i.test(pkg.name)
                      ? 'onwards'
                      : undefined,
                }}
                onBookNow={onBookNow}
                viewDetailsTo={`/packages#${pkg.id}`}
              />
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 rounded-2xl border border-charcoal-border bg-charcoal/80 px-6 py-4 text-center text-xs text-muted-text sm:text-sm">
          <span className="inline-flex items-center gap-2 text-champagne-light">
            <Sparkles className="h-4 w-4 text-champagne" />
            Optional Add-ons:
          </span>
          {displayAddOns.map((addon, index) => (
            <span key={addon.id} className="inline-flex items-center gap-2">
              {index > 0 && <span className="hidden text-charcoal-border sm:inline mr-4">|</span>}
              <span>
                <strong className="font-medium text-white">{addon.name}:</strong>{' '}
                {addon.priceLabel}
              </span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

export default PackagesPreviewSection;
