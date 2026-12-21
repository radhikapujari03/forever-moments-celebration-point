import { NavLink } from 'react-router-dom';
import { ExternalLink, LogOut, ShieldCheck, X } from 'lucide-react';
import { ADMIN_NAV_ITEMS } from './adminNavItems';
import { useLanguage } from '../../hooks/useLanguage';
import { getInitials } from '../../utils/format';

function SidebarContent({ user, onNavigate, onLogout, showCloseButton, onClose }) {
  const { t, tr } = useLanguage();

  return (
    <>
      <div className="mb-5 flex items-center justify-between gap-3 border-b border-charcoal-border pb-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-champagne/40 bg-champagne/10 text-champagne">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-semibold text-white">
              {t('brandShort')}
            </p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-champagne">
              {t('adminNav.console')}
            </p>
          </div>
        </div>
        {showCloseButton && (
          <button
            type="button"
            onClick={onClose}
            aria-label={tr('Close admin menu', 'अ‍ॅडमिन मेनू बंद करा')}
            className="cursor-pointer rounded-lg border border-charcoal-border p-1.5 text-muted-text hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="mb-4 flex items-center gap-2.5 rounded-2xl border border-charcoal-border bg-charcoal/70 p-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-champagne font-display text-xs font-semibold text-deep-black">
          {getInitials(user?.fullName)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-white">
            {user?.fullName || 'Administrator'}
          </p>
          <p className="truncate text-[11px] text-muted-text">{user?.email}</p>
        </div>
      </div>

      <nav aria-label="Admin navigation" className="flex flex-1 flex-col gap-1 overflow-y-auto pr-1">
        {ADMIN_NAV_ITEMS.map(({ label, to, end, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex min-h-[42px] items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-champagne text-deep-black shadow-md shadow-champagne/15'
                  : 'text-muted-text hover:bg-charcoal hover:text-white'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{t(`adminNav.${label}`)}</span>
          </NavLink>
        ))}
      </nav>

      <div className="mt-4 space-y-1.5 border-t border-charcoal-border pt-3">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-[42px] w-full items-center justify-between gap-2 rounded-xl px-3.5 text-sm font-medium text-muted-text transition-colors hover:bg-charcoal hover:text-white"
        >
          <span className="inline-flex min-w-0 items-center gap-2.5">
            <ExternalLink className="h-4 w-4 shrink-0" />
            <span className="truncate">{tr('View Public Website', 'सार्वजनिक वेबसाइट पहा')}</span>
          </span>
          <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-text/75">
            LIVE
          </span>
        </a>
        <button
          type="button"
          onClick={onLogout}
          className="flex min-h-[42px] w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 text-sm font-medium text-muted-text transition-colors hover:bg-red-400/10 hover:text-red-300"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {t('adminNav.logout')}
        </button>
      </div>
    </>
  );
}

export function AdminSidebar({ user, drawerOpen, onCloseDrawer, onLogout }) {
  return (
    <>
      <aside className="hidden w-64 shrink-0 flex-col border-r border-charcoal-border bg-deep-black p-4 lg:sticky lg:top-0 lg:flex lg:h-screen">
        <SidebarContent user={user} onLogout={onLogout} />
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={onCloseDrawer}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-charcoal-border bg-deep-black p-4">
            <SidebarContent
              user={user}
              onNavigate={onCloseDrawer}
              onLogout={onLogout}
              showCloseButton
              onClose={onCloseDrawer}
            />
          </aside>
        </div>
      )}
    </>
  );
}

export default AdminSidebar;
