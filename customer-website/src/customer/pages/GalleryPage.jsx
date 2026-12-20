import { useCallback, useEffect, useMemo, useState } from 'react';
import { Expand, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAppContext } from '../../hooks/useAppContext';
import { usePageMeta } from '../../hooks/usePageMeta';
import { fetchGallery, resolveBackendAssetUrl } from '../../services/publicService';
import { Alert, Button, LightboxModal, SectionHeading } from '../components';

export function GalleryPage({ onBookNow }) {
  usePageMeta({
    title: 'Celebration Gallery | Forever Moments Celebration Point',
    description:
      'Browse celebration decorations, balloon setups, private mini theatre, and surprise venue photography at Forever Moments Celebration Point.',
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
          src: resolveBackendAssetUrl(item.imageUrl),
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
          eyebrow="Gallery"
          title="Gallery Temporarily Hidden"
          subtitle="Our celebration gallery is currently hidden while we refresh our venue showcase."
        />
        <div className="mt-8 flex justify-center gap-3">
          <Button to="/packages" variant="primary">
            Explore Packages
          </Button>
          <Button to="/" variant="secondary">
            Back to Home
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="py-14 sm:py-20">
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Forever Moments Visual Showcase"
          title="Celebration Gallery"
          subtitle="Explore the atmosphere, decorations, private mini theatre, and surprise setups crafted for unforgettable milestones."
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
                  {category}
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
              Retry Loading Gallery
            </Button>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="mx-auto mt-12 max-w-xl rounded-3xl border border-charcoal-border bg-charcoal/70 p-8 text-center text-sm text-muted-text">
            {items.length === 0
              ? 'No gallery photographs are published yet. Please check back soon.'
              : 'No gallery photographs match this category.'}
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
                <div className={`relative w-full overflow-hidden ${item.aspectClass}`}>
                  <img
                    src={item.src}
                    alt={item.alt}
                    loading="lazy"
                    decoding="async"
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
              Ready to Create Your Own Celebration Moment?
            </h3>
            <p className="mt-1 text-sm text-muted-text">
              Explore our packages or check open slots to reserve your date.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Button onClick={() => onBookNow?.()} variant="primary">
              Book Your Celebration
            </Button>
            <Button to="/packages" variant="secondary">
              View Packages
            </Button>
          </div>
        </div>
      </section>

      <LightboxModal
        items={filteredItems}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={setLightboxIndex}
      />
    </div>
  );
}

export default GalleryPage;
