import { Outlet } from 'react-router-dom';
import { AppProvider } from '../../context/AppContext';

export function CustomerBoundary() {
  return (
    <AppProvider>
      <Outlet />
    </AppProvider>
  );
}

export default CustomerBoundary;
