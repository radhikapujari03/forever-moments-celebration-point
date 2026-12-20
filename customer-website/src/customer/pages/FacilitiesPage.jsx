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
import { useLanguage } from '../../hooks/useLanguage';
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
  const { tr } = useLanguage();

  usePageMeta({
    title: tr(
      'Venue Facilities | Forever Moments Celebration Point',
      'हॉल सुविधा | फॉरेव्हर मोमेंट्स सेलिब्रेशन पॉईंट'
    ),
    description: tr(
      'Explore our air-conditioned hall, private venue space, floor balloon decoration, mini theatre, selfie mirror, ambient lights, music system, LED tags, and optional add-ons.',
      'एसी हॉल, खाजगी जागा, बलून सजावट, मिनी थिएटर, सेल्फी मिरर आणि एलईडी टॅग्स पहा.'
    ),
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
          eyebrow={tr('Venue Amenities', 'हॉलमधील सोयीसुविधा')}
          title={tr('Our Celebration Facilities', 'आमच्या सेलिब्रेशन सुविधा')}
          subtitle={tr(
            'Explore the private comfort, decorative styling, and entertainment features available at Forever Moments Celebration Point.',
            'फॉरेव्हर मोमेंट्स सेलिब्रेशन पॉईंटमधील खाजगी आराम, सजावट आणि मनोरंजन सुविधा पहा.'
          )}
        />

        <div className="mx-auto mt-8 flex max-w-3xl items-start gap-3 rounded-2xl border border-champagne/30 bg-charcoal/80 px-5 py-4 text-xs leading-relaxed text-muted-text sm:text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
          <span>
            {tr(
              'Facility availability depends on your selected celebration package.',
              'सुविधांची उपलब्धता तुम्ही निवडलेल्या पॅकेजवर अवलंबून असते.'
            )}
            {addOns.length > 0 && (
              <>
                {' '}
                {tr('Optional enhancements:', 'पर्यायी सेवा:')}{' '}
                {addOns.map((item, idx) => (
                  <span key={item._id || item.key}>
                    {idx > 0 ? ', ' : ''}
                    <strong className="font-medium text-white">{item.name}</strong> (
                    {item.pricingType === 'quote'
                      ? tr('extra charges', 'अतिरिक्त शुल्क')
                      : formatCurrency(item.price)}
                    )
                  </span>
                ))}
                .
              </>
            )}{' '}
            {tr('Review our', 'अधिक माहितीसाठी')}{' '}
            <strong className="font-medium text-champagne">{tr('Packages', 'पॅकेजेस')}</strong>{' '}
            {tr('page for exact inclusions.', 'पान पहा.')}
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
              {tr('Retry Loading Facilities', 'सुविधा पुन्हा लोड करा')}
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
              {tr('Compare Package Inclusions & Pricing', 'पॅकेजमधील सुविधा आणि दर तुलना करा')}
            </h3>
            <p className="mt-1 text-sm text-muted-text">
              {tr(
                'View exact inclusions for each package tier or check live date availability.',
                'प्रत्येक पॅकेजमधील सुविधा पहा किंवा थेट तारीख उपलब्धता तपासा.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Button to="/packages" variant="secondary">
              {tr('View Packages', 'पॅकेजेस पहा')}
            </Button>
            <Button to="/availability" variant="outline">
              {tr('Check Availability', 'उपलब्धता तपासा')}
            </Button>
            <Button onClick={() => onBookNow?.()} variant="primary">
              {tr('Book Now', 'आत्ता बुक करा')}
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

export default FacilitiesPage;
