import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarHeart,
  CalendarPlus,
  CheckCircle2,
  Clock3,
  CreditCard,
  PartyPopper,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import { usePageMeta } from '../hooks/usePageMeta';
import { fetchMyBookingStats, fetchMyBookings } from '../services/bookingAccountService';
import {
  firstName,
  formatCurrency,
  formatDate,
  formatTimeRange,
} from '../utils/format';

const PRIMARY_STATS = [
  {
    key: 'total',
    label: 'Total bookings',
    icon: CalendarHeart,
    accent: 'text-champagne',
    ring: 'border-champagne/30 bg-champagne/10',
  },
  {
    key: 'pending',
    label: 'Pending',
    icon: Clock3,
    accent: 'text-champagne-light',
    ring: 'border-champagne/25 bg-champagne/5',
  },
  {
    key: 'confirmed',
    label: 'Confirmed',
    icon: CheckCircle2,
    accent: 'text-emerald-300',
    ring: 'border-emerald-400/25 bg-emerald-400/10',
  },
  {
    key: 'completed',
    label: 'Completed',
    icon: PartyPopper,
    accent: 'text-sky-300',
    ring: 'border-sky-400/25 bg-sky-400/10',
  },
];

function StatCard({ label, value, icon: Icon, accent, ring, loading }) {
  return (
    <div className="rounded-2xl border border-charcoal-border bg-charcoal/80 p-4 transition-colors hover:border-champagne/30">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-text">
          {label}
        </span>
        <span className={`flex h-8 w-8 items-center justify-center rounded-full border ${ring}`}>
          <Icon className={`h-4 w-4 ${accent}`} />
        </span>
      </div>
      <p className="mt-3 font-display text-3xl font-semibold text-white">
        {loading ? '—' : value}
      </p>
    </div>
  );
}

function MiniStat({ label, value, icon: Icon }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-charcoal-border bg-deep-black/40 px-3.5 py-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-charcoal-border bg-charcoal text-champagne">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[10px] uppercase tracking-[0.14em] text-muted-text">
          {label}
        </p>
        <p className="truncate text-sm font-semibold text-white">{value}</p>
      </div>
    </div>
  );
}

