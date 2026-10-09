import { useState } from 'react';
import Photo from '../../components/Photo/Photo.jsx';
import { libraryPhoto, useAdmin } from '../AdminContext.js';
import PhotoPicker from './PhotoPicker.jsx';

/**
 * One photo slot (a cover, a header background…). Shows the photo cropped the
 * way the site will crop it; tapping the preview sets the point that stays in
 * view. Without a choice, the site keeps its default photo (shown dimmed).
 *
 * @param {{ photo: string, focus: number[] } | null} value
 */
export default function SlotField({ label, hint, album, aspect = '16 / 9', value, fallback, onChange }) {
  const { draft } = useAdmin();
  const [picking, setPicking] = useState(false);
  const photo = value ? libraryPhoto(draft.content, value.photo, value.focus) : null;
  const focus = value?.focus ?? [50, 50];

  const setFocus = (event) => {
    if (!value) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.round(((event.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((event.clientY - rect.top) / rect.height) * 100);
    onChange({ ...value, focus: [x, y] });
  };

  return (
    <div className="adm-slot">
      <div className="adm-slot-head">
        <h3>{label}</h3>
        {hint && <p>{hint}</p>}
      </div>
      <div
        className={value ? 'adm-slot-preview is-set' : 'adm-slot-preview'}
        // At most ~380px tall, so portrait slots don't fill the screen.
        style={{ aspectRatio: aspect, width: `min(100%, calc(380px * (${aspect})))` }}
        onClick={setFocus}
        role={value ? 'button' : undefined}
        tabIndex={value ? 0 : undefined}
        aria-label={value ? `${label}: tap to choose the part of the photo that stays in view` : undefined}
        onKeyDown={(e) => {
          if (!value) return;
          const moves = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] };
          const move = moves[e.key];
          if (!move) return;
          e.preventDefault();
          onChange({ ...value, focus: [Math.min(100, Math.max(0, focus[0] + move[0])), Math.min(100, Math.max(0, focus[1] + move[1]))] });
        }}
      >
        {photo ? (
          <>
            <Photo photo={photo} fill sizes="(max-width: 700px) 90vw, 420px" />
            <span className="adm-focus" style={{ left: `${focus[0]}%`, top: `${focus[1]}%` }} aria-hidden="true" />
          </>
        ) : fallback ? (
          <>
            <Photo photo={fallback} fill sizes="(max-width: 700px) 90vw, 420px" className="is-default" />
            <span className="adm-slot-tag">Default photo</span>
          </>
        ) : (
          <span className="adm-slot-tag">No photo</span>
        )}
      </div>
      <div className="adm-slot-actions">
        <button type="button" className="adm-btn" onClick={() => setPicking(true)}>
          {value ? 'Change' : 'Choose photo'}
        </button>
        {value && (
          <button type="button" className="adm-btn adm-btn--ghost" onClick={() => onChange(null)}>
            Use default
          </button>
        )}
        {value && <span className="adm-slot-tip">Tap the photo to set the focus point</span>}
      </div>
      <PhotoPicker
        open={picking}
        title={`Choose: ${label}`}
        album={album}
        onClose={() => setPicking(false)}
        onPick={([id]) => onChange({ photo: id, focus: value?.photo === id ? focus : [50, 50] })}
      />
    </div>
  );
}
