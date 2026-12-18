import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  CloudFog,
  Mail,
  MessageSquare,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { FormField, fieldClassName } from '../components/FormField';
import { BookingCalendar } from '../components/booking/BookingCalendar';
import { useAuth } from '../hooks/useAuth';
import { usePageMeta } from '../hooks/usePageMeta';
import {
  checkSlotAvailability,
  createBookingRequest,
  fetchAddOns,
  fetchAvailabilityConfig,
  fetchDayAvailability,
  fetchMonthAvailability,
  fetchPackages,
  saveBookingConfirmationSnapshot,
} from '../services/bookingService';
import {
  formatCurrency,
  formatDate,
  formatTimeLabel,
  formatTimeRange,
} from '../utils/format';
import {
  mapApiPackage,
  packageMatchesSelection,
  resolvePackagePrice,
} from '../utils/packageDisplay';
import { validateMobileNumber } from '../utils/bookingWhatsApp';

const OCCASIONS = ['Birthday', 'Anniversary', 'Couple Surprise', 'Group Celebration', 'Other'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const STEPS = [
  { id: 1, label: 'Celebration' },
  { id: 2, label: 'Date & time' },
  { id: 3, label: 'Your details' },
];

const currentMonthKey = () => new Date().toISOString().slice(0, 7);

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function Stepper({ step }) {
  return (
    <ol className="grid grid-cols-3 gap-2 sm:gap-3">
      {STEPS.map((item) => {
        const state = step > item.id ? 'done' : step === item.id ? 'active' : 'todo';
        return (
          <li
            key={item.id}
            className={`flex items-center gap-2 rounded-2xl border px-3 py-2.5 transition-colors ${
              state === 'active'
                ? 'border-champagne/60 bg-champagne/10'
                : state === 'done'
                  ? 'border-emerald-400/30 bg-emerald-400/5'
                  : 'border-charcoal-border bg-charcoal/60'
            }`}
          >
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                state === 'active'
                  ? 'bg-champagne text-deep-black'
                  : state === 'done'
                    ? 'bg-emerald-400 text-deep-black'
                    : 'border border-charcoal-border text-muted-text'
              }`}
            >
              {state === 'done' ? <Check className="h-3.5 w-3.5" /> : item.id}
            </span>
            <span
              className={`truncate text-[11px] font-medium uppercase tracking-wider sm:text-xs ${
                state === 'todo' ? 'text-muted-text' : 'text-white'
              }`}
            >
              {item.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function BookingPage() {
  usePageMeta({
    title: 'Book Your Celebration | Forever Moments Celebration Point',
    description:
      'Choose a package, pick an available date and time slot, and reserve your Forever Moments celebration. Live availability and transparent package pricing.',
  });

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();

  const [packages, setPackages] = useState([]);
  const [addOns, setAddOns] = useState([]);
  const [availabilityConfig, setAvailabilityConfig] = useState({
    timezone: 'Asia/Kolkata',
    bookingHorizonDays: 90,
    isAcceptingBookings: true,
    bufferMinutes: 0,
    pendingHoldMinutes: 30,
  });
  const [setupLoading, setSetupLoading] = useState(true);
  const [setupError, setSetupError] = useState('');
  const initialApplied = useRef(false);

  const [step, setStep] = useState(1);
  const [packageId, setPackageId] = useState('');
  const [variantId, setVariantId] = useState('');
  const [occasion, setOccasion] = useState('Birthday');
  const [customOccasion, setCustomOccasion] = useState('');
  const [guests, setGuests] = useState(2);

  const [month, setMonth] = useState(currentMonthKey);
  const [monthDays, setMonthDays] = useState([]);
  const [monthLoading, setMonthLoading] = useState(false);
  const [monthError, setMonthError] = useState('');

  const [selectedDate, setSelectedDate] = useState('');
  const [dayData, setDayData] = useState(null);
  const [dayLoading, setDayLoading] = useState(false);
  const [dayVersion, setDayVersion] = useState(0);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [checkingSlot, setCheckingSlot] = useState(false);

  const [details, setDetails] = useState({
    customerName: '',
    phoneNumber: '',
    email: '',
    cakeNote: '',
    customerMessage: '',
  });
  const [selectedAddOnIds, setSelectedAddOnIds] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Load packages, add-ons, and live availability configuration once.
  useEffect(() => {
    let cancelled = false;

    Promise.all([
      fetchPackages(),
      fetchAddOns(),
      fetchAvailabilityConfig().catch(() => null),
    ])
      .then(([packageResponse, addOnResponse, configResponse]) => {
        if (cancelled) return;
        setPackages(packageResponse.data.items || []);
        setAddOns(addOnResponse.data.items || []);
        if (configResponse?.data?.settings) {
          setAvailabilityConfig(configResponse.data.settings);
        }
        setSetupError('');
      })
      .catch((error) => {
        if (!cancelled) {
          setSetupError(
            error.message ||
              'We could not load the live packages. Please try again in a moment.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setSetupLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Apply the package/variant chosen on the marketing page.
  useEffect(() => {
    if (setupLoading || initialApplied.current || packages.length === 0) return;
    initialApplied.current = true;

    const requestedPackage = searchParams.get('package');
    const requestedVariant = searchParams.get('variant');
    const matched =
      packages.find((pkg) => packageMatchesSelection(pkg, requestedPackage)) ||
      packages[0];

    queueMicrotask(() => {
      setPackageId(String(matched._id));
      const variants = Array.isArray(matched.variants) ? matched.variants : [];
      const variant =
        variants.find((item) => item.id === requestedVariant) || variants[0];
      setVariantId(variant?.id || '');
      setGuests(
        clamp(
          Number(matched.minGuests) >= 2 ? Number(matched.minGuests) : 2,
          Number(matched.minGuests) || 1,
          Number(matched.maxGuests) || 10
        )
      );
    });
  }, [setupLoading, packages, searchParams]);

  // Prefill contact details for signed-in customers without overwriting edits.
  useEffect(() => {
    if (!user) return;
    queueMicrotask(() => {
      setDetails((previous) => ({
        customerName: previous.customerName || user.fullName || '',
        phoneNumber: previous.phoneNumber || user.phone || '',
        email: previous.email || user.email || '',
        cakeNote: previous.cakeNote,
        customerMessage: previous.customerMessage,
      }));
    });
  }, [user]);

  // Monthly availability for the calendar.
  useEffect(() => {
    if (!packageId) return undefined;
    let cancelled = false;

    Promise.resolve().then(() => {
      if (!cancelled) setMonthLoading(true);
    });

    fetchMonthAvailability({ month, packageId })
      .then((response) => {
        if (cancelled) return;
        setMonthDays(response.data.days || []);
        setMonthError('');
      })
      .catch((error) => {
        if (!cancelled) {
          setMonthDays([]);
          setMonthError(error.message || 'Availability could not be loaded.');
        }
      })
      .finally(() => {
        if (!cancelled) setMonthLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [packageId, month, dayVersion]);

  // Slots for the selected day.
  useEffect(() => {
    if (!packageId || !selectedDate) {
      return undefined;
    }
    let cancelled = false;

    Promise.resolve().then(() => {
      if (!cancelled) setDayLoading(true);
    });

    fetchDayAvailability({ date: selectedDate, packageId })
      .then((response) => {
        if (cancelled) return;
        setDayData(response.data);
        setSelectedSlot((current) => {
          if (!current) return null;
          const matching = response.data?.slots?.find(
            (slot) => slot.startTime === current.startTime && slot.available
          );
          return matching ? current : null;
        });
      })
      .catch((error) => {
        if (!cancelled) {
          setDayData(null);
          setMonthError(error.message || 'Time slots could not be loaded.');
        }
      })
      .finally(() => {
        if (!cancelled) setDayLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [packageId, selectedDate, dayVersion]);

  // Keep slots fresh in real time while customer is choosing date & time.
  useEffect(() => {
    if (step !== 2 || !selectedDate || !packageId) return undefined;
    const intervalId = window.setInterval(() => {
      setDayVersion((value) => value + 1);
    }, 25000);
    const onFocus = () => setDayVersion((value) => value + 1);
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
    };
  }, [step, selectedDate, packageId]);

  const selectedPackage = useMemo(
    () => packages.find((pkg) => String(pkg._id) === packageId) || null,
    [packages, packageId]
  );
  const packageDisplay = useMemo(
    () => (selectedPackage ? mapApiPackage(selectedPackage) : null),
    [selectedPackage]
  );
  const activeVariant = useMemo(
    () =>
      (selectedPackage?.variants || []).find((item) => item.id === variantId) ||
      (selectedPackage?.variants || [])[0] ||
      null,
    [selectedPackage, variantId]
  );

  const basePrice = resolvePackagePrice(selectedPackage, variantId);
  const resolvedAddOns = useMemo(() => {
    const packageName = String(selectedPackage?.name || '').toLowerCase();
    return addOns.map((addOn) => {
      const included = (addOn.includedPackageNames || []).some(
        (name) => String(name).toLowerCase() === packageName
      );
      const selected = selectedAddOnIds.includes(String(addOn._id));
      return {
        ...addOn,
        included,
        selected,
        priceLabel: included
          ? 'Included'
          : addOn.pricingType === 'quote'
            ? 'Quoted separately'
            : formatCurrency(addOn.price),
      };
    });
  }, [addOns, selectedPackage, selectedAddOnIds]);

  const selectedAddOnLines = resolvedAddOns.filter(
    (addOn) => addOn.selected && !addOn.included
  );
  const addOnTotal = selectedAddOnLines.reduce(
    (sum, addOn) => sum + (Number(addOn.price) || 0),
    0
  );
  const estimatedTotal = basePrice + addOnTotal;

  const updateDetail = (field) => (event) => {
    const value = event.target.value;
    setDetails((previous) => ({ ...previous, [field]: value }));
    setFieldErrors((previous) => ({ ...previous, [field]: undefined }));
    setSubmitError('');
  };

  const handlePackageSelect = (pkg) => {
    setPackageId(String(pkg._id));
    const variants = Array.isArray(pkg.variants) ? pkg.variants : [];
    setVariantId(variants[0]?.id || '');
    setGuests((current) =>
      clamp(
        current,
        Number(pkg.minGuests) || 1,
        Number(pkg.maxGuests) || 10
      )
    );
    setSelectedDate('');
    setSelectedSlot(null);
    setDayData(null);
    setMonth(currentMonthKey());
  };

  const handleSelectDate = (date) => {
    setSelectedDate(date);
    setSelectedSlot(null);
    setMonth(date.slice(0, 7));
  };

  const toggleAddOn = (addOnId) => {
    setSelectedAddOnIds((previous) =>
      previous.includes(addOnId)
        ? previous.filter((id) => id !== addOnId)
        : [...previous, addOnId]
    );
  };

  const effectiveOccasion =
    occasion === 'Other' && customOccasion.trim().length >= 2
      ? customOccasion.trim()
      : occasion;

  const minGuests = Number(selectedPackage?.minGuests) || 1;
  const maxGuests = Number(selectedPackage?.maxGuests) || 1000;
  const guestCountNumber = Number(guests);
  const guestsValid =
    Number.isInteger(guestCountNumber) &&
    guestCountNumber >= minGuests &&
    guestCountNumber <= maxGuests;
  const guestError =
    selectedPackage && !guestsValid
      ? minGuests === maxGuests
        ? `This package is exclusively for ${minGuests} guests.`
        : `Enter between ${minGuests} and ${maxGuests} guests.`
      : '';

  const stepOneValid =
    Boolean(selectedPackage) &&
    effectiveOccasion.trim().length >= 2 &&
    guestsValid;

  const stepTwoValid = Boolean(selectedDate && selectedSlot);

  const validateDetails = () => {
    const errors = {};
    if (!details.customerName.trim() || details.customerName.trim().length < 2) {
      errors.customerName = 'Please enter your full name.';
    }
    const phoneError = validateMobileNumber(details.phoneNumber);
    if (phoneError) errors.phoneNumber = phoneError;
    if (details.email.trim() && !EMAIL_PATTERN.test(details.email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    return errors;
  };

  const goToStep = (nextStep) => {
    setSubmitError('');
    if (nextStep === 2 && !selectedDate) {
      setMonth(currentMonthKey());
    }
    setStep(nextStep);
  };

  const loadFreshSlots = useCallback(() => {
    setSelectedSlot(null);
    setDayVersion((value) => value + 1);
  }, []);

  const handleContinue = async () => {
    if (step === 1) {
      if (!stepOneValid) {
        setSubmitError('Please choose a package, occasion and valid guest count.');
        return;
      }
      goToStep(2);
      return;
    }
    if (step === 2) {
      if (!stepTwoValid) {
        setSubmitError('Please select an available date and time slot.');
        return;
      }
      setCheckingSlot(true);
      setMonthError('');
      try {
        const checkResponse = await checkSlotAvailability({
          date: selectedDate,
          startTime: selectedSlot.startTime,
          packageId,
          numberOfGuests: Number(guests),
        });
        if (!checkResponse?.data?.available) {
          setMonthError(
            checkResponse?.data?.reason ||
              'That slot was just reserved. Please pick another time.'
          );
          loadFreshSlots();
          return;
        }
        goToStep(3);
      } catch (error) {
        setMonthError(
          error.message || 'Could not verify slot availability. Please refresh.'
        );
      } finally {
        setCheckingSlot(false);
      }
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const errors = validateDetails();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    if (!stepTwoValid) {
      goToStep(2);
      return;
    }

    setSubmitting(true);
    setSubmitError('');
    setFieldErrors({});

    try {
      const response = await createBookingRequest({
        customerName: details.customerName.trim(),
        phoneNumber: details.phoneNumber.trim(),
        email: details.email.trim(),
        occasion: effectiveOccasion.trim(),
        packageId,
        ...(variantId ? { variantId } : {}),
        ...(selectedAddOnIds.length > 0 ? { addOnIds: selectedAddOnIds } : {}),
        bookingDate: selectedDate,
        startTime: selectedSlot.startTime,
        numberOfGuests: Number(guests),
        cakePreference: details.cakeNote.trim() || activeVariant?.label || '',
        customerMessage: details.customerMessage.trim(),
      });

      const booking = response.data.booking;
      const confirmationState = {
        booking,
        packageName: packageDisplay?.name || booking.selectedPackageName,
        variantLabel:
          activeVariant?.label || booking.packageVariantLabel || '',
        addOnLines: selectedAddOnLines.map((addOn) => ({
          name: addOn.name,
          priceLabel: addOn.priceLabel,
        })),
      };

      saveBookingConfirmationSnapshot(
        confirmationState,
        response.data.claimToken || null
      );

      navigate(`/booking/confirmed?ref=${encodeURIComponent(booking.bookingId)}`, {
        replace: true,
        state: confirmationState,
      });
    } catch (error) {
      if (error.statusCode === 409) {
        setSubmitError(
          error.message ||
            'That slot was just taken. Please choose another available time.'
        );
        setStep(2);
        loadFreshSlots();
      } else if (Array.isArray(error.errors) && error.errors.length > 0) {
        const mapped = {};
        error.errors.forEach((item) => {
          if (item?.field) mapped[item.field] = item.message;
        });
        setFieldErrors(mapped);
        setSubmitError(error.message || 'Please check the highlighted fields.');
      } else {
        setSubmitError(error.message || 'Your booking could not be submitted.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (setupLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="flex flex-col items-center gap-3 text-sm text-muted-text">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-champagne/30 border-t-champagne" />
          Preparing the live booking calendar…
        </div>
      </div>
    );
  }

  if (setupError && packages.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20">
        <Alert variant="error">{setupError}</Alert>
        <div className="mt-5 flex gap-3">
          <Button to="/packages" variant="secondary">
            Back to packages
          </Button>
          <Button onClick={() => window.location.reload()} variant="primary">
            Try again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="py-10 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Link
          to="/packages"
          className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.16em] text-muted-text transition-colors hover:text-champagne"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to packages
        </Link>

        <div className="mt-5 flex flex-col gap-2">
          <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-champagne">
            <Sparkles className="h-3.5 w-3.5" />
            Live availability
          </span>
          <h1 className="font-display text-3xl font-semibold text-white sm:text-4xl">
            Reserve Your Celebration
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-text">
            Your request is an enquiry until our team confirms it. Pending
            requests hold the slot temporarily while we review the details.
          </p>
        </div>

        <div className="mt-7">
          <Stepper step={step} />
        </div>

        {setupError && (
          <Alert variant="error" className="mt-5">
            {setupError}
          </Alert>
        )}

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <section className="rounded-3xl border border-charcoal-border bg-charcoal/70 p-5 sm:p-7">
            {step === 1 && (
              <div>
                <h2 className="font-display text-2xl font-semibold text-white">
                  Choose your celebration
                </h2>
                <p className="mt-1 text-sm text-muted-text">
                  Pick a package, tell us the occasion, and let us know how many
                  guests will join.
                </p>

                <div className="mt-6 space-y-3">
                  {packages.map((pkg) => {
                    const display = mapApiPackage(pkg);
                    const active = String(pkg._id) === packageId;
                    const variants = Array.isArray(pkg.variants) ? pkg.variants : [];
                    return (
                      <div
                        key={pkg._id}
                        className={`rounded-2xl border p-4 transition-colors ${
                          active
                            ? 'border-champagne/70 bg-champagne/10'
                            : 'border-charcoal-border bg-deep-black/50 hover:border-champagne/35'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handlePackageSelect(pkg)}
                          className="flex w-full cursor-pointer items-start justify-between gap-4 text-left"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-display text-xl font-semibold text-white">
                                {display.name}
                              </h3>
                              {display.badge && (
                                <span className="rounded-full border border-champagne/35 bg-champagne/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-champagne-light">
                                  {display.badge}
                                </span>
                              )}
                            </div>
                            <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-text">
                              <span className="inline-flex items-center gap-1.5">
                                <Users className="h-3.5 w-3.5 text-champagne" />
                                {display.audience}
                              </span>
                              <span className="inline-flex items-center gap-1.5">
                                <Clock3 className="h-3.5 w-3.5 text-champagne" />
                                {display.duration}
                              </span>
                            </p>
                            <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-white/70">
                              {display.includes.slice(0, 4).map((item) => (
                                <li key={item} className="inline-flex items-center gap-1">
                                  <Check className="h-3 w-3 text-champagne" />
                                  {item}
                                </li>
                              ))}
                            </ul>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="font-display text-xl font-semibold text-champagne">
                              {formatCurrency(
                                active && variants.length > 0
                                  ? resolvePackagePrice(pkg, variantId)
                                  : display.price
                              )}
                            </p>
                            {display.originalPrice && (
                              <p className="text-xs text-muted-text line-through">
                                {formatCurrency(display.originalPrice)}
                              </p>
                            )}
                            <span
                              className={`mt-2 inline-flex h-5 w-5 items-center justify-center rounded-full border ${
                                active
                                  ? 'border-champagne bg-champagne text-deep-black'
                                  : 'border-charcoal-border'
                              }`}
                            >
                              {active && <Check className="h-3 w-3" />}
                            </span>
                          </div>
                        </button>

                        {active && variants.length > 0 && (
                          <div className="mt-4 grid grid-cols-2 gap-2">
                            {variants.map((variant) => (
                              <button
                                key={variant.id}
                                type="button"
                                onClick={() => setVariantId(variant.id)}
                                className={`min-h-[44px] cursor-pointer rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                                  variantId === variant.id
                                    ? 'border-champagne bg-champagne text-deep-black'
                                    : 'border-charcoal-border bg-deep-black/60 text-muted-text hover:text-white'
                                }`}
                              >
                                <span className="block font-semibold">
                                  {variant.label}
                                </span>
                                <span className="tabular-nums">
                                  {formatCurrency(variant.price)}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-7 grid gap-4 sm:grid-cols-[minmax(0,1fr)_150px]">
                  <div>
                    <span className="block text-xs font-medium uppercase tracking-[0.14em] text-muted-text">
                      Occasion *
                    </span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {OCCASIONS.map((item) => (
                        <button
                          key={item}
                          type="button"
                          onClick={() => setOccasion(item)}
                          className={`min-h-[40px] cursor-pointer rounded-full border px-3.5 py-2 text-xs font-medium transition-colors ${
                            occasion === item
                              ? 'border-champagne bg-champagne text-deep-black'
                              : 'border-charcoal-border bg-deep-black/60 text-muted-text hover:border-champagne/50 hover:text-white'
                          }`}
                        >
                          {item}
                        </button>
                      ))}
                    </div>
                    {occasion === 'Other' && (
                      <input
                        type="text"
                        value={customOccasion}
                        onChange={(event) => setCustomOccasion(event.target.value)}
                        placeholder="Specify your occasion (e.g. Proposal, Baby Shower)"
                        maxLength={80}
                        className={`mt-2.5 ${fieldClassName}`}
                      />
                    )}
                  </div>

                  <FormField
                    label="Guests"
                    htmlFor="booking-guests"
                    required
                    error={guestError}
                    hint={
                      selectedPackage
                        ? minGuests === maxGuests
                          ? `Fixed for ${minGuests} guests`
                          : `${minGuests}–${maxGuests} guests allowed`
                        : undefined
                    }
                  >
                    <input
                      id="booking-guests"
                      type="number"
                      min={minGuests}
                      max={maxGuests}
                      value={guests}
                      onChange={(event) => setGuests(event.target.value)}
                      className={fieldClassName}
                    />
                  </FormField>
                </div>
              </div>
            )}

            {step === 2 && (
              <div>
                <h2 className="font-display text-2xl font-semibold text-white">
                  Pick a date & time
                </h2>
                <p className="mt-1 text-sm text-muted-text">
                  Availability is live from the venue calendar. Closed days,
                  holidays and booked slots are disabled automatically.
                </p>

                {monthError && (
                  <Alert variant="error" className="mt-4">
                    {monthError}
                  </Alert>
                )}

                <div className="mt-5">
                  <BookingCalendar
                    month={month}
                    days={monthDays}
                    selectedDate={selectedDate}
                    onSelectDate={handleSelectDate}
                    onMonthChange={(delta) => {
                      const [year, monthNumber] = month.split('-').map(Number);
                      const next = new Date(Date.UTC(year, monthNumber - 1 + delta, 1));
                      setMonth(next.toISOString().slice(0, 7));
                    }}
                    loading={monthLoading}
                    timezone={availabilityConfig.timezone}
                    bookingHorizonDays={availabilityConfig.bookingHorizonDays}
                    isAcceptingBookings={availabilityConfig.isAcceptingBookings}
                  />
                </div>

                {selectedDate && (
                  <div className="mt-5 rounded-2xl border border-charcoal-border bg-deep-black/50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {formatDate(selectedDate)}
                        </p>
                        <p className="text-[11px] text-muted-text">
                          {dayData?.bookable
                            ? `Venue open ${formatTimeLabel(dayData.businessHours?.openTime)} – ${formatTimeLabel(dayData.businessHours?.closeTime)} · ${dayData.durationMinutes} min session`
                            : dayData?.message || 'Checking this date…'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={loadFreshSlots}
                        disabled={dayLoading}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-charcoal-border px-3 py-1.5 text-[11px] font-medium text-muted-text transition-colors hover:border-champagne/50 hover:text-champagne disabled:opacity-50"
                      >
                        <RefreshCw className={`h-3 w-3 ${dayLoading ? 'animate-spin' : ''}`} />
                        {dayLoading ? 'Refreshing…' : 'Refresh slots'}
                      </button>
                    </div>

                    {dayData && !dayData.bookable && (
                      <Alert variant="info" className="mt-3">
                        {dayData.message || 'This date is not available for booking.'}
                      </Alert>
                    )}

                    {dayData?.bookable && (
                      <div className="mt-3">
                        {dayData.slots?.length > 0 ? (
                          <>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                              {dayData.slots.map((slot) => {
                                const isSelected =
                                  selectedSlot?.startTime === slot.startTime;
                                return (
                                  <button
                                    key={slot.startTime}
                                    type="button"
                                    disabled={!slot.available}
                                    onClick={() =>
                                      setSelectedSlot({
                                        startTime: slot.startTime,
                                        endTime: slot.endTime,
                                      })
                                    }
                                    className={`min-h-[54px] cursor-pointer rounded-xl border px-2.5 py-2 text-center text-xs transition-colors disabled:cursor-not-allowed ${
                                      isSelected
                                        ? 'border-champagne bg-champagne text-deep-black shadow-md shadow-champagne/20'
                                        : slot.available
                                          ? 'border-charcoal-border bg-charcoal text-white hover:border-champagne/60'
                                          : 'border-charcoal-border/60 bg-deep-black/40 text-muted-text/45'
                                    }`}
                                  >
                                    <span className={`block font-semibold ${!slot.available ? 'line-through' : ''}`}>
                                      {formatTimeLabel(slot.startTime)}
                                    </span>
                                    <span className="block text-[10px] opacity-80">
                                      {slot.available
                                        ? `to ${formatTimeLabel(slot.endTime)}`
                                        : slot.reason || 'Unavailable'}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                            <p className="mt-3 text-[11px] text-muted-text">
                              {dayData.bufferMinutes > 0
                                ? `Includes ${dayData.bufferMinutes}-minute preparation buffer between celebrations. `
                                : ''}
                              {dayData.pendingHoldMinutes > 0
                                ? `Pending requests hold slots temporarily for ${dayData.pendingHoldMinutes} minutes until admin confirmation.`
                                : 'Only confirmed bookings block slots permanently.'}
                            </p>
                          </>
                        ) : (
                          <Alert variant="info">
                            No slots are published for this date yet. Please try
                            another day.
                          </Alert>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {step === 3 && (
              <form onSubmit={handleSubmit} noValidate>
                <h2 className="font-display text-2xl font-semibold text-white">
                  Your details
                </h2>
                <p className="mt-1 text-sm text-muted-text">
                  We only use these details to confirm your celebration. No
                  online payment is collected now.
                </p>

                {!user && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-champagne/25 bg-champagne/5 px-4 py-3 text-xs">
                    <span className="inline-flex items-center gap-2 text-blush">
                      <ShieldCheck className="h-4 w-4 shrink-0 text-champagne" />
                      Want this booking in your account dashboard immediately? You can sign in now or create an account right after submitting.
                    </span>
                    <Link
                      to={`/login?redirect=${encodeURIComponent('/book')}`}
                      className="font-semibold text-champagne hover:underline"
                    >
                      Sign in
                    </Link>
                  </div>
                )}

                {submitError && (
                  <Alert variant="error" className="mt-4">
                    {submitError}
                  </Alert>
                )}

                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <FormField
                    label="Full name"
                    htmlFor="booking-name"
                    required
                    error={fieldErrors.customerName}
                  >
                    <input
                      id="booking-name"
                      type="text"
                      value={details.customerName}
                      onChange={updateDetail('customerName')}
                      placeholder="Your full name"
                      className={fieldClassName}
                    />
                  </FormField>

                  <FormField
                    label="Mobile number"
                    htmlFor="booking-phone"
                    required
                    error={fieldErrors.phoneNumber}
                  >
                    <input
                      id="booking-phone"
                      type="tel"
                      inputMode="tel"
                      value={details.phoneNumber}
                      onChange={updateDetail('phoneNumber')}
                      placeholder="10-digit mobile number"
                      className={fieldClassName}
                    />
                  </FormField>

                  <FormField
                    label="Email (optional)"
                    htmlFor="booking-email"
                    error={fieldErrors.email}
                    hint="Use the same email as your account to track this booking."
                    className="sm:col-span-2"
                  >
                    <input
                      id="booking-email"
                      type="email"
                      value={details.email}
                      onChange={updateDetail('email')}
                      placeholder="you@example.com"
                      className={fieldClassName}
                    />
                  </FormField>
                </div>

                <div className="mt-6">
                  <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-text">
                    Optional add-ons
                  </p>
                  <div className="mt-2 space-y-2">
                    {resolvedAddOns.map((addOn) => (
                      <label
                        key={addOn._id}
                        className={`flex cursor-pointer items-start justify-between gap-3 rounded-2xl border px-4 py-3 transition-colors ${
                          addOn.selected || addOn.included
                            ? 'border-champagne/50 bg-champagne/5'
                            : 'border-charcoal-border bg-deep-black/50'
                        }`}
                      >
                        <span className="flex items-start gap-2.5">
                          <input
                            type="checkbox"
                            checked={addOn.included || addOn.selected}
                            disabled={addOn.included}
                            onChange={() => toggleAddOn(String(addOn._id))}
                            className="mt-1 h-4 w-4 accent-[#d6b46a]"
                          />
                          <span>
                            <span className="block text-sm font-medium text-white">
                              {addOn.name}
                              {addOn.included && (
                                <span className="ml-2 rounded-full border border-champagne/30 px-2 py-0.5 text-[10px] uppercase tracking-wider text-champagne-light">
                                  Included
                                </span>
                              )}
                            </span>
                            {addOn.description && (
                              <span className="mt-0.5 block text-[11px] leading-relaxed text-muted-text">
                                {addOn.description}
                              </span>
                            )}
                          </span>
                        </span>
                        <span className="shrink-0 text-xs font-semibold text-champagne-light">
                          {addOn.priceLabel}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="mt-6 grid gap-4">
                  <FormField
                    label="Cake / decoration note (optional)"
                    htmlFor="booking-cake"
                    hint={
                      activeVariant?.label
                        ? `Selected option: ${activeVariant.label}`
                        : 'Share a flavour, message or special request.'
                    }
                  >
                    <input
                      id="booking-cake"
                      type="text"
                      value={details.cakeNote}
                      onChange={updateDetail('cakeNote')}
                      placeholder="Chocolate truffle, LED name tag, song request…"
                      className={fieldClassName}
                    />
                  </FormField>

                  <FormField
                    label="Special requests (optional)"
                    htmlFor="booking-message"
                  >
                    <textarea
                      id="booking-message"
                      rows={3}
                      value={details.customerMessage}
                      onChange={updateDetail('customerMessage')}
                      placeholder="Surprise timing, accessibility needs, or anything we should know."
                      className={fieldClassName}
                    />
                  </FormField>
                </div>

                <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row">
                  <Button
                    type="button"
                    onClick={() => goToStep(2)}
                    variant="secondary"
                    className="sm:w-auto"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Change slot
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    disabled={submitting}
                    className="flex-1"
                  >
                    {submitting ? 'Holding your slot…' : 'Submit Booking Request'}
                    {!submitting && <ArrowRight className="h-4 w-4" />}
                  </Button>
                </div>
                <p className="mt-3 text-center text-[11px] text-muted-text sm:text-left">
                  You will receive a booking reference immediately. The slot is
                  held temporarily while our team confirms it.
                </p>
                {availabilityConfig?.cancellationPolicy && (
                  <p className="mt-2 rounded-xl border border-charcoal-border bg-deep-black/40 px-3 py-2 text-[11px] leading-relaxed text-muted-text">
                    <strong className="text-white">Cancellation policy:</strong>{' '}
                    {availabilityConfig.cancellationPolicy}
                  </p>
                )}
              </form>
            )}

            {step < 3 && (
              <div className="mt-7 flex flex-col-reverse gap-3 border-t border-charcoal-border pt-5 sm:flex-row sm:justify-between">
                {step > 1 ? (
                  <Button
                    type="button"
                    onClick={() => goToStep(step - 1)}
                    variant="secondary"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                  </Button>
                ) : (
                  <span />
                )}
                <Button
                  type="button"
                  onClick={handleContinue}
                  disabled={
                    step === 1 ? !stepOneValid : !stepTwoValid || checkingSlot
                  }
                  variant="primary"
                  className="sm:min-w-[190px]"
                >
                  {step === 1
                    ? 'Choose date & time'
                    : checkingSlot
                      ? 'Checking slot…'
                      : 'Add your details'}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </section>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-3xl border border-champagne/30 bg-charcoal/80 p-5 shadow-xl shadow-black/30">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-champagne">
                Your celebration
              </p>

              {packageDisplay ? (
                <div className="mt-3">
                  <h3 className="font-display text-xl font-semibold text-white">
                    {packageDisplay.name}
                  </h3>
                  {activeVariant && (
                    <p className="mt-0.5 text-xs text-blush">{activeVariant.label}</p>
                  )}
                  <p className="mt-1 text-[11px] text-muted-text">
                    {packageDisplay.audience} · {packageDisplay.duration}
                  </p>
                </div>
              ) : (
                <p className="mt-3 text-sm text-muted-text">No package selected yet.</p>
              )}

              <dl className="mt-4 space-y-2 border-t border-charcoal-border pt-4 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <dt className="inline-flex items-center gap-1.5 text-muted-text">
                    <CalendarDays className="h-3.5 w-3.5" /> Date
                  </dt>
                  <dd className="text-right text-white">
                    {selectedDate ? formatDate(selectedDate) : 'Not selected'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="inline-flex items-center gap-1.5 text-muted-text">
                    <Clock3 className="h-3.5 w-3.5" /> Time
                  </dt>
                  <dd className="text-right text-white">
                    {selectedSlot
                      ? formatTimeRange(selectedSlot.startTime, selectedSlot.endTime)
                      : 'Not selected'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="inline-flex items-center gap-1.5 text-muted-text">
                    <Users className="h-3.5 w-3.5" /> Guests
                  </dt>
                  <dd className="text-right text-white">{guests}</dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="inline-flex items-center gap-1.5 text-muted-text">
                    <Sparkles className="h-3.5 w-3.5" /> Occasion
                  </dt>
                  <dd className="text-right text-white">{effectiveOccasion || '—'}</dd>
                </div>
              </dl>

              <div className="mt-4 space-y-1.5 border-t border-charcoal-border pt-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-muted-text">Package</span>
                  <span className="tabular-nums text-white">
                    {formatCurrency(basePrice)}
                  </span>
                </div>
                {selectedAddOnLines.map((addOn) => (
                  <div key={addOn._id} className="flex items-center justify-between">
                    <span className="text-muted-text">{addOn.name}</span>
                    <span className="tabular-nums text-white">
                      {formatCurrency(addOn.price)}
                    </span>
                  </div>
                ))}
                <div className="mt-2 flex items-center justify-between border-t border-charcoal-border pt-2">
                  <span className="text-[11px] uppercase tracking-wider text-muted-text">
                    Estimated total
                  </span>
                  <span className="font-display text-xl font-semibold text-champagne">
                    {formatCurrency(estimatedTotal)}
                  </span>
                </div>
                <p className="text-[10px] leading-relaxed text-muted-text/80">
                  Final pricing is calculated by the venue from live database
                  rates. Quoted services are confirmed by our team.
                </p>
              </div>
            </div>

            <div className="mt-3 flex items-start gap-2 rounded-2xl border border-blush/25 bg-blush/5 p-3 text-[11px] leading-relaxed text-blush">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Pending bookings hold the slot temporarily. Only confirmed
                bookings block the calendar permanently.
              </span>
            </div>
          </aside>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-[11px] text-muted-text">
          <span className="inline-flex items-center gap-1.5">
            <Phone className="h-3.5 w-3.5 text-champagne" /> We call to confirm
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Mail className="h-3.5 w-3.5 text-champagne" /> Reference sent instantly
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MessageSquare className="h-3.5 w-3.5 text-champagne" /> Special requests welcome
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CloudFog className="h-3.5 w-3.5 text-champagne" /> Fog & photo add-ons
          </span>
        </div>
      </div>
    </div>
  );
}

export default BookingPage;
