import { useMemo, useState, type CSSProperties } from 'react'
import { t } from '../i18n/index.ts'
import { addDays, isDate, minutesOf, monthGrid, monthKey, parts, shiftMonth, weekDays } from '../lib/dates.ts'
import { isRecordedDay } from '../lib/cycle.ts'
import { activeTrackers, cycleRecords, previewName, trackerRoute, type Tracker } from '../lib/trackers.ts'
import { packColumns } from '../lib/layout.ts'
import { NOW, TODAY, type CalEvent, type Color } from '../mock/data.ts'
import { go, useIsMobile } from '../state/router.ts'
import { useStore } from '../state/store.tsx'
import { Dialog } from '../components/ui.tsx'
import { Icon } from '../components/Icon.tsx'
import { Layers } from '../components/Layers.tsx'
import { Sheet, dayTone } from '../components/Sheet.tsx'

type View = 'month' | 'week' | 'day'
const VIEWS: View[] = ['month', 'week', 'day']
const path = (v: View, d: string) => `calendar/${v}/${d}`
const fullDate = (d: string) => t.date.full(d, parts(d).dow)

interface DayData { events: (CalEvent & { color: Color; source: string })[]; expenses: number; amount: number; personal: Tracker[] }

function useDays() {
  const { state } = useStore()
  return useMemo(() => {
    const marked = activeTrackers(state).filter((x) => x.privacy.showOnCalendar).map((x) => ({ tracker: x, records: cycleRecords(state, x.id) }))
    const sources = new Map(state.subscriptions.filter((s) => s.visible).map((s) => [s.id, s]))
    return (day: string): DayData => {
      const spent = state.expensesVisible ? state.expenses.filter((x) => x.date === day) : []
      return {
        events: state.events
          .filter((e) => sources.has(e.sourceId) && e.start.slice(0, 10) <= day && e.end.slice(0, 10) >= day)
          .map((e) => ({ ...e, color: sources.get(e.sourceId)!.color, source: sources.get(e.sourceId)!.name }))
          .sort((a, b) => Number(!!b.allDay) - Number(!!a.allDay) || a.start.localeCompare(b.start)),
        expenses: spent.length,
        amount: spent.reduce((n, x) => n + x.amount, 0),
        personal: marked.filter((m) => isRecordedDay(m.records, day, TODAY)).map((m) => m.tracker),
      }
    }
  }, [state])
}
type Ev = DayData['events'][number]

const timeText = (e: CalEvent) =>
  e.allDay
    ? e.start === e.end ? t.calendar.allDay : `${t.date.range(e.start, e.end)} ${t.calendar.allDay}`
    : `${e.start.slice(11)}${t.common.dash}${e.end.slice(11)}`

function EventButton({ e, className, style, onOpen, detail, hideTitle }: {
  e: Ev; className: string; style?: CSSProperties; onOpen: (e: Ev) => void; detail?: boolean; hideTitle?: boolean
}) {
  return (
    <button type="button" className={`event ${className} c-${e.color}`} style={style} onClick={() => onOpen(e)} title={e.title}
      aria-label={t.calendar.eventLabel(e.title, timeText(e), e.source)}>
      {!hideTitle && <>
        <Icon name="lock" size={11} />
        {(detail || !e.allDay) && <time>{detail ? timeText(e) : e.start.slice(11)}</time>}
        <span className="event-title">{e.title}</span>
        {detail && <span className="event-source">{e.source}</span>}
      </>}
    </button>
  )
}

/** The user's own records on a day. Neutral name and icon only; amounts are opt-in. */
function Marks({ day, data, compact }: { day: string; data: DayData; compact?: boolean }) {
  const { state } = useStore()
  if (!data.expenses && !data.personal.length) return null
  const money = t.expenses.money(data.amount)
  const showAmount = state.amountsOnCalendar && !state.hideAmounts
  const spent = showAmount ? t.calendar.expenseWithAmount(data.expenses, money) : t.calendar.expenseCount(data.expenses)
  return (
    <div className={compact ? 'marks compact' : 'marks'}>
      {data.expenses > 0 && <a href="#/expenses" aria-label={`${t.date.md(day)} ${spent}`} title={spent}>
        <Icon name="wallet" size={14} /><span>{compact ? (showAmount ? money : data.expenses) : spent}</span></a>}
      {data.personal.map((tr) => {
        const label = previewName(tr, t.cycle.neutralName)
        return (
          <a key={tr.id} href={trackerRoute(tr.id)} aria-label={`${t.date.md(day)} ${label}`} title={label}>
            <Icon name={tr.icon} size={14} />{!compact && <span>{label}</span>}</a>
        )
      })}
    </div>
  )
}

