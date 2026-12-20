import { Suspense, lazy } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FloatingWhatsAppButton } from '../components/FloatingWhatsAppButton';
import { Footer } from '../components/Footer';
import { Navbar } from '../components/Navbar';
import { useAppContext } from '../../hooks/useAppContext';

const BookingModal = lazy(() => import('../components/BookingModal'));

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
          initial={location.key === 'default' ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
        >
          <Outlet />
        </motion.div>
      </main>
      <Footer />
      <FloatingWhatsAppButton onClick={() => openBookingModal()} />
      {bookingModalOpen && (
        <Suspense fallback={null}>
          <BookingModal
            isOpen={bookingModalOpen}
            onClose={closeBookingModal}
            initialSelection={bookingSelection}
          />
        </Suspense>
      )}
    </div>
  );
}

export default CustomerLayout;
