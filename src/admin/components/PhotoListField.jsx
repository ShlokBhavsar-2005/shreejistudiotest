import { useState } from 'react';
import Photo from '../../components/Photo/Photo.jsx';
import { cx, libraryPhoto, useAdmin } from '../AdminContext.js';
import PhotoPicker from './PhotoPicker.jsx';
import UploadButton from './UploadButton.jsx';
import { PendingTiles } from './UploadProgress.jsx';

const move = (list, from, to) => {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};

/**
 * An ordered list of photos (a category gallery, the circular gallery).
 * Reorder by dragging (mouse) or with the arrow buttons (touch, keyboard).
 *
 * @param {{ id: string, key?: string }[]} items  photo ids, with optional extra UI per item
 * @param renderExtra  optional per-item controls (e.g. the category of a gallery photo)
 * @param album         album the picker opens on
 * @param uploadTarget  when set, an "Upload photos" button uploads straight into this list
 */
export default function PhotoListField({
  label,
  hint,
  album,
  uploadTarget,
  items,
  onChange,
  onAdd,
  fallbackPhotos = [],
  renderExtra,
  addLabel = 'Add photos',
}) {
  const { draft } = useAdmin();
  const [picking, setPicking] = useState(false);
  const [dragFrom, setDragFrom] = useState(null);
  const [dragOver, setDragOver] = useState(null);

  const drop = (to) => {
    if (dragFrom !== null && dragFrom !== to) onChange(move(items, dragFrom, to));
    setDragFrom(null);
    setDragOver(null);
  };

  return (
    <div className="adm-list">
      <div className="adm-slot-head">
        <h3>
          {label} <span className="adm-count">{items.length || ''}</span>
        </h3>
        {hint && <p>{hint}</p>}
      </div>

      {items.length === 0 && fallbackPhotos.length > 0 && (
        <div className="adm-defaults">
          <p>Showing {fallbackPhotos.length} default placeholder photos until you add your own.</p>
          <ul className="adm-thumbs is-default" role="list">
            {fallbackPhotos.slice(0, 12).map((photo, i) => (
              <li key={i} className="adm-thumb">
                <Photo photo={photo} fill sizes="120px" />
              </li>
            ))}
          </ul>
        </div>
      )}

      {(items.length > 0 || uploadTarget) && (
        <ol className="adm-thumbs" role="list">
          {items.map((item, i) => {
            const photo = libraryPhoto(draft.content, item.id);
            return (
              <li
                key={item.key ?? item.id}
                className={cx('adm-thumb', dragOver === i && 'is-drop-target', dragFrom === i && 'is-dragging')}
                draggable
                onDragStart={(e) => {
                  setDragFrom(i);
                  e.dataTransfer.effectAllowed = 'move';
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(i);
                }}
                onDragLeave={() => setDragOver((v) => (v === i ? null : v))}
                onDrop={(e) => {
                  e.preventDefault();
                  drop(i);
                }}
                onDragEnd={() => {
                  setDragFrom(null);
                  setDragOver(null);
                }}
              >
                <div className="adm-thumb-media">
                  {photo ? <Photo photo={photo} fill sizes="140px" /> : <span className="adm-missing">Missing</span>}
                  <span className="adm-thumb-index">{i + 1}</span>
                </div>
                {renderExtra?.(item, i)}
                <div className="adm-thumb-actions">
                  <button type="button" className="adm-icon-btn" disabled={i === 0} onClick={() => onChange(move(items, i, i - 1))} aria-label={`Move photo ${i + 1} earlier`}>
                    ←
                  </button>
                  <button
                    type="button"
                    className="adm-icon-btn"
                    disabled={i === items.length - 1}
                    onClick={() => onChange(move(items, i, i + 1))}
                    aria-label={`Move photo ${i + 1} later`}
                  >
                    →
                  </button>
                  <button type="button" className="adm-icon-btn adm-icon-btn--danger" onClick={() => onChange(items.filter((_, j) => j !== i))} aria-label={`Remove photo ${i + 1}`}>
                    ✕
                  </button>
                </div>
              </li>
            );
          })}
          {uploadTarget && <PendingTiles album={album} className="adm-thumb-media" />}
        </ol>
      )}

      <div className="adm-slot-actions">
        {uploadTarget && <UploadButton album={album} target={uploadTarget} className="adm-btn adm-btn--primary" label="Upload photos" />}
        <button type="button" className="adm-btn" onClick={() => setPicking(true)}>
          {uploadTarget ? 'Add from library' : addLabel}
        </button>
      </div>
      <PhotoPicker
        open={picking}
        multiple
        album={album}
        title={`${addLabel}: ${label}`}
        exclude={items.map((i) => i.id)}
        onClose={() => setPicking(false)}
        onPick={onAdd}
      />
    </div>
  );
}
