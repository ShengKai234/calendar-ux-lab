import { useState } from 'react'
import { t } from '../i18n/index.ts'
import { addDays } from '../lib/dates.ts'
import { previewLabel } from '../lib/privacy.ts'
import { INVITE_LINK, TODAY, type Invite } from '../mock/data.ts'
import { go } from '../state/router.ts'
import { newId, useStore } from '../state/store.tsx'
import { Confirm, Dialog, Field, ReauthForm } from '../components/ui.tsx'
import { Icon } from '../components/Icon.tsx'

function ExportData() {
  const { state, notify } = useStore()
  const [include, setInclude] = useState({ events: true, expenses: true, personal: true })
  const [format, setFormat] = useState<'json' | 'csv'>('json')
  const [open, setOpen] = useState(false)
  const none = !Object.values(include).some(Boolean)
  const labels = { events: t.settings.exportEvents, expenses: t.nav.expenses, personal: previewLabel(state.personal, t.cycle.neutralName) }
  return (
    <section className="paper">
      <h2>{t.settings.export}</h2>
      <p className="muted">{t.settings.exportHelp}</p>
      <fieldset className="checks"><legend>{t.settings.exportInclude}</legend>
        {(Object.keys(labels) as (keyof typeof labels)[]).map((k) => (
          <label key={k}><input type="checkbox" checked={include[k]} onChange={(e) => setInclude({ ...include, [k]: e.target.checked })} />{labels[k]}</label>
        ))}
      </fieldset>
      <fieldset className="checks"><legend>{t.settings.format}</legend>
        {(['json', 'csv'] as const).map((f) => <label key={f}><input type="radio" name="format" checked={format === f} onChange={() => setFormat(f)} />{t.settings.formats[f]}</label>)}
      </fieldset>
      <p className={none ? 'error' : 'help'}>{none ? t.settings.exportNone : t.settings.exportNoUrl}</p>
      <div className="actions start"><button type="button" className="btn primary" disabled={none} onClick={() => setOpen(true)}>{t.settings.exportButton}</button></div>
      {open && <Dialog title={t.reauth.title} onClose={() => setOpen(false)}>
        <p>{t.settings.exportReauth}</p>
        <ReauthForm action={t.settings.exportButton} onCancel={() => setOpen(false)} onConfirm={() => { setOpen(false); notify(t.settings.exportDone) }} />
      </Dialog>}
    </section>
  )
}

function Invites() {
  const { state, update, notify } = useStore()
  const [note, setNote] = useState('')
  const [days, setDays] = useState(7)
  const [link, setLink] = useState(false)
  const [revoking, setRevoking] = useState<Invite | null>(null)
  const name = (i: Invite) => i.note || t.settings.inviteUntitled
  const when = { pending: t.settings.inviteUntil, used: t.settings.inviteUsed, expired: t.settings.inviteExpired }
  return (
    <section className="paper">
      <h2>{t.settings.invites}</h2>
      <p className="muted">{t.settings.invitesHelp}</p>
      <form className="invite-form" onSubmit={(e) => {
        e.preventDefault()
        update((s) => ({ invites: [{ id: newId(), note: note.trim(), status: 'pending' as const, date: addDays(TODAY, days) }, ...s.invites] }))
        setNote('')
        setLink(true)
      }}>
        <Field label={t.settings.inviteNote} optional>{(a) => <input {...a} maxLength={30} placeholder={t.settings.inviteNotePlaceholder} value={note} onChange={(e) => setNote(e.target.value)} />}</Field>
        <Field label={t.settings.inviteExpiry}>{(a) => <select {...a} value={days} onChange={(e) => setDays(Number(e.target.value))}>{[1, 3, 7].map((n) => <option key={n} value={n}>{t.settings.inviteDays(n)}</option>)}</select>}</Field>
        <button type="submit" className="btn primary">{t.settings.inviteCreate}</button>
      </form>
      <ul className="plain">
        {state.invites.map((i) => (
          <li key={i.id}><div className="grow"><p className="row-title">{name(i)}</p><p className="muted">{when[i.status](t.date.md(i.date))}</p></div>
            <span className={`badge ${i.status}`}>{t.settings.inviteStatus[i.status]}</span>
            {i.status === 'pending' && <button type="button" className="btn danger-text" aria-label={`${t.settings.inviteRevoke} ${name(i)}`} onClick={() => setRevoking(i)}>{t.settings.inviteRevoke}</button>}
          </li>
        ))}
      </ul>
      {link && <Dialog title={t.settings.inviteReady} onClose={() => setLink(false)}>
        <p>{t.settings.inviteOnce}</p>
        <p className="link-box">{INVITE_LINK}</p>
        <div className="actions">
          <button type="button" className="btn" onClick={() => setLink(false)}>{t.common.close}</button>
          <button type="button" className="btn primary" onClick={() => navigator.clipboard.writeText(INVITE_LINK).then(() => notify(t.settings.copied), () => notify(t.settings.copyFailed))}>{t.settings.copy}</button>
        </div>
      </Dialog>}
      {revoking && <Confirm title={t.settings.inviteRevokeTitle(name(revoking))} body={t.settings.inviteRevokeBody} action={t.settings.inviteRevoke} onClose={() => setRevoking(null)}
        onConfirm={() => { update((s) => ({ invites: s.invites.filter((x) => x.id !== revoking.id) })); notify(t.settings.inviteRevoked) }} />}
    </section>
  )
}

function DeleteAccount() {
  const { reset } = useStore()
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [bad, setBad] = useState(false)
  const check = () => {
    const ok = typed.trim() === t.app.username
    setBad(!ok)
    return ok
  }
  return (
    <section className="paper danger-zone">
      <h2>{t.settings.danger}</h2>
      <p className="muted">{t.settings.dangerHelp}</p>
      <div className="actions start"><button type="button" className="btn danger-text" onClick={() => { setTyped(''); setBad(false); setOpen(true) }}>{t.settings.dangerButton}</button></div>
      {open && <Dialog title={t.settings.dangerTitle} onClose={() => setOpen(false)}>
        <ul className="bullets">{t.settings.dangerList.map((x) => <li key={x}>{x}</li>)}</ul>
        <p>{t.settings.exportFirst}</p>
        <Field label={t.settings.dangerType(t.app.username)} error={bad ? t.settings.dangerMismatch : ''}>
          {(a) => <input {...a} autoComplete="off" autoCapitalize="none" spellCheck={false} value={typed} onChange={(e) => setTyped(e.target.value)} />}
        </Field>
        <ReauthForm danger action={t.settings.dangerConfirm} check={check} onCancel={() => setOpen(false)} onConfirm={() => { reset(t.login.deleted); go('login') }} />
      </Dialog>}
    </section>
  )
}

export function Settings() {
  const { reset } = useStore()
  return (
    <div className="narrow">
      <h1>{t.settings.title}</h1>
      <section className="paper account">
        <div className="grow"><p className="row-title">{t.app.user}</p><p className="muted">{t.app.username}{t.common.comma}{t.settings.role}</p></div>
        <a className="btn" href="#/login" onClick={() => reset(t.login.signedOut)}><Icon name="logout" size={18} />{t.nav.logout}</a>
      </section>
      <a className="paper link-card" href="#/devices"><Icon name="desktop" size={24} /><span className="grow"><strong>{t.devices.title}</strong><span className="muted">{t.settings.devicesHelp}</span></span><Icon name="right" /></a>
      <ExportData />
      <Invites />
      <DeleteAccount />
      <p className="help mobile-only">{t.app.prototypeNote}</p>
    </div>
  )
}
