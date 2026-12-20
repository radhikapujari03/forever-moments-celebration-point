import { useCallback, useEffect, useState } from 'react';
import { Edit3, Plus, Power, RefreshCw, Save, Trash2, Upload, X } from 'lucide-react';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { FormField, fieldClassName } from '../../components/FormField';
import { useLanguage } from '../../hooks/useLanguage';
import { usePageMeta } from '../../hooks/usePageMeta';
import {
  createAdminPackage,
  deleteAdminPackage,
  deleteMediaImage,
  fetchAdminAddOns,
  fetchAdminPackages,
  resolveBackendAssetUrl,
  updateAdminAddOn,
  updateAdminPackage,
  uploadMediaImage,
} from '../../services/adminService';
import { formatCurrency } from '../../utils/format';
import { readImageFileAsDataUrl } from '../../utils/mediaValidation';

const EMPTY_FORM = {
  name: '',
  description: '',
  price: '',
  originalPrice: '',
  durationMinutes: 60,
  durationLabel: '',
  minGuests: 1,
  maxGuests: 5,
  featuresText: '',
  image: '',
  imagePublicId: '',
  isActive: true,
};

export function AdminPackagesPage() {
  const { tr } = useLanguage();

  usePageMeta({
    title: tr('Package Management | Admin Console', 'पॅकेज व्यवस्थापन | अ‍ॅडमिन कन्सोल'),
    description: tr(
      'Create, edit, price, configure durations, activate/deactivate, and delete celebration packages.',
      'सेलिब्रेशन पॅकेजेस तयार करा, दर व कालावधी बदला आणि व्यवस्थापित करा.'
    ),
  });

  const [packages, setPackages] = useState([]);
  const [addOns, setAddOns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState({ type: '', text: '' });

  const [editingPkg, setEditingPkg] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [variants, setVariants] = useState([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const [pkgRes, addOnRes] = await Promise.all([
        fetchAdminPackages(),
        fetchAdminAddOns(),
      ]);
      setPackages(pkgRes.data.items || []);
      setAddOns(addOnRes.data.items || []);
    } catch (err) {
      setError(err.message || 'Unable to load packages.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => {
      load();
    });
  }, [load]);

  const openCreate = () => {
    setEditingPkg(null);
    setForm(EMPTY_FORM);
    setVariants([]);
    setModalOpen(true);
  };

  const openEdit = (pkg) => {
    setEditingPkg(pkg);
    setForm({
      name: pkg.name || '',
      description: pkg.description || '',
      price: pkg.price ?? '',
      originalPrice: pkg.originalPrice ?? '',
      durationMinutes: pkg.durationMinutes ?? 60,
      durationLabel: pkg.durationLabel || '',
      minGuests: pkg.minGuests ?? 1,
      maxGuests: pkg.maxGuests ?? 5,
      featuresText: (pkg.features || []).join('\n'),
      image: pkg.image || '',
      imagePublicId: pkg.imagePublicId || '',
      isActive: Boolean(pkg.isActive),
    });
    setVariants(
      Array.isArray(pkg.variants)
        ? pkg.variants.map((v) => ({ ...v }))
        : []
    );
    setModalOpen(true);
  };

  const handlePackageImageUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    setNotice({ type: '', text: '' });
    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      const res = await uploadMediaImage(dataUrl, 'packages');
      setForm((prev) => ({
        ...prev,
        image: res.data.imageUrl,
        imagePublicId: res.data.publicId || '',
      }));
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.message || 'Package image upload failed (PNG/JPG/WebP, max 5MB).',
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleRemovePackageImage = async () => {
    if (form.imagePublicId && !editingPkg) {
      await deleteMediaImage(form.imagePublicId).catch(() => {});
    }
    setForm((prev) => ({ ...prev, image: '', imagePublicId: '' }));
  };

  const handleSubmitPackage = async (event) => {
    event.preventDefault();
    setSaving(true);
    setNotice({ type: '', text: '' });

    const features = form.featuresText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      price: Number(form.price),
      ...(form.originalPrice !== '' && form.originalPrice !== null
        ? { originalPrice: Number(form.originalPrice) }
        : {}),
      durationMinutes: Number(form.durationMinutes),
      durationLabel: form.durationLabel.trim(),
      minGuests: Number(form.minGuests),
      maxGuests: Number(form.maxGuests),
      features,
      image: form.image.trim(),
      imagePublicId: form.imagePublicId || '',
      isActive: Boolean(form.isActive),
      variants: variants
        .filter((v) => v.id?.trim() && v.label?.trim())
        .map((v) => ({
          id: v.id.trim().toLowerCase(),
          label: v.label.trim(),
          price: Number(v.price),
          ...(v.originalPrice !== '' && v.originalPrice !== null && v.originalPrice !== undefined
            ? { originalPrice: Number(v.originalPrice) }
            : {}),
          description: v.description || '',
        })),
    };

    try {
      if (editingPkg) {
        const res = await updateAdminPackage(editingPkg._id, payload);
        setPackages((prev) =>
          prev.map((item) => (item._id === editingPkg._id ? res.data.package : item))
        );
        setNotice({ type: 'success', text: `${res.data.package.name} updated.` });
      } else {
        const res = await createAdminPackage(payload);
        setPackages((prev) => [...prev, res.data.package]);
        setNotice({ type: 'success', text: `${res.data.package.name} created.` });
      }
      setModalOpen(false);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.errors?.[0]?.message || err.message || 'Could not save package.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (pkg) => {
    setBusyId(pkg._id);
    setNotice({ type: '', text: '' });
    try {
      const res = await updateAdminPackage(pkg._id, { isActive: !pkg.isActive });
      setPackages((prev) =>
        prev.map((item) => (item._id === pkg._id ? res.data.package : item))
      );
      setNotice({
        type: 'success',
        text: `${pkg.name} ${res.data.package.isActive ? 'activated' : 'deactivated'}.`,
      });
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Could not update package status.' });
    } finally {
      setBusyId('');
    }
  };

  const handleDelete = async (pkg) => {
    setBusyId(pkg._id);
    setNotice({ type: '', text: '' });
    try {
      await deleteAdminPackage(pkg._id);
      setPackages((prev) => prev.filter((item) => item._id !== pkg._id));
      setNotice({ type: 'success', text: `${pkg.name} deleted.` });
    } catch (err) {
      setNotice({
        type: 'error',
        text:
          err.message ||
          'Package could not be deleted (it may be referenced by existing bookings).',
      });
    } finally {
      setBusyId('');
    }
  };

  const handleSaveAddOn = async (addOn) => {
    setBusyId(addOn._id);
    setNotice({ type: '', text: '' });
    try {
      const res = await updateAdminAddOn(addOn._id, {
        price: Number(addOn.price),
        pricingType: addOn.pricingType,
        isActive: Boolean(addOn.isActive),
      });
      setAddOns((prev) =>
        prev.map((item) => (item._id === addOn._id ? res.data.addOn : item))
      );
      setNotice({ type: 'success', text: `${addOn.name} updated.` });
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Unable to update add-on.' });
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne">
            {tr('Catalogue', 'कॅटलॉग')}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-white">
            {tr('Package Management', 'पॅकेज व्यवस्थापन')}
          </h1>
          <p className="mt-1 text-sm text-muted-text">
            {tr(
              'Manage packages, prices, configurable durations, inclusions, and add-on rates stored in MongoDB.',
              'डेटाबेसमधील पॅकेजेस, दर, कालावधी, सुविधा आणि अ‍ॅड-ऑन दर व्यवस्थापित करा.'
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={load} variant="secondary" size="sm" disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            {tr('Refresh', 'रिफ्रेश करा')}
          </Button>
          <Button onClick={openCreate} variant="primary" size="sm">
            <Plus className="h-4 w-4" />
            {tr('Add Package', 'पॅकेज जोडा')}
          </Button>
        </div>
      </div>

      {notice.text && (
        <Alert variant={notice.type === 'error' ? 'error' : 'success'}>
          {notice.text}
        </Alert>
      )}
      {error && <Alert variant="error">{error}</Alert>}

      {loading ? (
        <div className="grid gap-4 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-64 animate-pulse rounded-3xl bg-charcoal/60" />
          ))}
        </div>
      ) : packages.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-charcoal-border bg-charcoal/50 p-12 text-center text-sm text-muted-text">
          No packages created yet. Click &ldquo;Add Package&rdquo; to create your first celebration package.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {packages.map((pkg) => {
            const busy = busyId === pkg._id;
            return (
              <article
                key={pkg._id}
                className={`flex flex-col justify-between rounded-3xl border p-5 ${
                  pkg.isActive
                    ? 'border-charcoal-border bg-charcoal/80'
                    : 'border-charcoal-border/60 bg-charcoal/40 opacity-75'
                }`}
              >
                <div>
                  {pkg.image && (
                    <div className="mb-3 overflow-hidden rounded-2xl border border-charcoal-border bg-deep-black">
                      <img
                        src={resolveBackendAssetUrl(pkg.image)}
                        alt={pkg.name}
                        className="h-32 w-full object-cover"
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          if (!e.currentTarget.dataset.fallback) {
                            e.currentTarget.dataset.fallback = '1';
                            e.currentTarget.src = '/images/experience-venue.jpg';
                          }
                        }}
                      />
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-display text-xl font-semibold text-white">
                        {pkg.name}
                      </h2>
                      <p className="mt-0.5 text-xs text-muted-text">
                        {pkg.minGuests}–{pkg.maxGuests} guests · {pkg.durationMinutes} mins
                        {pkg.durationLabel ? ` (${pkg.durationLabel})` : ''}
                      </p>
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                        pkg.isActive
                          ? 'border-emerald-400/35 bg-emerald-400/10 text-emerald-300'
                          : 'border-charcoal-border bg-deep-black text-muted-text'
                      }`}
                    >
                      {pkg.isActive ? tr('Active', 'सक्रिय') : tr('Inactive', 'निष्क्रिय')}
                    </span>
                  </div>

                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="font-display text-2xl font-bold text-champagne">
                      {formatCurrency(pkg.price)}
                    </span>
                    {pkg.originalPrice && (
                      <span className="text-xs text-muted-text line-through">
                        {formatCurrency(pkg.originalPrice)}
                      </span>
                    )}
                  </div>

                  {pkg.variants?.length > 0 && (
                    <div className="mt-2 space-y-1 rounded-xl border border-charcoal-border bg-deep-black/40 p-2.5 text-xs">
                      {pkg.variants.map((v) => (
                        <div key={v.id} className="flex justify-between">
                          <span className="text-muted-text">{v.label}</span>
                          <span className="font-semibold text-white">
                            {formatCurrency(v.price)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {pkg.features?.length > 0 && (
                    <ul className="mt-3 space-y-1 text-xs text-white/80">
                      {pkg.features.slice(0, 5).map((f) => (
                        <li key={f}>• {f}</li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="mt-5 flex flex-wrap gap-2 border-t border-charcoal-border pt-4">
                  <button
                    type="button"
                    onClick={() => openEdit(pkg)}
                    className="inline-flex min-h-[36px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-champagne/40 px-3 text-xs font-medium text-champagne hover:bg-champagne hover:text-deep-black"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    {tr('Edit', 'संपादित करा')}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleToggleActive(pkg)}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border border-charcoal-border px-3 text-xs text-muted-text hover:text-white disabled:opacity-50"
                  >
                    <Power className="h-3.5 w-3.5" />
                    {pkg.isActive ? tr('Disable', 'बंद करा') : tr('Enable', 'सुरू करा')}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDelete(pkg)}
                    aria-label={`Delete ${pkg.name}`}
                    className="inline-flex min-h-[36px] cursor-pointer items-center justify-center rounded-full border border-red-400/35 px-3 text-xs text-red-300 hover:bg-red-400/10 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add-On Services */}
      {addOns.length > 0 && (
        <section className="space-y-3 border-t border-charcoal-border pt-6">
          <h2 className="font-display text-2xl font-semibold text-white">
            Add-On Services
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {addOns.map((addOn) => (
              <div
                key={addOn._id}
                className="rounded-2xl border border-charcoal-border bg-charcoal/80 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-semibold text-white">
                    {addOn.name}
                  </h3>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-muted-text">
                    <input
                      type="checkbox"
                      checked={Boolean(addOn.isActive)}
                      onChange={(e) =>
                        setAddOns((prev) =>
                          prev.map((item) =>
                            item._id === addOn._id
                              ? { ...item, isActive: e.target.checked }
                              : item
                          )
                        )
                      }
                      className="h-4 w-4 accent-[#d6b46a]"
                    />
                    Active
                  </label>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <FormField label="Price (₹)" htmlFor={`ao-price-${addOn._id}`}>
                    <input
                      id={`ao-price-${addOn._id}`}
                      type="number"
                      min={0}
                      value={addOn.price}
                      onChange={(e) =>
                        setAddOns((prev) =>
                          prev.map((item) =>
                            item._id === addOn._id
                              ? { ...item, price: e.target.value }
                              : item
                          )
                        )
                      }
                      className={fieldClassName}
                    />
                  </FormField>
                  <FormField label="Pricing Type" htmlFor={`ao-type-${addOn._id}`}>
                    <select
                      id={`ao-type-${addOn._id}`}
                      value={addOn.pricingType}
                      onChange={(e) =>
                        setAddOns((prev) =>
                          prev.map((item) =>
                            item._id === addOn._id
                              ? { ...item, pricingType: e.target.value }
                              : item
                          )
                        )
                      }
                      className={fieldClassName}
                    >
                      <option value="fixed">Fixed price</option>
                      <option value="quote">Additional charges</option>
                    </select>
                  </FormField>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={busyId === addOn._id}
                  onClick={() => handleSaveAddOn(addOn)}
                  className="mt-3 w-full"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save Add-on
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Create / Edit Package Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-champagne/35 bg-charcoal p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-charcoal-border pb-4">
              <h2 className="font-display text-2xl font-semibold text-white">
                {editingPkg ? `Edit ${editingPkg.name}` : 'Create New Package'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="cursor-pointer rounded-full border border-charcoal-border p-2 text-muted-text hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitPackage} className="mt-4 space-y-4">
              <FormField label="Package Name" htmlFor="pkg-name" required>
                <input
                  id="pkg-name"
                  required
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  className={fieldClassName}
                />
              </FormField>

              <div className="grid gap-3 sm:grid-cols-2">
                <FormField label="Price (₹)" htmlFor="pkg-price" required>
                  <input
                    id="pkg-price"
                    type="number"
                    min={0}
                    required
                    value={form.price}
                    onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                    className={fieldClassName}
                  />
                </FormField>
                <FormField label="Original Price (₹)" htmlFor="pkg-orig">
                  <input
                    id="pkg-orig"
                    type="number"
                    min={0}
                    value={form.originalPrice}
                    onChange={(e) => setForm((p) => ({ ...p, originalPrice: e.target.value }))}
                    className={fieldClassName}
                  />
                </FormField>
                <FormField label="Duration (minutes)" htmlFor="pkg-dur" required>
                  <input
                    id="pkg-dur"
                    type="number"
                    min={15}
                    max={1440}
                    required
                    value={form.durationMinutes}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, durationMinutes: e.target.value }))
                    }
                    className={fieldClassName}
                  />
                </FormField>
                <FormField label="Duration Display Label" htmlFor="pkg-durlbl">
                  <input
                    id="pkg-durlbl"
                    value={form.durationLabel}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, durationLabel: e.target.value }))
                    }
                    placeholder="e.g. 1 hour, 90 minutes"
                    className={fieldClassName}
                  />
                </FormField>
                <FormField label="Min Guests" htmlFor="pkg-min" required>
                  <input
                    id="pkg-min"
                    type="number"
                    min={1}
                    required
                    value={form.minGuests}
                    onChange={(e) => setForm((p) => ({ ...p, minGuests: e.target.value }))}
                    className={fieldClassName}
                  />
                </FormField>
                <FormField label="Max Guests" htmlFor="pkg-max" required>
                  <input
                    id="pkg-max"
                    type="number"
                    min={1}
                    required
                    value={form.maxGuests}
                    onChange={(e) => setForm((p) => ({ ...p, maxGuests: e.target.value }))}
                    className={fieldClassName}
                  />
                </FormField>
              </div>

              <div className="space-y-3 rounded-2xl border border-charcoal-border bg-deep-black/40 p-3.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-text">
                  Package Photograph (Cloudinary / Media Upload)
                </p>
                <label className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-champagne/40 bg-charcoal/50 p-4 text-center text-xs text-muted-text hover:border-champagne">
                  <Upload className="h-4 w-4 text-champagne" />
                  <span>
                    {uploadingImage
                      ? 'Uploading & optimizing package image…'
                      : 'Upload package photo (JPEG, PNG, WebP, max 5MB)'}
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handlePackageImageUpload}
                    className="hidden"
                  />
                </label>
                {form.image && (
                  <div className="relative overflow-hidden rounded-xl border border-charcoal-border bg-deep-black">
                    <img
                      src={resolveBackendAssetUrl(form.image)}
                      alt="Package preview"
                      className="max-h-40 w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={handleRemovePackageImage}
                      className="absolute top-2 right-2 cursor-pointer rounded-full bg-black/80 px-2.5 py-1 text-[11px] text-[#fecaca] hover:bg-red-500/80"
                    >
                      Remove
                    </button>
                  </div>
                )}
                <FormField label="Or Image URL" htmlFor="pkg-image-url">
                  <input
                    id="pkg-image-url"
                    value={form.image}
                    onChange={(e) => setForm((p) => ({ ...p, image: e.target.value }))}
                    placeholder="https://res.cloudinary.com/... or /images/..."
                    className={fieldClassName}
                  />
                </FormField>
              </div>

              <FormField label="Description" htmlFor="pkg-desc">
                <textarea
                  id="pkg-desc"
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  className={fieldClassName}
                />
              </FormField>

              <FormField
                label="Package Inclusions (one per line)"
                htmlFor="pkg-features"
              >
                <textarea
                  id="pkg-features"
                  rows={4}
                  value={form.featuresText}
                  onChange={(e) => setForm((p) => ({ ...p, featuresText: e.target.value }))}
                  placeholder={'AC hall\nDecoration setup\nBubble entry'}
                  className={fieldClassName}
                />
              </FormField>

              {/* Variants Editor */}
              <div className="space-y-2 rounded-2xl border border-charcoal-border bg-deep-black/40 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-text">
                    Optional Price Variants (e.g. Without cake / With cake)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setVariants((prev) => [
                        ...prev,
                        { id: '', label: '', price: '', originalPrice: '' },
                      ])
                    }
                    className="cursor-pointer text-xs font-medium text-champagne hover:underline"
                  >
                    + Add Variant
                  </button>
                </div>
                {variants.map((variant, idx) => (
                  <div key={idx} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <input
                      placeholder="id (e.g. with-cake)"
                      value={variant.id}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((v, i) => (i === idx ? { ...v, id: e.target.value } : v))
                        )
                      }
                      className={fieldClassName}
                    />
                    <input
                      placeholder="Label"
                      value={variant.label}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((v, i) => (i === idx ? { ...v, label: e.target.value } : v))
                        )
                      }
                      className={fieldClassName}
                    />
                    <input
                      type="number"
                      placeholder="Price"
                      value={variant.price}
                      onChange={(e) =>
                        setVariants((prev) =>
                          prev.map((v, i) => (i === idx ? { ...v, price: e.target.value } : v))
                        )
                      }
                      className={fieldClassName}
                    />
                    <button
                      type="button"
                      onClick={() => setVariants((prev) => prev.filter((_, i) => i !== idx))}
                      className="cursor-pointer rounded-xl border border-red-400/35 text-xs text-red-300 hover:bg-red-400/10"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={saving || uploadingImage}>
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving…' : 'Save Package'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminPackagesPage;
