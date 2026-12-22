import { ExternalLink, MapPin, Navigation } from 'lucide-react';
import { useSiteSettings } from '../../context/SiteSettingsContext';

export function LocationMapSection() {
  const { businessProfile, contactInfo, locationInfo } = useSiteSettings();

  return (
    <section
      aria-labelledby="location-heading"
      className="mt-12 border border-[#DEDAD0] bg-white overflow-hidden"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Embedded Address-Based Google Map */}
        <div className="lg:col-span-7 relative min-h-[320px] sm:min-h-[380px] bg-[#EFECE2]">
          <iframe
            title={`${businessProfile.business_name} Location — ${contactInfo.address}`}
            src={locationInfo.maps_embed_url}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
            className="w-full h-full min-h-[320px] sm:min-h-[380px] border-0 block"
          />
        </div>

        {/* Business Address & Directions */}
        <div className="lg:col-span-5 p-7 sm:p-10 flex flex-col justify-between gap-8 bg-[#F7F4EC]/50 border-t lg:border-t-0 lg:border-l border-[#DEDAD0]">
          <div className="space-y-4">
            <p className="text-xs tracking-[0.14em] uppercase text-[#174B38] font-medium">
              Find Our Shop
            </p>
            <h2
              id="location-heading"
              className="font-display text-3xl font-normal text-[#292B26] leading-tight"
            >
              Visit {businessProfile.business_name} in {contactInfo.city}
            </h2>

            <div className="flex items-start gap-3 pt-2 text-sm text-[#292B26] leading-relaxed">
              <MapPin
                className="w-4 h-4 text-[#174B38] shrink-0 mt-1 stroke-[1.7]"
                aria-hidden="true"
              />
              <address className="not-italic">
                {businessProfile.business_name},
                <br />
                {contactInfo.address}
              </address>
            </div>

            <p className="text-xs text-[#5C5E56] pl-7">
              {businessProfile.business_hours} · Serving {contactInfo.service_areas.join(', ')}
            </p>
          </div>

          {locationInfo.maps_directions_url && (
            <div className="space-y-3">
              <a
                href={locationInfo.maps_directions_url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-medium text-[#F7F4EC] bg-[#174B38] hover:bg-[#10382A] transition-colors duration-150 min-h-[44px]"
              >
                <Navigation className="w-4 h-4 stroke-[1.7]" aria-hidden="true" />
                <span>Get Directions</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
              </a>
              <p className="text-xs text-[#5C5E56]">
                Opens Google Maps directions in a new tab using our street address.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
