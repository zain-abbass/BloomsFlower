import { useEffect, useState, type FormEvent } from 'react';
import { Check, Loader2, Save } from 'lucide-react';
import { fetchPublicSettingsMap, upsertSiteSetting } from '../../services/settingsService';
import { useSiteSettings, type SeoPagesMap } from '../../context/SiteSettingsContext';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';
import { ImageUploader } from '../../components/admin/ImageUploader';
import { isSafeHttpUrl } from '../../utils/formatters';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

const PAGE_LABELS: { key: keyof SeoPagesMap; label: string; path: string }[] = [
  { key: 'home', label: 'Home Page', path: '/' },
  { key: 'shop', label: 'Shop Page', path: '/shop' },
  { key: 'about', label: 'About Page', path: '/about' },
  { key: 'weddingEvents', label: 'Wedding & Events Page', path: '/wedding-events' },
  { key: 'gallery', label: 'Gallery Page', path: '/gallery' },
  { key: 'contact', label: 'Contact Page', path: '/contact' },
];

export default function SEOSettings() {
  useDocumentTitle('SEO Settings · Admin');
  const { seoDefaults, seoPages, refreshSettings } = useSiteSettings();

  const [loading, setLoading] = useState(true);
  const [unconfigured, setUnconfigured] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [savingSection, setSavingSection] = useState<'defaults' | 'pages' | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [defaultTitle, setDefaultTitle] = useState(seoDefaults.default_title);
  const [defaultDescription, setDefaultDescription] = useState(seoDefaults.default_description);
  const [ogTitle, setOgTitle] = useState(seoDefaults.og_title);
  const [ogDescription, setOgDescription] = useState(seoDefaults.og_description);
  const [ogImage, setOgImage] = useState(seoDefaults.og_image);
  const [faviconUrl, setFaviconUrl] = useState(seoDefaults.favicon_url);
  const [pages, setPages] = useState<SeoPagesMap>(seoPages);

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
        const d = map.seo_defaults ?? {};
        if (typeof d.default_title === 'string') setDefaultTitle(d.default_title);
        if (typeof d.default_description === 'string') setDefaultDescription(d.default_description);
        if (typeof d.og_title === 'string') setOgTitle(d.og_title);
        if (typeof d.og_description === 'string') setOgDescription(d.og_description);
        if (typeof d.og_image === 'string') setOgImage(d.og_image);
        if (typeof d.favicon_url === 'string') setFaviconUrl(d.favicon_url);

        const p = map.seo_pages ?? {};
        setPages((prev) => {
          const next = { ...prev };
          for (const entry of PAGE_LABELS) {
            const raw = p[entry.key];
            if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
              const rec = raw as Record<string, unknown>;
              next[entry.key] = {
                title: typeof rec.title === 'string' ? rec.title : prev[entry.key].title,
                description:
                  typeof rec.description === 'string'
                    ? rec.description
                    : prev[entry.key].description,
              };
            }
          }
          return next;
        });
      }
      setLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  function flashSaved(message: string) {
    setSaveError(null);
    setNotice(message);
    window.setTimeout(() => {
      setNotice((prev) => (prev === message ? null : prev));
    }, 3500);
  }

  async function handleSaveDefaults(event: FormEvent) {
    event.preventDefault();
    setSaveError(null);

    if (ogImage.trim() && !isSafeHttpUrl(ogImage.trim())) {
      setSaveError('OpenGraph image URL must start with https:// or http://.');
      return;
    }
    if (faviconUrl.trim() && !isSafeHttpUrl(faviconUrl.trim())) {
      setSaveError('Favicon URL must start with https:// or http://.');
      return;
    }

    setSavingSection('defaults');
    const res = await upsertSiteSetting(
      'seo_defaults',
      'seo',
      {
        default_title: defaultTitle.trim(),
        default_description: defaultDescription.trim(),
        og_title: ogTitle.trim(),
        og_description: ogDescription.trim(),
        og_image: ogImage.trim(),
        favicon_url: faviconUrl.trim(),
      },
      true
    );
    setSavingSection(null);

    if (res.error) {
      setSaveError(res.error);
      return;
    }

    await refreshSettings();
    flashSaved('Default SEO & social sharing metadata saved.');
  }

  async function handleSavePages(event: FormEvent) {
    event.preventDefault();
    setSaveError(null);
    setSavingSection('pages');
    const cleaned: Record<string, { title: string; description: string }> = {};
    for (const entry of PAGE_LABELS) {
      cleaned[entry.key] = {
        title: pages[entry.key].title.trim(),
        description: pages[entry.key].description.trim(),
      };
    }

    const res = await upsertSiteSetting('seo_pages', 'seo', cleaned, true);
    setSavingSection(null);

    if (res.error) {
      setSaveError(res.error);
      return;
    }

    await refreshSettings();
    flashSaved('Per-page SEO titles and descriptions saved.');
  }

  return (
    <div className="max-w-4xl space-y-8">
      <div className="border-b border-[#DEDAD0] pb-6">
        <p className="text-xs tracking-[0.12em] uppercase text-[#174B38] font-medium mb-2">
          Search &amp; Social Metadata
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#292B26]">
          SEO Settings
        </h1>
        <p className="mt-2 text-sm text-[#5C5E56] leading-relaxed max-w-2xl">
          Control how BLOOMS FLOWER appears in search engines and link previews on WhatsApp,
          Facebook, and Instagram. Metadata updates apply automatically without duplicate tags.
        </p>
      </div>

      {unconfigured && (
        <SupabaseNotice
          title="Supabase Connection Required"
          message="Connect VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to edit SEO metadata."
        />
      )}
      {loadError && <SupabaseNotice title="Unable to Load SEO Settings" message={loadError} variant="error" />}
      {saveError && <SupabaseNotice title="Save Failed" message={saveError} variant="error" />}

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
          <span>Loading SEO settings…</span>
        </div>
      ) : (
        !unconfigured &&
        !loadError && (
          <div className="space-y-6">
            {/* Defaults & OpenGraph */}
            <form
              onSubmit={handleSaveDefaults}
              className="border border-[#DEDAD0] bg-white p-6 space-y-5"
            >
              <div className="border-b border-[#DEDAD0] pb-3">
                <h2 className="font-display text-2xl text-[#292B26]">
                  Default Metadata &amp; Social Sharing
                </h2>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">
                    Default Page Title
                  </label>
                  <input
                    type="text"
                    value={defaultTitle}
                    onChange={(e) => setDefaultTitle(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#292B26]">
                    Default Meta Description
                  </label>
                  <textarea
                    rows={2}
                    value={defaultDescription}
                    onChange={(e) => setDefaultDescription(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#292B26]">
                      OpenGraph Title
                    </label>
                    <input
                      type="text"
                      value={ogTitle}
                      onChange={(e) => setOgTitle(e.target.value)}
                      className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-medium text-[#292B26]">
                      OpenGraph Description
                    </label>
                    <input
                      type="text"
                      value={ogDescription}
                      onChange={(e) => setOgDescription(e.target.value)}
                      className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                    />
                  </div>
                </div>

                <ImageUploader
                  label="OpenGraph Social Share Image (1200×630 recommended)"
                  bucket="site-assets"
                  folder="seo"
                  values={ogImage ? [ogImage] : []}
                  onChange={(urls) => setOgImage(urls[0] ?? '')}
                />

                <ImageUploader
                  label="Favicon / Site Icon (optional)"
                  bucket="site-assets"
                  folder="seo"
                  values={faviconUrl ? [faviconUrl] : []}
                  onChange={(urls) => setFaviconUrl(urls[0] ?? '')}
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingSection === 'defaults'}
                  className="inline-flex items-center gap-2 h-10 px-5 text-xs font-medium bg-[#174B38] text-[#F7F4EC] hover:bg-[#10382A] disabled:opacity-50"
                >
                  {savingSection === 'defaults' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>Save Default SEO</span>
                </button>
              </div>
            </form>

            {/* Per-Page SEO */}
            <form
              onSubmit={handleSavePages}
              className="border border-[#DEDAD0] bg-white p-6 space-y-5"
            >
              <div className="border-b border-[#DEDAD0] pb-3">
                <h2 className="font-display text-2xl text-[#292B26]">Per-Page SEO</h2>
                <p className="text-xs text-[#5C5E56] mt-0.5">
                  Customize the title and search description for each public page.
                </p>
              </div>

              <div className="space-y-6">
                {PAGE_LABELS.map((entry) => (
                  <div
                    key={entry.key}
                    className="border border-[#DEDAD0]/80 bg-[#F7F4EC]/30 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-medium text-[#292B26]">{entry.label}</h3>
                      <span className="font-mono text-[11px] text-[#5C5E56]">{entry.path}</span>
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#292B26]">Title</label>
                      <input
                        type="text"
                        value={pages[entry.key].title}
                        onChange={(e) =>
                          setPages((prev) => ({
                            ...prev,
                            [entry.key]: { ...prev[entry.key], title: e.target.value },
                          }))
                        }
                        className="w-full h-10 px-3 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#292B26]">
                        Meta Description
                      </label>
                      <textarea
                        rows={2}
                        value={pages[entry.key].description}
                        onChange={(e) =>
                          setPages((prev) => ({
                            ...prev,
                            [entry.key]: { ...prev[entry.key], description: e.target.value },
                          }))
                        }
                        className="w-full px-3 py-2 text-sm bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingSection === 'pages'}
                  className="inline-flex items-center gap-2 h-10 px-5 text-xs font-medium bg-[#174B38] text-[#F7F4EC] hover:bg-[#10382A] disabled:opacity-50"
                >
                  {savingSection === 'pages' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>Save Per-Page SEO</span>
                </button>
              </div>
            </form>
          </div>
        )
      )}
    </div>
  );
}
