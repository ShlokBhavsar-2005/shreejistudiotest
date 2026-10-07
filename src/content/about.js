import { unsplash } from '../lib/photo-source.js';

export const about = {
  label: 'The Artist',
  name: 'Chirag Bhavsar',
  bio:
    'For over two decades, Chirag Bhavsar has been the silent witness to life’s most profound moments. Not just a photographer — a storyteller who understands that the real magic lies not in the equipment, but in the trust between artist and subject. Every photograph is a collaboration, every frame a conversation, every image a memory made permanent.',
  // Placeholder until a portrait of Chirag is added, e.g. local('about/chirag.jpg', { alt: 'Portrait of Chirag Bhavsar' })
  portrait: unsplash('1516035069371-29a1b244cc32', {
    ratio: 4 / 5,
    alt: 'A camera and lenses on a dark table',
  }),
};
