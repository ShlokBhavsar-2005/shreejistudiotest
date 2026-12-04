import { GENERAL_ALBUM } from '../../cms/schema.js';
import { defaultPortrait } from '../../content/about.js';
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
    </div>
  );
}
