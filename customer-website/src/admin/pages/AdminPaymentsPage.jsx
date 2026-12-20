import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock3,
  CreditCard,
  RefreshCw,
  RotateCcw,
  Search,
  Wallet,
} from 'lucide-react';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { fieldClassName } from '../../components/FormField';
import { StatusBadge } from '../../components/StatusBadge';
import { useLanguage } from '../../hooks/useLanguage';
import { usePageMeta } from '../../hooks/usePageMeta';
import {
  fetchAdminBookings,
  fetchAdminRevenueStats,
  updateAdminPaymentStatus,
} from '../../services/adminService';
import { formatCurrency, formatDate, formatTimeLabel } from '../../utils/format';

const PAYMENT_FILTERS = ['All', 'Paid', 'Pending', 'Unpaid', 'Refunded'];
const PAYMENT_STATUS_VALUES = ['Unpaid', 'Pending', 'Paid', 'Refunded'];

export function AdminPaymentsPage() {
  const { language, t, tr } = useLanguage();

  usePageMeta({
    title: tr('Payments & Revenue | Admin Console', 'पेमेंट्स आणि उत्पन्न | अ‍ॅडमिन कन्सोल'),
    description: tr(
      'Track paid bookings, pending balances, refunds, and update payment statuses.',
      'भरलेले पेमेंट्स, थकीत रक्कम आणि परतावा व्यवस्थापित करा.'
    ),
  });

  const [bookings, setBookings] = useState([]);
  const [revenueSummary, setRevenueSummary] = useState(null);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState({ type: '', text: '' });
  const [busyId, setBusyId] = useState('');

  const loadPayments = useCallback(async () => {
    setError('');
    try {
      const params = { limit: 100, sort: '-createdAt' };
      if (filter !== 'All') params.paymentStatus = filter;
      if (search.trim()) params.search = search.trim();

      const [bookingsRes, revenueRes] = await Promise.all([
        fetchAdminBookings(params),
        fetchAdminRevenueStats(6).catch(() => null),
      ]);
      setBookings(bookingsRes?.data?.items || []);
      setRevenueSummary(revenueRes?.data || null);
    } catch (err) {
      setError(err.message || 'Unable to load payment records.');
    } finally {
      setLoading(false);
    }
  }, [filter, search]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadPayments();
    });
  }, [loadPayments]);

  const metrics = useMemo(() => {
    return bookings.reduce(
      (acc, booking) => {
        const amount = Number(booking.totalAmount) || 0;
        if (booking.paymentStatus === 'Paid') {
          acc.paidAmount += amount;
          acc.paidCount += 1;
        } else if (
          booking.paymentStatus === 'Refunded'
        ) {
          acc.refundedAmount += amount;
        } else if (
          ['Pending', 'Confirmed', 'Completed'].includes(booking.bookingStatus)
        ) {
          acc.outstandingAmount += amount;
        }
        return acc;
      },
      { paidAmount: 0, paidCount: 0, outstandingAmount: 0, refundedAmount: 0 }
    );
  }, [bookings]);

  const handlePaymentChange = async (bookingId, paymentStatus) => {
    setBusyId(bookingId);
    setNotice({ type: '', text: '' });
    try {
      await updateAdminPaymentStatus(bookingId, paymentStatus);
      setNotice({
        type: 'success',
        text: `Payment status updated to ${paymentStatus}.`,
      });
      await loadPayments();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.message || 'Unable to update payment status.',
      });
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne">
            {tr('Financial Ledger', 'आर्थिक नोंदवही')}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-white">
            {tr('Payments Management', 'पेमेंट व्यवस्थापन')}
          </h1>
          <p className="mt-1 text-sm text-muted-text">
            {tr(
              'Monitor collected payments, outstanding balances, and mark bookings as Paid, Pending, or Refunded. Revenue analytics strictly count Paid bookings.',
              'जमा झालेली रक्कम, थकीत रक्कम पहा आणि पेमेंट स्थिती अपडेट करा.'
            )}
          </p>
        </div>
        <Button onClick={loadPayments} variant="secondary" size="sm" disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          {tr('Refresh', 'रिफ्रेश करा')}
        </Button>
      </div>

      {error && <Alert variant="error">{error}</Alert>}
      {notice.text && <Alert variant={notice.type}>{notice.text}</Alert>}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-champagne/40 bg-champagne/10 p-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-champagne">
              {tr('6-Month Paid Revenue', '६ महिन्यांचे भरलेले उत्पन्न')}
            </span>
            <Wallet className="h-4 w-4 text-champagne" />
          </div>
          <p className="mt-2 font-display text-2xl font-semibold text-white sm:text-3xl">
            {formatCurrency(
              revenueSummary?.totalRevenue ?? metrics.paidAmount
            )}
          </p>
        </div>

        <div className="rounded-2xl border border-charcoal-border bg-deep-black/70 p-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-text">
              {tr('Paid in View', 'दिसणारे भरलेले')}
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-300" />
          </div>
          <p className="mt-2 font-display text-2xl font-semibold text-white sm:text-3xl">
            {formatCurrency(metrics.paidAmount)}
          </p>
          <p className="mt-0.5 text-[11px] text-muted-text">
            {metrics.paidCount} {tr('paid booking(s)', 'भरलेली बुकिंग्ज')}
          </p>
        </div>

        <div className="rounded-2xl border border-charcoal-border bg-deep-black/70 p-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-text">
              {tr('Pending / Unpaid Active', 'प्रलंबित / थकीत')}
            </span>
            <Clock3 className="h-4 w-4 text-champagne-light" />
          </div>
          <p className="mt-2 font-display text-2xl font-semibold text-white sm:text-3xl">
            {formatCurrency(metrics.outstandingAmount)}
          </p>
        </div>

        <div className="rounded-2xl border border-charcoal-border bg-deep-black/70 p-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-text">
              {tr('Refunded', 'परतावा')}
            </span>
            <RotateCcw className="h-4 w-4 text-blush" />
          </div>
          <p className="mt-2 font-display text-2xl font-semibold text-white sm:text-3xl">
            {formatCurrency(metrics.refundedAmount)}
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-charcoal-border bg-deep-black/70 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {PAYMENT_FILTERS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setFilter(item)}
              className={`min-h-[34px] cursor-pointer rounded-full border px-3.5 text-xs font-medium transition-colors ${
                filter === item
                  ? 'border-champagne bg-champagne text-deep-black'
                  : 'border-charcoal-border text-muted-text hover:text-white'
              }`}
            >
              {item === 'All' ? t('common.all') : t(`status.${item}`)}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr('Search booking ID, customer, phone…', 'बुकिंग क्र., ग्राहक किंवा फोन शोधा…')}
            className={`${fieldClassName} pl-10`}
          />
        </div>
      </section>

      {loading ? (
        <div className="space-y-2.5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-2xl bg-deep-black/60" />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-charcoal-border bg-deep-black/40 p-10 text-center text-sm text-muted-text">
          <CreditCard className="mx-auto mb-2 h-8 w-8 text-champagne/60" />
          {tr('No payment records match your filter.', 'या फिल्टरनुसार कोणतेही पेमेंट आढळले नाही.')}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-3xl border border-charcoal-border bg-deep-black/70">
          <table className="w-full min-w-[780px] text-left text-xs">
            <thead>
              <tr className="border-b border-charcoal-border text-[10px] uppercase tracking-[0.14em] text-muted-text">
                <th className="px-4 py-3.5">{tr('Booking ID', 'बुकिंग क्र.')}</th>
                <th className="px-4 py-3.5">{tr('Customer', 'ग्राहक')}</th>
                <th className="px-4 py-3.5">{tr('Package & Date', 'पॅकेज व तारीख')}</th>
                <th className="px-4 py-3.5">{tr('Amount', 'रक्कम')}</th>
                <th className="px-4 py-3.5">{tr('Booking Status', 'बुकिंग स्थिती')}</th>
                <th className="px-4 py-3.5">{tr('Payment Status', 'पेमेंट स्थिती')}</th>
                <th className="px-4 py-3.5 text-right">{tr('Update Payment', 'पेमेंट बदला')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal-border/60">
              {bookings.map((booking) => (
                <tr key={booking._id} className="hover:bg-charcoal/50">
                  <td className="px-4 py-3.5 font-mono text-champagne-light">
                    {booking.bookingId}
                  </td>
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-white">{booking.customerName}</p>
                    <p className="text-muted-text">{booking.phoneNumber}</p>
                  </td>
                  <td className="px-4 py-3.5 text-white/90">
                    <p>{booking.selectedPackageName}</p>
                    <p className="text-muted-text">
                      {formatDate(booking.bookingDate, { language })} · {formatTimeLabel(booking.startTime)}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 font-semibold text-champagne">
                    {formatCurrency(booking.totalAmount)}
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={booking.bookingStatus} />
                  </td>
                  <td className="px-4 py-3.5">
                    <StatusBadge status={booking.paymentStatus} kind="payment" />
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <select
                      aria-label={`Payment status for ${booking.bookingId}`}
                      disabled={busyId === booking._id}
                      value={booking.paymentStatus}
                      onChange={(e) => handlePaymentChange(booking._id, e.target.value)}
                      className="rounded-lg border border-charcoal-border bg-deep-black px-2.5 py-1.5 text-xs text-white focus:border-champagne focus:outline-none"
                    >
                      {PAYMENT_STATUS_VALUES.map((status) => (
                        <option key={status} value={status}>
                          {t(`status.${status}`)}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminPaymentsPage;
