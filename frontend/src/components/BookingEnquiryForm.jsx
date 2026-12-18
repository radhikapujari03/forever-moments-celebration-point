import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import { PACKAGES, formatINR } from '../data/packages';
import { fetchAvailabilityConfig } from '../services/bookingService';
import {
  BOOKING_OCCASIONS,
  STANDARD_CAKE_OPTIONS,
  buildWhatsAppEnquiryUrl,
  formatBookingWhatsAppMessage,
  validateBookingForm,
} from '../utils/bookingWhatsApp';
import { Button } from './Button';

const TODAY_ISO = new Date().toISOString().split('T')[0];

function getInitialGuestCount(packageId) {
  if (packageId === 'standard') return '2';
  if (packageId === 'premium') return '4';
  if (packageId === 'platinum') return '8';
  return '2';
}

export function BookingEnquiryForm({ initialSelection, onClose, showCloseButton = false }) {
  const initialPkgId = initialSelection?.packageId || 'standard';
  const initialCakePref =
    initialSelection?.variantId || (initialPkgId === 'standard' ? 'without-cake' : 'included');

  const [values, setValues] = useState({
    customerName: '',
    mobileNumber: '',
    occasion: 'Birthday',
    packageId: initialPkgId,
    preferredDate: '',
    preferredTime: '',
    guestCount: getInitialGuestCount(initialPkgId),
    cakePreference: initialCakePref,
    cakeNote: '',
    includeFogEntry: false,
    includePhotoVideo: false,
    additionalRequirements: '',
  });

  const [errors, setErrors] = useState({});
  const [submittedData, setSubmittedData] = useState(null);
  const [copied, setCopied] = useState(false);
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

  const selectedPackage = useMemo(
    () => PACKAGES.find((pkg) => pkg.id === values.packageId) || PACKAGES[0],
    [values.packageId]
  );

  const isStandard = selectedPackage.id === 'standard';
  const isPlatinum = selectedPackage.id === 'platinum';

  const basePrice = useMemo(() => {
    if (isStandard) {
      const variant =
        selectedPackage.variants?.find((v) => v.id === values.cakePreference) ||
        selectedPackage.variants?.[0];
      return variant?.price || 1999;
    }
    return selectedPackage.price;
  }, [isStandard, selectedPackage, values.cakePreference]);

  const fogCost = !isPlatinum && values.includeFogEntry ? 300 : 0;
  const estimatedBaseTotal = basePrice + fogCost;

  const updateField = (field, nextValue) => {
    setValues((prev) => {
      const updated = { ...prev, [field]: nextValue };
      if (field === 'packageId') {
        if (nextValue === 'standard' && !['without-cake', 'with-cake'].includes(prev.cakePreference)) {
          updated.cakePreference = 'without-cake';
        }
        if (nextValue === 'platinum') {
          updated.includeFogEntry = false;
        }
      }
      return updated;
    });
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  useEffect(() => {
    if (!submittedData?.whatsappUrl) return undefined;
    const timer = setTimeout(() => {
      window.open(submittedData.whatsappUrl, '_blank', 'noopener,noreferrer');
    }, 1400);
    return () => clearTimeout(timer);
  }, [submittedData]);

  const handleSubmit = (event) => {
    event.preventDefault();
    const validationErrors = validateBookingForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const message = formatBookingWhatsAppMessage(values);
    const whatsappUrl = buildWhatsAppEnquiryUrl(message, businessWhatsapp);
    setSubmittedData({ message, whatsappUrl });
  };

  const handleCopyMessage = async () => {
    if (!submittedData?.message) return;
    try {
      await navigator.clipboard.writeText(submittedData.message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  if (submittedData) {
    return (
      <div className="space-y-5">
        <div className="flex items-start gap-3 rounded-2xl border border-champagne/40 bg-champagne/10 p-4">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-champagne" />
          <div>
            <h4 className="font-display text-xl font-semibold text-white">
              Booking Enquiry Ready
            </h4>
            <p className="mt-1 text-xs leading-relaxed text-blush">
              {submittedData.whatsappUrl
                ? 'Redirecting you to WhatsApp with your booking details. If it does not open automatically, click the button below.'
                : 'Your booking enquiry summary is ready below. Direct WhatsApp redirect activates once the venue WhatsApp number is configured.'}
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 rounded-2xl border border-blush/30 bg-blush/10 p-3.5 text-xs leading-relaxed text-blush">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-blush" />
          <span>
            <strong>Important:</strong> This is a booking enquiry only. Your slot is not
            confirmed until Forever Moments Celebration Point confirms availability.
          </span>
        </div>

        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-text">
            WhatsApp Enquiry Message Preview
          </p>
          <pre className="mt-2 max-h-56 overflow-y-auto whitespace-pre-wrap rounded-2xl border border-charcoal-border bg-deep-black p-4 font-sans text-xs leading-relaxed text-white/90">
            {submittedData.message}
          </pre>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          {submittedData.whatsappUrl ? (
            <Button
              href={submittedData.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              variant="primary"
              className="flex-1"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Open WhatsApp Now</span>
            </Button>
          ) : (
            <Button onClick={handleCopyMessage} variant="primary" className="flex-1">
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? 'Enquiry Copied!' : 'Copy Enquiry Message'}</span>
            </Button>
          )}
          <Button
            onClick={() => {
              setSubmittedData(null);
              setCopied(false);
            }}
            variant="secondary"
          >
            <Edit3 className="h-4 w-4" />
            <span>Edit Details</span>
          </Button>
          {showCloseButton && onClose && (
            <Button onClick={onClose} variant="ghost">
              Close
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 text-sm">
      {/* Package Selector */}
      <div>
        <label className="block text-xs font-medium uppercase tracking-wider text-muted-text">
          Selected Package *
        </label>
        <div className="mt-2 grid grid-cols-1 gap-2 min-[390px]:grid-cols-3">
          {PACKAGES.map((pkg) => {
            const active = values.packageId === pkg.id;
            return (
              <button
                key={pkg.id}
                type="button"
                onClick={() => updateField('packageId', pkg.id)}
                className={`cursor-pointer rounded-xl border px-3 py-2.5 text-left transition-colors ${
                  active
                    ? 'border-champagne bg-champagne/15 text-white'
                    : 'border-charcoal-border bg-deep-black/70 text-muted-text hover:text-white'
                }`}
              >
                <div className="font-display text-base font-semibold">
                  {pkg.name.replace(' Package', '')}
                </div>
                <div className="text-xs text-champagne">
                  {pkg.variants ? `${formatINR(pkg.variants[0].price)}+` : formatINR(pkg.price)}
                </div>
              </button>
            );
          })}
        </div>
        <p className="mt-1.5 text-[11px] text-muted-text">
          Capacity: <span className="text-blush">{selectedPackage.audience}</span> • Duration:{' '}
          <span className="text-white">{selectedPackage.duration}</span>
        </p>
      </div>

      {/* Customer Name & Mobile */}
      <div className="grid gap-3.5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="enquiry-name"
            className="block text-xs font-medium uppercase tracking-wider text-muted-text"
          >
            Customer Name *
          </label>
          <input
            id="enquiry-name"
            type="text"
            value={values.customerName}
            onChange={(e) => updateField('customerName', e.target.value)}
            placeholder="Your full name"
            className={`mt-1.5 min-h-[44px] w-full rounded-xl border bg-deep-black px-3.5 py-2.5 text-base text-white placeholder:text-muted-text/55 focus:outline-none sm:text-sm ${
              errors.customerName
                ? 'border-rose-400 focus:border-rose-400'
                : 'border-charcoal-border focus:border-champagne'
            }`}
          />
          {errors.customerName && (
            <p className="mt-1 text-xs text-rose-400">{errors.customerName}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="enquiry-mobile"
            className="block text-xs font-medium uppercase tracking-wider text-muted-text"
          >
            Mobile Number *
          </label>
          <input
            id="enquiry-mobile"
            type="tel"
            inputMode="tel"
            value={values.mobileNumber}
            onChange={(e) => updateField('mobileNumber', e.target.value)}
            placeholder="10-digit mobile number"
            className={`mt-1.5 min-h-[44px] w-full rounded-xl border bg-deep-black px-3.5 py-2.5 text-base text-white placeholder:text-muted-text/55 focus:outline-none sm:text-sm ${
              errors.mobileNumber
                ? 'border-rose-400 focus:border-rose-400'
                : 'border-charcoal-border focus:border-champagne'
            }`}
          />
          {errors.mobileNumber && (
            <p className="mt-1 text-xs text-rose-400">{errors.mobileNumber}</p>
          )}
        </div>
      </div>

      {/* Occasion & Guests */}
      <div className="grid gap-3.5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="enquiry-occasion"
            className="block text-xs font-medium uppercase tracking-wider text-muted-text"
          >
            Occasion *
          </label>
          <select
            id="enquiry-occasion"
            value={values.occasion}
            onChange={(e) => updateField('occasion', e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-charcoal-border bg-deep-black px-3.5 py-2.5 text-sm text-white focus:border-champagne focus:outline-none"
          >
            {BOOKING_OCCASIONS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          {errors.occasion && <p className="mt-1 text-xs text-rose-400">{errors.occasion}</p>}
        </div>

        <div>
          <label
            htmlFor="enquiry-guests"
            className="block text-xs font-medium uppercase tracking-wider text-muted-text"
          >
            Number of Guests *
          </label>
          <input
            id="enquiry-guests"
            type="number"
            min="1"
            max="50"
            value={values.guestCount}
            onChange={(e) => updateField('guestCount', e.target.value)}
            placeholder="e.g. 2"
            className={`mt-1.5 w-full rounded-xl border bg-deep-black px-3.5 py-2.5 text-sm text-white placeholder:text-muted-text/55 focus:outline-none ${
              errors.guestCount
                ? 'border-rose-400 focus:border-rose-400'
                : 'border-charcoal-border focus:border-champagne'
            }`}
          />
          {errors.guestCount && (
            <p className="mt-1 text-xs text-rose-400">{errors.guestCount}</p>
          )}
        </div>
      </div>

      {/* Date & Time */}
      <div className="grid gap-3.5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="enquiry-date"
            className="block text-xs font-medium uppercase tracking-wider text-muted-text"
          >
            Preferred Date *
          </label>
          <input
            id="enquiry-date"
            type="date"
            min={TODAY_ISO}
            value={values.preferredDate}
            onChange={(e) => updateField('preferredDate', e.target.value)}
            className={`mt-1.5 w-full rounded-xl border bg-deep-black px-3.5 py-2.5 text-sm text-white focus:outline-none ${
              errors.preferredDate
                ? 'border-rose-400 focus:border-rose-400'
                : 'border-charcoal-border focus:border-champagne'
            }`}
          />
          {errors.preferredDate && (
            <p className="mt-1 text-xs text-rose-400">{errors.preferredDate}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="enquiry-time"
            className="block text-xs font-medium uppercase tracking-wider text-muted-text"
          >
            Preferred Time *
          </label>
          <input
            id="enquiry-time"
            type="time"
            value={values.preferredTime}
            onChange={(e) => updateField('preferredTime', e.target.value)}
            className={`mt-1.5 w-full rounded-xl border bg-deep-black px-3.5 py-2.5 text-sm text-white focus:outline-none ${
              errors.preferredTime
                ? 'border-rose-400 focus:border-rose-400'
                : 'border-charcoal-border focus:border-champagne'
            }`}
          />
          {errors.preferredTime && (
            <p className="mt-1 text-xs text-rose-400">{errors.preferredTime}</p>
          )}
        </div>
      </div>

      {/* Cake Preference */}
      <div>
        <label className="block text-xs font-medium uppercase tracking-wider text-muted-text">
          Cake Preference {isStandard ? '*' : '(Half kg cake included)'}
        </label>
        {isStandard ? (
          <div className="mt-2 space-y-2">
            <div className="grid grid-cols-2 gap-2">
              {STANDARD_CAKE_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => updateField('cakePreference', option.id)}
                  className={`cursor-pointer rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                    values.cakePreference === option.id
                      ? 'border-champagne bg-champagne text-deep-black'
                      : 'border-charcoal-border bg-deep-black/70 text-muted-text hover:text-white'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
            {values.cakePreference === 'with-cake' && (
              <input
                type="text"
                value={values.cakeNote}
                onChange={(e) => updateField('cakeNote', e.target.value)}
                placeholder="Optional flavor or message on cake (e.g., Chocolate Truffle)"
                className="w-full rounded-xl border border-charcoal-border bg-deep-black px-3.5 py-2 text-xs text-white placeholder:text-muted-text/55 focus:border-champagne focus:outline-none"
              />
            )}
          </div>
        ) : (
          <input
            type="text"
            value={values.cakeNote}
            onChange={(e) => updateField('cakeNote', e.target.value)}
            placeholder="Half kg cake included — enter preferred flavor or eggless preference (optional)"
            className="mt-1.5 w-full rounded-xl border border-charcoal-border bg-deep-black px-3.5 py-2.5 text-xs text-white placeholder:text-muted-text/55 focus:border-champagne focus:outline-none"
          />
        )}
      </div>

      {/* Optional Add-ons & Additional Requirements */}
      <div className="space-y-2 rounded-2xl border border-charcoal-border bg-deep-black/60 p-3.5">
        <label className="flex cursor-pointer items-center justify-between gap-3">
          <span className="text-xs text-white">
            Fog Entry {isPlatinum ? '(Included in Platinum)' : '(+₹300)'}
          </span>
          <input
            type="checkbox"
            disabled={isPlatinum}
            checked={isPlatinum || values.includeFogEntry}
            onChange={(e) => updateField('includeFogEntry', e.target.checked)}
            className="h-4 w-4 accent-[#d6b46a]"
          />
        </label>
        <label className="flex cursor-pointer items-center justify-between gap-3">
          <span className="text-xs text-white">
            Photography &amp; Videography (Additional charges)
          </span>
          <input
            type="checkbox"
            checked={values.includePhotoVideo}
            onChange={(e) => updateField('includePhotoVideo', e.target.checked)}
            className="h-4 w-4 accent-[#d6b46a]"
          />
        </label>
      </div>

      <div>
        <label
          htmlFor="enquiry-notes"
          className="block text-xs font-medium uppercase tracking-wider text-muted-text"
        >
          Additional Requirements
        </label>
        <textarea
          id="enquiry-notes"
          rows={2}
          value={values.additionalRequirements}
          onChange={(e) => updateField('additionalRequirements', e.target.value)}
          placeholder="LED birthday/anniversary tag text, surprise timing, song request, or special notes..."
          className="mt-1.5 w-full rounded-xl border border-charcoal-border bg-deep-black px-3.5 py-2 text-xs text-white placeholder:text-muted-text/55 focus:border-champagne focus:outline-none"
        />
      </div>

      {/* Live Estimate & Enquiry Disclaimer */}
      <div className="rounded-2xl border border-champagne/30 bg-champagne/10 px-4 py-3">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-xs font-medium uppercase tracking-wider text-blush">
              Estimated Base Enquiry
            </span>
            <p className="text-[11px] text-muted-text">
              {values.includePhotoVideo
                ? 'Excludes photography & videography additional charges'
                : 'No online payment required — enquiry only'}
            </p>
          </div>
          <span className="text-2xl font-bold tabular-nums text-champagne">
            {formatINR(estimatedBaseTotal)}
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-3 pt-1 sm:flex-row">
        <Button type="submit" variant="primary" className="flex-1">
          <Sparkles className="h-4 w-4" />
          <span>Send Booking Enquiry on WhatsApp</span>
        </Button>
        {showCloseButton && onClose && (
          <Button type="button" onClick={onClose} variant="secondary">
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}

export default BookingEnquiryForm;
