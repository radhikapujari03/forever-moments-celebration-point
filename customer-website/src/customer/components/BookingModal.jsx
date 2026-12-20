import { useEffect } from 'react';
import { Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useLanguage } from '../../hooks/useLanguage';
import { BookingEnquiryForm } from './BookingEnquiryForm';

export function BookingModal({ isOpen, onClose, initialSelection }) {
  const { tr } = useLanguage();
  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const modalKey = `${initialSelection?.packageName || 'default'}`;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.25 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="booking-modal-title"
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-champagne/35 bg-charcoal p-6 shadow-2xl sm:p-8"
          >
            <div className="mb-5 flex items-start justify-between gap-4 border-b border-charcoal-border pb-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.2em] text-champagne">
                  <Sparkles className="h-3.5 w-3.5" />
                  {tr('WhatsApp & Direct Enquiry', 'व्हॉट्सअ‍ॅप आणि थेट चौकशी')}
                </span>
                <h3
                  id="booking-modal-title"
                  className="mt-1 font-display text-2xl font-semibold text-white sm:text-3xl"
                >
                  {tr('Enquire About Your Celebration', 'तुमच्या सेलिब्रेशनबद्दल चौकशी करा')}
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={tr('Close enquiry dialog', 'चौकशी खिडकी बंद करा')}
                className="cursor-pointer rounded-full border border-charcoal-border p-2 text-muted-text transition-colors hover:border-champagne/50 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <BookingEnquiryForm
              key={modalKey}
              initialSelection={initialSelection}
              onClose={onClose}
              showCloseButton={true}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default BookingModal;
