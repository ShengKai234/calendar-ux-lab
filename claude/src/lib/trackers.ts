import type { CycleRecord } from './cycle.ts'

/** Kinds of personal-record tracker. Only the ones in ENABLED_KINDS can be created for now. */
export type TrackerKind = 'cycle' | 'medication' | 'fitness'
export const ALL_KINDS: readonly TrackerKind[] = ['cycle', 'medication', 'fitness']
export const ENABLED_KINDS: readonly TrackerKind[] = ['cycle']

export type TrackerIcon = 'leaf' | 'star' | 'bookmark' | 'ring'
export type CycleLevel = 'light' | 'medium' | 'heavy'

export interface TrackerPrivacy {
  /** null: discreet mode off, the page shows the real name. A string turns it on; blank means the neutral name. */
  discreetLabel: string | null
  showOnCalendar: boolean
  reauthOnOpen: boolean
}

export interface Tracker {
  id: string
  kind: TrackerKind
  /** The user's own name for it. Only the tracker's own page may show it, and only with discreet mode off. */
  name: string
  icon: TrackerIcon
  privacy: TrackerPrivacy
  archived: boolean
  /** Kind-specific switches (cycle: show the next-start estimate). */
  showEstimate: boolean
}

/** Payload is a union by kind, so a cycle entry cannot carry medication data. Medication and fitness are placeholders. */
export type EntryPayload =
  | { kind: 'cycle'; level?: CycleLevel; signs: string[] }
  | { kind: 'medication' }
  | { kind: 'fitness' }

export interface TrackerEntry {
  id: string
  trackerId: string
  start: string
  end?: string
  payload: EntryPayload
  note?: string
}

export interface TrackerData { trackers: Tracker[]; entries: TrackerEntry[] }

const isEnabled = (k: string): k is TrackerKind => (ENABLED_KINDS as readonly string[]).includes(k)

/** Ids are opaque on purpose: they end up in the address bar and browser history. */
export const newTrackerId = (n: number) => `t${((n + 1) * 40503 + 1337).toString(36).padStart(4, '0')}`
export const trackerRoute = (id: string) => `#/personal/${id}`

export function createTracker(
  data: TrackerData,
  p: { kind: TrackerKind; name: string; id: string; icon?: TrackerIcon },
): TrackerData {
  if (!isEnabled(p.kind)) throw new Error('This kind of tracker cannot be created yet')
  const name = p.name.trim()
  if (!name) throw new Error('A tracker needs a name')
  const tracker: Tracker = {
    id: p.id, kind: p.kind, name, icon: p.icon ?? 'leaf', archived: false, showEstimate: true,
    privacy: { discreetLabel: '', showOnCalendar: true, reauthOnOpen: false },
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
  entries: d.entries.filter((e) => e.trackerId !== id),
})

export const activeTrackers = (d: TrackerData) => d.trackers.filter((t) => !t.archived)
export const archivedTrackers = (d: TrackerData) => d.trackers.filter((t) => t.archived)
export const findTracker = (d: TrackerData, id: string | undefined) => d.trackers.find((t) => t.id === id)

/** Builds an entry only when its payload belongs to the tracker's kind and the dates are in order. */
export function makeEntry(
  tracker: Tracker,
  p: { id: string; start: string; end?: string; payload: EntryPayload; note?: string },
): TrackerEntry | null {
  if (p.payload.kind !== tracker.kind) return null
  if (p.end && p.end < p.start) return null
  return { id: p.id, trackerId: tracker.id, start: p.start, end: p.end, payload: p.payload, note: p.note }
}

/** For other people's eyes (calendar, tab title, tooltips). Never the real name. */
export const previewName = (t: Tracker, neutral: string) => t.privacy.discreetLabel?.trim() || neutral
export const tabTitle = previewName
/** For the tracker's own page and the list, where the user decides. */
export const pageName = (t: Tracker, neutral: string) => (t.privacy.discreetLabel === null ? t.name : previewName(t, neutral))

/** Cycle entries as the records that lib/cycle.ts works on. */
export const cycleRecords = (d: TrackerData, trackerId: string): CycleRecord[] =>
  d.entries.flatMap((e) => (e.trackerId === trackerId && e.payload.kind === 'cycle'
    ? [{ id: e.id, start: e.start, end: e.end ?? null, level: e.payload.level, signs: e.payload.signs.length ? e.payload.signs : undefined, note: e.note }]
    : []))

export const entryFromRecord = (tracker: Tracker, r: CycleRecord): TrackerEntry | null =>
  makeEntry(tracker, {
    id: r.id, start: r.start, end: r.end ?? undefined, note: r.note || undefined,
    payload: { kind: 'cycle', level: r.level, signs: r.signs ?? [] },
  })
