import { usePageMeta } from '../hooks/usePageMeta';
import {
  CtaSection,
  ExperienceSection,
  FacilitiesSection,
  GalleryPreviewSection,
  HeroSection,
  PackagesPreviewSection,
} from '../components/home';

export function HomePage({ onBookNow }) {
  usePageMeta({
    title: 'Forever Moments Celebration Point | Private Celebration & Surprise Venue',
    description:
      'Celebrate birthdays, anniversaries, couple surprises, and group celebrations in a private, air-conditioned, beautifully decorated venue.',
  });

  return (
    <>
      <HeroSection onBookNow={onBookNow} />
      <ExperienceSection onBookNow={onBookNow} />
      <PackagesPreviewSection onBookNow={onBookNow} />
      <FacilitiesSection />
      <GalleryPreviewSection />
      <CtaSection onBookNow={onBookNow} />
    </>
  );
}

export default HomePage;
