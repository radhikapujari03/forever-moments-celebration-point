import { memo } from 'react';
import { Expand, Image as ImageIcon } from 'lucide-react';
import { motion } from 'framer-motion';

export const GalleryCard = memo(function GalleryCard({
  src,
  alt = 'Forever Moments Celebration Point setup',
  title,
  category,
  onClick,
  className = '',
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.3 }}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      className={`group overflow-hidden rounded-2xl border border-charcoal-border bg-charcoal shadow-xl shadow-black/30 transition-colors duration-300 hover:border-champagne/50 ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      <div className="theme-photo-overlay relative aspect-[4/3] w-full overflow-hidden bg-deep-black">
        {src ? (
          <img
            src={src}
            alt={alt}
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
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted-text">
            <ImageIcon className="h-8 w-8 text-champagne/60" />
            <span className="text-xs uppercase tracking-widest">Venue Photo Pending</span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-deep-black/15 transition-opacity duration-300 group-hover:bg-deep-black/0" />

        {category && (
          <span className="absolute top-3 left-3 rounded-full border border-champagne/30 bg-deep-black/80 px-3 py-1 text-[11px] font-medium text-blush backdrop-blur-sm">
            {category}
          </span>
        )}

        {onClick && (
          <span className="absolute right-3 bottom-3 flex h-8 w-8 items-center justify-center rounded-full border border-white/20 bg-deep-black/75 text-white opacity-0 backdrop-blur-sm transition-opacity duration-300 group-hover:opacity-100">
            <Expand className="h-3.5 w-3.5" />
          </span>
        )}
      </div>

      {title && (
        <div className="px-5 py-4">
          <h3 className="font-display text-lg font-medium text-white">{title}</h3>
        </div>
      )}
    </motion.div>
  );
});

export default GalleryCard;
