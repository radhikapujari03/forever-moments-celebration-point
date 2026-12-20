import { LogOut, Menu, ShieldCheck } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { ADMIN_NAV_ITEMS } from './adminNavItems';
import { LanguageToggle } from '../../components/LanguageToggle';
import { ThemeToggle } from '../../components/ThemeToggle';
import { useLanguage } from '../../hooks/useLanguage';
import { getInitials } from '../../utils/format';

export function AdminTopbar({ user, onOpenDrawer, onLogout }) {
  const { pathname } = useLocation();
  const { t, tr } = useLanguage();
  const activeItem =
    ADMIN_NAV_ITEMS.find((item) => pathname === item.to || pathname.startsWith(`${item.to}/`)) ||
    ADMIN_NAV_ITEMS[0];

  return (
    <header className="sticky top-0 z-30 border-b border-charcoal-border bg-deep-black/95 px-4 py-3 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenDrawer}
            aria-label={tr('Open admin menu', 'अ‍ॅडमिन मेनू उघडा')}
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-charcoal-border bg-charcoal text-white lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-champagne">
              {t('adminNav.portal')}
            </p>
            <h1 className="truncate font-display text-lg font-semibold text-white sm:text-xl">
              {t(`adminNav.${activeItem.label}`)}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          <LanguageToggle className="hidden sm:inline-flex" />
          <ThemeToggle />

          <div className="hidden items-center gap-2 rounded-full border border-champagne/30 bg-champagne/10 px-3 py-1.5 text-xs font-medium text-champagne-light xl:inline-flex">
            <ShieldCheck className="h-3.5 w-3.5 text-champagne" />
            <span>{t('adminNav.authBadge')}</span>
          </div>

          <div className="hidden items-center gap-2.5 rounded-full border border-charcoal-border bg-charcoal/80 py-1 pl-1.5 pr-3 md:flex">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-champagne font-display text-[11px] font-semibold text-deep-black">
              {getInitials(user?.fullName)}
            </span>
            <span className="max-w-[140px] truncate text-xs text-white">
              {user?.fullName || tr('Administrator', 'अ‍ॅडमिन')}
            </span>
          </div>

          <button
            type="button"
            onClick={onLogout}
            aria-label={t('adminNav.logout')}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-charcoal-border bg-charcoal/70 px-3 text-xs font-medium text-muted-text transition-colors hover:border-red-400/40 hover:bg-red-400/10 hover:text-red-300"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t('adminNav.logout')}</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export default AdminTopbar;
