import { useState, type FormEvent } from 'react'
import { t } from '../i18n/index.ts'
import { cycleLengths, summarizeCycles } from '../lib/cycle.ts'
import { daysBetween, parts } from '../lib/dates.ts'
import {
  FLOWS, SYMPTOMS, cycleRecords, deleteTracker, findTracker, pageName, previewName, renameTracker, saveCycleEntry, setArchived, updateTracker,
  type CycleEntry, type Symptom, type Tracker, type TrackerIcon,
} from '../lib/trackers.ts'
import { TODAY } from '../mock/data.ts'
import { go } from '../state/router.ts'
import { newId, useStore } from '../state/store.tsx'
import { Assumptions, Confirm, Dialog, Field, ReauthForm, Switch } from '../components/ui.tsx'
import { Icon } from '../components/Icon.tsx'
import { TrackerHome } from './Trackers.tsx'

const ICONS = ['leaf', 'star', 'bookmark', 'ring'] as const satisfies readonly TrackerIcon[]

function RecordForm({ tracker, existing, onDone }: { tracker: Tracker; existing?: CycleEntry; onDone: () => void }) {
  const { state, update, notify } = useStore()
  const [r, setR] = useState<CycleEntry>(existing ?? { id: newId(), trackerId: tracker.id, start: TODAY, flow: 'medium', symptoms: [] })
  const [error, setError] = useState<{ start?: string; end?: string }>({})
  const legend = tracker.privacy.discreetLabel !== null ? t.cycle.level.discreet : t.cycle.level.explicit
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const entry: CycleEntry = { ...r, note: r.note?.trim() || undefined }
    const pre: typeof error = !entry.start ? { start: t.cycle.errorDate }
      : entry.start > TODAY ? { start: t.cycle.errorFuture }
        : entry.end && entry.end < entry.start ? { end: t.cycle.errorOrder }
          : entry.end && entry.end > TODAY ? { end: t.cycle.errorFuture } : {}
    const saved = pre.start || pre.end ? null : saveCycleEntry(state, entry)
    setError(saved && 'error' in saved ? { start: t.cycle.errorOverlap } : pre)
    if (!saved || !('data' in saved)) return
    update(() => ({ cycleEntries: saved.data.cycleEntries }))
    notify(t.cycle.saved)
    onDone()
  }
  const toggleSymptom = (s: Symptom) =>
    setR({ ...r, symptoms: r.symptoms.includes(s) ? r.symptoms.filter((x) => x !== s) : [...r.symptoms, s] })
  return (
    <form onSubmit={submit} noValidate>
      <div className="two">
        <Field label={t.cycle.start} error={error.start}>{(a) => <input {...a} type="date" max={TODAY} value={r.start} onChange={(e) => setR({ ...r, start: e.target.value })} />}</Field>
        <Field label={t.cycle.end} help={t.cycle.endHelp} error={error.end}>{(a) => <input {...a} type="date" max={TODAY} value={r.end ?? ''} onChange={(e) => setR({ ...r, end: e.target.value || undefined })} />}</Field>
      </div>
      <fieldset className="choices"><legend>{legend}</legend>
        {FLOWS.map((l) => <label key={l}><input type="radio" name="flow" checked={r.flow === l} onChange={() => setR({ ...r, flow: l })} /><span>{t.cycle.levels[l]}</span></label>)}
      </fieldset>
      <fieldset className="choices"><legend>{t.cycle.signs}</legend>
        {SYMPTOMS.map((s) => <label key={s}><input type="checkbox" checked={r.symptoms.includes(s)} onChange={() => toggleSymptom(s)} /><span>{t.cycle.symptoms[s]}</span></label>)}
      </fieldset>
      <Field label={t.cycle.note}>{(a) => <input {...a} maxLength={100} value={r.note ?? ''} onChange={(e) => setR({ ...r, note: e.target.value })} />}</Field>
      <div className="actions">
        {existing && <button type="button" className="btn danger-text push" onClick={() => {
          update((s) => ({ cycleEntries: s.cycleEntries.filter((x) => x.id !== existing.id) }))
          notify(t.cycle.deleted)
          onDone()
        }}>{t.common.delete}</button>}
        <button type="button" className="btn" onClick={onDone}>{t.common.cancel}</button>
        <button type="submit" className="btn primary">{t.common.save}</button>
      </div>
    </form>
  )
}

