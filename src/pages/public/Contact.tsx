import { MapPin, MessageCircle, Phone } from 'lucide-react';
import { PageIntro } from '../../components/common/PageIntro';
import { LocationMapSection } from '../../components/common/LocationMapSection';
import { SocialLinks } from '../../components/common/SocialLinks';
import { Reveal } from '../../components/common/Reveal';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { buildTelUrl, buildWhatsAppUrl, isSafeHttpUrl } from '../../utils/formatters';

export default function Contact() {
  const { businessProfile, contactInfo, socialLinks } = useSiteSettings();

  const generalWhatsAppUrl = buildWhatsAppUrl(
    contactInfo.whatsapp_digits,
    `Assalam-o-Alaikum ${businessProfile.business_name}, I would like to inquire about flowers, gifts, or event decoration.`
  );

  const showSecondaryPhone =
    Boolean(contactInfo.secondary_phone) &&
    contactInfo.secondary_phone.replace(/\D/g, '') !==
      contactInfo.primary_phone.replace(/\D/g, '');

  const hasSocialLinks = [
    socialLinks.instagram_url,
    socialLinks.facebook_url,
    socialLinks.tiktok_url,
    socialLinks.youtube_url,
  ].some((url) => isSafeHttpUrl(url));

  return (
    <div>
      <PageIntro
        eyebrow="Visit or Reach Out"
        title={`Contact ${businessProfile.business_name}`}
        description={`Visit our flower shop in ${contactInfo.city} or message us directly on WhatsApp for bouquets, custom gifts, and wedding event bookings across ${contactInfo.service_areas.join(', ')}.`}
      />

      <div className="max-w-6xl mx-auto px-5 sm:px-8 lg:px-10 py-14 sm:py-20 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Reveal delay={0} className="border border-[#DEDAD0] bg-white p-7 space-y-3 flex flex-col">
            <MessageCircle className="w-5 h-5 text-[#174B38] stroke-[1.6]" aria-hidden="true" />
            <h2 className="font-display text-2xl text-[#292B26]">WhatsApp Orders</h2>
            <p className="text-sm text-[#5C5E56] flex-1">
              Primary WhatsApp for fresh bouquets, custom gifts, and wedding decor inquiries.
            </p>
            <div className="space-y-2 pt-1">
              <p className="font-mono text-sm text-[#292B26] tabular-nums">
                {contactInfo.whatsapp_number}
              </p>
              <a
                href={generalWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-4 py-2.5 text-xs font-medium text-[#F7F4EC] bg-[#174B38] hover:bg-[#10382A] transition-colors min-h-[40px]"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Chat on WhatsApp</span>
              </a>
            </div>
          </Reveal>

          <Reveal delay={1} className="border border-[#DEDAD0] bg-white p-7 space-y-3 flex flex-col">
            <Phone className="w-5 h-5 text-[#174B38] stroke-[1.6]" aria-hidden="true" />
            <h2 className="font-display text-2xl text-[#292B26]">Direct Phone</h2>
            <p className="text-sm text-[#5C5E56] flex-1">
              Tap to call our team during daily shop hours.
            </p>
            <div className="space-y-1.5 pt-1">
              <div>
                <span className="block text-[11px] uppercase tracking-[0.08em] text-[#5C5E56]">
                  Primary Phone
                </span>
                <a
                  href={buildTelUrl(contactInfo.primary_phone)}
                  className="inline-block text-sm font-medium text-[#174B38] underline underline-offset-4 decoration-[#B98272] tabular-nums"
                >
                  {contactInfo.primary_phone}
                </a>
              </div>
              {showSecondaryPhone && (
                <div className="pt-1">
                  <span className="block text-[11px] uppercase tracking-[0.08em] text-[#5C5E56]">
                    Secondary Phone
                  </span>
                  <a
                    href={buildTelUrl(contactInfo.secondary_phone)}
                    className="inline-block text-sm font-medium text-[#174B38] underline underline-offset-4 decoration-[#B98272] tabular-nums"
                  >
                    {contactInfo.secondary_phone}
                  </a>
                </div>
              )}
              {contactInfo.email && (
                <p className="text-xs text-[#5C5E56] pt-1">
                  <a href={`mailto:${contactInfo.email}`} className="hover:underline">
                    {contactInfo.email}
                  </a>
                </p>
              )}
            </div>
          </Reveal>

          <Reveal delay={2} className="border border-[#DEDAD0] bg-white p-7 space-y-3 flex flex-col">
            <MapPin className="w-5 h-5 text-[#174B38] stroke-[1.6]" aria-hidden="true" />
            <h2 className="font-display text-2xl text-[#292B26]">Store Location</h2>
            <address className="not-italic text-sm text-[#292B26] leading-relaxed flex-1">
              {businessProfile.business_name}
              <br />
              {contactInfo.address}
            </address>
            <div className="space-y-1 pt-1 text-xs text-[#5C5E56]">
              <p>{businessProfile.business_hours}</p>
              <p>Service Areas: {contactInfo.service_areas.join(', ')}</p>
            </div>
          </Reveal>
        </div>

        {/* Google Maps Embed & Get Directions */}
        <Reveal>
          <LocationMapSection />
        </Reveal>

        {hasSocialLinks && (
          <Reveal className="border border-[#DEDAD0] bg-[#EFECE2]/60 p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-1">
              <p className="text-xs tracking-[0.12em] uppercase text-[#5C5E56]">Social Channels</p>
              <p className="text-sm text-[#292B26]">
                Connect with us on our official social media pages.
              </p>
            </div>
            <SocialLinks variant="light" />
          </Reveal>
        )}
      </div>
    </div>
  );
}
