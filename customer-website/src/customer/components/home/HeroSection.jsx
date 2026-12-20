import { motion } from 'framer-motion';
import { ArrowDown, Sparkles } from 'lucide-react';
import { MEDIA } from '../../../assets/media';
import { useAppContext } from '../../../hooks/useAppContext';
import { useLanguage } from '../../../hooks/useLanguage';
import { resolveBackendAssetUrl } from '../../../services/publicService';
import { Button } from '../../../components/Button';

export function HeroSection({ onBookNow }) {
  const { siteSettings } = useAppContext();
  const { tr, t } = useLanguage();
  const heroSrc = siteSettings?.heroImageUrl
    ? resolveBackendAssetUrl(siteSettings.heroImageUrl, { width: 1600 })
    : MEDIA.heroCelebration;
  const businessName =
    siteSettings?.businessName || t('brandName');
  const heroSubtitle =
    siteSettings?.businessDescription ||
    tr(
      'Celebrate birthdays, anniversaries and special moments in a beautiful private celebration space.',
      'वाढदिवस, अ‍ॅनिव्हर्सरी आणि खास क्षण एका सुंदर खाजगी सेलिब्रेशन स्पेसमध्ये साजरे करा.'
    );

  const scrollToPackages = () => {
    const target = document.querySelector('#packages');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section
      id="home"
      className="theme-photo-overlay relative flex min-h-[88vh] items-center overflow-hidden border-b border-charcoal-border"
    >
      <img
        src={heroSrc}
        alt={`${businessName} warm romantic celebration ambiance`}
        loading="eager"
        decoding="async"
        fetchPriority="high"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-deep-black/75" />

      <motion.div
        aria-hidden="true"
        animate={{ y: [0, -14, 0], opacity: [0.45, 0.8, 0.45] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute top-24 left-[8%] hidden h-20 w-20 rounded-full border border-champagne/25 sm:block"
      />
      <motion.div
        aria-hidden="true"
        animate={{ y: [0, 12, 0], opacity: [0.35, 0.7, 0.35] }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
        className="pointer-events-none absolute right-[10%] bottom-24 hidden h-28 w-28 rounded-full border border-blush/20 sm:block"
      />
      <motion.div
        aria-hidden="true"
        animate={{ y: [0, -10, 0], rotate: [0, 12, 0] }}
        transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
        className="pointer-events-none absolute top-32 right-[18%] hidden text-champagne/60 md:block"
      >
        <Sparkles className="h-6 w-6" />
      </motion.div>

      <div className="relative z-10 mx-auto max-w-5xl px-4 py-16 text-center sm:px-6 sm:py-24 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="inline-flex items-center gap-2 rounded-full border border-champagne/40 bg-deep-black/70 px-4 py-1.5 text-[11px] font-medium uppercase tracking-[0.2em] text-blush backdrop-blur-sm sm:text-xs sm:tracking-[0.22em]"
        >
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-champagne" />
          <span>{businessName}</span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1, ease: 'easeOut' }}
          className="mt-6 font-display text-[34px] font-semibold leading-[1.12] tracking-tight text-white sm:text-5xl md:text-6xl lg:text-7xl"
        >
          {tr('Make Every Moment Unforgettable.', 'प्रत्येक क्षण अविस्मरणीय बनवा.')}
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2, ease: 'easeOut' }}
          className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-blush/90 sm:text-lg"
        >
          {heroSubtitle}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3, ease: 'easeOut' }}
          className="mt-10 flex flex-wrap items-center justify-center gap-4"
        >
          <Button onClick={scrollToPackages} variant="primary" size="lg">
            {tr('Explore Packages', 'पॅकेजेस पहा')}
          </Button>
          <Button onClick={() => onBookNow?.()} variant="outline" size="lg">
            {tr('Book Your Celebration', 'सेलिब्रेशन बुक करा')}
          </Button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.55 }}
          className="mt-14 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs uppercase tracking-[0.18em] text-muted-text"
        >
          <span>{tr('Private AC Celebration Hall', 'खाजगी एसी सेलिब्रेशन हॉल')}</span>
          <span className="hidden h-1 w-1 rounded-full bg-champagne sm:inline-block" />
          <span>{tr('Custom Birthday & Anniversary Decor', 'वाढदिवस आणि अ‍ॅनिव्हर्सरी खास सजावट')}</span>
          <span className="hidden h-1 w-1 rounded-full bg-champagne sm:inline-block" />
          <span>{tr('Live Slot Availability', 'लाईव्ह स्लॉट उपलब्धता')}</span>
        </motion.div>

        <button
          type="button"
          onClick={scrollToPackages}
          aria-label="Scroll down to packages"
          className="mx-auto mt-10 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-charcoal-border bg-deep-black/60 text-champagne transition-colors hover:border-champagne"
        >
          <ArrowDown className="h-4 w-4 animate-bounce" />
        </button>
      </div>
    </section>
  );
}

export default HeroSection;
