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
import { useAppContext } from '../../hooks/useAppContext';
import { usePageMeta } from '../../hooks/usePageMeta';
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
    siteSettings?.businessName || 'Forever Moments Celebration Point';
  const businessSubtitle =
    siteSettings?.businessDescription ||
    `${businessName} is a dedicated private celebration and surprise event venue built to make birthdays, anniversaries, and heartfelt milestones effortless and memorable.`;
  const customAboutParagraphs = (siteSettings?.aboutContent || '')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="py-14 sm:py-20">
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
            <div className="overflow-hidden rounded-3xl border border-champagne/30 bg-charcoal shadow-xl sm:mt-8">
              <img
                src="/images/anniversary-heart-cake.jpg"
                alt="Romantic rose petals and anniversary heart cake decoration"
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
            className="space-y-6 lg:col-span-6"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-champagne/35 bg-charcoal px-4 py-1 text-xs font-medium uppercase tracking-[0.2em] text-champagne">
              <Heart className="h-3.5 w-3.5 text-blush" />
              Our Vision
            </span>
            <h2 className="font-display text-3xl font-semibold leading-tight text-white sm:text-4xl">
              Warm Gold Lighting, Intimate Comfort, Zero Crowds
            </h2>
            {customAboutParagraphs.length > 0 ? (
              customAboutParagraphs.map((paragraph, index) => (
                <p
                  key={index}
                  className="text-sm leading-relaxed text-muted-text sm:text-base"
                >
                  {paragraph}
                </p>
              ))
            ) : (
              <>
                <p className="text-sm leading-relaxed text-muted-text sm:text-base">
                  Whether you are planning a quiet romantic evening for two or a joyful birthday
                  surprise with friends, {businessName} prepares the entire venue before you step in —
                  from glowing LED signage and floor balloons to custom music and screening comfort.
                </p>
                <p className="text-sm leading-relaxed text-muted-text sm:text-base">
                  With transparent pricing across Standard, Premium, and Platinum celebration
                  packages, you know exactly what is included while tailoring extras such as fog entry
                  or photography support to match your celebration.
                </p>
              </>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <Button onClick={() => onBookNow?.()} variant="primary" size="md">
                Book Your Celebration
              </Button>
              <Button to="/packages" variant="outline" size="md">
                Explore Packages
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto mt-20 max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="What Sets Us Apart"
          title="Designed Around Your Celebration"
          subtitle="Six thoughtful details behind every private booking at Forever Moments Celebration Point."
        />

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {ABOUT_HIGHLIGHTS.map((item) => {
            const Icon = item.icon;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35 }}
                className="rounded-2xl border border-charcoal-border bg-charcoal p-6 transition-colors hover:border-champagne/50"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-champagne/30 bg-deep-black text-champagne">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-xl font-semibold text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-text">
                  {item.description}
                </p>
              </motion.div>
            );
          })}
        </div>
      </section>

      <section className="mx-auto mt-20 max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-champagne/35 bg-charcoal/80 p-8 text-center sm:p-12">
          <Sparkles className="mx-auto h-7 w-7 text-champagne" />
          <h2 className="mt-4 font-display text-2xl font-semibold text-white sm:text-3xl">
            Ready to Plan Your Surprise?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-muted-text sm:text-base">
            Check live time-slot availability, compare packages, or reserve your date online in under two minutes.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button to="/availability" variant="secondary" size="md">
              Check Availability
            </Button>
            <Button onClick={() => onBookNow?.()} variant="primary" size="md">
              Book Now
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}

export default AboutPage;
