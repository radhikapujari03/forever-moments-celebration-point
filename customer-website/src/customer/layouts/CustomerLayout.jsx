import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BookingModal,
  FloatingWhatsAppButton,
  Footer,
  Navbar,
} from '../components';
import { useAppContext } from '../../hooks/useAppContext';

export function CustomerLayout() {
  const location = useLocation();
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
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
        >
          <Outlet />
        </motion.div>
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

export default CustomerLayout;
