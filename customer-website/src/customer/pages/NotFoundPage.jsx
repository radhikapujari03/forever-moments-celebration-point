import { Sparkles } from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import { usePageMeta } from '../../hooks/usePageMeta';
import { Button } from '../components';

export function NotFoundPage() {
  const { tr } = useLanguage();

  usePageMeta({
    title: tr(
      'Page Not Found | Forever Moments Celebration Point',
      'पान सापडले नाही | फॉरेव्हर मोमेंट्स सेलिब्रेशन पॉईंट'
    ),
    description: tr('The requested page could not be found.', 'मागितलेले पान उपलब्ध नाही.'),
  });

  return (
    <section className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-4 py-20 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full border border-champagne/40 bg-charcoal text-champagne">
        <Sparkles className="h-6 w-6" />
      </span>
      <p className="mt-5 text-xs font-semibold uppercase tracking-[0.25em] text-champagne">
        {tr('404 — Page Not Found', '४०४ — पान सापडले नाही')}
      </p>
      <h1 className="mt-3 font-display text-3xl font-semibold text-white sm:text-4xl">
        {tr('Let Us Guide You Back', 'चला, योग्य पानावर परत जाऊया')}
      </h1>
      <p className="mt-3 text-sm text-muted-text sm:text-base">
        {tr(
          'The page you are looking for does not exist or may have moved.',
          'तुम्ही शोधत असलेले पान अस्तित्वात नाही किंवा हलवले गेले आहे.'
        )}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button to="/" variant="primary">
          {tr('Back to Home', 'मुख्यपृष्ठावर जा')}
        </Button>
        <Button to="/packages" variant="outline">
          {tr('Explore Packages', 'पॅकेजेस पहा')}
        </Button>
      </div>
    </section>
  );
}

export default NotFoundPage;
