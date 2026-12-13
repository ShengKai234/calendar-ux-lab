import { useState, type FormEvent } from 'react'
import { t } from '../i18n/index.ts'
import { isDate, monthKey, parts, shiftMonth } from '../lib/dates.ts'
import { TODAY, type Expense } from '../mock/data.ts'
import { useIsMobile } from '../state/router.ts'
import { newId, useStore } from '../state/store.tsx'
import { Assumptions, Dialog, Field, Switch } from '../components/ui.tsx'
import { Icon } from '../components/Icon.tsx'
import { dayTone } from '../components/Sheet.tsx'

const sum = (list: Expense[]) => list.reduce((n, x) => n + x.amount, 0)

function ExpenseForm({ existing, onDone }: { existing?: Expense; onDone?: () => void }) {
  const { state, update, notify } = useStore()
  const [amount, setAmount] = useState(existing ? String(existing.amount) : '')
  const [date, setDate] = useState(existing?.date ?? TODAY)
  const [category, setCategory] = useState(existing?.category ?? state.categories[0])
  const [note, setNote] = useState(existing?.note ?? '')
  const [newCategory, setNewCategory] = useState<string | null>(null)
  const [tried, setTried] = useState(false)
  const badAmount = !/^[1-9]\d{0,8}$/.test(amount)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (badAmount || !isDate(date)) return
    const item = { id: existing?.id ?? newId(), amount: Number(amount), date, category, note: note.trim() }
    update((s) => ({ expenses: existing ? s.expenses.map((x) => (x.id === item.id ? item : x)) : [...s.expenses, item] }))
    notify(t.expenses.saved)
    setAmount(''); setNote(''); setTried(false)
    onDone?.()
  }
  const addCategory = () => {
    const name = newCategory?.trim()
    if (name) {
      if (!state.categories.includes(name)) update((s) => ({ categories: [...s.categories, name] }))
      setCategory(name)
    }
    setNewCategory(null)
  }
  return (
    <form onSubmit={submit} noValidate className="expense-form">
      <Field label={t.expenses.amount} error={tried && badAmount ? t.expenses.errorAmount : ''}>
        {(a) => <div className="amount"><span aria-hidden="true">{t.expenses.currency}</span>
          <input {...a} inputMode="numeric" autoComplete="off" placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ''))} /></div>}
      </Field>
      <fieldset className="choices">
        <legend>{t.expenses.category}</legend>
        {state.categories.map((c) => (
          <label key={c}><input type="radio" name={`category-${existing?.id ?? 'new'}`} checked={category === c} onChange={() => setCategory(c)} /><span>{c}</span></label>
        ))}
        {newCategory === null
          ? <button type="button" className="chip-add" onClick={() => setNewCategory('')}><Icon name="plus" size={14} />{t.expenses.newCategory}</button>
          : <span className="new-cat"><input autoFocus aria-label={t.expenses.newCategoryField} maxLength={10} value={newCategory} onChange={(e) => setNewCategory(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addCategory() } }} />
            <button type="button" className="btn" onClick={addCategory}>{t.expenses.addCategory}</button></span>}
      </fieldset>
      <Field label={t.expenses.date} error={tried && !isDate(date) ? t.expenses.errorDate : ''}>
        {(a) => <input {...a} type="date" value={date} onChange={(e) => setDate(e.target.value)} />}
      </Field>
      <Field label={t.expenses.note} optional>
        {(a) => <input {...a} maxLength={60} placeholder={t.expenses.notePlaceholder} value={note} onChange={(e) => setNote(e.target.value)} />}
      </Field>
      <div className="actions">
        {existing && <button type="button" className="btn danger-text push" onClick={() => {
          update((s) => ({ expenses: s.expenses.filter((x) => x.id !== existing.id) }))
          notify(t.expenses.deleted)
          onDone?.()
        }}>{t.common.delete}</button>}
        {onDone && <button type="button" className="btn" onClick={onDone}>{t.common.cancel}</button>}
        <button type="submit" className="btn primary">{t.common.save}</button>
      </div>
    </form>
  )
}

