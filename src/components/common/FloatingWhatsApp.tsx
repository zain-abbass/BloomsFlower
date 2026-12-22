import { MessageCircle } from 'lucide-react';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { buildWhatsAppUrl } from '../../utils/formatters';

export function FloatingWhatsApp() {
  const { contactInfo, businessProfile } = useSiteSettings();
  const href = buildWhatsAppUrl(
    contactInfo.whatsapp_digits,
    `Assalam-o-Alaikum, I would like to inquire about flowers or gifts from ${businessProfile.business_name}.`
  );

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Chat on WhatsApp (${contactInfo.whatsapp_number})`}
      title="Chat on WhatsApp"
      className="fixed bottom-5 right-5 z-40 inline-flex items-center justify-center gap-2 h-12 w-12 sm:w-auto sm:px-4 rounded-full bg-[#174B38] text-[#F7F4EC] border border-[#DCE6D9]/40 shadow-[0_8px_22px_-8px_rgba(16,56,42,0.5)] hover:bg-[#10382A] [@media(hover:hover)]:hover:-translate-y-0.5 [@media(hover:hover)]:hover:shadow-[0_12px_26px_-8px_rgba(16,56,42,0.6)] active:scale-[0.97] transition-[background-color,transform,box-shadow] duration-200 bf-fab-in"
    >
      <MessageCircle className="w-5 h-5 stroke-[1.8] shrink-0" aria-hidden="true" />
      <span className="hidden sm:inline text-xs font-medium whitespace-nowrap">WhatsApp</span>
    </a>
  );
}
