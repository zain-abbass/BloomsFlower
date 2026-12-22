import { useEffect, useMemo, useState } from 'react';
import { PageIntro } from '../../components/common/PageIntro';
import { SupabaseNotice } from '../../components/common/SupabaseNotice';
import { SafeImage } from '../../components/ui/SafeImage';
import { ImageLightbox } from '../../components/common/ImageLightbox';
import { Reveal } from '../../components/common/Reveal';
import { fetchPublishedGallery } from '../../services/eventService';
import type { GalleryImage } from '../../types/database';

export default function EventGallery() {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [activeCategory, setActiveCategory] = useState('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [unconfigured, setUnconfigured] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const res = await fetchPublishedGallery();
      if (!active) return;
      if (res.unconfigured) {
        setUnconfigured(true);
      } else if (res.error) {
        setError(res.error);
      } else {
        setImages(res.data ?? []);
      }
      setLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const img of images) {
      if (img.category) set.add(img.category);
    }
    return ['All', ...Array.from(set).sort()];
  }, [images]);

  const filteredImages = useMemo(() => {
    if (activeCategory === 'All') return images;
    return images.filter((img) => img.category === activeCategory);
  }, [images, activeCategory]);

  const lightboxSlides = useMemo(
    () =>
      filteredImages.map((item) => ({
        src: item.image_url,
        alt: item.title || 'Blooms Flower event gallery photograph',
        caption: [item.title, item.category].filter(Boolean).join(' · '),
      })),
    [filteredImages]
  );

  return (
    <div>
      <PageIntro
        eyebrow="Portfolio Archive"
        title="Event & Floral Gallery"
        description="Published wedding stages, floral installations, bridal jewelry, and curated gifting photography from Daska, Sialkot, and Gujranwala."
      />

      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-12 sm:py-16 space-y-8">
        {unconfigured && (
          <SupabaseNotice
            title="Gallery Ready for Supabase Storage"
            message="Connect your Supabase project to display published photographs stored in the gallery-images bucket."
          />
        )}

        {error && <SupabaseNotice title="Unable to Load Gallery" message={error} variant="error" />}

        {loading && !unconfigured && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="border border-[#DEDAD0] bg-white">
                <div className="aspect-[4/3] bg-[#EFECE2]" />
                <div className="p-4 h-12" />
              </div>
            ))}
          </div>
        )}

        {!loading && !unconfigured && !error && images.length === 0 && (
          <Reveal className="border border-[#DEDAD0] bg-white p-10 text-center space-y-2">
            <h2 className="font-display text-2xl text-[#292B26]">No Gallery Photos Published Yet</h2>
            <p className="text-sm text-[#5C5E56]">
              Photos uploaded and published via the Event Portfolio &amp; Gallery admin module will
              appear here.
            </p>
          </Reveal>
        )}

        {!loading && !unconfigured && !error && images.length > 0 && (
          <>
            {categories.length > 1 && (
              <Reveal className="flex flex-wrap items-center gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setActiveCategory(cat);
                      setLightboxIndex(null);
                    }}
                    className={`px-3.5 py-2 text-xs font-medium border transition-colors min-h-[38px] ${
                      activeCategory === cat
                        ? 'border-[#174B38] bg-[#174B38] text-[#F7F4EC]'
                        : 'border-[#DEDAD0] bg-white text-[#292B26] hover:border-[#174B38]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </Reveal>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredImages.map((item, idx) => (
                <Reveal key={item.id} delay={((idx % 3) as 0 | 1 | 2)}>
                  <figure className="border border-[#DEDAD0] bg-white overflow-hidden transition-[border-color,box-shadow] duration-300 [@media(hover:hover)]:hover:border-[#174B38]/40 [@media(hover:hover)]:hover:shadow-[0_12px_28px_-14px_rgba(23,75,56,0.2)]">
                    <button
                      type="button"
                      onClick={() => setLightboxIndex(idx)}
                      aria-label={`Open ${item.title || 'event gallery photo'} in full view`}
                      className="group block w-full aspect-[4/3] bg-[#EFECE2] overflow-hidden"
                    >
                      <SafeImage
                        src={item.image_url}
                        alt={item.title || 'Blooms Flower event gallery photograph'}
                        loading="lazy"
                        className="w-full h-full object-cover object-center transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] [@media(hover:hover)]:group-hover:scale-[1.035]"
                      />
                    </button>
                    {(item.title || item.category) && (
                      <figcaption className="p-4 flex items-center justify-between gap-3">
                        <span className="text-sm font-medium text-[#292B26] truncate">
                          {item.title || 'Event Setup'}
                        </span>
                        {item.category && (
                          <span className="text-xs text-[#5C5E56] shrink-0">{item.category}</span>
                        )}
                      </figcaption>
                    )}
                  </figure>
                </Reveal>
              ))}
            </div>
          </>
        )}
      </div>

      <ImageLightbox
        images={lightboxSlides}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  );
}
