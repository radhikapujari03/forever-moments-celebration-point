import { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { Alert } from './Alert';
import { FormField, fieldClassName } from './FormField';
import { useAppContext } from '../hooks/useAppContext';
import { requestBookingCancellation } from '../services/bookingAccountService';

export function CancellationDialog({ booking, onClose, onSubmitted }) {
  const { siteSettings } = useAppContext();
  const [reason, setReason] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!booking) return undefined;
    queueMicrotask(() => {
      setReason('');
      setFieldError('');
      setError('');
      setSubmitting(false);
    });

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [booking, onClose]);

  if (!booking) return null;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    const trimmed = reason.trim();
    if (trimmed.length < 3) {
      setFieldError('Please tell us briefly why you need to cancel (at least 3 characters)');
      return;
    }

    setSubmitting(true);
    try {
      const response = await requestBookingCancellation(booking._id, trimmed);
      onSubmitted?.(response.data.booking);
      onClose?.();
    } catch (requestError) {
      setError(requestError.message || 'Unable to submit your cancellation request');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancellation-dialog-title"
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-lg rounded-3xl border border-champagne/30 bg-charcoal p-6 shadow-2xl sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-champagne/35 bg-champagne/10 text-champagne">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <div>
              <h2
                id="cancellation-dialog-title"
                className="font-display text-xl font-semibold text-white"
              >
                Request cancellation
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-text">
                Booking {booking.bookingId} · {booking.selectedPackageName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cancellation dialog"
            className="cursor-pointer rounded-full border border-charcoal-border p-2 text-muted-text transition-colors hover:border-champagne/50 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
          <Alert variant="info">
            {siteSettings?.cancellationPolicy ||
              'This submits a cancellation request. Our team reviews it and updates your booking status. Your booking stays active until it is approved.'}
          </Alert>

          {error && <Alert variant="error">{error}</Alert>}

          <FormField
            label="Reason for cancellation"
            htmlFor="cancellation-reason"
            required
            error={fieldError}
            hint="This helps our team process your request faster."
          >
            <textarea
              id="cancellation-reason"
              rows={4}
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setFieldError('');
              }}
              maxLength={500}
              placeholder="Share a short reason for cancelling this booking…"
              className={`${fieldClassName} resize-none`}
              disabled={submitting}
            />
          </FormField>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full border border-charcoal-border px-5 text-sm font-medium text-muted-text transition-colors hover:border-champagne/40 hover:text-white disabled:opacity-60"
            >
              Keep booking
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-full bg-champagne px-5 text-sm font-semibold text-deep-black transition-colors hover:bg-champagne-light disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-deep-black/30 border-t-deep-black" />
                  Submitting…
                </>
              ) : (
                'Submit request'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CancellationDialog;
