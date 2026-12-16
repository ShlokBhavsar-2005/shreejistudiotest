import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { MAX_FEATURED } from '../cms/schema.js';
import { site } from '../config/site.js';
import { api, setUnauthorizedHandler } from './api.js';
import { AdminContext, cx } from './AdminContext.js';
import { UploadFailures, UploadIndicator } from './components/UploadProgress.jsx';
import LoginForm from './LoginForm.jsx';
import { createUploadQueue } from './processing/uploadQueue.js';
import CategoriesSection from './sections/CategoriesSection.jsx';
import CircularSection from './sections/CircularSection.jsx';
import HomeSection from './sections/HomeSection.jsx';
import OtherSection from './sections/OtherSection.jsx';
import { useAutoFrames } from './useAutoFrames.js';
import { useDraft } from './useDraft.js';
import './admin.css';

const TABS = [
  { id: 'categories', label: 'Categories', Component: CategoriesSection },
  { id: 'circular', label: 'Circular gallery', Component: CircularSection },
  { id: 'home', label: 'Homepage', Component: HomeSection },
  { id: 'more', label: 'About', Component: OtherSection },
];

const STATUS = {
  loading: 'Loading…',
  saving: 'Saving…',
  unsaved: 'Saving…',
  saved: 'All changes saved',
  error: 'Not saved',
  conflict: 'Changed elsewhere',
  failed: 'Could not load',
};

const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';

function useToasts() {
  const [toasts, setToasts] = useState([]);
  const notify = useCallback((message, tone = 'info') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((list) => [...list, { id, message, tone }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), tone === 'error' ? 8000 : 4000);
  }, []);
  return { toasts, notify };
}

