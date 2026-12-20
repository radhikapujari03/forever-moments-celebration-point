import { useCallback, useEffect, useState } from 'react';
import { useLocation, useParams, useSearchParams } from 'react-router-dom';
import {
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  Home,
  Link2,
  MessageCircle,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { Alert, Button, StatusBadge } from '../components';
import { useAppContext } from '../../hooks/useAppContext';
import { usePageMeta } from '../../hooks/usePageMeta';
import {
  fetchBookingStatusByToken,
  readBookingConfirmationSnapshot,
} from '../../services/publicService';
import {
  buildWhatsAppEnquiryUrl,
  formatSubmittedBookingWhatsAppMessage,
} from '../../utils/bookingWhatsApp';
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatTimeRange,
} from '../../utils/format';

function DetailRow({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-charcoal-border/70 py-3 last:border-b-0">
      <span className="inline-flex items-center gap-2 text-xs text-muted-text">
        <Icon className="h-4 w-4 text-champagne" />
        {label}
      </span>
      <span className="text-right text-sm font-medium text-white">{children}</span>
    </div>
  );
}

function formatAddOnLinePrice(service) {
  if (service.pricingType === 'included') return 'Included';
  if (service.pricingType === 'quote') return 'Extra charges (quoted)';
  return formatCurrency(service.price);
}

