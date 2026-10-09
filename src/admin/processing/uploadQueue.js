import { api } from '../api.js';

/**
 * Upload queue shared by the dashboard: each dropped file is processed in a
 * worker (see encoder.worker.js), its files are uploaded, and only then is the
 * photo handed to `onReady` to join the library — so the library never points
 * at files that aren't there. A small pool keeps a few photos in flight.
 * The library hooks (hasPhoto/onReady) are supplied with setHandlers().
 *
 * Job: { key, name, status, progress, error, photoId }
 *   status: 'queued' | 'processing' | 'uploading' | 'done' | 'duplicate' | 'failed'
 */
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];
const UPLOAD_CONCURRENCY = 4;
const UPLOAD_RETRIES = 3;

const workerCount = () => Math.min(3, Math.max(1, Math.floor((navigator.hardwareConcurrency || 2) / 2)));

export function createUploadQueue() {
  let handlers = { hasPhoto: () => false, onReady: () => {} };
  let jobs = [];
  const listeners = new Set();
  const files = new Map();
  const workers = [];
  const idle = [];
  const pending = new Map();
  let nextKey = 1;

  const emit = () => listeners.forEach((l) => l());
  const patch = (key, changes) => {
    jobs = jobs.map((job) => (job.key === key ? { ...job, ...changes } : job));
    emit();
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
    let sent = 0;
    const run = async () => {
      while (tasks.length) {
        await tasks.shift()();
        patch(key, { progress: { done: ++sent, total: result.files.length + 1, label: 'Uploading' } });
      }
    };
    await Promise.all(Array.from({ length: UPLOAD_CONCURRENCY }, run));
  }

  async function runJob(key, worker) {
    const file = files.get(key);
    patch(key, { status: 'processing', progress: null, error: null });
    try {
      const result = await encode(worker, key, file);
      idle.push(worker);
      pump();
      if (handlers.hasPhoto(result.id)) {
        patch(key, { status: 'duplicate', photoId: result.id });
      } else {
        patch(key, { status: 'uploading', photoId: result.id, progress: null });
        await upload(key, result);
        handlers.onReady({
          id: result.id,
          name: file.name,
          alt: '',
          caption: '',
          width: result.width,
          height: result.height,
          color: result.color,
          lqip: result.lqip,
          widths: result.widths,
          uploadedAt: new Date().toISOString(),
        });
        patch(key, { status: 'done' });
      }
      files.delete(key);
    } catch (error) {
      if (!idle.includes(worker) && !pending.has(key)) idle.push(worker);
      patch(key, { status: 'failed', error: error.message });
      pump();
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
    /** { hasPhoto(id), onReady(photo) } — the library the queue adds to. */
    setHandlers(next) {
      handlers = next;
    },
    add(fileList) {
      const added = [...fileList].map((file) => {
        const key = nextKey++;
        if (!ACCEPTED.includes(file.type)) {
          return { key, name: file.name, status: 'failed', error: 'Not a JPEG, PNG or WebP photo', progress: null };
        }
        files.set(key, file);
        return { key, name: file.name, status: 'queued', progress: null, error: null };
      });
      jobs = [...jobs, ...added];
      emit();
      pump();
    },
    retry(key) {
      if (!files.has(key)) return;
      patch(key, { status: 'queued', error: null });
      pump();
    },
    clearFinished() {
      jobs = jobs.filter((job) => !['done', 'duplicate'].includes(job.status) && !(job.status === 'failed' && !files.has(job.key)));
      emit();
    },
    get busy() {
      return jobs.some((job) => ['queued', 'processing', 'uploading'].includes(job.status));
    },
    destroy() {
      workers.forEach((w) => w.terminate());
    },
  };
}
