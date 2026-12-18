import { Outlet, useNavigate } from 'react-router-dom';
import {
  BookingModal,
  FloatingWhatsAppButton,
  Footer,
  Navbar,
} from '../components';
import { useAppContext } from '../hooks/useAppContext';

export function MainLayout() {
  const navigate = useNavigate();
  const {
    bookingModalOpen,
    bookingSelection,
    openBookingModal,
    closeBookingModal,
  } = useAppContext();

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-deep-black text-white">
      <Navbar onBookNow={() => navigate('/book')} />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <FloatingWhatsAppButton onClick={() => openBookingModal()} />
      <BookingModal
        isOpen={bookingModalOpen}
        onClose={closeBookingModal}
        initialSelection={bookingSelection}
      />
    </div>
  );
}

export default MainLayout;