export function DashboardPage() {
  usePageMeta({
    title: 'My Dashboard | Forever Moments Celebration Point',
    description:
      'Your Forever Moments dashboard with booking counts, upcoming celebration and recent activity.',
  });

  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [nextBooking, setNextBooking] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const [statsResponse, bookingsResponse] = await Promise.all([
        fetchMyBookingStats(),
        fetchMyBookings({ limit: 5 }),
      ]);
      setStats(statsResponse.data.stats);
      setNextBooking(statsResponse.data.nextBooking);
      setRecent(bookingsResponse.data.items);
    } catch (requestError) {
      setError(requestError.message || 'Unable to load your dashboard right now');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) load();
    });
    return () => {
      cancelled = true;
    };
  }, [load]);

  const [greeting] = useState(() => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  });
  const activeBookings = (stats?.pending || 0) + (stats?.confirmed || 0);

  return (
    <div className="flex flex-col gap-5">
      <section className="relative overflow-hidden rounded-3xl border border-champagne/25 bg-gradient-to-br from-charcoal via-charcoal to-deep-black p-6 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-champagne/10 blur-2xl"
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.2em] text-champagne">
              <Sparkles className="h-3.5 w-3.5" />
              {greeting}
            </span>
            <h1 className="mt-2 font-display text-3xl font-semibold leading-tight text-white sm:text-4xl">
              Welcome back, {firstName(user?.fullName)}
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-text">
              {activeBookings > 0
                ? `You have ${activeBookings} active celebration ${activeBookings === 1 ? 'booking' : 'bookings'}. Here is everything happening with your account.`
                : 'Your celebration dashboard is ready. Start a booking request whenever you are ready to plan something special.'}
            </p>
          </div>
          <Button to="/book" size="md" className="shrink-0">
            <CalendarPlus className="h-4 w-4" />
            New booking
          </Button>
        </div>
      </section>

      {error && (
        <Alert variant="error">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <button
              type="button"
              onClick={load}
              className="cursor-pointer rounded-full border border-red-300/40 px-3 py-1 text-xs font-medium text-red-100 transition-colors hover:bg-red-300/10"
            >
              Try again
            </button>
          </div>
        </Alert>
      )}

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {PRIMARY_STATS.map((stat) => (
          <StatCard
            key={stat.key}
            {...stat}
            value={stats?.[stat.key] ?? 0}
            loading={loading}
          />
        ))}
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MiniStat
          label="Upcoming"
          value={loading ? '—' : stats?.upcoming ?? 0}
          icon={CalendarHeart}
        />
        <MiniStat
          label="Cancellation requests"
          value={loading ? '—' : stats?.cancellationRequests ?? 0}
          icon={Clock3}
        />
        <MiniStat
          label="Amount paid"
          value={loading ? '—' : formatCurrency(stats?.paidAmount ?? 0)}
          icon={Wallet}
        />
        <MiniStat
          label="Pending payment"
          value={loading ? '—' : formatCurrency(stats?.pendingPaymentAmount ?? 0)}
          icon={CreditCard}
        />
      </section>

      <div className="grid gap-5 xl:grid-cols-[1.1fr_1fr]">
        <section className="rounded-3xl border border-charcoal-border bg-charcoal/80 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-semibold text-white">
              Next celebration
            </h2>
            <Link
              to="/account/bookings"
              className="text-xs font-medium text-champagne transition-colors hover:text-champagne-light"
            >
              View all
            </Link>
          </div>

          {loading ? (
            <div className="mt-5 h-40 animate-pulse rounded-2xl bg-deep-black/50" />
          ) : nextBooking ? (
            <div className="mt-5 flex flex-col gap-4 rounded-2xl border border-champagne/20 bg-gradient-to-br from-champagne/10 via-deep-black/30 to-deep-black/60 p-4 sm:flex-row sm:items-center">
              <div className="flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl border border-champagne/35 bg-deep-black/50">
                <span className="text-[10px] uppercase tracking-[0.16em] text-champagne">
                  {new Date(nextBooking.bookingDate).toLocaleDateString('en-IN', {
                    month: 'short',
                  })}
                </span>
                <span className="font-display text-2xl font-semibold text-white">
                  {new Date(nextBooking.bookingDate).getDate()}
                </span>
                <span className="text-[10px] uppercase tracking-[0.14em] text-muted-text">
                  {new Date(nextBooking.bookingDate).toLocaleDateString('en-IN', {
                    weekday: 'short',
                  })}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate font-display text-lg font-semibold text-white">
                    {nextBooking.selectedPackageName}
                  </p>
                  <StatusBadge status={nextBooking.bookingStatus} />
                </div>
                <p className="mt-1 text-sm text-muted-text">
                  {nextBooking.occasion} ·{' '}
                  {formatTimeRange(nextBooking.startTime, nextBooking.endTime)}
                </p>
                <p className="mt-1 text-xs text-muted-text/80">
                  {nextBooking.bookingId} · {formatCurrency(nextBooking.totalAmount)}
                </p>
              </div>
              <Link
                to={`/account/bookings/${nextBooking.bookingId}`}
                className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-full border border-champagne/50 px-4 text-xs font-medium text-champagne-light transition-colors hover:bg-champagne hover:text-deep-black"
              >
                Details
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="mt-5 flex flex-col items-center rounded-2xl border border-dashed border-charcoal-border bg-deep-black/30 px-5 py-9 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full border border-champagne/30 bg-champagne/10 text-champagne">
                <CalendarHeart className="h-5 w-5" />
              </span>
              <p className="mt-3 font-display text-lg text-white">No upcoming bookings</p>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted-text">
                When your next celebration is confirmed it will appear here with
                date, time and status tracking.
              </p>
              <Button to="/book" size="sm" className="mt-4">
                Plan a celebration
              </Button>
            </div>
          )}
        </section>

        <section className="rounded-3xl border border-charcoal-border bg-charcoal/80 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-semibold text-white">
              Recent activity
            </h2>
            <Link
              to="/account/bookings"
              className="text-xs font-medium text-champagne transition-colors hover:text-champagne-light"
            >
              Booking history
            </Link>
          </div>

          {loading ? (
            <div className="mt-4 flex flex-col gap-2">
              {[0, 1, 2].map((index) => (
                <div
                  key={index}
                  className="h-16 animate-pulse rounded-xl bg-deep-black/50"
                />
              ))}
            </div>
          ) : recent.length === 0 ? (
            <p className="mt-6 rounded-xl border border-dashed border-charcoal-border bg-deep-black/30 px-4 py-8 text-center text-sm text-muted-text">
              Your booking activity will appear here.
            </p>
          ) : (
            <ul className="mt-4 flex flex-col gap-2">
              {recent.map((booking) => (
                <li key={booking._id}>
                  <Link
                    to={`/account/bookings/${booking.bookingId}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-charcoal-border bg-deep-black/40 px-3.5 py-3 transition-colors hover:border-champagne/30"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">
                        {booking.selectedPackageName}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted-text">
                        {booking.occasion} · {formatDate(booking.bookingDate, { withYear: false })}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <StatusBadge status={booking.bookingStatus} />
                      <span className="text-[11px] text-muted-text">
                        {formatCurrency(booking.totalAmount)}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

export default DashboardPage;
