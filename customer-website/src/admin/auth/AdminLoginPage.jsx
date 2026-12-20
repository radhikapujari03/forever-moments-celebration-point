import { useMemo, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from 'lucide-react';
import { Alert } from '../../components/Alert';
import { Button } from '../../components/Button';
import { FormField, fieldClassName } from '../../components/FormField';
import { AuthLayout } from '../layouts/AuthLayout';
import { useAuth } from '../../hooks/useAuth';
import { useLanguage } from '../../hooks/useLanguage';
import { usePageMeta } from '../../hooks/usePageMeta';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function mapFieldErrors(errors = []) {
  return errors.reduce((accumulator, item) => {
    if (item?.field) accumulator[item.field] = item.message;
    return accumulator;
  }, {});
}

export function AdminLoginPage() {
  const { tr } = useLanguage();

  usePageMeta({
    title: tr(
      'Admin Sign In | Forever Moments Celebration Point',
      'अ‍ॅडमिन लॉगिन | फॉरेव्हर मोमेंट्स सेलिब्रेशन पॉईंट'
    ),
    description: tr(
      'Authorized administrator login for Forever Moments Celebration Point.',
      'फॉरेव्हर मोमेंट्स सेलिब्रेशन पॉईंटसाठी अधिकृत अ‍ॅडमिन लॉगिन.'
    ),
    noIndex: true,
  });

  const { user, loading, isAdmin, login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [form, setForm] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const redirectTo = useMemo(() => {
    const candidate = searchParams.get('redirect') || '';
    if (
      candidate.startsWith('/admin') &&
      !candidate.startsWith('//') &&
      candidate !== '/admin/login'
    ) {
      return candidate;
    }
    return '/admin/dashboard';
  }, [searchParams]);

  if (!loading && user && isAdmin) {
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
    if (!form.email.trim()) {
      nextErrors.email = tr('Admin email is required', 'अ‍ॅडमिन ईमेल आवश्यक आहे');
    } else if (!EMAIL_PATTERN.test(form.email.trim())) {
      nextErrors.email = tr('Enter a valid email address', 'वैध ईमेल पत्ता टाका');
    }
    if (!form.password) nextErrors.password = tr('Password is required', 'पासवर्ड आवश्यक आहे');

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      await login({
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });
      navigate(redirectTo, { replace: true });
    } catch (requestError) {
      setFieldErrors(mapFieldErrors(requestError.errors));
      setError(
        requestError.message ||
          'Unable to verify administrator credentials right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow={tr('Authorized Access Only', 'फक्त अधिकृत प्रवेश')}
      title={tr('Admin Console Sign In', 'अ‍ॅडमिन कन्सोल लॉगिन')}
      subtitle={tr(
        'Manage reservations, live slots, customer records, packages, gallery media, payments, and venue settings.',
        'बुकिंग्ज, स्लॉट्स, ग्राहक नोंदी, पॅकेजेस, गॅलरी, पेमेंट्स आणि सेटिंग्ज व्यवस्थापित करा.'
      )}
      footer={
        <p className="inline-flex items-center gap-1.5 text-xs text-muted-text">
          <ShieldCheck className="h-3.5 w-3.5 text-champagne" />
          {tr(
            'Admin accounts are provisioned strictly via secure backend tooling. Public sign-up is disabled.',
            'अ‍ॅडमिन खाती फक्त सुरक्षित बॅकएंडद्वारेच तयार केली जातात.'
          )}
        </p>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        {error && <Alert variant="error">{error}</Alert>}

        <FormField
          label={tr('Admin Email', 'अ‍ॅडमिन ईमेल')}
          htmlFor="admin-login-email"
          required
          error={fieldErrors.email}
        >
          <div className="relative">
            <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
            <input
              id="admin-login-email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={update('email')}
              placeholder="admin@forevermoments.local"
              className={`${fieldClassName} pl-11`}
            />
          </div>
        </FormField>

        <FormField
          label={tr('Password', 'पासवर्ड')}
          htmlFor="admin-login-password"
          required
          error={fieldErrors.password}
        >
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
            <input
              id="admin-login-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={form.password}
              onChange={update('password')}
              placeholder={tr('Enter administrator password', 'अ‍ॅडमिन पासवर्ड टाका')}
              className={`${fieldClassName} pr-11 pl-11`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={
                showPassword
                  ? tr('Hide password', 'पासवर्ड लपवा')
                  : tr('Show password', 'पासवर्ड दाखवा')
              }
              className="absolute right-3.5 top-1/2 -translate-y-1/2 cursor-pointer text-muted-text transition-colors hover:text-white"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </FormField>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={submitting}
          className="mt-1 w-full"
        >
          {tr('Sign In to Admin Console', 'अ‍ॅडमिन कन्सोलमध्ये साइन इन करा')}
        </Button>
      </form>
    </AuthLayout>
  );
}

export default AdminLoginPage;
