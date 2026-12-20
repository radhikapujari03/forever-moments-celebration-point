import { useMemo, useState } from 'react';
import { CalendarOff, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { useLanguage } from '../../../hooks/useLanguage';

const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_MR = ['रवि', 'सोम', 'मंगळ', 'बुध', 'गुरु', 'शुक्र', 'शनि'];

function getTodayKeyInZone(timeZone = 'Asia/Kolkata') {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const byType = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return `${byType.year}-${byType.month}-${byType.day}`;
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

function addDaysToKey(dateKey, days) {
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

function monthLabel(month, language = 'en') {
  const [year, monthNumber] = String(month).split('-').map(Number);
  if (!year || !monthNumber) return month;
  return new Date(Date.UTC(year, monthNumber - 1, 1)).toLocaleDateString(
    language === 'mr' ? 'mr-IN' : 'en-IN',
    {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    }
  );
}

function dayClasses(day, isSelected, isToday) {
  if (isSelected) {
    return 'border-champagne bg-champagne text-deep-black shadow-lg shadow-champagne/25';
  }
  if (!day || !day.isBookable) {
    return 'cursor-not-allowed border-transparent bg-transparent text-muted-text/35';
  }
  if (day.status === 'full') {
    return 'cursor-not-allowed border-charcoal-border bg-deep-black/40 text-muted-text/60';
  }
  if (isToday) {
    return 'border-blush/60 bg-blush/10 text-white hover:border-blush hover:bg-blush/15';
  }
  if (day.status === 'limited') {
    return 'border-champagne/45 bg-champagne/10 text-white hover:border-champagne hover:bg-champagne/15';
  }
  return 'border-charcoal-border bg-deep-black/60 text-white hover:border-champagne/60 hover:bg-charcoal';
}

function DayDot({ day, isSelected }) {
  if (!day || !day.isBookable || isSelected) return null;
  if (day.status === 'limited') {
    return <span className="h-1.5 w-1.5 rounded-full bg-champagne" />;
  }
  if (day.status === 'available') {
    return <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />;
  }
  return null;
}

export function BookingCalendar({
  month,
  days = [],
  selectedDate = '',
  onSelectDate,
  onMonthChange,
  loading = false,
  disabled = false,
  timezone = 'Asia/Kolkata',
  bookingHorizonDays = 90,
  isAcceptingBookings = true,
}) {
  const { language, tr } = useLanguage();
  const weekdays = language === 'mr' ? WEEKDAYS_MR : WEEKDAYS_EN;
  const [todayKey] = useState(() => getTodayKeyInZone(timezone));
  const currentMonth = todayKey.slice(0, 7);
  const maxDateKey = useMemo(
    () => addDaysToKey(todayKey, Number(bookingHorizonDays) || 90),
    [todayKey, bookingHorizonDays]
  );
  const maxMonth = maxDateKey.slice(0, 7);

  const [year, monthNumber] = String(month).split('-').map(Number);
  const firstWeekday = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const lookup = new Map(days.map((day) => [day.date, day]));

  const canGoBack = month > currentMonth;
  const canGoNext = month < maxMonth;

  const monthHolidays = days.filter((day) => day.reason === 'holiday');

  const cells = [];
  for (let index = 0; index < firstWeekday; index += 1) {
    cells.push({ key: `blank-${index}`, blank: true });
  }
  for (let dayNumber = 1; dayNumber <= daysInMonth; dayNumber += 1) {
    const key = `${year}-${String(monthNumber).padStart(2, '0')}-${String(
      dayNumber
    ).padStart(2, '0')}`;
    cells.push({ key, dayNumber, day: lookup.get(key) || null });
  }

  return (
    <div className="rounded-3xl border border-charcoal-border bg-charcoal/70 p-4 sm:p-5">
      {!isAcceptingBookings && (
        <div className="mb-4 flex items-center gap-2.5 rounded-2xl border border-amber-400/35 bg-amber-400/10 px-3.5 py-2.5 text-xs text-amber-200">
          <CalendarOff className="h-4 w-4 shrink-0" />
          <span>
            {tr(
              'Online booking is temporarily paused by the venue. Please check back soon or contact us.',
              'ऑनलाइन बुकिंग तात्पुरते बंद आहे. कृपया लवकरच पुन्हा तपासा किंवा संपर्क साधा.'
            )}
          </span>
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onMonthChange?.(-1)}
          disabled={!canGoBack || loading || disabled}
          aria-label="Previous month"
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-charcoal-border text-muted-text transition-colors hover:border-champagne/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="text-center">
          <p className="font-display text-xl font-semibold text-white">
            {monthLabel(month, language)}
          </p>
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted-text">
            {loading
              ? tr('Checking live availability…', 'थेट उपलब्धता तपासत आहे…')
              : tr('Select your preferred date', 'तुमची पसंतीची तारीख निवडा')}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onMonthChange?.(1)}
          disabled={!canGoNext || loading || disabled}
          aria-label="Next month"
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-charcoal-border text-muted-text transition-colors hover:border-champagne/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-5 grid grid-cols-7 gap-1 text-center text-[10px] font-semibold uppercase tracking-wider text-muted-text/80">
        {weekdays.map((weekday) => (
          <span key={weekday}>{weekday}</span>
        ))}
      </div>

      <div className="mt-1.5 grid grid-cols-7 gap-1.5">
        {cells.map((cell) => {
          if (cell.blank) {
            return <span key={cell.key} aria-hidden="true" />;
          }

          const { day, dayNumber, key } = cell;
          const isSelected = selectedDate === key;
          const isToday = day?.isToday ?? key === todayKey;
          const isDisabled =
            disabled || !day || !day.isBookable || day.status === 'full';
          const title = day?.message
            ? day.message
            : day?.isBookable && typeof day.availableSlots === 'number'
              ? `${day.availableSlots} of ${day.totalSlots} slots available`
              : undefined;

          return (
            <button
              key={key}
              type="button"
              disabled={isDisabled}
              onClick={() => onSelectDate?.(key)}
              title={title}
              aria-pressed={isSelected}
              className={`group relative flex aspect-square min-h-[44px] flex-col items-center justify-center rounded-xl border text-sm font-medium transition-all ${dayClasses(
                day,
                isSelected,
                isToday
              )}`}
            >
              <span>{dayNumber}</span>
              <span className="mt-0.5 flex h-1.5 items-center">
                <DayDot day={day} isSelected={isSelected} />
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-charcoal-border pt-3 text-[11px] text-muted-text">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-400" /> {tr('Available', 'उपलब्ध')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-champagne" /> {tr('Limited slots', 'मर्यादित स्लॉट्स')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3 w-3 text-blush" /> {tr('Today', 'आज')}
          </span>
          <span className="inline-flex items-center gap-1.5 opacity-60">
            <span className="h-2 w-2 rounded-full bg-muted-text" /> {tr('Closed / full', 'बंद / पूर्ण')}
          </span>
        </div>
        <span className="text-[10px] text-muted-text/75">
          {tr(`Open up to ${bookingHorizonDays} days ahead`, `पुढील ${bookingHorizonDays} दिवसांपर्यंत खुले`)}
        </span>
      </div>

      {monthHolidays.length > 0 && (
        <div className="mt-3 rounded-xl border border-charcoal-border/80 bg-deep-black/40 px-3.5 py-2.5 text-[11px] text-muted-text">
          <span className="font-semibold text-white">
            {tr('Venue closures this month: ', 'या महिन्यातील सुट्ट्या: ')}
          </span>
          {monthHolidays
            .map((holiday) =>
              holiday.holidayLabel
                ? `${holiday.date.slice(8)} (${holiday.holidayLabel})`
                : holiday.date
            )
            .join(', ')}
        </div>
      )}
    </div>
  );
}

export default BookingCalendar;
