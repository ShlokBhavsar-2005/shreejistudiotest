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
  bio: [
    'For over two decades, Chirag Bhavsar has been a silent witness to life’s most meaningful moments, capturing them in a way that turns them into memories people can cherish for years to come. Based in Ahmedabad, he has worked across a wide range of photography, including weddings, events, corporate events, products, interiors, commercial photography, portraits, and newborn and baby photography.',
    'With over 1,000 weddings and 2,000+ projects to his name, he understands that every client and every occasion is different. He takes the time to understand what each client wants and works accordingly, making sure the photographs reflect their vision and the moments that matter most to them.',
  ],
  // Set from the dashboard; this placeholder shows until a portrait is published.
  portrait: slotPhoto(published, published?.content?.about?.portrait) ?? defaultPortrait,
};