interface ViewProps { date: string; dayData: (d: string) => DayData; onOpen: (e: Ev) => void }

function MonthDesktop({ date, dayData, onOpen }: ViewProps) {
  return (
    <div className="month">
      {t.date.dow.map((d, i) => <div key={d} className={`month-head ${i === 0 ? 'sun' : i === 6 ? 'sat' : ''}`}>{d}</div>)}
      {monthGrid(date).map((day) => {
        const data = dayData(day)
        const limit = data.events.length > 3 ? 2 : 3
        return (
          <div key={day} className={`cell ${dayTone(day)}${monthKey(day) === monthKey(date) ? '' : ' out'}${day === TODAY ? ' today' : ''}`}>
            <div className="cell-top">
              <a className="num" href={`#/${path('day', day)}`} aria-label={t.calendar.openDay(fullDate(day))} aria-current={day === TODAY ? 'date' : undefined}>{parts(day).d}</a>
              <Marks day={day} data={data} compact />
            </div>
            {data.events.slice(0, limit).map((e) => {
              const from = e.allDay && e.start < day && parts(day).dow !== 0
              const to = e.allDay && e.end > day && parts(day).dow !== 6
              return <EventButton key={e.id} e={e} onOpen={onOpen} hideTitle={from}
                className={`chip${e.allDay ? ' solid' : ''}${from ? ' from' : ''}${to ? ' to' : ''}`} />
            })}
            {data.events.length > limit && <a className="more" href={`#/${path('day', day)}`}>{t.calendar.more(data.events.length - limit)}</a>}
          </div>
        )
      })}
    </div>
  )
}

function Agenda({ day, data, onOpen }: { day: string; data: DayData; onOpen: (e: Ev) => void }) {
  return (
    <div className="agenda-items">
      {data.events.map((e) => <EventButton key={e.id} e={e} className="line" onOpen={onOpen} detail />)}
      {!data.events.length && <p className="muted none">{t.calendar.noEvents}</p>}
      <Marks day={day} data={data} />
    </div>
  )
}

function MonthMobile({ date, dayData, onOpen }: ViewProps) {
  return (
    <>
      <div className="month-m">
        {t.date.dow.map((d, i) => <div key={d} className={`month-head ${i === 0 ? 'sun' : i === 6 ? 'sat' : ''}`}>{d}</div>)}
        {monthGrid(date).map((day) => {
          const data = dayData(day)
          const label = [fullDate(day), ...data.events.map((e) => e.title),
            data.expenses ? t.calendar.expenseCount(data.expenses) : '',
            ...data.personal.map((tr) => previewName(tr, t.cycle.neutralName))].filter(Boolean).join(t.common.listSep)
          return (
            <button key={day} type="button" aria-label={label} aria-pressed={day === date} onClick={() => go(path('month', day))}
              className={`cell-m ${dayTone(day)}${monthKey(day) === monthKey(date) ? '' : ' out'}${day === TODAY ? ' today' : ''}`}>
              <span className="num">{parts(day).d}</span>
              <span className="dots">{data.events.slice(0, 3).map((e) => <i key={e.id} className={`dot c-${e.color}`} />)}</span>
              <span className="mini">
                {data.expenses > 0 && <Icon name="wallet" size={11} />}
                {data.personal.map((tr) => <Icon key={tr.id} name={tr.icon} size={11} />)}
              </span>
            </button>
          )
        })}
      </div>
      <section className="picked">
        <h2 className={dayTone(date)}><a href={`#/${path('day', date)}`}>{t.date.short(date, parts(date).dow)}{date === TODAY && <small>{t.date.today}</small>}<Icon name="right" size={18} /></a></h2>
        <Agenda day={date} data={dayData(date)} onOpen={onOpen} />
      </section>
    </>
  )
}

