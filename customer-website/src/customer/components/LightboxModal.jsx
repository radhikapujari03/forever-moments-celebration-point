import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

export function LightboxModal({ items, activeIndex, onClose, onNavigate }) {
  const isOpen = activeIndex !== null && activeIndex >= 0 && activeIndex < items.length;
  const activeItem = isOpen ? items[activeIndex] : null;

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
      if (event.key === 'ArrowLeft') {
        onNavigate((activeIndex - 1 + items.length) % items.length);
      }
      if (event.key === 'ArrowRight') {
        onNavigate((activeIndex + 1) % items.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, isOpen, items.length, onClose, onNavigate]);

  return (
    <AnimatePresence>
      {isOpen && activeItem && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          onClick={onClose}
          className="theme-photo-overlay fixed inset-0 z-50 flex flex-col justify-between bg-deep-black/95 p-4 backdrop-blur-md sm:p-6"
        >
          {/* Top Bar */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4"
          >
            <div>
              <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-champagne">
                {activeItem.category}
              </span>
              <h3 className="font-display text-xl font-semibold text-white sm:text-2xl">
                {activeItem.title}
              </h3>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-muted-text">
                {activeIndex + 1} / {items.length}
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close full-screen preview"
                className="cursor-pointer rounded-full border border-charcoal-border bg-charcoal p-2.5 text-white transition-colors hover:border-champagne hover:text-champagne"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Full-screen Main Image Stage */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative mx-auto flex min-h-0 w-full max-w-6xl flex-1 items-center justify-center py-4"
          >
            <motion.img
              key={activeItem.src}
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              transition={{ duration: 0.25 }}
              src={activeItem.src}
              alt={activeItem.alt}
              className="max-h-[72vh] w-auto max-w-full rounded-2xl border border-charcoal-border object-contain shadow-2xl"
            />

            {items.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate((activeIndex - 1 + items.length) % items.length)}
                  aria-label="Previous image"
                  className="absolute top-1/2 left-2 -translate-y-1/2 cursor-pointer rounded-full border border-white/20 bg-deep-black/80 p-3 text-white transition-colors hover:border-champagne hover:text-champagne sm:left-4"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate((activeIndex + 1) % items.length)}
                  aria-label="Next image"
                  className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded-full border border-white/20 bg-deep-black/80 p-3 text-white transition-colors hover:border-champagne hover:text-champagne sm:right-4"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>

          {/* Thumbnail Strip */}
          {items.length > 1 && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="mx-auto flex max-w-4xl items-center gap-2 overflow-x-auto pb-1"
            >
              {items.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(idx)}
                  aria-label={`Preview ${item.title}`}
                  className={`h-12 w-16 shrink-0 cursor-pointer overflow-hidden rounded-lg border transition-all ${
                    idx === activeIndex
                      ? 'border-champagne ring-2 ring-champagne/40'
                      : 'border-charcoal-border opacity-55 hover:opacity-100'
                  }`}
                >
                  <img
                    src={item.src}
                    alt={item.alt}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default LightboxModal;
