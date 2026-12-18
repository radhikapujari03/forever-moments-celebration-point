import { MessageCircle } from 'lucide-react';
import { BUSINESS_CONFIG } from '../data/businessConfig';
import { Button } from './Button';

/**
 * Opens WhatsApp when a business WhatsApp number is configured,
 * or triggers onFallbackAction / navigates to /contact when pending.
 */
export function WhatsAppButton({
  label = 'Book Now',
  message = `Hello ${BUSINESS_CONFIG.name}, I would like to inquire about booking a celebration.`,
  variant = 'primary',
  size = 'md',
  className = '',
  onFallbackAction,
}) {
  const sanitizedNumber = (BUSINESS_CONFIG.contact.whatsappNumber || '').replace(/[^\d]/g, '');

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

  const whatsappUrl = `https://wa.me/${sanitizedNumber}?text=${encodeURIComponent(message)}`;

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
