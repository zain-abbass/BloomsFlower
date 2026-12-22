import { PageIntro } from '../../components/common/PageIntro';
import { Reveal } from '../../components/common/Reveal';
import { SITE_CONFIG } from '../../config/siteConfig';
import { useSiteSettings } from '../../context/SiteSettingsContext';

export default function About() {
  const { businessProfile, contactInfo, aboutText, deliveryInfo } = useSiteSettings();
  const storyText =
    aboutText.story ||
    'Based at Jinnah Chowk, Circular Road in Daska, we combine fresh floral artistry, thoughtful gifting, and full-scale wedding decoration alongside Anwar Sons Events Planner.';

  return (
    <div>
      <PageIntro
        eyebrow="Our Story"
        title={`About ${businessProfile.business_name}`}
        description={storyText}
      />

      <div className="max-w-5xl mx-auto px-5 sm:px-8 lg:px-10 py-14 sm:py-20 space-y-14">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 border-t border-[#DEDAD0] pt-10">
          <Reveal className="space-y-4">
            <h2 className="font-display text-3xl text-[#292B26]">Retail Florist &amp; Gifting</h2>
            <ul className="space-y-2.5 text-sm text-[#5C5E56]">
              {SITE_CONFIG.floristServices.map((service) => (
                <li key={service} className="border-b border-[#DEDAD0]/60 pb-2 text-[#292B26]">
                  {service}
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal delay={1} className="space-y-4">
            <h2 className="font-display text-3xl text-[#292B26]">Wedding &amp; Event Decoration</h2>
            <ul className="space-y-2.5 text-sm text-[#5C5E56]">
              {SITE_CONFIG.eventServices.map((service) => (
                <li key={service} className="border-b border-[#DEDAD0]/60 pb-2 text-[#292B26]">
                  {service}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        <Reveal className="border border-[#DEDAD0] bg-[#EFECE2]/60 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs tracking-[0.12em] uppercase text-[#5C5E56]">Service Areas</p>
            <p className="font-display text-2xl text-[#292B26]">
              {deliveryInfo.cities.join(' · ')}
            </p>
            {deliveryInfo.summary && (
              <p className="text-xs text-[#5C5E56] max-w-md pt-1">{deliveryInfo.summary}</p>
            )}
          </div>
          <p className="text-sm text-[#5C5E56] max-w-sm">{contactInfo.address}</p>
        </Reveal>
      </div>
    </div>
  );
}
