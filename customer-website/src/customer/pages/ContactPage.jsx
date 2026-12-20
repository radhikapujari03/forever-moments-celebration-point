import { Clock, ExternalLink, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { BookingEnquiryForm, SectionHeading, WhatsAppButton } from '../components';
import { useAppContext } from '../../hooks/useAppContext';
import { useLanguage } from '../../hooks/useLanguage';
import { usePageMeta } from '../../hooks/usePageMeta';
import { formatTimeLabel } from '../../utils/format';

export function ContactPage() {
  const { tr } = useLanguage();

  usePageMeta({
    title: tr(
      'Contact Us | Forever Moments Celebration Point',
      'संपर्क | फॉरेव्हर मोमेंट्स सेलिब्रेशन पॉईंट'
    ),
    description: tr(
      'Get in touch, view our venue location and operating hours, or send a direct WhatsApp or online enquiry for your celebration.',
      'आमचा पत्ता, कामाची वेळ पहा किंवा व्हॉट्सअ‍ॅप व ऑनलाइन चौकशी पाठवा.'
    ),
  });

  const { siteSettings } = useAppContext();

  const businessName =
    siteSettings?.businessName || tr('Forever Moments Celebration Point', 'फॉरेव्हर मोमेंट्स सेलिब्रेशन पॉईंट');
  const operatingHours =
    siteSettings?.openTime && siteSettings?.closeTime
      ? `${formatTimeLabel(siteSettings.openTime)} – ${formatTimeLabel(siteSettings.closeTime)}`
      : tr('Not configured yet', 'अद्याप सेट केलेले नाही');

  return (
    <div className="py-14 sm:py-20">
      <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={tr('Enquiries & Location', 'चौकशी आणि ठिकाण')}
          title={tr('Contact Forever Moments', 'फॉरेव्हर मोमेंट्सशी संपर्क साधा')}
          subtitle={tr(
            'Have questions about decor, custom cakes, or group celebrations? Send an enquiry below or chat with us directly on WhatsApp.',
            'सजावट, केक किंवा ग्रुप सेलिब्रेशनबद्दल प्रश्न आहेत? खाली चौकशी पाठवा किंवा व्हॉट्सअ‍ॅपवर संपर्क साधा.'
          )}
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
                    <dt className="font-medium text-white">{tr('Phone Number', 'फोन नंबर')}</dt>
                    <dd className="mt-0.5">
                      {siteSettings?.contactNumber ? (
                        <a
                          href={`tel:${siteSettings.contactNumber}`}
                          className="hover:text-champagne"
                        >
                          {siteSettings.contactNumber}
                        </a>
                      ) : (
                        tr('Not configured yet', 'अद्याप सेट केलेले नाही')
                      )}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
                  <div>
                    <dt className="font-medium text-white">{tr('WhatsApp Booking Number', 'व्हॉट्सअ‍ॅप बुकिंग नंबर')}</dt>
                    <dd className="mt-0.5">
                      {siteSettings?.whatsappNumber || tr('Not configured yet', 'अद्याप सेट केलेले नाही')}
                    </dd>
                  </div>
                </div>
                {siteSettings?.contactEmail && (
                  <div className="flex items-start gap-3">
                    <Mail className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
                    <div>
                      <dt className="font-medium text-white">{tr('Email', 'ईमेल')}</dt>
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
                    <dt className="font-medium text-white">{tr('Venue Address', 'ठिकाणाचा पत्ता')}</dt>
                    <dd className="mt-0.5">
                      {siteSettings?.businessAddress || tr('Not configured yet', 'अद्याप सेट केलेले नाही')}
                    </dd>
                    {siteSettings?.googleMapsUrl && (
                      <a
                        href={siteSettings.googleMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-champagne hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        {tr('View on Google Maps', 'Google Maps वर पहा')}
                      </a>
                    )}
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
                  <div>
                    <dt className="font-medium text-white">{tr('Operating Hours', 'कामाची वेळ')}</dt>
                    <dd className="mt-0.5">{operatingHours}</dd>
                  </div>
                </div>
              </dl>

              {siteSettings?.whatsappNumber && (
                <div className="mt-6 border-t border-charcoal-border pt-5">
                  <WhatsAppButton
                    label={tr('Chat on WhatsApp', 'व्हॉट्सअ‍ॅपवर चॅट करा')}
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
