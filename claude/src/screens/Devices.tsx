import { useState } from 'react'
import { t } from '../i18n/index.ts'
import type { Session } from '../mock/data.ts'
import { go } from '../state/router.ts'
import { useStore } from '../state/store.tsx'
import { Confirm, Dialog, Field } from '../components/ui.tsx'
import { Icon } from '../components/Icon.tsx'

type Open = { kind: 'revoke' | 'rename'; session: Session } | { kind: 'others' | 'all' } | null

export function Devices() {
  const { state, update, reset, notify } = useStore()
  const [open, setOpen] = useState<Open>(null)
  const [name, setName] = useState('')
  const current = state.sessions.filter((s) => s.current)
  const others = state.sessions.filter((s) => !s.current)
  const close = () => setOpen(null)

  const row = (s: Session) => (
    <li key={s.id} className="row device">
      <Icon name={s.kind} size={26} />
      <div className="grow">
        <p className="row-title">{s.name}
          <button type="button" className="icon-btn small" aria-label={`${t.devices.rename} ${s.name}`}
            onClick={() => { setName(s.name); setOpen({ kind: 'rename', session: s }) }}><Icon name="edit" size={16} /></button>
        </p>
        <p className="muted">{s.current ? <strong className="ok">{t.devices.now}</strong> : t.devices.lastSeen(t.date.dateTime(s.lastSeen))}</p>
        <p className="muted">{t.devices.signedIn(t.date.dateTime(s.signedIn), s.via === 'passkey' ? t.devices.viaPasskey : t.devices.viaPassword)}</p>
      </div>
      {!s.current && <button type="button" className="btn danger-text" aria-label={`${t.devices.revoke} ${s.name}`}
        onClick={() => setOpen({ kind: 'revoke', session: s })}>{t.devices.revoke}</button>}
    </li>
  )

  return (
    <div className="narrow">
      <a className="back" href="#/settings"><Icon name="left" size={18} />{t.nav.settings}</a>
      <h1>{t.devices.title}</h1>
      <p className="intro">{t.devices.intro}</p>
      <h2>{t.devices.current}</h2>
      <ul className="rows">{current.map(row)}</ul>
      <h2>{t.devices.others}</h2>
      {others.length ? <ul className="rows">{others.map(row)}</ul> : <p className="empty">{t.devices.empty}</p>}
      <div className="actions start">
        {others.length > 0 && <button type="button" className="btn" onClick={() => setOpen({ kind: 'others' })}>{t.devices.revokeOthers}</button>}
        <button type="button" className="btn danger-text" onClick={() => setOpen({ kind: 'all' })}>{t.devices.revokeAll}</button>
      </div>

      {open?.kind === 'revoke' && <Confirm title={t.devices.revokeTitle(open.session.name)} body={t.devices.revokeBody} action={t.devices.revoke} onClose={close}
        onConfirm={() => { update((s) => ({ sessions: s.sessions.filter((x) => x.id !== open.session.id) })); notify(t.devices.revoked(open.session.name)) }} />}
      {open?.kind === 'others' && <Confirm title={t.devices.revokeOthersTitle(others.length)} body={t.devices.revokeOthersBody} action={t.devices.revokeOthers} onClose={close}
        onConfirm={() => { update((s) => ({ sessions: s.sessions.filter((x) => x.current) })); notify(t.devices.othersRevoked) }} />}
      {open?.kind === 'all' && <Confirm title={t.devices.revokeAllTitle} body={t.devices.revokeAllBody} action={t.devices.revokeAll} onClose={close}
        onConfirm={() => { reset(t.login.revoked); go('login') }} />}
      {open?.kind === 'rename' && (
        <Dialog title={t.devices.renameTitle} onClose={close}>
          <form onSubmit={(e) => {
            e.preventDefault()
            if (!name.trim()) return
            update((s) => ({ sessions: s.sessions.map((x) => (x.id === open.session.id ? { ...x, name: name.trim() } : x)) }))
            close()
          }}>
            <Field label={t.devices.renameField}>{(a) => <input {...a} maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
            <div className="actions">
              <button type="button" className="btn" onClick={close}>{t.common.cancel}</button>
              <button type="submit" className="btn primary" disabled={!name.trim()}>{t.common.save}</button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  )
}
