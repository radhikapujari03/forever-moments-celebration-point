import { Link } from 'react-router-dom';
import { Clock, ExternalLink, Mail, MapPin, Phone, Share2, Sparkles } from 'lucide-react';
import { useAppContext } from '../../hooks/useAppContext';
import { useLanguage } from '../../hooks/useLanguage';
import { prefetchRoute } from '../../routes/routePages';
import { resolveBackendAssetUrl } from '../../services/publicService';
import { formatTimeLabel } from '../../utils/format';

const CURRENT_YEAR = new Date().getFullYear();

const FOOTER_LINKS = [
  { labelKey: 'nav.home', to: '/' },
  { labelKey: 'nav.about', to: '/about' },
  { labelKey: 'nav.packages', to: '/packages' },
  { labelKey: 'nav.gallery', to: '/gallery' },
  { labelKey: 'nav.facilities', to: '/facilities' },
  { labelKey: 'nav.availability', to: '/availability' },
  { label: 'Book Now', mrLabel: 'आत्ता बुक करा', to: '/book' },
  { labelKey: 'nav.contact', to: '/contact' },
];

export function Footer() {
  const { siteSettings } = useAppContext();
  const { t, tr } = useLanguage();

  const businessName =
    siteSettings?.businessName || t('brandName');
  const businessDescription =
    siteSettings?.businessDescription ||
    tr(
      'Celebrate birthdays, anniversaries and special moments in a beautiful private celebration space.',
      'वाढदिवस, अ‍ॅनिव्हर्सरी आणि खास क्षण एका सुंदर खाजगी सेलिब्रेशन स्पेसमध्ये साजरे करा.'
    );
  const logoSrc = siteSettings?.logoUrl
    ? resolveBackendAssetUrl(siteSettings.logoUrl, { width: 160 })
    : '';
  const phoneDisplay =
    siteSettings?.contactNumber || siteSettings?.whatsappNumber || '';
  const operatingHours =
    siteSettings?.openTime && siteSettings?.closeTime
      ? `${formatTimeLabel(siteSettings.openTime)} – ${formatTimeLabel(siteSettings.closeTime)}`
      : '';

  const navLinks =
    siteSettings?.showGallery === false
      ? FOOTER_LINKS.filter((link) => link.to !== '/gallery')
      : FOOTER_LINKS;

  const socialItems = [
    { key: 'instagram', label: 'Instagram', url: siteSettings?.instagramUrl },
    { key: 'facebook', label: 'Facebook', url: siteSettings?.facebookUrl },
  ];

  return (
    <footer id="contact" className="border-t border-charcoal-border bg-charcoal/70">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
        <div className="space-y-4">
          <div className="flex items-center gap-2.5 text-white">
            {logoSrc ? (
              <img
                src={logoSrc}
                alt={businessName}
                loading="lazy"
                decoding="async"
                className="h-9 w-9 shrink-0 rounded-full border border-champagne/40 object-cover"
              />
            ) : (
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-champagne/40 bg-champagne/10 text-champagne">
                <Sparkles className="h-4 w-4" />
              </span>
            )}
            <span className="font-display text-xl font-semibold">{businessName}</span>
          </div>
          <p className="text-sm leading-relaxed text-muted-text">
            {businessDescription}
          </p>
        </div>

        <div className="space-y-4">
          <h3 className="font-display text-lg font-semibold text-white">
            {tr('Explore', 'महत्त्वाची पाने')}
          </h3>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm text-muted-text">
            {navLinks.map((link) => (
              <li key={link.to}>
                <Link
                  to={link.to}
                  onMouseEnter={() => prefetchRoute(link.to)}
                  onFocus={() => prefetchRoute(link.to)}
                  className="inline-flex min-h-[36px] items-center transition-colors hover:text-champagne"
                >
                  {link.labelKey ? t(link.labelKey) : tr(link.label, link.mrLabel)}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3.5 text-sm text-muted-text">
          <h3 className="font-display text-lg font-semibold text-white">
            {tr('Contact Details', 'संपर्क तपशील')}
          </h3>
          <p className="flex items-start gap-2.5">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
            <span>
              {siteSettings?.businessAddress ||
                tr('Venue address not configured yet', 'ठिकाणाचा पत्ता अद्याप सेट केलेला नाही')}
            </span>
          </p>
          {siteSettings?.googleMapsUrl && (
            <a
              href={siteSettings.googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-champagne hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {tr('Open in Google Maps', 'Google Maps वर पहा')}
            </a>
          )}
          <p className="flex items-center gap-2.5">
            <Phone className="h-4 w-4 shrink-0 text-champagne" />
            <span>
              {phoneDisplay || tr('Contact number not configured yet', 'संपर्क क्रमांक अद्याप सेट केलेला नाही')}
            </span>
          </p>
          {siteSettings?.contactEmail && (
            <p className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 shrink-0 text-champagne" />
              <a
                href={`mailto:${siteSettings.contactEmail}`}
                className="break-all hover:text-champagne"
              >
                {siteSettings.contactEmail}
              </a>
            </p>
          )}
          <p className="flex items-center gap-2.5">
            <Clock className="h-4 w-4 shrink-0 text-champagne" />
            <span>
              {operatingHours || tr('Operating hours not configured yet', 'कामाची वेळ अद्याप सेट केलेली नाही')}
            </span>
          </p>
        </div>

        <div className="space-y-4">
          <h3 className="font-display text-lg font-semibold text-white">
            {tr('Follow Us', 'फॉलो करा')}
          </h3>
          <div className="flex flex-col gap-2.5 text-sm text-muted-text">
            {socialItems.map(({ key, label, url }) =>
              url ? (
                <a
                  key={key}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2.5 text-champagne-light transition-colors hover:text-champagne"
                >
                  <Share2 className="h-4 w-4" />
                  <span>{label}</span>
                </a>
              ) : (
                <span
                  key={key}
                  className="inline-flex items-center gap-2.5 text-muted-text/75"
                >
                  <Share2 className="h-4 w-4 text-champagne/60" />
                  <span>
                    {label} ({tr('Not configured', 'सेट केलेले नाही')})
                  </span>
                </span>
              )
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-charcoal-border px-4 pt-5 pb-20 text-xs text-muted-text sm:pb-5">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 sm:flex-row sm:px-2 lg:px-4">
          <p className="text-center sm:text-left">
            © {CURRENT_YEAR} {businessName}. {tr('All rights reserved.', 'सर्व हक्क राखीव.')}
          </p>
          <Link
            to="/admin"
            className="inline-flex items-center gap-2.5 rounded-xl border border-charcoal-border bg-deep-black/50 px-3.5 py-2 text-xs font-medium text-muted-text transition-colors hover:border-champagne/50 hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            <span>{tr('Admin Dashboard', 'अ‍ॅडमिन डॅशबोर्ड')}</span>
            <span className="ml-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-text/75">
              ADMIN
            </span>
          </Link>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
