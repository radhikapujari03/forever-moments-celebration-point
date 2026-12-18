import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

function AuthLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-deep-black px-4 text-white">
      <div className="flex flex-col items-center gap-3">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-champagne/25 border-t-champagne" />
        <p className="text-xs uppercase tracking-[0.2em] text-muted-text">
          Checking your session
        </p>
      </div>
    </div>
  );
}

export function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <AuthLoading />;

  if (!user) {
    const redirect = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <section className="flex min-h-screen w-full flex-col items-center justify-center bg-deep-black px-4 text-center text-white">
        <div className="mx-auto flex max-w-xl flex-col items-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-full border border-red-400/30 bg-red-400/10 text-red-300">
          <ShieldAlert className="h-6 w-6" />
        </span>
        <h1 className="mt-5 font-display text-3xl font-semibold text-white">
          Access restricted
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-text">
          This area is only available to authorised administrator accounts. Your
          customer account does not have permission to view it.
        </p>
        <Link
          to="/account"
          className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full bg-champagne px-6 text-sm font-medium text-deep-black transition-colors hover:bg-champagne-light"
        >
          Back to my dashboard
        </Link>
        </div>
      </section>
    );
  }

  return children;
}

export default ProtectedRoute;
