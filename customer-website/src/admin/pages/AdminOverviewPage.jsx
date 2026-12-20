import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck2,
  CalendarHeart,
  CheckCircle2,
  Clock3,
  MessageSquareText,
  PartyPopper,
  RefreshCw,
  Users,
  Wallet,
} from 'lucide-react';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { StatusBadge } from '../../components/StatusBadge';
import { usePageMeta } from '../../hooks/usePageMeta';
import { fetchAdminDashboard } from '../../services/adminService';
import { formatCurrency, formatDate, formatTimeLabel } from '../../utils/format';

export function AdminOverviewPage() {
  usePageMeta({
    title: 'Admin Dashboard | Forever Moments Celebration Point',
    description: 'Overview of bookings, customers, enquiries, and paid revenue.',
  });

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const response = await fetchAdminDashboard();
      setData(response.data);
    } catch (err) {
      setError(err.message || 'Unable to load dashboard overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => {
      load();
    });
  }, [load]);

  const overview = data?.overview || {};
  const byStatus = data?.bookingsByStatus || {};
  const recentBookings = data?.recentBookings || [];

  const cards = [
    {
      label: 'Total Bookings',
      value: overview.totalBookings ?? 0,
      icon: CalendarHeart,
      accent: 'text-champagne',
    },
    {
      label: 'Pending Bookings',
      value: byStatus.Pending ?? 0,
      icon: Clock3,
      accent: 'text-champagne-light',
    },
    {
      label: 'Confirmed Bookings',
      value: byStatus.Confirmed ?? 0,
      icon: CheckCircle2,
      accent: 'text-emerald-300',
    },
    {
      label: 'Completed Bookings',
      value: byStatus.Completed ?? 0,
      icon: PartyPopper,
      accent: 'text-sky-300',
    },
    {
      label: 'Total Customers',
      value: overview.totalDirectoryCustomers ?? overview.totalCustomers ?? 0,
      icon: Users,
      accent: 'text-blush',
    },
    {
      label: 'Total Enquiries',
      value: overview.totalEnquiries ?? 0,
      icon: MessageSquareText,
      accent: 'text-amber-300',
    },
    {
      label: 'Total Paid Revenue',
      value: formatCurrency(overview.paidRevenue ?? 0),
      icon: Wallet,
      accent: 'text-emerald-300',
      highlight: true,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne">
            Overview
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-white">
            Dashboard Overview
          </h1>
          <p className="mt-1 text-sm text-muted-text">
            Live metrics fetched directly from MongoDB. Paid revenue counts genuinely paid bookings only.
          </p>
        </div>
        <Button onClick={load} variant="secondary" size="sm" disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {error && (
        <Alert variant="error">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <button
              type="button"
              onClick={load}
              className="cursor-pointer rounded-full border border-red-300/40 px-3 py-1 text-xs text-red-100 hover:bg-red-400/10"
            >
              Try again
            </button>
          </div>
        </Alert>
      )}

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className={`rounded-2xl border p-4 sm:p-5 ${
                card.highlight
                  ? 'col-span-2 border-champagne/45 bg-champagne/10 sm:col-span-1 lg:col-span-2'
                  : 'border-charcoal-border bg-charcoal/80'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-text">
                  {card.label}
                </span>
                <Icon className={`h-4 w-4 shrink-0 ${card.accent}`} />
              </div>
              <p className="mt-3 font-display text-2xl font-semibold text-white sm:text-3xl">
                {loading ? '—' : card.value}
              </p>
            </div>
          );
        })}
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <Link
          to="/admin/bookings"
          className="flex items-center justify-between rounded-2xl border border-charcoal-border bg-charcoal/70 p-4 transition-colors hover:border-champagne/50"
        >
          <div>
            <p className="text-xs font-semibold text-white">Review Pending Requests</p>
            <p className="mt-0.5 text-xs text-muted-text">
              {byStatus.Pending ?? 0} awaiting confirmation
            </p>
          </div>
          <ArrowRight className="h-4 w-4 text-champagne" />
        </Link>
        <Link
          to="/admin/calendar"
          className="flex items-center justify-between rounded-2xl border border-charcoal-border bg-charcoal/70 p-4 transition-colors hover:border-champagne/50"
        >
          <div>
            <p className="text-xs font-semibold text-white">Daily Slot Schedule</p>
            <p className="mt-0.5 text-xs text-muted-text">
              {overview.upcomingBookings ?? 0} upcoming in next 30 days
            </p>
          </div>
          <CalendarCheck2 className="h-4 w-4 text-champagne" />
        </Link>
        <Link
          to="/admin/enquiries"
          className="flex items-center justify-between rounded-2xl border border-charcoal-border bg-charcoal/70 p-4 transition-colors hover:border-champagne/50"
        >
          <div>
            <p className="text-xs font-semibold text-white">Customer Enquiries</p>
            <p className="mt-0.5 text-xs text-muted-text">
              {overview.newEnquiries ?? 0} new enquiries · {overview.pendingReviews ?? 0} pending reviews
            </p>
          </div>
          <ArrowRight className="h-4 w-4 text-champagne" />
        </Link>
      </section>

      <section className="rounded-3xl border border-charcoal-border bg-charcoal/80 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-white">
            Recent Bookings
          </h2>
          <Link
            to="/admin/bookings"
            className="text-xs font-medium text-champagne hover:underline"
          >
            Manage all bookings
          </Link>
        </div>

        {loading ? (
          <div className="mt-4 space-y-2.5">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-deep-black/50" />
            ))}
          </div>
        ) : recentBookings.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-charcoal-border bg-deep-black/30 p-8 text-center text-sm text-muted-text">
            No bookings recorded yet.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead>
                <tr className="border-b border-charcoal-border text-[10px] uppercase tracking-[0.14em] text-muted-text">
                  <th className="py-3 pr-4">Ref ID</th>
                  <th className="py-3 pr-4">Customer</th>
                  <th className="py-3 pr-4">Package</th>
                  <th className="py-3 pr-4">Date &amp; Time</th>
                  <th className="py-3 pr-4">Amount</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3">Payment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal-border/60">
                {recentBookings.map((booking) => (
                  <tr key={booking._id} className="hover:bg-deep-black/30">
                    <td className="py-3 pr-4 font-mono text-champagne-light">
                      {booking.bookingId}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-white">{booking.customerName}</p>
                      <p className="text-muted-text">{booking.phoneNumber}</p>
                    </td>
                    <td className="py-3 pr-4 text-white/90">
                      {booking.selectedPackageName}
                    </td>
                    <td className="py-3 pr-4 text-white/90">
                      {formatDate(booking.bookingDate, { withYear: false })} ·{' '}
                      {formatTimeLabel(booking.startTime)}
                    </td>
                    <td className="py-3 pr-4 font-medium text-champagne">
                      {formatCurrency(booking.totalAmount)}
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={booking.bookingStatus} />
                    </td>
                    <td className="py-3">
                      <StatusBadge status={booking.paymentStatus} kind="payment" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default AdminOverviewPage;
