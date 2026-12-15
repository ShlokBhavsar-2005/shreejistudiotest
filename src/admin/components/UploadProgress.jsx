import { cx, useAdmin } from '../AdminContext.js';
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
export function UploadIndicator() {
  const jobs = useUploadJobs();
  if (!jobs.some((job) => ACTIVE_STATUSES.includes(job.status))) return null;
  const finished = jobs.filter((job) => !ACTIVE_STATUSES.includes(job.status)).length;
  return (
    <span className="adm-upload-pill" role="status">
      <span className="adm-spinner" aria-hidden="true" />
      Uploading — {finished} of {jobs.length} done. Keep this tab open.
    </span>
  );
}

/** Uploads that failed, with a retry, shown above whichever tab is open. */
export function UploadFailures() {
  const { queue } = useAdmin();
  const failed = useUploadJobs().filter((job) => job.status === 'failed');
  if (!failed.length) return null;
  return (
    <section className="adm-queue" aria-label="Failed uploads">
      <header>
        <span>
          {failed.length} photo{failed.length === 1 ? '' : 's'} could not be uploaded
        </span>
        <button type="button" className="adm-btn adm-btn--ghost" onClick={() => failed.forEach((job) => queue.remove(job.key))}>
          Dismiss
        </button>
      </header>
      <ul role="list">
        {failed.map((job) => (
          <li key={job.key} className="adm-job is-failed">
            <span className="adm-job-name" title={job.name}>
              {job.name}
            </span>
            <span className="adm-job-status">{job.error}</span>
            {queue.canRetry(job.key) && (
              <button type="button" className="adm-btn adm-btn--ghost" onClick={() => queue.retry(job.key)}>
                Retry
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
