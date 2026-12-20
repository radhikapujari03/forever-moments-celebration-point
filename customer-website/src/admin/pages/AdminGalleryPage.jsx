import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Edit3,
  Eye,
  EyeOff,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { FormField, fieldClassName } from '../../components/FormField';
import { useLanguage } from '../../hooks/useLanguage';
import { usePageMeta } from '../../hooks/usePageMeta';
import {
  createAdminGalleryItem,
  deleteAdminGalleryItem,
  deleteMediaImage,
  fetchAdminGallery,
  fetchMediaStatus,
  resolveBackendAssetUrl,
  updateAdminGalleryItem,
  uploadMediaImage,
} from '../../services/adminService';
import { readImageFileAsDataUrl } from '../../utils/mediaValidation';

const DEFAULT_CATEGORIES = [
  'Venue',
  'Celebration Decorations',
  'Decor',
  'Experience',
  'Celebrations',
];

const FOLDER_OPTIONS = [
  { value: 'gallery', label: 'Gallery Images' },
  { value: 'venue', label: 'Venue Photographs' },
  { value: 'decorations', label: 'Celebration Decoration Photographs' },
];

export function AdminGalleryPage() {
  const { tr } = useLanguage();

  usePageMeta({
    title: tr('Gallery Management | Admin Console', 'गॅलरी व्यवस्थापन | अ‍ॅडमिन कन्सोल'),
    description: tr(
      'Upload gallery images, add categories, edit titles, toggle visibility, and delete items.',
      'गॅलरी फोटो अपलोड करा, श्रेणी जोडा, शीर्षके संपादित करा किंवा लपवा.'
    ),
  });

  const [items, setItems] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState({ type: '', text: '' });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({
    title: '',
    category: 'Venue',
    customCategory: '',
    folder: 'gallery',
    imageUrl: '',
    cloudinaryPublicId: '',
    description: '',
    isActive: true,
  });
  const [mediaStatus, setMediaStatus] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const [res, statusRes] = await Promise.all([
        fetchAdminGallery(),
        fetchMediaStatus().catch(() => null),
      ]);
      setItems(res.data.items || []);
      if (statusRes?.data) setMediaStatus(statusRes.data);
    } catch (err) {
      setError(err.message || 'Unable to load gallery items.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => {
      load();
    });
  }, [load]);

  const categories = useMemo(() => {
    const set = new Set(DEFAULT_CATEGORIES);
    items.forEach((item) => {
      if (item.category) set.add(item.category);
    });
    return Array.from(set).sort();
  }, [items]);

  const filteredItems = useMemo(() => {
    if (categoryFilter === 'All') return items;
    return items.filter((item) => item.category === categoryFilter);
  }, [items, categoryFilter]);

  const openCreate = () => {
    setEditingItem(null);
    setForm({
      title: '',
      category: categories[0] || 'Venue',
      customCategory: '',
      folder: 'gallery',
      imageUrl: '',
      cloudinaryPublicId: '',
      description: '',
      isActive: true,
    });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingItem(item);
    setForm({
      title: item.title || '',
      category: item.category || 'Venue',
      customCategory: '',
      folder: 'gallery',
      imageUrl: item.imageUrl || '',
      cloudinaryPublicId: item.cloudinaryPublicId || '',
      description: item.description || '',
      isActive: Boolean(item.isActive),
    });
    setModalOpen(true);
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setNotice({ type: '', text: '' });

    try {
      const dataUrl = await readImageFileAsDataUrl(file);
      const res = await uploadMediaImage(dataUrl, form.folder);
      setForm((prev) => ({
        ...prev,
        imageUrl: res.data.imageUrl,
        cloudinaryPublicId: res.data.publicId || '',
        title: prev.title || file.name.replace(/\.[^.]+$/, ''),
      }));
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.message || 'Image upload failed (use PNG/JPG/WebP under 5 MB).',
      });
    } finally {
      setUploading(false);
    }
  };

  const handleClearPreview = async () => {
    if (form.cloudinaryPublicId && !editingItem) {
      await deleteMediaImage(form.cloudinaryPublicId).catch(() => {});
    }
    setForm((prev) => ({ ...prev, imageUrl: '', cloudinaryPublicId: '' }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setNotice({ type: '', text: '' });

    const finalCategory =
      form.category === '__custom__' && form.customCategory.trim()
        ? form.customCategory.trim()
        : form.category;

    const payload = {
      title: form.title.trim(),
      category: finalCategory,
      imageUrl: form.imageUrl.trim(),
      cloudinaryPublicId: form.cloudinaryPublicId || '',
      description: form.description.trim(),
      isActive: Boolean(form.isActive),
    };

    try {
      if (editingItem) {
        const res = await updateAdminGalleryItem(editingItem._id, payload);
        setItems((prev) =>
          prev.map((item) => (item._id === editingItem._id ? res.data.image : item))
        );
        setNotice({ type: 'success', text: 'Gallery image updated.' });
      } else {
        const res = await createAdminGalleryItem(payload);
        setItems((prev) => [res.data.image, ...prev]);
        setNotice({ type: 'success', text: 'Gallery image added.' });
      }
      setModalOpen(false);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err.errors?.[0]?.message || err.message || 'Unable to save gallery item.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item) => {
    setBusyId(item._id);
    try {
      const res = await updateAdminGalleryItem(item._id, {
        isActive: !item.isActive,
      });
      setItems((prev) =>
        prev.map((entry) => (entry._id === item._id ? res.data.image : entry))
      );
      setNotice({
        type: 'success',
        text: `"${item.title}" ${res.data.image.isActive ? 'enabled' : 'disabled'}.`,
      });
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Could not update status.' });
    } finally {
      setBusyId('');
    }
  };

  const handleDelete = async (item) => {
    setBusyId(item._id);
    try {
      await deleteAdminGalleryItem(item._id);
      setItems((prev) => prev.filter((entry) => entry._id !== item._id));
      setNotice({ type: 'success', text: `"${item.title}" deleted.` });
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Could not delete item.' });
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne">
            {tr('Media Showcase', 'मीडिया संग्रह')}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-white">
            {tr('Gallery Management', 'गॅलरी व्यवस्थापन')}
          </h1>
          <p className="mt-1 text-sm text-muted-text">
            {tr(
              'Upload gallery, venue, and celebration decoration photos via',
              'गॅलरी, हॉल आणि सजावटीचे फोटो अपलोड करा —'
            )}{' '}
            {mediaStatus?.cloudinaryConfigured
              ? tr('Cloudinary (auto-optimized)', 'क्लाउडिनरी (स्वयं-ऑप्टिमाइझ्ड)')
              : tr('server media storage', 'सर्व्हर मीडिया स्टोरेज')}
            .
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={load} variant="secondary" size="sm" disabled={loading}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            {tr('Refresh', 'रिफ्रेश करा')}
          </Button>
          <Button onClick={openCreate} variant="primary" size="sm">
            <Plus className="h-4 w-4" />
            {tr('Upload Image', 'फोटो अपलोड करा')}
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {['All', ...categories].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              categoryFilter === cat
                ? 'border-champagne bg-champagne text-deep-black'
                : 'border-charcoal-border bg-charcoal text-muted-text hover:text-white'
            }`}
          >
            {cat === 'All' ? tr('All', 'सर्व') : cat}
          </button>
        ))}
      </div>

      {notice.text && (
        <Alert variant={notice.type === 'error' ? 'error' : 'success'}>
          {notice.text}
        </Alert>
      )}
      {error && <Alert variant="error">{error}</Alert>}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-64 animate-pulse rounded-2xl bg-charcoal/60" />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-charcoal-border bg-charcoal/50 p-12 text-center text-sm text-muted-text">
          No gallery items in this category.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredItems.map((item) => {
            const busy = busyId === item._id;
            return (
              <article
                key={item._id}
                className={`overflow-hidden rounded-2xl border bg-charcoal/80 ${
                  item.isActive ? 'border-charcoal-border' : 'border-charcoal-border/50 opacity-70'
                }`}
              >
                <div className="theme-photo-overlay relative aspect-[4/3] bg-deep-black">
                  <img
                    src={resolveBackendAssetUrl(item.imageUrl)}
                    alt={item.title}
                    className="h-full w-full object-cover"
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      if (!e.currentTarget.dataset.fallback) {
                        e.currentTarget.dataset.fallback = '1';
                        e.currentTarget.src = '/images/experience-venue.jpg';
                      }
                    }}
                  />
                  <span className="absolute top-3 left-3 rounded-full border border-champagne/30 bg-deep-black/80 px-2.5 py-0.5 text-[10px] font-medium text-champagne">
                    {item.category}
                  </span>
                  <span
                    className={`absolute top-3 right-3 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                      item.isActive
                        ? 'bg-emerald-400/20 text-emerald-200'
                        : 'bg-black/75 text-muted-text'
                    }`}
                  >
                    {item.isActive ? tr('Visible', 'दिसणारे') : tr('Hidden', 'लपवलेले')}
                  </span>
                </div>

                <div className="space-y-3 p-4">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-white">
                      {item.title}
                    </h2>
                    {item.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-muted-text">
                        {item.description}
                      </p>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="inline-flex min-h-[36px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-champagne/40 px-3 text-xs text-champagne hover:bg-champagne hover:text-deep-black"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      {tr('Edit', 'संपादित करा')}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleToggleActive(item)}
                      className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border border-charcoal-border px-3 text-xs text-muted-text hover:text-white disabled:opacity-50"
                    >
                      {item.isActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      {item.isActive ? tr('Disable', 'बंद करा') : tr('Enable', 'सुरू करा')}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDelete(item)}
                      aria-label={`Delete ${item.title}`}
                      className="inline-flex min-h-[36px] cursor-pointer items-center justify-center rounded-full border border-red-400/35 px-3 text-xs text-red-300 hover:bg-red-400/10 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-champagne/35 bg-charcoal p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-charcoal-border pb-4">
              <h2 className="font-display text-2xl font-semibold text-white">
                {editingItem ? 'Edit Gallery Item' : 'Upload Gallery Image'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="cursor-pointer rounded-full border border-charcoal-border p-2 text-muted-text hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <FormField label="Media Collection / Folder" htmlFor="gal-folder">
                <select
                  id="gal-folder"
                  value={form.folder}
                  onChange={(e) => setForm((p) => ({ ...p, folder: e.target.value }))}
                  className={fieldClassName}
                >
                  {FOLDER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </FormField>

              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-champagne/40 bg-deep-black/40 p-5 text-center text-xs text-muted-text hover:border-champagne">
                <Upload className="h-5 w-5 text-champagne" />
                <span>
                  {uploading
                    ? 'Uploading & optimizing image…'
                    : 'Choose image from computer (PNG, JPG, WebP, max 5MB)'}
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>

              {form.imageUrl && (
                <div className="relative overflow-hidden rounded-2xl border border-charcoal-border bg-deep-black">
                  <img
                    src={resolveBackendAssetUrl(form.imageUrl)}
                    alt="Upload preview"
                    className="max-h-48 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={handleClearPreview}
                    className="absolute top-2 right-2 cursor-pointer rounded-full bg-black/80 px-2.5 py-1 text-[11px] text-[#fecaca] hover:bg-red-500/80"
                  >
                    Remove
                  </button>
                </div>
              )}

              <FormField label="Image URL" htmlFor="gal-url" required>
                <input
                  id="gal-url"
                  required
                  value={form.imageUrl}
                  onChange={(e) => setForm((p) => ({ ...p, imageUrl: e.target.value }))}
                  placeholder="/uploads/gallery/... or https://..."
                  className={fieldClassName}
                />
              </FormField>

              <FormField label="Image Title" htmlFor="gal-title" required>
                <input
                  id="gal-title"
                  required
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  className={fieldClassName}
                />
              </FormField>

              <FormField label="Category" htmlFor="gal-cat" required>
                <select
                  id="gal-cat"
                  value={form.category}
                  onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                  className={fieldClassName}
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  <option value="__custom__">+ Add new category…</option>
                </select>
              </FormField>

              {form.category === '__custom__' && (
                <FormField label="New Category Name" htmlFor="gal-new-cat" required>
                  <input
                    id="gal-new-cat"
                    required
                    value={form.customCategory}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, customCategory: e.target.value }))
                    }
                    placeholder="e.g. Anniversary, Proposals"
                    className={fieldClassName}
                  />
                </FormField>
              )}

              <FormField label="Description" htmlFor="gal-desc">
                <textarea
                  id="gal-desc"
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  className={fieldClassName}
                />
              </FormField>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" disabled={saving || uploading}>
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving…' : 'Save Image'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminGalleryPage;