export function BookingConfirmationPage() {
  usePageMeta({
    title: 'Booking Confirmation & Status | Forever Moments Celebration Point',
    description:
      'View your celebration booking reference and live enquiry status through your private access link.',
  });

  const location = useLocation();
  const { token: paramToken } = useParams();
  const [searchParams] = useSearchParams();
  const { siteSettings } = useAppContext();

  const accessToken = paramToken || searchParams.get('token') || '';

  const [snapshot, setSnapshot] = useState(() => {
    if (location.state?.booking) return location.state;
    return accessToken ? readBookingConfirmationSnapshot(accessToken) : null;
  });
  const [loading, setLoading] = useState(Boolean(accessToken && !snapshot?.booking));
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [copiedRef, setCopiedRef] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [whatsappCopied, setWhatsappCopied] = useState(false);

  const loadLiveStatus = useCallback(
    async ({ silent = false } = {}) => {
      if (!accessToken) return;
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError('');
      try {
        const res = await fetchBookingStatusByToken(accessToken);
        if (res?.data?.booking) {
          setSnapshot((prev) => ({
            ...(prev || {}),
            booking: res.data.booking,
            accessToken,
          }));
        }
      } catch (requestError) {
        setError(
          requestError?.message ||
            'This private booking link is invalid or no longer available.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [accessToken]
  );

  useEffect(() => {
    if (!accessToken) return;
    queueMicrotask(() => {
      loadLiveStatus({ silent: Boolean(snapshot?.booking) });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken]);

  if (loading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center px-4">
        <div className="flex flex-col items-center gap-3 text-sm text-muted-text">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-champagne/30 border-t-champagne" />
          Checking your booking enquiry status…
        </div>
      </div>
    );
  }

  const booking = snapshot?.booking;

  if (!booking) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <ShieldCheck className="mx-auto h-10 w-10 text-champagne" />
        <h1 className="mt-4 font-display text-3xl font-semibold text-white">
          Private Booking Link Required
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-text">
          {error ||
            'For your privacy, booking enquiry status can only be viewed using the unique private link issued when you submit a booking request.'}
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button to="/book" variant="primary">
            Book Your Celebration
          </Button>
          <Button to="/packages" variant="secondary">
            Explore Packages
          </Button>
        </div>
      </div>
    );
  }

  const privateStatusUrl = accessToken
    ? `${window.location.origin}/booking/status?token=${encodeURIComponent(accessToken)}`
    : '';

  const copyText = async (value, setFlag) => {
    try {
      await navigator.clipboard.writeText(value);
      setFlag(true);
      window.setTimeout(() => setFlag(false), 2000);
    } catch {
      setFlag(false);
    }
  };

  const whatsappMessage = formatSubmittedBookingWhatsAppMessage(
    booking,
    siteSettings?.businessName || 'Forever Moments Celebration Point'
  );
  const whatsappUrl = buildWhatsAppEnquiryUrl(
    whatsappMessage,
    siteSettings?.whatsappNumber || ''
  );

  const phoneDisplay = booking.phoneNumber || booking.maskedPhone || 'Provided';
  const statusHeadingMap = {
    Pending: 'Booking Request Submitted',
    Confirmed: 'Booking Confirmed',
    Rejected: 'Booking Request Declined',
    Cancelled: 'Booking Cancelled',
    Completed: 'Celebration Completed',
  };
  const statusHeadline =
    statusHeadingMap[booking.bookingStatus] || 'Booking Status';

  const holdMessage =
    booking.bookingStatus === 'Pending' && booking.holdExpiresAt
      ? booking.holdExpired
        ? 'Your temporary hold window has expired. A submitted request is not confirmed until approved by our team.'
        : `A submitted request is an enquiry until our team approves it. Your slot is held temporarily until ${formatDateTime(booking.holdExpiresAt)}.`
      : booking.bookingStatus === 'Confirmed'
        ? 'Your celebration slot is officially confirmed and reserved exclusively for you.'
        : booking.bookingStatus === 'Rejected'
          ? 'We could not accommodate this enquiry for the requested slot. Please check another available slot or reach out on WhatsApp.'
          : booking.bookingStatus === 'Cancelled'
            ? booking.cancellationReason
              ? `This booking has been cancelled (${booking.cancellationReason}).`
              : 'This booking has been cancelled.'
            : booking.bookingStatus === 'Completed'
              ? 'This celebration has been marked completed. Thank you for celebrating with us!'
              : 'A submitted enquiry is confirmed only after venue approval.';

  const addOnLines = Array.isArray(booking.additionalServices)
    ? booking.additionalServices.map((service) => ({
        name: service.name,
        priceLabel: formatAddOnLinePrice(service),
      }))
    : snapshot?.addOnLines || [];

  return (
    <div className="py-12 sm:py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        {error && (
          <Alert variant="warning" className="mb-4">
            {error}
          </Alert>
        )}

        <div className="rounded-3xl border border-champagne/35 bg-charcoal/80 p-6 text-center shadow-2xl shadow-black/30 sm:p-10">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-400/10 text-emerald-300">
            <CheckCircle2 className="h-8 w-8" />
          </span>
          <h1 className="mt-5 font-display text-3xl font-semibold text-white sm:text-4xl">
            {statusHeadline}
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-muted-text">
            Thank you, {booking.customerName?.split(' ')[0] || 'friend'}. We have
            recorded your celebration enquiry for {phoneDisplay}.
          </p>

          <div className="mx-auto mt-6 inline-flex flex-col items-center gap-2 rounded-2xl border border-champagne/40 bg-champagne/10 px-6 py-4">
            <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-champagne">
              Booking Reference
            </span>
            <div className="flex items-center gap-3">
              <span className="font-display text-2xl font-semibold tracking-wider text-white sm:text-3xl">
                {booking.bookingId}
              </span>
              <button
                type="button"
                onClick={() => copyText(booking.bookingId, setCopiedRef)}
                aria-label="Copy booking reference"
                className="cursor-pointer rounded-full border border-champagne/40 p-2 text-champagne transition-colors hover:bg-champagne hover:text-deep-black"
              >
                {copiedRef ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
            <div className="mt-1 flex items-center gap-2">
              <StatusBadge status={booking.bookingStatus} />
              {accessToken && (
                <button
                  type="button"
                  onClick={() => loadLiveStatus({ silent: true })}
                  disabled={refreshing}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-charcoal-border bg-deep-black px-2.5 py-1 text-[11px] text-muted-text transition-colors hover:border-champagne hover:text-white"
                >
                  <RefreshCw className={`h-3 w-3 ${refreshing ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              )}
            </div>
          </div>

          <p className="mt-4 text-xs text-blush">{holdMessage}</p>
          {snapshot?.emailStatus === 'sent' && (
            <p className="mt-2 text-[11px] text-emerald-300">
              A confirmation copy was also dispatched to the optional email you provided.
            </p>
          )}
        </div>

        {privateStatusUrl && (
          <div className="mt-5 rounded-3xl border border-champagne/30 bg-deep-black/70 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Link2 className="h-4 w-4 text-champagne" />
                <h2 className="font-display text-lg font-semibold text-white">
                  Private Status Access Link
                </h2>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => copyText(privateStatusUrl, setCopiedLink)}
              >
                {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedLink ? 'Private Link Copied' : 'Copy Private Link'}
              </Button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-text">
              Save or bookmark this unique link to check your booking confirmation status later without creating an account. Do not share it publicly.
            </p>
            <p className="mt-2 truncate rounded-xl border border-charcoal-border bg-charcoal px-3 py-2 font-mono text-[11px] text-champagne-light">
              {privateStatusUrl}
            </p>
          </div>
        )}

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <div className="rounded-3xl border border-charcoal-border bg-charcoal/70 p-5">
            <h2 className="font-display text-xl font-semibold text-white">
              Celebration Details
            </h2>
            <div className="mt-3">
              <DetailRow icon={Sparkles} label="Package">
                {snapshot?.packageName || booking.selectedPackageName}
                {snapshot?.variantLabel || booking.packageVariantLabel
                  ? ` · ${snapshot?.variantLabel || booking.packageVariantLabel}`
                  : ''}
              </DetailRow>
              <DetailRow icon={CalendarDays} label="Date">
                {formatDate(booking.bookingDate)}
              </DetailRow>
              <DetailRow icon={Clock3} label="Time">
                {formatTimeRange(booking.startTime, booking.endTime)}
              </DetailRow>
              <DetailRow icon={Users} label="Guests">
                {booking.numberOfGuests}
              </DetailRow>
              {booking.cakePreference && (
                <DetailRow icon={Sparkles} label="Cake">
                  {booking.cakePreference}
                </DetailRow>
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-charcoal-border bg-charcoal/70 p-5">
            <h2 className="font-display text-xl font-semibold text-white">
              Pricing &amp; Contact
            </h2>
            <div className="mt-3">
              <DetailRow icon={Sparkles} label="Calculated Total">
                <span className="text-champagne">
                  {formatCurrency(booking.totalAmount)}
                </span>
              </DetailRow>
              {typeof booking.baseAmount === 'number' && booking.addOnAmount > 0 && (
                <DetailRow icon={Sparkles} label="Breakdown">
                  <span className="text-xs text-muted-text">
                    {formatCurrency(booking.baseAmount)} + {formatCurrency(booking.addOnAmount)} add-ons
                  </span>
                </DetailRow>
              )}
              <DetailRow icon={Phone} label="Mobile">
                {phoneDisplay}
              </DetailRow>
              <DetailRow icon={CalendarDays} label="Occasion">
                {booking.occasion}
              </DetailRow>
              <DetailRow icon={ShieldCheck} label="Enquiry Status">
                {booking.bookingStatus}
              </DetailRow>
            </div>
          </div>
        </div>

        {addOnLines.length > 0 && (
          <div className="mt-5 rounded-3xl border border-charcoal-border bg-charcoal/70 p-5">
            <h2 className="font-display text-xl font-semibold text-white">
              Add-ons Requested
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-white/85">
              {addOnLines.map((line) => (
                <li
                  key={line.name}
                  className="flex items-center justify-between gap-3 border-b border-charcoal-border/60 pb-2 last:border-b-0 last:pb-0"
                >
                  <span>{line.name}</span>
                  <span className="text-xs text-champagne-light">{line.priceLabel}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-6 rounded-3xl border border-champagne/30 bg-charcoal/80 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-white">
                Send Details on WhatsApp
              </h2>
              <p className="mt-0.5 text-xs text-muted-text">
                Share your booking reference directly with our venue coordinator on WhatsApp for fast confirmation.
              </p>
            </div>
            <button
              type="button"
              onClick={() => copyText(whatsappMessage, setWhatsappCopied)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-charcoal-border px-3 py-1.5 text-xs text-muted-text transition-colors hover:border-champagne/60 hover:text-white"
            >
              {whatsappCopied ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {whatsappCopied ? 'Copied' : 'Copy Message'}
            </button>
          </div>
          {whatsappUrl ? (
            <div className="mt-4">
              <Button
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="primary"
                size="md"
                className="w-full sm:w-auto"
              >
                <MessageCircle className="h-4 w-4" />
                Enquire on WhatsApp
              </Button>
            </div>
          ) : (
            <p className="mt-3 text-xs text-muted-text">
              WhatsApp direct link appears automatically once the business WhatsApp number is configured in venue settings. Use “Copy Message” above to keep your details handy.
            </p>
          )}
        </div>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button to="/" variant="secondary">
            <Home className="h-4 w-4" />
            Back to Home
          </Button>
          <Button to="/availability" variant="outline">
            Check Another Slot
          </Button>
        </div>
      </div>
    </div>
  );
}

export default BookingConfirmationPage;
