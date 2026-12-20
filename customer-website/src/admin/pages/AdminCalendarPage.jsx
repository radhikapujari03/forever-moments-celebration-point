import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { fieldClassName } from '../../components/FormField';
import { StatusBadge } from '../../components/StatusBadge';
import { useLanguage } from '../../hooks/useLanguage';
import { usePageMeta } from '../../hooks/usePageMeta';
import {
  fetchAdminBookings,
  fetchAdminDayAvailability,
  fetchAdminMonthAvailability,
  fetchAdminPackages,
  updateAdminBookingStatus,
} from '../../services/adminService';
import {
  formatCurrency,
  formatDate,
  formatTimeLabel,
  formatTimeRange,
  toDateInputValue,
} from '../../utils/format';

const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_MR = ['रवि', 'सोम', 'मंगळ', 'बुध', 'गुरु', 'शुक्र', 'शनि'];

function monthLabel(month, language = 'en') {
  const [year, monthNumber] = String(month).split('-').map(Number);
  return new Date(Date.UTC(year, monthNumber - 1, 1)).toLocaleDateString(
    language === 'mr' ? 'mr-IN' : 'en-IN',
    {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }
  );
}

export function AdminCalendarPage() {
  const { language, tr } = useLanguage();
  const weekdays = language === 'mr' ? WEEKDAYS_MR : WEEKDAYS_EN;

  usePageMeta({
    title: tr('Calendar & Schedule | Admin Console', 'कॅलेंडर व वेळापत्रक | अ‍ॅडमिन कन्सोल'),
    description: tr(
      'Monthly venue calendar, daily booking schedule, confirmed slots, pending enquiries, and slot availability.',
      'मासिक कॅलेंडर, दैनिक वेळापत्रक, निश्चित स्लॉट्स आणि प्रलंबित चौकश्या पहा.'
    ),
  });

  const [todayDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [month, setMonth] = useState(() => todayDate.slice(0, 7));
  const [selectedDate, setSelectedDate] = useState(() => todayDate);

  const [packages, setPackages] = useState([]);
  const [packageId, setPackageId] = useState('');

  const [monthDays, setMonthDays] = useState([]);
  const [monthBookings, setMonthBookings] = useState([]);
  const [dayAvailability, setDayAvailability] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState({ type: '', text: '' });
  const [busyId, setBusyId] = useState('');

  useEffect(() => {
    Promise.resolve().then(() => {
      fetchAdminPackages()
        .then((res) => {
          const items = res.data.items || [];
          setPackages(items);
          if (items[0]) setPackageId(items[0]._id);
        })
        .catch(() => {});
    });
  }, []);

  const loadMonthData = useCallback(async () => {
    setError('');
    const [year, monthNumber] = month.split('-').map(Number);
    const start = `${month}-01`;
    const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
    const end = `${month}-${String(lastDay).padStart(2, '0')}`;

    try {
      const [availRes, bookingsRes] = await Promise.all([
        fetchAdminMonthAvailability({
          month,
          ...(packageId ? { packageId } : {}),
        }),
        fetchAdminBookings({
          from: start,
          to: end,
          limit: 250,
          sort: 'bookingDate',
        }),
      ]);
      setMonthDays(availRes.data.days || []);
      setMonthBookings(bookingsRes.data.items || []);
    } catch (err) {
      setError(err.message || 'Failed to load calendar availability.');
    } finally {
      setLoading(false);
    }
  }, [month, packageId]);

  const loadDaySlots = useCallback(async () => {
    if (!selectedDate) return;
    try {
      const res = await fetchAdminDayAvailability({
        date: selectedDate,
        ...(packageId ? { packageId } : {}),
      });
      setDayAvailability(res.data);
    } catch {
      setDayAvailability(null);
    }
  }, [selectedDate, packageId]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadMonthData();
    });
  }, [loadMonthData]);

  useEffect(() => {
    Promise.resolve().then(() => {
      loadDaySlots();
    });
  }, [loadDaySlots]);

  const bookingsByDay = useMemo(() => {
    const map = new Map();
    monthBookings.forEach((b) => {
      const key = toDateInputValue(b.bookingDate);
      const list = map.get(key) || [];
      list.push(b);
      map.set(key, list);
    });
    return map;
  }, [monthBookings]);

  const selectedDayBookings = useMemo(
    () =>
      (bookingsByDay.get(selectedDate) || []).sort((a, b) =>
        a.startTime.localeCompare(b.startTime)
      ),
    [bookingsByDay, selectedDate]
  );

  const confirmedList = selectedDayBookings.filter((b) =>
    ['Confirmed', 'Completed'].includes(b.bookingStatus)
  );
  const pendingList = selectedDayBookings.filter(
    (b) => b.bookingStatus === 'Pending'
  );

  const handleQuickStatus = async (booking, nextStatus) => {
    setBusyId(booking._id);
    setNotice({ type: '', text: '' });
    try {
      await updateAdminBookingStatus(booking._id, { bookingStatus: nextStatus });
      setNotice({
        type: 'success',
        text: `${booking.bookingId} updated to ${nextStatus}.`,
      });
      await Promise.all([loadMonthData(), loadDaySlots()]);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.message || `Could not update ${booking.bookingId}.`,
      });
    } finally {
      setBusyId('');
    }
  };

  const [year, monthNumber] = month.split('-').map(Number);
  const firstWeekday = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const dayLookup = new Map(monthDays.map((d) => [d.date, d]));

  const cells = [];
  for (let i = 0; i < firstWeekday; i += 1) cells.push({ blank: true, key: `b-${i}` });
  for (let d = 1; d <= daysInMonth; d += 1) {
    const key = `${month}-${String(d).padStart(2, '0')}`;
    const dayBookings = bookingsByDay.get(key) || [];
    const confirmedCount = dayBookings.filter((b) =>
      ['Confirmed', 'Completed'].includes(b.bookingStatus)
    ).length;
    const pendingCount = dayBookings.filter((b) => b.bookingStatus === 'Pending').length;
    cells.push({
      key,
      dayNumber: d,
      info: dayLookup.get(key) || null,
      confirmedCount,
      pendingCount,
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne">
            {tr('Schedule & Slots', 'वेळापत्रक आणि स्लॉट्स')}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-white">
            {tr('Venue Calendar', 'हॉल कॅलेंडर')}
          </h1>
          <p className="mt-1 text-sm text-muted-text">
            {tr(
              'Inspect monthly bookings, confirmed reservations, pending enquiries, and open slots.',
              'मासिक बुकिंग्ज, निश्चित आरक्षण, प्रलंबित चौकश्या आणि रिकामे स्लॉट्स पहा.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label={tr('Preview slot duration for package', 'पॅकेज कालावधी निवडा')}
            value={packageId}
            onChange={(e) => setPackageId(e.target.value)}
            className={`${fieldClassName} sm:w-52`}
          >
            <option value="">{tr('Default Slot Interval', 'डीफॉल्ट स्लॉट अंतर')}</option>
            {packages.map((pkg) => (
              <option key={pkg._id} value={pkg._id}>
                {pkg.name} ({pkg.durationMinutes}m)
              </option>
            ))}
          </select>
          <Button
            onClick={() => {
              loadMonthData();
              loadDaySlots();
            }}
            variant="secondary"
            size="sm"
            disabled={loading}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            {tr('Refresh', 'रिफ्रेश करा')}
          </Button>
        </div>
      </div>

      {error && <Alert variant="error">{error}</Alert>}
      {notice.text && (
        <Alert variant={notice.type === 'error' ? 'error' : 'success'}>
          {notice.text}
        </Alert>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.25fr_1fr]">
        {/* Monthly Calendar */}
        <section className="rounded-3xl border border-charcoal-border bg-charcoal/80 p-5">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                const next = new Date(Date.UTC(year, monthNumber - 2, 1));
                setMonth(next.toISOString().slice(0, 7));
              }}
              aria-label="Previous month"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-charcoal-border text-white hover:border-champagne"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <h2 className="font-display text-xl font-semibold text-white">
              {monthLabel(month, language)}
            </h2>
            <button
              type="button"
              onClick={() => {
                const next = new Date(Date.UTC(year, monthNumber, 1));
                setMonth(next.toISOString().slice(0, 7));
              }}
              aria-label={tr('Next month', 'पुढील महिना')}
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-charcoal-border text-white hover:border-champagne"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase tracking-wider text-muted-text">
            {weekdays.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>

          <div className="mt-2 grid grid-cols-7 gap-1.5">
            {cells.map((cell) => {
              if (cell.blank) return <span key={cell.key} />;
              const isSelected = cell.key === selectedDate;
              const isHoliday = cell.info?.reason === 'holiday';
              const isClosed = cell.info?.reason === 'closed';

              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => setSelectedDate(cell.key)}
                  className={`flex min-h-[60px] cursor-pointer flex-col items-center justify-between rounded-xl border p-1.5 text-xs transition-colors ${
                    isSelected
                      ? 'border-champagne bg-champagne text-deep-black'
                      : isHoliday || isClosed
                        ? 'border-charcoal-border/50 bg-deep-black/30 text-muted-text/60'
                        : 'border-charcoal-border bg-deep-black/60 text-white hover:border-champagne/60'
                  }`}
                >
                  <span className="font-semibold">{cell.dayNumber}</span>
                  <div className="flex flex-wrap justify-center gap-1">
                    {cell.confirmedCount > 0 && (
                      <span
                        className={`rounded-full px-1.5 text-[9px] font-bold ${
                          isSelected
                            ? 'bg-deep-black text-emerald-300'
                            : 'bg-emerald-400/20 text-emerald-300'
                        }`}
                        title="Confirmed bookings"
                      >
                        {cell.confirmedCount}C
                      </span>
                    )}
                    {cell.pendingCount > 0 && (
                      <span
                        className={`rounded-full px-1.5 text-[9px] font-bold ${
                          isSelected
                            ? 'bg-deep-black text-champagne'
                            : 'bg-champagne/20 text-champagne-light'
                        }`}
                        title="Pending enquiries"
                      >
                        {cell.pendingCount}P
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap gap-4 border-t border-charcoal-border pt-3 text-[11px] text-muted-text">
            <span className="inline-flex items-center gap-1.5">
              <span className="rounded-full bg-emerald-400/20 px-1.5 text-[10px] font-bold text-emerald-300">
                C
              </span>
              {tr('Confirmed bookings', 'निश्चित बुकिंग्ज')}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="rounded-full bg-champagne/20 px-1.5 text-[10px] font-bold text-champagne-light">
                P
              </span>
              {tr('Pending enquiries', 'प्रलंबित चौकश्या')}
            </span>
          </div>
        </section>

        {/* Daily Schedule & Slots */}
        <section className="space-y-4 rounded-3xl border border-charcoal-border bg-charcoal/80 p-5">
          <div>
            <p className="text-[10px] uppercase tracking-[0.18em] text-champagne">
              {tr('Daily Booking Schedule', 'दैनिक बुकिंग वेळापत्रक')}
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold text-white">
              {formatDate(selectedDate, { language })}
            </h2>
            {dayAvailability && (
              <p className="mt-0.5 text-xs text-muted-text">
                {dayAvailability.bookable
                  ? `${tr('Open', 'खुले')} ${formatTimeLabel(dayAvailability.businessHours?.openTime)} – ${formatTimeLabel(dayAvailability.businessHours?.closeTime)}`
                  : dayAvailability.message || tr('Closed', 'बंद')}
              </p>
            )}
          </div>

          {/* Confirmed Bookings */}
          <div>
            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {tr('Confirmed Bookings', 'निश्चित बुकिंग्ज')} ({confirmedList.length})
            </h3>
            {confirmedList.length === 0 ? (
              <p className="mt-2 rounded-xl border border-dashed border-charcoal-border bg-deep-black/30 p-3 text-xs text-muted-text">
                {tr('No confirmed bookings on this date.', 'या तारखेला कोणतेही निश्चित बुकिंग नाही.')}
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {confirmedList.map((b) => (
                  <li
                    key={b._id}
                    className="rounded-xl border border-emerald-400/30 bg-emerald-400/5 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-emerald-300">{b.bookingId}</span>
                      <StatusBadge status={b.bookingStatus} />
                    </div>
                    <p className="mt-1 font-medium text-white">
                      {formatTimeRange(b.startTime, b.endTime)} · {b.customerName}
                    </p>
                    <p className="text-muted-text">
                      {b.selectedPackageName} · {b.numberOfGuests} guests ·{' '}
                      {formatCurrency(b.totalAmount)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Pending Enquiries */}
          <div>
            <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-champagne">
              <Clock3 className="h-3.5 w-3.5" />
              {tr('Pending Enquiries', 'प्रलंबित चौकश्या')} ({pendingList.length})
            </h3>
            {pendingList.length === 0 ? (
              <p className="mt-2 rounded-xl border border-dashed border-charcoal-border bg-deep-black/30 p-3 text-xs text-muted-text">
                {tr('No pending enquiries on this date.', 'या तारखेला कोणतीही प्रलंबित चौकशी नाही.')}
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {pendingList.map((b) => (
                  <li
                    key={b._id}
                    className="rounded-xl border border-champagne/35 bg-champagne/5 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-champagne">{b.bookingId}</span>
                      <StatusBadge status={b.bookingStatus} />
                    </div>
                    <p className="mt-1 font-medium text-white">
                      {formatTimeRange(b.startTime, b.endTime)} · {b.customerName}
                    </p>
                    <p className="text-muted-text">
                      {b.selectedPackageName} · {b.phoneNumber} · {formatCurrency(b.totalAmount)}
                    </p>
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        disabled={busyId === b._id}
                        onClick={() => handleQuickStatus(b, 'Confirmed')}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-emerald-400 px-3 py-1 text-[11px] font-semibold text-deep-black hover:bg-emerald-300 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3 w-3" /> {tr('Confirm', 'निश्चित करा')}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === b._id}
                        onClick={() => handleQuickStatus(b, 'Rejected')}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-red-400/40 px-3 py-1 text-[11px] font-medium text-red-300 hover:bg-red-400/10 disabled:opacity-50"
                      >
                        <XCircle className="h-3 w-3" /> {tr('Reject', 'नाकारा')}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Available & Occupied Time Slots */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-text">
              {tr('Available & Occupied Time Slots', 'उपलब्ध आणि आरक्षित वेळ स्लॉट्स')}
            </h3>
            {!dayAvailability?.bookable ? (
              <p className="mt-2 rounded-xl border border-charcoal-border bg-deep-black/40 p-3 text-xs text-muted-text">
                {dayAvailability?.message || tr('No bookable slots on this date.', 'या तारखेला स्लॉट्स उपलब्ध नाहीत.')}
              </p>
            ) : (
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {(dayAvailability.slots || []).map((slot) => (
                  <div
                    key={slot.startTime}
                    className={`rounded-xl border px-2.5 py-2 text-center text-[11px] ${
                      slot.available
                        ? 'border-emerald-400/35 bg-emerald-400/10 text-emerald-200'
                        : 'border-charcoal-border bg-deep-black/50 text-muted-text/60'
                    }`}
                  >
                    <p className="font-semibold">{formatTimeLabel(slot.startTime)}</p>
                    <p className="text-[10px]">
                      {slot.available ? tr('Available', 'उपलब्ध') : slot.reason || tr('Occupied', 'आरक्षित')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default AdminCalendarPage;
