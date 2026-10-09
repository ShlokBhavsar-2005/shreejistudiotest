import { useMemo, useState } from 'react';
import Photo from '../../components/Photo/Photo.jsx';
import { GENERAL_ALBUM, photoUsage, removePhoto } from '../../cms/schema.js';
import { getCategory } from '../../content/portfolio.js';
import { getService } from '../../content/services.js';
import { ALBUMS, albumLabel, albumOf, cx, libraryPhoto, useAdmin } from '../AdminContext.js';
import UploadButton from '../components/UploadButton.jsx';
import { PendingTiles } from '../components/UploadProgress.jsx';
import { useUploadJobs } from '../useUploadJobs.js';
import { ACTIVE_STATUSES } from '../processing/uploadQueue.js';

const STATUS_TEXT = {
  checking: 'Checking…',
  queued: 'Waiting…',
  processing: 'Optimizing',
  uploading: 'Uploading',
  done: 'Added to library',
  duplicate: 'Already in the library — skipped',
  failed: 'Failed',
};

const labels = {
  categoryTitle: (slug) => getCategory(slug)?.title ?? slug,
  serviceTitle: (slug) => getService(slug)?.title ?? slug,
};

/** Confirms, then removes photos from the library and every place they appear. */
function useDeletePhotos() {
  const { draft, notify } = useAdmin();
  return (ids) => {
    if (!ids.length) return false;
    const used = ids.flatMap((id) => photoUsage(draft.content, id, labels));
    const what = ids.length === 1 ? `“${draft.content.photos[ids[0]]?.name}”` : `${ids.length} photos`;
    const message = used.length
      ? `Delete ${what}?\n\nAlso removes ${ids.length === 1 ? 'it' : 'them'} from: ${[...new Set(used)].join(', ')}.\n\nThe website changes when you publish.`
      : `Delete ${what}? The website changes when you publish.`;
    if (!window.confirm(message)) return false;
    draft.update((c) => ids.forEach((id) => removePhoto(c, id)));
    notify(`${ids.length === 1 ? 'Photo' : `${ids.length} photos`} deleted — publish to update the website`);
    return true;
  };
}

