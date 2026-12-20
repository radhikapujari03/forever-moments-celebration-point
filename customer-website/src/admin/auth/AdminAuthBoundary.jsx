import { Outlet } from 'react-router-dom';
import { AdminAuthProvider } from '../../context/AdminAuthProvider';

export function AdminAuthBoundary() {
  return (
    <AdminAuthProvider>
      <Outlet />
    </AdminAuthProvider>
  );
}

export default AdminAuthBoundary;
