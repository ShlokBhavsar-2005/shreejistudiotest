import { useEffect, useMemo, useRef, useState } from 'react';
import Photo from '../../components/Photo/Photo.jsx';
import { GENERAL_ALBUM, removePhoto, usedPhotoIds } from '../../cms/schema.js';
import { ALBUMS, albumOf, cx, libraryPhoto, useAdmin } from '../AdminContext.js';
import { ACTIVE_STATUSES } from '../processing/uploadQueue.js';
import { useUploadJobs } from '../useUploadJobs.js';
import UploadButton from './UploadButton.jsx';
import { PendingTiles } from './UploadProgress.jsx';

const ALL = 'all';

/**
 * Modal browser of every uploaded photo, opened on the album that fits where the photo goes
 * (a category's own photos, Homepage & About…), with tabs to switch.
 * "All" groups photos under album headings. Single mode picks one photo;
 * multiple mode toggles a selection. New uploads go into the album shown (unless
 * `uploads` is off). Photos the site doesn't use can be deleted here.
 */
export default function PhotoPicker({ open, title, album = ALL, multiple = false, uploads = true, exclude = [], onPick, onClose }) {
  const { draft } = useAdmin();
  const dialogRef = useRef(null);
  const [view, setView] = useState(album);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState([]);
  const uploading = useUploadJobs().some((job) => ACTIVE_STATUSES.includes(job.status));

  useEffect(() => {
    const dialog = dialogRef.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const all = useMemo(() => Object.values(draft.content.photos), [draft.content.photos]);
  const counts = useMemo(() => {
    const map = { [ALL]: all.length };
    all.forEach((p) => {
      const id = albumOf(p);
      map[id] = (map[id] ?? 0) + 1;
    });
    return map;
  }, [all]);

  const used = useMemo(() => usedPhotoIds(draft.content), [draft.content]);
  const q = query.trim().toLowerCase();
  const matches = all
    .filter((p) => view === ALL || albumOf(p) === view)
    .filter((p) => !q || `${p.name} ${p.caption} ${p.alt}`.toLowerCase().includes(q))
    .sort((a, b) => (b.uploadedAt ?? '').localeCompare(a.uploadedAt ?? ''));
  const groups =
    view === ALL
      ? ALBUMS.map((a) => ({ ...a, photos: matches.filter((p) => albumOf(p) === a.id) })).filter((g) => g.photos.length)
      : [{ id: view, photos: matches }];

  const close = () => {
    setSelected([]);
    setQuery('');
    setView(album);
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

  const tile = (p) => {
    const added = exclude.includes(p.id);
    const order = selected.indexOf(p.id);
    return (
      <li key={p.id} className="adm-tile">
        <button
          type="button"
          className={cx('adm-pick', order >= 0 && 'is-selected', added && 'is-used')}
          onClick={() => choose(p.id)}
          aria-pressed={multiple ? order >= 0 : undefined}
          title={p.name}
        >
          <Photo photo={libraryPhoto(draft.content, p.id)} sizes="160px" fill />
          {order >= 0 && <span className="adm-pick-badge">{order + 1}</span>}
          {added && order < 0 && <span className="adm-pick-note">Already added</span>}
        </button>
        {!used.has(p.id) && order < 0 && (
          <button
            type="button"
            className="adm-tile-delete"
            aria-label={`Delete ${p.name}`}
            title="Not used on the site — delete"
            onClick={() => window.confirm(`Delete “${p.name}”? It isn’t used anywhere on the site.`) && draft.update((c) => removePhoto(c, p.id))}
          >
            ✕
          </button>
        )}
      </li>
    );
  };

  const uploadAlbum = view === ALL ? (album === ALL ? GENERAL_ALBUM : album) : view;
  const uploadLabel = ALBUMS.find((a) => a.id === uploadAlbum)?.label;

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
          <nav className="adm-albums adm-albums--picker" aria-label="Where the photos are from">
            {[{ id: ALL, label: 'All' }, ...ALBUMS.filter((a) => counts[a.id] || a.id === album)].map((a) => (
              <button key={a.id} type="button" aria-pressed={view === a.id} onClick={() => setView(a.id)}>
                {a.label} <span className="adm-count">{counts[a.id] ?? 0}</span>
              </button>
            ))}
          </nav>
          <div className="adm-picker-tools">
            <input
              type="search"
              className="adm-input"
              placeholder="Search by file name"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search photos"
            />
            {uploads && <UploadButton album={uploadAlbum} label={`Upload to ${uploadLabel}`} />}
          </div>
          <div className="adm-picker-body">
            {matches.length === 0 && !uploading ? (
              <p className="adm-empty">
                {q
                  ? 'No photos match that search.'
                  : view === ALL
                    ? 'No photos yet — upload some in Categories first.'
                    : 'No photos here yet — upload some, or look under another tab.'}
              </p>
            ) : (
              (groups.length ? groups : [{ id: view, photos: [] }]).map((group, i) => (
                <section key={group.id} className="adm-picker-group">
                  {view === ALL && group.label && <h3>{group.label}</h3>}
                  <ul className="adm-picker-grid" role="list">
                    {i === 0 && <PendingTiles album={view === ALL ? null : view} />}
                    {group.photos.map(tile)}
                  </ul>
                </section>
              ))
            )}
          </div>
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
