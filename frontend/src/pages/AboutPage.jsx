import { motion } from 'framer-motion';
import {
  Film,
  Gift,
  Heart,
  Lock,
  PartyPopper,
  Sparkles,
  Users,
  Wind,
} from 'lucide-react';
import { BUSINESS_CONFIG } from '../data/businessConfig';
import { useAppContext } from '../hooks/useAppContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { Button, SectionHeading } from '../components';

const ABOUT_HIGHLIGHTS = [
  {
    icon: Lock,
    title: 'Private Celebration Experience',
    description:
      'Every booking gives you dedicated access to an intimate, distraction-free venue tailored around your closest moments.',
  },
  {
    icon: PartyPopper,
    title: 'Romantic & Birthday Decorations',
    description:
      'Thoughtfully styled floor balloons, glowing LED tags, and warm ambient lighting designed for birthdays and anniversaries.',
  },
  {
    icon: Gift,
    title: 'Special Surprises',
    description:
      'From dramatic bubble and fog entries to custom timing reveals, we help turn heartfelt surprise ideas into reality.',
  },
  {
    icon: Wind,
    title: 'Comfortable AC Hall',
    description:
      'Relax and celebrate at ease inside our air-conditioned hall, prepared before your arrival so you can focus on the moment.',
  },
  {
    icon: Film,
    title: 'Entertainment Facilities',
    description:
      'Enjoy music playback, a private mini theatre or projector screen depending on your package, and an illuminated selfie mirror.',
  },
  {
    icon: Users,
    title: 'Celebrations for Couples & Groups',
    description:
      'Flexible celebration packages crafted for romantic dates for two, close gatherings of 2–5 guests, or group parties up to 10 people.',
  },
];

export function AboutPage({ onBookNow }) {
  usePageMeta({
    title: 'About Us | Forever Moments Celebration Point',
    description:
      'Discover Forever Moments Celebration Point — a private, air-conditioned venue with romantic and birthday decorations for couples and groups.',
  });

  const { siteSettings } = useAppContext();
  const businessName =
    siteSettings?.businessName || BUSINESS_CONFIG.name;
  const businessSubtitle =
    siteSettings?.businessDescription ||
    `${businessName} is a dedicated private celebration and surprise event venue built to make birthdays, anniversaries, and heartfelt milestones effortless and memorable.`;
  const customAboutParagraphs = (siteSettings?.aboutContent || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="py-14 sm:py-20">
      {/* Intro & Story */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="About Us"
          title="A Private Venue Crafted For Unforgettable Celebrations"
          subtitle={businessSubtitle}
        />

        <div className="mt-14 grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45 }}
            className="grid gap-4 sm:grid-cols-2 lg:col-span-6"
          >
            <div className="overflow-hidden rounded-3xl border border-charcoal-border bg-charcoal shadow-xl">
              <img
                src="/images/hero-celebration.jpg"
                alt="Warm ambient lighting at Forever Moments Celebration Point"
                className="aspect-[3/4] w-full object-cover"
                loading="lazy"
                decoding="async"
              />
            </div>
            <div className="overflow-hidden rounded-3xl border border-charcoal-border bg-charcoal shadow-xl sm:mt-8">
              <img
                src="/images/experience-venue.jpg"
                alt="Romantic private celebration setup"
                className="aspect-[3/4] w-full object-cover"
                loading="lazy"
                decoding="async"
              />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45 }}
            className="space-y-5 lg:col-span-6"
          >
            <span className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-champagne">
              <Heart className="h-3.5 w-3.5 text-blush" />
              Our Vision
            </span>
            <h3 className="font-display text-3xl font-semibold text-white sm:text-4xl">
              Thoughtful Spaces, Zero Planning Stress
            </h3>
            {customAboutParagraphs.length > 0 ? (
              customAboutParagraphs.map((paragraph, idx) => (
                <p
                  key={idx}
                  className="text-sm leading-relaxed text-muted-text sm:text-base"
                >
                  {paragraph}
                </p>
              ))
            ) : (
              <>
                <p className="text-sm leading-relaxed text-muted-text sm:text-base">
                  Planning a surprise celebration often means coordinating decor, music, seating,
                  lighting, and privacy all on your own. At{' '}
                  <strong className="font-medium text-white">{businessName}</strong>, we bring
                  all of those elements together inside one private, beautifully decorated venue.
                </p>
                <p className="text-sm leading-relaxed text-muted-text sm:text-base">
                  Whether you are surprising your partner with an intimate romantic evening or bringing
                  friends and family together for a lively milestone, our space is styled and ready
                  the moment you walk through the door.
                </p>
              </>
            )}

            <div className="flex flex-wrap gap-3 pt-3">
              <Button onClick={() => onBookNow?.()} variant="primary">
                <Sparkles className="h-4 w-4" />
                <span>Book Your Celebration</span>
              </Button>
              <Button to="/packages" variant="outline">
                Explore Packages
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 6 Highlight Pillars */}
      <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Why Choose Us"
          title="Designed Around Every Detail of Your Moment"
          subtitle="From intimate couple dates to group surprises, every corner of our venue is curated for warmth, privacy, and celebration."
        />

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {ABOUT_HIGHLIGHTS.map(({ icon: Icon, title, description }) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              whileHover={{ y: -4 }}
              transition={{ duration: 0.35 }}
              className="rounded-2xl border border-charcoal-border bg-charcoal p-6 shadow-lg shadow-black/25 transition-colors hover:border-champagne/45"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-champagne/30 bg-champagne/10 text-champagne">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-5 font-display text-xl font-semibold text-white">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-text">{description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Bottom Navigation Strip */}
      <section className="mx-auto mt-16 max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-between gap-6 rounded-3xl border border-champagne/35 bg-charcoal/80 p-8 text-center sm:flex-row sm:text-left">
          <div>
            <h3 className="font-display text-2xl font-semibold text-white">
              Discover Our Venue Facilities &amp; Packages
            </h3>
            <p className="mt-1 text-sm text-muted-text">
              See everything available at our space and find the package that fits your guest count.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Button to="/facilities" variant="secondary">
              View Facilities
            </Button>
            <Button to="/packages" variant="primary">
              View Packages
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

export default AboutPage;
