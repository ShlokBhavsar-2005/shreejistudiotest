import { CIRCULAR_ALBUM, MAX_FEATURED } from '../../cms/schema.js';
import { defaultFeatured } from '../../content/portfolio.js';
import { CARD_ASPECT } from '../../lib/frame.js';
import { useAdmin } from '../AdminContext.js';
import PhotoListField from '../components/PhotoListField.jsx';

/** The curved, moving strip of photos on the homepage. */
export default function CircularSection() {
  const { draft, notify } = useAdmin();
  const { content, update } = draft;

  const add = (ids) => {
    const fresh = ids.filter((id) => !content.featured.some((f) => f.photo === id));
    const room = MAX_FEATURED - content.featured.length;
    if (fresh.length > room) notify(`The circular gallery holds ${MAX_FEATURED} photos — only the first ${room} were added.`, 'error');
    update((c) => {
      c.featured.push(...fresh.slice(0, room).map((photo) => ({ photo })));
    });
  };

  return (
    <PhotoListField
      label="Circular gallery"
      hint="The photos moving in the curved strip on the homepage, in this order. Upload from your computer, or choose photos already in your categories (they stay there too). Each photo is framed automatically; tap one to adjust it. 6–12 photos work best."
      album={CIRCULAR_ALBUM}
      uploadTarget={{ circular: true }}
      frameAspect={CARD_ASPECT}
      pickerAlbum="all"
      pickerUploads={false}
      pickerLabel="Choose from categories"
      items={content.featured.map(({ photo, ...frame }) => ({ id: photo, ...frame }))}
      fallbackPhotos={content.featured.length ? [] : defaultFeatured.map((f) => f.photo)}
      onChange={(next) =>
        update((c) => {
          c.featured = next.map(({ id, ...frame }) => ({ photo: id, ...frame }));
        })
      }
      onAdd={add}
      removeFrom={(c, ids) => {
        c.featured = c.featured.filter((f) => !ids.includes(f.photo));
      }}
    />
  );
}
