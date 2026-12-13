import type { CycleRecord } from './cycle.ts'

/**
 * Kinds of personal-record tracker. Only 'cycle' exists. A new kind adds its own entry type and
 * its own `<kind>_entries` table; the shared Tracker row stays the same (see docs/data-model.md).
 */
export type TrackerKind = 'cycle'
export const ENABLED_KINDS: readonly TrackerKind[] = ['cycle']

export type Flow = 'light' | 'medium' | 'heavy'
export type Symptom = 'tired' | 'headache' | 'cramps' | 'mood'
export const FLOWS: readonly Flow[] = ['light', 'medium', 'heavy']
export const SYMPTOMS: readonly Symptom[] = ['tired', 'headache', 'cramps', 'mood']

export interface TrackerPrivacy {
  showOnCalendar: boolean
  reauthOnOpen: boolean
}

/** Shared `trackers` table. Several trackers of the same kind are allowed. */
export interface Tracker {
  id: string
  kind: TrackerKind
  /**
   * A neutral name the user picks, unique among all their trackers. It is shown everywhere (list, page title,
   * tab, calendar), so it should not reveal what the tracker is for.
   */
  name: string
  /** One emoji, stored app-encrypted in the real database (`icon_enc`). */
  icon: string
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
  /** Optional: left empty unless picked. */
  flow?: Flow
  symptoms: Symptom[]
  note?: string
}

export interface TrackerData { trackers: Tracker[]; cycleEntries: CycleEntry[] }

const isEnabled = (k: string): k is TrackerKind => (ENABLED_KINDS as readonly string[]).includes(k)

/** Ids are opaque on purpose: they end up in the address bar and browser history. */
export const newTrackerId = (n: number) => `t${((n + 1) * 40503 + 1337).toString(36).padStart(4, '0')}`
export const trackerRoute = (id: string) => `#/personal/${id}`

const tidy = (n: string) => n.trim().replace(/\s+/g, ' ')
const normalize = (n: string) => tidy(n).toLowerCase()

export type NameError = 'empty' | 'duplicate'
/** Names must be non-empty and unique among all trackers, archived ones included. `exceptId` lets a tracker keep its own name. */
export function validateName(trackers: Tracker[], name: string, exceptId?: string): NameError | null {
  const n = normalize(name)
  if (!n) return 'empty'
  return trackers.some((t) => t.id !== exceptId && normalize(t.name) === n) ? 'duplicate' : null
}

/** "<base> <n>" with the lowest n that is free, so the prefilled name is neither empty nor a duplicate. */
export function suggestName(trackers: Tracker[], base: string) {
  for (let n = 1; ; n++) if (!validateName(trackers, `${base} ${n}`)) return `${base} ${n}`
}

/** Curated defaults: neutral and non-medical. Nothing that hints at the body, blood or health. */
export const EMOJI_POOL: readonly string[] = ['🌿', '🍋', '🪐', '📘', '🎈', '🧩', '🌙', '☁️', '⭐', '🍀', '🎧', '🔭', '🧭', '🎨', '🪁', '🍵']

/** A random pool emoji that none of the user's other trackers uses; once all are taken, any pool emoji. */
export function randomEmoji(trackers: Tracker[], rng: () => number = Math.random): string {
  const used = new Set(trackers.map((t) => t.icon))
  const free = EMOJI_POOL.filter((e) => !used.has(e))
  const from = free.length ? free : EMOJI_POOL
  return from[Math.min(from.length - 1, Math.floor(rng() * from.length))]
}

export type EmojiError = 'empty' | 'invalid'
const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' })
const EMOJI_RE = /\p{Extended_Pictographic}|\p{Regional_Indicator}/u
const KEYCAP_RE = /^[0-9#*]\uFE0F?\u20E3$/u

/** The value must be exactly one grapheme cluster (ZWJ sequences and skin tones count as one) that is an emoji. */
export function validateEmoji(input: string): EmojiError | null {
  const v = input.trim()
  if (!v) return 'empty'
  const parts = [...graphemes.segment(v)]
  if (parts.length !== 1) return 'invalid'
  return EMOJI_RE.test(v) || KEYCAP_RE.test(v) ? null : 'invalid'
}

export function createTracker(
  data: TrackerData,
  p: { kind: TrackerKind; name: string; id: string; icon?: string; rng?: () => number },
): TrackerData {
  if (!isEnabled(p.kind)) throw new Error('This kind of tracker cannot be created')
  const problem = validateName(data.trackers, p.name)
  if (problem) throw new Error(`Invalid tracker name: ${problem}`)
  if (p.icon !== undefined && validateEmoji(p.icon)) throw new Error('The icon must be a single emoji')
  const tracker: Tracker = {
    id: p.id, kind: p.kind, name: tidy(p.name), icon: p.icon?.trim() ?? randomEmoji(data.trackers, p.rng), archived: false, showEstimate: true,
    // Everything that could draw attention starts off; the user turns each on.
    privacy: { showOnCalendar: false, reauthOnOpen: false },
  }
  return { ...data, trackers: [...data.trackers, tracker] }
}

const mapTracker = (d: TrackerData, id: string, fn: (t: Tracker) => Tracker): TrackerData =>
  ({ ...d, trackers: d.trackers.map((t) => (t.id === id ? fn(t) : t)) })

export function renameTracker(d: TrackerData, id: string, name: string): { data: TrackerData } | { error: NameError } {
  const error = validateName(d.trackers, name, id)
  return error ? { error } : { data: mapTracker(d, id, (t) => ({ ...t, name: tidy(name) })) }
}

/** The user may pick any single emoji, including ones that hint at what the tracker is for. */
export function setIcon(d: TrackerData, id: string, emoji: string): { data: TrackerData } | { error: EmojiError } {
  const error = validateEmoji(emoji)
  return error ? { error } : { data: mapTracker(d, id, (t) => ({ ...t, icon: emoji.trim() })) }
}

export const setArchived = (d: TrackerData, id: string, archived: boolean) => mapTracker(d, id, (t) => ({ ...t, archived }))

export const updateTracker = (d: TrackerData, id: string, patch: Partial<Omit<Tracker, 'id' | 'kind' | 'privacy' | 'name' | 'icon'>>, privacy?: Partial<TrackerPrivacy>) =>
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

/** One tracker's entries as the records that lib/cycle.ts works on. */
export const cycleRecords = (d: TrackerData, trackerId: string): CycleRecord[] =>
  d.cycleEntries.filter((e) => e.trackerId === trackerId).map((e) => ({ id: e.id, start: e.start, end: e.end ?? null }))