function Privacy({ tracker }: { tracker: Tracker }) {
  const { update } = useStore()
  const p = tracker.privacy
  const discreet = p.discreetLabel !== null
  const set = (patch: Parameters<typeof updateTracker>[2], privacy?: Parameters<typeof updateTracker>[3]) =>
    update((s) => updateTracker(s, tracker.id, patch, privacy))
  return (
    <section className="paper privacy">
      <h2>{t.cycle.privacy}</h2>
      <Switch label={t.cycle.discreet} help={t.cycle.discreetHelp} checked={discreet} onChange={(on) => set({}, { discreetLabel: on ? '' : null })} />
      {discreet && <Field label={t.cycle.label}>{(a) => <input {...a} maxLength={8} placeholder={t.cycle.neutralName} value={p.discreetLabel ?? ''} onChange={(e) => set({}, { discreetLabel: e.target.value })} />}</Field>}
      <fieldset className="choices icons"><legend>{t.cycle.icon}</legend>
        {ICONS.map((i) => <label key={i}><input type="radio" name="icon" aria-label={t.cycle.iconNames[i]} checked={tracker.icon === i} onChange={() => set({ icon: i })} /><span><Icon name={i} /></span></label>)}
      </fieldset>
      <Switch label={t.cycle.showOnCalendar} help={t.cycle.showOnCalendarHelp} checked={p.showOnCalendar} onChange={(showOnCalendar) => set({}, { showOnCalendar })} />
      <Switch label={t.cycle.showEstimate} help={t.cycle.showEstimateHelp} checked={tracker.showEstimate} onChange={(showEstimate) => set({ showEstimate })} />
      <Switch label={t.cycle.lock} help={t.cycle.lockHelp} checked={p.reauthOnOpen} onChange={(reauthOnOpen) => set({}, { reauthOnOpen })} />
      <h3>{t.cycle.preview}</h3>
      <dl className="glimpse">
        <div><dt>{t.cycle.previewCell}</dt><dd><span className="glimpse-cell"><b className="num">{parts(TODAY).d}</b>{p.showOnCalendar && !tracker.archived && <Icon name={tracker.icon} size={14} />}</span></dd></div>
        <div><dt>{t.cycle.previewMenu}</dt><dd><Icon name="bookmark" size={16} />{t.trackers.home}</dd></div>
        <div><dt>{t.cycle.previewTab}</dt><dd>{previewName(tracker, t.cycle.neutralName)}</dd></div>
      </dl>
    </section>
  )
}

