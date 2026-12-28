import { buildInquiryPlainText, type InquiryEmailDetails } from './deawConfig.ts';

const DEFAULT_WHATSAPP_NUMBER = '13133550596';

export function buildVerifiedWhatsAppUrl(
  details: InquiryEmailDetails,
  configuredNumber?: string,
): string {
  const digits = (configuredNumber || DEFAULT_WHATSAPP_NUMBER).replace(/\D/g, '');
  const phone = digits.length >= 8 && digits.length <= 15 ? digits : DEFAULT_WHATSAPP_NUMBER;
  const text = `Hi Dody, I'm reaching out about my verified DEAW Digital inquiry.\n\n${buildInquiryPlainText(details)}`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
