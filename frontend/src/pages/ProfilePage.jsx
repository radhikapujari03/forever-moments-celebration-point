import { useEffect, useState } from 'react';
import {
  BadgeCheck,
  KeyRound,
  LockKeyhole,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { Alert } from '../components/Alert';
import { FormField, fieldClassName } from '../components/FormField';
import { useAuth } from '../hooks/useAuth';
import { usePageMeta } from '../hooks/usePageMeta';
import { formatDate, formatDateTime, getInitials } from '../utils/format';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_ALLOWED_PATTERN = /^\+?[0-9\s()-]{7,22}$/;

function mapFieldErrors(errors = []) {
  return errors.reduce((accumulator, item) => {
    if (item?.field) accumulator[item.field] = item.message;
    return accumulator;
  }, {});
}

export function ProfilePage() {
  usePageMeta({
    title: 'My Profile | Forever Moments Celebration Point',
    description:
      'Update your Forever Moments profile details and change your account password securely.',
  });

  const { user, updateProfile, changePassword } = useAuth();
  const [profile, setProfile] = useState({ fullName: '', email: '', phone: '' });
  const [profileErrors, setProfileErrors] = useState({});
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (!user) return;
    queueMicrotask(() => {
      setProfile({
        fullName: user.fullName || '',
        email: user.email || '',
        phone: user.phone || '',
      });
    });
  }, [user]);

  const updateProfileField = (field) => (event) => {
    setProfile((previous) => ({ ...previous, [field]: event.target.value }));
    setProfileErrors((previous) => ({ ...previous, [field]: undefined }));
    setProfileError('');
    setProfileSuccess('');
  };

  const updatePasswordField = (field) => (event) => {
    setPasswords((previous) => ({ ...previous, [field]: event.target.value }));
    setPasswordErrors((previous) => ({ ...previous, [field]: undefined }));
    setPasswordError('');
    setPasswordSuccess('');
  };

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    setProfileError('');
    setProfileSuccess('');

    const errors = {};
    if (!profile.fullName.trim()) errors.fullName = 'Full name is required';
    else if (profile.fullName.trim().length < 2) {
      errors.fullName = 'Please enter at least 2 characters';
    }
    if (!profile.email.trim()) errors.email = 'Email is required';
    else if (!EMAIL_PATTERN.test(profile.email.trim())) {
      errors.email = 'Enter a valid email address';
    }
    const digits = profile.phone.replace(/\D/g, '');
    if (profile.phone.trim()) {
      if (!PHONE_ALLOWED_PATTERN.test(profile.phone.trim()) || digits.length < 7) {
        errors.phone = 'Enter a valid phone number';
      }
    }

    if (Object.keys(errors).length > 0) {
      setProfileErrors(errors);
      return;
    }

    setSavingProfile(true);
    try {
      await updateProfile({
        fullName: profile.fullName.trim(),
        email: profile.email.trim().toLowerCase(),
        phone: profile.phone.trim(),
      });
      setProfileSuccess('Your profile has been updated.');
    } catch (requestError) {
      setProfileErrors(mapFieldErrors(requestError.errors));
      setProfileError(requestError.message || 'Unable to update your profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    const errors = {};
    if (!passwords.currentPassword) {
      errors.currentPassword = 'Enter your current password';
    }
    if (!passwords.newPassword) errors.newPassword = 'Enter a new password';
    else if (passwords.newPassword.length < 6) {
      errors.newPassword = 'Use at least 6 characters';
    } else if (passwords.newPassword === passwords.currentPassword) {
      errors.newPassword = 'Choose a password different from your current one';
    }
    if (!passwords.confirmPassword) {
      errors.confirmPassword = 'Please confirm your new password';
    } else if (passwords.confirmPassword !== passwords.newPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    if (Object.keys(errors).length > 0) {
      setPasswordErrors(errors);
      return;
    }

    setSavingPassword(true);
    try {
      await changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPasswordSuccess('Your password has been changed successfully.');
    } catch (requestError) {
      setPasswordErrors(mapFieldErrors(requestError.errors));
      setPasswordError(requestError.message || 'Unable to change your password');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <section className="rounded-3xl border border-charcoal-border bg-charcoal/80 p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-champagne/35 bg-champagne/10 font-display text-xl font-semibold text-champagne">
              {getInitials(user?.fullName)}
            </span>
            <div className="min-w-0">
              <span className="text-[10px] font-medium uppercase tracking-[0.2em] text-champagne">
                Account profile
              </span>
              <h1 className="mt-1 truncate font-display text-2xl font-semibold text-white sm:text-3xl">
                {user?.fullName}
              </h1>
              <p className="truncate text-sm text-muted-text">{user?.email}</p>
            </div>
          </div>
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1.5 text-[11px] font-medium text-emerald-300">
            <BadgeCheck className="h-3.5 w-3.5" />
            {user?.role === 'admin' ? 'Administrator' : 'Verified customer'}
          </span>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[1.15fr_1fr]">
        <section className="rounded-3xl border border-charcoal-border bg-charcoal/80 p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <UserRound className="h-4 w-4 text-champagne" />
            <h2 className="font-display text-xl font-semibold text-white">
              Personal details
            </h2>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted-text">
            Keep your contact information current so we can reach you about your
            celebrations.
          </p>

          <form onSubmit={handleProfileSubmit} noValidate className="mt-5 flex flex-col gap-4">
            {profileError && <Alert variant="error">{profileError}</Alert>}
            {profileSuccess && <Alert variant="success">{profileSuccess}</Alert>}

            <FormField
              label="Full name"
              htmlFor="profile-name"
              required
              error={profileErrors.fullName}
            >
              <div className="relative">
                <UserRound className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
                <input
                  id="profile-name"
                  type="text"
                  autoComplete="name"
                  value={profile.fullName}
                  onChange={updateProfileField('fullName')}
                  className={`${fieldClassName} pl-11`}
                  disabled={savingProfile}
                />
              </div>
            </FormField>

            <FormField
              label="Email address"
              htmlFor="profile-email"
              required
              error={profileErrors.email}
            >
              <div className="relative">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
                <input
                  id="profile-email"
                  type="email"
                  autoComplete="email"
                  value={profile.email}
                  onChange={updateProfileField('email')}
                  className={`${fieldClassName} pl-11`}
                  disabled={savingProfile}
                />
              </div>
            </FormField>

            <FormField
              label="Phone number"
              htmlFor="profile-phone"
              error={profileErrors.phone}
              hint="Used only for booking confirmations and updates."
            >
              <div className="relative">
                <Phone className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
                <input
                  id="profile-phone"
                  type="tel"
                  autoComplete="tel"
                  value={profile.phone}
                  onChange={updateProfileField('phone')}
                  className={`${fieldClassName} pl-11`}
                  disabled={savingProfile}
                />
              </div>
            </FormField>

            <button
              type="submit"
              disabled={savingProfile}
              className="mt-1 inline-flex min-h-[46px] w-fit cursor-pointer items-center justify-center gap-2 rounded-full bg-champagne px-5 text-sm font-semibold text-deep-black transition-colors hover:bg-champagne-light disabled:cursor-not-allowed disabled:opacity-70"
            >
              {savingProfile ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-deep-black/30 border-t-deep-black" />
                  Saving…
                </>
              ) : (
                <>
                  <Save className="h-4 w-4" />
                  Save changes
                </>
              )}
            </button>
          </form>
        </section>

        <div className="flex flex-col gap-5">
          <section className="rounded-3xl border border-charcoal-border bg-charcoal/80 p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-champagne" />
              <h2 className="font-display text-xl font-semibold text-white">
                Change password
              </h2>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-text">
              Use at least 6 characters. Your password is hashed with bcrypt and
              never stored in plain text.
            </p>

            <form
              onSubmit={handlePasswordSubmit}
              noValidate
              className="mt-5 flex flex-col gap-4"
            >
              {passwordError && <Alert variant="error">{passwordError}</Alert>}
              {passwordSuccess && <Alert variant="success">{passwordSuccess}</Alert>}

              <FormField
                label="Current password"
                htmlFor="current-password"
                required
                error={passwordErrors.currentPassword}
              >
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
                  <input
                    id="current-password"
                    type="password"
                    autoComplete="current-password"
                    value={passwords.currentPassword}
                    onChange={updatePasswordField('currentPassword')}
                    className={`${fieldClassName} pl-11`}
                    disabled={savingPassword}
                  />
                </div>
              </FormField>

              <FormField
                label="New password"
                htmlFor="new-password"
                required
                error={passwordErrors.newPassword}
              >
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
                  <input
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    value={passwords.newPassword}
                    onChange={updatePasswordField('newPassword')}
                    className={`${fieldClassName} pl-11`}
                    disabled={savingPassword}
                  />
                </div>
              </FormField>

              <FormField
                label="Confirm new password"
                htmlFor="confirm-password"
                required
                error={passwordErrors.confirmPassword}
              >
                <div className="relative">
                  <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-text" />
                  <input
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    value={passwords.confirmPassword}
                    onChange={updatePasswordField('confirmPassword')}
                    className={`${fieldClassName} pl-11`}
                    disabled={savingPassword}
                  />
                </div>
              </FormField>

              <button
                type="submit"
                disabled={savingPassword}
                className="mt-1 inline-flex min-h-[46px] w-fit cursor-pointer items-center justify-center gap-2 rounded-full border border-champagne/50 px-5 text-sm font-semibold text-champagne-light transition-colors hover:bg-champagne hover:text-deep-black disabled:cursor-not-allowed disabled:opacity-70"
              >
                {savingPassword ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-champagne/30 border-t-champagne" />
                    Updating…
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    Update password
                  </>
                )}
              </button>
            </form>
          </section>

          <section className="rounded-3xl border border-charcoal-border bg-deep-black/40 p-5">
            <h3 className="flex items-center gap-2 text-sm font-medium text-white">
              <ShieldCheck className="h-4 w-4 text-champagne" />
              Account security
            </h3>
            <dl className="mt-3 flex flex-col gap-2 text-xs">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-text">Account type</dt>
                <dd className="font-medium text-white">
                  {user?.role === 'admin' ? 'Administrator' : 'Customer'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-text">Member since</dt>
                <dd className="font-medium text-white">{formatDate(user?.createdAt)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-text">Last updated</dt>
                <dd className="text-right font-medium text-white">
                  {formatDateTime(user?.updatedAt)}
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-[11px] leading-relaxed text-muted-text/80">
              Sessions are stored in a secure HTTP-only cookie. Signing out clears
              your session on this device.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

export default ProfilePage;
