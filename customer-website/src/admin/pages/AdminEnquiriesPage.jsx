import { useCallback, useEffect, useState } from 'react';
import {
  MessageCircle,
  RefreshCw,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { fieldClassName } from '../../components/FormField';
import { useLanguage } from '../../hooks/useLanguage';
import { usePageMeta } from '../../hooks/usePageMeta';
import {
  deleteAdminEnquiry,
  fetchAdminEnquiries,
  updateAdminEnquiry,
} from '../../services/adminService';
import { formatDateTime } from '../../utils/format';

const ENQUIRY_STATUSES = ['All', 'New', 'In Progress', 'Resolved', 'Closed'];

function buildWhatsAppLink(enquiry) {
  const digits = String(enquiry.phone || '').replace(/\D/g, '');
  if (!digits) return '';
  const target = digits.length === 10 ? `91${digits}` : digits;
  const text = `Hello ${enquiry.customerName}, thank you for contacting Forever Moments Celebration Point regarding "${enquiry.subject || 'your celebration enquiry'}".`;
  return `https://wa.me/${target}?text=${encodeURIComponent(text)}`;
}

export function AdminEnquiriesPage() {
  const { language, t, tr } = useLanguage();

  usePageMeta({
    title: tr('Enquiry Management | Admin Console', 'चौकशी व्यवस्थापन | अ‍ॅडमिन कन्सोल'),
    description: tr(
      'View customer enquiries, update status, save internal notes, and follow up via WhatsApp.',
      'ग्राहक चौकश्या पहा, स्थिती बदला, अंतर्गत नोंदी जतन करा आणि व्हॉट्सअ‍ॅपवर उत्तर द्या.'
    ),
  });

  const [enquiries, setEnquiries] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [notesById, setNotesById] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState({ type: '', text: '' });
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const params = { limit: 50, sort: '-createdAt' };
      if (statusFilter !== 'All') params.status = statusFilter;
      if (search.trim()) params.search = search.trim();
      const res = await fetchAdminEnquiries(params);
      const list = res.data.items || [];
      setEnquiries(list);
      const nextNotes = {};
      list.forEach((item) => {
        nextNotes[item._id] = item.adminNotes || '';
      });
      setNotesById(nextNotes);
    } catch (err) {
      setError(err.message || 'Unable to load enquiries.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    Promise.resolve().then(() => {
      load();
    });
  }, [load]);

  const handleUpdate = async (enquiry, patch) => {
    setBusyId(enquiry._id);
    setNotice({ type: '', text: '' });
    try {
      const res = await updateAdminEnquiry(enquiry._id, patch);
      const updated = res.data.enquiry;
      setEnquiries((prev) => prev.map((e) => (e._id === updated._id ? updated : e)));
      setNotice({ type: 'success', text: `Enquiry from ${updated.customerName} updated.` });
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Unable to update enquiry.' });
    } finally {
      setBusyId('');
    }
  };

  const handleDelete = async (enquiry) => {
    setBusyId(enquiry._id);
    try {
      await deleteAdminEnquiry(enquiry._id);
      setEnquiries((prev) => prev.filter((e) => e._id !== enquiry._id));
      setNotice({ type: 'success', text: 'Enquiry deleted.' });
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Could not delete enquiry.' });
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne">
            {tr('Customer Inbox', 'ग्राहक इनबॉक्स')}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-white">
            {tr('Enquiry Management', 'चौकशी व्यवस्थापन')}
          </h1>
          <p className="mt-1 text-sm text-muted-text">
            {tr(
              'Track enquiries, add internal notes, update statuses, and reply on WhatsApp in one click.',
              'चौकश्या पहा, नोंदी जोडा, स्थिती अपडेट करा आणि एका क्लिकवर व्हॉट्सअ‍ॅपवर उत्तर द्या.'
            )}
          </p>
        </div>
        <Button onClick={load} variant="secondary" size="sm" disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          {tr('Refresh', 'रिफ्रेश करा')}
        </Button>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-charcoal-border bg-charcoal/80 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {ENQUIRY_STATUSES.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                statusFilter === status
                  ? 'border-champagne bg-champagne text-deep-black'
                  : 'border-charcoal-border bg-deep-black/50 text-muted-text hover:text-white'
              }`}
            >
              {status === 'All'
                ? t('common.all')
                : status === 'New'
                  ? tr('New', 'नवीन')
                  : status === 'In Progress'
                    ? tr('In Progress', 'प्रगतीपथावर')
                    : status === 'Resolved'
                      ? tr('Resolved', 'पूर्ण झालेले')
                      : tr('Closed', 'बंद')}
            </button>
          ))}
        </div>
        <div className="relative sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-text" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr('Search name, phone or message…', 'नाव, फोन किंवा संदेश शोधा…')}
            className={`${fieldClassName} pl-9`}
          />
        </div>
      </div>

      {notice.text && (
        <Alert variant={notice.type === 'error' ? 'error' : 'success'}>
          {notice.text}
        </Alert>
      )}
      {error && <Alert variant="error">{error}</Alert>}

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-charcoal/60" />
          ))}
        </div>
      ) : enquiries.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-charcoal-border bg-charcoal/50 p-12 text-center text-sm text-muted-text">
          {tr('No customer enquiries match this filter.', 'या फिल्टरनुसार कोणतीही चौकशी सापडली नाही.')}
        </div>
      ) : (
        <div className="space-y-3">
          {enquiries.map((enquiry) => {
            const whatsappUrl = buildWhatsAppLink(enquiry);
            const busy = busyId === enquiry._id;
            return (
              <article
                key={enquiry._id}
                className="rounded-2xl border border-charcoal-border bg-charcoal/80 p-5"
              >
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-xl font-semibold text-white">
                        {enquiry.customerName}
                      </h2>
                      <span className="rounded-full border border-champagne/35 bg-champagne/10 px-2.5 py-0.5 text-[10px] font-semibold text-champagne">
                        {enquiry.status}
                      </span>
                    </div>
                    <p className="text-xs text-muted-text">
                      {enquiry.phone}
                      {enquiry.email ? ` · ${enquiry.email}` : ''} ·{' '}
                      {formatDateTime(enquiry.createdAt, language)}
                    </p>
                    <p className="pt-1 text-xs font-semibold text-blush">
                      {enquiry.subject || 'Celebration Enquiry'}
                    </p>
                    <p className="text-sm leading-relaxed text-white/90">
                      {enquiry.message}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Status for ${enquiry.customerName}`}
                      value={enquiry.status}
                      disabled={busy}
                      onChange={(e) => handleUpdate(enquiry, { status: e.target.value })}
                      className="min-h-[38px] cursor-pointer rounded-full border border-charcoal-border bg-deep-black px-3 text-xs text-white focus:border-champagne focus:outline-none"
                    >
                      {ENQUIRY_STATUSES.filter((s) => s !== 'All').map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>

                    {whatsappUrl && (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#25D366] px-3.5 text-xs font-semibold text-[#0b1f12] hover:opacity-90"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        WhatsApp
                      </a>
                    )}

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDelete(enquiry)}
                      aria-label="Delete enquiry"
                      className="inline-flex min-h-[38px] cursor-pointer items-center justify-center rounded-full border border-red-400/35 px-3 text-xs text-red-300 hover:bg-red-400/10 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex flex-col gap-2 border-t border-charcoal-border/70 pt-3 sm:flex-row">
                  <input
                    type="text"
                    value={notesById[enquiry._id] ?? ''}
                    onChange={(e) =>
                      setNotesById((prev) => ({
                        ...prev,
                        [enquiry._id]: e.target.value,
                      }))
                    }
                    placeholder={tr('Add internal team notes…', 'अंतर्गत टीम नोट्स जोडा…')}
                    className={`${fieldClassName} flex-1`}
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={busy}
                    onClick={() =>
                      handleUpdate(enquiry, {
                        adminNotes: (notesById[enquiry._id] ?? '').trim(),
                      })
                    }
                  >
                    <Save className="h-3.5 w-3.5" />
                    {tr('Save Note', 'नोंद जतन करा')}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default AdminEnquiriesPage;
