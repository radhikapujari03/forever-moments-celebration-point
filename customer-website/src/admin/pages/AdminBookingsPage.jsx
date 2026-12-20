import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Eye,
  MessageCircle,
  RefreshCw,
  Save,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { fieldClassName } from '../../components/FormField';
import { StatusBadge } from '../../components/StatusBadge';
import { useLanguage } from '../../hooks/useLanguage';
import { usePageMeta } from '../../hooks/usePageMeta';
import {
  cancelAdminBooking,
  fetchAdminBookings,
  fetchAdminPackages,
  fetchAdminSettings,
  revokeAdminBookingToken,
  updateAdminBooking,
  updateAdminBookingStatus,
  updateAdminPaymentStatus,
} from '../../services/adminService';
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatTimeRange,
} from '../../utils/format';
import {
  buildCustomerWhatsAppUrl,
  formatSubmittedBookingWhatsAppMessage,
} from '../utils/adminWhatsApp';

const STATUS_OPTIONS = ['All', 'Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rejected'];
const PAYMENT_OPTIONS = ['Unpaid', 'Pending', 'Paid', 'Refunded'];

export function AdminBookingsPage() {
  const { language, t, tr } = useLanguage();

  usePageMeta({
    title: tr('Booking Management | Admin Console', 'बुकिंग व्यवस्थापन | अ‍ॅडमिन कन्सोल'),
    description: tr(
      'Search, filter, confirm, reject, cancel, and manage Forever Moments bookings.',
      'बुकिंग्ज शोधा, फिल्टर करा, निश्चित किंवा रद्द करा आणि व्यवस्थापित करा.'
    ),
  });

  const [bookings, setBookings] = useState([]);
  const [packages, setPackages] = useState([]);
  const [businessName, setBusinessName] = useState('Forever Moments Celebration Point');
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [packageFilter, setPackageFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState({ type: '', text: '' });
  const [busyId, setBusyId] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [selectedBooking, setSelectedBooking] = useState(null);
  const [notesDraft, setNotesDraft] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  const loadBookings = useCallback(async () => {
    setError('');
    try {
      const params = { page, limit: 15, sort: '-createdAt' };
      if (search.trim()) params.search = search.trim();
      if (statusFilter !== 'All') params.bookingStatus = statusFilter;
      if (packageFilter) params.packageId = packageFilter;
      if (dateFilter) {
        params.from = dateFilter;
        params.to = dateFilter;
      }
      const response = await fetchAdminBookings(params);
      setBookings(response.data.items || []);
      setPagination(response.data.pagination || null);
      setNowMs(Date.now());
    } catch (err) {
      setError(err.message || 'Unable to fetch bookings.');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, packageFilter, dateFilter]);

  useEffect(() => {
    Promise.resolve().then(() => {
      fetchAdminPackages()
        .then((res) => setPackages(res.data.items || []))
        .catch(() => {});
      fetchAdminSettings()
        .then((res) => {
          if (res?.data?.settings?.businessName) {
            setBusinessName(res.data.settings.businessName);
          }
        })
        .catch(() => {});
    });
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadBookings();
    });
  }, [loadBookings]);

  const openDetails = (booking) => {
    setSelectedBooking(booking);
    setNotesDraft(booking.adminNotes || '');
  };

  const replaceBooking = (updated) => {
    setBookings((prev) => prev.map((b) => (b._id === updated._id ? updated : b)));
    if (selectedBooking?._id === updated._id) {
      setSelectedBooking(updated);
      setNotesDraft(updated.adminNotes || '');
    }
  };

  const handleStatusUpdate = async (booking, nextStatus) => {
    setBusyId(booking._id);
    setNotice({ type: '', text: '' });
    try {
      const response =
        nextStatus === 'Cancelled'
          ? await cancelAdminBooking(booking._id, 'Cancelled by admin')
          : await updateAdminBookingStatus(booking._id, {
              bookingStatus: nextStatus,
            });
      replaceBooking(response.data.booking);
      setNotice({
        type: 'success',
        text: `${booking.bookingId} updated to ${nextStatus}.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.message || `Failed to update ${booking.bookingId}.`,
      });
    } finally {
      setBusyId('');
    }
  };

  const handlePaymentUpdate = async (booking, paymentStatus) => {
    setBusyId(booking._id);
    setNotice({ type: '', text: '' });
    try {
      const response = await updateAdminPaymentStatus(booking._id, paymentStatus);
      replaceBooking(response.data.booking);
      setNotice({
        type: 'success',
        text: `${booking.bookingId} payment marked ${paymentStatus}.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.message || 'Failed to update payment status.',
      });
    } finally {
      setBusyId('');
    }
  };

  const handleSaveNotes = async (event) => {
    event.preventDefault();
    if (!selectedBooking) return;
    setSavingNotes(true);
    setNotice({ type: '', text: '' });
    try {
      const response = await updateAdminBooking(selectedBooking._id, {
        adminNotes: notesDraft.trim(),
      });
      replaceBooking(response.data.booking);
      setNotice({
        type: 'success',
        text: `Internal notes saved for ${selectedBooking.bookingId}.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.message || 'Could not save admin notes.',
      });
    } finally {
      setSavingNotes(false);
    }
  };

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('All');
    setPackageFilter('');
    setDateFilter('');
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne">
            {tr('Reservations & Enquiries', 'आरक्षण आणि चौकश्या')}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-white">
            {tr('Booking Management', 'बुकिंग व्यवस्थापन')}
          </h1>
          <p className="mt-1 text-sm text-muted-text">
            {tr(
              'Confirmations re-verify live slot availability in MongoDB to prevent double booking.',
              'दुहेरी बुकिंग टाळण्यासाठी पुष्टी करण्यापूर्वी थेट स्लॉट उपलब्धता पुन्हा तपासली जाते.'
            )}
          </p>
        </div>
        <Button onClick={loadBookings} variant="secondary" size="sm" disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          {tr('Refresh', 'रिफ्रेश करा')}
        </Button>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-charcoal-border bg-charcoal/80 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={tr(
              'Search ref ID, customer name, phone or email…',
              'बुकिंग क्र., ग्राहकाचे नाव, फोन किंवा ईमेल शोधा…'
            )}
            className={`${fieldClassName} pl-10`}
          />
        </div>

        <input
          type="date"
          aria-label={tr('Filter by booking date', 'तारीखानुसार फिल्टर करा')}
          value={dateFilter}
          onChange={(e) => {
            setDateFilter(e.target.value);
            setPage(1);
          }}
          className={fieldClassName}
        />

        <select
          aria-label={tr('Filter by package', 'पॅकेजानुसार फिल्टर करा')}
          value={packageFilter}
          onChange={(e) => {
            setPackageFilter(e.target.value);
            setPage(1);
          }}
          className={fieldClassName}
        >
          <option value="">{tr('All Packages', 'सर्व पॅकेजेस')}</option>
          {packages.map((pkg) => (
            <option key={pkg._id} value={pkg._id}>
              {pkg.name}
            </option>
          ))}
        </select>

        <select
          aria-label={tr('Filter by status', 'स्थितीनुसार फिल्टर करा')}
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className={fieldClassName}
        >
          {STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {tr('Status:', 'स्थिती:')} {status === 'All' ? t('common.all') : t(`status.${status}`)}
            </option>
          ))}
        </select>

        {(search || dateFilter || packageFilter || statusFilter !== 'All') && (
          <div className="sm:col-span-2 lg:col-span-5">
            <button
              type="button"
              onClick={clearFilters}
              className="cursor-pointer text-xs font-medium text-champagne hover:underline"
            >
              {tr('Clear all filters', 'सर्व फिल्टर्स काढा')}
            </button>
          </div>
        )}
      </div>

      {notice.text && (
        <Alert variant={notice.type === 'error' ? 'error' : 'success'}>
          {notice.text}
        </Alert>
      )}
      {error && <Alert variant="error">{error}</Alert>}

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-charcoal/60" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-charcoal-border bg-charcoal/50 p-12 text-center text-sm text-muted-text">
          {tr('No bookings found for the selected filters.', 'निवडलेल्या फिल्टरनुसार कोणतेही बुकिंग सापडले नाही.')}
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((booking) => {
            const busy = busyId === booking._id;
            const holdExpired =
              booking.bookingStatus === 'Pending' &&
              booking.holdExpiresAt &&
              new Date(booking.holdExpiresAt).getTime() <= nowMs;

            return (
              <article
                key={booking._id}
                className="rounded-2xl border border-charcoal-border bg-charcoal/80 p-4 sm:p-5"
              >
                <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-champagne">
                        {booking.bookingId}
                      </span>
                      <StatusBadge status={booking.bookingStatus} />
                      <StatusBadge status={booking.paymentStatus} kind="payment" />
                      {holdExpired && (
                        <span className="rounded-full border border-amber-400/40 bg-amber-400/10 px-2.5 py-0.5 text-[10px] text-amber-200">
                          {tr('Hold expired', 'वेळ मर्यादा संपली')}
                        </span>
                      )}
                      {booking.cancellationRequested && (
                        <span className="rounded-full border border-blush/40 bg-blush/10 px-2.5 py-0.5 text-[10px] text-blush">
                          {tr('Cancellation requested', 'रद्द करण्याची विनंती')}
                        </span>
                      )}
                    </div>

                    <p className="font-display text-lg font-semibold text-white">
                      {booking.customerName}{' '}
                      <span className="font-sans text-xs font-normal text-muted-text">
                        · {booking.phoneNumber}
                        {booking.email ? ` · ${booking.email}` : ''}
                      </span>
                    </p>

                    <p className="text-xs text-muted-text">
                      <strong className="text-white">{booking.selectedPackageName}</strong>
                      {booking.packageVariantLabel ? ` (${booking.packageVariantLabel})` : ''} ·{' '}
                      {booking.occasion} · {booking.numberOfGuests} {tr('guests', 'पाहुणे')} ·{' '}
                      <strong className="text-white">{formatDate(booking.bookingDate, { language })}</strong> (
                      {formatTimeRange(booking.startTime, booking.endTime)}) ·{' '}
                      <strong className="text-champagne">
                        {formatCurrency(booking.totalAmount)}
                      </strong>
                    </p>

                    {booking.bookingStatus === 'Pending' &&
                      booking.holdExpiresAt &&
                      !holdExpired && (
                        <p className="inline-flex items-center gap-1 text-[11px] text-blush">
                          <Clock3 className="h-3 w-3" />
                          {tr('Temporary hold until', 'तात्पुरती वेळ मर्यादा:')} {formatDateTime(booking.holdExpiresAt, language)}
                        </p>
                      )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {booking.bookingStatus === 'Pending' && (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleStatusUpdate(booking, 'Confirmed')}
                          className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full bg-emerald-400 px-3.5 text-xs font-semibold text-deep-black hover:bg-emerald-300 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {tr('Confirm', 'निश्चित करा')}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleStatusUpdate(booking, 'Rejected')}
                          className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-red-400/40 px-3.5 text-xs font-medium text-red-300 hover:bg-red-400/15 disabled:opacity-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          {tr('Reject', 'नाकारा')}
                        </button>
                      </>
                    )}

                    {booking.bookingStatus === 'Confirmed' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleStatusUpdate(booking, 'Completed')}
                        className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-sky-400/50 bg-sky-400/15 px-3.5 text-xs font-semibold text-sky-200 hover:bg-sky-400/25 disabled:opacity-50"
                      >
                        {tr('Mark Completed', 'पूर्ण झाले')}
                      </button>
                    )}

                    {['Pending', 'Confirmed'].includes(booking.bookingStatus) && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleStatusUpdate(booking, 'Cancelled')}
                        className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-charcoal-border px-3.5 text-xs font-medium text-muted-text hover:border-blush/50 hover:text-blush disabled:opacity-50"
                      >
                        {tr('Cancel', 'रद्द करा')}
                      </button>
                    )}

                    <select
                      aria-label={`Payment status for ${booking.bookingId}`}
                      value={booking.paymentStatus}
                      disabled={busy}
                      onChange={(e) => handlePaymentUpdate(booking, e.target.value)}
                      className="min-h-[38px] cursor-pointer rounded-full border border-charcoal-border bg-deep-black px-3 text-xs text-white focus:border-champagne focus:outline-none"
                    >
                      {PAYMENT_OPTIONS.map((p) => (
                        <option key={p} value={p}>
                          {tr('Payment:', 'पेमेंट:')} {t(`status.${p}`)}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => openDetails(booking)}
                      className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-champagne/40 px-3.5 text-xs font-medium text-champagne hover:bg-champagne hover:text-deep-black"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      {tr('Details & Notes', 'तपशील व नोंदी')}
                    </button>

                    {booking.phoneNumber && (
                      <a
                        href={buildCustomerWhatsAppUrl(
                          booking.phoneNumber,
                          formatSubmittedBookingWhatsAppMessage(booking, businessName)
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#25D366] px-3.5 text-xs font-semibold text-[#0b1f12] hover:opacity-90"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        WhatsApp
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-between rounded-2xl border border-charcoal-border bg-charcoal/60 px-4 py-3 text-xs text-muted-text">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={!pagination.hasPrevPage}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-charcoal-border text-white disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={!pagination.hasNextPage}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-charcoal-border text-white disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Booking Details & Internal Admin Notes Modal */}
      {selectedBooking && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setSelectedBooking(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-champagne/35 bg-charcoal p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-charcoal-border pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-mono text-xs text-champagne">{selectedBooking.bookingId}</p>
                  <StatusBadge status={selectedBooking.bookingStatus} />
                  <StatusBadge status={selectedBooking.paymentStatus} kind="payment" />
                </div>
                <h2 className="mt-1 font-display text-2xl font-semibold text-white">
                  {selectedBooking.customerName}
                </h2>
                <p className="mt-0.5 text-[11px] text-muted-text">
                  Submitted {formatDateTime(selectedBooking.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                aria-label="Close booking details"
                className="cursor-pointer rounded-full border border-charcoal-border p-2 text-muted-text hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-xl border border-charcoal-border bg-deep-black/40 p-3">
                <dt className="text-muted-text">Phone &amp; Email</dt>
                <dd className="mt-1 text-sm text-white">
                  {selectedBooking.phoneNumber}
                  {selectedBooking.email ? ` · ${selectedBooking.email}` : ''}
                </dd>
              </div>
              <div className="rounded-xl border border-charcoal-border bg-deep-black/40 p-3">
                <dt className="text-muted-text">Package &amp; Guests</dt>
                <dd className="mt-1 text-sm text-white">
                  {selectedBooking.selectedPackageName} ({selectedBooking.numberOfGuests} guests)
                </dd>
              </div>
              <div className="rounded-xl border border-charcoal-border bg-deep-black/40 p-3">
                <dt className="text-muted-text">Date &amp; Time</dt>
                <dd className="mt-1 text-sm text-white">
                  {formatDate(selectedBooking.bookingDate)} ·{' '}
                  {formatTimeRange(selectedBooking.startTime, selectedBooking.endTime)}
                </dd>
              </div>
              <div className="rounded-xl border border-charcoal-border bg-deep-black/40 p-3">
                <dt className="text-muted-text">Pricing Breakdown</dt>
                <dd className="mt-1 text-sm text-champagne">
                  {formatCurrency(selectedBooking.totalAmount)} (Base{' '}
                  {formatCurrency(selectedBooking.baseAmount)} + Add-ons{' '}
                  {formatCurrency(selectedBooking.addOnAmount)})
                </dd>
              </div>
            </dl>

            {selectedBooking.cakePreference && (
              <p className="mt-3 text-xs text-muted-text">
                <strong className="text-white">Cake preference:</strong>{' '}
                {selectedBooking.cakePreference}
              </p>
            )}
            {selectedBooking.customerMessage && (
              <p className="mt-2 text-xs text-muted-text">
                <strong className="text-white">Customer message:</strong>{' '}
                {selectedBooking.customerMessage}
              </p>
            )}
            {selectedBooking.cancellationRequested && (
              <p className="mt-2 text-xs text-blush">
                <strong className="text-white">Cancellation requested:</strong>{' '}
                {selectedBooking.cancellationReason || 'No reason specified'}
              </p>
            )}
            {selectedBooking.bookingStatus === 'Pending' && selectedBooking.holdExpiresAt && (
              <p className="mt-2 text-xs text-champagne-light">
                <strong className="text-white">Slot hold policy:</strong>{' '}
                {new Date(selectedBooking.holdExpiresAt).getTime() <= nowMs
                  ? `Expired at ${formatDateTime(selectedBooking.holdExpiresAt)}`
                  : `Active until ${formatDateTime(selectedBooking.holdExpiresAt)}`}
              </p>
            )}
            {selectedBooking.additionalServices?.length > 0 && (
              <div className="mt-3 text-xs">
                <strong className="text-white">Add-ons:</strong>{' '}
                <span className="text-muted-text">
                  {selectedBooking.additionalServices
                    .map(
                      (s) =>
                        `${s.name} (${
                          s.pricingType === 'included'
                            ? 'Included'
                            : s.pricingType === 'quote'
                              ? 'Quote'
                              : formatCurrency(s.price)
                        })`
                    )
                    .join(', ')}
                </span>
              </div>
            )}

            <form onSubmit={handleSaveNotes} className="mt-5 space-y-3 border-t border-charcoal-border pt-4">
              <label
                htmlFor="admin-booking-notes"
                className="block text-xs font-medium uppercase tracking-[0.14em] text-muted-text"
              >
                Internal Admin Notes
              </label>
              <textarea
                id="admin-booking-notes"
                rows={3}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="Add internal verification notes, deposit details, or team instructions…"
                className={fieldClassName}
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={async () => {
                    try {
                      await revokeAdminBookingToken(selectedBooking._id);
                      setNotice({
                        type: 'success',
                        text: `Private status token revoked for ${selectedBooking.bookingId}.`,
                      });
                    } catch (err) {
                      setNotice({
                        type: 'error',
                        text: err.message || 'Unable to revoke private status token.',
                      });
                    }
                  }}
                >
                  Revoke Private Link
                </Button>
                <div className="flex gap-2">
                  <Button type="button" variant="secondary" size="sm" onClick={() => setSelectedBooking(null)}>
                    Close
                  </Button>
                  <Button type="submit" variant="primary" size="sm" disabled={savingNotes}>
                    <Save className="h-3.5 w-3.5" />
                    {savingNotes ? 'Saving…' : 'Save notes'}
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminBookingsPage;
