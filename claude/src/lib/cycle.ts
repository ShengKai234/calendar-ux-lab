import { addDays, daysBetween } from './dates.ts'

export interface CycleRecord {
  id: string
  start: string
  end: string | null
  level?: 'light' | 'medium' | 'heavy'
  signs?: string[]
  note?: string
}

const newestFirst = (records: CycleRecord[]) => [...records].sort((a, b) => b.start.localeCompare(a.start))

/** Days from each start to the next one, newest first. The latest record has no length yet. */
export function cycleLengths(records: CycleRecord[]) {
  const sorted = newestFirst(records)
  return sorted.slice(1).map((r, i) => ({ id: r.id, length: daysBetween(r.start, sorted[i].start) }))
}

/** A plain average of past lengths, plus or minus two days. Deliberately no fertility estimate. */
export function summarizeCycles(records: CycleRecord[], today: string) {
  const latest = newestFirst(records)[0]
  const lengths = cycleLengths(records).map((c) => c.length)
  const average = lengths.length ? Math.round(lengths.reduce((a, b) => a + b, 0) / lengths.length) : null
  return {
    latest,
    ongoing: !!latest && !latest.end,
    currentDay: latest ? daysBetween(latest.start, today) + 1 : null,
    average,
    estimate:
      latest && average
        ? { from: addDays(latest.start, average - 2), to: addDays(latest.start, average + 2) }
        : null,
  }
}

export const isRecordedDay = (records: CycleRecord[], day: string, today: string) =>
  records.some((r) => day >= r.start && day <= (r.end ?? today))
