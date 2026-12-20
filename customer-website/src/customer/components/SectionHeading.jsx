import { memo } from 'react';
import { motion } from 'framer-motion';

export const SectionHeading = memo(function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = 'center',
  className = '',
}) {
  const alignment = align === 'left' ? 'items-start text-left' : 'items-center text-center';

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className={`flex flex-col gap-3.5 ${alignment} ${className}`}
    >
      {eyebrow && (
        <span className="inline-flex items-center gap-2 rounded-full border border-champagne/35 bg-champagne/10 px-4 py-1 text-[11px] font-medium uppercase tracking-[0.22em] text-champagne-light">
          {eyebrow}
        </span>
      )}
      <h2 className="font-display text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
        {title}
      </h2>
      {subtitle && (
        <p className="max-w-2xl text-sm leading-relaxed text-muted-text sm:text-base">
          {subtitle}
        </p>
      )}
    </motion.div>
  );
});

export default SectionHeading;
