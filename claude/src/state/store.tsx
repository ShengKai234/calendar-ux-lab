import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import * as mock from '../mock/data.ts'
import type { IconName } from '../components/Icon.tsx'
import { t } from '../i18n/index.ts'

export interface PersonalSettings {
  discreet: boolean; label: string; icon: IconName
  showOnCalendar: boolean; lock: boolean; showEstimate: boolean
}
const initial = {
  subscriptions: mock.subscriptions,
  events: mock.events,
  expenses: mock.expenses,
  categories: mock.categories,
  cycles: mock.cycles,
  sessions: mock.sessions,
  invites: mock.invites,
  hideAmounts: false,
  amountsOnCalendar: false,
  expensesVisible: true,
  personal: {
    discreet: true, label: t.cycle.neutralName, icon: 'leaf', showOnCalendar: true, lock: false, showEstimate: true,
  } as PersonalSettings,
  loginNotice: '',
}
export type State = typeof initial

interface Store {
  state: State
  update: (fn: (s: State) => Partial<State>) => void
  reset: (notice: string) => void
  toast: string
  notify: (message: string) => void
}
const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initial)
  const [toast, setToast] = useState('')
  const timer = useRef(0)
  const update = useCallback((fn: (s: State) => Partial<State>) => setState((s) => ({ ...s, ...fn(s) })), [])
  const reset = useCallback((loginNotice: string) => setState({ ...initial, loginNotice }), [])
  const notify = useCallback((message: string) => {
    setToast(message)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setToast(''), 3500)
  }, [])
  const value = useMemo(() => ({ state, update, reset, toast, notify }), [state, update, reset, toast, notify])
  return <Ctx value={value}>{children}</Ctx>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider missing')
  return s
}

let next = 0
export const newId = () => `new-${++next}`
