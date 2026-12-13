import { useState } from 'react'
import { t } from '../i18n/index.ts'
import {
  ALL_KINDS, ENABLED_KINDS, activeTrackers, archivedTrackers, createTracker, newTrackerId, pageName, trackerRoute,
  type Tracker, type TrackerKind,
} from '../lib/trackers.ts'
import { go } from '../state/router.ts'
import { useStore } from '../state/store.tsx'
import { Dialog, Field } from '../components/ui.tsx'
import { Icon } from '../components/Icon.tsx'

function CreateDialog({ onClose }: { onClose: () => void }) {
  const { state, update, notify } = useStore()
  const [kind, setKind] = useState<TrackerKind>('cycle')
  const [name, setName] = useState(t.cycle.explicitName)
  const [error, setError] = useState('')
  return (
    <Dialog title={t.trackers.createTitle} onClose={onClose}>
      <form noValidate onSubmit={(e) => {
        e.preventDefault()
        if (!name.trim()) { setError(t.trackers.nameError); return }
        const id = newTrackerId(state.trackers.length + 1)
        update((s) => createTracker(s, { kind, name, id }))
        notify(t.trackers.created)
        onClose()
        go(`personal/${id}`)
      }}>
        <fieldset className="choices kinds"><legend>{t.trackers.kind}</legend>
          {ALL_KINDS.map((k) => {
            const on = (ENABLED_KINDS as readonly string[]).includes(k)
            return (
              <label key={k} className={on ? '' : 'disabled'}>
                <input type="radio" name="kind" value={k} disabled={!on} aria-disabled={!on} checked={on && kind === k} onChange={() => setKind(k)} />
                <span>{t.trackers.kinds[k]}{!on && <small>{t.trackers.comingSoon}</small>}</span>
              </label>
            )
          })}
        </fieldset>
        <Field label={t.trackers.name} help={t.trackers.nameHelp} error={error}>{(a) => <input {...a} maxLength={20} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>{t.common.cancel}</button>
          <button type="submit" className="btn primary">{t.trackers.createButton}</button>
        </div>
      </form>
    </Dialog>
  )
}

function Row({ tracker, count }: { tracker: Tracker; count: number }) {
  return (
    <li>
      <a href={trackerRoute(tracker.id)} className="tracker-row">
        <Icon name={tracker.icon} size={22} />
        <span className="tname">{pageName(tracker, t.cycle.neutralName)}</span>
        {tracker.archived && <span className="tag">{t.trackers.archivedTag}</span>}
        <span className="muted">{t.trackers.entries(count)}</span>
        <Icon name="right" size={16} />
      </a>
    </li>
  )
}

export function TrackerHome({ missing }: { missing?: boolean }) {
  const { state } = useStore()
  const [creating, setCreating] = useState(false)
  const count = (id: string) => state.entries.filter((e) => e.trackerId === id).length
  const active = activeTrackers(state)
  const archived = archivedTrackers(state)
  return (
    <div className="narrow">
      <div className="title-row"><h1>{t.trackers.home}</h1>
        <button type="button" className="btn primary" onClick={() => setCreating(true)}><Icon name="plus" size={18} />{t.trackers.create}</button></div>
      <p className="muted">{t.trackers.intro}</p>
      {missing && <p className="notice" role="status">{t.trackers.notFound}</p>}
      <section className="paper">
        <h2>{t.trackers.active}</h2>
        {active.length ? <ul className="tracker-list">{active.map((x) => <Row key={x.id} tracker={x} count={count(x.id)} />)}</ul>
          : <p className="empty">{t.trackers.none}</p>}
      </section>
      <section className="paper">
        <h2>{t.trackers.archived}</h2>
        {archived.length ? <ul className="tracker-list">{archived.map((x) => <Row key={x.id} tracker={x} count={count(x.id)} />)}</ul>
          : <p className="empty">{t.trackers.noneArchived}</p>}
      </section>
      {creating && <CreateDialog onClose={() => setCreating(false)} />}
    </div>
  )
}