function HistoryMenu({ draft, notify }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState(null);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next) {
      setItems(null);
      try {
        setItems((await api.history()).items);
      } catch (error) {
        notify(error.message, 'error');
        setOpen(false);
      }
    }
  };

  const restore = async (item) => {
    if (!window.confirm(`Replace the current draft with the version published ${formatDate(item.publishedAt)}? Publish afterwards to make it live.`)) return;
    try {
      await draft.restore(item.key);
      notify('Earlier version loaded into the draft — publish to make it live');
      setOpen(false);
    } catch (error) {
      notify(error.message, 'error');
    }
  };

  return (
    <div className="adm-history">
      <button type="button" className="adm-btn adm-btn--ghost" aria-expanded={open} onClick={toggle}>
        History
      </button>
      {open && (
        <div className="adm-popover" role="menu">
          {!items ? (
            <p>Loading…</p>
          ) : items.length === 0 ? (
            <p>Nothing published yet.</p>
          ) : (
            items.map((item) => (
              <button key={item.key} type="button" role="menuitem" onClick={() => restore(item)}>
                Published {formatDate(item.publishedAt)}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

/** Shows the sign-in form until there is a valid session, then the dashboard. */
export default function AdminPage() {
  const [auth, setAuth] = useState({ status: 'checking', email: null, notice: null });

  useEffect(() => {
    document.title = `Dashboard | ${site.name}`;
    setUnauthorizedHandler(() =>
      setAuth((a) => (a.status === 'signed-in' ? { status: 'signed-out', email: null, notice: 'Your session ended — please sign in again.' } : a)),
    );
    api.session().then(
      (s) => setAuth({ status: 'signed-in', email: s.email, notice: null }),
      (error) => setAuth({ status: 'signed-out', email: null, notice: error.status === 401 ? null : error.message }),
    );
  }, []);

  if (auth.status === 'checking') {
    return (
      <div className="adm adm-center">
        <p className="adm-loading">Loading…</p>
      </div>
    );
  }
  if (auth.status === 'signed-out') {
    return <LoginForm notice={auth.notice} onSignedIn={(email) => setAuth({ status: 'signed-in', email, notice: null })} />;
  }
  return (
    <Dashboard
      email={auth.email}
      onSignOut={async () => {
        await api.logout().catch(() => {});
        setAuth({ status: 'signed-out', email: null, notice: null });
      }}
    />
  );
}

function Dashboard({ email, onSignOut }) {
  const draft = useDraft();
  const { toasts, notify } = useToasts();
  const [params, setParams] = useSearchParams();
  const [publishing, setPublishing] = useState(false);
  const [lastBuild, setLastBuild] = useState(null);
  const tab = TABS.find((t) => t.id === params.get('tab')) ?? TABS[0];

  useAutoFrames(draft, notify);

  const [queue] = useState(createUploadQueue);
  useEffect(() => () => queue.destroy(), [queue]);
  // Keep the queue's view of the library current without recreating it.
  const photos = draft.content?.photos;
  const { update } = draft;
  useEffect(() => {
    // Photos uploaded from a category or the circular gallery join it.
    const place = (c, id, target) => {
      if (target?.circular && c.featured.length < MAX_FEATURED && !c.featured.some((f) => f.photo === id)) c.featured.push({ photo: id });
      if (!target?.gallery) return;
      c.categories[target.gallery] ??= { cover: null, hero: null, photos: [] };
      const list = c.categories[target.gallery].photos;
      if (!list.includes(id)) list.push(id);
    };
    queue.setHandlers({
      hasPhoto: (id) => Boolean(photos?.[id]),
      onReady: (photo, job) =>
        update((c) => {
          c.photos[photo.id] ??= photo;
          place(c, photo.id, job?.target);
        }),
      onDuplicate: (id, job) => {
        if (job?.target && photos?.[id]) update((c) => place(c, id, job.target));
      },
    });
  }, [queue, photos, update]);

  const publish = async () => {
    if (queue.busy && !window.confirm('Some photos are still uploading. Publish anyway? They can be added in the next publish.')) return;
    setPublishing(true);
    try {
      const result = await draft.publish();
      setLastBuild(result.build);
      // The photographer always gets a calm confirmation: the content is saved as live either way,
      // and a rebuild problem is the developer's to fix (it is logged for them here and in Cloudflare).
      if (!result.build.triggered) console.warn('Site rebuild was not started:', result.build.message);
      notify('Published! Your changes will appear on the website in a few minutes.', 'success');
    } catch (error) {
      notify(error.message, 'error');
    } finally {
      setPublishing(false);
    }
  };

  const context = useMemo(() => ({ draft, queue, notify }), [draft, queue, notify]);

  if (!draft.content) {
    return (
      <div className="adm adm-center">
        {draft.status === 'failed' ? (
          <div className="adm-card">
            <h1>Couldn’t open the dashboard</h1>
            <p>{draft.error}</p>
            <button type="button" className="adm-btn adm-btn--primary" onClick={() => window.location.reload()}>
              Reload
            </button>
          </div>
        ) : (
          <p className="adm-loading">Loading dashboard…</p>
        )}
      </div>
    );
  }

  const canPublish = draft.unpublished && !publishing && draft.status === 'saved';

  return (
    <AdminContext.Provider value={context}>
      <div className="adm">
        <header className="adm-top">
          <div className="adm-brand">
            <a href="/" target="_blank" rel="noreferrer" title="Open the website">
              {site.name}
            </a>
            <span>Dashboard</span>
          </div>
          <div className="adm-publish">
            <UploadIndicator />
            <span className={cx('adm-status', `is-${draft.status}`)} role="status">
              {STATUS[draft.status]}
              {draft.status === 'saved' && (draft.unpublished ? ' · not live yet' : draft.publishedAt ? ` · live since ${formatDate(draft.publishedAt)}` : '')}
            </span>
            <HistoryMenu draft={draft} notify={notify} />
            <button type="button" className="adm-btn adm-btn--primary" disabled={!canPublish} onClick={publish}>
              {publishing ? 'Publishing…' : 'Publish'}
            </button>
          </div>
        </header>

        {(draft.status === 'conflict' || draft.status === 'error') && (
          <div className="adm-banner" role="alert">
            <span>{draft.error}</span>
            {draft.status === 'conflict' ? (
              <button type="button" className="adm-btn" onClick={() => draft.reload()}>
                Load latest
              </button>
            ) : (
              <button type="button" className="adm-btn" onClick={() => draft.save().catch(() => {})}>
                Try again
              </button>
            )}
          </div>
        )}
        {lastBuild?.triggered && (
          <div className="adm-banner adm-banner--ok">
            <span>Publishing — the website will show your changes in about 2 minutes. Refresh it then.</span>
            <button type="button" className="adm-btn adm-btn--ghost" onClick={() => setLastBuild(null)}>
              OK
            </button>
          </div>
        )}

        <nav className="adm-tabs" aria-label="Dashboard sections">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={cx(t.id === tab.id && 'is-active')}
              aria-current={t.id === tab.id ? 'page' : undefined}
              onClick={() => setParams(t.id === TABS[0].id ? {} : { tab: t.id }, { replace: true })}
            >
              {t.label}
            </button>
          ))}
        </nav>

        <main className="adm-main">
          <UploadFailures />
          <tab.Component />
        </main>

        <footer className="adm-foot">
          <span>Signed in as {email}</span>
          <button type="button" onClick={onSignOut}>
            Sign out
          </button>
        </footer>

        <div className="adm-toasts" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className={cx('adm-toast', `is-${t.tone}`)}>
              {t.message}
            </div>
          ))}
        </div>
      </div>
    </AdminContext.Provider>
  );
}
