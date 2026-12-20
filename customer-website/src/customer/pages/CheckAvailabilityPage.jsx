import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Sparkles,
  Users,
} from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import { usePageMeta } from '../../hooks/usePageMeta';
import {
  fetchAvailabilityConfig,
  fetchDayAvailability,
  fetchMonthAvailability,
  fetchPackages,
} from '../../services/publicService';
import { formatCurrency, formatDate, formatTimeLabel, formatTimeRange } from '../../utils/format';
import { mapApiPackage } from '../../utils/packageDisplay';
import { Alert, Button, SectionHeading } from '../components';
import { BookingCalendar } from '../components/booking/BookingCalendar';

const currentMonthKey = () => new Date().toISOString().slice(0, 7);

export function CheckAvailabilityPage() {
  const { language, tr } = useLanguage();

  usePageMeta({
    title: tr(
      'Check Availability | Forever Moments Celebration Point',
      'उपलब्धता तपासा | फॉरेव्हर मोमेंट्स सेलिब्रेशन पॉईंट'
    ),
    description: tr(
      'Inspect live celebration date and time slot availability across Standard, Premium, and Platinum packages.',
      'स्टँडर्ड, प्रीमियम आणि प्लॅटिनम पॅकेजेससाठी थेट तारीख व वेळ स्लॉट उपलब्धता तपासा.'
    ),
  });

  const navigate = useNavigate();
  const [packages, setPackages] = useState([]);
  const [packageId, setPackageId] = useState('');
  const [availabilityConfig, setAvailabilityConfig] = useState({
    timezone: 'Asia/Kolkata',
    bookingHorizonDays: 90,
    isAcceptingBookings: true,
    openTime: '',
    closeTime: '',
    bufferMinutes: 0,
    pendingHoldMinutes: 30,
  });
  const [setupLoading, setSetupLoading] = useState(true);
  const [setupError, setSetupError] = useState('');

  const [month, setMonth] = useState(currentMonthKey);
  const [monthDays, setMonthDays] = useState([]);
  const [monthLoading, setMonthLoading] = useState(false);
  const [monthError, setMonthError] = useState('');

  const [selectedDate, setSelectedDate] = useState('');
  const [dayData, setDayData] = useState(null);
  const [dayLoading, setDayLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [refreshCounter, setRefreshCounter] = useState(0);

  const loadInitialSetup = useCallback(async () => {
    setSetupLoading(true);
    setSetupError('');
    try {
      const [pkgResponse, configResponse] = await Promise.all([
        fetchPackages(),
        fetchAvailabilityConfig().catch(() => null),
      ]);
      const items = pkgResponse?.data?.items || [];
      setPackages(items);
      if (items.length > 0) {
        setPackageId((prev) => prev || String(items[0]._id));
      }
      if (configResponse?.data?.settings) {
        setAvailabilityConfig((prev) => ({
          ...prev,
          ...configResponse.data.settings,
        }));
      }
    } catch (error) {
      setSetupError(
        error?.message || 'Unable to load availability calendar right now.'
      );
    } finally {
      setSetupLoading(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => {
      loadInitialSetup();
    });
  }, [loadInitialSetup]);

  useEffect(() => {
    if (!packageId) return undefined;
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) setMonthLoading(true);
    });
    fetchMonthAvailability({ month, packageId })
      .then((res) => {
        if (cancelled) return;
        setMonthDays(res?.data?.days || []);
        setMonthError('');
      })
      .catch((error) => {
        if (!cancelled) {
          setMonthDays([]);
          setMonthError(error?.message || 'Unable to load monthly availability.');
        }
      })
      .finally(() => {
        if (!cancelled) setMonthLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [packageId, month, refreshCounter]);

  useEffect(() => {
    if (!packageId || !selectedDate) return undefined;
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) setDayLoading(true);
    });
    fetchDayAvailability({ date: selectedDate, packageId })
      .then((res) => {
        if (cancelled) return;
        setDayData(res?.data || null);
        setSelectedSlot((current) => {
          if (!current) return null;
          const stillOpen = (res?.data?.slots || []).find(
            (slot) => slot.startTime === current.startTime && slot.available
          );
          return stillOpen ? current : null;
        });
      })
      .catch((error) => {
        if (!cancelled) {
          setDayData(null);
          setMonthError(error?.message || 'Unable to load time slots for this day.');
        }
      })
      .finally(() => {
        if (!cancelled) setDayLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [packageId, selectedDate, refreshCounter]);

  const selectedPackage = useMemo(
    () => packages.find((pkg) => String(pkg._id) === packageId) || null,
    [packages, packageId]
  );
  const selectedDisplay = useMemo(
    () => (selectedPackage ? mapApiPackage(selectedPackage) : null),
    [selectedPackage]
  );

  const handleReserveSelected = () => {
    const params = new URLSearchParams();
    if (packageId) params.set('package', packageId);
    if (selectedDate) params.set('date', selectedDate);
    if (selectedSlot?.startTime) params.set('time', selectedSlot.startTime);
    navigate(`/book?${params.toString()}`);
  };

  return (
    <div className="py-14 sm:py-20">
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={tr('Live Schedule', 'थेट वेळापत्रक')}
          title={tr('Check Slot Availability', 'स्लॉट उपलब्धता तपासा')}
          subtitle={tr(
            'Select a package to inspect open celebration dates and real-time time slots before booking.',
            'बुकिंगपूर्वी उपलब्ध तारखा आणि थेट वेळ स्लॉट्स पाहण्यासाठी पॅकेज निवडा.'
          )}
        />

        {setupLoading ? (
          <div className="mt-12 grid gap-6 lg:grid-cols-12">
            <div className="h-[420px] animate-pulse rounded-3xl border border-charcoal-border bg-charcoal/70 lg:col-span-7" />
            <div className="h-[420px] animate-pulse rounded-3xl border border-charcoal-border bg-charcoal/70 lg:col-span-5" />
          </div>
        ) : setupError && packages.length === 0 ? (
          <div className="mx-auto mt-12 max-w-xl space-y-4 text-center">
            <Alert variant="error">{setupError}</Alert>
            <Button onClick={loadInitialSetup} variant="secondary" size="sm">
              <RefreshCw className="h-4 w-4" />
              {tr('Retry', 'पुन्हा प्रयत्न करा')}
            </Button>
          </div>
        ) : packages.length === 0 ? (
          <div className="mx-auto mt-12 max-w-xl rounded-3xl border border-charcoal-border bg-charcoal/70 p-8 text-center text-sm text-muted-text">
            {tr(
              'No active celebration packages are available yet. Please check back later.',
              'सध्या कोणतेही सक्रिय सेलिब्रेशन पॅकेजेस उपलब्ध नाहीत. कृपया नंतर पुन्हा तपासा.'
            )}
          </div>
        ) : (
          <div className="mt-12 space-y-8">
            <div className="grid gap-3 sm:grid-cols-3">
              {packages.map((pkg) => {
                const display = mapApiPackage(pkg);
                const active = String(pkg._id) === packageId;
                return (
                  <button
                    key={pkg._id}
                    type="button"
                    onClick={() => {
                      setPackageId(String(pkg._id));
                      setSelectedSlot(null);
                    }}
                    className={`cursor-pointer rounded-2xl border p-4 text-left transition-all ${
                      active
                        ? 'border-champagne bg-champagne/10 shadow-lg shadow-champagne/10'
                        : 'border-charcoal-border bg-charcoal/70 hover:border-champagne/45'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-display text-xl font-semibold text-white">
                        {display.name}
                      </span>
                      <span className="text-sm font-semibold text-champagne">
                        {formatCurrency(display.price)}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted-text">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-champagne" />
                        {display.audience}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock3 className="h-3.5 w-3.5 text-champagne" />
                        {display.duration}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {monthError && <Alert variant="error">{monthError}</Alert>}

            <div className="grid gap-6 lg:grid-cols-12">
              <div className="rounded-3xl border border-charcoal-border bg-charcoal/70 p-5 sm:p-6 lg:col-span-7">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-white">
                      {tr('Select a Date', 'तारीख निवडा')}
                    </h2>
                    {availabilityConfig.openTime && availabilityConfig.closeTime && (
                      <p className="mt-0.5 text-xs text-muted-text">
                        {tr('Operating hours:', 'कामाची वेळ:')} {formatTimeLabel(availabilityConfig.openTime)} –{' '}
                        {formatTimeLabel(availabilityConfig.closeTime)}
                      </p>
                    )}
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setRefreshCounter((c) => c + 1)}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    {tr('Refresh', 'रिफ्रेश करा')}
                  </Button>
                </div>

                <BookingCalendar
                  month={month}
                  days={monthDays}
                  selectedDate={selectedDate}
                  onSelectDate={(date) => {
                    setSelectedDate(date);
                    setSelectedSlot(null);
                  }}
                  onMonthChange={(nextMonth) => {
                    setMonth(nextMonth);
                    setSelectedDate('');
                    setSelectedSlot(null);
                  }}
                  loading={monthLoading}
                  timezone={availabilityConfig.timezone}
                  bookingHorizonDays={availabilityConfig.bookingHorizonDays}
                  isAcceptingBookings={availabilityConfig.isAcceptingBookings}
                />
              </div>

              <div className="flex flex-col justify-between rounded-3xl border border-charcoal-border bg-charcoal/70 p-5 sm:p-6 lg:col-span-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-2xl font-semibold text-white">
                      {tr('Available Slots', 'उपलब्ध वेळ स्लॉट्स')}
                    </h2>
                    {selectedDate && (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-champagne/30 bg-deep-black px-3 py-1 text-xs text-champagne">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {formatDate(selectedDate, { language })}
                      </span>
                    )}
                  </div>

                  {!selectedDate ? (
                    <div className="mt-6 rounded-2xl border border-dashed border-charcoal-border bg-deep-black/50 p-6 text-center text-sm text-muted-text">
                      {tr(
                        'Choose a highlighted date on the calendar to view open and occupied time slots for',
                        'पुढील पॅकेजसाठी उपलब्ध आणि आरक्षित वेळ स्लॉट्स पाहण्यासाठी कॅलेंडरवरील तारीख निवडा:'
                      )}{' '}
                      <strong className="text-white">
                        {selectedDisplay?.name || tr('your selected package', 'निवडलेले पॅकेज')}
                      </strong>
                      .
                    </div>
                  ) : dayLoading ? (
                    <div className="mt-6 grid grid-cols-2 gap-2.5">
                      {[1, 2, 3, 4].map((i) => (
                        <div
                          key={i}
                          className="h-16 animate-pulse rounded-xl border border-charcoal-border bg-deep-black/60"
                        />
                      ))}
                    </div>
                  ) : dayData?.isClosed || dayData?.isHoliday ? (
                    <Alert variant="info" className="mt-6">
                      {dayData.closedReason || tr('The venue is closed on this date.', 'या तारखेला हॉल बंद आहे.')}
                    </Alert>
                  ) : (dayData?.slots || []).length === 0 ? (
                    <Alert variant="info" className="mt-6">
                      {tr(
                        'No slots are available for this date. Please try another day.',
                        'या तारखेसाठी कोणतेही स्लॉट उपलब्ध नाहीत. कृपया दुसरी तारीख निवडा.'
                      )}
                    </Alert>
                  ) : (
                    <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {dayData.slots.map((slot) => {
                        const chosen = selectedSlot?.startTime === slot.startTime;
                        const statusLabel = slot.available
                          ? tr('Available', 'उपलब्ध')
                          : slot.reason === 'hold' || slot.status === 'hold'
                            ? tr('Temporary hold', 'तात्पुरते राखीव')
                            : tr('Booked', 'बुक झालेले');
                        return (
                          <button
                            key={slot.startTime}
                            type="button"
                            disabled={!slot.available}
                            onClick={() => setSelectedSlot(slot)}
                            className={`rounded-xl border px-3.5 py-3 text-left transition-all ${
                              !slot.available
                                ? 'cursor-not-allowed border-charcoal-border/60 bg-deep-black/40 text-muted-text/55'
                                : chosen
                                  ? 'cursor-pointer border-champagne bg-champagne text-deep-black shadow-lg shadow-champagne/20'
                                  : 'cursor-pointer border-charcoal-border bg-deep-black/70 text-white hover:border-champagne/60'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-semibold">
                                {formatTimeLabel(slot.startTime)}
                              </span>
                              {chosen && <CheckCircle2 className="h-4 w-4" />}
                            </div>
                            <div
                              className={`mt-1 text-[11px] ${
                                chosen
                                  ? 'text-deep-black/80'
                                  : slot.available
                                    ? 'text-emerald-300'
                                    : 'text-muted-text/75'
                              }`}
                            >
                              {formatTimeRange(slot.startTime, slot.endTime)} · {statusLabel}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="mt-6 space-y-3 border-t border-charcoal-border pt-5">
                  <p className="text-xs leading-relaxed text-muted-text">
                    {availabilityConfig.pendingHoldMinutes > 0
                      ? availabilityConfig.pendingHoldMinutes % 60 === 0 &&
                        availabilityConfig.pendingHoldMinutes >= 60
                        ? tr(
                            `Pending booking enquiries hold slots for ${
                              availabilityConfig.pendingHoldMinutes / 60
                            } hour${
                              availabilityConfig.pendingHoldMinutes / 60 === 1 ? '' : 's'
                            } while our team reviews them.`,
                            `प्रलंबित बुकिंग चौकशांसाठी स्लॉट ${
                              availabilityConfig.pendingHoldMinutes / 60
                            } तासांपर्यंत तात्पुरते राखीव ठेवले जातात.`
                          )
                        : tr(
                            `Pending booking enquiries hold slots for ${availabilityConfig.pendingHoldMinutes} minutes while our team reviews them.`,
                            `प्रलंबित बुकिंग चौकशांसाठी स्लॉट ${availabilityConfig.pendingHoldMinutes} मिनिटांपर्यंत तात्पुरते राखीव ठेवले जातात.`
                          )
                      : tr(
                          'Pending enquiries and confirmed bookings block slots until reviewed by our team.',
                          'प्रलंबित चौकशा आणि निश्चित बुकिंग्ज आमच्या टीमच्या पुनरावलोकनापर्यंत स्लॉट आरक्षित ठेवतात.'
                        )}
                  </p>
                  <Button
                    variant="primary"
                    size="md"
                    className="w-full"
                    disabled={!selectedDate || !selectedSlot}
                    onClick={handleReserveSelected}
                  >
                    <Sparkles className="h-4 w-4" />
                    {tr('Book Selected Slot', 'निवडलेला स्लॉट बुक करा')}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export default CheckAvailabilityPage;
