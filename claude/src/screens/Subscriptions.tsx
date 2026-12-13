import { useState, type FormEvent } from 'react'
import { t } from '../i18n/index.ts'
import { checkIcalUrl, maskIcalUrl, type UrlCheck } from '../lib/ical.ts'
import { NOW, type Color, type Subscription } from '../mock/data.ts'
import { newId, useStore } from '../state/store.tsx'
import { Confirm, Dialog, Field } from '../components/ui.tsx'
import { Icon } from '../components/Icon.tsx'

const COLORS: Color[] = ['teal', 'blue', 'amber', 'plum']

/** Adds a subscription, or replaces the address of an existing one. The full URL never reaches the store. */
function SubscriptionForm({ existing, onSave, onClose }: {
  existing?: Subscription; onSave: (v: { name: string; maskedUrl: string; color: Color }) => void; onClose: () => void
}) {
  const [name, setName] = useState(existing?.name ?? '')
  const [url, setUrl] = useState('')
  const [color, setColor] = useState<Color>(existing?.color ?? 'teal')
  const [tried, setTried] = useState(false)
  const check: UrlCheck = checkIcalUrl(url)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (!name.trim() || check !== 'ok') return
    onSave({ name: name.trim(), maskedUrl: maskIcalUrl(url), color })
    onClose()
  }
  return (
    <Dialog title={existing ? t.subs.replaceTitle(existing.name) : t.subs.addTitle} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        {!existing && <Field label={t.subs.name} error={tried && !name.trim() ? t.subs.errors.name : ''}>
          {(a) => <input {...a} maxLength={40} placeholder={t.subs.namePlaceholder} value={name} onChange={(e) => setName(e.target.value)} />}
        </Field>}
        <Field label={t.subs.url} help={t.subs.urlHelp} error={tried && check !== 'ok' ? t.subs.errors[check] : ''}>
          {(a) => <input {...a} type="url" inputMode="url" autoComplete="off" autoCapitalize="none" spellCheck={false}
            placeholder={t.subs.urlPlaceholder} value={url} onChange={(e) => setUrl(e.target.value)} />}
        </Field>
        {!existing && <fieldset className="choices">
          <legend>{t.subs.color}</legend>
          {COLORS.map((c) => (
            <label key={c}><input type="radio" name="color" checked={color === c} onChange={() => setColor(c)} />
              <span><i className={`swatch c-${c}`} />{t.subs.colorNames[c]}</span></label>
          ))}
        </fieldset>}
        <div className="actions">
          <button type="button" className="btn" onClick={onClose}>{t.common.cancel}</button>
          <button type="submit" className="btn primary">{existing ? t.subs.replace : t.subs.add}</button>
        </div>
      </form>
    </Dialog>
  )
}

export function Subscriptions() {
  const { state, update, notify } = useStore()
  const [adding, setAdding] = useState(false)
  const [replacing, setReplacing] = useState<Subscription | null>(null)
  const [deleting, setDeleting] = useState<Subscription | null>(null)
  const count = (id: string) => state.events.filter((e) => e.sourceId === id).length
  const patch = (id: string, p: Partial<Subscription>) =>
    update((s) => ({ subscriptions: s.subscriptions.map((x) => (x.id === id ? { ...x, ...p } : x)) }))

  /** Pretend sync. The broken sample feed keeps failing until its address is replaced. */
  const sync = (id: string, name: string, result: 'ok' | 'error') => {
    patch(id, { status: 'syncing' })
    window.setTimeout(() => {
      patch(id, result === 'ok' ? { status: 'ok', lastSynced: NOW } : { status: 'error' })
      if (result === 'ok') notify(t.subs.synced(name))
    }, 1500)
  }
  const add = (v: { name: string; maskedUrl: string; color: Color }) => {
    const id = newId()
    update((s) => ({
      subscriptions: [...s.subscriptions, { ...v, id, visible: true, status: 'syncing', lastSynced: null }],
      events: [...s.events, { id: newId(), sourceId: id, title: t.subs.importedTitle(v.name), start: '2026-12-18T15:00', end: '2026-12-18T16:30' }],
    }))
    sync(id, v.name, 'ok')
  }

  return (
    <div className="narrow">
      <div className="title-row"><h1>{t.subs.title}</h1>
        <button type="button" className="btn primary" onClick={() => setAdding(true)}><Icon name="plus" />{t.subs.add}</button></div>
      <p className="intro">{t.subs.intro}</p>
      {!state.subscriptions.length && <p className="empty">{t.subs.empty}</p>}
      <ul className="rows">
        {state.subscriptions.map((s) => (
          <li key={s.id} className="row sub">
            <div className="grow">
              <p className="row-title"><i className={`swatch c-${s.color}`} />{s.name}
                <span className={`status ${s.status}`}><Icon name={s.status === 'ok' ? 'check' : s.status === 'error' ? 'warn' : 'sync'} size={16} />{t.subs.status[s.status]}</span></p>
              <p className="url"><span className="sr">{t.subs.maskedLabel}</span><Icon name="lock" size={14} />{s.maskedUrl}</p>
              <p className="muted">{s.lastSynced ? t.subs.lastSynced(t.date.dateTime(s.lastSynced)) : t.subs.never}{s.lastSynced && `${t.common.comma}${t.subs.count(count(s.id))}`}</p>
              {s.status === 'error' && <div className="problem"><p>{t.subs.errorDetail}</p><p>{t.subs.errorAction}</p></div>}
              <div className="actions start">
                <button type="button" className="btn" disabled={s.status === 'syncing'} onClick={() => sync(s.id, s.name, s.status === 'error' ? 'error' : 'ok')}><Icon name="sync" size={18} />{t.subs.syncNow}</button>
                <button type="button" className="btn" onClick={() => setReplacing(s)}>{t.subs.replace}</button>
                <button type="button" className="btn danger-text" onClick={() => setDeleting(s)}>{t.common.delete}</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      {adding && <SubscriptionForm onClose={() => setAdding(false)} onSave={add} />}
      {replacing && <SubscriptionForm existing={replacing} onClose={() => setReplacing(null)}
        onSave={(v) => { patch(replacing.id, { maskedUrl: v.maskedUrl }); sync(replacing.id, replacing.name, 'ok') }} />}
      {deleting && <Confirm title={t.subs.deleteTitle(deleting.name)} body={t.subs.deleteBody(count(deleting.id))} action={t.common.delete} onClose={() => setDeleting(null)}
        onConfirm={() => {
          update((s) => ({ subscriptions: s.subscriptions.filter((x) => x.id !== deleting.id), events: s.events.filter((e) => e.sourceId !== deleting.id) }))
          notify(t.subs.deleted(deleting.name))
        }} />}
    </div>
  )
}
