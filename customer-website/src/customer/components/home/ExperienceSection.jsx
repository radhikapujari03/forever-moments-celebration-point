import { motion } from 'framer-motion';
import { Heart, Lock, Sparkles } from 'lucide-react';
import { MEDIA } from '../../../assets/media';
import { Button } from '../../../components/Button';
import { SectionHeading } from '../SectionHeading';

const OCCASION_SERVICES = [
  'Birthday celebrations',
  'Anniversary celebrations',
  'Couple surprises',
  'Private celebrations',
  'Group celebrations',
  'Special occasion surprises',
];

const EXPERIENCE_PILLARS = [
  {
    icon: Lock,
    title: '100% Private Venue',
    detail: 'Dedicated air-conditioned hall reserved exclusively for your celebration.',
  },
  {
    icon: Sparkles,
    title: 'Effortless Surprises',
    detail: 'Balloon styling, LED tags, bubble or fog entries ready before you arrive.',
  },
  {
    icon: Heart,
    title: 'Couples & Groups',
    detail: 'Flexible private experiences for romantic dates or groups up to 10 guests.',
  },
];

export function ExperienceSection({ onBookNow }) {
  return (
    <section id="about" className="scroll-mt-24 py-20 sm:py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-14 lg:px-8">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5 }}
          className="relative lg:col-span-6"
        >
          <div className="overflow-hidden rounded-3xl border border-charcoal-border bg-charcoal shadow-2xl shadow-black/40">
            <img
              src={MEDIA.experienceVenue}
              alt="Private celebration setup at Forever Moments Celebration Point"
              className="aspect-[4/3] w-full object-cover"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="mt-4 rounded-2xl border border-champagne/35 bg-charcoal/95 p-4 shadow-xl sm:absolute sm:-right-5 sm:-bottom-5 sm:mt-0 sm:max-w-xs">
            <p className="font-display text-lg font-semibold text-champagne">
              Curated For Every Occasion
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-text">
              {OCCASION_SERVICES.join(' • ')}
            </p>
          </div>
        </motion.div>

        <div className="lg:col-span-6">
          <SectionHeading
            align="left"
            eyebrow="The Experience"
            title="Every Celebration Deserves Something Special"
            subtitle="At Forever Moments Celebration Point, we turn ordinary evenings into treasured memories. Whether you are planning a romantic couple surprise, an intimate anniversary, or a lively birthday with friends, our private hall is styled and ready from the moment you step in."
          />

          <div className="mt-8 space-y-4">
            {EXPERIENCE_PILLARS.map(({ icon: Icon, title, detail }) => (
              <div
                key={title}
                className="flex items-start gap-4 rounded-2xl border border-charcoal-border bg-charcoal/70 p-4"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-champagne/30 bg-champagne/10 text-champagne">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-display text-lg font-semibold text-white">{title}</h3>
                  <p className="mt-0.5 text-sm text-muted-text">{detail}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button onClick={() => onBookNow?.()} variant="primary">
              Plan Your Surprise
            </Button>
            <Button to="/about" variant="secondary">
              More About Us
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

export default ExperienceSection;
