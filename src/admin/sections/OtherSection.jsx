import { GENERAL_ALBUM } from '../../cms/schema.js';
import { defaultPortrait } from '../../content/about.js';
import { defaultServices as services } from '../../content/services.js';
import { useAdmin } from '../AdminContext.js';
import SlotField from '../components/SlotField.jsx';

export default function OtherSection() {
  const { draft } = useAdmin();
  const { content, update } = draft;

  return (
    <div className="adm-stack">
      <SlotField
        label="About portrait"
        hint="The photo beside “The Artist” on the homepage."
        album={GENERAL_ALBUM}
        aspect="4 / 5"
        value={content.about.portrait}
        fallback={defaultPortrait}
        onChange={(slot) =>
          update((c) => {
            c.about.portrait = slot;
          })
        }
      />
      <div className="adm-pair">
        {services.map((service) => (
          <SlotField
            key={service.slug}
            label={`${service.title} — header`}
            hint="Background of the service page."
            album={service.category ?? GENERAL_ALBUM}
            aspect="16 / 9"
            value={content.services[service.slug]?.hero ?? null}
            fallback={service.hero}
            onChange={(slot) =>
              update((c) => {
                c.services[service.slug] = { hero: slot };
              })
            }
          />
        ))}
      </div>
    </div>
  );
}
