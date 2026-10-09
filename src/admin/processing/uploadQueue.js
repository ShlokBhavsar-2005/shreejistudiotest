import { api } from '../api.js';
import { photoId } from './photoId.js';

/**
 * Upload queue shared by the dashboard: each dropped file is processed in a
 * worker (see encoder.worker.js), its files are uploaded, and only then is the
 * photo handed to `onReady` to join the library — so the library never points
 * at files that aren't there. A small pool keeps a few photos in flight.
 * The library hooks (hasPhoto/onReady) are supplied with setHandlers().
 *
 * Files are hashed as soon as they are added, so a photo that is already in
 * the library (or already in this queue) is recognised straight away instead
 * of being processed again.
 *
 * Each batch can carry an album (stored on the photo) and a target, e.g.
 * { gallery: 'wedding' }, which the page uses to place the photo once it's
 * ready — or straight away when it turns out to be in the library already.
 *
 * Job: { key, name, preview, album, target, status, progress, error, photoId }
 *   status: 'checking' | 'queued' | 'processing' | 'uploading' | 'done' | 'duplicate' | 'failed'
 */
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];
const UPLOAD_CONCURRENCY = 4;
const UPLOAD_RETRIES = 3;
export const ACTIVE_STATUSES = ['checking', 'queued', 'processing', 'uploading'];

const workerCount = () => Math.min(3, Math.max(1, Math.floor((navigator.hardwareConcurrency || 2) / 2)));

