import { useLanguage } from '../hooks/useLanguage';

const BOOKING_STYLES = {
  Pending: 'border-champagne/40 bg-champagne/10 text-champagne-light',
  Confirmed: 'border-emerald-400/35 bg-emerald-400/10 text-emerald-300',
  Rejected: 'border-red-400/35 bg-red-400/10 text-red-300',
  Cancelled: 'border-blush/35 bg-blush/10 text-blush',
  Completed: 'border-sky-400/35 bg-sky-400/10 text-sky-300',
};

const PAYMENT_STYLES = {
  Unpaid: 'border-charcoal-border bg-deep-black/60 text-muted-text',
  Pending: 'border-champagne/40 bg-champagne/10 text-champagne-light',
  Paid: 'border-emerald-400/35 bg-emerald-400/10 text-emerald-300',
  Refunded: 'border-blush/35 bg-blush/10 text-blush',
};

const DOTS = {
  Pending: 'bg-champagne',
  Confirmed: 'bg-emerald-400',
  Rejected: 'bg-red-400',
  Cancelled: 'bg-blush',
  Completed: 'bg-sky-400',
  Unpaid: 'bg-muted-text',
  Paid: 'bg-emerald-400',
  Refunded: 'bg-blush',
};

export function StatusBadge({ status, kind = 'booking', className = '' }) {
  const { t } = useLanguage();
  if (!status) return null;
  const palette = kind === 'payment' ? PAYMENT_STYLES : BOOKING_STYLES;
  const classes =
    palette[status] || 'border-charcoal-border bg-deep-black/60 text-muted-text';
  const translatedLabel = t(`status.${status}`);
  const displayLabel = translatedLabel === `status.${status}` ? status : translatedLabel;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium tracking-wide ${classes} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${DOTS[status] || 'bg-muted-text'}`} />
      {displayLabel}
    </span>
  );
}

export default StatusBadge;
