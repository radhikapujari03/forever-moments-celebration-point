/**
 * Maps a database Package document into the shape used by the marketing
 * PackageCard. Prices, variants and inclusions always come from the API so an
 * admin price change is reflected on the website without a redeploy.
 */
const THEMES = [
  { match: /standard|silver|basic/i, theme: 'pink', badge: 'Couples Special' },
  { match: /premium|popular/i, theme: 'premium', badge: 'Most Popular' },
  { match: /platinum|gold|luxury/i, theme: 'gold', badge: 'Luxury Gold' },
];

function describeAudience(pkg) {
  const min = Number(pkg.minGuests) || 1;
  const max = Number(pkg.maxGuests) || min;
  if (min === 2 && max === 2) return 'For couples only';
  if (max >= 10 && min <= 1) return `Up to ${max} people`;
  if (min === max) return `For ${min} ${min === 1 ? 'guest' : 'people'}`;
  return `For ${min}–${max} people`;
}

export function mapApiPackage(pkg = {}) {
  const name = pkg.name || 'Celebration Package';
  const preset =
    THEMES.find((entry) => entry.match.test(name)) || {
      theme: 'premium',
      badge: '',
    };

  return {
    id: String(pkg._id || pkg.id || ''),
    slug: String(pkg._id || pkg.id || ''),
    name,
    theme: pkg.theme || preset.theme,
    badge: pkg.badge || preset.badge,
    audience: describeAudience(pkg),
    duration: pkg.durationLabel || `${pkg.durationMinutes || 60} minutes`,
    durationConfirmed: Boolean(pkg.durationLabel),
    durationMinutes: Number(pkg.durationMinutes) || 60,
    minGuests: Number(pkg.minGuests) || 1,
    maxGuests: Number(pkg.maxGuests) || 10,
    includes: Array.isArray(pkg.features) && pkg.features.length > 0
      ? pkg.features
      : ['Celebration space', 'Basic decoration'],
    price: Number(pkg.price) || 0,
    originalPrice:
      typeof pkg.originalPrice === 'number' ? pkg.originalPrice : null,
    variants: Array.isArray(pkg.variants)
      ? pkg.variants.map((variant) => ({
          id: variant.id,
          label: variant.label,
          price: Number(variant.price) || 0,
          originalPrice:
            typeof variant.originalPrice === 'number'
              ? variant.originalPrice
              : null,
          description: variant.description || '',
        }))
      : [],
    featured: /premium|popular/i.test(name),
    priceSuffix: '',
  };
}

export function packageMatchesSelection(pkg, selection) {
  if (!selection) return false;
  const value = String(selection).trim().toLowerCase();
  if (!value) return false;
  if (String(pkg._id) === value || String(pkg.id) === value) return true;

  const name = String(pkg.name || '').toLowerCase();
  const normalized = value.replace(/[-_]+/g, ' ');
  return (
    name === value ||
    name.includes(normalized) ||
    normalized.includes(name.replace(' package', ''))
  );
}

export function resolvePackagePrice(pkg, variantId) {
  if (!pkg) return 0;
  const variants = Array.isArray(pkg.variants) ? pkg.variants : [];
  if (variants.length === 0) return Number(pkg.price) || 0;
  const variant =
    variants.find((item) => item.id === variantId) || variants[0];
  return Number(variant?.price) || 0;
}

export default mapApiPackage;
