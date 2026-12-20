import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';

export function AdminProtectedRoute({ children }) {
  const { user, loading, isAuthenticated } = useAuth();
  const { tr } = useLanguage();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-deep-black px-4">
        <div className="flex flex-col items-center gap-3 text-sm text-muted-text">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-champagne/30 border-t-champagne" />
          {tr('Verifying admin session…', 'अ‍ॅडमिन सत्र तपासत आहे…')}
        </div>
      </div>
    );
  }

  if (!isAuthenticated || user?.role !== 'admin') {
    const redirect = `${location.pathname}${location.search}`;
    const shouldPreserveRedirect =
      redirect.startsWith('/admin') && redirect !== '/admin' && redirect !== '/admin/login';
    return (
      <Navigate
        to={`/admin/login${shouldPreserveRedirect ? `?redirect=${encodeURIComponent(redirect)}` : ''}`}
        replace
      />
    );
  }

  return children;
}

export default AdminProtectedRoute;
