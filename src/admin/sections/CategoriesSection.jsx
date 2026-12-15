import { useState } from 'react';
import { defaultCategories as categories } from '../../content/portfolio.js';
import { cx, useAdmin } from '../AdminContext.js';
import PhotoListField from '../components/PhotoListField.jsx';
import SlotField from '../components/SlotField.jsx';

const blank = () => ({ cover: null, hero: null, photos: [] });

export default function CategoriesSection() {
  const { draft } = useAdmin();
  const [slug, setSlug] = useState(categories[0].slug);
  const category = categories.find((c) => c.slug === slug);
  const entry = draft.content.categories[slug] ?? blank();

  const edit = (recipe) =>
    draft.update((c) => {
      c.categories[slug] ??= blank();
      recipe(c.categories[slug]);
    });

  return (
    <div className="adm-categories">
      <nav className="adm-subnav" aria-label="Categories">
        {categories.map((c) => {
          const count = draft.content.categories[c.slug]?.photos.length ?? 0;
          return (
            <button key={c.slug} type="button" className={cx(slug === c.slug && 'is-active')} aria-current={slug === c.slug ? 'true' : undefined} onClick={() => setSlug(c.slug)}>
              {c.title}
              <span className="adm-count">{count || ''}</span>
            </button>
          );
        })}
      </nav>

      <div className="adm-stack" key={slug}>
        <div className="adm-pair">
          <SlotField
            label="Cover"
            hint="The tall photo on this category's card in the Portfolio section."
            album={slug}
            aspect="3 / 4"
            value={entry.cover}
            fallback={category.cover}
            onChange={(slot) =>
              edit((e) => {
                e.cover = slot;
              })
            }
          />
          <SlotField
            label="Header background"
            hint="The photo behind the title when the category page is opened."
            album={slug}
            aspect="16 / 9"
            value={entry.hero}
            fallback={category.hero}
            onChange={(slot) =>
              edit((e) => {
                e.hero = slot;
              })
            }
          />
        </div>

        <PhotoListField
          label={`${category.title} gallery`}
          hint="The photos on the category page, in this order. Upload from your computer (or drop files here), or add photos you uploaded elsewhere. Drag or use the arrows to reorder."
          album={slug}
          uploadTarget={{ gallery: slug }}
          pickerLabel="Choose from uploaded photos"
          items={entry.photos.map((id) => ({ id }))}
          fallbackPhotos={entry.photos.length ? [] : category.photos}
          onChange={(next) =>
            edit((e) => {
              e.photos = next.map((i) => i.id);
            })
          }
          onAdd={(ids) =>
            edit((e) => {
              e.photos.push(...ids.filter((id) => !e.photos.includes(id)));
            })
          }
          removeFrom={(c, ids) => {
            const list = c.categories[slug];
            list.photos = list.photos.filter((id) => !ids.includes(id));
          }}
        />
      </div>
    </div>
  );
}
