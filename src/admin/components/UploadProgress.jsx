import { cx } from '../AdminContext.js';
import { ACTIVE_STATUSES } from '../processing/uploadQueue.js';
import { useUploadJobs } from '../useUploadJobs.js';

const STEP_TEXT = {
  checking: 'Checking…',
  queued: 'Waiting…',
  processing: 'Optimizing',
  uploading: 'Uploading',
};

const percent = (job) => (job.progress ? Math.round((job.progress.done / job.progress.total) * 100) : 0);

/**
 * Tiles for photos still being processed/uploaded, shown at the start of a
 * photo grid so a new upload is visible immediately (with its own preview).
 * With `album`, only uploads going into that album.
 */
export function PendingTiles({ album = null, className = 'adm-pick' }) {
  const jobs = useUploadJobs().filter((job) => ACTIVE_STATUSES.includes(job.status) && (!album || job.album === album));
  return jobs.map((job) => (
    <li key={`job-${job.key}`}>
      <div className={cx(className, 'adm-pending')} aria-label={`${job.name}: ${STEP_TEXT[job.status]}`}>
        {job.preview && <img src={job.preview} alt="" loading="lazy" decoding="async" />}
        <span className="adm-pending-status">
          <span className="adm-spinner" aria-hidden="true" />
          {STEP_TEXT[job.status]}
          {(job.status === 'processing' || job.status === 'uploading') && job.progress ? ` ${percent(job)}%` : ''}
        </span>
        <span className="adm-pending-bar" style={{ '--pct': `${job.status === 'uploading' ? 50 + percent(job) / 2 : percent(job) / 2}%` }} />
      </div>
    </li>
  ));
}

/** Compact "Uploading 3 of 12" status for the top bar, visible on every tab. */
export function UploadIndicator({ onOpen }) {
  const jobs = useUploadJobs();
  const active = jobs.filter((job) => ACTIVE_STATUSES.includes(job.status)).length;
  const failed = jobs.filter((job) => job.status === 'failed').length;
  if (!active && !failed) return null;
  const finished = jobs.filter((job) => job.status === 'done' || job.status === 'duplicate').length;
  return (
    <button type="button" className={cx('adm-upload-pill', failed && !active && 'is-failed')} onClick={onOpen} title="Show uploads">
      {active ? <span className="adm-spinner" aria-hidden="true" /> : null}
      {active ? `Uploading — ${finished} of ${jobs.length} done` : `${failed} upload${failed === 1 ? '' : 's'} failed`}
    </button>
  );
}