function Manage({ tracker, count }: { tracker: Tracker; count: number }) {
  const { update, notify } = useStore()
  const [dialog, setDialog] = useState<'rename' | 'delete' | null>(null)
  const [name, setName] = useState(tracker.name)
  const [error, setError] = useState('')
  return (
    <section className="paper manage">
      <h2>{t.trackers.manage}</h2>
      <div className="actions start wrap">
        <button type="button" className="btn" onClick={() => { setName(tracker.name); setError(''); setDialog('rename') }}><Icon name="edit" size={18} />{t.trackers.rename}</button>
        <button type="button" className="btn" onClick={() => {
          update((s) => setArchived(s, tracker.id, !tracker.archived))
          notify(tracker.archived ? t.trackers.unarchivedDone : t.trackers.archivedDone)
        }}>{tracker.archived ? t.trackers.unarchive : t.trackers.archive}</button>
        <button type="button" className="btn danger-text" onClick={() => setDialog('delete')}>{t.trackers.delete}</button>
      </div>
      {dialog === 'rename' && <Dialog title={t.trackers.renameTitle} onClose={() => setDialog(null)}>
        <form noValidate onSubmit={(e) => {
          e.preventDefault()
          if (!name.trim()) { setError(t.trackers.nameError); return }
          update((s) => renameTracker(s, tracker.id, name))
          notify(t.trackers.renamed)
          setDialog(null)
        }}>
          <Field label={t.trackers.name} help={t.trackers.nameHelp} error={error}>{(a) => <input {...a} maxLength={20} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
          <div className="actions">
            <button type="button" className="btn" onClick={() => setDialog(null)}>{t.common.cancel}</button>
            <button type="submit" className="btn primary">{t.common.save}</button>
          </div>
        </form>
      </Dialog>}
      {dialog === 'delete' && <Confirm title={t.trackers.deleteTitle(previewName(tracker, t.cycle.neutralName))} body={t.trackers.deleteBody(count)}
        action={t.common.delete} onClose={() => setDialog(null)} onConfirm={() => {
          update((s) => deleteTracker(s, tracker.id))
          notify(t.trackers.deleteDone)
          go('personal')
        }} />}
    </section>
  )
}

function CycleDetail({ tracker }: { tracker: Tracker }) {
  const { state, update, notify } = useStore()
  const p = tracker.privacy
  // Locked again on every visit while the lock setting is on.
  const [shown, setShown] = useState(!p.reauthOnOpen)
  const [editing, setEditing] = useState<CycleEntry | 'new' | null>(null)
  const title = pageName(tracker, t.cycle.neutralName)
  const back = <p className="crumb"><a href="#/personal"><Icon name="left" size={16} />{t.trackers.back}</a></p>

  if (!shown) return (
    <div className="narrow">
      {back}
      <h1>{title}</h1>
      <section className="paper locked">
        <Icon name="lock" size={32} />
        <h2>{p.reauthOnOpen ? t.reauth.title : t.cycle.hiddenTitle}</h2>
        <p>{p.reauthOnOpen ? t.cycle.lockedBody : t.cycle.hiddenBody}</p>
        {p.reauthOnOpen ? <ReauthForm action={t.reauth.confirm} onConfirm={() => setShown(true)} />
          : <button type="button" className="btn primary" onClick={() => setShown(true)}><Icon name="eye" size={18} />{t.cycle.reveal}</button>}
      </section>
    </div>
  )

  const all = cycleRecords(state, tracker.id)
  const s = summarizeCycles(all, TODAY)
  const lengths = new Map(cycleLengths(all).map((c) => [c.id, c.length]))
  const records = [...all].sort((a, b) => b.start.localeCompare(a.start))
  const recorded = (r: { start: string; end: string | null }) => daysBetween(r.start, r.end ?? TODAY) + 1
  const longest = Math.max(1, ...records.map((r) => lengths.get(r.id) ?? daysBetween(r.start, TODAY) + 1))
  const quick = () => {
    if (s.ongoing) update((st) => ({ cycleEntries: st.cycleEntries.map((e) => (e.id === s.latest.id ? { ...e, end: TODAY } : e)) }))
    else {
      const r = saveCycleEntry(state, { id: newId(), trackerId: tracker.id, start: TODAY, flow: 'medium', symptoms: [] })
      if ('error' in r) { notify(t.cycle.errorOverlap); return }
      update(() => ({ cycleEntries: r.data.cycleEntries }))
    }
    notify(t.cycle.saved)
  }
  const recordedToday = !s.ongoing && s.latest?.end === TODAY

  return (
    <div className="split">
      <div>
        {back}
        <div className="title-row"><h1>{title}</h1>
          <button type="button" className="btn" onClick={() => setShown(false)}><Icon name="eyeOff" size={18} />{t.cycle.hide}</button></div>
        {tracker.archived && <p className="notice">{t.trackers.archivedNote}</p>}
        <section className="paper cycle-now">
          <div>
            {s.currentDay ? <>
              <p className="big">{t.cycle.day(s.currentDay)}</p>
              <p className="muted">{s.ongoing && <strong className="ok">{t.cycle.ongoing}{t.common.comma}</strong>}{t.cycle.since(t.date.md(s.latest.start))}</p>
            </> : <p className="empty">{t.cycle.empty}</p>}
          </div>
          <dl>
            <div><dt>{t.cycle.average}</dt><dd>{s.average ? t.cycle.days(s.average) : t.cycle.none}</dd></div>
            {tracker.showEstimate && <div><dt>{t.cycle.estimate}</dt><dd>{s.estimate ? t.date.range(s.estimate.from, s.estimate.to) : t.cycle.none}</dd></div>}
          </dl>
          {tracker.showEstimate && s.estimate && <p className="help">{t.cycle.estimateNote}</p>}
          <div className="actions start">
            <button type="button" className="btn primary" disabled={recordedToday} onClick={quick}>{s.ongoing ? t.cycle.endToday : t.cycle.startToday}</button>
            <button type="button" className="btn" onClick={() => setEditing('new')}><Icon name="plus" size={18} />{t.cycle.add}</button>
          </div>
        </section>
        <section className="paper">
          <h2>{t.cycle.history}</h2>
          <p className="legend"><span><i className="k1" />{t.cycle.recorded}</span><span><i className="k2" />{t.cycle.interval}</span></p>
          <ul className="history">
            {records.map((r) => {
              const interval = lengths.get(r.id) ?? null
              const total = interval ?? daysBetween(r.start, TODAY) + 1
              return (
                <li key={r.id}><button type="button" onClick={() => setEditing(state.cycleEntries.find((e) => e.id === r.id) ?? null)} aria-label={`${t.common.edit} ${t.date.md(r.start)}${t.common.listSep}${t.cycle.barLabel(recorded(r), interval)}`}>
                  <span className="when">{r.end ? t.date.range(r.start, r.end) : t.cycle.since(t.date.md(r.start))}</span>
                  <span className="span"><span style={{ width: `${(total / longest) * 100}%` }}><i style={{ width: `${(recorded(r) / total) * 100}%` }} /></span></span>
                  <span className="figure">{interval ? t.cycle.days(interval) : t.cycle.current}</span>
                  <Icon name="edit" size={16} />
                </button></li>
              )
            })}
          </ul>
        </section>
      </div>
      <div className="aside">
        <Privacy tracker={tracker} />
        <Manage tracker={tracker} count={records.length} />
        <Assumptions items={t.cycle.assumptions} />
      </div>
      {editing && <Dialog title={editing === 'new' ? t.cycle.addTitle : t.cycle.editTitle} onClose={() => setEditing(null)}>
        <RecordForm tracker={tracker} existing={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />
      </Dialog>}
    </div>
  )
}

/** '#/personal' lists the trackers; '#/personal/<id>' opens one. Neither address names the kind. */
export function Personal({ id }: { id?: string }) {
  const { state } = useStore()
  const tracker = findTracker(state, id)
  if (!id || !tracker) return <TrackerHome missing={!!id} />
  // key: a different tracker starts locked again.
  return <CycleDetail key={tracker.id} tracker={tracker} />
}
