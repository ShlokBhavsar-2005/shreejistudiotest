import { CIRCULAR_ALBUM, MAX_FEATURED } from '../../cms/schema.js';
import { defaultFeatured } from '../../content/portfolio.js';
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
      hint="The photos moving in the curved strip on the homepage, in this order. Upload from your computer, or choose photos already in your categories (they stay there too). 6–12 photos work best."
      album={CIRCULAR_ALBUM}
      uploadTarget={{ circular: true }}
      pickerAlbum="all"
      pickerUploads={false}
      pickerLabel="Choose from categories"
      items={content.featured.map((item) => ({ id: item.photo }))}
      fallbackPhotos={content.featured.length ? [] : defaultFeatured.map((f) => f.photo)}
      onChange={(next) =>
        update((c) => {
          c.featured = next.map((item) => ({ photo: item.id }));
        })
      }
      onAdd={add}
      removeFrom={(c, ids) => {
        c.featured = c.featured.filter((f) => !ids.includes(f.photo));
      }}
    />
  );
}
