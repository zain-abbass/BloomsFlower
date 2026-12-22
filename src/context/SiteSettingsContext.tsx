import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { SITE_CONFIG } from '../config/siteConfig';
import { fetchPublicSettingsMap } from '../services/settingsService';
import { isSafeHttpUrl } from '../utils/formatters';
import { toWhatsAppDigits } from '../utils/validation';

export interface BusinessProfileSettings {
  business_name: string;
  tagline: string;
  description: string;
  business_hours: string;
  logo_url: string;
}

export interface ContactInfoSettings {
  primary_phone: string;
  secondary_phone: string;
  whatsapp_number: string;
  whatsapp_digits: string;
  email: string;
  address: string;
  city: string;
  service_areas: string[];
}

export interface SocialLinksSettings {
  instagram_url: string;
  facebook_url: string;
  tiktok_url: string;
  youtube_url: string;
}

export interface HeroContentSettings {
  headline: string;
  subheadline: string;
  hero_image: string;
  announcement_text: string;
  trust_indicators: string[];
}

export interface AboutTextSettings {
  story: string;
}

export interface DeliveryInfoSettings {
  summary: string;
  cities: string[];
  default_delivery_charge: number | null;
  city_charges: string;
}

export interface LocationInfoSettings {
  maps_embed_url: string;
  maps_directions_url: string;
}

export interface SeoDefaultsSettings {
  default_title: string;
  default_description: string;
  og_title: string;
  og_description: string;
  og_image: string;
  favicon_url: string;
}

export interface SeoPageMeta {
  title: string;
  description: string;
}

export type SeoPagesMap = Record<
  'home' | 'shop' | 'about' | 'weddingEvents' | 'gallery' | 'contact',
  SeoPageMeta
>;

export interface SiteSettingsState {
  loading: boolean;
  businessProfile: BusinessProfileSettings;
  contactInfo: ContactInfoSettings;
  socialLinks: SocialLinksSettings;
  heroContent: HeroContentSettings;
  aboutText: AboutTextSettings;
  deliveryInfo: DeliveryInfoSettings;
  locationInfo: LocationInfoSettings;
  seoDefaults: SeoDefaultsSettings;
  seoPages: SeoPagesMap;
  rawMap: Record<string, Record<string, unknown>>;
  refreshSettings: () => Promise<void>;
}

/**
 * Strictly allows only HTTPS Google Maps hosts for embedded iframes.
 */
export function isValidGoogleMapsEmbedUrl(raw: string | null | undefined): boolean {
  if (!raw || !raw.trim()) return false;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'maps.google.com' ||
      host === 'google.com' ||
      host === 'www.google.com' ||
      host === 'www.google.com.pk' ||
      host === 'maps.google.com.pk' ||
      host.endsWith('.google.com') ||
      host.endsWith('.google.com.pk')
    );
  } catch {
    return false;
  }
}

function readString(obj: Record<string, unknown> | undefined, key: string, fallback = ''): string {
  const value = obj?.[key];
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : fallback;
}

function readOptionalUrl(obj: Record<string, unknown> | undefined, key: string, fallback = ''): string {
  const value = obj?.[key];
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (!trimmed) return '';
  return isSafeHttpUrl(trimmed) ? trimmed : fallback;
}

function readStringArray(
  obj: Record<string, unknown> | undefined,
  key: string,
  fallback: string[]
): string[] {
  const value = obj?.[key];
  if (!Array.isArray(value)) return fallback;
  const cleaned = value
    .filter((entry): entry is string => typeof entry === 'string')
    .map((entry) => entry.trim())
    .filter(Boolean);
  return cleaned.length > 0 ? cleaned : fallback;
}

const DEFAULT_TRUST_INDICATORS = [
  'Same-Day Flower Delivery in Daska',
  'Hand-Tied Fresh & Imported Blooms',
  'Custom Wedding & Event Styling',
  'Daska · Sialkot · Gujranwala',
];

