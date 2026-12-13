import type { CycleRecord } from './cycle.ts'

/**
 * Kinds of personal-record tracker. Only 'cycle' exists. A new kind adds its own entry type and
 * its own `<kind>_entries` table; the shared Tracker row stays the same (see docs/data-model.md).
 */
export type TrackerKind = 'cycle'
export const ENABLED_KINDS: readonly TrackerKind[] = ['cycle']

export type TrackerIcon = 'leaf' | 'star' | 'bookmark' | 'ring'
export type Flow = 'light' | 'medium' | 'heavy'
export type Symptom = 'tired' | 'headache' | 'cramps' | 'mood'
export const FLOWS: readonly Flow[] = ['light', 'medium', 'heavy']
export const SYMPTOMS: readonly Symptom[] = ['tired', 'headache', 'cramps', 'mood']

export interface TrackerPrivacy {
  /** null: discreet mode off, the page shows the real name. A string turns it on; blank means the neutral name. */
  discreetLabel: string | null
  showOnCalendar: boolean
  reauthOnOpen: boolean
}

/** Shared `trackers` table. Several trackers of the same kind are allowed. */
export interface Tracker {
  id: string
  kind: TrackerKind
  /** The user's own name for it. Only the tracker's own page may show it, and only with discreet mode off. */
  name: string
  icon: TrackerIcon
  privacy: TrackerPrivacy
  archived: boolean
  /** Cycle: show the next-start estimate. */
  showEstimate: boolean
}

/** Row of the `cycle_entries` table. `end` empty means still ongoing. */
export interface CycleEntry {
  id: string
  trackerId: string
  start: string
  end?: string
  flow: Flow
  symptoms: Symptom[]
  note?: string
}

export interface TrackerData { trackers: Tracker[]; cycleEntries: CycleEntry[] }

const isEnabled = (k: string): k is TrackerKind => (ENABLED_KINDS as readonly string[]).includes(k)

/** Ids are opaque on purpose: they end up in the address bar and browser history. */
export const newTrackerId = (n: number) => `t${((n + 1) * 40503 + 1337).toString(36).padStart(4, '0')}`
export const trackerRoute = (id: string) => `#/personal/${id}`

export function createTracker(
  data: TrackerData,
  p: { kind: TrackerKind; name: string; id: string; icon?: TrackerIcon },
): TrackerData {
  if (!isEnabled(p.kind)) throw new Error('This kind of tracker cannot be created')
  const name = p.name.trim()
  if (!name) throw new Error('A tracker needs a name')
  const tracker: Tracker = {
    id: p.id, kind: p.kind, name, icon: p.icon ?? 'leaf', archived: false, showEstimate: true,
    // Everything that could draw attention starts off; the user turns each on.
    privacy: { discreetLabel: '', showOnCalendar: false, reauthOnOpen: false },
  }
  return { ...data, trackers: [...data.trackers, tracker] }
}

const mapTracker = (d: TrackerData, id: string, fn: (t: Tracker) => Tracker): TrackerData =>
  ({ ...d, trackers: d.trackers.map((t) => (t.id === id ? fn(t) : t)) })

export const renameTracker = (d: TrackerData, id: string, name: string) =>
  name.trim() ? mapTracker(d, id, (t) => ({ ...t, name: name.trim() })) : d

export const setArchived = (d: TrackerData, id: string, archived: boolean) => mapTracker(d, id, (t) => ({ ...t, archived }))

export const updateTracker = (d: TrackerData, id: string, patch: Partial<Omit<Tracker, 'id' | 'kind' | 'privacy'>>, privacy?: Partial<TrackerPrivacy>) =>
  mapTracker(d, id, (t) => ({ ...t, ...patch, privacy: { ...t.privacy, ...privacy } }))

/** Removes the tracker and every entry that belongs to it. */
export const deleteTracker = (d: TrackerData, id: string): TrackerData => ({
  trackers: d.trackers.filter((t) => t.id !== id),
  cycleEntries: d.cycleEntries.filter((e) => e.trackerId !== id),
})

export const activeTrackers = (d: TrackerData) => d.trackers.filter((t) => !t.archived)
export const archivedTrackers = (d: TrackerData) => d.trackers.filter((t) => t.archived)
export const findTracker = (d: TrackerData, id: string | undefined) => d.trackers.find((t) => t.id === id)

/** Day-level overlap inside one tracker. An entry without an end runs on forever. */
export const findOverlap = (entries: CycleEntry[], c: CycleEntry) =>
  entries.find((e) =>
    e.trackerId === c.trackerId && e.id !== c.id
    && c.start <= (e.end ?? '9999-12-31') && e.start <= (c.end ?? '9999-12-31'))

export type SaveError = 'tracker' | 'order' | 'overlap'

/** Adds or replaces an entry (same id), rejecting bad dates and overlaps within its tracker. */
export function saveCycleEntry(d: TrackerData, entry: CycleEntry): { data: TrackerData } | { error: SaveError } {
  if (!d.trackers.some((t) => t.id === entry.trackerId)) return { error: 'tracker' }
  if (entry.end && entry.end < entry.start) return { error: 'order' }
  if (findOverlap(d.cycleEntries, entry)) return { error: 'overlap' }
  const exists = d.cycleEntries.some((e) => e.id === entry.id)
  return { data: { ...d, cycleEntries: exists ? d.cycleEntries.map((e) => (e.id === entry.id ? entry : e)) : [...d.cycleEntries, entry] } }
}

/** For other people's eyes (calendar, tab title, tooltips). Never the real name. */
export const previewName = (t: Tracker, neutral: string) => t.privacy.discreetLabel?.trim() || neutral
export const tabTitle = previewName
/** For the tracker's own page and the list, where the user decides. */
export const pageName = (t: Tracker, neutral: string) => (t.privacy.discreetLabel === null ? t.name : previewName(t, neutral))

/** One tracker's entries as the records that lib/cycle.ts works on. */
export const cycleRecords = (d: TrackerData, trackerId: string): CycleRecord[] =>
  d.cycleEntries.filter((e) => e.trackerId === trackerId).map((e) => ({ id: e.id, start: e.start, end: e.end ?? null }))
