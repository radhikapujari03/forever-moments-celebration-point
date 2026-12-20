import { memo } from 'react';
import { Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';

export const FacilityCard = memo(function FacilityCard({
  title,
  description,
  icon: Icon = Sparkles,
  badge,
  imageSrc,
  imageAlt,
  className = '',
}) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.35 }}
      className={`group overflow-hidden rounded-2xl border border-charcoal-border bg-charcoal shadow-lg shadow-black/25 transition-colors duration-300 hover:border-champagne/50 ${
        imageSrc ? 'flex flex-col' : 'p-6'
      } ${className}`}
    >
      {imageSrc && (
        <div className="theme-photo-overlay relative aspect-[16/10] w-full overflow-hidden bg-deep-black">
          <img
            src={imageSrc}
            alt={imageAlt || title}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="pointer-events-none absolute inset-0 bg-deep-black/20" />
          <span className="absolute bottom-3 left-3 flex h-10 w-10 items-center justify-center rounded-xl border border-champagne/40 bg-deep-black/85 text-champagne backdrop-blur-sm transition-colors group-hover:bg-champagne group-hover:text-deep-black">
            <Icon className="h-5 w-5" />
          </span>
          {badge && (
            <span className="absolute top-3 right-3 rounded-full border border-blush/40 bg-deep-black/85 px-3 py-1 text-[11px] font-medium text-blush backdrop-blur-sm">
              {badge}
            </span>
          )}
        </div>
      )}

      <div className={imageSrc ? 'flex flex-1 flex-col p-6' : ''}>
        {!imageSrc && (
          <div className="flex items-start justify-between gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-champagne/30 bg-champagne/10 text-champagne transition-colors group-hover:bg-champagne group-hover:text-deep-black">
              <Icon className="h-5 w-5" />
            </div>
            {badge && (
              <span className="rounded-full border border-blush/35 bg-blush/10 px-2.5 py-0.5 text-[11px] font-medium text-blush">
                {badge}
              </span>
            )}
          </div>
        )}

        <h3
          className={`${imageSrc ? '' : 'mt-5'} font-display text-xl font-semibold text-white`}
        >
          {title}
        </h3>
        {description && (
          <p className="mt-2 text-sm leading-relaxed text-muted-text">{description}</p>
        )}
      </div>
    </motion.article>
  );
});

export default FacilityCard;
