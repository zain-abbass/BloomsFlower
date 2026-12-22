import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { PUBLIC_ROUTES } from '../../config/siteConfig';

const SITE_JSONLD_ID = 'blooms-site-jsonld';

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string) {
  if (!content) return;
  let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function removeMetaTag(attr: 'name' | 'property', key: string) {
  document.querySelector(`meta[${attr}="${key}"]`)?.remove();
}

function upsertCanonical(href: string) {
  if (!href) return;
  let el = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function upsertFavicon(href: string) {
  if (!href) return;
  let el = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'icon');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function getBreadcrumbLabel(pathname: string): string | null {
  switch (pathname) {
    case PUBLIC_ROUTES.shop:
      return 'Shop';
    case PUBLIC_ROUTES.weddingEvents:
      return 'Wedding & Events';
    case PUBLIC_ROUTES.gallery:
      return 'Gallery';
    case PUBLIC_ROUTES.about:
      return 'About';
    case PUBLIC_ROUTES.contact:
      return 'Contact';
    default:
      return null;
  }
}

export function SeoHeadManager() {
  const { pathname } = useLocation();
  const { seoDefaults, seoPages, businessProfile, contactInfo, socialLinks } = useSiteSettings();

  useEffect(() => {
    // Product detail pages manage their own dynamic product title, meta tags, canonical, and Product JSON-LD.
    if (pathname.startsWith('/product/')) {
      document.getElementById(SITE_JSONLD_ID)?.remove();
      if (seoDefaults.favicon_url) upsertFavicon(seoDefaults.favicon_url);
      return;
    }

    let title = seoDefaults.default_title;
    let description = seoDefaults.default_description;
    let robots = 'index, follow';

    if (pathname === PUBLIC_ROUTES.home) {
      title = seoPages.home.title || seoDefaults.default_title;
      description = seoPages.home.description || seoDefaults.default_description;
    } else if (pathname === PUBLIC_ROUTES.shop) {
      title = seoPages.shop.title;
      description = seoPages.shop.description;
    } else if (pathname === PUBLIC_ROUTES.about) {
      title = seoPages.about.title;
      description = seoPages.about.description;
    } else if (pathname === PUBLIC_ROUTES.weddingEvents) {
      title = seoPages.weddingEvents.title;
      description = seoPages.weddingEvents.description;
    } else if (pathname === PUBLIC_ROUTES.gallery) {
      title = seoPages.gallery.title;
      description = seoPages.gallery.description;
    } else if (pathname === PUBLIC_ROUTES.contact) {
      title = seoPages.contact.title;
      description = seoPages.contact.description;
    } else if (pathname === PUBLIC_ROUTES.cart) {
      title = 'Shopping Cart | BLOOMS FLOWER';
      description = 'Review your selected bouquets and gifts before checkout at BLOOMS FLOWER.';
      robots = 'noindex, nofollow';
    } else if (pathname === PUBLIC_ROUTES.checkout) {
      title = 'Checkout | BLOOMS FLOWER';
      description = 'Complete your flower and gift order with BLOOMS FLOWER.';
      robots = 'noindex, nofollow';
    }

    const origin = window.location.origin;
    const canonicalUrl = `${origin}${pathname}`;
    const ogTitle =
      pathname === PUBLIC_ROUTES.home ? seoDefaults.og_title || title : title;
    const ogDescription =
      pathname === PUBLIC_ROUTES.home ? seoDefaults.og_description || description : description;

    document.title = title;
    upsertMetaTag('name', 'description', description);
    upsertMetaTag('name', 'robots', robots);
    upsertCanonical(canonicalUrl);

    upsertMetaTag('property', 'og:site_name', businessProfile.business_name);
    upsertMetaTag('property', 'og:title', ogTitle);
    upsertMetaTag('property', 'og:description', ogDescription);
    upsertMetaTag('property', 'og:url', canonicalUrl);
    upsertMetaTag('property', 'og:type', 'website');

    upsertMetaTag('name', 'twitter:card', 'summary_large_image');
    upsertMetaTag('name', 'twitter:title', ogTitle);
    upsertMetaTag('name', 'twitter:description', ogDescription);

    if (seoDefaults.og_image) {
      upsertMetaTag('property', 'og:image', seoDefaults.og_image);
      upsertMetaTag('name', 'twitter:image', seoDefaults.og_image);
    } else {
      removeMetaTag('property', 'og:image');
      removeMetaTag('name', 'twitter:image');
    }

    if (seoDefaults.favicon_url) {
      upsertFavicon(seoDefaults.favicon_url);
    }

    // Structured data for indexable public pages only (zero invented reviews, ratings, or awards).
    if (robots.startsWith('index')) {
      const sameAs = [
        socialLinks.instagram_url,
        socialLinks.facebook_url,
        socialLinks.tiktok_url,
        socialLinks.youtube_url,
      ].filter(Boolean);

      const floristNode: Record<string, unknown> = {
        '@type': 'Florist',
        '@id': `${origin}/#florist`,
        name: businessProfile.business_name,
        description: businessProfile.description,
        url: origin,
        telephone: contactInfo.primary_phone,
        address: {
          '@type': 'PostalAddress',
          streetAddress: contactInfo.address,
          addressLocality: contactInfo.city,
          addressRegion: 'Punjab',
          postalCode: '51010',
          addressCountry: 'PK',
        },
        areaServed: contactInfo.service_areas.map((area) => ({
          '@type': 'City',
          name: area,
        })),
      };

      if (contactInfo.email) {
        floristNode.email = contactInfo.email;
      }
      if (businessProfile.logo_url) {
        floristNode.logo = businessProfile.logo_url;
      }
      if (seoDefaults.og_image) {
        floristNode.image = seoDefaults.og_image;
      }
      if (sameAs.length > 0) {
        floristNode.sameAs = sameAs;
      }

      const orgNode: Record<string, unknown> = {
        '@type': 'Organization',
        '@id': `${origin}/#organization`,
        name: businessProfile.business_name,
        url: origin,
        telephone: contactInfo.primary_phone,
        slogan: businessProfile.tagline,
      };
      if (businessProfile.logo_url) {
        orgNode.logo = businessProfile.logo_url;
      }
      if (sameAs.length > 0) {
        orgNode.sameAs = sameAs;
      }

      const graph: Record<string, unknown>[] = [floristNode, orgNode];

      const breadcrumbLabel = getBreadcrumbLabel(pathname);
      if (breadcrumbLabel) {
        graph.push({
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: 'Home',
              item: `${origin}/`,
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: breadcrumbLabel,
              item: canonicalUrl,
            },
          ],
        });
      }

      let scriptEl = document.getElementById(SITE_JSONLD_ID) as HTMLScriptElement | null;
      if (!scriptEl) {
        scriptEl = document.createElement('script');
        scriptEl.id = SITE_JSONLD_ID;
        scriptEl.type = 'application/ld+json';
        document.head.appendChild(scriptEl);
      }
      scriptEl.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': graph,
      });
    } else {
      document.getElementById(SITE_JSONLD_ID)?.remove();
    }

    return () => {
      document.getElementById(SITE_JSONLD_ID)?.remove();
    };
  }, [pathname, seoDefaults, seoPages, businessProfile, contactInfo, socialLinks]);

  return null;
}
