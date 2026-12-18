export const fieldClassName =
  'w-full rounded-xl border border-charcoal-border bg-deep-black/70 px-4 py-3 text-sm text-white placeholder:text-muted-text/50 outline-none transition-colors duration-200 focus:border-champagne/70 focus:ring-2 focus:ring-champagne/15 disabled:cursor-not-allowed disabled:opacity-60';

export function FormField({
  label,
  htmlFor,
  error,
  hint,
  required = false,
  className = '',
  children,
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label
          htmlFor={htmlFor}
          className="flex items-center gap-1 text-xs font-medium uppercase tracking-[0.14em] text-muted-text"
        >
          {label}
          {required && <span className="text-champagne">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs text-red-300" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="text-xs text-muted-text/80">{hint}</p>
      )}
    </div>
  );
}

export function FieldError({ error }) {
  if (!error) return null;
  return (
    <p className="text-xs text-red-300" role="alert">
      {error}
    </p>
  );
}

export default FormField;
