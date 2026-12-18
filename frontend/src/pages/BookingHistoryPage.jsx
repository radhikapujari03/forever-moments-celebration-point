import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarHeart,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Eye,
} from 'lucide-react';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { CancellationDialog } from '../components/CancellationDialog';
import { StatusBadge } from '../components/StatusBadge';
import { usePageMeta } from '../hooks/usePageMeta';
import { fetchMyBookings } from '../services/bookingAccountService';
import {
  formatCurrency,
  formatDate,
  formatTimeRange,
} from '../utils/format';

const STATUS_OPTIONS = ['All', 'Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rejected'];
const PAYMENT_OPTIONS = ['All', 'Unpaid', 'Pending', 'Paid', 'Refunded'];
const PAGE_SIZE = 8;

function FilterSelect({ label, value, options, onChange }) {
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-none">
      <span className="text-[10px] font-medium uppercase tracking-[0.16em] text-muted-text">
        {label}
      </span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-[44px] w-full cursor-pointer rounded-xl border border-charcoal-border bg-deep-black/70 px-3 text-sm text-white outline-none transition-colors focus:border-champagne/70 sm:w-40"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function CancellationState({ booking }) {
  if (booking.cancellationRequested) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-champagne/35 bg-champagne/10 px-2.5 py-1 text-[11px] font-medium text-champagne-light">
        <Clock3 className="h-3 w-3" />
        Cancellation requested
      </span>
    );
  }
  return null;
}

