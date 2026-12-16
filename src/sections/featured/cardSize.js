import { CARD_ASPECT } from '../../lib/frame.js';

/** A card's height for a given gallery height (CSS px). */
export const cardHeight = (stageHeight) => stageHeight * 0.6;

/**
 * Resolution the gallery is drawn at: the screen's own, up to the point where
 * more can't be seen (phones are held closer, and have far fewer pixels to fill).
 */
export const galleryDpr = () => Math.min(window.devicePixelRatio || 1, window.innerWidth <= 768 ? 2.5 : 2);

// Stage heights match .featured-stage in Featured.css.
const STAGE = { phone: 380, desktop: 600 };
// Photos need more pixels than the card shows to stay crisp while tilted and moving…
const SPARE = 1.6;
// …up to a limit that keeps downloads and graphics memory reasonable.
const MAX_WIDTH = { phone: 960, desktop: 1600 };

/** Width of the file to load for a card. Wide or zoomed-in photos are cropped more, so they need a larger one. */
export function cardPhotoWidth({ ratio, zoom = 1, phone }) {
  const device = phone ? 'phone' : 'desktop';
  const dpr = typeof window === 'undefined' ? 1 : galleryDpr();
  const needed = cardHeight(STAGE[device]) * dpr * SPARE * Math.max(ratio, CARD_ASPECT);
  return Math.min(needed, MAX_WIDTH[device]) * zoom;
}
