// Dates are plain 'YYYY-MM-DD' strings; math runs in UTC so time zones cannot shift a day.
const DAY = 86_400_000
const parse = (d: string) => Date.parse(`${d}T00:00:00Z`)
const format = (ms: number) => new Date(ms).toISOString().slice(0, 10)
const pad = (n: number) => String(n).padStart(2, '0')

export const parts = (d: string) => {
  const [y, m, day] = d.split('-').map(Number)
  return { y, m, d: day, dow: new Date(parse(d)).getUTCDay() }
}
export const isDate = (d: string | undefined): d is string =>
  !!d && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(parse(d)) && format(parse(d)) === d
export const addDays = (d: string, n: number) => format(parse(d) + n * DAY)
export const daysBetween = (a: string, b: string) => Math.round((parse(b) - parse(a)) / DAY)
export const monthKey = (d: string) => d.slice(0, 7)

export function shiftMonth(d: string, n: number) {
  const p = parts(d)
  const first = new Date(Date.UTC(p.y, p.m - 1 + n, 1))
  const y = first.getUTCFullYear()
  const m = first.getUTCMonth()
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate()
  return `${y}-${pad(m + 1)}-${pad(Math.min(p.d, last))}`
}

/** Seven days, Sunday first (the usual order on calendars in Taiwan). */
export function weekDays(d: string) {
  const start = addDays(d, -parts(d).dow)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

export function monthGrid(d: string) {
  const first = `${monthKey(d)}-01`
  const last = addDays(shiftMonth(first, 1), -1)
  const days: string[] = []
  for (let w = weekDays(first)[0]; w <= last; w = addDays(w, 7)) days.push(...weekDays(w))
  return days
}

export const minutesOf = (dateTime: string) => {
  const [h, m] = dateTime.slice(11, 16).split(':').map(Number)
  return h * 60 + m
}
