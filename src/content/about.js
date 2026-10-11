import { slotPhoto } from '../cms/apply.js';
import { local } from '../lib/photo-source.js';
import published from './published.js';

// Keep his face in view when the frame is cropped to the text height on desktop.
export const defaultPortrait = local('about/chirag-portrait.jpg', {
  alt: 'Black and white portrait of Chirag Bhavsar holding a Canon camera',
  focus: [50, 38],
});

export const about = {
  label: 'The Artist',
  name: 'Chirag Bhavsar',
  bio:
    'For over two decades, Chirag Bhavsar has been the silent witness to life’s most profound moments. Not just a photographer — a storyteller who understands that the real magic lies not in the equipment, but in the trust between artist and subject. Every photograph is a collaboration, every frame a conversation, every image a memory made permanent.',
  // Set from the dashboard; this placeholder shows until a portrait is published.
  portrait: slotPhoto(published, published?.content?.about?.portrait) ?? defaultPortrait,
};
