import { useSyncExternalStore } from 'react';
import { useAdmin } from './AdminContext.js';

/** The upload queue's jobs, re-rendering as they progress. */
export function useUploadJobs() {
  const { queue } = useAdmin();
  return useSyncExternalStore(queue.subscribe, queue.getJobs);
}
