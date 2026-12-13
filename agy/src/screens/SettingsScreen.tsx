import React, { useState } from 'react';
import { AlertIcon, KeyIcon, LockIcon, PlusIcon, ShieldIcon } from '../components/Icons';
import { ReauthModal } from '../components/ReauthModal';
import { formatMessage, strings } from '../i18n';
import { useApp } from '../store/AppContext';

export const SettingsScreen: React.FC = () => {
  const {
    user,
    discreetMode,
    setDiscreetMode,
    invites,
    createInvite,
    revokeInvite,
    exportUserData,
    changePasswordMock,
    deleteAccountMock,
    pushToast,
  } = useApp();

  // Export state
  const [exportFormat, setExportFormat] = useState<'json' | 'csv'>('json');
  const [includeUrls, setIncludeUrls] = useState(false);

  // Admin invite state
  const [inviteHours, setInviteHours] = useState<number>(72);
  const [latestOneTimeUrl, setLatestOneTimeUrl] = useState<string | null>(null);

  // Re-auth flow coordinator
  const [reauthFlow, setReauthFlow] = useState<
    null | 'export' | 'changePassword' | 'deleteAccount'
  >(null);

  // Change password modal (post-reauth)
  const [showChangePwdModal, setShowChangePwdModal] = useState(false);
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [pwdError, setPwdError] = useState('');

  // Delete account confirmation modal (post-reauth)
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);
  const [deleteConfirmInput, setDeleteConfirmInput] = useState('');
  const [deleteError, setDeleteError] = useState('');

  const handleReauthVerified = () => {
    const flow = reauthFlow;
    setReauthFlow(null);
    if (flow === 'export') {
      exportUserData(exportFormat, includeUrls);
    } else if (flow === 'changePassword') {
      setNewPwd('');
      setConfirmPwd('');
      setPwdError('');
      setShowChangePwdModal(true);
    } else if (flow === 'deleteAccount') {
      setDeleteConfirmInput('');
      setDeleteError('');
      setShowDeleteConfirmModal(true);
    }
  };

  const handleCreateInvite = () => {
    const { oneTimeUrl } = createInvite(inviteHours);
    setLatestOneTimeUrl(oneTimeUrl);
  };

  const handleCopyInvite = async () => {
    if (!latestOneTimeUrl) return;
    try {
      await navigator.clipboard.writeText(latestOneTimeUrl);
      pushToast('success', strings.common.copied);
    } catch {
      pushToast('warning', strings.common.copyFailed);
    }
  };

  const handleChangePwdSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPwd.length < 8 || newPwd !== confirmPwd) {
      setPwdError(strings.settings.passwordMismatchError);
      return;
    }
    setShowChangePwdModal(false);
    changePasswordMock();
  };

  const handleDeleteFinalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (deleteConfirmInput.trim() !== user.username) {
      setDeleteError(strings.settings.deleteConfirmMismatch);
      return;
    }
    setShowDeleteConfirmModal(false);
    deleteAccountMock();
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{strings.settings.title}</h1>
          <p className="page-subtitle">{strings.settings.subtitle}</p>
        </div>
      </div>

      {/* Account & Password */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">{strings.settings.accountSectionTitle}</h2>
            <p className="card-desc">{strings.settings.changePasswordNote}</p>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setReauthFlow('changePassword')}
          >
            <KeyIcon size={14} />
            {strings.settings.changePasswordButton}
          </button>
        </div>

        <div className="list-row-meta">
          <span>
            <strong>{strings.settings.accountNameLabel}：</strong>
            {user.displayName}（{user.username}）
          </span>
          <span>
            <strong>{strings.settings.accountRoleLabel}：</strong>
            {user.role === 'admin'
              ? strings.app.demoUserRoleAdmin
              : strings.app.demoUserRoleUser}
          </span>
        </div>
      </section>

      {/* Privacy Preferences */}
      <section className="card">
        <h2 className="card-title" style={{ marginBottom: 6 }}>
          {strings.settings.privacySectionTitle}
        </h2>
        <div className="switch-row">
          <div>
            <div className="form-label">{strings.settings.discreetSettingTitle}</div>
            <div className="card-desc">{strings.settings.discreetSettingDesc}</div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={discreetMode}
            aria-label={strings.settings.discreetSettingTitle}
            className={`switch-btn ${discreetMode ? 'checked' : ''}`}
            onClick={() => setDiscreetMode(!discreetMode)}
          >
            <span className="switch-thumb" />
          </button>
        </div>
      </section>

      {/* Data Export */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">{strings.settings.exportSectionTitle}</h2>
            <p className="card-desc">{strings.settings.exportSectionDesc}</p>
          </div>
        </div>

        <div className="form-field" style={{ marginBottom: 12 }}>
          <span className="form-label">{strings.settings.exportFormatLabel}</span>
          <div className="pill-row">
            <button
              type="button"
              className={`pill-btn ${exportFormat === 'json' ? 'active' : ''}`}
              onClick={() => setExportFormat('json')}
            >
              {strings.settings.exportFormatJson}
            </button>
            <button
              type="button"
              className={`pill-btn ${exportFormat === 'csv' ? 'active' : ''}`}
              onClick={() => setExportFormat('csv')}
            >
              {strings.settings.exportFormatCsv}
            </button>
          </div>
        </div>

        <label className="checkbox-row" style={{ marginBottom: 14 }}>
          <input
            type="checkbox"
            checked={includeUrls}
            onChange={(e) => setIncludeUrls(e.target.checked)}
          />
          <span>{strings.settings.exportIncludeUrlsLabel}</span>
        </label>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setReauthFlow('export')}
        >
          <ShieldIcon size={15} />
          {strings.settings.exportButton}
        </button>
      </section>

      {/* Admin Invites */}
      {user.role === 'admin' && (
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">{strings.settings.invitesSectionTitle}</h2>
              <p className="card-desc">{strings.settings.invitesSectionDesc}</p>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              gap: 10,
              flexWrap: 'wrap',
              marginBottom: 14,
            }}
          >
            <div className="form-field" style={{ minWidth: 160 }}>
              <label className="form-label" htmlFor="invite-expiry">
                {strings.settings.inviteExpiryLabel}
              </label>
              <select
                id="invite-expiry"
                className="select"
                value={inviteHours}
                onChange={(e) => setInviteHours(Number(e.target.value))}
              >
                <option value={24}>{strings.settings.inviteExpiry24h}</option>
                <option value={72}>{strings.settings.inviteExpiry72h}</option>
                <option value={168}>{strings.settings.inviteExpiry7d}</option>
              </select>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleCreateInvite}
            >
              <PlusIcon size={15} />
              {strings.settings.createInviteButton}
            </button>
          </div>

          {latestOneTimeUrl && (
            <div className="callout callout-info" style={{ marginBottom: 14 }}>
              <KeyIcon className="callout-icon" />
              <div className="callout-body">
                <div className="callout-title">{strings.settings.newInviteOnceTitle}</div>
                <div style={{ margin: '6px 0' }}>
                  <span className="mono-code">{latestOneTimeUrl}</span>
                </div>
                <div style={{ fontSize: 12, marginBottom: 8 }}>
                  {strings.settings.newInviteOnceWarn}
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={handleCopyInvite}
                  >
                    {strings.settings.copyInviteButton}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setLatestOneTimeUrl(null)}
                  >
                    {strings.common.close}
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="item-list">
            {invites.map((inv) => (
              <div
                key={inv.id}
                className="list-row-card"
                style={{ background: 'var(--surface-subtle)', padding: '11px 14px' }}
              >
                <div className="list-row-main">
                  <div className="list-row-title" style={{ fontSize: 14 }}>
                    <span className="mono-code">{inv.codeMasked}</span>
                    {inv.status === 'unused' && (
                      <span className="badge badge-success">
                        {strings.settings.inviteStatusUnused}
                      </span>
                    )}
                    {inv.status === 'used' && (
                      <span className="badge badge-neutral">
                        {strings.settings.inviteStatusUsed}
                      </span>
                    )}
                    {inv.status === 'expired' && (
                      <span className="badge badge-warning">
                        {strings.settings.inviteStatusExpired}
                      </span>
                    )}
                  </div>
                  <div className="list-row-meta">
                    <span>
                      {strings.settings.inviteCreatedPrefix}
                      {inv.createdAt}
                    </span>
                    <span>
                      {strings.settings.inviteExpiresPrefix}
                      {inv.expiresAt}
                    </span>
                    {inv.usedByLabel && (
                      <span>
                        {strings.settings.inviteUsedByPrefix}
                        {inv.usedByLabel}
                      </span>
                    )}
                  </div>
                </div>
                {inv.status === 'unused' && (
                  <div className="list-row-actions">
                    <button
                      type="button"
                      className="btn btn-danger-outline btn-sm"
                      onClick={() => revokeInvite(inv.id)}
                    >
                      {strings.settings.revokeInviteButton}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Danger Zone: Delete Account */}
      <section
        className="card"
        style={{ borderColor: 'var(--danger-border)', background: '#fffafa' }}
      >
        <div className="card-header">
          <div>
            <h2 className="card-title" style={{ color: 'var(--danger)' }}>
              {strings.settings.dangerSectionTitle}
            </h2>
            <p className="card-desc">{strings.settings.dangerSectionDesc}</p>
          </div>
        </div>

        <div className="callout callout-danger" style={{ marginBottom: 14 }}>
          <AlertIcon className="callout-icon" />
          <div className="callout-body">{strings.settings.dangerBackupCaveat}</div>
        </div>

        <button
          type="button"
          className="btn btn-danger"
          onClick={() => setReauthFlow('deleteAccount')}
        >
          <LockIcon size={15} />
          {strings.settings.deleteAccountButton}
        </button>
      </section>

      {/* Re-auth modal */}
      <ReauthModal
        open={reauthFlow !== null}
        actionTitle={
          reauthFlow === 'export'
            ? strings.settings.exportSectionTitle
            : reauthFlow === 'changePassword'
              ? strings.settings.changePasswordModalTitle
              : strings.settings.deleteAccountButton
        }
        onClose={() => setReauthFlow(null)}
        onVerified={handleReauthVerified}
      />

      {/* Change Password Modal */}
      {showChangePwdModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={strings.settings.changePasswordModalTitle}
        >
          <div className="modal-panel">
            <h2 className="modal-title" style={{ marginBottom: 10 }}>
              {strings.settings.changePasswordModalTitle}
            </h2>
            <form onSubmit={handleChangePwdSubmit}>
              <div className="form-field" style={{ marginBottom: 12 }}>
                <label className="form-label" htmlFor="new-pwd">
                  {strings.settings.newPasswordLabel}
                </label>
                <input
                  id="new-pwd"
                  type="password"
                  className="input"
                  value={newPwd}
                  onChange={(e) => {
                    setNewPwd(e.target.value);
                    setPwdError('');
                  }}
                  placeholder={strings.settings.newPasswordPlaceholder}
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="confirm-pwd">
                  {strings.settings.confirmPasswordLabel}
                </label>
                <input
                  id="confirm-pwd"
                  type="password"
                  className="input"
                  value={confirmPwd}
                  onChange={(e) => {
                    setConfirmPwd(e.target.value);
                    setPwdError('');
                  }}
                />
                {pwdError && <span className="form-error">{pwdError}</span>}
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowChangePwdModal(false)}
                >
                  {strings.common.cancel}
                </button>
                <button type="submit" className="btn btn-primary">
                  {strings.common.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Account Final Confirmation Modal */}
      {showDeleteConfirmModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={strings.settings.deleteModalTitle}
        >
          <div className="modal-panel">
            <h2 className="modal-title" style={{ color: 'var(--danger)', marginBottom: 10 }}>
              {strings.settings.deleteModalTitle}
            </h2>
            <p className="card-desc" style={{ marginBottom: 14 }}>
              {strings.settings.deleteModalWarning}
            </p>
            <form onSubmit={handleDeleteFinalSubmit}>
              <div className="form-field">
                <label className="form-label" htmlFor="delete-confirm-user">
                  {formatMessage(strings.settings.deleteConfirmInputLabel, {
                    username: user.username,
                  })}
                </label>
                <input
                  id="delete-confirm-user"
                  type="text"
                  className="input"
                  value={deleteConfirmInput}
                  onChange={(e) => {
                    setDeleteConfirmInput(e.target.value);
                    setDeleteError('');
                  }}
                  placeholder={user.username}
                />
                {deleteError && <span className="form-error">{deleteError}</span>}
              </div>
              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowDeleteConfirmModal(false)}
                >
                  {strings.common.cancel}
                </button>
                <button type="submit" className="btn btn-danger">
                  {strings.settings.deleteFinalSubmit}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
