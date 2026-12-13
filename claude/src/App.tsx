import { useEffect, type ReactNode } from 'react'
import { t } from './i18n/index.ts'
import { findTracker, tabTitle } from './lib/trackers.ts'
import { useRoute } from './state/router.ts'
import { useStore } from './state/store.tsx'
import { Icon, type IconName } from './components/Icon.tsx'
import { Layers } from './components/Layers.tsx'
import { Login } from './screens/Login.tsx'
import { Calendar } from './screens/Calendar.tsx'
import { Devices } from './screens/Devices.tsx'
import { Subscriptions } from './screens/Subscriptions.tsx'
import { Expenses } from './screens/Expenses.tsx'
import { Personal } from './screens/Personal.tsx'
import { Settings } from './screens/Settings.tsx'

export function App() {
  const { state, reset, toast } = useStore()
  const route = useRoute()
  // '#/personal' and '#/personal/<id>' are deliberately neutral: the address stays in browser history.
  const open = route[0] === 'personal' ? findTracker(state, route[1]) : undefined
  const personalTab = open ? tabTitle(open, t.cycle.neutralName) : t.trackers.home
  const pages: Record<string, { title: string; tab?: string; view: ReactNode }> = {
    calendar: { title: t.nav.calendar, view: <Calendar view={route[1]} date={route[2]} /> },
    expenses: { title: t.nav.expenses, view: <Expenses /> },
    personal: { title: t.trackers.home, tab: personalTab, view: <Personal id={route[1]} /> },
    subscriptions: { title: t.nav.subscriptions, view: <Subscriptions /> },
    devices: { title: t.nav.devices, view: <Devices /> },
    settings: { title: t.nav.settings, view: <Settings /> },
  }
  const key = !route[0] || route[0] === 'login' ? 'login' : route[0] in pages ? route[0] : 'calendar'
  const tab = key === 'login' ? t.login.title : pages[key].tab ?? pages[key].title

  useEffect(() => { document.title = `${tab} · ${t.app.name}` }, [tab])
  useEffect(() => { window.scrollTo(0, 0) }, [key])

  const icons: Record<string, IconName> = {
    calendar: 'calendar', expenses: 'wallet', personal: 'bookmark',
    subscriptions: 'link', devices: 'desktop', settings: 'settings',
  }
  const toastBox = <div className="toast-region" role="status">{toast && <span className="toast"><Icon name="check" size={18} />{toast}</span>}</div>
  if (key === 'login') return <><Login />{toastBox}</>

  return (
    <div className="shell">
      <aside className="side">
        <p className="brand">{t.app.name}<small>{t.app.prototype}</small></p>
        <nav aria-label={t.app.nav}>
          {Object.entries(pages).map(([k, p]) => (
            <a key={k} href={k === 'calendar' ? '#/calendar/month' : `#/${k}`}
              className={`nav-${k}${k === key ? ' on' : ''}${key === 'devices' && k === 'settings' ? ' parent' : ''}`}
              aria-current={k === key ? 'page' : undefined}>
              <Icon name={icons[k]} /><span>{p.title}</span>
            </a>
          ))}
        </nav>
        {key === 'calendar' && <div className="side-layers"><Layers /></div>}
        <div className="side-foot">
          <p>{t.app.prototypeNote}</p>
          <p className="who"><span>{t.app.user}</span>
            <a href="#/login" onClick={() => reset(t.login.signedOut)}><Icon name="logout" size={16} />{t.nav.logout}</a></p>
        </div>
      </aside>
      <main className={`page page-${key}`}>{pages[key].view}</main>
      {toastBox}
    </div>
  )
}
