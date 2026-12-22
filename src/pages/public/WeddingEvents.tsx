import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ChevronDown, Images, MapPin, MessageCircle, Sparkles } from 'lucide-react';
import { SafeImage } from '../../components/ui/SafeImage';
import { ImageLightbox } from '../../components/common/ImageLightbox';
import { Reveal } from '../../components/common/Reveal';
import {
  EventInquiryForm,
  type EventInquiryType,
} from '../../components/wedding/EventInquiryForm';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { fetchPublishedEvents } from '../../services/eventService';
import type { EventProject } from '../../types/database';
import { VISUAL_ASSETS } from '../../data/visualAssets';
import { buildWhatsAppUrl } from '../../utils/formatters';

interface EventServiceItem {
  title: string;
  inquiryType: EventInquiryType;
  description: string;
  image?: string;
}

const EVENT_SERVICE_CARDS: EventServiceItem[] = [
  {
    title: 'Nikah Decoration',
    inquiryType: 'Nikah',
    description:
      'Graceful ivory and pastel floral backdrops, arches, draping, and seating designed for Nikah ceremonies.',
    image: VISUAL_ASSETS.weddingStage,
  },
  {
    title: 'Mehndi / Mayon Decoration',
    inquiryType: 'Mehndi / Mayon',
    description:
      'Warm marigold, fresh jasmine strands, colorful drapery, and festive lounge setups tailored to your home or venue.',
  },
  {
    title: 'Barat Decoration',
    inquiryType: 'Barat',
    description:
      'Grand stage framing, fresh floral runners, walkways, and classic red-and-gold or custom palettes.',
  },
  {
    title: 'Walima Decoration',
    inquiryType: 'Walima',
    description:
      'Refined contemporary stages, chandelier accents, fresh imported blooms, and clean reception styling.',
  },
  {
    title: 'Wedding Car Decoration',
    inquiryType: 'Wedding Car Decoration',
    description:
      'Fresh rose hoods, ribbon detailing, and custom floral arrangements prepared gently to protect vehicle paint.',
  },
  {
    title: 'Bridal Flower Jewelry',
    inquiryType: 'Bridal Flower Jewelry',
    description:
      'Handcrafted fresh gajray, floral earrings, maang tikka, and bridal sets for Mehndi and Mayon celebrations.',
    image: VISUAL_ASSETS.bridalJewelry,
  },
  {
    title: 'Marquee Decoration',
    inquiryType: 'Marquee Decoration',
    description:
      'Full open marquee draping, entrance arches, ceiling florals, and guest seating coordination.',
  },
  {
    title: 'Outdoor Lighting',
    inquiryType: 'Outdoor Lighting',
    description:
      'Warm fairy light canopies, walkway illumination, and ambient uplighting for lawns, rooftops, and gardens.',
  },
  {
    title: 'Room / Masehri Decoration',
    inquiryType: 'Room / Masehri Decoration',
    description:
      'Romantic bridal room styling featuring fresh rose canopies, petal pathways, candles, and delicate drapery.',
  },
  {
    title: 'Custom Wedding & Event Decor',
    inquiryType: 'Other',
    description:
      'Birthdays, engagements, dholki nights, anniversaries, and bespoke floral installations crafted to your vision.',
  },
];

const WHY_CHOOSE_ITEMS = [
  {
    title: 'Fresh & Custom Floristry',
    description:
      'Stages, cars, and bridal pieces are prepared using fresh seasonal and imported blooms selected for your palette.',
  },
  {
    title: 'Complete Event Coordination',
    description:
      'Delivered together with Anwar Sons Events Planner — combining floristry, draping, stage structure, and lighting.',
  },
  {
    title: 'Direct WhatsApp Quotations',
    description:
      'Speak directly with our team in Daska for transparent venue-based pricing, color matching, and availability.',
  },
  {
    title: 'Daska-Based Regional Service',
    description:
      'Our shop is located at Jinnah Chowk, Daska, with event setup teams traveling to Sialkot and Gujranwala.',
  },
];

