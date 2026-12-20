import { MessageCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { useLanguage } from '../../hooks/useLanguage';

export function FloatingWhatsAppButton({ onClick }) {
  const { tr } = useLanguage();

  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.96 }}
      aria-label={tr('Open WhatsApp booking enquiry', 'व्हॉट्सअ‍ॅप चौकशी उघडा')}
      className="fixed right-5 bottom-5 z-40 inline-flex cursor-pointer items-center gap-2.5 rounded-full border border-white/15 bg-[#25D366] px-4 py-3 text-sm font-semibold text-[#0b1f12] shadow-2xl shadow-black/50 transition-shadow hover:shadow-[#25D366]/30 sm:right-6 sm:bottom-6 sm:px-5"
    >
      <MessageCircle className="h-5 w-5 shrink-0" />
      <span className="hidden sm:inline">{tr('WhatsApp Enquiry', 'व्हॉट्सअ‍ॅप चौकशी')}</span>
    </motion.button>
  );
}

export default FloatingWhatsAppButton;
