import { Link } from 'react-router-dom';
import { ArrowLeft, CalendarHeart, ShieldCheck, Sparkles, UserRound } from 'lucide-react';
import { motion } from 'framer-motion';

const HIGHLIGHTS = [
  {
    icon: CalendarHeart,
    title: 'Every celebration in one place',
    text: 'Track pending, confirmed and completed bookings with live status updates.',
  },
  {
    icon: ShieldCheck,
    title: 'Private by design',
    text: 'Your bookings and personal details are only visible to you and our team.',
  },
  {
    icon: UserRound,
    title: 'Your details, always current',
    text: 'Update your contact information and password whenever you need to.',
  },
];

export function AuthLayout({ eyebrow, title, subtitle, children, footer }) {
  return (
    <div className="relative overflow-hidden py-10 sm:py-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-champagne/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-blush/10 blur-3xl"
      />

      <div className="relative mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-[1.02fr_0.98fr] lg:items-stretch lg:px-8">
        <motion.aside
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="hidden flex-col justify-between overflow-hidden rounded-3xl border border-champagne/20 bg-gradient-to-br from-charcoal via-charcoal to-deep-black p-9 shadow-2xl shadow-black/40 lg:flex"
        >
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-champagne/35 bg-champagne/10 px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.2em] text-champagne-light">
              <Sparkles className="h-3.5 w-3.5" />
              Forever Moments
            </span>
            <h2 className="mt-6 font-display text-4xl font-semibold leading-tight text-white">
              Your celebrations,
              <span className="block text-champagne">beautifully remembered.</span>
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-text">
              Sign in to manage your private celebration bookings, follow every
              status update, and keep your account details secure.
            </p>

            <ul className="mt-8 flex flex-col gap-5">
              {HIGHLIGHTS.map(({ icon: Icon, title: itemTitle, text }) => (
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

          <div className="mt-10 rounded-2xl border border-charcoal-border bg-deep-black/60 p-5">
            <p className="font-display text-lg italic leading-relaxed text-blush">
              “The surprise birthday setup was beautiful and the team handled
              every detail.”
            </p>
            <p className="mt-2 text-[11px] uppercase tracking-[0.18em] text-champagne">
              Ananya R. · Verified guest
            </p>
          </div>
        </motion.aside>

        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08, ease: 'easeOut' }}
          className="rounded-3xl border border-charcoal-border bg-charcoal/85 p-6 shadow-2xl shadow-black/40 sm:p-8 lg:p-9"
        >
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-text transition-colors hover:text-champagne"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to website
          </Link>

          <div className="mt-6">
            {eyebrow && (
              <span className="text-[11px] font-medium uppercase tracking-[0.22em] text-champagne">
                {eyebrow}
              </span>
            )}
            <h1 className="mt-2 font-display text-3xl font-semibold text-white sm:text-4xl">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-2 text-sm leading-relaxed text-muted-text">{subtitle}</p>
            )}
          </div>

          <div className="mt-7">{children}</div>

          {footer && (
            <div className="mt-6 border-t border-charcoal-border pt-5 text-sm text-muted-text">
              {footer}
            </div>
          )}
        </motion.section>
      </div>
    </div>
  );
}

export default AuthLayout;
