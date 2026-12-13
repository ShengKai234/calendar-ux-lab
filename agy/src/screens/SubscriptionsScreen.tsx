import React, { useState } from 'react';
import { AlertIcon, LockIcon, PlusIcon, RefreshIcon, ShieldIcon } from '../components/Icons';
import { SUBSCRIPTION_COLORS } from '../data/mockData';
import { formatMessage, strings } from '../i18n';
import { useApp } from '../store/AppContext';
import type { CalendarSubscription } from '../types/models';
import { validateAndMaskIcalUrl } from '../utils/helpers';

export const SubscriptionsScreen: React.FC = () => {
  const { subscriptions, addSubscription, syncSubscription, deleteSubscription } = useApp();
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState('');
  const [rawUrl, setRawUrl] = useState('');
  const [color, setColor] = useState<string>(SUBSCRIPTION_COLORS[3]);
  const [formError, setFormError] = useState('');
  const [pendingDelete, setPendingDelete] = useState<CalendarSubscription | null>(null);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError(strings.subscriptions.validationNameRequired);
      return;
    }
    const validation = validateAndMaskIcalUrl(rawUrl);
    if (!validation.ok) {
      if (validation.reason === 'httpsOnly') {
        setFormError(strings.subscriptions.validationHttpsOnly);
      } else if (validation.reason === 'port443Only') {
        setFormError(strings.subscriptions.validationPort443Only);
      } else if (validation.reason === 'privateHostBlocked') {
        setFormError(strings.subscriptions.validationPrivateHost);
      } else {
        setFormError(strings.subscriptions.validationInvalidUrl);
      }
      return;
    }
    addSubscription(name.trim(), validation.maskedUrl, color);
    setName('');
    setRawUrl('');
    setFormError('');
    setShowAddForm(false);
  };

  const renderErrorDetail = (sub: CalendarSubscription) => {
    if (sub.errorDetailKey === 'timeout') return strings.subscriptions.errorTimeout;
    if (sub.errorDetailKey === 'invalidIcal') return strings.subscriptions.errorInvalidIcal;
    if (sub.errorDetailKey === 'blockedPrivate') return strings.subscriptions.errorBlockedPrivate;
    return strings.subscriptions.errorTimeout;
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">{strings.subscriptions.title}</h1>
          <p className="page-subtitle">{strings.subscriptions.subtitle}</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setShowAddForm(!showAddForm);
            setFormError('');
          }}
        >
          <PlusIcon size={16} />
          {strings.subscriptions.addButton}
        </button>
      </div>

      <div className="callout callout-info">
        <ShieldIcon className="callout-icon" />
        <div className="callout-body">{strings.subscriptions.securityBanner}</div>
      </div>

      {showAddForm && (
        <section className="card" style={{ marginBottom: 16 }}>
          <h2 className="card-title" style={{ marginBottom: 12 }}>
            {strings.subscriptions.addFormTitle}
          </h2>
          <form onSubmit={handleAddSubmit}>
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="sub-name">
                  {strings.subscriptions.nameLabel}
                </label>
                <input
                  id="sub-name"
                  type="text"
                  className="input"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setFormError('');
                  }}
                  placeholder={strings.subscriptions.namePlaceholder}
                />
              </div>

              <div className="form-field">
                <span className="form-label">{strings.subscriptions.colorLabel}</span>
                <div className="swatch-row" style={{ paddingTop: 4 }}>
                  {SUBSCRIPTION_COLORS.map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      className={`swatch-btn ${color === swatch ? 'selected' : ''}`}
                      style={{ background: swatch }}
                      onClick={() => setColor(swatch)}
                      aria-label={swatch}
                    />
                  ))}
                </div>
              </div>

              <div className="form-field full">
                <label className="form-label" htmlFor="sub-url">
                  {strings.subscriptions.urlLabel}
                </label>
                <input
                  id="sub-url"
                  type="url"
                  className="input"
                  value={rawUrl}
                  onChange={(e) => {
                    setRawUrl(e.target.value);
                    setFormError('');
                  }}
                  placeholder={strings.subscriptions.urlPlaceholder}
                />
                <span className="form-hint">{strings.subscriptions.urlHelper}</span>
                {formError && <span className="form-error">{formError}</span>}
              </div>
            </div>

            <div className="modal-footer" style={{ marginTop: 14 }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowAddForm(false)}
              >
                {strings.common.cancel}
              </button>
              <button type="submit" className="btn btn-primary">
                <LockIcon size={14} />
                {strings.subscriptions.submitAddButton}
              </button>
            </div>
          </form>
        </section>
      )}

      {subscriptions.length === 0 ? (
        <div className="card">
          <p className="card-desc">{strings.subscriptions.emptyState}</p>
        </div>
      ) : (
        <div className="item-list" style={{ marginBottom: 16 }}>
          {subscriptions.map((sub) => (
            <article key={sub.id} className="list-row-card">
              <div className="list-row-main">
                <div className="list-row-title">
                  <span className="color-dot" style={{ background: sub.color }} />
                  <span>{sub.name}</span>
                  {sub.status === 'ok' && (
                    <span className="badge badge-success">
                      {strings.subscriptions.statusOk}
                    </span>
                  )}
                  {sub.status === 'error' && (
                    <span className="badge badge-danger">
                      {strings.subscriptions.statusError}
                      {sub.errorCode ? ` · ${sub.errorCode}` : ''}
                    </span>
                  )}
                  {sub.status === 'syncing' && (
                    <span className="badge badge-primary">
                      {strings.subscriptions.statusSyncing}
                    </span>
                  )}
                </div>

                <div style={{ marginTop: 8 }}>
                  <span className="mono-code" aria-label={strings.subscriptions.maskedUrlLabel}>
                    {sub.maskedUrl}
                  </span>
                </div>

                <div className="list-row-meta" style={{ marginTop: 8 }}>
                  <span>
                    {strings.subscriptions.lastSyncedPrefix}
                    {sub.lastSyncedLabel}
                  </span>
                  <span>
                    {strings.subscriptions.eventsCountPrefix}
                    {formatMessage(strings.common.itemCount, { count: sub.eventCount })}
                  </span>
                </div>

                {sub.status === 'error' && (
                  <div
                    className="callout callout-danger"
                    style={{ marginTop: 10, marginBottom: 0, padding: '8px 12px' }}
                  >
                    <AlertIcon size={15} className="callout-icon" />
                    <div className="callout-body">{renderErrorDetail(sub)}</div>
                  </div>
                )}
              </div>

              <div className="list-row-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={sub.status === 'syncing'}
                  onClick={() => syncSubscription(sub.id)}
                >
                  <RefreshIcon size={14} />
                  {sub.status === 'error'
                    ? strings.subscriptions.retrySyncButton
                    : strings.subscriptions.syncNowButton}
                </button>
                <button
                  type="button"
                  className="btn btn-danger-outline btn-sm"
                  onClick={() => setPendingDelete(sub)}
                >
                  {strings.subscriptions.deleteButton}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="callout callout-neutral" style={{ marginBottom: 0 }}>
        <div className="callout-body">
          <div className="callout-title">{strings.subscriptions.syncPolicyTitle}</div>
          <div>{strings.subscriptions.syncPolicyBody}</div>
        </div>
      </div>

      {pendingDelete && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={strings.subscriptions.confirmDeleteTitle}
        >
          <div className="modal-panel">
            <h2 className="modal-title" style={{ marginBottom: 10 }}>
              {strings.subscriptions.confirmDeleteTitle}
            </h2>
            <p className="card-desc">
              {formatMessage(strings.subscriptions.confirmDeleteBody, {
                name: pendingDelete.name,
                count: pendingDelete.eventCount,
              })}
            </p>
            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setPendingDelete(null)}
              >
                {strings.common.cancel}
              </button>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => {
                  deleteSubscription(pendingDelete.id);
                  setPendingDelete(null);
                }}
              >
                {strings.subscriptions.deleteButton}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
