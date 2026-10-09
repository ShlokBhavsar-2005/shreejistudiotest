/**
 * Site-wide settings and business details — the single place to update
 * contact info, social links, or the production domain.
 *
 * Plain data only: this file is also imported at build time (Node) to
 * generate SEO metadata, the sitemap and robots.txt.
 */
export const site = {
  name: 'Shreeji Studio',
  photographer: 'Chirag Bhavsar',
  tagline: 'Capturing Moments. Creating Timeless Stories.',
  description:
    'Shreeji Studio — wedding, product, interior, corporate and event photography by Chirag Bhavsar. Over 25 years of crafting timeless images in Ahmedabad, Gujarat.',

  // Production origin, no trailing slash. Used for canonical URLs, Open Graph
  // tags and the sitemap.
  url: 'https://chiragbhavsar.photography',
  // Public photo bucket (Cloudflare R2) holding photos uploaded through the dashboard.
  photosUrl: 'https://photos.chiragbhavsar.photography',
  locale: 'en_IN',
  language: 'en',

  foundedYear: 1999,
  location: {
    city: 'Ahmedabad',
    region: 'Gujarat',
    country: 'IN',
    countryName: 'India',
  },

  contact: {
    phone: '+919979886815',
    phoneDisplay: '+91 99798 86815',
    whatsapp: '919979886815', // international format, digits only
    email: 'cbhavsar36@gmail.com',
  },

  social: {
    instagram: {
      handle: '@chiragbhavsarphotography',
      url: 'https://instagram.com/chiragbhavsarphotography',
    },
  },

  stats: [
    { value: '25+', label: 'Years Experience' },
    { value: '2K+', label: 'Projects Done' },
    { value: '98%', label: 'Client Satisfaction' },
  ],
};

export const absoluteUrl = (pathname = '/') => `${site.url}${pathname === '/' ? '/' : pathname}`;

export function whatsappUrl(message) {
  const base = `https://wa.me/${site.contact.whatsapp}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
