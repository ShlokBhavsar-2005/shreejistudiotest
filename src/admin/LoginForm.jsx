import { useState } from 'react';
import { site } from '../config/site.js';
import { api } from './api.js';

/** Email + password sign-in for the dashboard. */
export default function LoginForm({ onSignedIn, notice }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(notice ?? null);
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.login(email, password);
      const session = await api.session();
      onSignedIn(session.email);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="adm adm-center">
      <form className="adm-card adm-login" onSubmit={submit}>
        <p className="adm-login-brand">{site.name}</p>
        <h1>Dashboard</h1>
        <label className="adm-field">
          <span>Email</span>
          <input className="adm-input" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
        </label>
        <label className="adm-field">
          <span>Password</span>
          <input className="adm-input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {error && (
          <p className="adm-login-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="adm-btn adm-btn--primary" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  );
}
