import { useState, type FormEvent } from 'react'
import { t } from '../i18n/index.ts'
import { TODAY } from '../mock/data.ts'
import { go } from '../state/router.ts'
import { useStore } from '../state/store.tsx'
import { Dialog, Field } from '../components/ui.tsx'
import { Icon } from '../components/Icon.tsx'
import { Sheet } from '../components/Sheet.tsx'

export function Login() {
  const { state, update } = useStore()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [passkey, setPasskey] = useState(false)
  const enter = () => { update(() => ({ loginNotice: '' })); go('calendar/month') }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!username.trim() || !password) return setError(t.login.errorEmpty)
    // Mock: the password "wrong" shows the error state; anything else signs in.
    if (password === 'wrong') return setError(t.login.errorWrong)
    enter()
  }
  return (
    <main className="login">
      <div className="login-sheet" aria-hidden="true"><Sheet date={TODAY} /></div>
      <section className="login-form">
        <p className="login-brand">{t.app.name} <small>{t.app.nameNote}</small></p>
        <h1>{t.login.title}</h1>
        {state.loginNotice && <p className="notice" role="status">{state.loginNotice}</p>}
        <form onSubmit={submit} noValidate>
          <Field label={t.login.username}>
            {(a) => <input {...a} autoComplete="off" autoCapitalize="none" spellCheck={false} value={username} onChange={(e) => setUsername(e.target.value)} />}
          </Field>
          <Field label={t.common.password} help={t.app.prototypePassword}>
            {(a) => <input {...a} type="password" autoComplete="off" value={password} onChange={(e) => setPassword(e.target.value)} />}
          </Field>
          {error && <p className="error" role="alert">{error}</p>}
          <button type="submit" className="btn primary wide">{t.login.submit}</button>
        </form>
        <p className="or"><span>{t.login.or}</span></p>
        <button type="button" className="btn wide" onClick={() => setPasskey(true)}><Icon name="key" />{t.login.passkey}</button>
        <details className="forgot"><summary>{t.login.forgot}</summary><p>{t.login.forgotHelp}</p></details>
        <p className="help">{t.login.inviteOnly}</p>
      </section>
      {passkey && (
        <Dialog title={t.login.passkeyTitle} onClose={() => setPasskey(false)}>
          <p>{t.login.passkeyBody}</p>
          <div className="actions">
            <button type="button" className="btn" onClick={() => { setPasskey(false); setError(t.login.passkeyError) }}>{t.login.passkeyFail}</button>
            <button type="button" className="btn primary" onClick={enter}>{t.login.passkeyConfirm}</button>
          </div>
        </Dialog>
      )}
    </main>
  )
}
