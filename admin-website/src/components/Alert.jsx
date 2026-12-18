import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

const VARIANTS = {
  error: {
    icon: AlertCircle,
    classes: 'border-red-400/35 bg-red-400/10 text-red-200',
  },
  success: {
    icon: CheckCircle2,
    classes: 'border-emerald-400/35 bg-emerald-400/10 text-emerald-200',
  },
  info: {
    icon: Info,
    classes: 'border-champagne/35 bg-champagne/10 text-champagne-light',
  },
};

export function Alert({ variant = 'info', children, className = '' }) {
  if (!children) return null;
  const { icon: Icon, classes } = VARIANTS[variant] || VARIANTS.info;

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm leading-relaxed ${classes} ${className}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export default Alert;