const DEFAULT_SEO_PAGES: SeoPagesMap = {
  home: {
    title: 'BLOOMS FLOWER — Making Every Moment Bloom | Daska',
    description:
      'Fresh flower bouquets, custom gifts, bridal floral jewelry, and wedding & event decoration in Daska, Sialkot & Gujranwala.',
  },
  shop: {
    title: 'Shop Bouquets & Gifts | BLOOMS FLOWER',
    description:
      'Browse fresh rose bouquets, sunflower & lily arrangements, chocolate boxes, teddy gifts, and bridal jewelry in Daska.',
  },
  about: {
    title: 'About Us | BLOOMS FLOWER Daska',
    description:
      'Learn about BLOOMS FLOWER at Jinnah Chowk, Daska — florist, gifting, and wedding & event styling across Punjab.',
  },
  weddingEvents: {
    title: 'Wedding & Event Decoration | BLOOMS FLOWER',
    description:
      'Nikah stages, Mehndi & Mayon setups, Barat & Walima decor, open marquees, outdoor lighting, and bridal car decoration.',
  },
  gallery: {
    title: 'Event Gallery | BLOOMS FLOWER',
    description:
      'Explore wedding stage setups, fresh floral installations, and custom gifting moments from Daska, Sialkot & Gujranwala.',
  },
  contact: {
    title: 'Contact & Visit Us | BLOOMS FLOWER Daska',
    description:
      'Visit BLOOMS FLOWER at Jinnah Chowk, Circular Road, Daska or contact us on WhatsApp for bouquets and event bookings.',
  },
};

function buildStateFromMap(rawMap: Record<string, Record<string, unknown>>): Omit<
  SiteSettingsState,
  'loading' | 'refreshSettings'
