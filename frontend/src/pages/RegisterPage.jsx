import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, LockKeyhole, Mail, Phone, UserRound } from 'lucide-react';
import { Alert } from '../components/Alert';
import { FormField, fieldClassName } from '../components/FormField';
import { AuthLayout } from '../layouts/AuthLayout';
import { useAuth } from '../hooks/useAuth';
import { usePageMeta } from '../hooks/usePageMeta';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_ALLOWED_PATTERN = /^\+?[0-9\s()-]{7,22}$/;

function mapFieldErrors(errors = []) {
  return errors.reduce((accumulator, item) => {
    if (item?.field) accumulator[item.field] = item.message;
    return accumulator;
  }, {});
}

function validate(form) {
  const errors = {};
  if (!form.fullName.trim()) errors.fullName = 'Full name is required';
  else if (form.fullName.trim().length < 2) {
    errors.fullName = 'Please enter at least 2 characters';
  }

  if (!form.email.trim()) errors.email = 'Email is required';
  else if (!EMAIL_PATTERN.test(form.email.trim())) {
    errors.email = 'Enter a valid email address';
  }

  const digits = form.phone.replace(/\D/g, '');
  if (!form.phone.trim()) errors.phone = 'Phone number is required';
  else if (!PHONE_ALLOWED_PATTERN.test(form.phone.trim()) || digits.length < 7 || digits.length > 15) {
    errors.phone = 'Enter a valid phone number (7-15 digits)';
  }

  if (!form.password) errors.password = 'Password is required';
  else if (form.password.length < 6) {
    errors.password = 'Use at least 6 characters';
  }

  if (!form.confirmPassword) errors.confirmPassword = 'Please confirm your password';
  else if (form.confirmPassword !== form.password) {
    errors.confirmPassword = 'Passwords do not match';
  }

  return errors;
}

export function RegisterPage() {
  usePageMeta({
    title: 'Create Account | Forever Moments Celebration Point',
    description:
      'Create a secure Forever Moments account to book celebrations and track bookings online.',
  });

  const { user, loading, register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const redirectTo = useMemo(() => {
    const candidate = searchParams.get('redirect') || '';
    if (candidate.startsWith('/') && !candidate.startsWith('//')) return candidate;
    return '/account';
  }, [searchParams]);

  if (!loading && user) {
    return <Navigate to={redirectTo} replace />;
  }

  const update = (field) => (event) => {
    setForm((previous) => ({ ...previous, [field]: event.target.value }));
    setFieldErrors((previous) => ({ ...previous, [field]: undefined }));
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    const nextErrors = validate(form);
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        password: form.password,
      });
      navigate(redirectTo, { replace: true });
    } catch (requestError) {
      setFieldErrors(mapFieldErrors(requestError.errors));
      setError(requestError.message || 'Unable to create your account right now');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Create your account"
      title="Start planning your celebration"
      subtitle="One account for booking requests, status tracking and your celebration history."
      footer={
        <p>
          Already have an account?{' '}
          <Link
            to={`/login${searchParams.get('redirect') ? `?redirect=${encodeURIComponent(redirectTo)}` : ''}`}
            className="font-medium text-champagne transition-colors hover:text-champagne-light"
          >
            Sign in instead
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        {error && <Alert variant="error">{error}</Alert>}

        <FormField label="Full name" htmlFor="register-name" required error={fieldErrors.fullName}>
          <div className="relative">
            <UserRound className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
            <input
              id="register-name"
              name="fullName"
              type="text"
              autoComplete="name"
              value={form.fullName}
              onChange={update('fullName')}
              placeholder="Your full name"
              className={`${fieldClassName} pl-11`}
              disabled={submitting}
            />
          </div>
        </FormField>

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField label="Email address" htmlFor="register-email" required error={fieldErrors.email}>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
              <input
                id="register-email"
                name="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={update('email')}
                placeholder="you@example.com"
                className={`${fieldClassName} pl-11`}
                disabled={submitting}
              />
            </div>
          </FormField>

          <FormField label="Phone number" htmlFor="register-phone" required error={fieldErrors.phone}>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
              <input
                id="register-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                value={form.phone}
                onChange={update('phone')}
                placeholder="98765 43210"
                className={`${fieldClassName} pl-11`}
                disabled={submitting}
              />
            </div>
          </FormField>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            label="Password"
            htmlFor="register-password"
            required
            error={fieldErrors.password}
            hint="At least 6 characters"
          >
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
              <input
                id="register-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.password}
                onChange={update('password')}
                placeholder="Create a password"
                className={`${fieldClassName} pl-11 pr-11`}
                disabled={submitting}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-1.5 text-muted-text transition-colors hover:text-champagne"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </FormField>

          <FormField
            label="Confirm password"
            htmlFor="register-confirm"
            required
            error={fieldErrors.confirmPassword}
          >
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
              <input
                id="register-confirm"
                name="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={update('confirmPassword')}
                placeholder="Repeat your password"
                className={`${fieldClassName} pl-11`}
                disabled={submitting}
              />
            </div>
          </FormField>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="mt-1 inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-full bg-champagne px-6 text-sm font-semibold tracking-wide text-deep-black transition-all duration-200 hover:-translate-y-0.5 hover:bg-champagne-light disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0"
        >
          {submitting ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-deep-black/30 border-t-deep-black" />
              Creating account…
            </>
          ) : (
            'Create my account'
          )}
        </button>

        <p className="text-center text-xs leading-relaxed text-muted-text">
          By creating an account you agree to receive booking updates by phone or
          email. Passwords are hashed and never stored in plain text.
        </p>
      </form>
    </AuthLayout>
  );
}

export default RegisterPage;
