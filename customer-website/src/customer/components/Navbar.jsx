import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Sparkles, X } from 'lucide-react';
import { useAppContext } from '../../hooks/useAppContext';
import { useScrolled } from '../../hooks/useScrolled';
import { prefetchRoute } from '../../routes/routePages';
import { resolveBackendAssetUrl } from '../../services/publicService';
import { Button } from '../../components/Button';
import { LanguageToggle } from '../../components/LanguageToggle';
import { ThemeToggle } from '../../components/ThemeToggle';
import { useLanguage } from '../../hooks/useLanguage';

const NAV_ITEMS = [
  { labelKey: 'nav.home', to: '/' },
  { labelKey: 'nav.about', to: '/about' },
  { labelKey: 'nav.packages', to: '/packages' },
  { labelKey: 'nav.gallery', to: '/gallery' },
  { labelKey: 'nav.facilities', to: '/facilities' },
  { labelKey: 'nav.availability', to: '/availability' },
  { labelKey: 'nav.contact', to: '/contact' },
];

export function Navbar({ onBookNow }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isScrolled = useScrolled(16);
  const { siteSettings } = useAppContext();
  const { t, tr } = useLanguage();

  const navItems =
    siteSettings?.showGallery === false
      ? NAV_ITEMS.filter((item) => item.to !== '/gallery')
      : NAV_ITEMS;

  const brandTitle =
    siteSettings?.businessName || t('brandName');
  const shortBrand = brandTitle.includes('Forever Moments')
    ? t('brandShort')
    : brandTitle;
  const logoSrc = siteSettings?.logoUrl
    ? resolveBackendAssetUrl(siteSettings.logoUrl, { width: 160 })
    : '';

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        isScrolled
          ? 'border-b border-charcoal-border bg-deep-black/95 shadow-lg shadow-black/15 backdrop-blur-md'
          : 'bg-deep-black/85 backdrop-blur-sm'
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
        <Link
          to="/"
          onClick={() => setMobileOpen(false)}
          className="flex min-w-0 items-center gap-2.5 text-white transition-opacity hover:opacity-90 sm:gap-3"
        >
          {logoSrc ? (
            <img
              src={logoSrc}
              alt={brandTitle}
              decoding="async"
              className="h-9 w-9 shrink-0 rounded-full border border-champagne/50 object-cover sm:h-10 sm:w-10"
            />
          ) : (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-champagne/50 bg-champagne/10 text-champagne sm:h-10 sm:w-10">
              <Sparkles className="h-4 w-4" />
            </span>
          )}
          <div className="flex min-w-0 flex-col">
            <span className="truncate font-display text-base font-semibold leading-none tracking-wide text-white sm:text-xl">
              {shortBrand}
            </span>
            <span className="mt-1 hidden text-[10px] font-medium uppercase tracking-[0.22em] text-champagne sm:block">
              {t('brandSub')}
            </span>
          </div>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-5 xl:gap-6 lg:flex"
        >
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onMouseEnter={() => prefetchRoute(item.to)}
              onFocus={() => prefetchRoute(item.to)}
              className={({ isActive }) =>
                `whitespace-nowrap text-xs font-medium tracking-wide transition-colors xl:text-sm ${
                  isActive
                    ? 'text-champagne'
                    : 'text-muted-text hover:text-champagne'
                }`
              }
            >
              {t(item.labelKey)}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          <LanguageToggle />
          <ThemeToggle />
          <Button onClick={() => onBookNow?.()} size="sm" variant="primary">
            {t('nav.bookNow')}
          </Button>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={tr('Toggle navigation menu', 'मेनू उघडा किंवा बंद करा')}
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-charcoal-border text-white transition-colors hover:border-champagne/60 hover:text-champagne"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden border-t border-charcoal-border bg-deep-black lg:hidden"
          >
            <nav
              aria-label="Mobile navigation"
              className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4 sm:px-6"
            >
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `min-h-[44px] rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-charcoal text-champagne'
                        : 'text-muted-text hover:bg-charcoal hover:text-white'
                    }`
                  }
                >
                  {t(item.labelKey)}
                </NavLink>
              ))}
              <div className="mt-2 flex items-center justify-between gap-3 border-t border-charcoal-border pt-3">
                <span className="text-xs text-muted-text">
                  {tr('Language', 'भाषा')}
                </span>
                <LanguageToggle />
              </div>
              <div className="mt-2 pt-1">
                <Button
                  onClick={() => {
                    setMobileOpen(false);
                    onBookNow?.();
                  }}
                  variant="primary"
                  size="md"
                  className="w-full"
                >
                  {t('nav.bookNow')}
                </Button>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

export default Navbar;
