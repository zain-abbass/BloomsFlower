export const SITE_CONFIG = {
  businessName: 'BLOOMS FLOWER',
  tagline: 'Making Every Moment Bloom.',
  category: 'Florist, Gifts, Wedding & Event Decoration',
  address: 'Jinnah Chowk, Circular Road, Daska, Punjab, Pakistan, 51010',
  city: 'Daska',
  serviceAreas: ['Daska', 'Sialkot', 'Gujranwala'],
  primaryWhatsApp: '+92 306 1065700',
  primaryWhatsAppDigits: '923061065700',
  secondaryPhone: '+92 300 1813839',
  instagramHandle: '@bloomsflowerevents',
  instagramUrl: 'https://www.instagram.com/bloomsflowerevents/',
  facebookLabel: 'Anwar Sons Events Planner / Blooms Flower',
  facebookUrl: 'https://www.facebook.com/bloomsflowerevents',
  // Leave blank until official URLs are supplied (also editable via site_settings -> social_links)
  tiktokUrl: '',
  youtubeUrl: '',
  googleMapsDirectionsUrl:
    'https://www.google.com/maps/dir/?api=1&destination=Blooms+Flower%2C+Jinnah+Chowk%2C+Circular+Road%2C+Daska%2C+Punjab%2C+Pakistan',
  googleMapsEmbedUrl:
    'https://maps.google.com/maps?q=Blooms+Flower%2C+Jinnah+Chowk%2C+Circular+Road%2C+Daska%2C+Punjab%2C+Pakistan&t=&z=16&ie=UTF8&iwloc=&output=embed',
  businessHours: 'Open Daily · 9:00 AM – 10:00 PM',
  floristServices: [
    'Fresh flower bouquets',
    'Imported flower bouquets',
    'Artificial flower arrangements',
    'Rose, sunflower and lily bouquets',
    'Money and name bouquets',
    'Teddy bear bouquets',
    'Chocolate and cake gift boxes',
    'Anniversary and birthday gift baskets',
    'Bridal floral jewelry',
    'Wedding car decoration',
  ],
  eventServices: [
    'Nikah stage setups',
    'Mehndi and Mayon decoration',
    'Barat and Walima decoration',
    'Open marquee setups',
    'Outdoor lighting',
    'Room and Masehri decoration',
  ],
} as const;

export const PUBLIC_ROUTES = {
  home: '/',
  shop: '/shop',
  productPattern: '/product/:slug',
  product: (slug: string) => `/product/${encodeURIComponent(slug)}`,
  cart: '/cart',
  checkout: '/checkout',
  weddingEvents: '/wedding-events',
  gallery: '/gallery',
  about: '/about',
  contact: '/contact',
} as const;

export const ADMIN_ROUTES = {
  login: '/admin/login',
  dashboard: '/admin',
  products: '/admin/products',
  categories: '/admin/categories',
  events: '/admin/events',
  deals: '/admin/deals',
  settings: '/admin/settings',
  payments: '/admin/payments',
  seo: '/admin/seo',
} as const;