export function Expenses() {
  const { state, update } = useStore()
  const mobile = useIsMobile()
  const [month, setMonth] = useState(`${monthKey(TODAY)}-01`)
  const [editing, setEditing] = useState<Expense | 'new' | null>(null)
  const p = parts(month)
  const previous = shiftMonth(month, -1)
  const inMonth = (m: string) => state.expenses.filter((x) => monthKey(x.date) === monthKey(m))
  const items = inMonth(month)
  const total = sum(items)
  const money = (n: number) => (state.hideAmounts ? t.expenses.hidden : t.expenses.money(n))
  const days = [...new Set(items.map((x) => x.date))].sort().reverse()
  const groups = state.categories
    .map((c) => ({ c, amount: sum(items.filter((x) => x.category === c)) }))
    .filter((g) => g.amount > 0).sort((a, b) => b.amount - a.amount)

  return (
    <div className="split">
      <div>
        <div className="title-row">
          <h1>{t.expenses.title}</h1>
          <button type="button" className="btn" aria-pressed={state.hideAmounts} onClick={() => update((s) => ({ hideAmounts: !s.hideAmounts }))}>
            <Icon name={state.hideAmounts ? 'eye' : 'eyeOff'} size={18} />{state.hideAmounts ? t.expenses.show : t.expenses.hide}</button>
        </div>
        <section className="paper summary">
          <div className="summary-head">
            <div>
              <h2>{t.expenses.total(p.m)}</h2>
              <p className="big">{money(total)}</p>
              <p className="muted">{t.expenses.previous(parts(previous).m, money(sum(inMonth(previous))))}</p>
            </div>
            <div className="stepper">
              <button type="button" className="icon-btn" aria-label={t.expenses.prevMonth} onClick={() => setMonth(previous)}><Icon name="left" /></button>
              <button type="button" className="icon-btn" aria-label={t.expenses.nextMonth} disabled={monthKey(month) >= monthKey(TODAY)} onClick={() => setMonth(shiftMonth(month, 1))}><Icon name="right" /></button>
            </div>
          </div>
          {groups.length > 0 && <>
            <h3 className="sr">{t.expenses.byCategory}</h3>
            <ul className="bars">
              {groups.map((g) => {
                const share = Math.round((g.amount / total) * 100)
                return <li key={g.c}><span>{g.c}</span><span className="track"><i style={{ width: `${(g.amount / groups[0].amount) * 100}%` }} /></span>
                  <span className="figure">{money(g.amount)}</span><span className="figure muted">{t.expenses.share(share)}</span></li>
              })}
            </ul>
          </>}
        </section>
        <h2>{t.expenses.list}</h2>
        {!items.length && <p className="empty">{t.expenses.empty}</p>}
        {days.map((d) => {
          const list = items.filter((x) => x.date === d)
          return (
            <section key={d} className="day-group">
              <h3><span className={dayTone(d)}>{t.date.short(d, parts(d).dow)}</span><span className="figure muted">{money(sum(list))}</span></h3>
              <ul>{list.map((x) => (
                <li key={x.id}><button type="button" onClick={() => setEditing(x)}>
                  <span className="cat">{x.category}</span><span className="grow">{x.note}</span><span className="figure">{money(x.amount)}</span>
                  <Icon name="edit" size={16} /><span className="sr">{t.common.edit}</span>
                </button></li>
              ))}</ul>
            </section>
          )
        })}
        {mobile && <div className="float"><button type="button" className="btn primary wide" onClick={() => setEditing('new')}><Icon name="plus" />{t.expenses.add}</button></div>}
      </div>
      <div className="aside">
        {!mobile && <section className="paper"><h2>{t.expenses.add}</h2><ExpenseForm /></section>}
        <section className="paper"><Switch label={t.expenses.onCalendar} help={t.expenses.onCalendarHelp} checked={state.amountsOnCalendar}
          onChange={(amountsOnCalendar) => update(() => ({ amountsOnCalendar }))} /></section>
        <Assumptions items={t.expenses.assumptions} />
      </div>
      {editing && <Dialog title={editing === 'new' ? t.expenses.addTitle : t.expenses.editTitle} onClose={() => setEditing(null)}>
        <ExpenseForm existing={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />
      </Dialog>}
    </div>
  )
}
