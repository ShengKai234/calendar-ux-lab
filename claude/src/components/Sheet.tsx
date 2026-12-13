import type { ReactNode } from 'react'
import { t } from '../i18n/index.ts'
import { parts } from '../lib/dates.ts'

export const dayTone = (d: string) => {
  const { dow } = parts(d)
  return dow === 0 ? 'sun' : dow === 6 ? 'sat' : 'wkd'
}

/** One sheet of a tear-off day calendar: red on Sunday, green on Saturday, ink on weekdays. */
export function Sheet({ date, children }: { date: string; children?: ReactNode }) {
  const p = parts(date)
  return (
    <div className={`sheet ${dayTone(date)}`}>
      <div className="sheet-band"><span>{t.date.monthTitle(p.y, p.m)}</span></div>
      <div className="sheet-day">
        <span className="sheet-num">{p.d}</span>
        <span className="sheet-dow">{t.date.weekday(p.dow)}</span>
      </div>
      {children}
    </div>
  )
}
