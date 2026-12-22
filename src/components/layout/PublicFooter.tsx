import { Link } from 'react-router-dom';
import { PUBLIC_ROUTES } from '../../config/siteConfig';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { buildTelUrl, buildWhatsAppUrl } from '../../utils/formatters';
import { SocialLinks } from '../common/SocialLinks';
import { Reveal } from '../common/Reveal';

export function PublicFooter() {
  const year = new Date().getFullYear();
  const { businessProfile, contactInfo, socialLinks } = useSiteSettings();

  return (
    <footer className="bg-[#174B38] text-[#F7F4EC] border-t border-[#10382A]">
      <Reveal variant="up" className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-12">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <p className="font-display text-2xl sm:text-3xl tracking-[0.06em] font-medium text-[#F7F4EC]">
              {businessProfile.business_name}
            </p>
            <p className="text-sm text-[#DCE6D9] leading-relaxed max-w-sm">
              {businessProfile.tagline} Fresh floral artistry, luxury gifting, and timeless wedding
              decoration delivered across {contactInfo.service_areas.join(', ')}.
            </p>
            <p className="text-xs text-[#DCE6D9]/80 pt-1">{contactInfo.address}</p>
            <div className="pt-2 space-y-2.5">
              <p className="text-xs tracking-[0.14em] uppercase text-[#DCE6D9]/80 font-medium">
                Follow Us
              </p>
              <SocialLinks variant="footer" />
            </div>
          </div>

          {/* Navigation */}
          <div className="md:col-span-3 space-y-3">
            <p className="text-xs tracking-[0.14em] uppercase text-[#DCE6D9]/80 font-medium">
              Explore
            </p>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to={PUBLIC_ROUTES.home} className="text-[#F7F4EC]/90 hover:text-white transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to={PUBLIC_ROUTES.shop} className="text-[#F7F4EC]/90 hover:text-white transition-colors">
                  Shop
                </Link>
              </li>
              <li>
                <Link to={PUBLIC_ROUTES.weddingEvents} className="text-[#F7F4EC]/90 hover:text-white transition-colors">
                  Wedding &amp; Events
                </Link>
              </li>
              <li>
                <Link to={PUBLIC_ROUTES.gallery} className="text-[#F7F4EC]/90 hover:text-white transition-colors">
                  Gallery
                </Link>
              </li>
              <li>
                <Link to={PUBLIC_ROUTES.about} className="text-[#F7F4EC]/90 hover:text-white transition-colors">
                  About
                </Link>
              </li>
              <li>
                <Link to={PUBLIC_ROUTES.contact} className="text-[#F7F4EC]/90 hover:text-white transition-colors">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div className="md:col-span-4 space-y-3">
            <p className="text-xs tracking-[0.14em] uppercase text-[#DCE6D9]/80 font-medium">
              Direct Contact
            </p>
            <ul className="space-y-2.5 text-sm text-[#F7F4EC]/90">
              <li>
                WhatsApp:{' '}
                <a
                  href={buildWhatsAppUrl(contactInfo.whatsapp_digits)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-white underline underline-offset-4 decoration-[#B98272] tabular-nums"
                >
                  {contactInfo.whatsapp_number}
                </a>
              </li>
              {contactInfo.secondary_phone && (
                <li>
                  Phone:{' '}
                  <a
                    href={buildTelUrl(contactInfo.secondary_phone)}
                    className="hover:text-white tabular-nums"
                  >
                    {contactInfo.secondary_phone}
                  </a>
                </li>
              )}
              {contactInfo.email && (
                <li>
                  Email:{' '}
                  <a href={`mailto:${contactInfo.email}`} className="hover:text-white">
                    {contactInfo.email}
                  </a>
                </li>
              )}
              {socialLinks.instagram_url && (
                <li>
                  Instagram:{' '}
                  <a
                    href={socialLinks.instagram_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white"
                  >
                    Blooms Flower | Daska
                  </a>
                </li>
              )}
              {socialLinks.facebook_url && (
                <li>
                  Facebook:{' '}
                  <a
                    href={socialLinks.facebook_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-white"
                  >
                    Blooms Flower | Daska
                  </a>
                </li>
              )}
              <li className="text-xs text-[#DCE6D9]/75 pt-1">{businessProfile.business_hours}</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#F7F4EC]/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#DCE6D9]/75">
          <p>
            © {year} {businessProfile.business_name}. All rights reserved.
          </p>
          <span>{contactInfo.service_areas.join(' · ')}</span>
        </div>
      </Reveal>
    </footer>
  );
}