const HOUR = 56
function TimeGrid({ days, dayData, onOpen }: { days: string[] } & Omit<ViewProps, 'date'>) {
  const perDay = days.map((day) => ({ day, data: dayData(day) }))
  const timed = perDay.flatMap(({ day, data }) => data.events.filter((e) => !e.allDay).map((e) => spanOn(e, day)))
  // Early and late hours appear only when something happens in them, so no nested scrolling is needed.
  const first = Math.min(7, ...timed.map((s) => Math.floor(s.start / 60)))
  const last = Math.max(22, ...timed.map((s) => Math.ceil(s.end / 60)))
  const y = (min: number) => ((min - first * 60) / 60) * HOUR
  const hours = Array.from({ length: last - first }, (_, i) => first + i)
  return (
    <div className="tg" style={{ height: (last - first) * HOUR, '--hour': `${HOUR}px` } as CSSProperties}>
      <div className="tg-hours" aria-hidden="true">{hours.slice(1).map((h) => <span key={h} style={{ top: y(h * 60) }}>{h}:00</span>)}</div>
      {perDay.map(({ day, data }) => (
        <div key={day} className={`tg-day${day === TODAY ? ' today' : ''}`}>
          {packColumns(data.events.filter((e) => !e.allDay).map((e) => ({ ...spanOn(e, day), id: e.id, e }))).map((p) => (
            <EventButton key={p.id} e={p.e} onOpen={onOpen} detail={days.length === 1 || p.cols === 1}
              className={`block${p.end - p.start < 60 ? ' short' : p.end - p.start < 75 ? ' tight' : ''}${days.length > 1 && p.cols > 1 ? ' slim' : ''}`}
              style={{ top: y(p.start), height: y(p.end) - y(p.start) - 2, left: `${(p.col / p.cols) * 100}%`, width: `calc(${100 / p.cols}% - 3px)` }} />
          ))}
          {day === TODAY && <div className="now" style={{ top: y(minutesOf(NOW)) }}><span className="sr">{t.calendar.now}</span></div>}
        </div>
      ))}
    </div>
  )
}
const spanOn = (e: CalEvent, day: string) => ({
  start: e.start.slice(0, 10) < day ? 0 : minutesOf(e.start),
  end: e.end.slice(0, 10) > day ? 1440 : minutesOf(e.end),
})

function WeekDesktop({ date, dayData, onOpen }: ViewProps) {
  const days = weekDays(date)
  return (
    <div className="week">
      <div className="week-head">
        <span className="gutter">{t.calendar.allDay}</span>
        {days.map((day) => {
          const data = dayData(day)
          return (
            <div key={day} className={`week-day ${dayTone(day)}${day === TODAY ? ' today' : ''}`}>
              <div className="cell-top">
                <a href={`#/${path('day', day)}`} aria-label={t.calendar.openDay(fullDate(day))}><span className="num">{parts(day).d}</span><span className="dow">{t.date.dow[parts(day).dow]}</span></a>
                <Marks day={day} data={data} compact />
              </div>
              {data.events.filter((e) => e.allDay).map((e) => (
                <EventButton key={e.id} e={e} onOpen={onOpen} hideTitle={e.start < day && day !== days[0]}
                  className={`chip solid${e.start < day && day !== days[0] ? ' from' : ''}${e.end > day && day !== days[6] ? ' to' : ''}`} />
              ))}
            </div>
          )
        })}
      </div>
      <TimeGrid days={days} dayData={dayData} onOpen={onOpen} />
    </div>
  )
}

function WeekMobile({ date, dayData, onOpen }: ViewProps) {
  return (
    <ol className="week-m">
      {weekDays(date).map((day) => (
        <li key={day} className={`${dayTone(day)}${day === TODAY ? ' today' : ''}`}>
          <a className="week-m-day" href={`#/${path('day', day)}`} aria-label={t.calendar.openDay(fullDate(day))}>
            <span className="num">{parts(day).d}</span><span className="dow">{t.date.weekday(parts(day).dow)}</span>
          </a>
          <Agenda day={day} data={dayData(day)} onOpen={onOpen} />
        </li>
      ))}
    </ol>
  )
}