export function createUploadQueue() {
  let handlers = { hasPhoto: () => false, onReady: () => {}, onDuplicate: () => {} };
  let jobs = [];
  const listeners = new Set();
  const files = new Map();
  const workers = [];
  const idle = [];
  const pending = new Map();
  let nextKey = 1;
  let checking = Promise.resolve();

  const emit = () => listeners.forEach((l) => l());
  const patch = (key, changes) => {
    jobs = jobs.map((job) => (job.key === key ? { ...job, ...changes } : job));
    emit();
  };
  const finish = (key, changes) => {
    const job = jobs.find((j) => j.key === key);
    if (job?.preview) URL.revokeObjectURL(job.preview);
    files.delete(key);
    patch(key, { ...changes, preview: null });
  };

  const spawn = () => {
    const worker = new Worker(new URL('./encoder.worker.js', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }) => {
      const job = pending.get(data.jobId);
      if (!job) return;
      if (data.type === 'progress') job.onProgress(data.progress);
      else {
        pending.delete(data.jobId);
        if (data.type === 'done') job.resolve(data.result);
        else job.reject(new Error(data.message));
      }
    };
    workers.push(worker);
    return worker;
  };

  const acquire = () => idle.pop() ?? (workers.length < workerCount() ? spawn() : null);

  const encode = (worker, key, file) =>
    new Promise((resolve, reject) => {
      pending.set(key, { resolve, reject, onProgress: (progress) => patch(key, { progress }) });
      worker.postMessage({ jobId: key, file });
    });

  async function uploadWithRetry(fn) {
    for (let attempt = 0; ; attempt++) {
      try {
        return await fn();
      } catch (error) {
        if (attempt >= UPLOAD_RETRIES - 1 || (error.status && error.status < 500 && error.status !== 0)) throw error;
        await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt));
      }
    }
  }

  async function upload(key, result) {
    const tasks = result.files.map((f) => () => uploadWithRetry(() => api.uploadFile(result.id, f.name, f.blob)));
    tasks.push(() => uploadWithRetry(() => api.uploadOriginal(result.id, result.original)));
    const total = tasks.length;
    let sent = 0;
    const run = async () => {
      while (tasks.length) {
        await tasks.shift()();
        patch(key, { progress: { done: ++sent, total, label: 'Uploading' } });
      }
    };
    await Promise.all(Array.from({ length: UPLOAD_CONCURRENCY }, run));
  }

  /** Same photo already in the library, or ahead of this one in the queue? */
  const isDuplicate = (key, id) =>
    handlers.hasPhoto(id) || jobs.some((j) => j.key !== key && j.photoId === id && (ACTIVE_STATUSES.includes(j.status) || j.status === 'done'));

  async function check(key) {
    const file = files.get(key);
    try {
      const id = await photoId(file.name, await file.arrayBuffer());
      if (isDuplicate(key, id)) {
        finish(key, { status: 'duplicate', photoId: id });
        handlers.onDuplicate(id, jobs.find((j) => j.key === key));
      }
      else patch(key, { status: 'queued', photoId: id });
    } catch {
      finish(key, { status: 'failed', error: 'This file could not be read' });
    }
    pump();
  }

  async function runJob(key, worker) {
    const file = files.get(key);
    patch(key, { status: 'processing', progress: null, error: null });
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      idle.push(worker);
      pump();
    };
    try {
      const result = await encode(worker, key, file);
      release();
      // The same photo may have been added meanwhile (e.g. uploaded from another tab).
      if (handlers.hasPhoto(result.id)) {
        finish(key, { status: 'duplicate', photoId: result.id });
        handlers.onDuplicate(result.id, jobs.find((j) => j.key === key));
        return;
      }
      patch(key, { status: 'uploading', photoId: result.id, progress: null });
      await upload(key, result);
      const job = jobs.find((j) => j.key === key);
      const photo = {
        id: result.id,
        name: file.name,
        album: job.album,
        alt: '',
        caption: '',
        width: result.width,
        height: result.height,
        color: result.color,
        lqip: result.lqip,
        widths: result.widths,
        uploadedAt: new Date().toISOString(),
      };
      handlers.onReady(photo, job);
      finish(key, { status: 'done' });
    } catch (error) {
      release();
      patch(key, { status: 'failed', error: error.message });
    }
  }

  function pump() {
    for (const job of jobs) {
      if (job.status !== 'queued') continue;
      const worker = acquire();
      if (!worker) return;
      patch(job.key, { status: 'processing' });
      runJob(job.key, worker);
    }
  }

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getJobs: () => jobs,
    /** { hasPhoto(id), onReady(photo, job), onDuplicate(id, job) } — the library the queue adds to. */
    setHandlers(next) {
      handlers = next;
    },
    /** @param {{ album: string, target?: { gallery: string } }} options */
    add(fileList, { album, target = null }) {
      const added = [...fileList].map((file) => {
        const key = nextKey++;
        const base = { key, name: file.name, album, target, progress: null, photoId: null };
        if (!ACCEPTED.includes(file.type)) {
          return { ...base, preview: null, status: 'failed', error: 'Not a JPEG, PNG or WebP photo' };
        }
        files.set(key, file);
        return { ...base, preview: URL.createObjectURL(file), status: 'checking', error: null };
      });
      jobs = [...jobs, ...added];
      emit();
      // Hash one file at a time (in order), so duplicates within a batch are caught too.
      added.filter((job) => job.status === 'checking').forEach((job) => {
        checking = checking.then(() => check(job.key));
      });
    },
    retry(key) {
      if (!files.has(key)) return;
      patch(key, { status: 'queued', error: null });
      pump();
    },
    remove(key) {
      const job = jobs.find((j) => j.key === key);
      if (!job || ACTIVE_STATUSES.includes(job.status)) return;
      if (job.preview) URL.revokeObjectURL(job.preview);
      files.delete(key);
      jobs = jobs.filter((j) => j.key !== key);
      emit();
    },
    clearFinished() {
      jobs.filter((job) => !ACTIVE_STATUSES.includes(job.status)).forEach((job) => job.preview && URL.revokeObjectURL(job.preview));
      jobs.filter((job) => !ACTIVE_STATUSES.includes(job.status)).forEach((job) => files.delete(job.key));
      jobs = jobs.filter((job) => ACTIVE_STATUSES.includes(job.status));
      emit();
    },
    get busy() {
      return jobs.some((job) => ACTIVE_STATUSES.includes(job.status));
    },
    destroy() {
      workers.forEach((w) => w.terminate());
      jobs.forEach((job) => job.preview && URL.revokeObjectURL(job.preview));
    },
  };
}
