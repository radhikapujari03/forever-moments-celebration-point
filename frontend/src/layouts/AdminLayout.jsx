import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  CalendarDays,
  CalendarHeart,
  ExternalLink,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Package,
  Settings,
  ShieldCheck,
  Star,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { getInitials } from '../utils/format';

const SIDEBAR_ITEMS = [
  { label: 'Dashboard', to: '/admin', end: true, icon: LayoutDashboard },
  { label: 'Bookings', to: '/admin/bookings', icon: CalendarHeart },
  { label: 'Calendar', to: '/admin/calendar', icon: CalendarDays },
  { label: 'Customers', to: '/admin/customers', icon: Users },
  { label: 'Packages', to: '/admin/packages', icon: Package },
  { label: 'Gallery', to: '/admin/gallery', icon: ImageIcon },
  { label: 'Enquiries', to: '/admin/enquiries', icon: MessageSquareText },
  { label: 'Reviews', to: '/admin/reviews', icon: Star },
  { label: 'Revenue Analytics', to: '/admin/analytics', icon: BarChart3 },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
];

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleLogout = async () => {
    setDrawerOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  const renderNavLinks = (onNavigate) => (
    <nav aria-label="Admin navigation" className="flex flex-1 flex-col gap-1">
      {SIDEBAR_ITEMS.map(({ label, to, end, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex min-h-[42px] items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-champagne text-deep-black shadow-md shadow-champagne/15'
                : 'text-muted-text hover:bg-deep-black/60 hover:text-white'
            }`
          }
        >
          <Icon className="h-4 w-4 shrink-0" />
          <span className="truncate">{label}</span>
        </NavLink>
      ))}
    </nav>
  );

  const sidebarFooter = (
    <div className="space-y-2 border-t border-charcoal-border pt-4">
      <Link
        to="/"
        className="flex min-h-[40px] items-center gap-2.5 rounded-xl px-3.5 text-xs font-medium text-muted-text transition-colors hover:bg-deep-black/50 hover:text-champagne"
      >
        <ExternalLink className="h-4 w-4 shrink-0" />
        View Public Site
      </Link>
      <button
        type="button"
        onClick={handleLogout}
        className="flex min-h-[42px] w-full cursor-pointer items-center gap-2.5 rounded-xl px-3.5 text-sm font-medium text-muted-text transition-colors hover:bg-red-400/10 hover:text-red-300"
      >
        <LogOut className="h-4 w-4 shrink-0" />
        Logout
      </button>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-deep-black text-white">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-charcoal-border bg-charcoal/90 p-4 lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div className="mb-5 flex items-center gap-3 border-b border-charcoal-border pb-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-champagne/40 bg-champagne/10 text-champagne">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-semibold text-white">
              Forever Moments
            </p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-champagne">
              Admin Portal
            </p>
          </div>
        </div>

        <div className="mb-4 flex items-center gap-2.5 rounded-2xl border border-charcoal-border bg-deep-black/50 p-2.5">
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

        <div className="flex-1 overflow-y-auto pr-1">{renderNavLinks()}</div>
        {sidebarFooter}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-charcoal-border bg-charcoal p-4">
            <div className="mb-4 flex items-center justify-between border-b border-charcoal-border pb-3">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 text-champagne" />
                <span className="font-display text-lg font-semibold text-white">
                  Admin Portal
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close admin menu"
                className="cursor-pointer rounded-lg border border-charcoal-border p-1.5 text-muted-text hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {renderNavLinks(() => setDrawerOpen(false))}
            </div>
            {sidebarFooter}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-charcoal-border bg-deep-black/95 px-4 py-3 backdrop-blur-md lg:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open admin menu"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-charcoal-border bg-charcoal text-white"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="text-center">
            <p className="font-display text-base font-semibold text-white">
              Forever Moments
            </p>
            <p className="text-[10px] uppercase tracking-[0.18em] text-champagne">
              Admin Console
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex h-10 items-center rounded-xl border border-charcoal-border px-3 text-xs text-muted-text hover:text-champagne"
          >
            Site
          </Link>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
