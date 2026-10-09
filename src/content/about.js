import { slotPhoto } from '../cms/apply.js';
import { unsplash } from '../lib/photo-source.js';
import published from './published.js';

export const defaultPortrait = unsplash('1516035069371-29a1b244cc32', {
  ratio: 4 / 5,
  alt: 'A camera and lenses on a dark table',
});

export const about = {
  label: 'The Artist',
  name: 'Chirag Bhavsar',
  bio:
    'For over two decades, Chirag Bhavsar has been the silent witness to life’s most profound moments. Not just a photographer — a storyteller who understands that the real magic lies not in the equipment, but in the trust between artist and subject. Every photograph is a collaboration, every frame a conversation, every image a memory made permanent.',
  // Set from the dashboard; this placeholder shows until a portrait is published.
  portrait: slotPhoto(published, published?.content?.about?.portrait) ?? defaultPortrait,
};
