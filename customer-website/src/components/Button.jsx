import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const VARIANT_CLASSES = {
  primary:
    'bg-champagne text-deep-black hover:bg-champagne-light shadow-lg shadow-champagne/15',
  secondary:
    'border border-charcoal-border bg-charcoal text-white hover:border-champagne/70 hover:text-blush',
  outline:
    'border border-champagne/60 bg-transparent text-champagne-light hover:bg-champagne hover:text-deep-black',
  ghost:
    'text-muted-text hover:text-white hover:bg-charcoal/80',
};

const SIZE_CLASSES = {
  sm: 'min-h-[40px] px-4 py-2 text-xs',
  md: 'min-h-[44px] px-5 py-2.5 text-sm',
  lg: 'min-h-[48px] px-7 py-3.5 text-sm sm:text-base',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  to,
  href,
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) {
  const baseClasses = `inline-flex cursor-pointer items-center justify-center gap-2 rounded-full font-medium tracking-wide transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-champagne/70 disabled:pointer-events-none disabled:opacity-50 ${VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary} ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`;

  if (to) {
    return (
      <Link to={to} className={baseClasses} {...props}>
        {children}
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} className={baseClasses} {...props}>
        {children}
      </a>
    );
  }

  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      type={type}
      disabled={disabled || loading}
      className={baseClasses}
      {...props}
    >
      {children}
    </motion.button>
  );
}

export default Button;
