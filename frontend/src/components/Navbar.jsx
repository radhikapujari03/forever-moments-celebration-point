import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { LogOut, Menu, ShieldCheck, Sparkles, UserRound, X } from 'lucide-react';
import { BUSINESS_CONFIG } from '../data/businessConfig';
import { useAppContext } from '../hooks/useAppContext';
import { useAuth } from '../hooks/useAuth';
import { useScrolled } from '../hooks/useScrolled';
import { resolveBackendAssetUrl } from '../services/adminService';
import { getInitials } from '../utils/format';
import { Button } from './Button';
import { NotificationBell } from './NotificationBell';

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Packages', to: '/packages' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Facilities', to: '/facilities' },
  { label: 'Contact', to: '/contact' },
];

export function Navbar({ onBookNow }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const isScrolled = useScrolled(16);
  const { user, loading, logout } = useAuth();
  const { siteSettings } = useAppContext();
  const navigate = useNavigate();

  const navItems =
    siteSettings?.showGallery === false
      ? NAV_ITEMS.filter((item) => item.to !== '/gallery')
      : NAV_ITEMS;
  const brandTitle = siteSettings?.businessName || BUSINESS_CONFIG.shortName;
  const logoSrc = siteSettings?.logoUrl
    ? resolveBackendAssetUrl(siteSettings.logoUrl)
    : '';

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        isScrolled
          ? 'border-b border-charcoal-border bg-deep-black/95 shadow-lg shadow-black/40 backdrop-blur-md'
          : 'bg-deep-black/80 backdrop-blur-sm'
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
              className="h-9 w-9 shrink-0 rounded-full border border-champagne/50 object-cover sm:h-10 sm:w-10"
            />
          ) : (
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-champagne/50 bg-champagne/10 text-champagne sm:h-10 sm:w-10">
              <Sparkles className="h-4 w-4" />
            </span>
          )}
          <div className="flex min-w-0 flex-col">
            <span className="truncate font-display text-base font-semibold leading-none tracking-wide text-white sm:text-xl">
              {brandTitle.replace(/\s+Celebration Point$/i, '')}
            </span>
            <span className="mt-1 truncate text-[9px] uppercase tracking-[0.2em] text-champagne sm:text-[10px]">
              Celebration Point
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-7 lg:flex" aria-label="Main navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `py-2 text-sm font-medium transition-colors duration-200 ${
                  isActive ? 'text-champagne' : 'text-muted-text hover:text-champagne'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          {!loading && user && <NotificationBell />}
          {!loading && user?.role === 'admin' && (
            <Link
              to="/admin"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-champagne/40 bg-champagne/10 px-3.5 text-xs font-semibold uppercase tracking-wider text-champagne transition-colors hover:bg-champagne hover:text-deep-black"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin
            </Link>
          )}
          {!loading &&
            (user ? (
              <Link
                to="/account"
                className="group flex items-center gap-2 rounded-full border border-champagne/30 bg-champagne/5 py-1.5 pl-1.5 pr-3.5 transition-colors hover:border-champagne/60 hover:bg-champagne/10"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-champagne font-display text-[11px] font-semibold text-deep-black">
                  {getInitials(user.fullName)}
                </span>
                <span className="max-w-[110px] truncate text-sm font-medium text-blush group-hover:text-white">
                  {user.fullName?.split(' ')[0] || 'Account'}
                </span>
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-charcoal-border px-4 text-sm font-medium text-muted-text transition-colors hover:border-champagne/50 hover:text-champagne"
              >
                <UserRound className="h-4 w-4" />
                Sign in
              </Link>
            ))}
          <Button onClick={() => onBookNow?.()} variant="primary" size="sm">
            Book Now
          </Button>
        </div>

        <button
          type="button"
          className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-charcoal-border bg-charcoal text-white transition-colors hover:border-champagne/50 lg:hidden"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: 'easeInOut' }}
            className="overflow-hidden border-t border-charcoal-border bg-charcoal lg:hidden"
          >
            <nav className="flex flex-col gap-1.5 px-4 py-5 sm:px-6" aria-label="Mobile navigation">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex min-h-[44px] items-center rounded-xl px-3 text-base font-medium transition-colors ${
                      isActive
                        ? 'bg-deep-black/60 text-champagne'
                        : 'text-muted-text hover:bg-deep-black/40 hover:text-champagne'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}

              <div className="mt-2 flex flex-col gap-1.5 border-t border-charcoal-border pt-3">
                {!loading && user?.role === 'admin' && (
                  <NavLink
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 text-base font-medium text-champagne transition-colors hover:bg-champagne/10"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Admin Panel
                  </NavLink>
                )}
                {!loading &&
                  (user ? (
                    <>
                      <NavLink
                        to="/account"
                        onClick={() => setMobileOpen(false)}
                        className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 text-base font-medium text-blush transition-colors hover:bg-deep-black/40 hover:text-champagne"
                      >
                        <UserRound className="h-4 w-4" />
                        My Account
                      </NavLink>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl px-3 text-base font-medium text-muted-text transition-colors hover:bg-red-400/10 hover:text-red-300"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign out
                      </button>
                    </>
                  ) : (
                    <NavLink
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 text-base font-medium text-blush transition-colors hover:bg-deep-black/40 hover:text-champagne"
                    >
                      <UserRound className="h-4 w-4" />
                      Sign in
                    </NavLink>
                  ))}
              </div>

              <div className="pt-3">
                <Button
                  onClick={() => {
                    setMobileOpen(false);
                    onBookNow?.();
                  }}
                  variant="primary"
                  size="md"
                  className="w-full"
                >
                  Book Now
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