function Day({ date, dayData, onOpen }: ViewProps) {
  const data = dayData(date)
  const allDay = data.events.filter((e) => e.allDay)
  return (
    <div className="day">
      <Sheet date={date}>
        {(allDay.length > 0 || data.expenses > 0 || data.personal.length > 0) && (
          <div className="sheet-notes">
            {allDay.map((e) => <EventButton key={e.id} e={e} className="line" onOpen={onOpen} detail />)}
            <Marks day={date} data={data} />
          </div>
        )}
      </Sheet>
      <TimeGrid days={[date]} dayData={dayData} onOpen={onOpen} />
    </div>
  )
}

function EventDialog({ e, onClose }: { e: Ev; onClose: () => void }) {
  const d0 = e.start.slice(0, 10)
  const rows = [
    [t.calendar.time, e.allDay && e.start !== e.end ? timeText(e) : `${t.date.short(d0, parts(d0).dow)} ${timeText(e)}`],
    [t.calendar.source, e.source],
    ...(e.location ? [[t.calendar.location, e.location]] : []),
    ...(e.description ? [[t.calendar.description, e.description]] : []),
  ]
  return (
    <Dialog title={e.title} onClose={onClose}>
      <p className="badges">
        <span className="badge"><Icon name="lock" size={14} />{t.calendar.readOnly}</span>
        {e.repeats && <span className="badge"><Icon name="repeat" size={14} />{t.calendar.repeats}</span>}
      </p>
      <dl className="details">{rows.map(([k, v]) => (
        <div key={k}><dt>{k}</dt><dd>{k === t.calendar.source && <i className={`swatch c-${e.color}`} />}{v}</dd></div>
      ))}</dl>
      <p className="help">{t.calendar.readOnlyHelp}</p>
    </Dialog>
  )
}

export function Calendar({ view: rawView, date: rawDate }: { view?: string; date?: string }) {
  const view = VIEWS.includes(rawView as View) ? (rawView as View) : 'month'
  const date = isDate(rawDate) ? rawDate : TODAY
  const mobile = useIsMobile()
  const dayData = useDays()
  const [open, setOpen] = useState<Ev | null>(null)
  const [layers, setLayers] = useState(false)
  const move = (n: number) => go(path(view, view === 'month' ? shiftMonth(date, n) : addDays(date, n * (view === 'week' ? 7 : 1))))
  const p = parts(date)
  const week = weekDays(date)
  const title = view === 'week' ? t.date.range(week[0], week[6]) : view === 'day' && mobile ? t.date.short(date, p.dow) : t.date.monthTitle(p.y, p.m)
  const props: ViewProps = { date, dayData, onOpen: setOpen }
  return (
    <>
      <div className="toolbar">
        <h1 className="cal-title" aria-live="polite">{title}</h1>
        <div className="stepper">
          <button type="button" className="icon-btn" aria-label={t.calendar.prev[view]} onClick={() => move(-1)}><Icon name="left" /></button>
          <button type="button" className="btn" onClick={() => go(path(view, TODAY))}>{t.date.today}</button>
          <button type="button" className="icon-btn" aria-label={t.calendar.next[view]} onClick={() => move(1)}><Icon name="right" /></button>
        </div>
        <div className="seg" role="group" aria-label={t.calendar.viewSwitch}>
          {VIEWS.map((v) => <button key={v} type="button" aria-pressed={v === view} onClick={() => go(path(v, date))}>{t.calendar.views[v]}</button>)}
        </div>
        {mobile && <button type="button" className="icon-btn bordered" aria-label={t.calendar.layers} onClick={() => setLayers(true)}><Icon name="layers" /></button>}
      </div>
      {view === 'month' ? (mobile ? <MonthMobile {...props} /> : <MonthDesktop {...props} />)
        : view === 'week' ? (mobile ? <WeekMobile {...props} /> : <WeekDesktop {...props} />)
          : <Day {...props} />}
      {open && <EventDialog e={open} onClose={() => setOpen(null)} />}
      {layers && <Dialog title={t.calendar.layers} onClose={() => setLayers(false)}><Layers /></Dialog>}
    </>
  )
}