function UploadQueue() {
  const { queue } = useAdmin();
  const jobs = useUploadJobs();
  if (!jobs.length) return null;
  const active = jobs.filter((j) => ACTIVE_STATUSES.includes(j.status)).length;
  const added = jobs.filter((j) => j.status === 'done').length;
  const skipped = jobs.filter((j) => j.status === 'duplicate').length;
  const finished = added + skipped;
  // Once everything is done, only failures stay listed (with Retry).
  const shown = active ? jobs : jobs.filter((j) => j.status === 'failed');

  return (
    <section className="adm-queue" aria-label="Uploads">
      <header>
        <span>
          {active ? (
            <>
              <span className="adm-spinner" aria-hidden="true" /> Uploading — {finished} of {jobs.length} done. Keep this tab open; you can keep working.
            </>
          ) : (
            `${added} photo${added === 1 ? '' : 's'} added${skipped ? ` · ${skipped} already in the library` : ''}${shown.length ? ` · ${shown.length} failed` : ''}`
          )}
        </span>
        {!active && (
          <button type="button" className="adm-btn adm-btn--ghost" onClick={() => queue.clearFinished()}>
            Clear list
          </button>
        )}
      </header>
      <ul role="list" hidden={!shown.length}>
        {shown.map((job) => {
          const pct = job.progress ? Math.round((job.progress.done / job.progress.total) * 100) : 0;
          const moving = job.status === 'processing' || job.status === 'uploading';
          return (
            <li key={job.key} className={cx('adm-job', `is-${job.status}`)}>
              <span className="adm-job-name" title={job.name}>
                {job.name}
              </span>
              <span className="adm-job-status">
                {STATUS_TEXT[job.status]}
                {moving && job.progress && ` · ${pct}%`}
                {job.error && ` — ${job.error}`}
              </span>
              {moving && <span className="adm-job-bar" style={{ '--pct': `${pct}%` }} aria-hidden="true" />}
              {job.status === 'failed' && (
                <button type="button" className="adm-btn adm-btn--ghost" onClick={() => queue.retry(job.key)}>
                  Retry
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function PhotoDetails({ id, onClose }) {
  const { draft } = useAdmin();
  const deletePhotos = useDeletePhotos();
  const photo = draft.content.photos[id];
  if (!photo) return null;
  const uses = photoUsage(draft.content, id, labels);

  const setField = (field) => (e) =>
    draft.update((c) => {
      c.photos[id][field] = e.target.value;
    });

  return (
    <aside className="adm-details" aria-label="Photo details">
      <div className="adm-details-media" style={{ aspectRatio: `${photo.width} / ${photo.height}` }}>
        <Photo photo={libraryPhoto(draft.content, id)} fill fit="contain" sizes="(max-width: 900px) 90vw, 360px" />
      </div>
      <dl className="adm-meta">
        <div>
          <dt>File</dt>
          <dd title={photo.name}>{photo.name}</dd>
        </div>
        <div>
          <dt>Size</dt>
          <dd>
            {photo.width} × {photo.height}px
          </dd>
        </div>
      </dl>
      <label className="adm-field">
        <span>Album</span>
        <select className="adm-input" value={albumOf(photo)} onChange={setField('album')}>
          {ALBUMS.map((a) => (
            <option key={a.id} value={a.id}>
              {a.label}
            </option>
          ))}
        </select>
      </label>
      <label className="adm-field">
        <span>Caption (shown in the gallery)</span>
        <input className="adm-input" value={photo.caption} maxLength={120} onChange={setField('caption')} placeholder="e.g. First Dance" />
      </label>
      <label className="adm-field">
        <span>Description for Google &amp; screen readers</span>
        <textarea className="adm-input" rows={2} value={photo.alt} maxLength={250} onChange={setField('alt')} placeholder="e.g. Bride and groom dancing under string lights" />
      </label>
      <div className="adm-usage">
        <span>Used in</span>
        {uses.length ? (
          <ul role="list">
            {uses.map((u) => (
              <li key={u}>{u}</li>
            ))}
          </ul>
        ) : (
          <p>Not used anywhere yet</p>
        )}
      </div>
      <div className="adm-details-actions">
        <button type="button" className="adm-btn adm-btn--ghost" onClick={onClose}>
          Done
        </button>
        <button type="button" className="adm-btn adm-btn--danger" onClick={() => deletePhotos([id]) && onClose()}>
          Delete photo
        </button>
      </div>
    </aside>
  );
}

export default function LibrarySection() {
  const { draft, queue, notify } = useAdmin();
  const deletePhotos = useDeletePhotos();
  const [selected, setSelected] = useState(null);
  const [selecting, setSelecting] = useState(false);
  const [checked, setChecked] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [filter, setFilter] = useState('all');
  const [album, setAlbum] = useState('all');
  const [uploadAlbum, setUploadAlbum] = useState(GENERAL_ALBUM);
  // Uploads go into the album being viewed; on "All", into the one chosen next to the button.
  const targetAlbum = album === 'all' ? uploadAlbum : album;

  const used = useMemo(() => {
    const ids = new Set();
    Object.keys(draft.content.photos).forEach((id) => photoUsage(draft.content, id).length && ids.add(id));
    return ids;
  }, [draft.content]);

  const library = Object.values(draft.content.photos);
  const counts = { all: library.length };
  library.forEach((p) => {
    counts[albumOf(p)] = (counts[albumOf(p)] ?? 0) + 1;
  });
  const photos = library
    .filter((p) => album === 'all' || albumOf(p) === album)
    .filter((p) => filter === 'all' || (filter === 'unused' ? !used.has(p.id) : used.has(p.id)))
    .sort((a, b) => (b.uploadedAt ?? '').localeCompare(a.uploadedAt ?? ''));

  const stopSelecting = () => {
    setSelecting(false);
    setChecked([]);
  };
  const toggle = (id) => setChecked((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));

  return (
    <div className="adm-library">
      <div
        className={cx('adm-drop', dragging && 'is-over')}
        onDragOver={(e) => {
          if (![...e.dataTransfer.types].includes('Files')) return;
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          queue.add(e.dataTransfer.files, { album: targetAlbum });
        }}
      >
        <p className="adm-drop-title">Drop photos into {albumLabel(targetAlbum)}</p>
        <p>JPEG, PNG or WebP — ideally the full-resolution export. Each photo is optimized automatically.</p>
        <div className="adm-upload-to">
          {album === 'all' && (
            <label className="adm-field">
              <span className="sr-only">Upload into album</span>
              <select className="adm-input" value={uploadAlbum} onChange={(e) => setUploadAlbum(e.target.value)} aria-label="Upload into album">
                {ALBUMS.map((a) => (
                  <option key={a.id} value={a.id}>
                    Into: {a.label}
                  </option>
                ))}
              </select>
            </label>
          )}
          <UploadButton album={targetAlbum} className="adm-btn adm-btn--primary" label={`Choose photos for ${albumLabel(targetAlbum)}`} />
        </div>
        <p className="adm-drop-hint">Tip: uploading from a category's gallery (Categories tab) adds the photos to that gallery too.</p>
      </div>

      <UploadQueue />

      <nav className="adm-albums adm-library-albums" aria-label="Albums">
        {[{ id: 'all', label: 'All photos' }, ...ALBUMS].map((a) => (
          <button
            key={a.id}
            type="button"
            aria-pressed={album === a.id}
            onClick={() => {
              setAlbum(a.id);
              setSelected(null);
              setChecked([]);
            }}
          >
            {a.label} <span className="adm-count">{counts[a.id] ?? 0}</span>
          </button>
        ))}
      </nav>

      <div className="adm-library-bar">
        <h2>
          {album === 'all' ? 'Library' : albumLabel(album)} <span className="adm-count">{photos.length}</span>
        </h2>
        <div className="adm-library-tools">
          {selecting ? (
            <>
              <span className="adm-count">{checked.length} selected</span>
              <button type="button" className="adm-btn adm-btn--ghost" onClick={() => setChecked(photos.map((p) => p.id))}>
                Select all
              </button>
              <select
                className="adm-input adm-input--small adm-move"
                value=""
                disabled={!checked.length}
                aria-label="Move selected photos to album"
                onChange={(e) => {
                  const to = e.target.value;
                  if (!to) return;
                  draft.update((c) => checked.forEach((id) => c.photos[id] && (c.photos[id].album = to)));
                  notify(`Moved ${checked.length} photo${checked.length === 1 ? '' : 's'} to ${albumLabel(to)}`);
                  stopSelecting();
                }}
              >
                <option value="">Move to album…</option>
                {ALBUMS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>
              <button type="button" className="adm-btn adm-btn--danger" disabled={!checked.length} onClick={() => deletePhotos(checked) && stopSelecting()}>
                Delete {checked.length || ''}
              </button>
              <button type="button" className="adm-btn adm-btn--ghost" onClick={stopSelecting}>
                Cancel
              </button>
            </>
          ) : (
            <>
              <div className="adm-segmented" role="group" aria-label="Filter photos">
                {[
                  ['all', 'All'],
                  ['used', 'In use'],
                  ['unused', 'Unused'],
                ].map(([value, label]) => (
                  <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}>
                    {label}
                  </button>
                ))}
              </div>
              {photos.length > 0 && (
                <button
                  type="button"
                  className="adm-btn"
                  onClick={() => {
                    setSelected(null);
                    setSelecting(true);
                  }}
                >
                  Select
                </button>
              )}
            </>
          )}
        </div>
      </div>

      <div className={cx('adm-library-body', selected && 'has-details')}>
        <ul className="adm-library-grid" role="list">
          <PendingTiles album={album === 'all' ? null : album} />
          {photos.map((p) => {
            const isChecked = checked.includes(p.id);
            return (
              <li key={p.id} className="adm-tile">
                <button
                  type="button"
                  className={cx('adm-pick', (selecting ? isChecked : selected === p.id) && 'is-selected')}
                  onClick={() => (selecting ? toggle(p.id) : setSelected(p.id))}
                  aria-pressed={selecting ? isChecked : undefined}
                  title={p.name}
                >
                  <Photo photo={libraryPhoto(draft.content, p.id)} fill sizes="180px" />
                  {selecting && <span className={cx('adm-check', isChecked && 'is-on')} aria-hidden="true" />}
                  {!used.has(p.id) && <span className="adm-pick-note">Unused</span>}
                </button>
                {!selecting && (
                  <button type="button" className="adm-tile-delete" onClick={() => deletePhotos([p.id]) && selected === p.id && setSelected(null)} aria-label={`Delete ${p.name}`} title="Delete">
                    ✕
                  </button>
                )}
              </li>
            );
          })}
        </ul>
        {photos.length === 0 && !queue.busy && <p className="adm-empty">{filter !== 'all' ? 'Nothing here.' : album === 'all' ? 'No photos yet. Upload some to get started.' : `No photos in ${albumLabel(album)} yet.`}</p>}
        {selected && !selecting && <PhotoDetails key={selected} id={selected} onClose={() => setSelected(null)} />}
      </div>
    </div>
  );
}
