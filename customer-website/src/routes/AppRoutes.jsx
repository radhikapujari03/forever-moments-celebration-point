import { Suspense, useCallback, useEffect } from 'react';
import { Routes, useLocation, useNavigate } from 'react-router-dom';
import { renderAdminRoutes } from './adminRoutes';
import { renderCustomerRoutes } from './customerRoutes';

export function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.querySelector(hash);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pathname, hash]);

  return null;
}

function PageFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center bg-deep-black px-4">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-champagne/30 border-t-champagne" />
    </div>
  );
}

export function AppRoutes() {
  const navigate = useNavigate();

  const goToBooking = useCallback(
    ({ packageId, variantId, date, time } = {}) => {
      const params = new URLSearchParams();
      if (packageId) params.set('package', packageId);
      if (variantId) params.set('variant', variantId);
      if (date) params.set('date', date);
      if (time) params.set('time', time);
      const query = params.toString();
      navigate(`/book${query ? `?${query}` : ''}`);
    },
    [navigate]
  );

  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        {renderAdminRoutes()}
        {renderCustomerRoutes(goToBooking)}
      </Routes>
    </Suspense>
  );
}

export default AppRoutes;
