import { MessageCircle } from 'lucide-react';
import { useAppContext } from '../../hooks/useAppContext';
import { useLanguage } from '../../hooks/useLanguage';
import { Button } from '../../components/Button';

/**
 * Opens WhatsApp when a business WhatsApp number is configured via backend
 * BusinessSettings, or navigates to /contact / invokes onFallbackAction.
 */
export function WhatsAppButton({
  label,
  message,
  variant = 'primary',
  size = 'md',
  className = '',
  onFallbackAction,
}) {
  const { siteSettings } = useAppContext();
  const { tr } = useLanguage();
  const resolvedLabel = label || tr('Enquire on WhatsApp', 'व्हॉट्सअ‍ॅपवर चौकशी करा');
  const businessName =
    siteSettings?.businessName || 'Forever Moments Celebration Point';
  const defaultMessage =
    message ||
    `Hello ${businessName}, I would like to inquire about booking a celebration.`;
  const sanitizedNumber = String(
    siteSettings?.whatsappNumber || siteSettings?.contactNumber || ''
  ).replace(/[^\d]/g, '');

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
          <span>{resolvedLabel}</span>
        </Button>
      );
    }

    return (
      <Button
        to="/contact"
        variant={variant}
        size={size}
        className={className}
        title={tr('WhatsApp contact number pending setup', 'व्हॉट्सअ‍ॅप क्रमांक सेट करणे बाकी आहे')}
      >
        <MessageCircle className="h-4 w-4" />
        <span>{resolvedLabel}</span>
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
      <span>{resolvedLabel}</span>
    </Button>
  );
}

export default WhatsAppButton;
