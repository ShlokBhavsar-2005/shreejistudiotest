import { useMemo, useState, useSyncExternalStore } from 'react';
import Photo from '../../components/Photo/Photo.jsx';
import { photoUsage } from '../../cms/schema.js';
import { getCategory } from '../../content/portfolio.js';
import { getService } from '../../content/services.js';
import { api } from '../api.js';
import { cx, libraryPhoto, useAdmin } from '../AdminContext.js';
import UploadButton from '../components/UploadButton.jsx';

const STATUS_TEXT = {
  queued: 'Waiting…',
  processing: 'Optimizing',
  uploading: 'Uploading',
  done: 'Added to library',
  duplicate: 'Already in the library',
  failed: 'Failed',
};

const labels = {
  categoryTitle: (slug) => getCategory(slug)?.title ?? slug,
  serviceTitle: (slug) => getService(slug)?.title ?? slug,
};

function UploadQueue() {
  const { queue } = useAdmin();
  const jobs = useSyncExternalStore(queue.subscribe, queue.getJobs);
  if (!jobs.length) return null;
  const finished = jobs.filter((j) => j.status === 'done' || j.status === 'duplicate').length;

  return (
    <section className="adm-queue" aria-label="Uploads">
      <header>
        <span>
          {finished} of {jobs.length} photos done
          {queue.busy && ' — keep this tab open until uploads finish'}
        </span>
        {!queue.busy && (
          <button type="button" className="adm-btn adm-btn--ghost" onClick={() => queue.clearFinished()}>
            Clear list
          </button>
        )}
      </header>
      <ul role="list">
        {jobs.map((job) => {
          const pct = job.progress ? Math.round((job.progress.done / job.progress.total) * 100) : 0;
          return (
            <li key={job.key} className={cx('adm-job', `is-${job.status}`)}>
              <span className="adm-job-name" title={job.name}>
                {job.name}
              </span>
              <span className="adm-job-status">
                {STATUS_TEXT[job.status]}
                {(job.status === 'processing' || job.status === 'uploading') && job.progress && ` · ${pct}%`}
                {job.error && ` — ${job.error}`}
              </span>
              {(job.status === 'processing' || job.status === 'uploading') && (
                <span className="adm-job-bar" style={{ '--pct': `${pct}%` }} aria-hidden="true" />
              )}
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
  const { draft, notify } = useAdmin();
  const photo = draft.content.photos[id];
  const [deleting, setDeleting] = useState(false);
  if (!photo) return null;
  const uses = photoUsage(draft.content, id, labels);

  const setField = (field) => (e) =>
    draft.update((c) => {
      c.photos[id][field] = e.target.value;
    });

  const remove = async () => {
    if (!window.confirm(`Delete “${photo.name}” from the library? This removes its files and cannot be undone.`)) return;
    setDeleting(true);
    try {
      await draft.save();
      await api.deletePhoto(id);
      draft.update((c) => {
        delete c.photos[id];
      });
      onClose();
      notify('Photo deleted');
    } catch (error) {
      notify(error.message, 'error');
      setDeleting(false);
    }
  };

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
        <button
          type="button"
          className="adm-btn adm-btn--danger"
          disabled={uses.length > 0 || deleting}
          title={uses.length ? 'Remove it from the layout first' : undefined}
          onClick={remove}
        >
          {deleting ? 'Deleting…' : 'Delete photo'}
        </button>
      </div>
    </aside>
  );
}

export default function LibrarySection() {
  const { draft, queue } = useAdmin();
  const [selected, setSelected] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [filter, setFilter] = useState('all');

  const used = useMemo(() => {
    const ids = new Set();
    Object.keys(draft.content.photos).forEach((id) => photoUsage(draft.content, id).length && ids.add(id));
    return ids;
  }, [draft.content]);

  const photos = Object.values(draft.content.photos)
    .filter((p) => filter === 'all' || (filter === 'unused' ? !used.has(p.id) : used.has(p.id)))
    .sort((a, b) => (b.uploadedAt ?? '').localeCompare(a.uploadedAt ?? ''));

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
          queue.add(e.dataTransfer.files);
        }}
      >
        <p className="adm-drop-title">Drop photos here</p>
        <p>JPEG, PNG or WebP — ideally the full-resolution export. Each photo is optimized automatically.</p>
        <UploadButton className="adm-btn adm-btn--primary" label="Choose photos" />
      </div>

      <UploadQueue />

      <div className="adm-library-bar">
        <h2>
          Library <span className="adm-count">{Object.keys(draft.content.photos).length}</span>
        </h2>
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
      </div>

      <div className={cx('adm-library-body', selected && 'has-details')}>
        {photos.length === 0 ? (
          <p className="adm-empty">{filter === 'all' ? 'No photos yet. Upload some to get started.' : 'Nothing here.'}</p>
        ) : (
          <ul className="adm-library-grid" role="list">
            {photos.map((p) => (
              <li key={p.id}>
                <button type="button" className={cx('adm-pick', selected === p.id && 'is-selected')} onClick={() => setSelected(p.id)} title={p.name}>
                  <Photo photo={libraryPhoto(draft.content, p.id)} fill sizes="180px" />
                  {!used.has(p.id) && <span className="adm-pick-note">Unused</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
        {selected && <PhotoDetails key={selected} id={selected} onClose={() => setSelected(null)} />}
      </div>
    </div>
  );
}
