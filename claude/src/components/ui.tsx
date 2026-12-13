import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { t } from '../i18n/index.ts'
import { Icon } from './Icon.tsx'

/** Native modal dialog: the browser handles focus trapping, Escape and the backdrop. */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    return () => d?.close()
  }, [])
  return (
    <dialog ref={ref} aria-labelledby={id}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onClick={(e) => { if (e.target === ref.current) onClose() }}>
      <div className="dialog-body">
        <header>
          <h2 id={id}>{title}</h2>
          <button type="button" className="icon-btn" aria-label={t.common.close} onClick={onClose}><Icon name="close" /></button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

export function Confirm(p: { title: string; body: string; action: string; onConfirm: () => void; onClose: () => void }) {
  return (
    <Dialog title={p.title} onClose={p.onClose}>
      <p>{p.body}</p>
      <div className="actions">
        <button type="button" className="btn" onClick={p.onClose}>{t.common.cancel}</button>
        <button type="button" className="btn danger" onClick={() => { p.onConfirm(); p.onClose() }}>{p.action}</button>
      </div>
    </Dialog>
  )
}

export function Field({ label, help, error, optional, children }: {
  label: string; help?: string; error?: string; optional?: boolean
  children: (a: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }) => ReactNode
}) {
  const id = useId()
  const note = error || help
  return (
    <div className="field">
      <label htmlFor={id}>{label}{optional && <span className="muted"> {t.common.optional}</span>}</label>
      {children({ id, 'aria-describedby': note ? `${id}-n` : undefined, 'aria-invalid': error ? true : undefined })}
      {note && <p id={`${id}-n`} className={error ? 'error' : 'help'}>{note}</p>}
    </div>
  )
}

export function Switch({ label, help, checked, onChange }: {
  label: string; help?: string; checked: boolean; onChange: (v: boolean) => void
}) {
  return (
    <label className="switch">
      <span><span>{label}</span>{help && <span className="help">{help}</span>}</span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  )
}

/** Mocked re-authentication: any non-empty password passes. */
export function ReauthForm({ action, danger, onConfirm, onCancel, check }: {
  action: string; danger?: boolean; onConfirm: () => void; onCancel?: () => void; check?: () => boolean
}) {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const ready = check ? check() : true
    setError(password ? '' : t.reauth.errorEmpty)
    if (ready && password) onConfirm()
  }
  return (
    <form onSubmit={submit} noValidate>
      <Field label={t.common.password} error={error} help={t.app.prototypePassword}>
        {(a) => <input {...a} type="password" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} />}
      </Field>
      <div className="actions">
        <button type="button" className="btn quiet push" onClick={() => { if (!check || check()) onConfirm() }}>
          <Icon name="key" />{t.reauth.passkey}
        </button>
        {onCancel && <button type="button" className="btn" onClick={onCancel}>{t.common.cancel}</button>}
        <button type="submit" className={danger ? 'btn danger' : 'btn primary'}>{action}</button>
      </div>
    </form>
  )
}

export function Assumptions({ items }: { items: string[] }) {
  return (
    <details className="assumptions">
      <summary>{t.common.assumptions}</summary>
      <ul>{items.map((i) => <li key={i}>{i}</li>)}</ul>
    </details>
  )
}
