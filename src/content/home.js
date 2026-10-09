import { slotPhoto } from '../cms/apply.js';
import { local } from '../lib/photo-source.js';
import published from './published.js';

export const defaultHero = local('home/chirag-with-camera.jpg', {
  alt: 'Chirag Bhavsar photographing with a telephoto lens, in black and white',
});

export const home = {
  // Full-screen photo at the top of the homepage, above the featured gallery.
  hero: slotPhoto(published, published?.content?.home?.hero) ?? defaultHero,
};
