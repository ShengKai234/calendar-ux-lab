import React, { useMemo, useState } from 'react';
import { EyeOffIcon, LockIcon, PlusIcon, ShieldIcon } from '../components/Icons';
import { ReauthModal } from '../components/ReauthModal';
import { DEMO_TODAY } from '../data/mockData';
import { formatMessage, formatShortDateTw, strings } from '../i18n';
import { useApp } from '../store/AppContext';
import type { CycleRecord, CycleSymptom, FlowLevel } from '../types/models';
import { calculateCycleStats, diffDays } from '../utils/helpers';

const FLOW_OPTIONS: FlowLevel[] = ['light', 'medium', 'heavy'];
const SYMPTOM_OPTIONS: CycleSymptom[] = ['fatigue', 'headache', 'cramps', 'mood'];

export const CycleScreen: React.FC = () => {
  const {
    cycleRecords,
    addCycleRecord,
    updateCycleRecord,
    deleteCycleRecord,
    discreetMode,
    setDiscreetMode,
    privacyCurtain,
    setPrivacyCurtain,
    cycleReauthGuard,
    setCycleReauthGuard,
  } = useApp();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [startDate, setStartDate] = useState(DEMO_TODAY);
  const [endDate, setEndDate] = useState(DEMO_TODAY);
  const [flow, setFlow] = useState<FlowLevel>('medium');
  const [symptoms, setSymptoms] = useState<CycleSymptom[]>([]);
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');

  const [expandedIds, setExpandedIds] = useState<string[]>([]);
  const [reauthUnlocked, setReauthUnlocked] = useState(false);
  const [pendingExpandId, setPendingExpandId] = useState<string | null>(null);

  const sortedRecords = useMemo(
    () => [...cycleRecords].sort((a, b) => b.startDate.localeCompare(a.startDate)),
    [cycleRecords],
  );

  const stats = useMemo(
    () => calculateCycleStats(cycleRecords, DEMO_TODAY),
    [cycleRecords],
  );

  const flowLabels = discreetMode
    ? strings.cycle.flowsDiscreet
    : strings.cycle.flowsNormal;
  const symptomLabels = discreetMode
    ? strings.cycle.symptomsDiscreet
    : strings.cycle.symptomsNormal;

  const openAdd = () => {
    setEditingId(null);
    setStartDate(DEMO_TODAY);
    setEndDate(DEMO_TODAY);
    setFlow('medium');
    setSymptoms([]);
    setNote('');
    setFormError('');
    setShowForm(true);
  };

  const openEdit = (rec: CycleRecord) => {
    setEditingId(rec.id);
    setStartDate(rec.startDate);
    setEndDate(rec.endDate);
    setFlow(rec.flow);
    setSymptoms(rec.symptoms);
    setNote(rec.note);
    setFormError('');
    setShowForm(true);
  };

  const toggleSymptom = (sym: CycleSymptom) => {
    setSymptoms((prev) =>
      prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym],
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (endDate < startDate) {
      setFormError(strings.cycle.validationDates);
      return;
    }
    const payload = {
      startDate,
      endDate,
      flow,
      symptoms,
      note: note.trim(),
    };
    if (editingId) {
      updateCycleRecord({ id: editingId, ...payload });
    } else {
      addCycleRecord(payload);
    }
    setShowForm(false);
    setEditingId(null);
  };

  const handleToggleDetail = (id: string) => {
    if (expandedIds.includes(id)) {
      setExpandedIds((prev) => prev.filter((x) => x !== id));
      return;
    }
    if (cycleReauthGuard && !reauthUnlocked) {
      setPendingExpandId(id);
      return;
    }
    setExpandedIds((prev) => [...prev, id]);
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {discreetMode ? strings.cycle.titleDiscreet : strings.cycle.titleNormal}
          </h1>
          <p className="page-subtitle">
            {discreetMode ? strings.cycle.subtitleDiscreet : strings.cycle.subtitleNormal}
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAdd}>
          <PlusIcon size={16} />
          {discreetMode ? strings.cycle.addButtonDiscreet : strings.cycle.addButtonNormal}
        </button>
      </div>

      {/* Privacy Controls Card */}
      <section className="card" style={{ marginBottom: 16 }}>
        <div className="card-header" style={{ marginBottom: 6 }}>
          <h2 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <EyeOffIcon size={16} />
            {strings.cycle.privacyBarTitle}
          </h2>
          <span
            className={`badge ${
              discreetMode ? 'badge-cycle-discreet' : 'badge-cycle-normal'
            }`}
          >
            <LockIcon size={10} />
            {strings.app.encryptedBadge}
          </span>
        </div>

        <div className="switch-row">
          <div>
            <div className="form-label">{strings.cycle.discreetToggleLabel}</div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={discreetMode}
            aria-label={strings.cycle.discreetToggleLabel}
            className={`switch-btn ${discreetMode ? 'checked' : ''}`}
            onClick={() => setDiscreetMode(!discreetMode)}
          >
            <span className="switch-thumb" />
          </button>
        </div>

        <div className="switch-row">
          <div>
            <div className="form-label">{strings.cycle.curtainToggleLabel}</div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={privacyCurtain}
            aria-label={strings.cycle.curtainToggleLabel}
            className={`switch-btn ${privacyCurtain ? 'checked' : ''}`}
            onClick={() => setPrivacyCurtain(!privacyCurtain)}
          >
            <span className="switch-thumb" />
          </button>
        </div>

        <div className="switch-row">
          <div>
            <div className="form-label">{strings.cycle.reauthGuardLabel}</div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={cycleReauthGuard}
            aria-label={strings.cycle.reauthGuardLabel}
            className={`switch-btn ${cycleReauthGuard ? 'checked' : ''}`}
            onClick={() => {
              const next = !cycleReauthGuard;
              setCycleReauthGuard(next);
              if (next) {
                setExpandedIds([]);
                setReauthUnlocked(false);
              }
            }}
          >
            <span className="switch-thumb" />
          </button>
        </div>

        <div className="callout callout-info" style={{ marginTop: 10, marginBottom: 0 }}>
          <ShieldIcon size={15} className="callout-icon" />
          <div className="callout-body">{strings.cycle.privacySurfaceNote}</div>
        </div>
      </section>

      <div className="callout callout-warning">
        <ShieldIcon className="callout-icon" />
        <div className="callout-body">
          <div className="callout-title">{strings.cycle.assumptionsTitle}</div>
          <ul className="assumptions-list">
            {strings.cycle.assumptionsList.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </div>

      {showForm && (
        <section className="card" style={{ marginBottom: 16 }}>
          <h2 className="card-title" style={{ marginBottom: 12 }}>
            {editingId ? strings.cycle.editFormTitle : strings.cycle.addFormTitle}
          </h2>
          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <div className="form-field">
                <label className="form-label" htmlFor="cyc-start">
                  {strings.cycle.startDateLabel}
                </label>
                <input
                  id="cyc-start"
                  type="date"
                  className="input"
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    setFormError('');
                  }}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="cyc-end">
                  {strings.cycle.endDateLabel}
                </label>
                <input
                  id="cyc-end"
                  type="date"
                  className="input"
                  value={endDate}
                  onChange={(e) => {
                    setEndDate(e.target.value);
                    setFormError('');
                  }}
                />
              </div>

              <div className="form-field full">
                <span className="form-label">
                  {discreetMode
                    ? strings.cycle.flowLabelDiscreet
                    : strings.cycle.flowLabelNormal}
                </span>
                <div className="pill-row">
                  {FLOW_OPTIONS.map((fl) => (
                    <button
                      key={fl}
                      type="button"
                      className={`pill-btn ${flow === fl ? 'active' : ''}`}
                      onClick={() => setFlow(fl)}
                    >
                      {flowLabels[fl]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-field full">
                <span className="form-label">
                  {discreetMode
                    ? strings.cycle.symptomsLabelDiscreet
                    : strings.cycle.symptomsLabelNormal}
                </span>
                <div className="pill-row">
                  {SYMPTOM_OPTIONS.map((sym) => (
                    <button
                      key={sym}
                      type="button"
                      className={`pill-btn ${symptoms.includes(sym) ? 'active' : ''}`}
                      onClick={() => toggleSymptom(sym)}
                    >
                      {symptomLabels[sym]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-field full">
                <label className="form-label" htmlFor="cyc-note">
                  {strings.cycle.noteLabel}
                </label>
                <textarea
                  id="cyc-note"
                  className="textarea"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={strings.cycle.notePlaceholder}
                />
                {formError && <span className="form-error">{formError}</span>}
              </div>
            </div>

            <div className="modal-footer" style={{ marginTop: 14 }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowForm(false)}
              >
                {strings.common.cancel}
              </button>
              <button type="submit" className="btn btn-primary">
                <LockIcon size={14} />
                {strings.common.save}
              </button>
            </div>
          </form>
        </section>
      )}

      {privacyCurtain && (
        <div className="callout callout-neutral" style={{ alignItems: 'center' }}>
          <EyeOffIcon className="callout-icon" />
          <div className="callout-body">{strings.cycle.curtainActiveNotice}</div>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setPrivacyCurtain(false)}
          >
            {strings.cycle.curtainUnlockButton}
          </button>
        </div>
      )}

      {/* Overview Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">
            {discreetMode
              ? strings.cycle.statSinceStartLabelDiscreet
              : strings.cycle.statSinceStartLabelNormal}
          </div>
          <div className={`stat-value ${privacyCurtain ? 'blurred-sensitive' : ''}`}>
            {stats.daysSinceLastStart !== null
              ? `${stats.daysSinceLastStart} ${strings.common.dayUnit}`
              : strings.expenses.noDataDash}
          </div>
          <div className="stat-sub">
            {stats.averageDurationDays !== null
              ? `${strings.cycle.statAverageDurationLabel}：${stats.averageDurationDays} ${strings.common.dayUnit}`
              : strings.cycle.statInsufficientData}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">{strings.cycle.statAverageCycleLabel}</div>
          <div className={`stat-value ${privacyCurtain ? 'blurred-sensitive' : ''}`}>
            {stats.averageCycleDays !== null
              ? `${stats.averageCycleDays} ${strings.common.dayUnit}`
              : strings.cycle.statInsufficientData}
          </div>
          <div className="stat-sub">
            {formatMessage(strings.common.itemCount, { count: sortedRecords.length })}
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-label">
            {discreetMode
              ? strings.cycle.statNextEstimateLabelDiscreet
              : strings.cycle.statNextEstimateLabelNormal}
          </div>
          <div className={`stat-value ${privacyCurtain ? 'blurred-sensitive' : ''}`}>
            {stats.nextEstimateStart && stats.nextEstimateEnd
              ? `${formatShortDateTw(stats.nextEstimateStart)} – ${formatShortDateTw(
                  stats.nextEstimateEnd,
                )}`
              : strings.cycle.statInsufficientData}
          </div>
          <div className="stat-sub">{strings.cycle.statDisclaimer}</div>
        </div>
      </div>

      {/* History List */}
      <section className="card">
        <div className="card-header">
          <h2 className="card-title">
            {discreetMode
              ? strings.cycle.historyTitleDiscreet
              : strings.cycle.historyTitleNormal}
          </h2>
          {cycleReauthGuard && !reauthUnlocked && (
            <span className="badge badge-warning">
              <LockIcon size={11} />
              {strings.cycle.reauthGuardLabel}
            </span>
          )}
        </div>

        {sortedRecords.length === 0 ? (
          <p className="card-desc">{strings.cycle.emptyRecords}</p>
        ) : (
          <div className="item-list">
            {sortedRecords.map((rec) => {
              const duration = Math.max(1, diffDays(rec.startDate, rec.endDate) + 1);
              const isExpanded = expandedIds.includes(rec.id) && !privacyCurtain;

              return (
                <article
                  key={rec.id}
                  className="list-row-card"
                  style={{ background: 'var(--surface-subtle)' }}
                >
                  <div className="list-row-main">
                    <div className="list-row-title">
                      <span
                        className={`cycle-mini-dot ${
                          discreetMode ? 'discreet' : 'normal'
                        }`}
                      />
                      <span>
                        {rec.startDate} – {rec.endDate}
                      </span>
                      <span
                        className={`badge ${
                          discreetMode ? 'badge-cycle-discreet' : 'badge-cycle-normal'
                        }`}
                      >
                        {formatMessage(strings.cycle.durationLabel, { days: duration })}
                      </span>
                    </div>

                    {isExpanded && (
                      <div
                        style={{
                          marginTop: 10,
                          paddingTop: 10,
                          borderTop: '1px solid var(--border)',
                          fontSize: 13,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 6,
                        }}
                      >
                        <div>
                          <strong>
                            {discreetMode
                              ? strings.cycle.flowLabelDiscreet
                              : strings.cycle.flowLabelNormal}
                            ：
                          </strong>
                          {flowLabels[rec.flow]}
                        </div>
                        <div>
                          <strong>
                            {discreetMode
                              ? strings.cycle.symptomsLabelDiscreet
                              : strings.cycle.symptomsLabelNormal}
                            ：
                          </strong>
                          {rec.symptoms.length > 0
                            ? rec.symptoms.map((s) => symptomLabels[s]).join('、')
                            : strings.common.none}
                        </div>
                        {rec.note && (
                          <div>
                            <strong>{strings.cycle.noteLabel}：</strong>
                            {rec.note}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="list-row-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={privacyCurtain}
                      onClick={() => handleToggleDetail(rec.id)}
                    >
                      {isExpanded
                        ? strings.cycle.hideDetailButton
                        : cycleReauthGuard && !reauthUnlocked
                          ? strings.cycle.unlockDetailButton
                          : strings.cycle.showDetailButton}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => openEdit(rec)}
                    >
                      {strings.common.edit}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger-outline btn-sm"
                      onClick={() => deleteCycleRecord(rec.id)}
                    >
                      {strings.common.delete}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <ReauthModal
        open={pendingExpandId !== null}
        actionTitle={strings.cycle.unlockDetailButton}
        onClose={() => setPendingExpandId(null)}
        onVerified={() => {
          setReauthUnlocked(true);
          if (pendingExpandId) {
            setExpandedIds((prev) => [...prev, pendingExpandId]);
          }
          setPendingExpandId(null);
        }}
      />
    </div>
  );
};
