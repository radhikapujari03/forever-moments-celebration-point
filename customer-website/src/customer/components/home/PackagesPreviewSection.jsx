import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import { fetchAddOns, fetchPackages } from '../../../services/publicService';
import { useLanguage } from '../../../hooks/useLanguage';
import { formatCurrency } from '../../../utils/format';
import { mapApiPackage } from '../../../utils/packageDisplay';
import { Alert } from '../../../components/Alert';
import { Button } from '../../../components/Button';
import { PackageCard } from '../PackageCard';
import { SectionHeading } from '../SectionHeading';

export function PackagesPreviewSection({ onBookNow }) {
  const { tr } = useLanguage();
  const [packages, setPackages] = useState([]);
  const [addOns, setAddOns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [pkgResponse, addOnResponse] = await Promise.all([
        fetchPackages(),
        fetchAddOns().catch(() => null),
      ]);
      const pkgItems = pkgResponse?.data?.items || [];
      setPackages(pkgItems.map(mapApiPackage));
      const addOnItems = addOnResponse?.data?.items || [];
      setAddOns(
        addOnItems.map((addOn) => ({
          id: addOn.key || addOn._id,
          name: addOn.name,
          priceLabel:
            addOn.pricingType === 'quote'
              ? tr('Extra charges', 'अतिरिक्त शुल्क')
              : formatCurrency(addOn.price),
        }))
      );
    } catch (requestError) {
      setError(
        requestError?.message ||
          'Unable to load celebration packages from the server right now.'
      );
    } finally {
      setLoading(false);
    }
  }, [tr]);

  useEffect(() => {
    queueMicrotask(() => {
      loadCatalog();
    });
  }, [loadCatalog]);

  return (
    <section id="packages" className="scroll-mt-24 bg-charcoal/40 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={tr('Curated Celebrations', 'खास सेलिब्रेशन्स')}
          title={tr('Celebration Packages', 'सेलिब्रेशन पॅकेजेस')}
          subtitle={tr(
            'Live package rates and inclusions served directly from Forever Moments Celebration Point.',
            'फॉरेव्हर मोमेंट्स सेलिब्रेशन पॉईंटचे थेट पॅकेज दर आणि समावेश.'
          )}
        />

        {loading ? (
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {[1, 2, 3].map((slot) => (
              <div
                key={slot}
                className="h-[420px] animate-pulse rounded-3xl border border-charcoal-border bg-charcoal/70 p-6"
              />
            ))}
          </div>
        ) : error ? (
          <div className="mx-auto mt-10 max-w-xl space-y-4 text-center">
            <Alert variant="error">{error}</Alert>
            <Button onClick={loadCatalog} variant="secondary" size="sm">
              <RefreshCw className="h-4 w-4" />
              {tr('Retry Loading Packages', 'पॅकेजेस पुन्हा लोड करा')}
            </Button>
          </div>
        ) : packages.length === 0 ? (
          <div className="mx-auto mt-10 max-w-xl rounded-3xl border border-charcoal-border bg-charcoal/70 p-8 text-center">
            <p className="text-sm text-muted-text">
              {tr(
                'No active celebration packages are published yet. Please check back shortly or reach out via our Contact page.',
                'सध्या कोणतेही सक्रिय सेलिब्रेशन पॅकेज उपलब्ध नाहीत. कृपया थोड्या वेळाने तपासा किंवा संपर्क करा.'
              )}
            </p>
            <Button to="/contact" variant="outline" size="sm" className="mt-4">
              {tr('Contact Venue', 'संपर्क करा')}
            </Button>
          </div>
        ) : (
          <div className="mt-12 grid items-stretch gap-6 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {packages.map((pkg, idx) => (
              <div
                key={pkg.id}
                className={
                  idx === 2 && packages.length === 3
                    ? 'md:col-span-2 md:mx-auto md:w-full md:max-w-md lg:col-span-1 lg:max-w-none'
                    : ''
                }
              >
                <PackageCard
                  pkg={{
                    ...pkg,
                    priceSuffix:
                      pkg.variants?.length > 0 || /standard/i.test(pkg.name)
                        ? tr('onwards', 'पासून')
                        : undefined,
                  }}
                  onBookNow={onBookNow}
                  viewDetailsTo={`/packages#${pkg.id}`}
                />
              </div>
            ))}
          </div>
        )}

        {addOns.length > 0 && (
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 rounded-2xl border border-charcoal-border bg-charcoal/80 px-6 py-4 text-center text-xs text-muted-text sm:text-sm">
            <span className="inline-flex items-center gap-2 text-champagne-light">
              <Sparkles className="h-4 w-4 text-champagne" />
              {tr('Optional Add-ons:', 'पर्यायी अ‍ॅड-ऑन्स:')}
            </span>
            {addOns.map((addon, index) => (
              <span key={addon.id} className="inline-flex items-center gap-2">
                {index > 0 && <span className="hidden text-charcoal-border sm:inline mr-4">|</span>}
                <span>
                  <strong className="font-medium text-white">{addon.name}:</strong>{' '}
                  {addon.priceLabel}
                </span>
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default PackagesPreviewSection;
