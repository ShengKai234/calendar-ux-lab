import { useState, type FormEvent } from 'react'
import { t } from '../i18n/index.ts'
import { cycleLengths, summarizeCycles, type CycleRecord } from '../lib/cycle.ts'
import { daysBetween, parts } from '../lib/dates.ts'
import { pageLabel, previewLabel } from '../lib/privacy.ts'
import { TODAY } from '../mock/data.ts'
import { newId, useStore, type PersonalSettings } from '../state/store.tsx'
import { Assumptions, Dialog, Field, ReauthForm, Switch } from '../components/ui.tsx'
import { Icon, type IconName } from '../components/Icon.tsx'

const ICONS = ['leaf', 'star', 'bookmark', 'ring'] as const satisfies readonly IconName[]
const LEVELS = ['light', 'medium', 'heavy'] as const

function RecordForm({ existing, onDone }: { existing?: CycleRecord; onDone: () => void }) {
  const { state, update, notify } = useStore()
  const [r, setR] = useState<CycleRecord>(existing ?? { id: '', start: TODAY, end: null })
  const [error, setError] = useState<{ start?: string; end?: string }>({})
  const name = state.personal.discreet ? t.cycle.level.discreet : t.cycle.level.explicit
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const end = r.end ?? TODAY
    const clash = state.cycles.some((x) => x.id !== r.id && r.start <= (x.end ?? TODAY) && end >= x.start)
    const err: typeof error = !r.start ? { start: t.cycle.errorDate }
      : r.start > TODAY ? { start: t.cycle.errorFuture }
        : r.end && r.end < r.start ? { end: t.cycle.errorOrder }
          : r.end && r.end > TODAY ? { end: t.cycle.errorFuture }
            : clash ? { start: t.cycle.errorOverlap } : {}
    setError(err)
    if (err.start || err.end) return
    update((s) => ({ cycles: existing ? s.cycles.map((x) => (x.id === r.id ? r : x)) : [...s.cycles, { ...r, id: newId() }] }))
    notify(t.cycle.saved)
    onDone()
  }
  const toggleSign = (sign: string) => {
    const signs = r.signs ?? []
    setR({ ...r, signs: signs.includes(sign) ? signs.filter((x) => x !== sign) : [...signs, sign] })
  }
  return (
    <form onSubmit={submit} noValidate>
      <div className="two">
        <Field label={t.cycle.start} error={error.start}>{(a) => <input {...a} type="date" max={TODAY} value={r.start} onChange={(e) => setR({ ...r, start: e.target.value })} />}</Field>
        <Field label={t.cycle.end} help={t.cycle.endHelp} error={error.end}>{(a) => <input {...a} type="date" max={TODAY} value={r.end ?? ''} onChange={(e) => setR({ ...r, end: e.target.value || null })} />}</Field>
      </div>
      <details className="more-fields">
        <summary>{t.cycle.details} <span className="muted">{t.common.optional}</span></summary>
        <fieldset className="choices"><legend>{name}</legend>
          {LEVELS.map((l) => <label key={l}><input type="checkbox" checked={r.level === l} onChange={() => setR({ ...r, level: r.level === l ? undefined : l })} /><span>{t.cycle.levels[l]}</span></label>)}
        </fieldset>
        <fieldset className="choices"><legend>{t.cycle.signs}</legend>
          {t.cycle.signOptions.map((s) => <label key={s}><input type="checkbox" checked={!!r.signs?.includes(s)} onChange={() => toggleSign(s)} /><span>{s}</span></label>)}
        </fieldset>
        <Field label={t.cycle.note}>{(a) => <input {...a} maxLength={100} value={r.note ?? ''} onChange={(e) => setR({ ...r, note: e.target.value })} />}</Field>
      </details>
      <div className="actions">
        {existing && <button type="button" className="btn danger-text push" onClick={() => {
          update((s) => ({ cycles: s.cycles.filter((x) => x.id !== existing.id) }))
          notify(t.cycle.deleted)
          onDone()
        }}>{t.common.delete}</button>}
        <button type="button" className="btn" onClick={onDone}>{t.common.cancel}</button>
        <button type="submit" className="btn primary">{t.common.save}</button>
      </div>
    </form>
  )
}

