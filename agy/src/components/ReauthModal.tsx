import React, { useState } from 'react';
import { strings } from '../i18n';
import { CloseIcon, KeyIcon, ShieldIcon } from './Icons';

interface ReauthModalProps {
  open: boolean;
  actionTitle: string;
  onClose: () => void;
  onVerified: () => void;
}

export const ReauthModal: React.FC<ReauthModalProps> = ({
  open,
  actionTitle,
  onClose,
  onVerified,
}) => {
  const [method, setMethod] = useState<'password' | 'passkey'>('password');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [verifyingPasskey, setVerifyingPasskey] = useState(false);

  if (!open) return null;

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setError(strings.reauth.passwordError);
      return;
    }
    setPassword('');
    setError('');
    onVerified();
  };

  const handlePasskeyVerify = () => {
    setVerifyingPasskey(true);
    window.setTimeout(() => {
      setVerifyingPasskey(false);
      onVerified();
    }, 450);
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={strings.reauth.title}>
      <div className="modal-panel">
        <div className="modal-header">
          <div>
            <h2 className="modal-title">{strings.reauth.title}</h2>
            <div className="card-desc">{actionTitle}</div>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onClose}
            aria-label={strings.app.closeModalAria}
          >
            <CloseIcon />
          </button>
        </div>

        <p className="card-desc" style={{ marginBottom: 14 }}>
          {strings.reauth.subtitle}
        </p>

        <div className="segmented" style={{ marginBottom: 16 }}>
          <button
            type="button"
            className={`segmented-btn ${method === 'password' ? 'active' : ''}`}
            onClick={() => {
              setMethod('password');
              setError('');
            }}
          >
            {strings.reauth.methodPassword}
          </button>
          <button
            type="button"
            className={`segmented-btn ${method === 'passkey' ? 'active' : ''}`}
            onClick={() => {
              setMethod('passkey');
              setError('');
            }}
          >
            {strings.reauth.methodPasskey}
          </button>
        </div>

        {method === 'password' ? (
          <form onSubmit={handlePasswordSubmit}>
            <div className="form-field">
              <label className="form-label" htmlFor="reauth-password">
                {strings.reauth.passwordLabel}
              </label>
              <input
                id="reauth-password"
                type="password"
                className="input"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                placeholder={strings.reauth.passwordPlaceholder}
                autoComplete="current-password"
              />
              {error && <span className="form-error">{error}</span>}
              <span className="form-hint">{strings.reauth.hint}</span>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                {strings.common.cancel}
              </button>
              <button type="submit" className="btn btn-primary">
                <ShieldIcon size={15} />
                {strings.reauth.submitButton}
              </button>
            </div>
          </form>
        ) : (
          <div>
            <div className="callout callout-info" style={{ marginBottom: 14 }}>
              <KeyIcon className="callout-icon" />
              <div className="callout-body">{strings.reauth.passkeyPrompt}</div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                {strings.common.cancel}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handlePasskeyVerify}
                disabled={verifyingPasskey}
              >
                <KeyIcon size={15} />
                {verifyingPasskey ? strings.login.passkeyVerifying : strings.reauth.passkeyAction}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
