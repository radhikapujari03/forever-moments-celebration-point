import { Languages } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';

export function LanguageToggle({ className = '' }) {
  const { language, setLanguage, tr } = useLanguage();

  return (
    <div
      role="group"
      aria-label={tr('Select language', 'भाषा निवडा')}
      className={`inline-flex h-10 items-center gap-0.5 rounded-full border border-charcoal-border bg-charcoal/80 p-1 text-[11px] font-semibold ${className}`}
    >
      <Languages className="ml-1.5 mr-0.5 h-3.5 w-3.5 shrink-0 text-champagne" />
      <button
        type="button"
        onClick={() => setLanguage('en')}
        aria-pressed={language === 'en'}
        className={`cursor-pointer rounded-full px-2.5 py-1 transition-colors ${
          language === 'en'
            ? 'bg-champagne text-deep-black'
            : 'text-muted-text hover:text-white'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLanguage('mr')}
        aria-pressed={language === 'mr'}
        className={`cursor-pointer rounded-full px-2.5 py-1 transition-colors ${
          language === 'mr'
            ? 'bg-champagne text-deep-black'
            : 'text-muted-text hover:text-white'
        }`}
      >
        मराठी
      </button>
    </div>
  );
}

export default LanguageToggle;
