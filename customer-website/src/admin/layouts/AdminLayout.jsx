import { useEffect, useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { AdminSidebar, AdminTopbar } from '../components';
import { useAuth } from '../../hooks/useAuth';

export function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    let tag = document.head.querySelector('meta[name="robots"]');
    if (!tag) {
      tag = document.createElement('meta');
      tag.setAttribute('name', 'robots');
      document.head.appendChild(tag);
    }
    tag.setAttribute('content', 'noindex, nofollow');
    return () => {
      tag?.remove();
    };
  }, []);

  const handleLogout = async () => {
    setDrawerOpen(false);
    await logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-charcoal text-white transition-colors duration-200">
      <AdminSidebar
        user={user}
        drawerOpen={drawerOpen}
        onCloseDrawer={() => setDrawerOpen(false)}
        onLogout={handleLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <AdminTopbar
          user={user}
          onOpenDrawer={() => setDrawerOpen(true)}
          onLogout={handleLogout}
        />

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
