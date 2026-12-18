import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react';
import { Alert } from '../components/Alert';
import { FormField, fieldClassName } from '../components/FormField';
import { AuthLayout } from '../layouts/AuthLayout';
import { useAuth } from '../hooks/useAuth';
import { usePageMeta } from '../hooks/usePageMeta';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function mapFieldErrors(errors = []) {
  return errors.reduce((accumulator, item) => {
    if (item?.field) accumulator[item.field] = item.message;
    return accumulator;
  }, {});
}

export function LoginPage() {
  usePageMeta({
    title: 'Customer Login | Forever Moments Celebration Point',
    description:
      'Sign in to your Forever Moments account to manage bookings and track celebration status.',
  });

  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const redirectTo = useMemo(() => {
    const candidate = searchParams.get('redirect') || '';
    if (candidate.startsWith('/') && !candidate.startsWith('//')) return candidate;
    return user?.role === 'admin' ? '/admin' : '/account';
  }, [searchParams, user]);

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

    const nextErrors = {};
    if (!form.email.trim()) nextErrors.email = 'Email is required';
    else if (!EMAIL_PATTERN.test(form.email.trim())) {
      nextErrors.email = 'Enter a valid email address';
    }
    if (!form.password) nextErrors.password = 'Password is required';

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const loggedInUser = await login({
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });
      const candidate = searchParams.get('redirect') || '';
      const target =
        candidate.startsWith('/') && !candidate.startsWith('//')
          ? candidate
          : loggedInUser?.role === 'admin'
            ? '/admin'
            : '/account';
      navigate(target, { replace: true });
    } catch (requestError) {
      setFieldErrors(mapFieldErrors(requestError.errors));
      setError(requestError.message || 'Unable to sign in right now');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Welcome back"
      title="Sign in to your account"
      subtitle="Access your celebration dashboard, booking history and profile in one place."
      footer={
        <p>
          New to Forever Moments?{' '}
          <Link
            to={`/register${searchParams.get('redirect') ? `?redirect=${encodeURIComponent(redirectTo)}` : ''}`}
            className="font-medium text-champagne transition-colors hover:text-champagne-light"
          >
            Create an account
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        {error && <Alert variant="error">{error}</Alert>}

        <FormField label="Email address" htmlFor="login-email" required error={fieldErrors.email}>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
            <input
              id="login-email"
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

        <FormField label="Password" htmlFor="login-password" required error={fieldErrors.password}>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
            <input
              id="login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={form.password}
              onChange={update('password')}
              placeholder="Enter your password"
              className={`${fieldClassName} pl-11 pr-12`}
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

        <button
          type="submit"
          disabled={submitting}
          className="mt-1 inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-full bg-champagne px-6 text-sm font-semibold tracking-wide text-deep-black transition-all duration-200 hover:-translate-y-0.5 hover:bg-champagne-light disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0"
        >
          {submitting ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-deep-black/30 border-t-deep-black" />
              Signing in…
            </>
          ) : (
            'Sign in securely'
          )}
        </button>

        <p className="text-center text-xs leading-relaxed text-muted-text">
          Your session is protected with a secure, HTTP-only cookie. Need help
          accessing your account?{' '}
          <Link to="/contact" className="text-champagne hover:text-champagne-light">
            Contact us
          </Link>
          .
        </p>
      </form>
    </AuthLayout>
  );
}

export default LoginPage;
