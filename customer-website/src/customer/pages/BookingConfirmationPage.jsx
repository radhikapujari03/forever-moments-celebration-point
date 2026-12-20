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
import { useLanguage } from '../../hooks/useLanguage';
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

function formatAddOnLinePrice(service, tr) {
  if (service.pricingType === 'included') return tr('Included', 'समाविष्ट');
  if (service.pricingType === 'quote') return tr('Extra charges (quoted)', 'अतिरिक्त शुल्क');
  return formatCurrency(service.price);
}

export function BookingConfirmationPage() {
  const { language, t, tr } = useLanguage();

  usePageMeta({
    title: tr(
      'Booking Confirmation & Status | Forever Moments Celebration Point',
      'बुकिंग पुष्टी आणि स्थिती | फॉरेव्हर मोमेंट्स सेलिब्रेशन पॉईंट'
    ),
    description: tr(
      'View your celebration booking reference and live enquiry status through your private access link.',
      'तुमच्या खाजगी लिंकद्वारे बुकिंग संदर्भ क्रमांक आणि थेट स्थिती पहा.'
    ),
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
          {tr('Private Booking Link Required', 'खाजगी बुकिंग लिंक आवश्यक आहे')}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-text">
          {error ||
            tr(
              'For your privacy, booking enquiry status can only be viewed using the unique private link issued when you submit a booking request.',
              'तुमच्या गोपनीयतेसाठी, बुकिंग विनंती सादर केल्यावर मिळालेल्या खाजगी लिंकद्वारेच बुकिंगची स्थिती पाहता येते.'
            )}
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button to="/book" variant="primary">
            {tr('Book Your Celebration', 'सेलिब्रेशन बुक करा')}
          </Button>
          <Button to="/packages" variant="secondary">
            {tr('Explore Packages', 'पॅकेजेस पहा')}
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
    siteSettings?.whatsappNumber || siteSettings?.contactNumber || ''
  );

  const phoneDisplay = booking.phoneNumber || booking.maskedPhone || tr('Provided', 'दिलेला');
  const statusHeadingMap = {
    Pending: tr('Booking Request Submitted', 'बुकिंग विनंती सादर झाली'),
    Confirmed: tr('Booking Confirmed', 'बुकिंग निश्चित झाले'),
    Rejected: tr('Booking Request Declined', 'बुकिंग विनंती नाकारली'),
    Cancelled: tr('Booking Cancelled', 'बुकिंग रद्द केले'),
    Completed: tr('Celebration Completed', 'सेलिब्रेशन पूर्ण झाले'),
  };
  const statusHeadline =
    statusHeadingMap[booking.bookingStatus] || tr('Booking Status', 'बुकिंग स्थिती');

  const holdMessage =
    booking.bookingStatus === 'Pending' && booking.holdExpiresAt
      ? booking.holdExpired
        ? tr(
            'Your temporary hold window has expired. A submitted request is not confirmed until approved by our team.',
            'तात्पुरती वेळ मर्यादा संपली आहे. टीमच्या मंजुरीनंतरच बुकिंग निश्चित होते.'
          )
        : tr(
            `A submitted request is an enquiry until our team approves it. Your slot is held temporarily until ${formatDateTime(booking.holdExpiresAt)}.`,
            `आमच्या टीमच्या मंजुरीपर्यंत ही फक्त चौकशी आहे. तुमचा स्लॉट ${formatDateTime(booking.holdExpiresAt, language)} पर्यंत तात्पुरता राखीव आहे.`
          )
      : booking.bookingStatus === 'Confirmed'
        ? tr(
            'Your celebration slot is officially confirmed and reserved exclusively for you.',
            'तुमचा सेलिब्रेशन स्लॉट अधिकृतपणे निश्चित आणि तुमच्यासाठी राखीव झाला आहे.'
          )
        : booking.bookingStatus === 'Rejected'
          ? tr(
              'We could not accommodate this enquiry for the requested slot. Please check another available slot or reach out on WhatsApp.',
              'या स्लॉटसाठी बुकिंग देता येत नाही. कृपया दुसरा स्लॉट पहा किंवा व्हॉट्सअ‍ॅपवर संपर्क साधा.'
            )
          : booking.bookingStatus === 'Cancelled'
            ? booking.cancellationReason
              ? tr(
                  `This booking has been cancelled (${booking.cancellationReason}).`,
                  `हे बुकिंग रद्द करण्यात आले आहे (${booking.cancellationReason}).`
                )
              : tr('This booking has been cancelled.', 'हे बुकिंग रद्द करण्यात आले आहे.')
            : booking.bookingStatus === 'Completed'
              ? tr(
                  'This celebration has been marked completed. Thank you for celebrating with us!',
                  'हा सोहळा यशस्वीरित्या पूर्ण झाला आहे. आमच्यासोबत आनंद साजरा केल्याबद्दल धन्यवाद!'
                )
              : tr(
                  'A submitted enquiry is confirmed only after venue approval.',
                  'मंजुरीनंतरच बुकिंग निश्चित होते.'
                );

  const addOnLines = Array.isArray(booking.additionalServices)
    ? booking.additionalServices.map((service) => ({
        name: service.name,
        priceLabel: formatAddOnLinePrice(service, tr),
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
            {tr(
              `Thank you, ${booking.customerName?.split(' ')[0] || 'friend'}. We have recorded your celebration enquiry for ${phoneDisplay}.`,
              `धन्यवाद, ${booking.customerName?.split(' ')[0] || 'मित्र'}. ${phoneDisplay} साठी तुमची सेलिब्रेशन चौकशी नोंदवली आहे.`
            )}
          </p>

          <div className="mx-auto mt-6 inline-flex flex-col items-center gap-2 rounded-2xl border border-champagne/40 bg-champagne/10 px-6 py-4">
            <span className="text-[10px] font-semibold uppercase tracking-[0.24em] text-champagne">
              {tr('Booking Reference', 'बुकिंग संदर्भ क्रमांक')}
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
                  {tr('Refresh', 'रिफ्रेश करा')}
                </button>
              )}
            </div>
          </div>

          <p className="mt-4 text-xs text-blush">{holdMessage}</p>
          {snapshot?.emailStatus === 'sent' && (
            <p className="mt-2 text-[11px] text-emerald-300">
              {tr(
                'A confirmation copy was also dispatched to the optional email you provided.',
                'तुम्ही दिलेल्या ईमेलवरही बुकिंगची प्रत पाठवली आहे.'
              )}
            </p>
          )}
        </div>

        {privateStatusUrl && (
          <div className="mt-5 rounded-3xl border border-champagne/30 bg-deep-black/70 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Link2 className="h-4 w-4 text-champagne" />
                <h2 className="font-display text-lg font-semibold text-white">
                  {tr('Private Status Access Link', 'खाजगी स्थिती लिंक')}
                </h2>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => copyText(privateStatusUrl, setCopiedLink)}
              >
                {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedLink
                  ? tr('Private Link Copied', 'खाजगी लिंक कॉपी झाली')
                  : tr('Copy Private Link', 'खाजगी लिंक कॉपी करा')}
              </Button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-muted-text">
              {tr(
                'Save or bookmark this unique link to check your booking confirmation status later without creating an account. Do not share it publicly.',
                'खाते न बनवता नंतर बुकिंग स्थिती तपासण्यासाठी ही लिंक जतन करा. इतरांसोबत शेअर करू नका.'
              )}
            </p>
            <p className="mt-2 truncate rounded-xl border border-charcoal-border bg-charcoal px-3 py-2 font-mono text-[11px] text-champagne-light">
              {privateStatusUrl}
            </p>
          </div>
        )}

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <div className="rounded-3xl border border-charcoal-border bg-charcoal/70 p-5">
            <h2 className="font-display text-xl font-semibold text-white">
              {tr('Celebration Details', 'सेलिब्रेशन तपशील')}
            </h2>
            <div className="mt-3">
              <DetailRow icon={Sparkles} label={tr('Package', 'पॅकेज')}>
                {snapshot?.packageName || booking.selectedPackageName}
                {snapshot?.variantLabel || booking.packageVariantLabel
                  ? ` · ${snapshot?.variantLabel || booking.packageVariantLabel}`
                  : ''}
              </DetailRow>
              <DetailRow icon={CalendarDays} label={tr('Date', 'तारीख')}>
                {formatDate(booking.bookingDate, { language })}
              </DetailRow>
              <DetailRow icon={Clock3} label={tr('Time', 'वेळ')}>
                {formatTimeRange(booking.startTime, booking.endTime)}
              </DetailRow>
              <DetailRow icon={Users} label={tr('Guests', 'पाहुणे')}>
                {booking.numberOfGuests}
              </DetailRow>
              {booking.cakePreference && (
                <DetailRow icon={Sparkles} label={tr('Cake', 'केक')}>
                  {booking.cakePreference}
                </DetailRow>
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-charcoal-border bg-charcoal/70 p-5">
            <h2 className="font-display text-xl font-semibold text-white">
              {tr('Pricing & Contact', 'किंमत आणि संपर्क')}
            </h2>
            <div className="mt-3">
              <DetailRow icon={Sparkles} label={tr('Calculated Total', 'एकूण रक्कम')}>
                <span className="text-champagne">
                  {formatCurrency(booking.totalAmount)}
                </span>
              </DetailRow>
              {typeof booking.baseAmount === 'number' && booking.addOnAmount > 0 && (
                <DetailRow icon={Sparkles} label={tr('Breakdown', 'तपशील')}>
                  <span className="text-xs text-muted-text">
                    {formatCurrency(booking.baseAmount)} + {formatCurrency(booking.addOnAmount)}{' '}
                    {tr('add-ons', 'अ‍ॅड-ऑन्स')}
                  </span>
                </DetailRow>
              )}
              <DetailRow icon={Phone} label={tr('Mobile', 'मोबाईल')}>
                {phoneDisplay}
              </DetailRow>
              <DetailRow icon={CalendarDays} label={tr('Occasion', 'प्रसंग')}>
                {t(`occasions.${booking.occasion}`) !== `occasions.${booking.occasion}`
                  ? t(`occasions.${booking.occasion}`)
                  : booking.occasion}
              </DetailRow>
              <DetailRow icon={ShieldCheck} label={tr('Enquiry Status', 'चौकशी स्थिती')}>
                {t(`status.${booking.bookingStatus}`) !== `status.${booking.bookingStatus}`
                  ? t(`status.${booking.bookingStatus}`)
                  : booking.bookingStatus}
              </DetailRow>
            </div>
          </div>
        </div>

        {addOnLines.length > 0 && (
          <div className="mt-5 rounded-3xl border border-charcoal-border bg-charcoal/70 p-5">
            <h2 className="font-display text-xl font-semibold text-white">
              {tr('Add-ons Requested', 'निवडलेल्या अतिरिक्त सेवा')}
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
                {tr('Send Details on WhatsApp', 'व्हॉट्सअ‍ॅपवर तपशील पाठवा')}
              </h2>
              <p className="mt-0.5 text-xs text-muted-text">
                {tr(
                  'Share your booking reference directly with our venue coordinator on WhatsApp for fast confirmation.',
                  'जलद पुष्टीसाठी तुमचा बुकिंग क्रमांक आमच्या टीमला व्हॉट्सअ‍ॅपवर पाठवा.'
                )}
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
              {whatsappCopied ? tr('Copied', 'कॉपी झाले') : tr('Copy Message', 'संदेश कॉपी करा')}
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
                {tr('Enquire on WhatsApp', 'व्हॉट्सअ‍ॅपवर चौकशी करा')}
              </Button>
            </div>
          ) : (
            <p className="mt-3 text-xs text-muted-text">
              {tr(
                'WhatsApp direct link appears automatically once the business WhatsApp number is configured in venue settings. Use “Copy Message” above to keep your details handy.',
                'व्हॉट्सअ‍ॅप क्रमांक सेट झाल्यावर थेट लिंक येथे दिसेल. तोपर्यंत वरील “संदेश कॉपी करा” बटण वापरा.'
              )}
            </p>
          )}
        </div>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button to="/" variant="secondary">
            <Home className="h-4 w-4" />
            {tr('Back to Home', 'मुख्यपृष्ठावर जा')}
          </Button>
          <Button to="/availability" variant="outline">
            {tr('Check Another Slot', 'दुसरा स्लॉट तपासा')}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default BookingConfirmationPage;
