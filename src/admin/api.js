// Thin client for the dashboard API (src/worker/index.js).

let onUnauthorized = () => {};
/** Called when the session is missing or expired, so the page can show the sign-in form. */
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function request(path, { method = 'GET', body, headers = {}, signal } = {}) {
  let response;
  try {
    response = await fetch(`/api/admin/${path}`, {
      method,
      headers: body && !(body instanceof Blob) ? { 'content-type': 'application/json', ...headers } : headers,
      body: body && !(body instanceof Blob) ? JSON.stringify(body) : body,
      credentials: 'same-origin',
      signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError(0, 'Network error — check the connection and try again.');
  }
  const data = await response.json().catch(() => null);
  if (response.status === 401 && path !== 'login') onUnauthorized();
  if (!response.ok) throw new ApiError(response.status, data?.error ?? `Request failed (${response.status})`);
  return data;
}

export const api = {
  login: (email, password) => request('login', { method: 'POST', body: { email, password } }),
  logout: () => request('logout', { method: 'POST' }),
  session: () => request('session'),
  loadContent: () => request('content'),
  saveContent: (content, etag) => request('content', { method: 'PUT', body: content, headers: { 'If-Match': etag } }),
  publish: (etag) => request('publish', { method: 'POST', body: { etag } }),
  history: () => request('history'),
  restore: (key, etag) => request('history/restore', { method: 'POST', body: { key, etag } }),
  uploadFile: (id, name, blob, signal) => request(`photos/${id}/files/${name}`, { method: 'PUT', body: blob, signal }),
  uploadOriginal: (id, blob, signal) => request(`photos/${id}/original`, { method: 'PUT', body: blob, signal }),
  deletePhoto: (id) => request(`photos/${id}`, { method: 'DELETE' }),
};
