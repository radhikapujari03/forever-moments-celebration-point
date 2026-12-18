import { useState } from 'react';
import { useAppContext } from '../../hooks/useAppContext';
import { MEDIA } from '../../assets/media';
import { Button } from '../Button';
import { GalleryCard } from '../GalleryCard';
import { LightboxModal } from '../LightboxModal';
import { SectionHeading } from '../SectionHeading';

export function GalleryPreviewSection() {
  const [activeIndex, setActiveIndex] = useState(null);
  const { siteSettings } = useAppContext();

  if (siteSettings?.showGallery === false) {
    return null;
  }

  return (
    <section id="gallery" className="scroll-mt-24 bg-charcoal/40 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Visual Moments"
          title="Inside Forever Moments"
          subtitle="A glimpse into our romantic lighting, balloon styling, private mini theatre, and celebratory atmosphere."
        />

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {MEDIA.gallery.map((item, index) => (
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

        <div className="mt-10 flex flex-col items-center justify-center gap-4 text-center">
          <Button to="/gallery" variant="outline" size="md">
            Explore Full Gallery
          </Button>
          <p className="text-xs text-muted-text">
            Placeholder celebration photography shown — easily replaceable via{' '}
            <code className="text-champagne">src/assets/images/</code> and{' '}
            <code className="text-champagne">public/images/</code>.
          </p>
        </div>
      </div>

      <LightboxModal
        items={MEDIA.gallery}
        activeIndex={activeIndex}
        onClose={() => setActiveIndex(null)}
        onNavigate={setActiveIndex}
      />
    </section>
  );
}

export default GalleryPreviewSection;