function Privacy() {
  const { state, update } = useStore()
  const p = state.personal
  const set = (v: Partial<PersonalSettings>) => update((s) => ({ personal: { ...s.personal, ...v } }))
  const preview = previewLabel(p, t.cycle.neutralName)
  return (
    <section className="paper privacy">
      <h2>{t.cycle.privacy}</h2>
      <Switch label={t.cycle.discreet} help={t.cycle.discreetHelp} checked={p.discreet} onChange={(discreet) => set({ discreet })} />
      {p.discreet && <Field label={t.cycle.label}>{(a) => <input {...a} maxLength={8} placeholder={t.cycle.neutralName} value={p.label} onChange={(e) => set({ label: e.target.value })} />}</Field>}
      <fieldset className="choices icons"><legend>{t.cycle.icon}</legend>
        {ICONS.map((i) => <label key={i}><input type="radio" name="icon" aria-label={t.cycle.iconNames[i]} checked={p.icon === i} onChange={() => set({ icon: i })} /><span><Icon name={i} /></span></label>)}
      </fieldset>
      <Switch label={t.cycle.showOnCalendar} help={t.cycle.showOnCalendarHelp} checked={p.showOnCalendar} onChange={(showOnCalendar) => set({ showOnCalendar })} />
      <Switch label={t.cycle.showEstimate} help={t.cycle.showEstimateHelp} checked={p.showEstimate} onChange={(showEstimate) => set({ showEstimate })} />
      <Switch label={t.cycle.lock} help={t.cycle.lockHelp} checked={p.lock} onChange={(lock) => set({ lock })} />
      <h3>{t.cycle.preview}</h3>
      <dl className="glimpse">
        <div><dt>{t.cycle.previewCell}</dt><dd><span className="glimpse-cell"><b className="num">{parts(TODAY).d}</b>{p.showOnCalendar && <Icon name={p.icon} size={14} />}</span></dd></div>
        <div><dt>{t.cycle.previewMenu}</dt><dd><Icon name={p.icon} size={16} />{pageLabel(p, t.cycle.neutralName, t.cycle.explicitName)}</dd></div>
        <div><dt>{t.cycle.previewTab}</dt><dd>{preview}</dd></div>
      </dl>
    </section>
  )
}

export function Personal() {
  const { state, update, notify } = useStore()
  const p = state.personal
  // Locked again on every visit while the lock setting is on.
  const [shown, setShown] = useState(!p.lock)
  const [editing, setEditing] = useState<CycleRecord | 'new' | null>(null)
  const title = pageLabel(p, t.cycle.neutralName, t.cycle.explicitName)

  if (!shown) return (
    <div className="narrow">
      <h1>{title}</h1>
      <section className="paper locked">
        <Icon name="lock" size={32} />
        <h2>{p.lock ? t.reauth.title : t.cycle.hiddenTitle}</h2>
        <p>{p.lock ? t.cycle.lockedBody : t.cycle.hiddenBody}</p>
        {p.lock ? <ReauthForm action={t.reauth.confirm} onConfirm={() => setShown(true)} />
          : <button type="button" className="btn primary" onClick={() => setShown(true)}><Icon name="eye" size={18} />{t.cycle.reveal}</button>}
      </section>
    </div>
  )

  const s = summarizeCycles(state.cycles, TODAY)
  const lengths = new Map(cycleLengths(state.cycles).map((c) => [c.id, c.length]))
  const records = [...state.cycles].sort((a, b) => b.start.localeCompare(a.start))
  const recorded = (r: CycleRecord) => daysBetween(r.start, r.end ?? TODAY) + 1
  const longest = Math.max(1, ...records.map((r) => lengths.get(r.id) ?? daysBetween(r.start, TODAY) + 1))
  const quick = () => {
    update((st) => ({
      cycles: s.ongoing ? st.cycles.map((r) => (r.id === s.latest.id ? { ...r, end: TODAY } : r)) : [...st.cycles, { id: newId(), start: TODAY, end: null }],
    }))
    notify(t.cycle.saved)
  }
  const recordedToday = !s.ongoing && s.latest?.end === TODAY

  return (
    <div className="split">
      <div>
        <div className="title-row"><h1>{title}</h1>
          <button type="button" className="btn" onClick={() => setShown(false)}><Icon name="eyeOff" size={18} />{t.cycle.hide}</button></div>
        <section className="paper cycle-now">
          <div>
            {s.currentDay ? <>
              <p className="big">{t.cycle.day(s.currentDay)}</p>
              <p className="muted">{s.ongoing && <strong className="ok">{t.cycle.ongoing}{t.common.comma}</strong>}{t.cycle.since(t.date.md(s.latest.start))}</p>
            </> : <p className="empty">{t.cycle.empty}</p>}
          </div>
          <dl>
            <div><dt>{t.cycle.average}</dt><dd>{s.average ? t.cycle.days(s.average) : t.cycle.none}</dd></div>
            {p.showEstimate && <div><dt>{t.cycle.estimate}</dt><dd>{s.estimate ? t.date.range(s.estimate.from, s.estimate.to) : t.cycle.none}</dd></div>}
          </dl>
          {p.showEstimate && s.estimate && <p className="help">{t.cycle.estimateNote}</p>}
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
                <li key={r.id}><button type="button" onClick={() => setEditing(r)} aria-label={`${t.common.edit} ${t.date.md(r.start)}${t.common.listSep}${t.cycle.barLabel(recorded(r), interval)}`}>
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
        <Privacy />
        <Assumptions items={t.cycle.assumptions} />
      </div>
      {editing && <Dialog title={editing === 'new' ? t.cycle.addTitle : t.cycle.editTitle} onClose={() => setEditing(null)}>
        <RecordForm existing={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />
      </Dialog>}
    </div>
  )
}
