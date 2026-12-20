import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import { Expand, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAppContext } from '../../hooks/useAppContext';
import { useLanguage } from '../../hooks/useLanguage';
import { usePageMeta } from '../../hooks/usePageMeta';
import { fetchGallery, resolveBackendAssetUrl } from '../../services/publicService';
import { Alert, Button, SectionHeading } from '../components';

const LightboxModal = lazy(() => import('../components/LightboxModal'));

export function GalleryPage({ onBookNow }) {
  const { tr } = useLanguage();

  usePageMeta({
    title: tr(
      'Celebration Gallery | Forever Moments Celebration Point',
      'सेलिब्रेशन गॅलरी | फॉरेव्हर मोमेंट्स सेलिब्रेशन पॉईंट'
    ),
    description: tr(
      'Browse celebration decorations, balloon setups, private mini theatre, and surprise venue photography at Forever Moments Celebration Point.',
      'सजावट, बलून सेटअप्स, मिनी थिएटर आणि सरप्राइज हॉलचे फोटो पहा.'
    ),
  });

  const { siteSettings } = useAppContext();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadGallery = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetchGallery({ limit: 100 });
      const raw = response?.data?.items || [];
      setItems(
        raw.map((item, idx) => ({
          id: item._id,
          src: resolveBackendAssetUrl(item.imageUrl, { width: 900 }),
          alt: item.description || item.title,
          title: item.title,
          category: item.category,
          aspectClass:
            idx % 3 === 0
              ? 'aspect-[4/5]'
              : idx % 3 === 1
                ? 'aspect-[4/3]'
                : 'aspect-square',
        }))
      );
    } catch (requestError) {
      setError(
        requestError?.message ||
          'Unable to load celebration gallery from the server right now.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (siteSettings?.showGallery === false) return;
    queueMicrotask(() => {
      loadGallery();
    });
  }, [loadGallery, siteSettings?.showGallery]);

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(items.map((item) => item.category).filter(Boolean))
    ).sort();
    return ['All', ...unique];
  }, [items]);

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'All') return items;
    return items.filter((item) => item.category === selectedCategory);
  }, [selectedCategory, items]);

  if (siteSettings?.showGallery === false) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <SectionHeading
          eyebrow={tr('Gallery', 'गॅलरी')}
          title={tr('Gallery Temporarily Hidden', 'गॅलरी तात्पुरती लपवली आहे')}
          subtitle={tr(
            'Our celebration gallery is currently hidden while we refresh our venue showcase.',
            'नवीन फोटो अपडेट करत असल्याने गॅलरी तात्पुरती बंद आहे.'
          )}
        />
        <div className="mt-8 flex justify-center gap-3">
          <Button to="/packages" variant="primary">
            {tr('Explore Packages', 'पॅकेजेस पहा')}
          </Button>
          <Button to="/" variant="secondary">
            {tr('Back to Home', 'मुख्यपृष्ठावर जा')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="py-14 sm:py-20">
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={tr('Forever Moments Visual Showcase', 'फॉरेव्हर मोमेंट्स फोटो गॅलरी')}
          title={tr('Celebration Gallery', 'सेलिब्रेशन गॅलरी')}
          subtitle={tr(
            'Explore the atmosphere, decorations, private mini theatre, and surprise setups crafted for unforgettable milestones.',
            'आमची सजावट, रोमँटिक लाइटिंग, खाजगी मिनी थिएटर आणि सरप्राइज सेटअप्स पहा.'
          )}
        />

        {categories.length > 1 && (
          <div
            className="mt-10 flex flex-wrap items-center justify-center gap-2.5"
            role="tablist"
            aria-label="Gallery categories"
          >
            {categories.map((category) => {
              const isActive = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setSelectedCategory(category);
                    setLightboxIndex(null);
                  }}
                  className={`min-h-[40px] cursor-pointer rounded-full border px-4 py-2 text-xs font-medium transition-all duration-200 sm:text-sm ${
                    isActive
                      ? 'border-champagne bg-champagne text-deep-black shadow-lg shadow-champagne/15'
                      : 'border-charcoal-border bg-charcoal text-muted-text hover:border-champagne/45 hover:text-white'
                  }`}
                >
                  {category === 'All' ? tr('All', 'सर्व') : category}
                </button>
              );
            })}
          </div>
        )}

        {loading ? (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((slot) => (
              <div
                key={slot}
                className="aspect-[4/3] animate-pulse rounded-2xl border border-charcoal-border bg-charcoal/70"
              />
            ))}
          </div>
        ) : error ? (
          <div className="mx-auto mt-12 max-w-xl space-y-4 text-center">
            <Alert variant="error">{error}</Alert>
            <Button onClick={loadGallery} variant="secondary" size="sm">
              <RefreshCw className="h-4 w-4" />
              {tr('Retry Loading Gallery', 'गॅलरी पुन्हा लोड करा')}
            </Button>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="mx-auto mt-12 max-w-xl rounded-3xl border border-charcoal-border bg-charcoal/70 p-8 text-center text-sm text-muted-text">
            {items.length === 0
              ? tr(
                  'No gallery photographs are published yet. Please check back soon.',
                  'अद्याप गॅलरी फोटो प्रसिद्ध केलेले नाहीत. कृपया लवकरच पुन्हा तपासा.'
                )
              : tr(
                  'No gallery photographs match this category.',
                  'या श्रेणीत कोणतेही फोटो उपलब्ध नाहीत.'
                )}
          </div>
        ) : (
          <div className="mt-12 columns-1 gap-5 space-y-5 sm:columns-2 lg:columns-3">
            {filteredItems.map((item, idx) => (
              <motion.figure
                key={item.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                onClick={() => setLightboxIndex(idx)}
                role="button"
                tabIndex={0}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    setLightboxIndex(idx);
                  }
                }}
                aria-label={`Open ${item.title} in full-screen gallery view`}
                className="group relative break-inside-avoid cursor-pointer overflow-hidden rounded-2xl border border-charcoal-border bg-charcoal shadow-xl shadow-black/30 transition-colors hover:border-champagne/55"
              >
                <div className={`theme-photo-overlay relative w-full overflow-hidden ${item.aspectClass}`}>
                  <img
                    src={item.src}
                    alt={item.alt}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      if (!e.currentTarget.dataset.fallback) {
                        e.currentTarget.dataset.fallback = '1';
                        e.currentTarget.src = '/images/experience-venue.jpg';
                      }
                    }}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-deep-black/90 via-deep-black/15 to-transparent" />
                  <span className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-deep-black/75 text-white opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                    <Expand className="h-4 w-4 text-champagne" />
                  </span>
                </div>

                <figcaption className="p-4">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-champagne">
                    {item.category}
                  </span>
                  <h3 className="mt-1 font-display text-lg font-medium text-white">
                    {item.title}
                  </h3>
                </figcaption>
              </motion.figure>
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto mt-16 max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-6 rounded-3xl border border-champagne/35 bg-charcoal/80 p-8 text-center sm:flex-row sm:text-left">
          <div>
            <h3 className="font-display text-2xl font-semibold text-white">
              {tr('Ready to Create Your Own Celebration Moment?', 'तुमचा खास सेलिब्रेशन क्षण घडवण्यास तयार आहात?')}
            </h3>
            <p className="mt-1 text-sm text-muted-text">
              {tr(
                'Explore our packages or check open slots to reserve your date.',
                'आमची पॅकेजेस पहा किंवा उपलब्ध वेळ स्लॉट तपासा.'
              )}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Button onClick={() => onBookNow?.()} variant="primary">
              {tr('Book Your Celebration', 'सेलिब्रेशन बुक करा')}
            </Button>
            <Button to="/packages" variant="secondary">
              {tr('View Packages', 'पॅकेजेस पहा')}
            </Button>
          </div>
        </div>
      </section>

      {lightboxIndex !== null && (
        <Suspense fallback={null}>
          <LightboxModal
            items={filteredItems}
            activeIndex={lightboxIndex}
            onClose={() => setLightboxIndex(null)}
            onNavigate={setLightboxIndex}
          />
        </Suspense>
      )}
    </div>
  );
}

export default GalleryPage;
