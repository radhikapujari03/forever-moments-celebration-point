import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import { useAppContext } from '../../hooks/useAppContext';
import { useLanguage } from '../../hooks/useLanguage';
import {
  createEnquiry,
  fetchPackages,
} from '../../services/publicService';
import {
  BOOKING_OCCASIONS,
  buildWhatsAppEnquiryUrl,
  validateEnquiryForm,
} from '../../utils/bookingWhatsApp';
import { formatCurrency, formatDate } from '../../utils/format';
import { mapApiPackage } from '../../utils/packageDisplay';
import { Button } from '../../components/Button';

const TODAY_ISO = new Date().toISOString().split('T')[0];

export function BookingEnquiryForm({
  initialSelection,
  onClose,
  showCloseButton = false,
}) {
  const { siteSettings } = useAppContext();
  const { language, t, tr } = useLanguage();
  const [packages, setPackages] = useState([]);
  const [values, setValues] = useState({
    customerName: '',
    mobileNumber: '',
    email: '',
    occasion: 'Birthday',
    packageName: initialSelection?.packageName || '',
    preferredDate: '',
    guestCount: '',
    message: '',
  });

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchPackages()
      .then((res) => {
        if (!cancelled) {
          const items = (res?.data?.items || []).map(mapApiPackage);
          setPackages(items);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const businessName =
    siteSettings?.businessName || 'Forever Moments Celebration Point';
  const whatsappNumber =
    siteSettings?.whatsappNumber || siteSettings?.contactNumber || '';

  const whatsappMessage = useMemo(() => {
    const record = submittedRecord || values;
    return [
      `Hello ${businessName},`,
      'I have a celebration enquiry:',
      '',
      `Name: ${record.name || record.customerName}`,
      `Mobile: ${record.phone || record.mobileNumber}`,
      `Occasion: ${record.occasion}`,
      record.packageName ? `Interested Package: ${record.packageName}` : null,
      record.preferredDate ? `Preferred Date: ${formatDate(record.preferredDate, { language })}` : null,
      record.guestCount ? `Guests: ${record.guestCount}` : null,
      `Details: ${record.message || values.message || 'Please share slot availability.'}`,
    ]
      .filter(Boolean)
      .join('\n');
  }, [businessName, language, submittedRecord, values]);

  const whatsappUrl = buildWhatsAppEnquiryUrl(whatsappMessage, whatsappNumber);

  const updateField = (field, nextValue) => {
    setValues((prev) => ({ ...prev, [field]: nextValue }));
    setSubmitError('');
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const validationErrors = validateEnquiryForm(values);
    setErrors(validationErrors);
    setSubmitError('');
    if (Object.keys(validationErrors).length > 0) return;

    const composedMessage = [
      values.packageName ? `Package: ${values.packageName}` : null,
      values.guestCount ? `Guests: ${values.guestCount}` : null,
      values.message.trim() || `Enquiry regarding ${values.occasion}`,
    ]
      .filter(Boolean)
      .join(' | ');

    setSubmitting(true);
    try {
      const response = await createEnquiry({
        name: values.customerName.trim(),
        phone: values.mobileNumber.trim(),
        email: values.email.trim(),
        occasion: values.occasion,
        preferredDate: values.preferredDate || undefined,
        message: composedMessage,
      });

      setSubmittedRecord({
        ...(response?.data?.enquiry || {}),
        packageName: values.packageName,
        guestCount: values.guestCount,
      });
    } catch (requestError) {
      setSubmitError(
        requestError?.message ||
          'Unable to send your enquiry right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(whatsappMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  if (submittedRecord) {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-champagne/40 bg-deep-black/80 p-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-champagne" />
            <div>
              <h4 className="font-display text-xl font-semibold text-white">
                {tr('Enquiry Received', 'चौकशी प्राप्त झाली')}
              </h4>
              <p className="mt-1 text-sm text-muted-text">
                {tr(
                  'Your enquiry has been saved for our team.',
                  'तुमची चौकशी आमच्या टीमकडे जतन केली आहे.'
                )}{' '}
                {whatsappUrl
                  ? tr(
                      'You can also send this summary directly on WhatsApp for a quicker chat.',
                      'त्वरित संवादासाठी तुम्ही हा सारांश थेट व्हॉट्सअ‍ॅपवरही पाठवू शकता.'
                    )
                  : tr(
                      'Our team will reach out to confirm slot availability.',
                      'स्लॉट उपलब्धता निश्चित करण्यासाठी आमची टीम तुमच्याशी संपर्क साधेल.'
                    )}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-charcoal-border bg-deep-black p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-champagne">
              {tr('WhatsApp Summary', 'व्हॉट्सअ‍ॅप सारांश')}
            </span>
            <button
              type="button"
              onClick={handleCopyMessage}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-charcoal-border px-3 py-1 text-xs text-muted-text transition-colors hover:border-champagne/50 hover:text-white"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-champagne" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              {copied ? tr('Copied', 'कॉपी केले') : tr('Copy message', 'संदेश कॉपी करा')}
            </button>
          </div>
          <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap font-sans text-xs leading-relaxed text-white/90">
            {whatsappMessage}
          </pre>
        </div>

        <div className="flex flex-wrap gap-3">
          {whatsappUrl && (
            <Button
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              variant="primary"
              size="md"
              className="flex-1"
            >
              <MessageCircle className="h-4 w-4" />
              {tr('Continue on WhatsApp', 'व्हॉट्सअ‍ॅपवर पुढे जा')}
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={() => setSubmittedRecord(null)}
          >
            {tr('Send Another Enquiry', 'पुन्हा चौकशी पाठवा')}
          </Button>
          {showCloseButton && (
            <Button type="button" variant="secondary" size="md" onClick={onClose}>
              {t('common.close')}
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {submitError && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-rose-400/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="enquiry-customer-name"
            className="mb-1.5 block text-xs font-medium text-muted-text"
          >
            {tr('Full Name', 'पूर्ण नाव')} <span className="text-champagne">*</span>
          </label>
          <input
            id="enquiry-customer-name"
            type="text"
            value={values.customerName}
            onChange={(e) => updateField('customerName', e.target.value)}
            placeholder={tr('Your full name', 'तुमचे पूर्ण नाव')}
            className="w-full rounded-xl border border-charcoal-border bg-deep-black px-3.5 py-2.5 text-sm text-white placeholder:text-muted-text/60 focus:border-champagne focus:outline-none"
          />
          {errors.customerName && (
            <p className="mt-1 text-xs text-blush">{errors.customerName}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="enquiry-mobile-number"
            className="mb-1.5 block text-xs font-medium text-muted-text"
          >
            {tr('Mobile Number', 'मोबाईल नंबर')} <span className="text-champagne">*</span>
          </label>
          <input
            id="enquiry-mobile-number"
            type="tel"
            value={values.mobileNumber}
            onChange={(e) => updateField('mobileNumber', e.target.value)}
            placeholder={tr('10-digit mobile number', '१० अंकी मोबाईल नंबर')}
            className="w-full rounded-xl border border-charcoal-border bg-deep-black px-3.5 py-2.5 text-sm text-white placeholder:text-muted-text/60 focus:border-champagne focus:outline-none"
          />
          {errors.mobileNumber && (
            <p className="mt-1 text-xs text-blush">{errors.mobileNumber}</p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="enquiry-occasion"
            className="mb-1.5 block text-xs font-medium text-muted-text"
          >
            {tr('Occasion', 'प्रसंग')} <span className="text-champagne">*</span>
          </label>
          <select
            id="enquiry-occasion"
            value={values.occasion}
            onChange={(e) => updateField('occasion', e.target.value)}
            className="w-full rounded-xl border border-charcoal-border bg-deep-black px-3.5 py-2.5 text-sm text-white focus:border-champagne focus:outline-none"
          >
            {BOOKING_OCCASIONS.map((occasion) => (
              <option key={occasion} value={occasion}>
                {t(`occasions.${occasion}`)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="enquiry-package"
            className="mb-1.5 block text-xs font-medium text-muted-text"
          >
            {tr('Interested Package', 'आवडते पॅकेज')}
          </label>
          <select
            id="enquiry-package"
            value={values.packageName}
            onChange={(e) => updateField('packageName', e.target.value)}
            className="w-full rounded-xl border border-charcoal-border bg-deep-black px-3.5 py-2.5 text-sm text-white focus:border-champagne focus:outline-none"
          >
            <option value="">{tr('General Enquiry', 'सामान्य चौकशी')}</option>
            {packages.map((pkg) => (
              <option key={pkg.id} value={pkg.name}>
                {pkg.name} ({formatCurrency(pkg.price)})
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="enquiry-date"
            className="mb-1.5 block text-xs font-medium text-muted-text"
          >
            {tr('Preferred Date', 'पसंतीची तारीख')}
          </label>
          <input
            id="enquiry-date"
            type="date"
            min={TODAY_ISO}
            value={values.preferredDate}
            onChange={(e) => updateField('preferredDate', e.target.value)}
            className="w-full rounded-xl border border-charcoal-border bg-deep-black px-3.5 py-2.5 text-sm text-white focus:border-champagne focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="enquiry-email"
            className="mb-1.5 block text-xs font-medium text-muted-text"
          >
            {tr('Email (Optional)', 'ईमेल (पर्यायी)')}
          </label>
          <input
            id="enquiry-email"
            type="email"
            value={values.email}
            onChange={(e) => updateField('email', e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-charcoal-border bg-deep-black px-3.5 py-2.5 text-sm text-white placeholder:text-muted-text/60 focus:border-champagne focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="enquiry-message"
          className="mb-1.5 block text-xs font-medium text-muted-text"
        >
          {tr('Message / Questions', 'संदेश / प्रश्न')} <span className="text-champagne">*</span>
        </label>
        <textarea
          id="enquiry-message"
          rows={3}
          value={values.message}
          onChange={(e) => updateField('message', e.target.value)}
          placeholder={tr(
            'Ask about timing, custom decor, cake preferences, photography, or group bookings...',
            'वेळ, खास सजावट, केक पसंती, फोटोग्राफी किंवा ग्रुप बुकिंगबद्दल विचारा...'
          )}
          className="w-full rounded-xl border border-charcoal-border bg-deep-black px-3.5 py-2.5 text-sm text-white placeholder:text-muted-text/60 focus:border-champagne focus:outline-none"
        />
        {errors.message && (
          <p className="mt-1 text-xs text-blush">{errors.message}</p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <Button to="/book" variant="secondary" size="sm">
          <Sparkles className="h-4 w-4" />
          {tr('Book Specific Time Slot', 'विशिष्ट वेळ स्लॉट बुक करा')}
        </Button>
        <Button type="submit" variant="primary" size="md" loading={submitting}>
          <MessageCircle className="h-4 w-4" />
          {tr('Submit Enquiry', 'चौकशी पाठवा')}
        </Button>
      </div>
    </form>
  );
}

export default BookingEnquiryForm;
