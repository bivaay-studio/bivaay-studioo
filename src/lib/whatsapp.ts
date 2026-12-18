import { useSettings } from './live';

/** "919876543210" -> "+91 98765 43210". */
export const formatPhone = (digits: string) =>
  /^91\d{10}$/.test(digits) ? `+91 ${digits.slice(2, 7)} ${digits.slice(7)}` : `+${digits}`;

export const whatsAppUrl = (number: string, text?: string) =>
  number ? `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ''}` : '';

/**
 * The studio's WhatsApp number comes only from Admin > Settings.
 * Until the admin sets it, `enabled` is false and WhatsApp buttons stay hidden.
 */
export function useWhatsApp() {
  const { whatsapp } = useSettings();
  return {
    enabled: Boolean(whatsapp),
    display: whatsapp ? formatPhone(whatsapp) : '',
    url: (text?: string) => whatsAppUrl(whatsapp, text),
  };
}
