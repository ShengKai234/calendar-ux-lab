import React, { useState } from 'react';
import { DevicesIcon, KeyIcon, PlusIcon, ShieldIcon } from '../components/Icons';
import { ReauthModal } from '../components/ReauthModal';
import { formatMessage, strings } from '../i18n';
import { useApp } from '../store/AppContext';

export const DevicesScreen: React.FC = () => {
  const {
    devices,
    passkeys,
    renameDevice,
    revokeDevice,
    revokeOtherDevices,
    revokeAllDevices,
    addPasskey,
    removePasskey,
  } = useApp();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftLabel, setDraftLabel] = useState('');
  const [confirmMode, setConfirmMode] = useState<'none' | 'others' | 'all'>('none');
  const [reauthAction, setReauthAction] = useState<
    null | { type: 'addPasskey' } | { type: 'removePasskey'; id: string }
  >(null);

  const otherCount = devices.filter((d) => !d.isCurrent).length;

  const startRename = (id: string, currentLabel: string) => {
    setEditingId(id);
    setDraftLabel(currentLabel);
  };

  const saveRename = (id: string) => {
    if (draftLabel.trim()) {
      renameDevice(id, draftLabel.trim());
    }
    setEditingId(null);
  };

  const handleReauthVerified = () => {
    if (!reauthAction) return;
    if (reauthAction.type === 'addPasskey') {
      addPasskey();
    } else if (reauthAction.type === 'removePasskey') {
      removePasskey(reauthAction.id);
    }
    setReauthAction(null);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{strings.devices.title}</h1>
          <p className="page-subtitle">{strings.devices.subtitle}</p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={otherCount === 0}
            onClick={() => setConfirmMode('others')}
          >
            {strings.devices.revokeOthersButton}
          </button>
          <button
            type="button"
            className="btn btn-danger-outline"
            disabled={devices.length === 0}
            onClick={() => setConfirmMode('all')}
          >
            {strings.devices.revokeAllButton}
          </button>
        </div>
      </div>

      <div className="callout callout-info">
        <ShieldIcon className="callout-icon" />
        <div className="callout-body">{strings.devices.securityNote}</div>
      </div>

      <div className="item-list" style={{ marginBottom: 24 }}>
        {devices.map((device) => (
          <div key={device.id} className="list-row-card">
            <div className="list-row-main">
              {editingId === device.id ? (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <input
                    type="text"
                    className="input"
                    style={{ maxWidth: 280 }}
                    value={draftLabel}
                    onChange={(e) => setDraftLabel(e.target.value)}
                    placeholder={strings.devices.renamePlaceholder}
                    aria-label={strings.devices.renamePlaceholder}
                  />
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => saveRename(device.id)}
                  >
                    {strings.common.save}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => setEditingId(null)}
                  >
                    {strings.common.cancel}
                  </button>
                </div>
              ) : (
                <div className="list-row-title">
                  <DevicesIcon size={16} />
                  <span>{device.label}</span>
                  {device.isCurrent && (
                    <span className="badge badge-primary">{strings.devices.currentBadge}</span>
                  )}
                </div>
              )}

              <div className="list-row-meta">
                <span>{device.browserSummary}</span>
                <span>
                  {strings.devices.lastSeenPrefix}
                  {device.lastSeenLabel}
                </span>
                <span>
                  {strings.devices.createdPrefix}
                  {device.createdAt}
                </span>
                <span>
                  {strings.devices.expiryPrefix}
                  {device.idleExpiresLabel}
                </span>
              </div>
            </div>

            <div className="list-row-actions">
              {editingId !== device.id && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => startRename(device.id, device.label)}
                >
                  {strings.devices.renameButton}
                </button>
              )}
              {!device.isCurrent && (
                <button
                  type="button"
                  className="btn btn-danger-outline btn-sm"
                  onClick={() => revokeDevice(device.id)}
                >
                  {strings.devices.revokeButton}
                </button>
              )}
            </div>
          </div>
        ))}

        {otherCount === 0 && (
          <div className="callout callout-neutral" style={{ marginBottom: 0 }}>
            <div className="callout-body">{strings.devices.emptyOtherSessions}</div>
          </div>
        )}
      </div>

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">{strings.devices.passkeysTitle}</h2>
            <p className="card-desc">{strings.devices.passkeysSubtitle}</p>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setReauthAction({ type: 'addPasskey' })}
          >
            <PlusIcon size={14} />
            {strings.devices.addPasskeyButton}
          </button>
        </div>

        <div className="item-list">
          {passkeys.map((pk) => (
            <div
              key={pk.id}
              className="list-row-card"
              style={{ background: 'var(--surface-subtle)' }}
            >
              <div className="list-row-main">
                <div className="list-row-title">
                  <KeyIcon size={15} />
                  <span>{pk.label}</span>
                  <span className="badge badge-neutral">
                    {pk.synced
                      ? strings.devices.passkeySyncedBadge
                      : strings.devices.passkeyLocalBadge}
                  </span>
                </div>
                <div className="list-row-meta">
                  <span>
                    {strings.devices.passkeyCreatedPrefix}
                    {pk.createdAt}
                  </span>
                  <span>
                    {strings.devices.passkeyLastUsedPrefix}
                    {pk.lastUsedLabel}
                  </span>
                </div>
              </div>
              <div className="list-row-actions">
                <button
                  type="button"
                  className="btn btn-danger-outline btn-sm"
                  onClick={() => setReauthAction({ type: 'removePasskey', id: pk.id })}
                >
                  {strings.devices.removePasskeyButton}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {confirmMode !== 'none' && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={
            confirmMode === 'others'
              ? strings.devices.confirmRevokeOthersTitle
              : strings.devices.confirmRevokeAllTitle
          }
        >
          <div className="modal-panel">
            <h2 className="modal-title" style={{ marginBottom: 10 }}>
              {confirmMode === 'others'
                ? strings.devices.confirmRevokeOthersTitle
                : strings.devices.confirmRevokeAllTitle}
            </h2>
            <p className="card-desc">
              {confirmMode === 'others'
                ? formatMessage(strings.devices.confirmRevokeOthersBody, {
                    count: otherCount,
                  })
                : strings.devices.confirmRevokeAllBody}
            </p>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setConfirmMode('none')}
              >
                {strings.common.cancel}
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  const mode = confirmMode;
                  setConfirmMode('none');
                  if (mode === 'others') revokeOtherDevices();
                  else revokeAllDevices();
                }}
              >
                {strings.common.confirm}
              </button>
            </div>
          </div>
        </div>
      )}

      <ReauthModal
        open={reauthAction !== null}
        actionTitle={
          reauthAction?.type === 'addPasskey'
            ? strings.devices.addPasskeyButton
            : strings.devices.removePasskeyButton
        }
        onClose={() => setReauthAction(null)}
        onVerified={handleReauthVerified}
      />
    </div>
  );
};
