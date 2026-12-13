import { t } from '../i18n/index.ts'
import { activeTrackers, previewName, updateTracker } from '../lib/trackers.ts'
import { useStore } from '../state/store.tsx'
import { Icon } from './Icon.tsx'

/** Show or hide what the calendar draws. */
export function Layers() {
  const { state, update } = useStore()
  return (
    <div className="layers">
      <fieldset>
        <legend>{t.calendar.sources}</legend>
        {state.subscriptions.map((s) => (
          <label key={s.id}>
            <input type="checkbox" checked={s.visible} onChange={(e) => {
              const visible = e.target.checked
              update((st) => ({ subscriptions: st.subscriptions.map((x) => (x.id === s.id ? { ...x, visible } : x)) }))
            }} />
            <i className={`swatch c-${s.color}`} /><span>{s.name}</span><Icon name="lock" size={14} />
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>{t.calendar.mine}</legend>
        <label>
          <input type="checkbox" checked={state.expensesVisible} onChange={(e) => {
            const expensesVisible = e.target.checked
            update(() => ({ expensesVisible }))
          }} />
          <Icon name="wallet" size={16} /><span>{t.nav.expenses}</span>
        </label>
        {activeTrackers(state).map((tr) => (
          <label key={tr.id}>
            <input type="checkbox" checked={tr.privacy.showOnCalendar} onChange={(e) => {
              const showOnCalendar = e.target.checked
              update((s) => updateTracker(s, tr.id, {}, { showOnCalendar }))
            }} />
            <Icon name={tr.icon} size={16} /><span>{previewName(tr, t.cycle.neutralName)}</span>
          </label>
        ))}
      </fieldset>
    </div>
  )
}
