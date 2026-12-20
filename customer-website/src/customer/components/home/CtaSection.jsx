import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { Button } from '../../../components/Button';

export function CtaSection({ onBookNow }) {
  return (
    <section className="py-20 sm:py-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.45 }}
          className="relative overflow-hidden rounded-3xl border border-champagne/40 bg-charcoal px-6 py-14 text-center shadow-2xl shadow-black/40 sm:px-12 sm:py-16"
        >
          <div className="pointer-events-none absolute -top-16 left-1/2 h-40 w-40 -translate-x-1/2 rounded-full bg-champagne/10 blur-3xl" />

          <span className="inline-flex items-center gap-2 rounded-full border border-blush/30 bg-blush/10 px-4 py-1 text-[11px] font-medium uppercase tracking-[0.2em] text-blush">
            <Sparkles className="h-3.5 w-3.5 text-champagne" />
            Reserve Your Private Slot
          </span>

          <h2 className="mt-5 font-display text-3xl font-semibold text-white sm:text-4xl lg:text-5xl">
            Your Special Moment Starts Here
          </h2>

          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-muted-text sm:text-base">
            From couple surprises to group milestones, lock in your preferred slot and let us
            prepare the space for an unforgettable reveal.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Button onClick={() => onBookNow?.()} variant="primary" size="lg">
              Book Your Celebration Now
            </Button>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export default CtaSection;
