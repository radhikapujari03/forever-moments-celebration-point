import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, Star, Trash2, XCircle } from 'lucide-react';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { useLanguage } from '../../hooks/useLanguage';
import { usePageMeta } from '../../hooks/usePageMeta';
import {
  deleteAdminReview,
  fetchAdminReviews,
  fetchAdminReviewSummary,
  updateAdminReview,
} from '../../services/adminService';
import { formatDate } from '../../utils/format';

const REVIEW_FILTERS = ['All', 'Pending', 'Approved', 'Rejected'];

export function AdminReviewsPage() {
  const { language, tr } = useLanguage();

  usePageMeta({
    title: tr('Reviews Moderation | Admin Console', 'अभिप्राय व्यवस्थापन | अ‍ॅडमिन कन्सोल'),
    description: tr(
      'Approve, reject, and manage customer reviews for Forever Moments Celebration Point.',
      'ग्राहकांचे अभिप्राय मंजूर, नाकार किंवा व्यवस्थापित करा.'
    ),
  });

  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState(null);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState({ type: '', text: '' });
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const params = { limit: 50, sort: '-createdAt' };
      if (statusFilter !== 'All') params.approvalStatus = statusFilter;
      const [listRes, summaryRes] = await Promise.all([
        fetchAdminReviews(params),
        fetchAdminReviewSummary(),
      ]);
      setReviews(listRes.data.items || []);
      setSummary(summaryRes.data);
    } catch (err) {
      setError(err.message || 'Unable to load reviews.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    Promise.resolve().then(() => {
      load();
    });
  }, [load]);

  const handleApproval = async (review, approvalStatus) => {
    setBusyId(review._id);
    setNotice({ type: '', text: '' });
    try {
      const res = await updateAdminReview(review._id, { approvalStatus });
      const updated = res.data.review;
      setReviews((prev) => prev.map((r) => (r._id === updated._id ? updated : r)));
      fetchAdminReviewSummary().then((s) => setSummary(s.data)).catch(() => {});
      setNotice({
        type: 'success',
        text: `Review from ${updated.customerName} marked ${approvalStatus}.`,
      });
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Could not update review.' });
    } finally {
      setBusyId('');
    }
  };

  const handleDelete = async (review) => {
    setBusyId(review._id);
    try {
      await deleteAdminReview(review._id);
      setReviews((prev) => prev.filter((r) => r._id !== review._id));
      fetchAdminReviewSummary().then((s) => setSummary(s.data)).catch(() => {});
      setNotice({ type: 'success', text: 'Review deleted.' });
    } catch (err) {
      setNotice({ type: 'error', text: err.message || 'Could not delete review.' });
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne">
            {tr('Testimonials', 'प्रतिक्रिया')}
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-white">
            {tr('Reviews Moderation', 'अभिप्राय व्यवस्थापन')}
          </h1>
          <p className="mt-1 text-sm text-muted-text">
            {tr(
              'Approve verified celebrations before they appear publicly.',
              'अभिप्राय सार्वजनिकपणे दिसण्यापूर्वी त्यांची तपासणी व मंजुरी द्या.'
            )}
          </p>
        </div>
        <Button onClick={load} variant="secondary" size="sm" disabled={loading}>
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          {tr('Refresh', 'रिफ्रेश करा')}
        </Button>
      </div>

      {summary && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-champagne/35 bg-champagne/10 p-4">
            <p className="text-[10px] uppercase tracking-[0.16em] text-muted-text">
              {tr('Approved Average Rating', 'मंजूर सरासरी रेटिंग')}
            </p>
            <p className="mt-2 flex items-center gap-2 font-display text-3xl font-semibold text-white">
              {summary.averageRating || 0}
              <Star className="h-5 w-5 fill-champagne text-champagne" />
            </p>
          </div>
          <div className="rounded-2xl border border-charcoal-border bg-charcoal/80 p-4">
            <p className="text-[10px] uppercase tracking-[0.16em] text-muted-text">
              {tr('Total Approved Reviews', 'एकूण मंजूर अभिप्राय')}
            </p>
            <p className="mt-2 font-display text-3xl font-semibold text-white">
              {summary.totalReviews ?? 0}
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {REVIEW_FILTERS.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={`cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              statusFilter === status
                ? 'border-champagne bg-champagne text-deep-black'
                : 'border-charcoal-border bg-charcoal text-muted-text hover:text-white'
            }`}
          >
            {status === 'All'
              ? tr('All', 'सर्व')
              : status === 'Pending'
                ? tr('Pending', 'प्रलंबित')
                : status === 'Approved'
                  ? tr('Approved', 'मंजूर')
                  : tr('Rejected', 'नाकारलेले')}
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
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-charcoal/60" />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-charcoal-border bg-charcoal/50 p-12 text-center text-sm text-muted-text">
          {tr('No reviews match this filter.', 'या फिल्टरनुसार कोणतेही अभिप्राय नाहीत.')}
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((review) => {
            const busy = busyId === review._id;
            return (
              <article
                key={review._id}
                className="rounded-2xl border border-charcoal-border bg-charcoal/80 p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-xl font-semibold text-white">
                        {review.customerName}
                      </h2>
                      <span className="inline-flex items-center gap-0.5 text-champagne">
                        {Array.from({ length: review.rating }).map((_, idx) => (
                          <Star key={idx} className="h-3.5 w-3.5 fill-champagne" />
                        ))}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${
                          review.approvalStatus === 'Approved'
                            ? 'border-emerald-400/35 bg-emerald-400/10 text-emerald-300'
                            : review.approvalStatus === 'Rejected'
                              ? 'border-red-400/35 bg-red-400/10 text-red-300'
                              : 'border-champagne/35 bg-champagne/10 text-champagne'
                        }`}
                      >
                        {review.approvalStatus}
                      </span>
                    </div>
                    <p className="text-sm leading-relaxed text-white/90">
                      “{review.review}”
                    </p>
                    <p className="text-[11px] text-muted-text">
                      {tr('Submitted', 'सादर केले:')} {formatDate(review.createdAt, { language })}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {review.approvalStatus !== 'Approved' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleApproval(review, 'Approved')}
                        className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full bg-emerald-400 px-3.5 text-xs font-semibold text-deep-black hover:bg-emerald-300 disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {tr('Approve', 'मंजूर करा')}
                      </button>
                    )}
                    {review.approvalStatus !== 'Rejected' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleApproval(review, 'Rejected')}
                        className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border border-red-400/40 px-3.5 text-xs text-red-300 hover:bg-red-400/10 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        {tr('Reject', 'नाकारा')}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDelete(review)}
                      aria-label="Delete review"
                      className="inline-flex min-h-[36px] cursor-pointer items-center justify-center rounded-full border border-charcoal-border px-3 text-xs text-muted-text hover:border-red-400/40 hover:text-red-300 disabled:opacity-50"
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
    </div>
  );
}

export default AdminReviewsPage;
