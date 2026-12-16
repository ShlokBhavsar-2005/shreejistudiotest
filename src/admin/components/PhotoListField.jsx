import { useState } from 'react';
import Photo from '../../components/Photo/Photo.jsx';
import { photoUsage, removePhotosFrom } from '../../cms/schema.js';
import { cx, libraryPhoto, usageLabels, useAdmin } from '../AdminContext.js';
import FrameEditor from './FrameEditor.jsx';
import PhotoPicker from './PhotoPicker.jsx';
import UploadButton from './UploadButton.jsx';
import { PendingTiles } from './UploadProgress.jsx';

const move = (list, from, to) => {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};
const plural = (n) => `${n} photo${n === 1 ? '' : 's'}`;
const hasFiles = (event) => [...event.dataTransfer.types].includes('Files');

/**
 * An ordered list of photos (a category gallery, the circular gallery): upload
 * into it (button or by dropping files), add photos uploaded elsewhere, reorder
 * by dragging or with the arrows, and delete one photo or several at once.
 *
 * Deleting takes a photo out of this list; a photo that was uploaded here and
 * appears nowhere else is deleted for good, since no other page would show it.
 *
 * @param {{ id: string, focus?: number[], zoom?: number }[]} items
 * @param album         album uploads go into
 * @param uploadTarget  tells the upload queue which list new photos join
 * @param frameAspect   when set, photos are cropped to this shape and can be adjusted (focus, zoom)
 * @param removeFrom    (content, ids) => void — takes photos out of this list
 */
