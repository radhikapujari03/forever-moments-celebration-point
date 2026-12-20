import { useCallback, useEffect, useState } from 'react';
import { Eye, Mail, Phone, RefreshCw, Search, UserRound, X } from 'lucide-react';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { fieldClassName } from '../../components/FormField';
import { StatusBadge } from '../../components/StatusBadge';
import { useLanguage } from '../../hooks/useLanguage';
import { usePageMeta } from '../../hooks/usePageMeta';
import {
  fetchAdminCustomerBookings,
  fetchAdminCustomers,
} from '../../services/adminService';
import { formatCurrency, formatDate, formatTimeRange } from '../../utils/format';

export function AdminCustomersPage() {
  const { language, tr } = useLanguage();

  usePageMeta({
    title: tr('Customers | Admin Console', 'ग्राहक | अ‍ॅडमिन कन्सोल'),
    description: tr(
      'Search registered customers, inspect details, and review booking history.',
      'नोंदणीकृत ग्राहक शोधा, तपशील पहा आणि बुकिंग इतिहास तपासा.'
    ),
  });

  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const loadCustomers = useCallback(async () => {
    setError('');
    try {
      const res = await fetchAdminCustomers({
        limit: 50,
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      setCustomers(res.data.items || []);
    } catch (err) {
      setError(err.message || 'Unable to load customers.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadCustomers();
    });
  }, [loadCustomers]);

  const openCustomerHistory = async (customer) => {
    setSelectedCustomer(customer);
    setHistoryLoading(true);
    try {
      const res = await fetchAdminCustomerBookings(
        customer.customerKey || customer._id
      );
      setHistory(res.data.items || []);
    } catch {
      setHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne">
            {tr('Directory', 'निर्देशिका')}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-white">
            {tr('Customer Management', 'ग्राहक व्यवस्थापन')}
          </h1>
          <p className="mt-1 text-sm text-muted-text">
            {tr(
              'Search customers by name, phone, or email and view their complete booking history.',
              'नाव, फोन किंवा ईमेलनुसार ग्राहक शोधा आणि त्यांचा संपूर्ण बुकिंग इतिहास पहा.'
            )}
          </p>
        </div>
        <Button onClick={loadCustomers} variant="secondary" size="sm" disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          {tr('Refresh', 'रिफ्रेश करा')}
        </Button>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={tr('Search customer by name or phone…', 'नाव किंवा फोन नंबरनुसार शोधा…')}
          className={`${fieldClassName} pl-10`}
        />
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {loading ? (
        <div className="space-y-2.5">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-2xl bg-charcoal/60" />
          ))}
        </div>
      ) : customers.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-charcoal-border bg-charcoal/50 p-10 text-center text-sm text-muted-text">
          {tr('No customers found.', 'कोणतेही ग्राहक सापडले नाहीत.')}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-charcoal-border bg-charcoal/80">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead>
                <tr className="border-b border-charcoal-border bg-deep-black/40 text-[10px] uppercase tracking-[0.14em] text-muted-text">
                  <th className="px-5 py-3.5">{tr('Customer', 'ग्राहक')}</th>
                  <th className="px-4 py-3.5">{tr('Phone', 'फोन')}</th>
                  <th className="px-4 py-3.5">{tr('Email', 'ईमेल')}</th>
                  <th className="px-4 py-3.5">{tr('Bookings', 'बुकिंग्ज')}</th>
                  <th className="px-4 py-3.5">{tr('Paid Spend', 'भरलेली रक्कम')}</th>
                  <th className="px-4 py-3.5">{tr('Joined', 'नोंदणी तारीख')}</th>
                  <th className="px-4 py-3.5 text-right">{tr('History', 'इतिहास')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal-border/60">
                {customers.map((c) => (
                  <tr key={c._id} className="hover:bg-deep-black/30">
                    <td className="px-5 py-3.5 font-medium text-white">
                      {c.fullName}
                    </td>
                    <td className="px-4 py-3.5 text-white/90">{c.phone || '—'}</td>
                    <td className="px-4 py-3.5 text-muted-text">{c.email}</td>
                    <td className="px-4 py-3.5 text-white">{c.bookingCount ?? 0}</td>
                    <td className="px-4 py-3.5 font-medium text-champagne">
                      {formatCurrency(c.paidTotal ?? 0)}
                    </td>
                    <td className="px-4 py-3.5 text-muted-text">
                      {formatDate(c.createdAt, { language })}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openCustomerHistory(c)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-champagne/40 px-3 py-1.5 text-[11px] font-medium text-champagne hover:bg-champagne hover:text-deep-black"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        {tr('View', 'पहा')}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedCustomer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setSelectedCustomer(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-champagne/35 bg-charcoal p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-charcoal-border pb-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-champagne">
                  {tr('Customer Profile', 'ग्राहक प्रोफाइल')}
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-white">
                  {selectedCustomer.fullName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                aria-label={tr('Close customer profile', 'प्रोफाइल बंद करा')}
                className="cursor-pointer rounded-full border border-charcoal-border p-2 text-muted-text hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid gap-3 text-xs sm:grid-cols-3">
              <div className="flex items-center gap-2 rounded-xl border border-charcoal-border bg-deep-black/40 p-3">
                <Phone className="h-4 w-4 text-champagne" />
                <span>{selectedCustomer.phone || tr('No phone', 'फोन नाही')}</span>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-charcoal-border bg-deep-black/40 p-3 sm:col-span-2">
                <Mail className="h-4 w-4 text-champagne" />
                <span className="truncate">{selectedCustomer.email}</span>
              </div>
            </div>

            <h3 className="mt-5 flex items-center gap-2 font-display text-lg font-semibold text-white">
              <UserRound className="h-4 w-4 text-champagne" />
              {tr('Booking History', 'बुकिंग इतिहास')} ({history.length})
            </h3>

            {historyLoading ? (
              <div className="mt-3 h-28 animate-pulse rounded-2xl bg-deep-black/40" />
            ) : history.length === 0 ? (
              <p className="mt-3 rounded-2xl border border-dashed border-charcoal-border bg-deep-black/30 p-6 text-center text-xs text-muted-text">
                {tr('No bookings found for this customer yet.', 'या ग्राहकासाठी अद्याप कोणतेही बुकिंग नाही.')}
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {history.map((b) => (
                  <li
                    key={b._id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-charcoal-border bg-deep-black/40 p-3 text-xs"
                  >
                    <div>
                      <p className="font-mono text-champagne-light">{b.bookingId}</p>
                      <p className="mt-0.5 font-medium text-white">
                        {b.selectedPackageName} · {b.occasion}
                      </p>
                      <p className="text-muted-text">
                        {formatDate(b.bookingDate, { language })} · {formatTimeRange(b.startTime, b.endTime)}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <div className="flex gap-1.5">
                        <StatusBadge status={b.bookingStatus} />
                        <StatusBadge status={b.paymentStatus} kind="payment" />
                      </div>
                      <span className="font-semibold text-champagne">
                        {formatCurrency(b.totalAmount)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminCustomersPage;
