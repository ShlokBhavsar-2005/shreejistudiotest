import { GENERAL_ALBUM } from '../../cms/schema.js';
import { defaultHero } from '../../content/home.js';
import { defaultFeatured } from '../../content/portfolio.js';
import { useAdmin } from '../AdminContext.js';
import PhotoListField from '../components/PhotoListField.jsx';
import SlotField from '../components/SlotField.jsx';

export default function HomeSection() {
  const { draft } = useAdmin();
  const { content, update } = draft;

  // Keys stay stable while reordering because a photo can appear only once.
  const items = content.featured.map((item) => ({ id: item.photo, key: item.photo }));

  return (
    <div className="adm-stack">
      <SlotField
        label="Homepage hero"
        hint="The full-screen photo at the very top of the homepage."
        album={GENERAL_ALBUM}
        aspect="16 / 9"
        value={content.home.hero}
        fallback={defaultHero}
        onChange={(slot) =>
          update((c) => {
            c.home.hero = slot;
          })
        }
      />

      <PhotoListField
        label="Circular gallery"
        hint="The photos floating in the curved strip under the hero, in this order. Tapping one shows it larger. 6–12 photos work best."
        album="all"
        items={items}
        fallbackPhotos={content.featured.length ? [] : defaultFeatured.map((f) => f.photo)}
        onChange={(next) =>
          update((c) => {
            c.featured = next.map((item) => ({ photo: item.id }));
          })
        }
        onAdd={(ids) =>
          update((c) => {
            ids.filter((id) => !c.featured.some((f) => f.photo === id)).forEach((id) => c.featured.push({ photo: id }));
          })
        }
      />
    </div>
  );
}
