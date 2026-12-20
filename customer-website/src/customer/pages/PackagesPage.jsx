import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, CloudFog, RefreshCw, Sparkles } from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import { usePageMeta } from '../../hooks/usePageMeta';
import { fetchAddOns, fetchPackages } from '../../services/publicService';
import { formatCurrency } from '../../utils/format';
import { mapApiPackage } from '../../utils/packageDisplay';
import { Alert, Button, PackageCard, SectionHeading } from '../components';

const ADDON_ICONS = {
  'fog-entry': CloudFog,
  'photography-videography': Camera,
};

function mapApiAddOn(addOn, tr) {
  return {
    id: addOn.key || addOn._id,
    name: addOn.name,
    price: addOn.price,
    priceLabel:
      addOn.pricingType === 'quote'
        ? tr('Extra charges', 'अतिरिक्त शुल्क')
        : formatCurrency(addOn.price),
    note:
      addOn.description ||
      (addOn.includedPackageNames?.length
        ? tr(
            `Included in ${addOn.includedPackageNames.join(', ')}.`,
            `${addOn.includedPackageNames.join(', ')} मध्ये समाविष्ट.`
          )
        : tr(
            'Optional enhancement available upon booking.',
            'बुकिंगदरम्यान निवडण्यासाठी पर्यायी सेवा.'
          )),
  };
}

export function PackagesPage() {
  const { tr } = useLanguage();

  usePageMeta({
    title: tr(
      'Celebration Packages | Forever Moments Celebration Point',
      'सेलिब्रेशन पॅकेजेस | फॉरेव्हर मोमेंट्स सेलिब्रेशन पॉईंट'
    ),
    description: tr(
      'Explore live Standard, Premium, and Platinum celebration packages, inclusions, and optional add-ons from Forever Moments Celebration Point.',
      'स्टँडर्ड, प्रीमियम आणि प्लॅटिनम सेलिब्रेशन पॅकेजेस व अतिरिक्त सेवा पहा.'
    ),
  });

  const navigate = useNavigate();
  const [packages, setPackages] = useState([]);
  const [addOns, setAddOns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPackages = useCallback(async () => {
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
      setAddOns(addOnItems.map((item) => mapApiAddOn(item, tr)));
    } catch (requestError) {
      setError(
        requestError?.message ||
          tr(
            'Unable to load packages from the server right now.',
            'सध्या सर्व्हरवरून पॅकेजेस लोड होऊ शकली नाहीत.'
          )
      );
    } finally {
      setLoading(false);
    }
  }, [tr]);

  useEffect(() => {
    queueMicrotask(() => {
      loadPackages();
    });
  }, [loadPackages]);

  const handleBookNow = ({ packageId, variantId } = {}) => {
    const params = new URLSearchParams();
    if (packageId) params.set('package', packageId);
    if (variantId) params.set('variant', variantId);
    const query = params.toString();
    navigate(`/book${query ? `?${query}` : ''}`);
  };

  return (
    <div className="py-14 sm:py-20">
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={tr('Forever Moments Celebration Point', 'फॉरेव्हर मोमेंट्स सेलिब्रेशन पॉईंट')}
          title={tr('Celebration Packages', 'सेलिब्रेशन पॅकेजेस')}
          subtitle={tr(
            'Live pricing and inclusions fetched from our celebration catalog. Choose your package and proceed directly to slot selection.',
            'आमच्या कॅटलॉगवरून थेट दर आणि सुविधा पहा. पॅकेज निवडा आणि वेळ स्लॉट बुक करा.'
          )}
        />

        {loading ? (
          <div className="mt-14 grid gap-7 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {[1, 2, 3].map((slot) => (
              <div
                key={slot}
                className="h-[460px] animate-pulse rounded-3xl border border-charcoal-border bg-charcoal/70"
              />
            ))}
          </div>
        ) : error ? (
          <div className="mx-auto mt-12 max-w-xl space-y-4 text-center">
            <Alert variant="error">{error}</Alert>
            <Button onClick={loadPackages} variant="secondary" size="sm">
              <RefreshCw className="h-4 w-4" />
              {tr('Retry Loading Packages', 'पॅकेजेस पुन्हा लोड करा')}
            </Button>
          </div>
        ) : packages.length === 0 ? (
          <div className="mx-auto mt-12 max-w-xl rounded-3xl border border-charcoal-border bg-charcoal/70 p-8 text-center text-sm text-muted-text">
            {tr(
              'No active celebration packages are available right now. Please contact our team for custom arrangements.',
              'सध्या कोणतेही सक्रिय पॅकेजेस उपलब्ध नाहीत. विशेष व्यवस्थेसाठी आमच्याशी संपर्क साधा.'
            )}
          </div>
        ) : (
          <div className="mt-14 grid items-stretch gap-7 md:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {packages.map((pkg, idx) => (
              <div
                key={pkg.id}
                id={pkg.id}
                className={`scroll-mt-24 ${pkg.featured ? 'lg:-translate-y-2' : ''} ${
                  idx === 2 && packages.length === 3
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
        )}
      </section>

      {addOns.length > 0 && (
        <section className="mx-auto mt-20 max-w-5xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow={tr('Enhance Your Entry & Memories', 'तुमचा सोहळा अधिक खास करा')}
            title={tr('Additional Services', 'अतिरिक्त सेवा')}
            subtitle={tr(
              'Customize your celebration further with optional enhancements selected during booking.',
              'बुकिंगदरम्यान अतिरिक्त सेवा निवडून तुमचे सेलिब्रेशन अधिक आकर्षक बनवा.'
            )}
          />

          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            {addOns.map((addon) => {
              const Icon = ADDON_ICONS[addon.id] || Sparkles;
              return (
                <div
                  key={addon.id}
                  className="flex flex-col justify-between rounded-3xl border border-champagne/35 bg-charcoal p-6 sm:p-7"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-champagne/35 bg-deep-black text-champagne">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="rounded-full border border-champagne/40 bg-deep-black px-3.5 py-1 text-xs font-semibold text-champagne">
                        {addon.priceLabel}
                      </span>
                    </div>
                    <h3 className="mt-5 font-display text-2xl font-semibold text-white">
                      {addon.name}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-text">
                      {addon.note}
                    </p>
                  </div>

                  <div className="mt-6">
                    <Button
                      onClick={() => handleBookNow()}
                      variant="outline"
                      size="sm"
                    >
                      {tr('Book With Add-on', 'अ‍ॅड-ऑनसह बुक करा')}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

export default PackagesPage;
