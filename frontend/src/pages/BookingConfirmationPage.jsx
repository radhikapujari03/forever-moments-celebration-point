import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  Home,
  LayoutDashboard,
  Mail,
  MessageCircle,
  Phone,
  Sparkles,
  Users,
} from 'lucide-react';
import { Button } from '../components/Button';
import { StatusBadge } from '../components/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import { usePageMeta } from '../hooks/usePageMeta';
import { fetchMyBooking } from '../services/bookingAccountService';
import {
  fetchAvailabilityConfig,
  readBookingConfirmationSnapshot,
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
  if (service.pricingType === 'quote') return 'Quoted separately';
  return formatCurrency(service.price);
}

export function BookingConfirmationPage() {
  usePageMeta({
    title: 'Booking Received | Forever Moments Celebration Point',
    description:
      'Your Forever Moments booking request has been received. Save your booking reference and track the status from your account.',
  });

  const location = useLocation();
  const [searchParams] = useSearchParams();
  const refParam = searchParams.get('ref') || '';
  const { isAuthenticated } = useAuth();
  const [copied, setCopied] = useState(false);
  const [whatsappCopied, setWhatsappCopied] = useState(false);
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

  const [snapshot, setSnapshot] = useState(() => {
    if (location.state?.booking) return location.state;
    return readBookingConfirmationSnapshot(refParam);
  });
  const [loading, setLoading] = useState(
    Boolean(!snapshot?.booking && refParam && isAuthenticated)
  );

  useEffect(() => {
    if (snapshot?.booking || !refParam || !isAuthenticated) return undefined;
    let cancelled = false;
    fetchMyBooking(refParam)
      .then((response) => {
        if (!cancelled && response?.data?.booking) {
          setSnapshot({ booking: response.data.booking });
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [snapshot, refParam, isAuthenticated]);

  if (loading) {
    return (
      <div className="flex min-h-[55vh] items-center justify-center px-4">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-champagne/30 border-t-champagne" />
      </div>
    );
  }

  const state = snapshot || {};
  const booking = state.booking;

  if (!booking) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <Sparkles className="mx-auto h-10 w-10 text-champagne" />
        <h1 className="mt-4 font-display text-3xl font-semibold text-white">
          No booking to show
        </h1>
        <p className="mt-2 text-sm text-muted-text">
          Start a new celebration request and your confirmation will appear here.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button to="/book" variant="primary">
            Start a booking
          </Button>
          <Button to="/packages" variant="secondary">
            View packages
          </Button>
        </div>
      </div>
    );
  }

  const copyReference = async () => {
    try {
      await navigator.clipboard.writeText(booking.bookingId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const copyWhatsappMessage = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setWhatsappCopied(true);
      window.setTimeout(() => setWhatsappCopied(false), 2000);
    } catch {
      setWhatsappCopied(false);
    }
  };

  const whatsappMessage = formatSubmittedBookingWhatsAppMessage(booking);
  const whatsappUrl = buildWhatsAppEnquiryUrl(whatsappMessage, businessWhatsapp);

  const holdMessage = booking.holdExpiresAt
    ? `Your slot is held until ${formatDateTime(booking.holdExpiresAt)} while our team reviews the request.`
    : 'Our team will review the request and contact you to confirm the slot.';

  const serverAddOns = Array.isArray(booking.additionalServices)
    ? booking.additionalServices
    : [];
  const addOnLines =
    serverAddOns.length > 0
      ? serverAddOns.map((service) => ({
          name: service.name,
          priceLabel: formatAddOnLinePrice(service),
        }))
      : state.addOnLines || [];

  return (
    <div className="py-12 sm:py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <div className="rounded-3xl border border-champagne/35 bg-charcoal/80 p-6 text-center shadow-2xl shadow-black/30 sm:p-10">
          <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/40 bg-emerald-400/10 text-emerald-300">
            <CheckCircle2 className="h-8 w-8" />
          </span>
          <h1 className="mt-5 font-display text-3xl font-semibold text-white sm:text-4xl">
            Booking request received
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-muted-text">
            Thank you, {booking.customerName?.split(' ')[0] || 'friend'}. This is
            an enquiry until our team confirms it. We will contact you on{' '}
            {booking.phoneNumber}.
          </p>

          <div className="mx-auto mt-6 inline-flex flex-col items-center gap-2 rounded-2xl border border-champagne/40 bg-champagne/10 px-6 py-4">
            <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-champagne">
              Booking reference
            </span>
            <div className="flex items-center gap-3">
              <span className="font-display text-2xl font-semibold tracking-wider text-white sm:text-3xl">
                {booking.bookingId}
              </span>
              <button
                type="button"
                onClick={copyReference}
                aria-label="Copy booking reference"
                className="cursor-pointer rounded-full border border-champagne/40 p-2 text-champagne transition-colors hover:bg-champagne hover:text-deep-black"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
            <StatusBadge status={booking.bookingStatus} />
          </div>

          <p className="mt-4 text-xs text-blush">{holdMessage}</p>
        </div>

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <div className="rounded-3xl border border-charcoal-border bg-charcoal/70 p-5">
            <h2 className="font-display text-xl font-semibold text-white">
              Celebration details
            </h2>
            <div className="mt-3">
              <DetailRow icon={Sparkles} label="Package">
                {state.packageName || booking.selectedPackageName}
                {state.variantLabel || booking.packageVariantLabel
                  ? ` · ${state.variantLabel || booking.packageVariantLabel}`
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
            </div>
          </div>

          <div className="rounded-3xl border border-charcoal-border bg-charcoal/70 p-5">
            <h2 className="font-display text-xl font-semibold text-white">
              Pricing &amp; contact
            </h2>
            <div className="mt-3">
              <DetailRow icon={Sparkles} label="Estimated total">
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
              <DetailRow icon={Phone} label="Phone">
                {booking.phoneNumber}
              </DetailRow>
              {booking.email && (
                <DetailRow icon={Mail} label="Email">
                  <span className="break-all">{booking.email}</span>
                </DetailRow>
              )}
              <DetailRow icon={CalendarDays} label="Occasion">
                {booking.occasion}
              </DetailRow>
            </div>
          </div>
        </div>

        {addOnLines.length > 0 && (
          <div className="mt-5 rounded-3xl border border-charcoal-border bg-charcoal/70 p-5">
            <h2 className="font-display text-xl font-semibold text-white">
              Add-ons requested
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
            <p className="mt-3 text-[11px] text-muted-text">
              Add-on prices are confirmed by our team. Quoted services are not
              included in the estimated total.
            </p>
          </div>
        )}

        <div className="mt-6 rounded-2xl border border-blush/25 bg-blush/5 p-4 text-xs leading-relaxed text-blush">
          <strong className="text-white">Important:</strong> A Pending booking is
          not a confirmed reservation. If the temporary hold expires before our
          team confirms it, the slot may be released to another guest.
        </div>

        <div className="mt-5 rounded-3xl border border-champagne/30 bg-charcoal/70 p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold text-white">
                WhatsApp Booking Summary
              </h2>
              <p className="mt-0.5 text-xs text-muted-text">
                Opens WhatsApp with your reference ID and full booking details. Messages are sent only when you tap Send in WhatsApp.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#25D366] px-4 text-xs font-semibold text-[#0b1f12] transition-opacity hover:opacity-90"
                >
                  <MessageCircle className="h-4 w-4" />
                  Send via WhatsApp
                </a>
              )}
              <button
                type="button"
                onClick={() => copyWhatsappMessage(whatsappMessage)}
                className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full border border-charcoal-border px-4 text-xs font-medium text-white hover:border-champagne/60"
              >
                {whatsappCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {whatsappCopied ? 'Copied!' : 'Copy summary'}
              </button>
            </div>
          </div>
          <pre className="mt-3 max-h-48 overflow-y-auto whitespace-pre-wrap rounded-2xl border border-charcoal-border bg-deep-black/70 p-3.5 font-sans text-xs leading-relaxed text-white/85">
            {whatsappMessage}
          </pre>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          {isAuthenticated ? (
            <Button
              to={`/account/bookings/${booking.bookingId}`}
              variant="primary"
              className="flex-1"
            >
              <LayoutDashboard className="h-4 w-4" />
              View in dashboard
            </Button>
          ) : (
            <>
              <Button
                to={`/register?redirect=${encodeURIComponent(
                  `/account/bookings/${booking.bookingId}`
                )}`}
                variant="primary"
                className="flex-1"
              >
                Create an account to track
              </Button>
              <Button
                to={`/login?redirect=${encodeURIComponent(
                  `/account/bookings/${booking.bookingId}`
                )}`}
                variant="secondary"
              >
                Sign in
              </Button>
            </>
          )}
          <Button to="/book" variant="secondary">
            Book another
          </Button>
          <Button to="/" variant="ghost">
            <Home className="h-4 w-4" />
            Home
          </Button>
        </div>

        <p className="mt-4 text-center text-[11px] text-muted-text">
          Keep your reference safe. You can also{' '}
          <Link to="/contact" className="text-champagne hover:underline">
            contact us
          </Link>{' '}
          with any changes.
        </p>
      </div>
    </div>
  );
}

export default BookingConfirmationPage;
