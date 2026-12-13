import React, { useState } from 'react';
import { CalendarIcon, KeyIcon, LockIcon, ShieldIcon } from '../components/Icons';
import { strings } from '../i18n';
import { useApp } from '../store/AppContext';

export const LoginScreen: React.FC = () => {
  const { loginSuccess, loginNotice, resetDemoData, pushToast } = useApp();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [passkeyLoading, setPasskeyLoading] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const u = username.trim();
    const p = password.trim();
    if (!u || !p) {
      setError(strings.login.genericError);
      return;
    }
    setError('');
    loginSuccess();
  };

  const handleFillDemo = () => {
    setUsername(strings.mock.userUsername);
    setPassword('demo-pass-123');
    setError('');
  };

  const handlePasskeyLogin = () => {
    setError('');
    setPasskeyLoading(true);
    window.setTimeout(() => {
      setPasskeyLoading(false);
      pushToast('success', strings.login.passkeySuccess);
      loginSuccess();
    }, 500);
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-brand">
          <div className="brand-logo" aria-hidden="true">
            <CalendarIcon size={18} />
          </div>
          <div>
            <h1 className="page-title" style={{ fontSize: 20, marginBottom: 2 }}>
              {strings.login.title}
            </h1>
            <div className="brand-tag">{strings.login.subtitle}</div>
          </div>
        </div>

        <div className="callout callout-neutral" style={{ marginBottom: 16 }}>
          <ShieldIcon size={15} className="callout-icon" />
          <div className="callout-body">{strings.app.prototypeNotice}</div>
        </div>

        {loginNotice === 'accountDeleted' && (
          <div className="callout callout-warning" role="status">
            <div className="callout-body">
              <div>{strings.login.accountDeletedBanner}</div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ marginTop: 8 }}
                onClick={resetDemoData}
              >
                {strings.app.resetDemoButton}
              </button>
            </div>
          </div>
        )}

        {loginNotice === 'loggedOut' && (
          <div className="callout callout-info" role="status">
            <div className="callout-body">{strings.login.loggedOutBanner}</div>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-field" style={{ marginBottom: 12 }}>
            <label className="form-label" htmlFor="login-username">
              {strings.login.usernameLabel}
            </label>
            <input
              id="login-username"
              type="text"
              className="input"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
                setError('');
              }}
              placeholder={strings.login.usernamePlaceholder}
              autoComplete="username"
            />
          </div>

          <div className="form-field" style={{ marginBottom: 12 }}>
            <label className="form-label" htmlFor="login-password">
              {strings.login.passwordLabel}
            </label>
            <input
              id="login-password"
              type="password"
              className="input"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError('');
              }}
              placeholder={strings.login.passwordPlaceholder}
              autoComplete="current-password"
            />
          </div>

          {error && (
            <div className="callout callout-danger" role="alert" style={{ padding: '8px 12px' }}>
              <div className="callout-body">{error}</div>
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
            <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
              <LockIcon size={15} />
              {strings.login.submitButton}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleFillDemo}
            >
              {strings.login.fillDemoButton}
            </button>
          </div>
          <div className="form-hint" style={{ marginTop: 8 }}>
            {strings.login.demoCredentialsHint}
          </div>
        </form>

        <div className="login-divider">{strings.login.dividerOr}</div>

        <button
          type="button"
          className="btn btn-secondary"
          style={{ width: '100%' }}
          onClick={handlePasskeyLogin}
          disabled={passkeyLoading}
        >
          <KeyIcon size={16} />
          {passkeyLoading ? strings.login.passkeyVerifying : strings.login.passkeyButton}
        </button>
        <div className="form-hint" style={{ marginTop: 6, textAlign: 'center' }}>
          {strings.login.passkeyOriginNote}
        </div>

        <div className="login-footer-notes">
          <div>
            <strong>{strings.login.noPublicSignupTitle}：</strong>
            {strings.login.noPublicSignupBody}
          </div>
          <div>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ padding: '2px 0', minHeight: 'auto', color: 'var(--primary)' }}
              onClick={() => setForgotOpen(!forgotOpen)}
            >
              {strings.login.forgotPasswordToggle}
            </button>
            {forgotOpen && (
              <div style={{ marginTop: 6, color: 'var(--text-secondary)' }}>
                {strings.login.forgotPasswordBody}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
