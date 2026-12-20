import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';

export function ThemeToggle({ showLabel = false, className = '' }) {
  const { isLight, toggleTheme } = useTheme();
  const label = isLight ? 'Dark Mode' : 'Light Mode';
  const ariaLabel = isLight ? 'Switch to dark theme' : 'Switch to white light theme';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={ariaLabel}
      title={ariaLabel}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border border-charcoal-border bg-charcoal/80 text-xs font-medium text-white transition-colors hover:border-champagne/60 hover:text-champagne focus:outline-none focus-visible:ring-2 focus-visible:ring-champagne/70 ${
        showLabel ? 'h-10 px-3.5' : 'h-10 w-10'
      } ${className}`}
    >
      {isLight ? (
        <Moon className="h-4 w-4 shrink-0 text-champagne" />
      ) : (
        <Sun className="h-4 w-4 shrink-0 text-champagne" />
      )}
      {showLabel && <span>{label}</span>}
    </button>
  );
}

export default ThemeToggle;
