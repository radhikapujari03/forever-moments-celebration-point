import { Button, SectionHeading } from '../components';
import { usePageMeta } from '../hooks/usePageMeta';

export function NotFoundPage() {
  usePageMeta({
    title: 'Page Not Found | Forever Moments Celebration Point',
    description: 'The requested page could not be found on Forever Moments Celebration Point.',
  });

  return (
    <section className="mx-auto flex max-w-3xl flex-col items-center px-4 py-24 text-center sm:px-6">
      <SectionHeading
        eyebrow="404"
        title="Page Not Found"
        subtitle="The page you are looking for does not exist."
      />
      <div className="mt-8">
        <Button to="/" variant="primary">
          Return Home
        </Button>
      </div>
    </section>
  );
}

export default NotFoundPage;
