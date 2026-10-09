import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError } from './api.js';

const SAVE_DELAY_MS = 700;

/**
 * The draft being edited: loads it, applies edits locally right away and
 * saves them shortly after (one save at a time, latest state wins). Saves are
 * conditional on the version we last saw, so two open tabs can't silently
 * overwrite each other — the second one gets a "reload" message instead.
 *
 * status: 'loading' | 'saved' | 'saving' | 'unsaved' | 'error' | 'conflict' | 'failed'
 */
export function useDraft() {
  const [state, setState] = useState({ status: 'loading', content: null, error: null, publishedAt: null, unpublished: false });
  const contentRef = useRef(null);
  const etagRef = useRef(null);
  const dirtyRef = useRef(false);
  const savingRef = useRef(null);
  const timerRef = useRef(0);

  const load = useCallback(async () => {
    setState((s) => ({ ...s, status: 'loading', error: null }));
    try {
      const data = await api.loadContent();
      contentRef.current = data.content;
      etagRef.current = data.etag;
      dirtyRef.current = false;
      setState({ status: 'saved', content: data.content, error: null, publishedAt: data.publishedAt, unpublished: data.unpublished });
    } catch (error) {
      setState((s) => ({ ...s, status: 'failed', error: error.message }));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = useCallback(async () => {
    clearTimeout(timerRef.current);
    if (savingRef.current) return savingRef.current;
    if (!dirtyRef.current) return undefined;

    const run = async () => {
      while (dirtyRef.current) {
        dirtyRef.current = false;
        const snapshot = contentRef.current;
        setState((s) => ({ ...s, status: 'saving', error: null }));
        try {
          const { etag } = await api.saveContent(snapshot, etagRef.current);
          etagRef.current = etag;
        } catch (error) {
          dirtyRef.current = true;
          const conflict = error instanceof ApiError && error.status === 409;
          setState((s) => ({ ...s, status: conflict ? 'conflict' : 'error', error: error.message }));
          throw error;
        }
      }
      setState((s) => ({ ...s, status: 'saved', unpublished: true }));
    };
    savingRef.current = run().finally(() => {
      savingRef.current = null;
    });
    return savingRef.current;
  }, []);

  /** Apply an edit: `recipe` receives a copy of the draft to change in place. */
  const update = useCallback(
    (recipe) => {
      const next = structuredClone(contentRef.current);
      recipe(next);
      contentRef.current = next;
      dirtyRef.current = true;
      setState((s) => ({ ...s, content: next, status: s.status === 'saving' ? 'saving' : 'unsaved' }));
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => save().catch(() => {}), SAVE_DELAY_MS);
    },
    [save],
  );

  // Warn before leaving with edits that haven't reached the server.
  useEffect(() => {
    const onBeforeUnload = (event) => {
      if (dirtyRef.current || savingRef.current) event.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  const publish = useCallback(async () => {
    await save();
    const result = await api.publish(etagRef.current);
    setState((s) => ({ ...s, publishedAt: result.publishedAt, unpublished: false }));
    return result;
  }, [save]);

  const restore = useCallback(async (key) => {
    await save().catch(() => {});
    const result = await api.restore(key, etagRef.current);
    contentRef.current = result.content;
    etagRef.current = result.etag;
    dirtyRef.current = false;
    setState((s) => ({ ...s, content: result.content, status: 'saved', unpublished: true, error: null }));
  }, [save]);

  return { ...state, update, save, publish, restore, reload: load };
}
