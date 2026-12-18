import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarHeart,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/Button';
import { formatDate, getInitials } from '../utils/format';

const NAV_ITEMS = [
  { label: 'Overview', to: '/account', end: true, icon: LayoutDashboard },
  { label: 'My Bookings', to: '/account/bookings', icon: CalendarHeart },
  { label: 'Notifications', to: '/account/notifications', icon: Bell },
  { label: 'Profile', to: '/account/profile', icon: UserRound },
];

export function AccountLayout() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <div className="relative overflow-hidden py-10 sm:py-14">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-0 h-72 w-72 rounded-full bg-champagne/10 blur-3xl"
      />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[260px_1fr] xl:grid-cols-[280px_1fr]">
          <aside className="flex flex-col gap-4">
            <div className="rounded-3xl border border-charcoal-border bg-charcoal/80 p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-champagne/35 bg-champagne/10 font-display text-lg font-semibold text-champagne">
                  {getInitials(user?.fullName)}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-display text-lg font-semibold text-white">
                    {user?.fullName}
                  </p>
                  <p className="truncate text-xs text-muted-text">{user?.email}</p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between rounded-xl border border-charcoal-border bg-deep-black/50 px-3 py-2.5">
                <span className="text-[10px] uppercase tracking-[0.18em] text-muted-text">
                  Member since
                </span>
                <span className="text-xs font-medium text-blush">
                  {formatDate(user?.createdAt, { withYear: false })}
                </span>
              </div>
            </div>

            <nav
              aria-label="Account navigation"
              className="flex gap-2 overflow-x-auto rounded-3xl border border-charcoal-border bg-charcoal/80 p-2 lg:flex-col lg:overflow-visible"
            >
              {NAV_ITEMS.map(({ label, to, end, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-2xl px-4 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-champagne text-deep-black'
                        : 'text-muted-text hover:bg-deep-black/50 hover:text-white'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </NavLink>
              ))}
              {isAdmin && (
                <NavLink
                  to="/admin"
                  className={({ isActive }) =>
                    `flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-2xl px-4 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-champagne text-deep-black'
                        : 'text-champagne hover:bg-champagne/10'
                    }`
                  }
                >
                  <ShieldCheck className="h-4 w-4" />
                  Admin Panel
                </NavLink>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2.5 rounded-2xl px-4 text-sm font-medium text-muted-text transition-colors hover:bg-red-400/10 hover:text-red-300"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </nav>

            <div className="hidden rounded-3xl border border-champagne/25 bg-gradient-to-br from-champagne/15 via-charcoal to-charcoal p-5 lg:block">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.2em] text-champagne">
                <Sparkles className="h-3.5 w-3.5" />
                Plan something special
              </span>
              <p className="mt-2 text-sm leading-relaxed text-muted-text">
                Birthdays, anniversaries or a private surprise — start a new
                celebration request in seconds.
              </p>
              <Button
                to="/book"
                variant="primary"
                size="sm"
                className="mt-4 w-full"
              >
                Book a celebration
              </Button>
              <Link
                to="/packages"
                className="mt-3 block text-center text-xs text-muted-text transition-colors hover:text-champagne"
              >
                Compare packages
              </Link>
            </div>
          </aside>

          <div className="min-w-0">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
}

export default AccountLayout;
