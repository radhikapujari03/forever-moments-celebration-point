import { Sparkles } from 'lucide-react';
import { usePageMeta } from '../../hooks/usePageMeta';
import { Button } from '../components';

export function NotFoundPage() {
  usePageMeta({
    title: 'Page Not Found | Forever Moments Celebration Point',
    description: 'The requested page could not be found.',
  });

  return (
    <section className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-4 py-20 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full border border-champagne/40 bg-charcoal text-champagne">
        <Sparkles className="h-6 w-6" />
      </span>
      <p className="mt-5 text-xs font-semibold uppercase tracking-[0.25em] text-champagne">
        404 — Page Not Found
      </p>
      <h1 className="mt-3 font-display text-3xl font-semibold text-white sm:text-4xl">
        Let Us Guide You Back
      </h1>
      <p className="mt-3 text-sm text-muted-text sm:text-base">
        The page you are looking for does not exist or may have moved.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button to="/" variant="primary">
          Back to Home
        </Button>
        <Button to="/packages" variant="outline">
          Explore Packages
        </Button>
      </div>
    </section>
  );
}

export default NotFoundPage;