export function BookingHistoryPage() {
  usePageMeta({
    title: 'My Bookings | Forever Moments Celebration Point',
    description:
      'View your Forever Moments booking history, statuses, payments and cancellation requests.',
  });

  const [bookings, setBookings] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('All');
  const [paymentFilter, setPaymentFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const params = { page, limit: PAGE_SIZE };
      if (statusFilter !== 'All') params.bookingStatus = statusFilter;
      if (paymentFilter !== 'All') params.paymentStatus = paymentFilter;
      const response = await fetchMyBookings(params);
      setBookings(response.data.items);
      setPagination(response.data.pagination);
    } catch (requestError) {
      setError(requestError.message || 'Unable to load your bookings right now');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, paymentFilter]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) load();
    });
    return () => {
      cancelled = true;
    };
  }, [load]);

  const handleCancellationSubmitted = (updatedBooking) => {
    setBookings((previous) =>
      previous.map((booking) =>
        booking._id === updatedBooking._id ? updatedBooking : booking
      )
    );
    setNotice(
      `Cancellation request submitted for ${updatedBooking.bookingId}. Our team will review it shortly.`
    );
  };

  const rangeLabel = useMemo(() => {
    if (!pagination || pagination.total === 0) return 'No bookings found';
    const start = (pagination.page - 1) * pagination.limit + 1;
    const end = Math.min(pagination.page * pagination.limit, pagination.total);
    return `Showing ${start}–${end} of ${pagination.total} bookings`;
  }, [pagination]);

  return (
    <div className="flex flex-col gap-5">
      <section className="flex flex-col gap-4 rounded-3xl border border-charcoal-border bg-charcoal/80 p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-champagne">
              Booking history
            </span>
            <h1 className="mt-1.5 font-display text-3xl font-semibold text-white">
              My celebrations
            </h1>
            <p className="mt-1 text-sm text-muted-text">
              Track every request, confirmation and completed celebration.
            </p>
          </div>
          <Button to="/book" size="sm" className="shrink-0">
            <CalendarPlus className="h-4 w-4" />
            New booking
          </Button>
        </div>

        <div className="flex flex-col gap-3 border-t border-charcoal-border pt-4 sm:flex-row sm:items-end">
          <FilterSelect
            label="Booking status"
            value={statusFilter}
            options={STATUS_OPTIONS}
            onChange={(value) => {
              setStatusFilter(value);
              setPage(1);
            }}
          />
          <FilterSelect
            label="Payment status"
            value={paymentFilter}
            options={PAYMENT_OPTIONS}
            onChange={(value) => {
              setPaymentFilter(value);
              setPage(1);
            }}
          />
          {(statusFilter !== 'All' || paymentFilter !== 'All') && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter('All');
                setPaymentFilter('All');
                setPage(1);
              }}
              className="min-h-[44px] cursor-pointer self-end rounded-xl border border-charcoal-border px-4 text-xs font-medium text-muted-text transition-colors hover:border-champagne/40 hover:text-champagne"
            >
              Clear filters
            </button>
          )}
        </div>
      </section>

      {notice && (
        <Alert variant="success">
          <div className="flex items-center justify-between gap-3">
            <span>{notice}</span>
            <button
              type="button"
              onClick={() => setNotice('')}
              className="cursor-pointer text-xs font-medium text-emerald-100 underline-offset-2 hover:underline"
            >
              Dismiss
            </button>
          </div>
        </Alert>
      )}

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

      {loading ? (
        <div className="flex flex-col gap-3">
          {[0, 1, 2, 3].map((index) => (
            <div
              key={index}
              className="h-24 animate-pulse rounded-2xl border border-charcoal-border bg-charcoal/60"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="flex flex-col items-center rounded-3xl border border-dashed border-charcoal-border bg-charcoal/50 px-6 py-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-champagne/30 bg-champagne/10 text-champagne">
            <CalendarHeart className="h-6 w-6" />
          </span>
          <h2 className="mt-4 font-display text-2xl font-semibold text-white">
            No bookings in this view
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-text">
            {statusFilter !== 'All' || paymentFilter !== 'All'
              ? 'Try clearing the filters, or start a new celebration request.'
              : 'Your first celebration request is only a few steps away.'}
          </p>
          <Button to="/book" size="md" className="mt-5">
            <CalendarPlus className="h-4 w-4" />
            Book a celebration
          </Button>
        </div>
      ) : (
        <>
          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-2xl border border-charcoal-border bg-charcoal/80 md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead>
                  <tr className="border-b border-charcoal-border bg-deep-black/40 text-[10px] uppercase tracking-[0.14em] text-muted-text">
                    <th className="px-5 py-3.5 font-medium">Booking ID</th>
                    <th className="px-4 py-3.5 font-medium">Celebration</th>
                    <th className="px-4 py-3.5 font-medium">Date &amp; time</th>
                    <th className="px-4 py-3.5 font-medium">Amount</th>
                    <th className="px-4 py-3.5 font-medium">Booking</th>
                    <th className="px-4 py-3.5 font-medium">Payment</th>
                    <th className="px-4 py-3.5 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-charcoal-border/70">
                  {bookings.map((booking) => {
                    const canRequest =
                      ['Pending', 'Confirmed'].includes(booking.bookingStatus) &&
                      !booking.cancellationRequested;

                    return (
                      <tr
                        key={booking._id}
                        className="align-middle transition-colors hover:bg-deep-black/25"
                      >
                        <td className="px-5 py-4">
                          <p className="font-mono text-xs font-medium tracking-wide text-champagne-light">
                            {booking.bookingId}
                          </p>
                          <p className="mt-1 text-[11px] text-muted-text">
                            Requested {formatDate(booking.createdAt, { withYear: false })}
                          </p>
                        </td>
                        <td className="px-4 py-4">
                          <p className="font-medium text-white">
                            {booking.selectedPackageName}
                          </p>
                          <p className="mt-1 text-xs text-muted-text">{booking.occasion}</p>
                          {booking.cancellationRequested && (
                            <div className="mt-2">
                              <CancellationState booking={booking} />
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <p className="text-white">{formatDate(booking.bookingDate)}</p>
                          <p className="mt-1 text-xs text-muted-text">
                            {formatTimeRange(booking.startTime, booking.endTime)}
                          </p>
                        </td>
                        <td className="px-4 py-4 font-medium text-blush">
                          {formatCurrency(booking.totalAmount)}
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge status={booking.bookingStatus} />
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge status={booking.paymentStatus} kind="payment" />
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center justify-end gap-2">
                            {canRequest && (
                              <button
                                type="button"
                                onClick={() => setCancelTarget(booking)}
                                className="cursor-pointer whitespace-nowrap rounded-full border border-charcoal-border px-3 py-1.5 text-[11px] font-medium text-muted-text transition-colors hover:border-blush/50 hover:text-blush"
                              >
                                Cancel
                              </button>
                            )}
                            <Link
                              to={`/account/bookings/${booking.bookingId}`}
                              className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-champagne/40 px-3 py-1.5 text-[11px] font-medium text-champagne-light transition-colors hover:bg-champagne hover:text-deep-black"
                            >
                              <Eye className="h-3 w-3" />
                              View
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile cards */}
          <ul className="flex flex-col gap-3 md:hidden">
            {bookings.map((booking) => {
              const canRequest =
                ['Pending', 'Confirmed'].includes(booking.bookingStatus) &&
                !booking.cancellationRequested;

              return (
                <li
                  key={booking._id}
                  className="rounded-2xl border border-charcoal-border bg-charcoal/80 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] tracking-wide text-champagne-light">
                        {booking.bookingId}
                      </p>
                      <p className="mt-1 truncate font-medium text-white">
                        {booking.selectedPackageName}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-text">{booking.occasion}</p>
                    </div>
                    <StatusBadge status={booking.bookingStatus} />
                  </div>

                  <dl className="mt-3 grid grid-cols-2 gap-2 rounded-xl border border-charcoal-border/70 bg-deep-black/30 p-3 text-xs">
                    <div>
                      <dt className="text-muted-text">Date</dt>
                      <dd className="mt-0.5 text-white">
                        {formatDate(booking.bookingDate, { withYear: false })}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-text">Time</dt>
                      <dd className="mt-0.5 text-white">
                        {formatTimeRange(booking.startTime, booking.endTime)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-text">Amount</dt>
                      <dd className="mt-0.5 font-medium text-blush">
                        {formatCurrency(booking.totalAmount)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-text">Payment</dt>
                      <dd className="mt-1">
                        <StatusBadge status={booking.paymentStatus} kind="payment" />
                      </dd>
                    </div>
                  </dl>

                  {booking.cancellationRequested && (
                    <div className="mt-3">
                      <CancellationState booking={booking} />
                    </div>
                  )}

                  <div className="mt-3 flex items-center gap-2">
                    <Link
                      to={`/account/bookings/${booking.bookingId}`}
                      className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full border border-champagne/40 px-4 text-xs font-medium text-champagne-light transition-colors hover:bg-champagne hover:text-deep-black"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View details
                    </Link>
                    {canRequest && (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(booking)}
                        className="min-h-[40px] cursor-pointer rounded-full border border-charcoal-border px-4 text-xs font-medium text-muted-text transition-colors hover:border-blush/50 hover:text-blush"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>

          {pagination && pagination.total > 0 && (
            <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-charcoal-border bg-charcoal/60 px-4 py-3 sm:flex-row">
              <p className="text-xs text-muted-text">{rangeLabel}</p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  disabled={!pagination.hasPrevPage}
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-charcoal-border text-muted-text transition-colors hover:border-champagne/40 hover:text-champagne disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-xs font-medium text-white">
                  Page {pagination.page} of {Math.max(pagination.totalPages, 1)}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((value) => value + 1)}
                  disabled={!pagination.hasNextPage}
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-charcoal-border text-muted-text transition-colors hover:border-champagne/40 hover:text-champagne disabled:cursor-not-allowed disabled:opacity-40"
                  aria-label="Next page"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      <CancellationDialog
        booking={cancelTarget}
        onClose={() => setCancelTarget(null)}
        onSubmitted={handleCancellationSubmitted}
      />
    </div>
  );
}

export default BookingHistoryPage;