const EVENT_FAQS = [
  {
    question: 'How do I get a price quotation for my wedding or event?',
    answer:
      'Fill out the inquiry form below with your event type, date, venue, city, and decoration ideas. It prepares a formatted message in WhatsApp where our team will reply with availability and a tailored quote.',
  },
  {
    question: 'Do you travel outside Daska for wedding setups?',
    answer:
      'Yes. Our physical flower shop is located at Jinnah Chowk, Circular Road, Daska, and our decoration team also travels to venues in Sialkot and Gujranwala.',
  },
  {
    question: 'Can I customize the flower colors and stage style?',
    answer:
      'Yes. Share your dress palette, venue photos, or inspiration on WhatsApp so we can plan matching flowers, drapery, and lighting.',
  },
  {
    question: 'How early should we reach out for event booking?',
    answer:
      'During peak wedding season, reaching out as early as possible helps confirm date availability, especially for full marquee, Barat, and Walima setups.',
  },
];

export default function WeddingEvents() {
  const { contactInfo, businessProfile } = useSiteSettings();
  const [projects, setProjects] = useState<EventProject[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [selectedEventType, setSelectedEventType] = useState<EventInquiryType | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [lightboxState, setLightboxState] = useState<{
    images: { src: string; alt: string; caption?: string | null }[];
    index: number;
  } | null>(null);
  const inquirySectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const res = await fetchPublishedEvents();
      if (!active) return;
      if (!res.error && res.data) {
        setProjects(res.data);
      }
      setLoadingProjects(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  function scrollToInquiry(type?: EventInquiryType) {
    if (type) setSelectedEventType(type);
    inquirySectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function openProjectLightbox(project: EventProject, startIndex = 0) {
    const urls: string[] = [];
    if (project.cover_image) urls.push(project.cover_image);
    for (const img of project.gallery_images ?? []) {
      if (img && !urls.includes(img)) urls.push(img);
    }
    if (urls.length === 0) return;

    setLightboxState({
      images: urls.map((src, i) => ({
        src,
        alt: `${project.title} — photo ${i + 1}`,
        caption: `${project.title}${project.location ? ` · ${project.location}` : ''}`,
      })),
      index: Math.min(startIndex, urls.length - 1),
    });
  }

  const directWhatsAppUrl = buildWhatsAppUrl(
    contactInfo.whatsapp_digits,
    `Assalam-o-Alaikum ${businessProfile.business_name}, I would like to inquire about wedding or event decoration.`
  );

  return (
    <div className="bg-[#F7F4EC] text-[#292B26]">
      {/* 1. Hero Section */}
      <section className="border-b border-[#DEDAD0]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 px-5 sm:px-8 lg:px-10 py-14 sm:py-20 flex flex-col justify-center bf-hero-enter">
            <p className="text-xs tracking-[0.16em] uppercase text-[#174B38] font-medium mb-3">
              Anwar Sons Events Planner
            </p>
            <h1 className="font-display text-[clamp(2.4rem,4.2vw,3.8rem)] font-normal leading-[1.06] text-[#292B26]">
              Wedding &amp; Event Decoration in {contactInfo.city}
            </h1>
            <p className="mt-5 text-sm sm:text-base text-[#5C5E56] leading-relaxed max-w-md">
              Nikah stages, Mehndi &amp; Mayon setups, Barat &amp; Walima decor, open marquees,
              outdoor lighting, bridal floral jewelry, and wedding car decoration across{' '}
              {contactInfo.service_areas.join(', ')}.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => scrollToInquiry()}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-medium text-[#F7F4EC] bg-[#174B38] hover:bg-[#10382A] transition-colors min-h-[44px]"
              >
                <span>Request Event Quote</span>
                <ArrowDown className="w-4 h-4" aria-hidden="true" />
              </button>
              <a
                href={directWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-medium text-[#174B38] border-b border-[#B98272] pb-1 hover:text-[#10382A]"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>Message on WhatsApp</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 relative min-h-[280px] sm:min-h-[420px] lg:min-h-[520px] bg-[#EFECE2] overflow-hidden bf-hero-image-enter">
            <SafeImage
              src={VISUAL_ASSETS.weddingStage}
              alt="Nikah and Walima floral stage decoration by Blooms Flower in Daska"
              loading="eager"
              fetchPriority="high"
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 py-14 sm:py-20 space-y-20">
        {/* 2. Introduction */}
        <Reveal className="max-w-3xl space-y-4">
          <p className="text-xs tracking-[0.14em] uppercase text-[#174B38] font-medium">
            Floral Architecture &amp; Styling
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-normal text-[#292B26] leading-tight">
            Thoughtfully styled celebrations from intimate Nikahs to grand marquees
          </h2>
          <p className="text-sm sm:text-base text-[#5C5E56] leading-relaxed">
            Whether you are planning a classic home Mayon, a refined Nikah backdrop, bridal flower
            jewelry, a decorated wedding car, or full Barat and Walima staging, {businessProfile.business_name}{' '}
            coordinates every fresh petal, drape, and warm light to match your venue and tradition.
          </p>
        </Reveal>

        {/* 3. Event Service Categories (All 10 services with Inquiry button preselecting the type) */}
        <section aria-labelledby="event-services-heading" className="space-y-8">
          <Reveal className="border-b border-[#DEDAD0] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="text-xs tracking-[0.14em] uppercase text-[#174B38] font-medium mb-1.5">
                Our Decoration Services
              </p>
              <h2
                id="event-services-heading"
                className="font-display text-3xl sm:text-4xl font-normal text-[#292B26]"
              >
                Explore Event Categories
              </h2>
            </div>
            <p className="text-xs text-[#5C5E56]">
              Select any service below to prefill your WhatsApp inquiry.
            </p>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {EVENT_SERVICE_CARDS.map((service, idx) => (
              <Reveal key={service.title} delay={((idx % 3) as 0 | 1 | 2)} className="h-full">
              <article
                className="border border-[#DEDAD0] bg-white flex flex-col h-full transition-[border-color,box-shadow] duration-300 [@media(hover:hover)]:hover:border-[#174B38]/40 [@media(hover:hover)]:hover:shadow-[0_12px_28px_-14px_rgba(23,75,56,0.18)]"
              >
                {service.image && (
                  <div className="aspect-[16/10] bg-[#EFECE2] overflow-hidden border-b border-[#DEDAD0]">
                    <SafeImage
                      src={service.image}
                      alt={service.title}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-6 flex-1 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs text-[#9B6758] tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <Sparkles className="w-3.5 h-3.5 text-[#174B38]/60" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-2xl font-medium text-[#292B26]">
                    {service.title}
                  </h3>
                  <p className="text-sm text-[#5C5E56] leading-relaxed flex-1">
                    {service.description}
                  </p>
                  <div className="pt-3 border-t border-[#DEDAD0]/70">
                    <button
                      type="button"
                      onClick={() => scrollToInquiry(service.inquiryType)}
                      className="inline-flex items-center gap-2 text-sm font-medium text-[#174B38] hover:text-[#10382A] min-h-[36px]"
                    >
                      <span>Inquire for {service.inquiryType}</span>
                      <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
              </Reveal>
            ))}
          </div>
        </section>

        {/* 4 & 5. Published Event Portfolio Projects & Interactive Galleries */}
        <section aria-labelledby="portfolio-heading" className="space-y-8 border-t border-[#DEDAD0] pt-14">
          <Reveal>
            <p className="text-xs tracking-[0.14em] uppercase text-[#174B38] font-medium mb-1.5">
              Recent Work
            </p>
            <h2
              id="portfolio-heading"
              className="font-display text-3xl sm:text-4xl font-normal text-[#292B26]"
            >
              Published Event Portfolio
            </h2>
          </Reveal>

          {loadingProjects ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-pulse">
              {[1, 2, 3].map((i) => (
                <div key={i} className="border border-[#DEDAD0] bg-white">
                  <div className="aspect-[4/3] bg-[#EFECE2]" />
                  <div className="p-5 space-y-2.5">
                    <div className="h-3 w-1/3 bg-[#EFECE2]" />
                    <div className="h-6 w-3/4 bg-[#EFECE2]" />
                  </div>
                </div>
              ))}
            </div>
          ) : projects.length === 0 ? (
            <div className="border border-[#DEDAD0] bg-white p-9 sm:p-12 text-center space-y-3">
              <Images className="w-7 h-7 text-[#174B38]/55 mx-auto stroke-[1.4]" aria-hidden="true" />
              <h3 className="font-display text-2xl text-[#292B26]">
                Portfolio Projects Coming Soon
              </h3>
              <p className="text-sm text-[#5C5E56] max-w-lg mx-auto leading-relaxed">
                Real event setups published by our team will appear here. In the meantime, message
                us on WhatsApp to request recent wedding photos matching your ceremony style.
              </p>
              <div className="pt-2">
                <a
                  href={directWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#174B38] border border-[#174B38] hover:bg-[#174B38] hover:text-[#F7F4EC] transition-colors min-h-[44px]"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Request Recent Setup Photos</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {projects.map((project, idx) => {
                const coverSrc = project.cover_image || project.gallery_images?.[0] || null;
                const uniqueGalleryCount = new Set(
                  [project.cover_image, ...(project.gallery_images ?? [])].filter(Boolean)
                ).size;

                return (
                  <Reveal key={project.id} delay={((idx % 3) as 0 | 1 | 2)} className="h-full">
                  <article
                    className="border border-[#DEDAD0] bg-white flex flex-col h-full transition-[border-color,box-shadow] duration-300 [@media(hover:hover)]:hover:border-[#174B38]/40 [@media(hover:hover)]:hover:shadow-[0_12px_28px_-14px_rgba(23,75,56,0.18)]"
                  >
                    <button
                      type="button"
                      disabled={uniqueGalleryCount === 0}
                      onClick={() => openProjectLightbox(project, 0)}
                      aria-label={`View gallery for ${project.title}`}
                      className="group relative aspect-[4/3] bg-[#EFECE2] overflow-hidden border-b border-[#DEDAD0] text-left w-full disabled:cursor-default"
                    >
                      <SafeImage
                        src={coverSrc}
                        alt={project.title}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                      {uniqueGalleryCount > 1 && (
                        <span className="absolute bottom-2.5 right-2.5 bg-[#10201A]/80 text-[#F7F4EC] text-[11px] font-mono px-2 py-1">
                          {uniqueGalleryCount} Photos
                        </span>
                      )}
                    </button>

                    <div className="p-5 flex-1 flex flex-col gap-2">
                      <p className="text-[11px] uppercase tracking-[0.1em] text-[#9B6758] font-medium">
                        {project.category}
                        {project.location ? ` · ${project.location}` : ''}
                      </p>
                      <h3 className="font-display text-2xl text-[#292B26]">{project.title}</h3>
                      {project.description && (
                        <p className="text-sm text-[#5C5E56] leading-relaxed flex-1">
                          {project.description}
                        </p>
                      )}
                      {project.gallery_images && project.gallery_images.length > 1 && (
                        <div className="pt-3 flex items-center gap-2 overflow-x-auto">
                          {project.gallery_images.slice(0, 4).map((thumbUrl, i) => (
                            <button
                              key={`${thumbUrl}-${i}`}
                              type="button"
                              onClick={() => openProjectLightbox(project, project.cover_image ? i + 1 : i)}
                              aria-label={`Open photo ${i + 1} of ${project.title}`}
                              className="w-14 h-12 shrink-0 border border-[#DEDAD0] overflow-hidden hover:border-[#174B38]"
                            >
                              <SafeImage
                                src={thumbUrl}
                                alt={`${project.title} thumbnail ${i + 1}`}
                                loading="lazy"
                                className="w-full h-full object-cover"
                              />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                  </Reveal>
                );
              })}
            </div>
          )}
        </section>

        {/* 6. Why Choose Blooms Flower */}
        <section className="border-t border-[#DEDAD0] pt-14 space-y-8">
          <Reveal>
            <p className="text-xs tracking-[0.14em] uppercase text-[#174B38] font-medium mb-1.5">
              Trusted Local Craft
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-normal text-[#292B26]">
              Why Choose {businessProfile.business_name}
            </h2>
          </Reveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {WHY_CHOOSE_ITEMS.map((item, idx) => (
              <Reveal
                key={item.title}
                delay={((idx % 4) as 0 | 1 | 2 | 3)}
                className="border-t border-[#174B38]/35 pt-4 space-y-2"
              >
                <h3 className="font-display text-xl font-medium text-[#292B26]">{item.title}</h3>
                <p className="text-sm text-[#5C5E56] leading-relaxed">{item.description}</p>
              </Reveal>
            ))}
          </div>
        </section>

        {/* 7. Service Areas */}
        <Reveal>
        <section className="bg-[#174B38] text-[#F7F4EC] p-7 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs tracking-[0.14em] uppercase text-[#DCE6D9]">
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Service Coverage</span>
            </p>
            <h2 className="font-display text-3xl font-normal text-white">
              Event Decoration in Daska, Sialkot &amp; Gujranwala
            </h2>
            <p className="text-sm text-[#DCE6D9] leading-relaxed">
              Based at our shop in Daska ({contactInfo.address}), our floral and stage setup teams
              also serve wedding venues and private homes across Sialkot and Gujranwala.
            </p>
          </div>
          <button
            type="button"
            onClick={() => scrollToInquiry()}
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-medium text-[#174B38] bg-[#F7F4EC] hover:bg-white transition-colors min-h-[44px] whitespace-nowrap self-start lg:self-auto"
          >
            <span>Check Date Availability</span>
            <ArrowDown className="w-4 h-4" aria-hidden="true" />
          </button>
        </section>
        </Reveal>

        {/* 8. Frequently Asked Questions */}
        <Reveal className="space-y-6 max-w-4xl">
          <div>
            <p className="text-xs tracking-[0.14em] uppercase text-[#174B38] font-medium mb-1.5">
              Common Questions
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-normal text-[#292B26]">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="divide-y divide-[#DEDAD0] border-y border-[#DEDAD0] bg-white">
            {EVENT_FAQS.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={faq.question}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#F7F4EC]/50 transition-colors min-h-[56px]"
                  >
                    <span className="text-sm sm:text-base font-medium text-[#292B26]">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-[#174B38] shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 text-sm text-[#5C5E56] leading-relaxed">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Reveal>

        {/* 9. Event Inquiry Form (WhatsApp only) */}
        <section
          ref={inquirySectionRef}
          id="event-inquiry"
          className="scroll-mt-24 max-w-4xl"
        >
          <Reveal>
            <EventInquiryForm selectedEventType={selectedEventType} />
          </Reveal>
        </section>

        {/* 10. Direct WhatsApp Call-to-Action */}
        <Reveal>
        <section className="border border-[#DEDAD0] bg-[#EFECE2]/65 p-7 sm:p-10 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl text-[#292B26]">
              Prefer to chat directly?
            </h2>
            <p className="text-sm text-[#5C5E56] leading-relaxed">
              Send venue photos or reference decor straight to our WhatsApp ({contactInfo.whatsapp_number})
              and our team will guide you on flowers, colors, and estimates.
            </p>
          </div>
          <a
            href={directWhatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-medium text-[#F7F4EC] bg-[#174B38] hover:bg-[#10382A] transition-colors min-h-[44px] whitespace-nowrap self-start sm:self-auto"
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            <span>Chat on WhatsApp</span>
          </a>
        </section>
        </Reveal>
      </div>

      <ImageLightbox
        images={lightboxState?.images ?? []}
        activeIndex={lightboxState?.index ?? null}
        onClose={() => setLightboxState(null)}
        onChangeIndex={(index) =>
          setLightboxState((prev) => (prev ? { ...prev, index } : null))
        }
      />
    </div>
  );
}
