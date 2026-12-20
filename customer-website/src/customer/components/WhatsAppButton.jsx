import { MessageCircle } from 'lucide-react';
import { useAppContext } from '../../hooks/useAppContext';
import { Button } from '../../components/Button';

/**
 * Opens WhatsApp when a business WhatsApp number is configured via backend
 * BusinessSettings, or navigates to /contact / invokes onFallbackAction.
 */
export function WhatsAppButton({
  label = 'Enquire on WhatsApp',
  message,
  variant = 'primary',
  size = 'md',
  className = '',
  onFallbackAction,
}) {
  const { siteSettings } = useAppContext();
  const businessName =
    siteSettings?.businessName || 'Forever Moments Celebration Point';
  const defaultMessage =
    message ||
    `Hello ${businessName}, I would like to inquire about booking a celebration.`;
  const sanitizedNumber = String(siteSettings?.whatsappNumber || '').replace(
    /[^\d]/g,
    ''
  );

  if (!sanitizedNumber) {
    if (onFallbackAction) {
      return (
        <Button
          onClick={onFallbackAction}
          variant={variant}
          size={size}
          className={className}
        >
          <MessageCircle className="h-4 w-4" />
          <span>{label}</span>
        </Button>
      );
    }

    return (
      <Button
        to="/contact"
        variant={variant}
        size={size}
        className={className}
        title="WhatsApp contact number pending setup"
      >
        <MessageCircle className="h-4 w-4" />
        <span>{label}</span>
      </Button>
    );
  }

  const whatsappUrl = `https://wa.me/${sanitizedNumber}?text=${encodeURIComponent(
    defaultMessage
  )}`;

  return (
    <Button
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      variant={variant}
      size={size}
      className={className}
    >
      <MessageCircle className="h-4 w-4" />
      <span>{label}</span>
    </Button>
  );
}

export default WhatsAppButton;
