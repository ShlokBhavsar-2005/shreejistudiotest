import { applyService } from '../cms/apply.js';
import { unsplash } from '../lib/photo-source.js';
import published from './published.js';

export const defaultServices = [
  {
    slug: 'wedding-photography',
    title: 'Wedding Photography',
    category: 'wedding',
    summary:
      'Full-day wedding coverage including ceremony, reception, and candid moments. Delivered as a curated gallery of high-resolution images.',
    hero: unsplash('1511285560929-80b456fea0bc', { ratio: 16 / 9, alt: 'Newly married couple celebrating with red balloons' }),
    intro:
      'Your wedding day tells a story that deserves to be preserved with honesty, artistry, and care. We capture not just the posed portraits, but the unscripted moments — the laugh that breaks a tear, the glance between two people who know they have made the right choice.',
    includes: [
      'Full-day coverage (ceremony + reception)',
      'Pre-wedding couple consultation',
      'Candid & lifestyle photography',
      'Bridal portrait session',
      'Family formals & group portraits',
      'Getting-ready coverage',
      'Reception & first dance highlights',
      'Online private gallery delivery',
      'Print-ready high-resolution files',
      'USB drive & packaging',
    ],
    details: [
      { label: 'Shoot Duration', value: '8 – 12 hours (full day)' },
      { label: 'Deliverables', value: '400 – 600 edited photographs' },
      { label: 'Turnaround Time', value: '3 – 4 weeks after the event' },
      { label: 'Ideal For', value: 'Couples seeking authentic, timeless imagery' },
      { label: 'Format', value: 'High-res JPEGs + web-optimised set' },
      { label: 'Coverage', value: 'Venue, ceremony, reception, portraits' },
    ],
  },
  {
    slug: 'product-shoots',
    title: 'Product Shoots',
    category: 'product',
    summary:
      'Studio and lifestyle product photography optimized for e-commerce, catalogues, and marketing campaigns.',
    hero: unsplash('1523275335684-37898b6baf30', { ratio: 16 / 9, alt: 'Studio product shot of a wristwatch' }),
    intro:
      'Great products deserve images that sell. Whether it is the watch on a wrist, the perfume on a vanity, or the sneaker mid-flight — our product photography is engineered to convert. Every frame balances precision with aesthetics.',
    includes: [
      'Studio or lifestyle setting',
      'White-background e-commerce shots',
      'Lifestyle / contextual shots',
      'Multi-angle product rotation',
      'Detail & macro close-ups',
      'Colour-accurate light calibration',
      'Retouching & background removal',
      'Amazon / Flipkart / Shopify-ready formats',
      'Social media crop variants',
      'Raw files on request',
    ],
    details: [
      { label: 'Shoot Duration', value: '4 – 8 hours per shoot day' },
      { label: 'Deliverables', value: '15 – 25 images per product (variant-dependent)' },
      { label: 'Turnaround Time', value: '5 – 7 business days' },
      { label: 'Ideal For', value: 'Brands, startups, e-commerce sellers, designers' },
      { label: 'Format', value: 'JPEG / PNG / TIFF on white or custom BG' },
      { label: 'Setup', value: 'Studio (Surat) or on-location' },
    ],
  },
  {
    slug: 'interior-photography',
    title: 'Interior Photography',
    category: 'interior',
    summary:
      'Architectural and interior imaging for hotels, residences, and commercial spaces. HDR-balanced, wide-format ready.',
    hero: unsplash('1616486338812-3dadae4b4ace', { ratio: 16 / 9, alt: 'Contemporary interior with warm natural light' }),
    intro:
      'Architecture speaks. Our job is to listen — and translate that language into images that make a viewer feel the light, the space, the intention behind every design decision. We work with architects, interior designers, hospitality brands, and real estate developers.',
    includes: [
      'True HDR multi-exposure blending',
      'Natural light & strobe mixed lighting',
      'Wide-angle architectural framing',
      'Detail and texture shots',
      'Twilight exterior photography',
      'Virtual staging consultation',
      'Flash removal & sky replacement',
      'Perspective and vertical correction',
      'Full colour grading & retouching',
      'MLS / print / social media formats',
    ],
    details: [
      { label: 'Shoot Duration', value: 'Half day (4h) or Full day (8h)' },
      { label: 'Deliverables', value: '20 – 60 fully edited images per space' },
      { label: 'Turnaround Time', value: '4 – 6 business days' },
      { label: 'Ideal For', value: 'Architects, interior designers, hotels, real estate' },
      { label: 'Format', value: 'High-res JPEG + web variants' },
      { label: 'Equipment', value: 'Tilt-shift lens, drone on request' },
    ],
  },
  {
    slug: 'corporate-shoots',
    title: 'Corporate Shoots',
    category: 'corporate',
    summary:
      'Executive headshots, team portraits, and corporate event coverage aligned with your brand identity.',
    hero: unsplash('1560250097-0b93528c311a', { ratio: 16 / 9, alt: 'Executive portrait in a business suit' }),
    intro:
      'Your team is your brand. We create professional, consistent corporate imagery — from C-suite portraits that project authority to team photographs that communicate culture. First impressions in a competitive market begin with a photograph.',
    includes: [
      'Executive & director portraits',
      'LinkedIn-optimised headshots',
      'Team and department group shots',
      'Corporate event coverage',
      'Office environment & culture shots',
      'Brand consistency across all frames',
      'On-site portable studio setup',
      'Wardrobe & styling guidance',
      'Retouching & colour consistency',
      'Usage licence for web, print & press',
    ],
    details: [
      { label: 'Shoot Duration', value: '2 – 6 hours (size of team-dependent)' },
      { label: 'Deliverables', value: '5 – 10 edited images per person' },
      { label: 'Turnaround Time', value: '3 – 5 business days' },
      { label: 'Ideal For', value: 'Corporates, startups, law firms, consultancies' },
      { label: 'Format', value: 'High-res & web-optimised JPEG' },
      { label: 'Setup', value: 'Your office, studio, or outdoor location' },
    ],
  },
];

// Header photos can be replaced from the dashboard; the text lives here.
export const services = defaultServices.map((service) => applyService(service, published));

export const getService = (slug) => services.find((s) => s.slug === slug) ?? null;