> {
  const business = rawMap.business_profile;
  const contact = rawMap.contact_info;
  const social = rawMap.social_links;
  const hero = rawMap.hero_content;
  const about = rawMap.about_text;
  const delivery = rawMap.delivery_info;
  const location = rawMap.location_info;
  const seoDef = rawMap.seo_defaults;
  const seoPg = rawMap.seo_pages;

  const businessName = readString(business, 'business_name', SITE_CONFIG.businessName);
  const resolvedAddress = readString(contact, 'address', SITE_CONFIG.address);
  const isDefaultAddress = resolvedAddress === SITE_CONFIG.address;
  const encodedQuery = encodeURIComponent(`${businessName}, ${resolvedAddress}`);
  const derivedEmbedUrl = isDefaultAddress
    ? SITE_CONFIG.googleMapsEmbedUrl
    : `https://maps.google.com/maps?q=${encodedQuery}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
  const derivedDirectionsUrl = isDefaultAddress
    ? SITE_CONFIG.googleMapsDirectionsUrl
    : `https://www.google.com/maps/dir/?api=1&destination=${encodedQuery}`;

  const waRaw = readString(contact, 'whatsapp_number', SITE_CONFIG.primaryWhatsApp);
  const customEmbed = readString(location, 'maps_embed_url', '');
  const rawMapsEmbed = customEmbed || derivedEmbedUrl;
  const safeMapsEmbed = isValidGoogleMapsEmbedUrl(rawMapsEmbed)
    ? rawMapsEmbed
    : derivedEmbedUrl;

  const rawDefaultCharge = delivery?.default_delivery_charge;
  const defaultCharge =
    typeof rawDefaultCharge === 'number' && Number.isFinite(rawDefaultCharge) && rawDefaultCharge >= 0
      ? rawDefaultCharge
      : null;

  function readPageMeta(key: keyof SeoPagesMap): SeoPageMeta {
    const entry = seoPg?.[key];
    if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
      const rec = entry as Record<string, unknown>;
      return {
        title: readString(rec, 'title', DEFAULT_SEO_PAGES[key].title),
        description: readString(rec, 'description', DEFAULT_SEO_PAGES[key].description),
      };
    }
    return DEFAULT_SEO_PAGES[key];
  }

  return {
    rawMap,
    businessProfile: {
      business_name: readString(business, 'business_name', SITE_CONFIG.businessName),
      tagline: readString(business, 'tagline', SITE_CONFIG.tagline),
      description: readString(
        business,
        'description',
        'Florist, custom gifting, bridal floral jewelry, and wedding & event decoration in Daska, Punjab.'
      ),
      business_hours: readString(business, 'business_hours', SITE_CONFIG.businessHours),
      logo_url: readOptionalUrl(business, 'logo_url', ''),
    },
    contactInfo: {
      primary_phone: readString(contact, 'primary_phone', SITE_CONFIG.primaryWhatsApp),
      secondary_phone: readString(contact, 'secondary_phone', SITE_CONFIG.secondaryPhone),
      whatsapp_number: waRaw,
      whatsapp_digits: toWhatsAppDigits(waRaw, SITE_CONFIG.primaryWhatsAppDigits),
      email: readString(contact, 'email', ''),
      address: readString(contact, 'address', SITE_CONFIG.address),
      city: readString(contact, 'city', SITE_CONFIG.city),
      service_areas: readStringArray(contact, 'service_areas', [...SITE_CONFIG.serviceAreas]),
    },
    socialLinks: {
      instagram_url: readOptionalUrl(social, 'instagram_url', SITE_CONFIG.instagramUrl),
      facebook_url: readOptionalUrl(social, 'facebook_url', SITE_CONFIG.facebookUrl),
      tiktok_url: readOptionalUrl(social, 'tiktok_url', SITE_CONFIG.tiktokUrl),
      youtube_url: readOptionalUrl(social, 'youtube_url', SITE_CONFIG.youtubeUrl),
    },
    heroContent: {
      headline: readString(hero, 'headline', 'Making Every Moment Bloom.'),
      subheadline: readString(
        hero,
        'subheadline',
        'Hand-tied fresh bouquets, thoughtful gift hampers, bridal floral jewelry, and unforgettable wedding & event styling across Daska, Sialkot & Gujranwala.'
      ),
      hero_image: readOptionalUrl(hero, 'hero_image', ''),
      announcement_text: typeof hero?.announcement_text === 'string' ? hero.announcement_text.trim() : '',
      trust_indicators: readStringArray(hero, 'trust_indicators', DEFAULT_TRUST_INDICATORS),
    },
    aboutText: {
      story: readString(about, 'story', ''),
    },
    deliveryInfo: {
      summary: readString(
        delivery,
        'summary',
        'Delivering fresh bouquets, gifts, and event decor across Daska, Sialkot, and Gujranwala.'
      ),
      cities: readStringArray(delivery, 'cities', [...SITE_CONFIG.serviceAreas]),
      default_delivery_charge: defaultCharge,
      city_charges: typeof delivery?.city_charges === 'string' ? delivery.city_charges.trim() : '',
    },
    locationInfo: {
      maps_embed_url: safeMapsEmbed,
      maps_directions_url: readOptionalUrl(
        location,
        'maps_directions_url',
        derivedDirectionsUrl
      ),
    },
    seoDefaults: {
      default_title: readString(
        seoDef,
        'default_title',
        'BLOOMS FLOWER — Making Every Moment Bloom | Daska'
      ),
      default_description: readString(
        seoDef,
        'default_description',
        DEFAULT_SEO_PAGES.home.description
      ),
      og_title: readString(seoDef, 'og_title', 'BLOOMS FLOWER — Making Every Moment Bloom'),
      og_description: readString(seoDef, 'og_description', DEFAULT_SEO_PAGES.home.description),
      og_image: readOptionalUrl(seoDef, 'og_image', ''),
      favicon_url: readOptionalUrl(seoDef, 'favicon_url', ''),
    },
    seoPages: {
      home: readPageMeta('home'),
      shop: readPageMeta('shop'),
      about: readPageMeta('about'),
      weddingEvents: readPageMeta('weddingEvents'),
      gallery: readPageMeta('gallery'),
      contact: readPageMeta('contact'),
    },
  };
}

const DEFAULT_STATE = buildStateFromMap({});

const SiteSettingsContext = createContext<SiteSettingsState>({
  ...DEFAULT_STATE,
  loading: false,
  refreshSettings: async () => {},
});

export function SiteSettingsProvider({ children }: { children: ReactNode }) {
  const [rawMap, setRawMap] = useState<Record<string, Record<string, unknown>>>({});
  const [loading, setLoading] = useState(true);

  const refreshSettings = useCallback(async () => {
    const res = await fetchPublicSettingsMap();
    if (!res.error && res.data) {
      setRawMap(res.data);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void refreshSettings();
  }, [refreshSettings]);

  const value = useMemo<SiteSettingsState>(
    () => ({
      ...buildStateFromMap(rawMap),
      loading,
      refreshSettings,
    }),
    [rawMap, loading, refreshSettings]
  );

  return <SiteSettingsContext.Provider value={value}>{children}</SiteSettingsContext.Provider>;
}

export function useSiteSettings(): SiteSettingsState {
  return useContext(SiteSettingsContext);
}
