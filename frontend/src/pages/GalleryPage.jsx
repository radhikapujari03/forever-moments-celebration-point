import { useEffect, useMemo, useState } from 'react';
import { Expand, Film, Play, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  GALLERY_CATEGORIES,
  GALLERY_ITEMS,
  GALLERY_VIDEOS,
} from '../data/galleryData';
import { useAppContext } from '../hooks/useAppContext';
import { usePageMeta } from '../hooks/usePageMeta';
import api from '../services/api';
import { resolveBackendAssetUrl } from '../services/adminService';
import { Button, LightboxModal, SectionHeading } from '../components';

export function GalleryPage({ onBookNow }) {
  usePageMeta({
    title: 'Celebration Gallery | Forever Moments Celebration Point',
    description:
      'Browse birthday celebrations, anniversary decorations, couple surprises, balloon setups, private mini theatre, and group celebration visuals.',
  });

  const { siteSettings } = useAppContext();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [activeVideo, setActiveVideo] = useState(null);
  const [liveItems, setLiveItems] = useState([]);

  useEffect(() => {
    let cancelled = false;
    api
      .get('/gallery', { params: { limit: 100 } })
      .then((res) => {
        if (cancelled) return;
        const items = res?.data?.items || [];
        if (items.length > 0) {
          setLiveItems(
            items.map((item, idx) => ({
              id: item._id,
              src: resolveBackendAssetUrl(item.imageUrl),
              alt: item.description || item.title,
              title: item.title,
              category: item.category,
              aspectClass:
                idx % 3 === 0 ? 'aspect-[4/5]' : idx % 3 === 1 ? 'aspect-[4/3]' : 'aspect-square',
            }))
          );
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const galleryItems = liveItems.length > 0 ? liveItems : GALLERY_ITEMS;

  const categories = useMemo(() => {
    if (liveItems.length === 0) return GALLERY_CATEGORIES;
    const unique = Array.from(new Set(liveItems.map((item) => item.category).filter(Boolean))).sort();
    return ['All', ...unique];
  }, [liveItems]);

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'All') return galleryItems;
    return galleryItems.filter((item) => item.category === selectedCategory);
  }, [selectedCategory, galleryItems]);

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
      {/* Header & Category Filters */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Forever Moments Visual Showcase"
          title="Celebration Gallery"
          subtitle="Explore the atmosphere, decorations, private mini theatre, and surprise setups crafted for unforgettable milestones."
        />

        {/* Category Filter Pills */}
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

        {/* Modern Masonry Gallery */}
        <motion.div
          key={selectedCategory}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="mt-12 columns-1 gap-6 sm:columns-2 lg:columns-3"
        >
          {filteredItems.map((item, index) => (
            <motion.figure
              key={item.id}
              whileHover={{ y: -3 }}
              transition={{ duration: 0.25 }}
              onClick={() => setLightboxIndex(index)}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  setLightboxIndex(index);
                }
              }}
              className="group mb-6 break-inside-avoid cursor-pointer overflow-hidden rounded-2xl border border-charcoal-border bg-charcoal shadow-xl shadow-black/30 transition-colors duration-300 hover:border-champagne/55"
            >
                <div className={`relative w-full overflow-hidden bg-deep-black ${item.aspectClass}`}>
                  <img
                    src={item.src}
                    alt={item.alt}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-deep-black/20 transition-opacity duration-300 group-hover:bg-deep-black/5" />

                  <span className="absolute top-3 left-3 rounded-full border border-champagne/30 bg-deep-black/80 px-3 py-1 text-[11px] font-medium text-blush backdrop-blur-sm">
                    {item.category}
                  </span>

                  <span className="absolute right-3 bottom-3 flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-deep-black/80 text-white opacity-0 backdrop-blur-sm transition-all duration-300 group-hover:opacity-100">
                    <Expand className="h-4 w-4 text-champagne" />
                  </span>
                </div>

                <figcaption className="flex items-center justify-between gap-2 px-5 py-3.5">
                  <span className="font-display text-lg font-medium text-white">
                    {item.title}
                  </span>
                  <span className="text-[11px] uppercase tracking-wider text-champagne">
                    Preview
                  </span>
                </figcaption>
              </motion.figure>
            ))}
        </motion.div>

        <p className="mt-4 text-center text-xs text-muted-text">
          Showing temporary placeholder images from{' '}
          <code className="text-champagne">public/images/</code> via{' '}
          <code className="text-champagne">src/data/galleryData.js</code> until actual venue
          photographs are added.
        </p>
      </section>

      {/* Optional Video Gallery Section */}
      <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Video Preview"
          title="Venue Atmosphere & Reels"
          subtitle="Preview short celebration setup reels. Ready to play real venue video clips as soon as MP4 assets are added."
        />

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {GALLERY_VIDEOS.map((video) => (
            <motion.div
              key={video.id}
              whileHover={{ y: -4 }}
              transition={{ duration: 0.25 }}
              onClick={() => setActiveVideo(video)}
              role="button"
              tabIndex={0}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  setActiveVideo(video);
                }
              }}
              className="group cursor-pointer overflow-hidden rounded-2xl border border-charcoal-border bg-charcoal shadow-xl shadow-black/30 transition-colors hover:border-champagne/50"
            >
              <div className="relative aspect-video w-full overflow-hidden bg-deep-black">
                <img
                  src={video.poster}
                  alt={video.title}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover opacity-80 transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 flex items-center justify-center bg-deep-black/35">
                  <span className="flex h-14 w-14 items-center justify-center rounded-full border border-champagne/60 bg-deep-black/80 text-champagne shadow-lg transition-transform duration-300 group-hover:scale-110 group-hover:bg-champagne group-hover:text-deep-black">
                    <Play className="ml-0.5 h-5 w-5" />
                  </span>
                </div>
                <span className="absolute top-3 left-3 rounded-full border border-white/15 bg-deep-black/80 px-3 py-1 text-[11px] font-medium text-blush">
                  {video.category}
                </span>
                <span className="absolute right-3 bottom-3 rounded-full bg-deep-black/80 px-2.5 py-1 text-[10px] font-medium text-muted-text">
                  {video.duration}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 px-5 py-4">
                <h3 className="font-display text-lg font-medium text-white">{video.title}</h3>
                <Film className="h-4 w-4 shrink-0 text-champagne" />
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto mt-16 max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-6 rounded-3xl border border-champagne/35 bg-charcoal/80 p-8 text-center sm:flex-row sm:text-left">
          <div>
            <h3 className="font-display text-2xl font-semibold text-white">
              Ready to Create Your Own Celebration Moment?
            </h3>
            <p className="mt-1 text-sm text-muted-text">
              Explore our packages or plan your private surprise directly with our team.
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

      {/* Full-Screen Photo Lightbox */}
      <LightboxModal
        items={filteredItems}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onNavigate={setLightboxIndex}
      />

      {/* Video Reel Modal */}
      <AnimatePresence>
        {activeVideo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveVideo(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label={activeVideo.title}
              className="w-full max-w-3xl overflow-hidden rounded-3xl border border-charcoal-border bg-charcoal shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-charcoal-border px-6 py-4">
                <div>
                  <span className="text-[11px] uppercase tracking-[0.2em] text-champagne">
                    {activeVideo.category}
                  </span>
                  <h3 className="font-display text-xl font-semibold text-white">
                    {activeVideo.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveVideo(null)}
                  aria-label="Close video preview"
                  className="cursor-pointer rounded-full border border-charcoal-border p-2 text-muted-text transition-colors hover:border-champagne hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="aspect-video w-full bg-deep-black">
                {activeVideo.videoUrl ? (
                  <video
                    src={activeVideo.videoUrl}
                    poster={activeVideo.poster}
                    controls
                    autoPlay
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="relative flex h-full w-full flex-col items-center justify-center p-6 text-center">
                    <img
                      src={activeVideo.poster}
                      alt={activeVideo.title}
                      className="absolute inset-0 h-full w-full object-cover opacity-25"
                    />
                    <div className="relative z-10 max-w-md space-y-2 rounded-2xl border border-champagne/30 bg-deep-black/85 p-6 backdrop-blur-sm">
                      <Film className="mx-auto h-8 w-8 text-champagne" />
                      <p className="font-display text-xl font-semibold text-white">
                        Venue Video Placeholder
                      </p>
                      <p className="text-xs leading-relaxed text-muted-text">
                        Add an MP4 file path to{' '}
                        <code className="text-champagne">videoUrl</code> inside{' '}
                        <code className="text-champagne">src/data/galleryData.js</code> to play
                        your real venue walkthrough clip here.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default GalleryPage;
