/**
 * Portfolio categories and their galleries.
 *
 * The photos below are defaults (Unsplash placeholders). Photos chosen in the
 * dashboard (/admin) replace them per slot once published — see src/cms/apply.js.
 * A file in /photos can also be used directly:
 *   local('wedding/first-dance.jpg', { alt: '…', caption: 'First Dance' })
 */
import { applyCategory, publishedFeatured } from '../cms/apply.js';
import { unsplash } from '../lib/photo-source.js';
import published from './published.js';

/** Builds placeholder gallery entries: [unsplashId, caption, width/height ratio]. */
const placeholders = (category, entries) =>
  entries.map(([id, caption, ratio]) =>
    unsplash(id, { caption, ratio, alt: `${caption} — ${category} photography by Shreeji Studio` }),
  );

const PORTRAIT = 2 / 3;
const LANDSCAPE = 3 / 2;
const TALL = 4 / 5;
const SQUARE = 1;

/** Before any dashboard changes (also shown in the dashboard as each slot's default). */
export const defaultCategories = [
  {
    slug: 'wedding',
    title: 'Wedding',
    tagline: 'Love Stories',
    description:
      'Candid, timeless wedding photography — ceremonies, receptions, bridal portraits and the quiet moments in between, captured by Chirag Bhavsar.',
    service: 'wedding-photography',
    cover: unsplash('1519741497674-611481863552', { ratio: 3 / 4, alt: 'Bride holding a bouquet of white roses' }),
    hero: unsplash('1511285560929-80b456fea0bc', { ratio: 16 / 9, alt: 'Newly married couple celebrating with red balloons' }),
    photos: placeholders('Wedding', [
      ['1519741497674-611481863552', 'Love Stories', PORTRAIT],
      ['1465495976277-4387d4b0b4c6', 'Bridal Sessions', LANDSCAPE],
      ['1583939003579-730e3918a45a', 'Ceremony Moments', TALL],
      ['1511285560929-80b456fea0bc', 'Reception', LANDSCAPE],
      ['1606800052052-a08af7148866', 'First Dance', PORTRAIT],
      ['1591604129939-f1efa4d9f7fa', 'Candid Joy', SQUARE],
      ['1520854221256-17451cc331bf', 'Golden Hour', LANDSCAPE],
      ['1535351652736-8b755e19d8db', 'Vows', TALL],
      ['1507504031003-b417219a0fde', 'Couple Portraits', PORTRAIT],
      ['1529636444744-adffc9135a5e', 'Floral Details', LANDSCAPE],
      ['1510076857177-7470076d4098', 'Getting Ready', TALL],
      ['1547036967-23d11aacaee0', 'Family Moments', LANDSCAPE],
    ]),
  },
  {
    slug: 'interior',
    title: 'Interior',
    tagline: 'Spaces & Architecture',
    description:
      'Architectural and interior photography for homes, hotels and commercial spaces — balanced light, true colour and clean lines.',
    service: 'interior-photography',
    cover: unsplash('1618221195710-dd6b41faaea6', { ratio: 3 / 4, alt: 'Modern living room with a sculptural sofa' }),
    hero: unsplash('1616486338812-3dadae4b4ace', { ratio: 16 / 9, alt: 'Contemporary interior with warm natural light' }),
    photos: placeholders('Interior', [
      ['1618221195710-dd6b41faaea6', 'Modern Spaces', LANDSCAPE],
      ['1600210492486-724fe5c67fb0', 'Luxury Residences', PORTRAIT],
      ['1616486338812-3dadae4b4ace', 'Contemporary Design', LANDSCAPE],
      ['1556909114-f6e7ad7d3136', 'Kitchen & Living', TALL],
      ['1555041469-a586c61ea9bc', 'Statement Sofas', LANDSCAPE],
      ['1507089947368-19c1da9775ae', 'Minimalist Bedroom', SQUARE],
      ['1600607687939-ce8a6d349a58', 'Open Floor Plans', LANDSCAPE],
      ['1574182245530-967d9b3831af', 'Dining Rooms', PORTRAIT],
      ['1583847268964-b28dc8f51f92', 'Workspace Interiors', LANDSCAPE],
      ['1560448204-603b3fc33ddc', 'Hotel Lobbies', TALL],
      ['1593696140826-c58b021acf8b', 'Boutique Spaces', LANDSCAPE],
      ['1600585154340-be6161a56a0c', 'Architectural Details', PORTRAIT],
    ]),
  },
  {
    slug: 'product',
    title: 'Product',
    tagline: 'Commercial Shoots',
    description:
      'Product photography for e-commerce, catalogues and campaigns — precise lighting and styling that makes products sell.',
    service: 'product-shoots',
    cover: unsplash('1523275335684-37898b6baf30', { ratio: 3 / 4, alt: 'Minimal white wristwatch on a grey backdrop' }),
    hero: unsplash('1523275335684-37898b6baf30', { ratio: 16 / 9, alt: 'Studio product shot of a wristwatch' }),
    photos: placeholders('Product', [
      ['1523275335684-37898b6baf30', 'Watches', SQUARE],
      ['1491553895911-0055eca6402d', 'Lifestyle Products', PORTRAIT],
      ['1585386959984-a4155224a1ad', 'Cosmetics', LANDSCAPE],
      ['1542291026-7eec264c27ff', 'Footwear', TALL],
      ['1491553895911-0055eca6402d', 'Sports Gear', LANDSCAPE],
      ['1585386959984-a4155224a1ad', 'Skincare', PORTRAIT],
      ['1491553895911-0055eca6402d', 'Accessories', SQUARE],
      ['1523275335684-37898b6baf30', 'Luxury Goods', LANDSCAPE],
      ['1542291026-7eec264c27ff', 'Catalogue Shots', LANDSCAPE],
      ['1585386959984-a4155224a1ad', 'E-Commerce Pack', TALL],
      ['1491553895911-0055eca6402d', 'Flat-lays', PORTRAIT],
      ['1542291026-7eec264c27ff', 'Hero Shots', LANDSCAPE],
    ]),
  },
  {
    slug: 'corporate',
    title: 'Corporate',
    tagline: 'Professional Portraits',
    description:
      'Corporate portraits, team photography and event coverage that present your people and brand professionally.',
    service: 'corporate-shoots',
    cover: unsplash('1507003211169-0a1dd7228f2d', { ratio: 3 / 4, alt: 'Professional headshot of a smiling man' }),
    hero: unsplash('1560250097-0b93528c311a', { ratio: 16 / 9, alt: 'Executive portrait in a business suit' }),
    photos: placeholders('Corporate', [
      ['1507003211169-0a1dd7228f2d', 'Executive Portraits', TALL],
      ['1560250097-0b93528c311a', 'Headshots', PORTRAIT],
      ['1600880292203-757bb62b4baf', 'Team Photos', LANDSCAPE],
      ['1553877522-43269d4ea984', 'Office Culture', LANDSCAPE],
      ['1507003211169-0a1dd7228f2d', 'Leadership Portraits', SQUARE],
      ['1560250097-0b93528c311a', 'Brand Identity Shots', LANDSCAPE],
      ['1600880292203-757bb62b4baf', 'Annual Reports', TALL],
      ['1553877522-43269d4ea984', 'Workspace', PORTRAIT],
      ['1507003211169-0a1dd7228f2d', 'Director Portraits', PORTRAIT],
      ['1560250097-0b93528c311a', 'Office Events', LANDSCAPE],
      ['1600880292203-757bb62b4baf', 'Conferences', SQUARE],
      ['1553877522-43269d4ea984', 'Product Launches', LANDSCAPE],
    ]),
  },
  {
    slug: 'events',
    title: 'Events',
    tagline: 'Moments & Celebrations',
    description:
      'Event photography for celebrations, launches, concerts and cultural shows — every highlight, documented beautifully.',
    service: null,
    cover: unsplash('1492684223066-81342ee5ff30', { ratio: 3 / 4, alt: 'Confetti falling over a crowd at a celebration' }),
    hero: unsplash('1540575467063-178a50c2df87', { ratio: 16 / 9, alt: 'Audience at a conference event' }),
    photos: placeholders('Event', [
      ['1492684223066-81342ee5ff30', 'Celebrations', LANDSCAPE],
      ['1540575467063-178a50c2df87', 'Corporate Events', PORTRAIT],
      ['1429962714451-bb934ecdc4ec', 'Concerts', LANDSCAPE],
      ['1530023367847-a683933f4172', 'Festivals', TALL],
      ['1492684223066-81342ee5ff30', 'Birthday Parties', SQUARE],
      ['1540575467063-178a50c2df87', 'Product Launches', LANDSCAPE],
      ['1429962714451-bb934ecdc4ec', 'Award Nights', PORTRAIT],
      ['1530023367847-a683933f4172', 'Cultural Shows', LANDSCAPE],
      ['1492684223066-81342ee5ff30', 'Sports Events', TALL],
      ['1540575467063-178a50c2df87', 'Galas', LANDSCAPE],
      ['1429962714451-bb934ecdc4ec', 'Fashion Shows', SQUARE],
      ['1530023367847-a683933f4172', 'Exhibitions', PORTRAIT],
    ]),
  },
];

export const categories = defaultCategories.map((category) => applyCategory(category, published));

export const getCategory = (slug) => categories.find((c) => c.slug === slug) ?? null;

/** Photos shown in the homepage WebGL gallery; each links to its category. */
const byDefault = (slug, index) => defaultCategories.find((c) => c.slug === slug).photos[index];
export const defaultFeatured = [
  { category: 'wedding', photo: byDefault('wedding', 0) },
  { category: 'interior', photo: byDefault('interior', 0) },
  { category: 'product', photo: byDefault('product', 0) },
  { category: 'corporate', photo: byDefault('corporate', 0) },
  { category: 'events', photo: byDefault('events', 0) },
  { category: 'wedding', photo: byDefault('wedding', 4) },
  { category: 'interior', photo: byDefault('interior', 2) },
  { category: 'events', photo: byDefault('events', 2) },
].map((item) => ({ ...item, label: getCategory(item.category).title }));

export const featured = publishedFeatured(published, categories) ?? defaultFeatured;
