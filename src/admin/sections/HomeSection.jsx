import { GENERAL_ALBUM } from '../../cms/schema.js';
import { defaultHero } from '../../content/home.js';
import { useAdmin } from '../AdminContext.js';
import SlotField from '../components/SlotField.jsx';

export default function HomeSection() {
  const { draft } = useAdmin();
  const { content, update } = draft;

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
    </div>
  );
}
