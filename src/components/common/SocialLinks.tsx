import { useSiteSettings } from '../../context/SiteSettingsContext';
import { isSafeHttpUrl } from '../../utils/formatters';

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

function TikTokIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
    </svg>
  );
}

function YouTubeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17" />
      <path d="m10 15 5-3-5-3v6Z" />
    </svg>
  );
}

interface SocialLinksProps {
  variant?: 'footer' | 'light';
}

export function SocialLinks({ variant = 'footer' }: SocialLinksProps) {
  const { socialLinks } = useSiteSettings();

  const platforms = [
    {
      name: 'Instagram',
      ariaLabel: 'Visit Blooms Flower on Instagram',
      url: socialLinks.instagram_url,
      Icon: InstagramIcon,
    },
    {
      name: 'Facebook',
      ariaLabel: 'Visit Blooms Flower on Facebook',
      url: socialLinks.facebook_url,
      Icon: FacebookIcon,
    },
    {
      name: 'TikTok',
      ariaLabel: 'Visit Blooms Flower on TikTok',
      url: socialLinks.tiktok_url,
      Icon: TikTokIcon,
    },
    {
      name: 'YouTube',
      ariaLabel: 'Visit Blooms Flower on YouTube',
      url: socialLinks.youtube_url,
      Icon: YouTubeIcon,
    },
  ].filter((item) => isSafeHttpUrl(item.url));

  if (platforms.length === 0) return null;

  const isFooter = variant === 'footer';

  return (
    <div className="flex flex-wrap items-center gap-3">
      {platforms.map(({ name, ariaLabel, url, Icon }) => (
        <a
          key={name}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={ariaLabel}
          title={name}
          className={`group inline-flex items-center justify-center w-10 h-10 transition-all duration-150 hover:-translate-y-0.5 ${
            isFooter
              ? 'border border-[#DCE6D9]/30 bg-[#10382A]/50 text-[#F7F4EC] hover:border-[#B98272] hover:bg-[#F7F4EC] hover:text-[#174B38]'
              : 'border border-[#DEDAD0] bg-white text-[#174B38] hover:border-[#174B38] hover:bg-[#174B38] hover:text-[#F7F4EC]'
          }`}
        >
          <Icon className="w-[18px] h-[18px]" />
        </a>
      ))}
    </div>
  );
}