export default function PhotoListField({
  label,
  hint,
  album,
  uploadTarget,
  frameAspect,
  pickerAlbum = album,
  pickerUploads = true,
  pickerLabel,
  items,
  onChange,
  onAdd,
  removeFrom,
  fallbackPhotos = [],
}) {
  const { draft, queue, notify } = useAdmin();
  const [adjusting, setAdjusting] = useState(null);
  const [picking, setPicking] = useState(false);
  const [dragFrom, setDragFrom] = useState(null);
  const [dragOver, setDragOver] = useState(null);
  const [dropping, setDropping] = useState(false);
  // Ids ticked for deleting, or null when not selecting.
  const [checked, setChecked] = useState(null);
  const selecting = checked !== null && items.length > 0;

  const drop = (to) => {
    if (dragFrom !== null && dragFrom !== to) onChange(move(items, dragFrom, to));
    setDragFrom(null);
    setDragOver(null);
  };

  const remove = (ids) => {
    // Try it on a copy first, to say exactly what will happen.
    const after = removePhotosFrom(structuredClone(draft.content), ids, album, removeFrom);
    const shared = ids.filter((id) => after.photos[id]);
    const gone = ids.length - shared.length;
    const elsewhere = [...new Set(shared.flatMap((id) => photoUsage(after, id, usageLabels)))];
    const kept = shared.length && `${gone ? `${plural(shared.length)} will only be taken out of here` : 'Taken out of here'}${elsewhere.length ? ` — still used in: ${elsewhere.join(', ')}` : ', and can be added again'}.`;
    if ((gone || ids.length > 1) && !window.confirm([gone ? `Delete ${plural(gone)}?` : `Remove ${plural(ids.length)}?`, kept, 'The website changes when you publish.'].filter(Boolean).join('\n\n'))) return;
    draft.update((c) => removePhotosFrom(c, ids, album, removeFrom));
    notify(gone ? `${plural(ids.length)} removed — publish to update the website` : kept);
    setChecked(null);
  };

  const toggle = (id) => setChecked((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  return (
    <div
      className={cx('adm-list', dropping && 'is-dropping')}
      onDragOver={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        setDropping(true);
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget) && setDropping(false)}
      onDrop={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        setDropping(false);
        queue.add(e.dataTransfer.files, { album, target: uploadTarget });
      }}
    >
      <div className="adm-slot-head">
        <h3>
          {label} <span className="adm-count">{items.length || ''}</span>
        </h3>
        {hint && <p>{hint}</p>}
      </div>

      <div className="adm-slot-actions">
        {selecting ? (
          <>
            <button type="button" className="adm-btn adm-btn--danger" disabled={!checked.length} onClick={() => remove(checked)}>
              Delete {checked.length || ''}
            </button>
            <button type="button" className="adm-btn" onClick={() => setChecked(items.map((i) => i.id))}>
              Select all
            </button>
            <button type="button" className="adm-btn adm-btn--ghost" onClick={() => setChecked(null)}>
              Cancel
            </button>
          </>
        ) : (
          <>
            <UploadButton album={album} target={uploadTarget} className="adm-btn adm-btn--primary" label="Upload from computer" />
            <button type="button" className="adm-btn" onClick={() => setPicking(true)}>
              {pickerLabel}
            </button>
            {items.length > 1 && (
              <button type="button" className="adm-btn adm-btn--ghost" onClick={() => setChecked([])}>
                Select
              </button>
            )}
          </>
        )}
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

      <ol className="adm-thumbs" role="list">
        {items.map((item, i) => {
          const entry = libraryPhoto(draft.content, item.id, item.focus);
          const photo = entry && { ...entry, zoom: item.zoom };
          const shape = frameAspect ? { aspectRatio: frameAspect } : undefined;
          const isChecked = selecting && checked.includes(item.id);
          const media = (
            <>
              {photo ? <Photo photo={photo} fill sizes="140px" /> : <span className="adm-missing">Missing</span>}
              <span className="adm-thumb-index">{i + 1}</span>
              {frameAspect && !selecting && <span className="adm-thumb-adjust">Adjust</span>}
              {selecting && <span className={cx('adm-check', isChecked && 'is-on')} aria-hidden="true" />}
            </>
          );
          return (
            <li
              key={item.id}
              className={cx('adm-thumb', ((dragFrom !== null && dragOver === i) || isChecked) && 'is-drop-target', dragFrom === i && 'is-dragging')}
              draggable={!selecting}
              onDragStart={(e) => {
                setDragFrom(i);
                e.dataTransfer.effectAllowed = 'move';
              }}
              onDragOver={(e) => {
                if (dragFrom === null) return;
                e.preventDefault();
                setDragOver(i);
              }}
              onDragLeave={() => setDragOver((v) => (v === i ? null : v))}
              onDrop={(e) => {
                if (dragFrom === null) return;
                e.preventDefault();
                drop(i);
              }}
              onDragEnd={() => {
                setDragFrom(null);
                setDragOver(null);
              }}
            >
              {selecting ? (
                <button type="button" className="adm-thumb-media" style={shape} aria-pressed={isChecked} aria-label={`Select photo ${i + 1}`} onClick={() => toggle(item.id)}>
                  {media}
                </button>
              ) : (
                <>
                  {frameAspect && photo ? (
                    <button type="button" className="adm-thumb-media" style={shape} aria-label={`Adjust photo ${i + 1}`} onClick={() => setAdjusting(item.id)}>
                      {media}
                    </button>
                  ) : (
                    <div className="adm-thumb-media">{media}</div>
                  )}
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
                    <button type="button" className="adm-icon-btn adm-icon-btn--danger" onClick={() => remove([item.id])} aria-label={`Delete photo ${i + 1}`}>
                      ✕
                    </button>
                  </div>
                </>
              )}
            </li>
          );
        })}
        <PendingTiles album={album} className="adm-thumb-media" />
      </ol>

      {adjusting && draft.content.photos[adjusting] && (
        <FrameEditor
          key={adjusting}
          photo={draft.content.photos[adjusting]}
          aspect={frameAspect}
          value={items.find((item) => item.id === adjusting) ?? {}}
          onSave={(frame) => onChange(items.map((item) => (item.id === adjusting ? { ...item, ...frame } : item)))}
          onClose={() => setAdjusting(null)}
        />
      )}
      <PhotoPicker
        open={picking}
        multiple
        album={pickerAlbum}
        uploads={pickerUploads}
        title={`${pickerLabel}: ${label}`}
        exclude={items.map((i) => i.id)}
        onClose={() => setPicking(false)}
        onPick={onAdd}
      />
    </div>
  );
}
