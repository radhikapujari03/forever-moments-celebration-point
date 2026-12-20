import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useAppContext } from '../../../hooks/useAppContext';
import { useLanguage } from '../../../hooks/useLanguage';
import { fetchGallery, resolveBackendAssetUrl } from '../../../services/publicService';
import { Alert } from '../../../components/Alert';
import { Button } from '../../../components/Button';
import { GalleryCard } from '../GalleryCard';
import { SectionHeading } from '../SectionHeading';

const LightboxModal = lazy(() => import('../LightboxModal'));

export function GalleryPreviewSection() {
  const { siteSettings } = useAppContext();
  const { tr } = useLanguage();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeIndex, setActiveIndex] = useState(null);

  const loadGallery = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetchGallery({ limit: 6 });
      const fetched = response?.data?.items || [];
      setItems(
        fetched.map((item) => ({
          id: item._id,
          src: resolveBackendAssetUrl(item.imageUrl, { width: 900 }),
          alt: item.description || item.title,
          title: item.title,
          category: item.category,
        }))
      );
    } catch (requestError) {
      setError(
        requestError?.message || 'Unable to load gallery highlights right now.'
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

  if (siteSettings?.showGallery === false) {
    return null;
  }

  return (
    <section id="gallery" className="scroll-mt-24 bg-charcoal/40 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={tr('Visual Moments', 'खास क्षण')}
          title={tr('Inside Forever Moments', 'फॉरेव्हर मोमेंट्सची झलक')}
          subtitle={tr(
            'A glimpse into our romantic lighting, balloon styling, private mini theatre, and celebratory atmosphere.',
            'आमची रोमँटिक लाइटिंग, बलून सजावट, खाजगी मिनी थिएटर आणि उत्सवाचे वातावरण पहा.'
          )}
        />

        {loading ? (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((slot) => (
              <div
                key={slot}
                className="aspect-[4/3] animate-pulse rounded-3xl border border-charcoal-border bg-charcoal/70"
              />
            ))}
          </div>
        ) : error ? (
          <div className="mx-auto mt-10 max-w-xl space-y-4 text-center">
            <Alert variant="error">{error}</Alert>
            <Button onClick={loadGallery} variant="secondary" size="sm">
              <RefreshCw className="h-4 w-4" />
              {tr('Retry Loading Gallery', 'गॅलरी पुन्हा लोड करा')}
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="mx-auto mt-10 max-w-xl rounded-3xl border border-charcoal-border bg-charcoal/70 p-8 text-center text-sm text-muted-text">
            {tr(
              'Venue photographs are currently being updated. Check the full gallery page soon.',
              'हॉलचे फोटो सध्या अपडेट केले जात आहेत. लवकरच संपूर्ण गॅलरी पहा.'
            )}
          </div>
        ) : (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item, index) => (
              <GalleryCard
                key={item.id}
                src={item.src}
                alt={item.alt}
                title={item.title}
                category={item.category}
                onClick={() => setActiveIndex(index)}
              />
            ))}
          </div>
        )}

        <div className="mt-10 flex justify-center">
          <Button to="/gallery" variant="outline" size="md">
            {tr('Explore Full Gallery', 'संपूर्ण गॅलरी पहा')}
          </Button>
        </div>
      </div>

      {activeIndex !== null && (
        <Suspense fallback={null}>
          <LightboxModal
            items={items}
            activeIndex={activeIndex}
            onClose={() => setActiveIndex(null)}
            onNavigate={setActiveIndex}
          />
        </Suspense>
      )}
    </section>
  );
}

export default GalleryPreviewSection;
