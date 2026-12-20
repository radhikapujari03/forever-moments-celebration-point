import { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  CalendarCog,
  Globe,
  Package,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { FormField, fieldClassName } from '../../components/FormField';
import { useLanguage } from '../../hooks/useLanguage';
import { usePageMeta } from '../../hooks/usePageMeta';
import {
  deleteMediaImage,
  fetchAdminPackages,
  fetchAdminSettings,
  resolveBackendAssetUrl,
  updateAdminPackage,
  updateAdminSettings,
  uploadMediaImage,
} from '../../services/adminService';
import { toDateInputValue } from '../../utils/format';
import { readImageFileAsDataUrl } from '../../utils/mediaValidation';

const WEEKDAY_NAMES = [
  { value: 0, label: 'Sunday' },
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
];

const URL_PATTERN = /^(?:$|https?:\/\/.+|\/.+)/i;
const EMAIL_PATTERN = /^(?:$|[^\s@]+@[^\s@]+\.[^\s@]{2,})$/;
const PHONE_PATTERN = /^(?:$|[0-9+\s()-]{7,25})$/;

function normalizeSettingsState(loaded) {
  return {
    ...loaded,
    businessName: loaded.businessName || 'Forever Moments Celebration Point',
    businessDescription: loaded.businessDescription || '',
    whatsappNumber: loaded.whatsappNumber || '',
    contactNumber: loaded.contactNumber || '',
    contactEmail: loaded.contactEmail || '',
    businessAddress: loaded.businessAddress || '',
    googleMapsUrl: loaded.googleMapsUrl || '',
    instagramUrl: loaded.instagramUrl || '',
    facebookUrl: loaded.facebookUrl || '',
    cancellationPolicy: loaded.cancellationPolicy || '',
    logoUrl: loaded.logoUrl || '',
    logoPublicId: loaded.logoPublicId || '',
    heroImageUrl: loaded.heroImageUrl || '',
    heroImagePublicId: loaded.heroImagePublicId || '',
    aboutContent: loaded.aboutContent || '',
    showGallery: loaded.showGallery !== false,
    holidays: (loaded.holidays || []).map((h) => ({
      date: toDateInputValue(h.date),
      label: h.label || '',
    })),
  };
}

function normalizePackageDraft(pkg) {
  return {
    ...pkg,
    originalPrice: pkg.originalPrice ?? '',
    durationLabel: pkg.durationLabel || '',
    featuresText: (pkg.features || []).join('\n'),
    variants: Array.isArray(pkg.variants)
      ? pkg.variants.map((v) => ({
          ...v,
          originalPrice: v.originalPrice ?? '',
        }))
      : [],
  };
}

export function AdminSettingsPage() {
  const { tr } = useLanguage();

  usePageMeta({
    title: tr('Business Settings | Admin Console', 'व्यवसाय सेटिंग्ज | अ‍ॅडमिन कन्सोल'),
    description: tr(
      'Manage business information, booking schedule rules, website branding, and package settings in MongoDB.',
      'व्यवसाय माहिती, बुकिंग वेळापत्रक नियम, वेबसाइट ब्रँडिंग आणि पॅकेज सेटिंग्ज व्यवस्थापित करा.'
    ),
  });

  const localizedTabs = [
    { id: 'business', label: tr('Business Information', 'व्यवसाय माहिती'), icon: Building2 },
    { id: 'booking', label: tr('Booking Settings', 'बुकिंग सेटिंग्ज'), icon: CalendarCog },
    { id: 'website', label: tr('Website Settings', 'वेबसाइट सेटिंग्ज'), icon: Globe },
    { id: 'packages', label: tr('Package Settings', 'पॅकेज सेटिंग्ज'), icon: Package },
  ];

  const [tab, setTab] = useState('business');
  const [settings, setSettings] = useState(null);
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingPkgId, setSavingPkgId] = useState('');
  const [uploadingField, setUploadingField] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [notice, setNotice] = useState({ type: '', text: '' });
  const [newHoliday, setNewHoliday] = useState({ date: '', label: '' });

  const load = useCallback(async () => {
    setError('');
    try {
      const [settingsRes, pkgRes] = await Promise.all([
        fetchAdminSettings(),
        fetchAdminPackages(),
      ]);
      setSettings(normalizeSettingsState(settingsRes.data.settings));
      setPackages((pkgRes.data.items || []).map(normalizePackageDraft));
    } catch (err) {
      setError(err.message || 'Unable to load business settings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => {
      load();
    });
  }, [load]);

  const updateField = (field, value) => {
    setSettings((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    setNotice({ type: '', text: '' });
  };

  const toggleAvailableDay = (dayValue) => {
    setSettings((prev) => {
      const closed = prev.weeklyClosedDays || [];
      const nextClosed = closed.includes(dayValue)
        ? closed.filter((d) => d !== dayValue)
        : [...closed, dayValue].sort((a, b) => a - b);
      return { ...prev, weeklyClosedDays: nextClosed };
    });
  };

  const addHoliday = () => {
    if (!newHoliday.date) return;
    setSettings((prev) => {
      if ((prev.holidays || []).some((h) => h.date === newHoliday.date)) return prev;
      return {
        ...prev,
        holidays: [
          ...(prev.holidays || []),
          { date: newHoliday.date, label: newHoliday.label.trim() },
        ].sort((a, b) => a.date.localeCompare(b.date)),
      };
    });
    setNewHoliday({ date: '', label: '' });
  };

  const handleAssetUpload = async (fieldUrl, fieldPublicId, event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadingField(fieldUrl);
    setNotice({ type: '', text: '' });
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      const res = await uploadMediaImage(dataUrl, 'venue');
      setSettings((prev) => ({
        ...prev,
        [fieldUrl]: res.data.imageUrl,
        [fieldPublicId]: res.data.publicId || '',
      }));
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.message || 'Image upload failed (PNG/JPG/WebP, max 5MB).',
      });
    } finally {
      setUploadingField('');
    }
  };

  const handleClearAsset = async (fieldUrl, fieldPublicId) => {
    const publicId = settings?.[fieldPublicId];
    if (publicId) {
      await deleteMediaImage(publicId).catch(() => {});
    }
    setSettings((prev) => ({ ...prev, [fieldUrl]: '', [fieldPublicId]: '' }));
  };

  const validateBeforeSave = () => {
    const errs = {};
    if (!settings.businessName?.trim() || settings.businessName.trim().length < 2) {
      errs.businessName = 'Business name must be at least 2 characters.';
    }
    if (!PHONE_PATTERN.test(settings.whatsappNumber || '')) {
      errs.whatsappNumber = 'Enter a valid WhatsApp number (7-25 characters).';
    }
    if (!PHONE_PATTERN.test(settings.contactNumber || '')) {
      errs.contactNumber = 'Enter a valid contact number (7-25 characters).';
    }
    if (!EMAIL_PATTERN.test(settings.contactEmail || '')) {
      errs.contactEmail = 'Enter a valid email address.';
    }
    if (!URL_PATTERN.test(settings.googleMapsUrl || '')) {
      errs.googleMapsUrl = 'Enter a valid http(s) Google Maps URL.';
    }
    if (!URL_PATTERN.test(settings.instagramUrl || '')) {
      errs.instagramUrl = 'Enter a valid http(s) Instagram URL.';
    }
    if (!URL_PATTERN.test(settings.facebookUrl || '')) {
      errs.facebookUrl = 'Enter a valid http(s) Facebook URL.';
    }
    if (!URL_PATTERN.test(settings.logoUrl || '')) {
      errs.logoUrl = 'Enter a valid URL or relative path for the logo.';
    }
    if (!URL_PATTERN.test(settings.heroImageUrl || '')) {
      errs.heroImageUrl = 'Enter a valid URL or relative path for the hero image.';
    }
    return errs;
  };

  const handleSaveSettings = async (event) => {
    event.preventDefault();
    const errs = validateBeforeSave();
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      setNotice({
        type: 'error',
        text: 'Please fix the highlighted validation errors before saving.',
      });
      return;
    }

    setSaving(true);
    setNotice({ type: '', text: '' });
    setFieldErrors({});

    try {
      const res = await updateAdminSettings({
        businessName: settings.businessName.trim(),
        businessDescription: (settings.businessDescription || '').trim(),
        whatsappNumber: (settings.whatsappNumber || '').trim(),
        contactNumber: (settings.contactNumber || '').trim(),
        contactEmail: (settings.contactEmail || '').trim().toLowerCase(),
        businessAddress: (settings.businessAddress || '').trim(),
        googleMapsUrl: (settings.googleMapsUrl || '').trim(),
        instagramUrl: (settings.instagramUrl || '').trim(),
        facebookUrl: (settings.facebookUrl || '').trim(),
        openTime: settings.openTime,
        closeTime: settings.closeTime,
        slotIntervalMinutes: Number(settings.slotIntervalMinutes),
        bufferMinutes: Number(settings.bufferMinutes),
        pendingHoldMinutes: Number(settings.pendingHoldMinutes),
        bookingHorizonDays: Number(settings.bookingHorizonDays),
        minNoticeMinutes: Number(settings.minNoticeMinutes),
        weeklyClosedDays: settings.weeklyClosedDays || [],
        holidays: settings.holidays || [],
        isAcceptingBookings: Boolean(settings.isAcceptingBookings),
        timezone: settings.timezone || 'Asia/Kolkata',
        cancellationPolicy: (settings.cancellationPolicy || '').trim(),
        logoUrl: (settings.logoUrl || '').trim(),
        logoPublicId: settings.logoPublicId || '',
        heroImageUrl: (settings.heroImageUrl || '').trim(),
        heroImagePublicId: settings.heroImagePublicId || '',
        aboutContent: (settings.aboutContent || '').trim(),
        showGallery: Boolean(settings.showGallery),
      });
      setSettings(normalizeSettingsState(res.data.settings));
      setNotice({
        type: 'success',
        text: 'Business settings saved to MongoDB and published to the customer website.',
      });
    } catch (err) {
      if (Array.isArray(err.errors) && err.errors.length > 0) {
        const mapped = {};
        err.errors.forEach((item) => {
          if (item?.field) mapped[item.field] = item.message;
        });
        setFieldErrors(mapped);
      }
      setNotice({
        type: 'error',
        text: err.errors?.[0]?.message || err.message || 'Unable to save settings.',
      });
    } finally {
      setSaving(false);
    }
  };

  const updatePackageField = (pkgId, field, value) => {
    setPackages((prev) =>
      prev.map((pkg) => (pkg._id === pkgId ? { ...pkg, [field]: value } : pkg))
    );
  };

  const updateVariantField = (pkgId, variantIdx, field, value) => {
    setPackages((prev) =>
      prev.map((pkg) => {
        if (pkg._id !== pkgId) return pkg;
        const nextVariants = (pkg.variants || []).map((v, idx) =>
          idx === variantIdx ? { ...v, [field]: value } : v
        );
        return { ...pkg, variants: nextVariants };
      })
    );
  };

  const handleSavePackage = async (pkg) => {
    setSavingPkgId(pkg._id);
    setNotice({ type: '', text: '' });

    const features = String(pkg.featuresText || '')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const payload = {
      price: Number(pkg.price),
      ...(pkg.originalPrice !== '' && pkg.originalPrice !== null
        ? { originalPrice: Number(pkg.originalPrice) }
        : {}),
      durationMinutes: Number(pkg.durationMinutes),
      durationLabel: (pkg.durationLabel || '').trim(),
      features,
      isActive: Boolean(pkg.isActive),
      variants: (pkg.variants || []).map((v) => ({
        id: v.id,
        label: v.label,
        price: Number(v.price),
        ...(v.originalPrice !== '' && v.originalPrice !== null && v.originalPrice !== undefined
          ? { originalPrice: Number(v.originalPrice) }
          : {}),
        description: v.description || '',
      })),
    };

    try {
      const res = await updateAdminPackage(pkg._id, payload);
      setPackages((prev) =>
        prev.map((item) =>
          item._id === pkg._id ? normalizePackageDraft(res.data.package) : item
        )
      );
      setNotice({
        type: 'success',
        text: `${res.data.package.name} settings saved to MongoDB.`,
      });
    } catch (err) {
      setNotice({
        type: 'error',
        text:
          err.errors?.[0]?.message ||
          err.message ||
          `Unable to save ${pkg.name}.`,
      });
    } finally {
      setSavingPkgId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne">
            {tr('Configuration', 'कॉन्फिगरेशन')}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-white">
            {tr('Business Settings', 'व्यवसाय सेटिंग्ज')}
          </h1>
          <p className="mt-1 text-sm text-muted-text">
            {tr(
              'Manage business information, booking schedule rules, website branding, and package settings in MongoDB.',
              'व्यवसाय माहिती, बुकिंग वेळापत्रक, वेबसाइट ब्रँडिंग आणि पॅकेज सेटिंग्ज डेटाबेसमध्ये अद्ययावत करा.'
            )}
          </p>
        </div>
        <Button onClick={load} variant="secondary" size="sm" disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          {tr('Refresh', 'रिफ्रेश करा')}
        </Button>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-charcoal-border pb-4">
        {localizedTabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setTab(id);
              setNotice({ type: '', text: '' });
            }}
            className={`inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full border px-4 text-xs font-semibold uppercase tracking-wider transition-colors ${
              tab === id
                ? 'border-champagne bg-champagne text-deep-black'
                : 'border-charcoal-border bg-charcoal text-muted-text hover:border-champagne/40 hover:text-white'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {notice.text && (
        <Alert variant={notice.type === 'error' ? 'error' : 'success'}>
          {notice.text}
        </Alert>
      )}
      {error && <Alert variant="error">{error}</Alert>}

      {loading || !settings ? (
        <div className="h-72 animate-pulse rounded-3xl bg-charcoal/60" />
      ) : tab === 'packages' ? (
        <section className="space-y-4">
          <div className="rounded-2xl border border-charcoal-border bg-charcoal/70 px-5 py-4 text-xs text-muted-text">
            Edit package prices, original prices, durations, inclusions, and booking availability directly below. Changes apply immediately to the Packages page and booking engine.
          </div>

          {packages.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-charcoal-border bg-charcoal/50 p-10 text-center text-sm text-muted-text">
              No packages found in MongoDB. Add packages from the Packages section.
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-3">
              {packages.map((pkg) => (
                <div
                  key={pkg._id}
                  className="flex flex-col justify-between rounded-3xl border border-charcoal-border bg-charcoal/80 p-5"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2 border-b border-charcoal-border pb-3">
                      <h2 className="font-display text-xl font-semibold text-white">
                        {pkg.name}
                      </h2>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-white">
                        <input
                          type="checkbox"
                          checked={Boolean(pkg.isActive)}
                          onChange={(e) =>
                            updatePackageField(pkg._id, 'isActive', e.target.checked)
                          }
                          className="h-4 w-4 accent-[#d6b46a]"
                        />
                        Available
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <FormField label="Price (₹)" htmlFor={`ps-price-${pkg._id}`}>
                        <input
                          id={`ps-price-${pkg._id}`}
                          type="number"
                          min={0}
                          value={pkg.price}
                          onChange={(e) =>
                            updatePackageField(pkg._id, 'price', e.target.value)
                          }
                          className={fieldClassName}
                        />
                      </FormField>
                      <FormField label="Original Price (₹)" htmlFor={`ps-orig-${pkg._id}`}>
                        <input
                          id={`ps-orig-${pkg._id}`}
                          type="number"
                          min={0}
                          value={pkg.originalPrice}
                          onChange={(e) =>
                            updatePackageField(pkg._id, 'originalPrice', e.target.value)
                          }
                          className={fieldClassName}
                        />
                      </FormField>
                      <FormField label="Duration (mins)" htmlFor={`ps-dur-${pkg._id}`}>
                        <input
                          id={`ps-dur-${pkg._id}`}
                          type="number"
                          min={15}
                          max={1440}
                          value={pkg.durationMinutes}
                          onChange={(e) =>
                            updatePackageField(pkg._id, 'durationMinutes', e.target.value)
                          }
                          className={fieldClassName}
                        />
                      </FormField>
                      <FormField label="Duration Label" htmlFor={`ps-lbl-${pkg._id}`}>
                        <input
                          id={`ps-lbl-${pkg._id}`}
                          type="text"
                          value={pkg.durationLabel}
                          onChange={(e) =>
                            updatePackageField(pkg._id, 'durationLabel', e.target.value)
                          }
                          placeholder="e.g. 1 hour"
                          className={fieldClassName}
                        />
                      </FormField>
                    </div>

                    {pkg.variants?.length > 0 && (
                      <div className="space-y-2 rounded-2xl border border-charcoal-border bg-deep-black/40 p-3">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-champagne">
                          Option Variants
                        </p>
                        {pkg.variants.map((variant, idx) => (
                          <div key={variant.id} className="grid grid-cols-2 gap-2">
                            <FormField
                              label={`${variant.label} Price`}
                              htmlFor={`pv-price-${pkg._id}-${variant.id}`}
                            >
                              <input
                                id={`pv-price-${pkg._id}-${variant.id}`}
                                type="number"
                                min={0}
                                value={variant.price}
                                onChange={(e) =>
                                  updateVariantField(pkg._id, idx, 'price', e.target.value)
                                }
                                className={fieldClassName}
                              />
                            </FormField>
                            <FormField
                              label="Original Price"
                              htmlFor={`pv-orig-${pkg._id}-${variant.id}`}
                            >
                              <input
                                id={`pv-orig-${pkg._id}-${variant.id}`}
                                type="number"
                                min={0}
                                value={variant.originalPrice}
                                onChange={(e) =>
                                  updateVariantField(
                                    pkg._id,
                                    idx,
                                    'originalPrice',
                                    e.target.value
                                  )
                                }
                                className={fieldClassName}
                              />
                            </FormField>
                          </div>
                        ))}
                      </div>
                    )}

                    <FormField
                      label="Inclusions (one per line)"
                      htmlFor={`ps-inc-${pkg._id}`}
                    >
                      <textarea
                        id={`ps-inc-${pkg._id}`}
                        rows={4}
                        value={pkg.featuresText}
                        onChange={(e) =>
                          updatePackageField(pkg._id, 'featuresText', e.target.value)
                        }
                        className={fieldClassName}
                      />
                    </FormField>
                  </div>

                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    disabled={savingPkgId === pkg._id}
                    onClick={() => handleSavePackage(pkg)}
                    className="mt-4 w-full"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {savingPkgId === pkg._id ? 'Saving…' : 'Save Package Settings'}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : (
        <form
          onSubmit={handleSaveSettings}
          noValidate
          className="space-y-6 rounded-3xl border border-charcoal-border bg-charcoal/80 p-6"
        >
          {tab === 'business' && (
            <div className="space-y-5">
              <div>
                <h2 className="font-display text-2xl font-semibold text-white">
                  Business Information
                </h2>
                <p className="mt-1 text-xs text-muted-text">
                  Displayed across the header, footer, contact page, and WhatsApp booking links. No hardcoded contact details are used.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label="Business Name"
                  htmlFor="biz-name"
                  required
                  error={fieldErrors.businessName}
                >
                  <input
                    id="biz-name"
                    type="text"
                    value={settings.businessName}
                    onChange={(e) => updateField('businessName', e.target.value)}
                    className={fieldClassName}
                  />
                </FormField>

                <FormField
                  label="Contact Email"
                  htmlFor="biz-email"
                  error={fieldErrors.contactEmail}
                >
                  <input
                    id="biz-email"
                    type="email"
                    value={settings.contactEmail}
                    onChange={(e) => updateField('contactEmail', e.target.value)}
                    placeholder="hello@forevermoments.in"
                    className={fieldClassName}
                  />
                </FormField>

                <FormField
                  label="Contact Number"
                  htmlFor="biz-phone"
                  error={fieldErrors.contactNumber}
                >
                  <input
                    id="biz-phone"
                    type="tel"
                    value={settings.contactNumber}
                    onChange={(e) => updateField('contactNumber', e.target.value)}
                    placeholder="+91 98765 43210"
                    className={fieldClassName}
                  />
                </FormField>

                <FormField
                  label="WhatsApp Number"
                  htmlFor="biz-wa"
                  error={fieldErrors.whatsappNumber}
                  hint="Include country code without + (e.g. 919876543210)"
                >
                  <input
                    id="biz-wa"
                    type="tel"
                    value={settings.whatsappNumber}
                    onChange={(e) => updateField('whatsappNumber', e.target.value)}
                    placeholder="919876543210"
                    className={fieldClassName}
                  />
                </FormField>
              </div>

              <FormField
                label="Business Description"
                htmlFor="biz-desc"
                error={fieldErrors.businessDescription}
              >
                <textarea
                  id="biz-desc"
                  rows={2}
                  value={settings.businessDescription}
                  onChange={(e) => updateField('businessDescription', e.target.value)}
                  className={fieldClassName}
                />
              </FormField>

              <FormField
                label="Full Business Address"
                htmlFor="biz-addr"
                error={fieldErrors.businessAddress}
              >
                <textarea
                  id="biz-addr"
                  rows={2}
                  value={settings.businessAddress}
                  onChange={(e) => updateField('businessAddress', e.target.value)}
                  placeholder="Floor, Building, Street, Area, City, State, PIN"
                  className={fieldClassName}
                />
              </FormField>

              <div className="grid gap-4 sm:grid-cols-3">
                <FormField
                  label="Google Maps Location URL"
                  htmlFor="biz-maps"
                  error={fieldErrors.googleMapsUrl}
                >
                  <input
                    id="biz-maps"
                    type="url"
                    value={settings.googleMapsUrl}
                    onChange={(e) => updateField('googleMapsUrl', e.target.value)}
                    placeholder="https://maps.google.com/..."
                    className={fieldClassName}
                  />
                </FormField>

                <FormField
                  label="Instagram URL"
                  htmlFor="biz-ig"
                  error={fieldErrors.instagramUrl}
                >
                  <input
                    id="biz-ig"
                    type="url"
                    value={settings.instagramUrl}
                    onChange={(e) => updateField('instagramUrl', e.target.value)}
                    placeholder="https://instagram.com/..."
                    className={fieldClassName}
                  />
                </FormField>

                <FormField
                  label="Facebook URL"
                  htmlFor="biz-fb"
                  error={fieldErrors.facebookUrl}
                >
                  <input
                    id="biz-fb"
                    type="url"
                    value={settings.facebookUrl}
                    onChange={(e) => updateField('facebookUrl', e.target.value)}
                    placeholder="https://facebook.com/..."
                    className={fieldClassName}
                  />
                </FormField>
              </div>
            </div>
          )}

          {tab === 'booking' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-charcoal-border pb-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-white">
                    Booking Settings
                  </h2>
                  <p className="mt-1 text-xs text-muted-text">
                    Controls live calendar slot generation, buffer times, advance horizon, and cancellation policy.
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-champagne/40 bg-deep-black/60 px-4 py-2 text-xs font-medium text-white">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.isAcceptingBookings)}
                    onChange={(e) =>
                      updateField('isAcceptingBookings', e.target.checked)
                    }
                    className="h-4 w-4 accent-[#d6b46a]"
                  />
                  Accepting online bookings
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <FormField label="Opening Hours (24h)" htmlFor="s-open">
                  <input
                    id="s-open"
                    type="time"
                    value={settings.openTime}
                    onChange={(e) => updateField('openTime', e.target.value)}
                    className={fieldClassName}
                  />
                </FormField>
                <FormField label="Closing Hours (24h)" htmlFor="s-close">
                  <input
                    id="s-close"
                    type="time"
                    value={settings.closeTime}
                    onChange={(e) => updateField('closeTime', e.target.value)}
                    className={fieldClassName}
                  />
                </FormField>
                <FormField label="Booking Slot Interval (mins)" htmlFor="s-interval">
                  <input
                    id="s-interval"
                    type="number"
                    min={5}
                    max={720}
                    value={settings.slotIntervalMinutes}
                    onChange={(e) =>
                      updateField('slotIntervalMinutes', e.target.value)
                    }
                    className={fieldClassName}
                  />
                </FormField>
                <FormField label="Buffer Time (mins)" htmlFor="s-buffer">
                  <input
                    id="s-buffer"
                    type="number"
                    min={0}
                    max={240}
                    value={settings.bufferMinutes}
                    onChange={(e) => updateField('bufferMinutes', e.target.value)}
                    className={fieldClassName}
                  />
                </FormField>
                <FormField label="Max Advance Booking (days)" htmlFor="s-horizon">
                  <input
                    id="s-horizon"
                    type="number"
                    min={1}
                    max={730}
                    value={settings.bookingHorizonDays}
                    onChange={(e) =>
                      updateField('bookingHorizonDays', e.target.value)
                    }
                    className={fieldClassName}
                  />
                </FormField>
                <FormField
                  label="Pending Hold Policy (mins)"
                  htmlFor="s-hold"
                  hint="0 = hold while Pending until reviewed; 1440 = 24 hours"
                >
                  <input
                    id="s-hold"
                    type="number"
                    min={0}
                    max={10080}
                    value={settings.pendingHoldMinutes}
                    onChange={(e) =>
                      updateField('pendingHoldMinutes', e.target.value)
                    }
                    className={fieldClassName}
                  />
                </FormField>
                <FormField label="Minimum Notice (mins)" htmlFor="s-notice">
                  <input
                    id="s-notice"
                    type="number"
                    min={0}
                    max={43200}
                    value={settings.minNoticeMinutes}
                    onChange={(e) => updateField('minNoticeMinutes', e.target.value)}
                    className={fieldClassName}
                  />
                </FormField>
                <FormField label="Venue Timezone" htmlFor="s-tz">
                  <input
                    id="s-tz"
                    value={settings.timezone || 'Asia/Kolkata'}
                    onChange={(e) => updateField('timezone', e.target.value)}
                    className={fieldClassName}
                  />
                </FormField>
              </div>

              <div>
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-text">
                  Available Booking Days
                </p>
                <p className="mt-0.5 text-[11px] text-muted-text">
                  Toggle which days of the week customers can book online.
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {WEEKDAY_NAMES.map((day) => {
                    const isClosed = (settings.weeklyClosedDays || []).includes(
                      day.value
                    );
                    const isAvailable = !isClosed;
                    return (
                      <button
                        key={day.value}
                        type="button"
                        onClick={() => toggleAvailableDay(day.value)}
                        className={`min-h-[38px] cursor-pointer rounded-full border px-3.5 text-xs font-medium transition-colors ${
                          isAvailable
                            ? 'border-emerald-400/45 bg-emerald-400/15 text-emerald-200'
                            : 'border-red-400/40 bg-red-400/10 text-red-200'
                        }`}
                      >
                        {day.label} {isAvailable ? '(Open)' : '(Closed)'}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 border-t border-charcoal-border pt-5">
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-text">
                  Holidays &amp; Closure Dates
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="date"
                    value={newHoliday.date}
                    onChange={(e) =>
                      setNewHoliday((prev) => ({ ...prev, date: e.target.value }))
                    }
                    className={`${fieldClassName} sm:w-48`}
                  />
                  <input
                    type="text"
                    value={newHoliday.label}
                    onChange={(e) =>
                      setNewHoliday((prev) => ({ ...prev, label: e.target.value }))
                    }
                    placeholder="Holiday or maintenance label"
                    className={`${fieldClassName} flex-1`}
                  />
                  <Button type="button" onClick={addHoliday} variant="secondary" size="sm">
                    <Plus className="h-4 w-4" />
                    Add holiday
                  </Button>
                </div>

                {settings.holidays?.length > 0 && (
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {settings.holidays.map((holiday) => (
                      <li
                        key={holiday.date}
                        className="flex items-center justify-between gap-3 rounded-xl border border-charcoal-border bg-deep-black/50 px-3.5 py-2.5 text-xs"
                      >
                        <span>
                          <strong className="text-white">{holiday.date}</strong>
                          {holiday.label ? (
                            <span className="ml-2 text-muted-text">· {holiday.label}</span>
                          ) : null}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateField(
                              'holidays',
                              settings.holidays.filter((h) => h.date !== holiday.date)
                            )
                          }
                          aria-label={`Remove holiday ${holiday.date}`}
                          className="cursor-pointer text-muted-text hover:text-red-300"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <FormField
                label="Cancellation Policy"
                htmlFor="s-cancel-policy"
                hint="Displayed to customers during booking and cancellation requests."
              >
                <textarea
                  id="s-cancel-policy"
                  rows={3}
                  value={settings.cancellationPolicy}
                  onChange={(e) => updateField('cancellationPolicy', e.target.value)}
                  placeholder="Describe notice period, rescheduling rules, and refund policy…"
                  className={fieldClassName}
                />
              </FormField>
            </div>
          )}

          {tab === 'website' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-charcoal-border pb-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold text-white">
                    Website Settings
                  </h2>
                  <p className="mt-1 text-xs text-muted-text">
                    Customize branding assets, hero photo, about story, gallery visibility, and social links.
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-champagne/40 bg-deep-black/60 px-4 py-2 text-xs font-medium text-white">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.showGallery)}
                    onChange={(e) => updateField('showGallery', e.target.checked)}
                    className="h-4 w-4 accent-[#d6b46a]"
                  />
                  Show Gallery on website
                </label>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                {/* Business Logo */}
                <div className="space-y-3 rounded-2xl border border-charcoal-border bg-deep-black/40 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-champagne">
                    Business Logo
                  </p>
                  <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-champagne/40 bg-charcoal/50 p-4 text-center text-xs text-muted-text hover:border-champagne">
                    <Upload className="h-4 w-4 text-champagne" />
                    <span>
                      {uploadingField === 'logoUrl'
                        ? 'Uploading logo…'
                        : 'Upload logo (PNG/JPG/WebP, max 5MB)'}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => handleAssetUpload('logoUrl', 'logoPublicId', e)}
                      className="hidden"
                    />
                  </label>
                  {settings.logoUrl && (
                    <div className="relative flex items-center gap-3 rounded-xl border border-charcoal-border bg-charcoal p-3">
                      <img
                        src={resolveBackendAssetUrl(settings.logoUrl)}
                        alt="Business logo preview"
                        className="h-14 w-14 rounded-full border border-champagne/40 object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => handleClearAsset('logoUrl', 'logoPublicId')}
                        className="ml-auto cursor-pointer text-xs text-red-300 hover:underline"
                      >
                        Remove logo
                      </button>
                    </div>
                  )}
                  <FormField
                    label="Logo URL"
                    htmlFor="web-logo"
                    error={fieldErrors.logoUrl}
                  >
                    <input
                      id="web-logo"
                      value={settings.logoUrl}
                      onChange={(e) => updateField('logoUrl', e.target.value)}
                      placeholder="https://res.cloudinary.com/... or /images/..."
                      className={fieldClassName}
                    />
                  </FormField>
                </div>

                {/* Hero Image */}
                <div className="space-y-3 rounded-2xl border border-charcoal-border bg-deep-black/40 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-champagne">
                    Hero Image
                  </p>
                  <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-champagne/40 bg-charcoal/50 p-4 text-center text-xs text-muted-text hover:border-champagne">
                    <Upload className="h-4 w-4 text-champagne" />
                    <span>
                      {uploadingField === 'heroImageUrl'
                        ? 'Uploading hero image…'
                        : 'Upload hero image (PNG/JPG/WebP, max 5MB)'}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) =>
                        handleAssetUpload('heroImageUrl', 'heroImagePublicId', e)
                      }
                      className="hidden"
                    />
                  </label>
                  {settings.heroImageUrl && (
                    <div className="relative overflow-hidden rounded-xl border border-charcoal-border bg-charcoal">
                      <img
                        src={resolveBackendAssetUrl(settings.heroImageUrl)}
                        alt="Hero preview"
                        className="max-h-36 w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          handleClearAsset('heroImageUrl', 'heroImagePublicId')
                        }
                        className="absolute top-2 right-2 cursor-pointer rounded-full bg-black/80 px-2.5 py-1 text-[11px] text-[#fecaca]"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                  <FormField
                    label="Hero Image URL"
                    htmlFor="web-hero"
                    error={fieldErrors.heroImageUrl}
                  >
                    <input
                      id="web-hero"
                      value={settings.heroImageUrl}
                      onChange={(e) => updateField('heroImageUrl', e.target.value)}
                      placeholder="https://res.cloudinary.com/... or /images/..."
                      className={fieldClassName}
                    />
                  </FormField>
                </div>
              </div>

              <FormField
                label="About Section Content"
                htmlFor="web-about"
                hint="Separate paragraphs with a blank line. Displayed on the About page."
              >
                <textarea
                  id="web-about"
                  rows={5}
                  value={settings.aboutContent}
                  onChange={(e) => updateField('aboutContent', e.target.value)}
                  placeholder="Share your venue story and celebration experience…"
                  className={fieldClassName}
                />
              </FormField>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label="Instagram URL"
                  htmlFor="web-ig"
                  error={fieldErrors.instagramUrl}
                >
                  <input
                    id="web-ig"
                    type="url"
                    value={settings.instagramUrl}
                    onChange={(e) => updateField('instagramUrl', e.target.value)}
                    placeholder="https://instagram.com/..."
                    className={fieldClassName}
                  />
                </FormField>

                <FormField
                  label="Facebook URL"
                  htmlFor="web-fb"
                  error={fieldErrors.facebookUrl}
                >
                  <input
                    id="web-fb"
                    type="url"
                    value={settings.facebookUrl}
                    onChange={(e) => updateField('facebookUrl', e.target.value)}
                    placeholder="https://facebook.com/..."
                    className={fieldClassName}
                  />
                </FormField>
              </div>
            </div>
          )}

          <div className="flex justify-end border-t border-charcoal-border pt-4">
            <Button
              type="submit"
              disabled={saving || Boolean(uploadingField)}
              variant="primary"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving to MongoDB…' : 'Save Business Settings'}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

export default AdminSettingsPage;
