import { Clock, ExternalLink, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { BookingEnquiryForm, SectionHeading, WhatsAppButton } from '../components';
import { useAppContext } from '../../hooks/useAppContext';
import { usePageMeta } from '../../hooks/usePageMeta';
import { formatTimeLabel } from '../../utils/format';

export function ContactPage() {
  usePageMeta({
    title: 'Contact Us | Forever Moments Celebration Point',
    description:
      'Get in touch, view our venue location and operating hours, or send a direct WhatsApp or online enquiry for your celebration.',
  });

  const { siteSettings } = useAppContext();

  const businessName =
    siteSettings?.businessName || 'Forever Moments Celebration Point';
  const operatingHours =
    siteSettings?.openTime && siteSettings?.closeTime
      ? `${formatTimeLabel(siteSettings.openTime)} – ${formatTimeLabel(siteSettings.closeTime)}`
      : 'Not configured yet';

  return (
    <div className="py-14 sm:py-20">
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Enquiries & Location"
          title="Contact Forever Moments"
          subtitle="Have questions about decor, custom cakes, or group celebrations? Send an enquiry below or chat with us directly on WhatsApp."
        />

        <div className="mt-12 grid gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-3xl border border-charcoal-border bg-charcoal p-6 text-sm text-muted-text sm:p-8">
              <h3 className="font-display text-2xl font-semibold text-white">
                {businessName}
              </h3>
              {siteSettings?.businessDescription && (
                <p className="mt-2 text-xs leading-relaxed text-muted-text">
                  {siteSettings.businessDescription}
                </p>
              )}
              <dl className="mt-6 space-y-5">
                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
                  <div>
                    <dt className="font-medium text-white">Phone Number</dt>
                    <dd className="mt-0.5">
                      {siteSettings?.contactNumber ? (
                        <a
                          href={`tel:${siteSettings.contactNumber}`}
                          className="hover:text-champagne"
                        >
                          {siteSettings.contactNumber}
                        </a>
                      ) : (
                        'Not configured yet'
                      )}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
                  <div>
                    <dt className="font-medium text-white">WhatsApp Booking Number</dt>
                    <dd className="mt-0.5">
                      {siteSettings?.whatsappNumber || 'Not configured yet'}
                    </dd>
                  </div>
                </div>
                {siteSettings?.contactEmail && (
                  <div className="flex items-start gap-3">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
                    <div>
                      <dt className="font-medium text-white">Email</dt>
                      <dd className="mt-0.5">
                        <a
                          href={`mailto:${siteSettings.contactEmail}`}
                          className="break-all hover:text-champagne"
                        >
                          {siteSettings.contactEmail}
                        </a>
                      </dd>
                    </div>
                  </div>
                )}
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
                  <div>
                    <dt className="font-medium text-white">Venue Address</dt>
                    <dd className="mt-0.5">
                      {siteSettings?.businessAddress || 'Not configured yet'}
                    </dd>
                    {siteSettings?.googleMapsUrl && (
                      <a
                        href={siteSettings.googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-champagne hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        View on Google Maps
                      </a>
                    )}
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
                  <div>
                    <dt className="font-medium text-white">Operating Hours</dt>
                    <dd className="mt-0.5">{operatingHours}</dd>
                  </div>
                </div>
              </dl>

              {siteSettings?.whatsappNumber && (
                <div className="mt-6 border-t border-charcoal-border pt-5">
                  <WhatsAppButton
                    label="Chat on WhatsApp"
                    variant="outline"
                    size="sm"
                    className="w-full"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-champagne/30 bg-charcoal p-6 shadow-2xl sm:p-8 lg:col-span-7">
            <BookingEnquiryForm />
          </div>
        </div>
      </section>
    </div>
  );
}

export default ContactPage;
