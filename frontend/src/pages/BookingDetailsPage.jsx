import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  CalendarPlus,
  Check,
  Clock3,
  CreditCard,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { CancellationDialog } from '../components/CancellationDialog';
import { StatusBadge } from '../components/StatusBadge';
import { usePageMeta } from '../hooks/usePageMeta';
import { fetchMyBooking } from '../services/bookingAccountService';
import {
  claimBookingRequest,
  clearPendingBookingClaim,
  fetchAvailabilityConfig,
  readPendingBookingClaim,
} from '../services/bookingService';
import {
  buildWhatsAppEnquiryUrl,
  formatSubmittedBookingWhatsAppMessage,
} from '../utils/bookingWhatsApp';
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatTimeRange,
} from '../utils/format';

const PROGRESS_STEPS = ['Pending', 'Confirmed', 'Completed'];

function StatusTracker({ booking }) {
  const terminal = ['Cancelled', 'Rejected'].includes(booking.bookingStatus);
  const activeIndex = PROGRESS_STEPS.indexOf(booking.bookingStatus);

  if (terminal) {
    const isCancelled = booking.bookingStatus === 'Cancelled';
    return (
      <div
        className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 ${
          isCancelled
            ? 'border-blush/30 bg-blush/10'
            : 'border-red-400/30 bg-red-400/10'
        }`}
      >
        <XCircle
          className={`mt-0.5 h-5 w-5 shrink-0 ${
            isCancelled ? 'text-blush' : 'text-red-300'
          }`}
        />
        <div>
          <p className="text-sm font-medium text-white">
            This booking was {booking.bookingStatus.toLowerCase()}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-text">
            {booking.cancellationReason
              ? `Reason on record: ${booking.cancellationReason}`
              : 'No further action is required. Contact us if you would like to plan a new celebration.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-charcoal-border bg-deep-black/30 p-4">
      <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-text">
        Booking progress
      </p>
      <ol className="mt-4 flex items-start">
        {PROGRESS_STEPS.map((step, index) => {
          const done = index < activeIndex;
          const current = index === activeIndex;
          const last = index === PROGRESS_STEPS.length - 1;

          return (
            <li key={step} className={`flex items-start ${last ? '' : 'flex-1'}`}>
              <div className="flex flex-col items-center">
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full border text-xs font-semibold ${
                    done
                      ? 'border-emerald-400/40 bg-emerald-400/15 text-emerald-300'
                      : current
                        ? 'border-champagne bg-champagne text-deep-black'
                        : 'border-charcoal-border bg-charcoal text-muted-text'
                  }`}
                >
                  {done ? <Check className="h-4 w-4" /> : index + 1}
                </span>
                <span
                  className={`mt-2 whitespace-nowrap text-[10px] font-medium uppercase tracking-[0.12em] ${
                    current ? 'text-champagne' : done ? 'text-emerald-300' : 'text-muted-text'
                  }`}
                >
                  {step}
                </span>
              </div>
              {!last && (
                <span
                  aria-hidden="true"
                  className={`mx-2 mt-4 h-0.5 flex-1 rounded-full ${
                    index < activeIndex ? 'bg-emerald-400/40' : 'bg-charcoal-border'
                  }`}
                />
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-xs leading-relaxed text-muted-text">
        {booking.bookingStatus === 'Pending'
          ? booking.holdExpiresAt
            ? `Your enquiry is pending review. Temporary slot hold expires ${formatDateTime(booking.holdExpiresAt)} unless confirmed earlier.`
            : 'Your enquiry is with our team. We will confirm availability and payment details shortly.'
          : booking.bookingStatus === 'Confirmed'
            ? 'Your celebration is confirmed. Please arrive 10 minutes before your slot.'
            : 'This celebration has been completed. We hope it was a beautiful memory.'}
      </p>
    </div>
  );
}

function DetailRow({ label, value, className = '' }) {
  return (
    <div className={className}>
      <dt className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-text">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-white">{value || '—'}</dd>
    </div>
  );
}

export function BookingDetailsPage() {
  usePageMeta({
    title: 'Booking Details | Forever Moments Celebration Point',
    description:
      'View the full details and live status of your Forever Moments celebration booking.',
  });

  const { bookingId } = useParams();
  const navigate = useNavigate();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [notice, setNotice] = useState('');
  const [businessWhatsapp, setBusinessWhatsapp] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetchAvailabilityConfig()
      .then((res) => {
        if (!cancelled) {
          setBusinessWhatsapp(res?.data?.settings?.whatsappNumber || '');
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const load = useCallback(async () => {
    setError('');
    try {
      const pendingClaim = readPendingBookingClaim();
      if (
        pendingClaim?.claimToken &&
        (pendingClaim.bookingId === bookingId || pendingClaim.bookingObjectId === bookingId)
      ) {
        try {
          await claimBookingRequest(bookingId, pendingClaim.claimToken);
          clearPendingBookingClaim();
        } catch {
          // Ignore if already claimed.
        }
      }
      const response = await fetchMyBooking(bookingId);
      setBooking(response.data.booking);
    } catch (requestError) {
      setError(
        requestError.statusCode === 404
          ? 'We could not find this booking. It may have been removed.'
          : requestError.message || 'Unable to load this booking right now'
      );
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) load();
    });
    return () => {
      cancelled = true;
    };
  }, [load]);

  const canRequestCancellation =
    booking &&
    ['Pending', 'Confirmed'].includes(booking.bookingStatus) &&
    !booking.cancellationRequested;

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <div className="h-10 w-40 animate-pulse rounded-full bg-charcoal/70" />
        <div className="h-44 animate-pulse rounded-3xl border border-charcoal-border bg-charcoal/60" />
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="h-64 animate-pulse rounded-3xl border border-charcoal-border bg-charcoal/60" />
          <div className="h-64 animate-pulse rounded-3xl border border-charcoal-border bg-charcoal/60" />
        </div>
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="flex flex-col gap-4">
        <button
          type="button"
          onClick={() => navigate('/account/bookings')}
          className="inline-flex w-fit cursor-pointer items-center gap-1.5 text-xs font-medium text-muted-text transition-colors hover:text-champagne"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to my bookings
        </button>
        <Alert variant="error">{error || 'Booking not found'}</Alert>
        <div className="flex flex-wrap gap-2">
          <Button onClick={load} size="sm">
            Try again
          </Button>
          <Button to="/book" variant="secondary" size="sm">
            <CalendarPlus className="h-4 w-4" />
            New booking
          </Button>
        </div>
      </div>
    );
  }

  const pkg = booking.packageRef;
  const additionalServices = Array.isArray(booking.additionalServices)
    ? booking.additionalServices
    : [];
  const whatsappUrl = buildWhatsAppEnquiryUrl(
    formatSubmittedBookingWhatsAppMessage(booking),
    businessWhatsapp
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/account/bookings"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-text transition-colors hover:text-champagne"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to my bookings
        </Link>
        <div className="flex flex-wrap gap-2">
          {canRequestCancellation && (
            <button
              type="button"
              onClick={() => setShowCancelDialog(true)}
              className="inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-full border border-charcoal-border px-4 text-xs font-medium text-muted-text transition-colors hover:border-blush/50 hover:text-blush"
            >
              Request cancellation
            </button>
          )}
          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#25D366] px-4 text-xs font-semibold text-[#0b1f12] transition-opacity hover:opacity-90"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              WhatsApp Enquiry
            </a>
          )}
          <Button to="/book" variant="secondary" size="sm">
            <CalendarPlus className="h-4 w-4" />
            Book again
          </Button>
        </div>
      </div>

      {notice && <Alert variant="success">{notice}</Alert>}

      {booking.cancellationRequested && (
        <Alert variant="info">
          <div className="flex items-start gap-2">
            <Clock3 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              Your cancellation request is pending review. Our team will update
              this booking shortly.
              {booking.cancellationReason
                ? ` Reason provided: “${booking.cancellationReason}”.`
                : ''}
            </span>
          </div>
        </Alert>
      )}

      <section className="relative overflow-hidden rounded-3xl border border-champagne/25 bg-gradient-to-br from-charcoal via-charcoal to-deep-black p-5 sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-champagne/10 blur-2xl"
        />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.2em] text-champagne">
              <Sparkles className="h-3.5 w-3.5" />
              Booking details
            </span>
            <h1 className="mt-2 font-display text-2xl font-semibold text-white sm:text-3xl">
              {booking.selectedPackageName}
            </h1>
            <p className="mt-1 font-mono text-xs tracking-wide text-champagne-light">
              {booking.bookingId}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <StatusBadge status={booking.bookingStatus} />
            <StatusBadge status={booking.paymentStatus} kind="payment" />
          </div>
        </div>

        <div className="relative mt-5">
          <StatusTracker booking={booking} />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-3xl border border-charcoal-border bg-charcoal/80 p-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
            <CalendarDays className="h-4 w-4 text-champagne" />
            Celebration details
          </h2>
          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-4 text-sm">
            <DetailRow label="Occasion" value={booking.occasion} />
            <DetailRow label="Guests" value={`${booking.numberOfGuests}`} />
            <DetailRow label="Date" value={formatDate(booking.bookingDate)} />
            <DetailRow
              label="Time"
              value={formatTimeRange(booking.startTime, booking.endTime)}
            />
            <DetailRow
              label="Package"
              value={
                booking.packageVariantLabel
                  ? `${pkg?.name || booking.selectedPackageName} (${booking.packageVariantLabel})`
                  : pkg?.name || booking.selectedPackageName
              }
            />
            <DetailRow
              label="Duration"
              value={pkg?.durationMinutes ? `${pkg.durationMinutes} minutes` : '—'}
            />
            <DetailRow
              label="Cake preference"
              value={booking.cakePreference}
              className="col-span-2"
            />
            <div className="col-span-2">
              <dt className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-text">
                Add-on services
              </dt>
              <dd className="mt-2">
                {additionalServices.length === 0 ? (
                  <span className="text-sm text-muted-text">None selected</span>
                ) : (
                  <ul className="flex flex-col gap-1.5">
                    {additionalServices.map((service, index) => (
                      <li
                        key={`${service.name}-${index}`}
                        className="flex items-center justify-between gap-3 rounded-lg border border-charcoal-border bg-deep-black/30 px-3 py-2 text-xs"
                      >
                        <span className="text-white">{service.name}</span>
                        <span className="shrink-0 text-blush">
                          {service.pricingType === 'included'
                            ? 'Included'
                            : service.pricingType === 'quote'
                              ? 'Quoted separately'
                              : Number(service.price) > 0
                                ? formatCurrency(service.price)
                                : 'Included'}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </dd>
            </div>
          </dl>
        </section>

        <section className="flex flex-col gap-4">
          <div className="rounded-3xl border border-charcoal-border bg-charcoal/80 p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
              <CreditCard className="h-4 w-4 text-champagne" />
              Payment summary
            </h2>
            <div className="mt-4 flex items-end justify-between gap-3 rounded-2xl border border-champagne/20 bg-gradient-to-br from-champagne/10 to-deep-black/40 px-4 py-3.5">
              <div>
                <p className="text-[10px] uppercase tracking-[0.16em] text-muted-text">
                  Total amount
                </p>
                <p className="mt-1 font-display text-2xl font-semibold text-champagne-light">
                  {formatCurrency(booking.totalAmount)}
                </p>
              </div>
              <StatusBadge status={booking.paymentStatus} kind="payment" />
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-text">
              {booking.paymentStatus === 'Paid'
                ? 'Payment received. No balance is due for this booking.'
                : booking.paymentStatus === 'Refunded'
                  ? 'This payment has been refunded to the original payment method.'
                  : 'Payment is collected directly by our team. The status will update once payment is confirmed.'}
            </p>
          </div>

          <div className="rounded-3xl border border-charcoal-border bg-charcoal/80 p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-white">
              <Users className="h-4 w-4 text-champagne" />
              Contact details
            </h2>
            <dl className="mt-4 flex flex-col gap-3 text-sm">
              <div className="flex items-center gap-2.5">
                <Users className="h-4 w-4 shrink-0 text-muted-text" />
                <span className="text-white">{booking.customerName}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-muted-text" />
                <a
                  href={`tel:${booking.phoneNumber}`}
                  className="text-white transition-colors hover:text-champagne"
                >
                  {booking.phoneNumber}
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-muted-text" />
                {booking.email ? (
                  <a
                    href={`mailto:${booking.email}`}
                    className="break-all text-white transition-colors hover:text-champagne"
                  >
                    {booking.email}
                  </a>
                ) : (
                  <span className="text-muted-text">No email provided</span>
                )}
              </div>
            </dl>
            {booking.customerMessage && (
              <div className="mt-4 rounded-xl border border-charcoal-border bg-deep-black/30 p-3">
                <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.14em] text-muted-text">
                  <MessageSquare className="h-3.5 w-3.5" />
                  Your request
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-white">
                  {booking.customerMessage}
                </p>
              </div>
            )}
            {booking.adminNotes && (
              <div className="mt-3 rounded-xl border border-champagne/25 bg-champagne/5 p-3">
                <p className="text-[10px] uppercase tracking-[0.14em] text-champagne">
                  Update from our team
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-white">
                  {booking.adminNotes}
                </p>
              </div>
            )}
            <p className="mt-4 text-[11px] text-muted-text/80">
              Requested {formatDateTime(booking.createdAt)}
            </p>
          </div>
        </section>
      </div>

      <CancellationDialog
        booking={showCancelDialog ? booking : null}
        onClose={() => setShowCancelDialog(false)}
        onSubmitted={(updated) => {
          setBooking(updated);
          setNotice(
            'Cancellation request submitted. Our team will review it and update your booking status.'
          );
        }}
      />
    </div>
  );
}

export default BookingDetailsPage;
