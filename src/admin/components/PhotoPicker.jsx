import { useEffect, useMemo, useRef, useState } from 'react';
import Photo from '../../components/Photo/Photo.jsx';
import { cx, libraryPhoto, useAdmin } from '../AdminContext.js';
import UploadButton from './UploadButton.jsx';

/**
 * Modal library browser. Single mode picks one photo; multiple mode toggles a
 * selection. New uploads appear here as soon as they finish processing.
 */
export default function PhotoPicker({ open, title, multiple = false, exclude = [], onPick, onClose }) {
  const { draft } = useAdmin();
  const dialogRef = useRef(null);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState([]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const photos = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Object.values(draft.content.photos)
      .filter((p) => !q || `${p.name} ${p.caption} ${p.alt}`.toLowerCase().includes(q))
      .sort((a, b) => (b.uploadedAt ?? '').localeCompare(a.uploadedAt ?? ''));
  }, [draft.content.photos, query]);

  const close = () => {
    setSelected([]);
    setQuery('');
    onClose();
  };

  const choose = (id) => {
    if (!multiple) {
      onPick([id]);
      close();
      return;
    }
    setSelected((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));
  };

  return (
    <dialog ref={dialogRef} className="adm-dialog adm-picker" onClose={close} aria-label={title}>
      {open && (
        <>
          <header className="adm-dialog-head">
            <h2>{title}</h2>
            <button type="button" className="adm-icon-btn" onClick={close} aria-label="Close">
              ✕
            </button>
          </header>
          <div className="adm-picker-tools">
            <input
              type="search"
              className="adm-input"
              placeholder="Search by file name or caption"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search photos"
            />
            <UploadButton label="Upload new" />
          </div>
          {photos.length === 0 ? (
            <p className="adm-empty">{query ? 'No photos match that search.' : 'No photos yet — upload some first.'}</p>
          ) : (
            <ul className="adm-picker-grid" role="list">
              {photos.map((p) => {
                const used = exclude.includes(p.id);
                const order = selected.indexOf(p.id);
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      className={cx('adm-pick', order >= 0 && 'is-selected', used && 'is-used')}
                      onClick={() => choose(p.id)}
                      aria-pressed={multiple ? order >= 0 : undefined}
                      title={p.name}
                    >
                      <Photo photo={libraryPhoto(draft.content, p.id)} sizes="160px" fill />
                      {order >= 0 && <span className="adm-pick-badge">{order + 1}</span>}
                      {used && order < 0 && <span className="adm-pick-note">Already added</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {multiple && (
            <footer className="adm-dialog-foot">
              <span>{selected.length ? `${selected.length} selected` : 'Tap photos to select them'}</span>
              <button
                type="button"
                className="adm-btn adm-btn--primary"
                disabled={!selected.length}
                onClick={() => {
                  onPick(selected);
                  close();
                }}
              >
                Add {selected.length || ''} {selected.length === 1 ? 'photo' : 'photos'}
              </button>
            </footer>
          )}
        </>
      )}
    </dialog>
  );
}
