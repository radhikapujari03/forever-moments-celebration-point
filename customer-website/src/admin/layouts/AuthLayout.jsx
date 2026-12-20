import { CalendarCheck2, LockKeyhole, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react';
import { LanguageToggle } from '../../components/LanguageToggle';
import { ThemeToggle } from '../../components/ThemeToggle';
import { useLanguage } from '../../hooks/useLanguage';

export function AuthLayout({ eyebrow, title, subtitle, children, footer }) {
  const { tr } = useLanguage();

  const highlights = [
    {
      icon: CalendarCheck2,
      title: tr('Real-Time Booking & Slot Control', 'रिअल-टाइम बुकिंग आणि स्लॉट नियंत्रण'),
      text: tr(
        'Approve, reject, reschedule, and lock celebration slots with zero double bookings.',
        'दुहेरी बुकिंगशिवाय स्लॉट्स मंजूर, रद्द किंवा व्यवस्थापित करा.'
      ),
    },
    {
      icon: TrendingUp,
      title: tr('Verified Revenue & Payments Ledger', 'अचूक उत्पन्न आणि पेमेंट नोंद'),
      text: tr(
        'Track genuine paid revenue, pending settlements, package popularity, and growth.',
        'खरे मिळालेले उत्पन्न, प्रलंबित रक्कम आणि पॅकेज लोकप्रियता पहा.'
      ),
    },
    {
      icon: LockKeyhole,
      title: tr('Role-Gated Security Architecture', 'सुरक्षित अ‍ॅडमिन प्रणाली'),
      text: tr(
        'Protected solely for authenticated administrators; customer PII stays isolated here.',
        'फक्त अधिकृत अ‍ॅडमिनसाठी राखीव सुरक्षित प्रशासन पोर्टल.'
      ),
    },
  ];

  return (
    <div className="relative flex min-h-screen items-center overflow-hidden bg-deep-black py-10 transition-colors duration-200 sm:py-16">
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2 sm:top-6 sm:right-6">
        <LanguageToggle />
        <ThemeToggle showLabel />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-champagne/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-blush/10 blur-3xl"
      />

      <div className="relative mx-auto grid w-full max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-[1.02fr_0.98fr] lg:items-stretch lg:px-8">
        <aside className="hidden flex-col justify-between overflow-hidden rounded-3xl border border-champagne/25 bg-gradient-to-br from-charcoal via-charcoal to-deep-black p-9 shadow-2xl shadow-black/15 lg:flex">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-champagne/35 bg-champagne/10 px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.2em] text-champagne-light">
              <Sparkles className="h-3.5 w-3.5" />
              {tr('Forever Moments Operations', 'फॉरेव्हर मोमेंट्स व्यवस्थापन')}
            </span>
            <h2 className="mt-6 font-display text-4xl font-semibold leading-tight text-white">
              {tr('Celebration Point', 'सेलिब्रेशन पॉईंट')}
              <span className="block text-champagne">
                {tr('Admin Command Center', 'अ‍ॅडमिन कमांड सेंटर')}
              </span>
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-text">
              {tr(
                'Dedicated administration portal for managing celebration requests, customer records, venue availability, gallery media, and pricing.',
                'बुकिंग विनंत्या, ग्राहक नोंदी, हॉल उपलब्धता, गॅलरी फोटो आणि दर व्यवस्थापित करण्यासाठी स्वतंत्र पोर्टल.'
              )}
            </p>

            <ul className="mt-8 flex flex-col gap-5">
              {highlights.map(({ icon: Icon, title: itemTitle, text }) => (
                <li key={itemTitle} className="flex items-start gap-3.5">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-champagne/25 bg-champagne/10 text-champagne">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-white">{itemTitle}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-text">
                      {text}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-10 rounded-2xl border border-charcoal-border bg-deep-black/70 p-4 text-xs text-muted-text">
            <span className="inline-flex items-center gap-2 font-medium text-champagne-light">
              <ShieldCheck className="h-4 w-4 text-champagne" />
              {tr('Role-Protected Admin Portal', 'अधिकृत अ‍ॅडमिन पोर्टल')}
            </span>
            <p className="mt-1">
              {tr(
                'Operates independently under /admin with mandatory backend authentication and RBAC on every request.',
                'प्रत्येक विनंतीवर अ‍ॅडमिन प्रमाणीकरणासह /admin अंतर्गत स्वतंत्रपणे कार्य करते.'
              )}
            </p>
          </div>
        </aside>

        <section className="flex flex-col justify-center rounded-3xl border border-charcoal-border bg-charcoal/90 p-6 shadow-2xl shadow-black/15 sm:p-9">
          <div className="mb-7">
            <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne">
              {eyebrow}
            </span>
            <h1 className="mt-2 font-display text-3xl font-semibold text-white sm:text-4xl">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-2 text-sm leading-relaxed text-muted-text">
                {subtitle}
              </p>
            )}
          </div>

          {children}

          {footer && (
            <div className="mt-7 border-t border-charcoal-border pt-5 text-center text-xs text-muted-text">
              {footer}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default AuthLayout;
