import { GENERAL_ALBUM } from '../../cms/schema.js';
import { defaultHero } from '../../content/home.js';
import { categories, defaultFeatured } from '../../content/portfolio.js';
import { useAdmin } from '../AdminContext.js';
import PhotoListField from '../components/PhotoListField.jsx';
import SlotField from '../components/SlotField.jsx';

export default function HomeSection() {
  const { draft } = useAdmin();
  const { content, update } = draft;

  // Keys stay stable while reordering because a photo can appear only once.
  const items = content.featured.map((item) => ({ id: item.photo, key: item.photo, category: item.category }));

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
        hint="The curved strip under the hero. Each photo opens its category (set automatically from its album; change it below). 6–12 photos work best."
        album="all"
        items={items}
        fallbackPhotos={content.featured.length ? [] : defaultFeatured.map((f) => f.photo)}
        onChange={(next) =>
          update((c) => {
            c.featured = next.map((item) => ({ photo: item.id, category: item.category }));
          })
        }
        onAdd={(ids) =>
          update((c) => {
            ids
              .filter((id) => !c.featured.some((f) => f.photo === id))
              .forEach((id) => c.featured.push({ photo: id, category: guessCategory(c, id) }));
          })
        }
        renderExtra={(item, i) => (
          <select
            className="adm-input adm-input--small"
            value={item.category}
            aria-label={`Category opened by photo ${i + 1}`}
            onChange={(e) =>
              update((c) => {
                c.featured[i].category = e.target.value;
              })
            }
          >
            {categories.map((cat) => (
              <option key={cat.slug} value={cat.slug}>
                Opens {cat.title}
              </option>
            ))}
          </select>
        )}
      />
    </div>
  );
}

/** Link a new gallery photo to its album's category, else a category it's used in. */
function guessCategory(content, id) {
  const album = content.photos[id]?.album;
  if (categories.some((c) => c.slug === album)) return album;
  const found = Object.entries(content.categories).find(([, c]) => c.photos.includes(id) || c.cover?.photo === id || c.hero?.photo === id);
  return found?.[0] ?? categories[0].slug;
}
