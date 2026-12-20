import { memo, useState } from 'react';
import { Check, Clock, Crown, Heart, Sparkles, Users } from 'lucide-react';
import { motion } from 'framer-motion';
import { useLanguage } from '../../hooks/useLanguage';
import { formatCurrency } from '../../utils/format';
import { Button } from '../../components/Button';

const THEME_STYLES = {
  pink: {
    card: 'border-blush/40 bg-charcoal shadow-xl shadow-blush/5 hover:border-blush/70',
    badge: 'border-blush/40 bg-blush/15 text-blush',
    accentText: 'text-blush',
    priceText: 'text-blush',
    iconColor: 'text-blush',
    toggleActive: 'bg-blush text-deep-black',
    buttonVariant: 'secondary',
    buttonExtra: 'border-blush/50 hover:border-blush hover:text-blush',
    Icon: Heart,
  },
  premium: {
    card: 'border-champagne/80 bg-charcoal ring-1 ring-champagne/30 shadow-2xl shadow-champagne/10',
    badge: 'border-champagne/50 bg-champagne/20 text-champagne-light',
    accentText: 'text-champagne-light',
    priceText: 'text-champagne',
    iconColor: 'text-champagne',
    toggleActive: 'bg-champagne text-deep-black',
    buttonVariant: 'primary',
    buttonExtra: '',
    Icon: Sparkles,
  },
  gold: {
    card: 'border-champagne/55 bg-charcoal shadow-2xl shadow-champagne/10 hover:border-champagne',
    badge: 'border-champagne/60 bg-champagne text-deep-black',
    accentText: 'text-champagne',
    priceText: 'text-champagne-light',
    iconColor: 'text-champagne',
    toggleActive: 'bg-champagne text-deep-black',
    buttonVariant: 'outline',
    buttonExtra: '',
    Icon: Crown,
  },
};

export const PackageCard = memo(function PackageCard({
  pkg,
  onBookNow,
  viewDetailsTo = '/packages',
  showViewDetails = true,
  bookButtonLabel,
  showVariantBreakdown = false,
}) {
  const { tr } = useLanguage();
  const resolvedBookLabel = bookButtonLabel || tr('Book Now', 'आत्ता बुक करा');
  const hasVariants = Array.isArray(pkg.variants) && pkg.variants.length > 0;
  const [selectedVariantId, setSelectedVariantId] = useState(
    hasVariants ? pkg.variants[0].id : null
  );

  const activeVariant = hasVariants
    ? pkg.variants.find((variant) => variant.id === selectedVariantId) || pkg.variants[0]
    : null;

  const displayPrice = activeVariant ? activeVariant.price : pkg.price;
  const displayOriginalPrice = activeVariant ? activeVariant.originalPrice : pkg.originalPrice;
  const savings =
    typeof displayOriginalPrice === 'number' && typeof displayPrice === 'number'
      ? displayOriginalPrice - displayPrice
      : 0;

  const theme = THEME_STYLES[pkg.theme] || THEME_STYLES.premium;
  const ThemeIcon = theme.Icon;

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      whileHover={{ y: -5 }}
      transition={{ duration: 0.35 }}
      className={`relative flex h-full flex-col justify-between rounded-3xl border p-6 transition-colors duration-300 sm:p-7 ${theme.card}`}
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-xl border border-current/20 bg-deep-black/70 ${theme.iconColor}`}
            >
              <ThemeIcon className="h-4 w-4" />
            </span>
            <h3 className="font-display text-2xl font-semibold text-white">{pkg.name}</h3>
          </div>
          {pkg.badge && (
            <span
              className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-wider ${theme.badge}`}
            >
              {pkg.badge}
            </span>
          )}
        </div>

        <div className="mt-5 grid grid-cols-1 gap-2 rounded-2xl border border-charcoal-border bg-deep-black/60 p-3.5 text-xs sm:grid-cols-2">
          <div className="flex items-center gap-2 text-white">
            <Users className={`h-4 w-4 shrink-0 ${theme.iconColor}`} />
            <span>{pkg.audience}</span>
          </div>
          <div className="flex items-center gap-2 text-muted-text">
            <Clock className={`h-4 w-4 shrink-0 ${theme.iconColor}`} />
            <span>{pkg.duration}</span>
          </div>
        </div>

        {hasVariants && (
          <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl border border-charcoal-border bg-deep-black p-1">
            {pkg.variants.map((variant) => {
              const isSelected = variant.id === activeVariant?.id;
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => setSelectedVariantId(variant.id)}
                  className={`min-h-[40px] cursor-pointer rounded-lg px-2.5 py-2 text-xs font-semibold transition-colors ${
                    isSelected
                      ? theme.toggleActive
                      : 'text-muted-text hover:text-white'
                  }`}
                >
                  {variant.label}
                </button>
              );
            })}
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-baseline gap-2.5 tabular-nums">
          <span className={`text-3xl font-bold sm:text-4xl ${theme.priceText}`}>
            {formatCurrency(displayPrice)}
          </span>
          {displayOriginalPrice ? (
            <span className="text-base text-muted-text line-through">
              {formatCurrency(displayOriginalPrice)}
            </span>
          ) : null}
          {pkg.priceSuffix && !hasVariants && (
            <span className="text-xs text-blush">{pkg.priceSuffix}</span>
          )}
          {savings > 0 && (
            <span className="rounded-full border border-charcoal-border bg-deep-black/80 px-2.5 py-0.5 text-[11px] font-medium text-champagne-light">
              {tr('Save', 'बचत')} {formatCurrency(savings)}
            </span>
          )}
        </div>

        {hasVariants && showVariantBreakdown && (
          <div className="mt-3 space-y-1.5 rounded-xl border border-blush/20 bg-deep-black/50 px-3.5 py-2.5 text-xs tabular-nums">
            {pkg.variants.map((variant) => (
              <div key={variant.id} className="flex items-center justify-between">
                <span className="text-muted-text">{variant.label}</span>
                <span className="flex items-center gap-2">
                  <strong className="font-semibold text-white">
                    {formatCurrency(variant.price)}
                  </strong>
                  {variant.originalPrice ? (
                    <span className="text-muted-text line-through">
                      {formatCurrency(variant.originalPrice)}
                    </span>
                  ) : null}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="mt-6 border-t border-charcoal-border pt-5">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-text">
            {tr('Package Inclusions', 'पॅकेजमधील सुविधा')}
          </p>
          <ul className="mt-3 space-y-2.5 text-sm text-white/90">
            {pkg.includes.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <Check className={`mt-0.5 h-4 w-4 shrink-0 ${theme.iconColor}`} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
        {showViewDetails && (
          <Button to={viewDetailsTo} variant="secondary" size="md" className="flex-1">
            {tr('View Details', 'संपूर्ण माहिती')}
          </Button>
        )}
        <Button
          onClick={() =>
            onBookNow?.({
              packageId: pkg.id,
              variantId: activeVariant?.id || null,
            })
          }
          variant={theme.buttonVariant}
          size="md"
          className={`flex-1 ${theme.buttonExtra}`}
        >
          {resolvedBookLabel}
        </Button>
      </div>
    </motion.article>
  );
});

export default PackageCard;
