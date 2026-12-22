import { useEffect, useState, type FormEvent } from 'react';
import { Check, Loader2, Save } from 'lucide-react';
import { fetchPublicSettingsMap, upsertSiteSetting } from '../../services/settingsService';
import {
  isValidGoogleMapsEmbedUrl,
  useSiteSettings,
} from '../../context/SiteSettingsContext';
import { SITE_CONFIG } from '../../config/siteConfig';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';
import { ImageUploader } from '../../components/admin/ImageUploader';
import { isSafeHttpUrl } from '../../utils/formatters';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

export default function WebsiteSettings() {
  useDocumentTitle('Website Settings · Admin');
  const { refreshSettings } = useSiteSettings();

  const [loading, setLoading] = useState(true);
  const [unconfigured, setUnconfigured] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [savingSection, setSavingSection] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Business Profile
  const [businessName, setBusinessName] = useState<string>(SITE_CONFIG.businessName);
  const [tagline, setTagline] = useState<string>(SITE_CONFIG.tagline);
  const [businessDescription, setBusinessDescription] = useState(
    'Florist, custom gifting, bridal floral jewelry, and wedding & event decoration in Daska, Punjab.'
  );
  const [businessHours, setBusinessHours] = useState<string>(SITE_CONFIG.businessHours);
  const [logoUrl, setLogoUrl] = useState('');

  // Contact & Service Areas
  const [primaryPhone, setPrimaryPhone] = useState<string>(SITE_CONFIG.primaryWhatsApp);
  const [secondaryPhone, setSecondaryPhone] = useState<string>(SITE_CONFIG.secondaryPhone);
  const [whatsappNumber, setWhatsappNumber] = useState<string>(SITE_CONFIG.primaryWhatsApp);
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState<string>(SITE_CONFIG.address);
  const [city, setCity] = useState<string>(SITE_CONFIG.city);
  const [serviceAreasText, setServiceAreasText] = useState(SITE_CONFIG.serviceAreas.join(', '));

  // Social Media
  const [instagramUrl, setInstagramUrl] = useState<string>(SITE_CONFIG.instagramUrl);
  const [facebookUrl, setFacebookUrl] = useState<string>(SITE_CONFIG.facebookUrl);
  const [tiktokUrl, setTiktokUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');

  // Hero & Trust Indicators
  const [heroHeadline, setHeroHeadline] = useState('Making Every Moment Bloom.');
  const [heroSubheadline, setHeroSubheadline] = useState(
    'Hand-tied fresh bouquets, thoughtful gift hampers, bridal floral jewelry, and unforgettable wedding & event styling across Daska, Sialkot & Gujranwala.'
  );
  const [heroImage, setHeroImage] = useState('');
  const [announcementText, setAnnouncementText] = useState('');
  const [trustIndicatorsText, setTrustIndicatorsText] = useState(
    [
      'Same-Day Flower Delivery in Daska',
      'Hand-Tied Fresh & Imported Blooms',
      'Custom Wedding & Event Styling',
      'Daska · Sialkot · Gujranwala',
    ].join('\n')
  );

  // About & Delivery
  const [aboutStory, setAboutStory] = useState('');
  const [deliverySummary, setDeliverySummary] = useState(
    'Delivering fresh bouquets, gifts, and event decor across Daska, Sialkot, and Gujranwala.'
  );
  const [deliveryCitiesText, setDeliveryCitiesText] = useState(SITE_CONFIG.serviceAreas.join(', '));
  const [defaultDeliveryCharge, setDefaultDeliveryCharge] = useState('');
  const [cityChargesText, setCityChargesText] = useState('');

  // Google Maps
  const [mapsEmbedUrl, setMapsEmbedUrl] = useState<string>(SITE_CONFIG.googleMapsEmbedUrl);
  const [mapsDirectionsUrl, setMapsDirectionsUrl] = useState<string>(
    SITE_CONFIG.googleMapsDirectionsUrl
  );

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setLoadError(null);
      const res = await fetchPublicSettingsMap();
      if (!active) return;

      if (res.unconfigured) {
        setUnconfigured(true);
      } else if (res.error) {
        setLoadError(res.error);
      } else {
        const map = res.data ?? {};
        const b = map.business_profile ?? {};
        if (typeof b.business_name === 'string') setBusinessName(b.business_name);
        if (typeof b.tagline === 'string') setTagline(b.tagline);
        if (typeof b.description === 'string') setBusinessDescription(b.description);
        if (typeof b.business_hours === 'string') setBusinessHours(b.business_hours);
        if (typeof b.logo_url === 'string') setLogoUrl(b.logo_url);

        const c = map.contact_info ?? {};
        if (typeof c.primary_phone === 'string') setPrimaryPhone(c.primary_phone);
        if (typeof c.secondary_phone === 'string') setSecondaryPhone(c.secondary_phone);
        if (typeof c.whatsapp_number === 'string') setWhatsappNumber(c.whatsapp_number);
        if (typeof c.email === 'string') setEmail(c.email);
        if (typeof c.address === 'string') setAddress(c.address);
        if (typeof c.city === 'string') setCity(c.city);
        if (Array.isArray(c.service_areas)) setServiceAreasText(c.service_areas.join(', '));

        const s = map.social_links ?? {};
        if (typeof s.instagram_url === 'string') setInstagramUrl(s.instagram_url);
        if (typeof s.facebook_url === 'string') setFacebookUrl(s.facebook_url);
        if (typeof s.tiktok_url === 'string') setTiktokUrl(s.tiktok_url);
        if (typeof s.youtube_url === 'string') setYoutubeUrl(s.youtube_url);

        const h = map.hero_content ?? {};
        if (typeof h.headline === 'string') setHeroHeadline(h.headline);
        if (typeof h.subheadline === 'string') setHeroSubheadline(h.subheadline);
        if (typeof h.hero_image === 'string') setHeroImage(h.hero_image);
        if (typeof h.announcement_text === 'string') setAnnouncementText(h.announcement_text);
        if (Array.isArray(h.trust_indicators)) {
          setTrustIndicatorsText(h.trust_indicators.join('\n'));
        }

        const a = map.about_text ?? {};
        if (typeof a.story === 'string') setAboutStory(a.story);

        const d = map.delivery_info ?? {};
        if (typeof d.summary === 'string') setDeliverySummary(d.summary);
        if (Array.isArray(d.cities)) setDeliveryCitiesText(d.cities.join(', '));
        if (typeof d.default_delivery_charge === 'number') {
          setDefaultDeliveryCharge(String(d.default_delivery_charge));
        }
        if (typeof d.city_charges === 'string') setCityChargesText(d.city_charges);

        const loc = map.location_info ?? {};
        if (typeof loc.maps_embed_url === 'string') setMapsEmbedUrl(loc.maps_embed_url);
        if (typeof loc.maps_directions_url === 'string') {
          setMapsDirectionsUrl(loc.maps_directions_url);
        }
      }
      setLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  function showSaved(message: string) {
    setSaveError(null);
    setNotice(message);
    window.setTimeout(() => {
      setNotice((prev) => (prev === message ? null : prev));
    }, 3500);
  }

  async function saveGroup(
    sectionId: string,
    key: string,
    group: 'general' | 'contact' | 'social' | 'hero' | 'about' | 'delivery',
    value: Record<string, unknown>,
    successMessage: string
  ) {
    setSavingSection(sectionId);
    setSaveError(null);
    const res = await upsertSiteSetting(key, group, value, true);
    setSavingSection(null);
    if (res.error) {
      setSaveError(res.error);
      return;
    }
    await refreshSettings();
    showSaved(successMessage);
  }

  function validateOptionalUrl(label: string, url: string): boolean {
    const trimmed = url.trim();
    if (!trimmed) return true;
    if (!isSafeHttpUrl(trimmed)) {
      setSaveError(`${label} must start with https:// or http://.`);
      return false;
    }
    return true;
  }

  async function handleSaveBusiness(e: FormEvent) {
    e.preventDefault();
    if (!validateOptionalUrl('Logo URL', logoUrl)) return;
    await saveGroup(
      'business',
      'business_profile',
      'general',
      {
        business_name: businessName.trim(),
        tagline: tagline.trim(),
        description: businessDescription.trim(),
        business_hours: businessHours.trim(),
        logo_url: logoUrl.trim(),
      },
      'Business profile saved and synced to the public website.'
    );
  }

  async function handleSaveContact(e: FormEvent) {
    e.preventDefault();
    const serviceAreas = serviceAreasText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    await saveGroup(
      'contact',
      'contact_info',
      'contact',
      {
        primary_phone: primaryPhone.trim(),
        secondary_phone: secondaryPhone.trim(),
        whatsapp_number: whatsappNumber.trim(),
        email: email.trim(),
        address: address.trim(),
        city: city.trim(),
        service_areas: serviceAreas,
      },
      'Contact details saved and synced across the website.'
    );
  }

  async function handleSaveSocial(e: FormEvent) {
    e.preventDefault();
    if (!validateOptionalUrl('Instagram URL', instagramUrl)) return;
    if (!validateOptionalUrl('Facebook URL', facebookUrl)) return;
    if (!validateOptionalUrl('TikTok URL', tiktokUrl)) return;
    if (!validateOptionalUrl('YouTube URL', youtubeUrl)) return;
    await saveGroup(
      'social',
      'social_links',
      'social',
      {
        instagram_url: instagramUrl.trim(),
        facebook_url: facebookUrl.trim(),
        tiktok_url: tiktokUrl.trim(),
        youtube_url: youtubeUrl.trim(),
      },
      'Social media links saved. Blank channels remain hidden on the site.'
    );
  }

  async function handleSaveHero(e: FormEvent) {
    e.preventDefault();
    if (!validateOptionalUrl('Hero Image URL', heroImage)) return;
    const trustIndicators = trustIndicatorsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    await saveGroup(
      'hero',
      'hero_content',
      'hero',
      {
        headline: heroHeadline.trim(),
        subheadline: heroSubheadline.trim(),
        hero_image: heroImage.trim(),
        announcement_text: announcementText.trim(),
        trust_indicators: trustIndicators,
      },
      'Homepage hero content updated.'
    );
  }

  async function handleSaveAbout(e: FormEvent) {
    e.preventDefault();
    await saveGroup(
      'about',
      'about_text',
      'about',
      { story: aboutStory.trim() },
      'About page story updated.'
    );
  }

  async function handleSaveDelivery(e: FormEvent) {
    e.preventDefault();
    const cities = deliveryCitiesText
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);
    const parsedCharge =
      defaultDeliveryCharge.trim() === '' ? null : Number(defaultDeliveryCharge);
    if (parsedCharge !== null && (!Number.isFinite(parsedCharge) || parsedCharge < 0)) {
      setSaveError('Default delivery charge must be a non-negative number or left blank.');
      return;
    }
    await saveGroup(
      'delivery',
      'delivery_info',
      'delivery',
      {
        summary: deliverySummary.trim(),
        cities,
        default_delivery_charge: parsedCharge,
        city_charges: cityChargesText.trim(),
      },
      'Delivery information saved.'
    );
  }

  async function handleSaveMaps(e: FormEvent) {
    e.preventDefault();
    const trimmedEmbed = mapsEmbedUrl.trim();
    if (trimmedEmbed && !isValidGoogleMapsEmbedUrl(trimmedEmbed)) {
      setSaveError(
        'Google Maps embed URL must be an HTTPS link from Google Maps (e.g., https://www.google.com/maps/embed?... or https://maps.google.com/...).'
      );
      return;
    }
    if (!validateOptionalUrl('Get Directions URL', mapsDirectionsUrl)) return;
    await saveGroup(
      'maps',
      'location_info',
      'contact',
      {
        maps_embed_url: trimmedEmbed,
        maps_directions_url: mapsDirectionsUrl.trim(),
      },
      'Google Maps location settings updated.'
    );
  }

  return (
    <div className="max-w-4xl space-y-8">
      <div className="border-b border-[#DEDAD0] pb-6">
        <p className="text-xs tracking-[0.12em] uppercase text-[#174B38] font-medium mb-2">
          Storefront Content
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#292B26]">
          Website Settings
        </h1>
        <p className="mt-2 text-sm text-[#5C5E56] leading-relaxed max-w-2xl">
          Update business details, WhatsApp contact numbers, social profiles, homepage hero copy,
          delivery notes, and Google Maps links. Changes reflect live across the public website.
        </p>
      </div>

      {unconfigured && (
        <SupabaseNotice
          title="Supabase Connection Required"
          message="Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to edit website settings."
        />
      )}
      {loadError && <SupabaseNotice title="Unable to Load Settings" message={loadError} variant="error" />}
      {saveError && <SupabaseNotice title="Validation or Save Error" message={saveError} variant="error" />}

      {notice && (
        <div
          role="status"
          className="flex items-center gap-2 border border-[#174B38]/30 bg-[#DCE6D9]/60 px-4 py-3 text-sm text-[#174B38]"
        >
          <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-[#DEDAD0] p-10 flex items-center justify-center gap-2 text-sm text-[#5C5E56]">
          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          <span>Loading settings…</span>
        </div>
      ) : (
        !unconfigured &&
        !loadError && (
          <div className="space-y-6">
            {/* 1. Business Profile */}
            <form
              onSubmit={handleSaveBusiness}
              className="border border-[#DEDAD0] bg-white p-6 space-y-5"
            >
              <div className="border-b border-[#DEDAD0] pb-3">
                <h2 className="font-display text-2xl text-[#292B26]">Business Profile</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">Business Name</label>
                  <input
                    type="text"
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">Tagline</label>
                  <input
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="block text-xs font-medium text-[#292B26]">
                    Business Hours
                  </label>
                  <input
                    type="text"
                    value={businessHours}
                    onChange={(e) => setBusinessHours(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="block text-xs font-medium text-[#292B26]">
                    Short Business Description
                  </label>
                  <textarea
                    rows={2}
                    value={businessDescription}
                    onChange={(e) => setBusinessDescription(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
              </div>
              <ImageUploader
                label="Brand Logo (optional)"
                bucket="site-assets"
                folder="branding"
                values={logoUrl ? [logoUrl] : []}
                onChange={(urls) => setLogoUrl(urls[0] ?? '')}
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingSection === 'business'}
                  className="inline-flex items-center gap-2 h-10 px-5 text-xs font-medium bg-[#174B38] text-[#F7F4EC] hover:bg-[#10382A] disabled:opacity-50"
                >
                  {savingSection === 'business' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>Save Business Profile</span>
                </button>
              </div>
            </form>

            {/* 2. Contact Information */}
            <form
              onSubmit={handleSaveContact}
              className="border border-[#DEDAD0] bg-white p-6 space-y-5"
            >
              <div className="border-b border-[#DEDAD0] pb-3">
                <h2 className="font-display text-2xl text-[#292B26]">Contact Information</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">Primary Phone</label>
                  <input
                    type="text"
                    value={primaryPhone}
                    onChange={(e) => setPrimaryPhone(e.target.value)}
                    className="w-full h-10 px-3 text-sm font-mono bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">
                    Secondary Phone
                  </label>
                  <input
                    type="text"
                    value={secondaryPhone}
                    onChange={(e) => setSecondaryPhone(e.target.value)}
                    className="w-full h-10 px-3 text-sm font-mono bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">
                    WhatsApp Number
                  </label>
                  <input
                    type="text"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    className="w-full h-10 px-3 text-sm font-mono bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">
                    Email (optional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="hello@example.com"
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="block text-xs font-medium text-[#292B26]">Shop Address</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">Primary City</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">
                    Service Areas (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={serviceAreasText}
                    onChange={(e) => setServiceAreasText(e.target.value)}
                    placeholder="Daska, Sialkot, Gujranwala"
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingSection === 'contact'}
                  className="inline-flex items-center gap-2 h-10 px-5 text-xs font-medium bg-[#174B38] text-[#F7F4EC] hover:bg-[#10382A] disabled:opacity-50"
                >
                  {savingSection === 'contact' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>Save Contact Info</span>
                </button>
              </div>
            </form>

            {/* 3. Social Media */}
            <form
              onSubmit={handleSaveSocial}
              className="border border-[#DEDAD0] bg-white p-6 space-y-5"
            >
              <div className="border-b border-[#DEDAD0] pb-3">
                <h2 className="font-display text-2xl text-[#292B26]">Social Media Links</h2>
                <p className="text-xs text-[#5C5E56] mt-0.5">
                  Only configured channels appear publicly. Leave unused platforms blank.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">Instagram URL</label>
                  <input
                    type="url"
                    value={instagramUrl}
                    onChange={(e) => setInstagramUrl(e.target.value)}
                    placeholder="https://www.instagram.com/..."
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">Facebook URL</label>
                  <input
                    type="url"
                    value={facebookUrl}
                    onChange={(e) => setFacebookUrl(e.target.value)}
                    placeholder="https://www.facebook.com/..."
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">
                    TikTok URL (optional)
                  </label>
                  <input
                    type="url"
                    value={tiktokUrl}
                    onChange={(e) => setTiktokUrl(e.target.value)}
                    placeholder="https://www.tiktok.com/@..."
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">
                    YouTube URL (optional)
                  </label>
                  <input
                    type="url"
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder="https://www.youtube.com/@..."
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingSection === 'social'}
                  className="inline-flex items-center gap-2 h-10 px-5 text-xs font-medium bg-[#174B38] text-[#F7F4EC] hover:bg-[#10382A] disabled:opacity-50"
                >
                  {savingSection === 'social' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>Save Social Links</span>
                </button>
              </div>
            </form>

            {/* 4. Hero & Announcement */}
            <form
              onSubmit={handleSaveHero}
              className="border border-[#DEDAD0] bg-white p-6 space-y-5"
            >
              <div className="border-b border-[#DEDAD0] pb-3">
                <h2 className="font-display text-2xl text-[#292B26]">Homepage Hero &amp; Banner</h2>
              </div>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">
                    Hero Headline
                  </label>
                  <input
                    type="text"
                    value={heroHeadline}
                    onChange={(e) => setHeroHeadline(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">
                    Hero Subheadline
                  </label>
                  <textarea
                    rows={3}
                    value={heroSubheadline}
                    onChange={(e) => setHeroSubheadline(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">
                    Top Announcement Bar Text (leave blank to hide)
                  </label>
                  <input
                    type="text"
                    value={announcementText}
                    onChange={(e) => setAnnouncementText(e.target.value)}
                    placeholder="e.g., Same-day bouquet delivery across Daska — order before 7 PM."
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">
                    Trust Indicators (one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={trustIndicatorsText}
                    onChange={(e) => setTrustIndicatorsText(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
                <ImageUploader
                  label="Custom Hero Image (optional — falls back to default editorial floral image)"
                  bucket="site-assets"
                  folder="hero"
                  values={heroImage ? [heroImage] : []}
                  onChange={(urls) => setHeroImage(urls[0] ?? '')}
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingSection === 'hero'}
                  className="inline-flex items-center gap-2 h-10 px-5 text-xs font-medium bg-[#174B38] text-[#F7F4EC] hover:bg-[#10382A] disabled:opacity-50"
                >
                  {savingSection === 'hero' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>Save Hero Content</span>
                </button>
              </div>
            </form>

            {/* 5. About Story */}
            <form
              onSubmit={handleSaveAbout}
              className="border border-[#DEDAD0] bg-white p-6 space-y-4"
            >
              <div className="border-b border-[#DEDAD0] pb-3">
                <h2 className="font-display text-2xl text-[#292B26]">About Us Story</h2>
              </div>
              <textarea
                rows={5}
                value={aboutStory}
                onChange={(e) => setAboutStory(e.target.value)}
                placeholder="Share the story of BLOOMS FLOWER in Daska, Punjab (leave blank to use the default story)…"
                className="w-full px-3 py-2.5 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingSection === 'about'}
                  className="inline-flex items-center gap-2 h-10 px-5 text-xs font-medium bg-[#174B38] text-[#F7F4EC] hover:bg-[#10382A] disabled:opacity-50"
                >
                  {savingSection === 'about' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>Save About Story</span>
                </button>
              </div>
            </form>

            {/* 6. Delivery Info */}
            <form
              onSubmit={handleSaveDelivery}
              className="border border-[#DEDAD0] bg-white p-6 space-y-4"
            >
              <div className="border-b border-[#DEDAD0] pb-3">
                <h2 className="font-display text-2xl text-[#292B26]">Delivery Information</h2>
              </div>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">
                    Delivery Summary
                  </label>
                  <textarea
                    rows={2}
                    value={deliverySummary}
                    onChange={(e) => setDeliverySummary(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#292B26]">
                      Delivery Cities (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={deliveryCitiesText}
                      onChange={(e) => setDeliveryCitiesText(e.target.value)}
                      className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#292B26]">
                      Default Delivery Charge (PKR, optional)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="1"
                      value={defaultDeliveryCharge}
                      onChange={(e) => setDefaultDeliveryCharge(e.target.value)}
                      placeholder="Leave blank if confirmed via WhatsApp"
                      className="w-full h-10 px-3 text-sm font-mono bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">
                    City-Wise Delivery Notes (optional)
                  </label>
                  <textarea
                    rows={2}
                    value={cityChargesText}
                    onChange={(e) => setCityChargesText(e.target.value)}
                    placeholder="e.g., Daska: Same-day delivery · Sialkot & Gujranwala: Scheduled dispatch"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingSection === 'delivery'}
                  className="inline-flex items-center gap-2 h-10 px-5 text-xs font-medium bg-[#174B38] text-[#F7F4EC] hover:bg-[#10382A] disabled:opacity-50"
                >
                  {savingSection === 'delivery' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>Save Delivery Info</span>
                </button>
              </div>
            </form>

            {/* 7. Google Maps */}
            <form
              onSubmit={handleSaveMaps}
              className="border border-[#DEDAD0] bg-white p-6 space-y-4"
            >
              <div className="border-b border-[#DEDAD0] pb-3">
                <h2 className="font-display text-2xl text-[#292B26]">Google Maps Location</h2>
                <p className="text-xs text-[#5C5E56] mt-0.5">
                  Only HTTPS Google Maps embed URLs are accepted for security.
                </p>
              </div>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">
                    Google Maps Embed URL
                  </label>
                  <input
                    type="url"
                    value={mapsEmbedUrl}
                    onChange={(e) => setMapsEmbedUrl(e.target.value)}
                    placeholder="https://maps.google.com/maps?..."
                    className="w-full h-10 px-3 text-sm font-mono bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">
                    Get Directions URL
                  </label>
                  <input
                    type="url"
                    value={mapsDirectionsUrl}
                    onChange={(e) => setMapsDirectionsUrl(e.target.value)}
                    placeholder="https://www.google.com/maps/dir/?..."
                    className="w-full h-10 px-3 text-sm font-mono bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingSection === 'maps'}
                  className="inline-flex items-center gap-2 h-10 px-5 text-xs font-medium bg-[#174B38] text-[#F7F4EC] hover:bg-[#10382A] disabled:opacity-50"
                >
                  {savingSection === 'maps' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>Save Map Settings</span>
                </button>
              </div>
            </form>
          </div>
        )
      )}
    </div>
  );
}
