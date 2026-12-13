import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ENABLED_KINDS, createTracker, renameTracker, setArchived, deleteTracker, activeTrackers, archivedTrackers,
  makeEntry, newTrackerId, trackerRoute, previewName, pageName, tabTitle,
  type Tracker, type TrackerEntry, type TrackerData,
} from '../src/lib/trackers.ts'
import { zhTW } from '../src/i18n/zh-TW.ts'

const NEUTRAL = zhTW.cycle.neutralName
const EXPLICIT = zhTW.cycle.explicitName
const sensitive = /cycle|經期|月經|生理|週期|經血/i

const cyclePayload = { kind: 'cycle' as const, signs: [] }
const empty: TrackerData = { trackers: [], entries: [] }

function seeded(): TrackerData {
  let d = createTracker(empty, { kind: 'cycle', name: EXPLICIT, id: 't1a2b' })
  d = createTracker(d, { kind: 'cycle', name: 'second', id: 't3c4d' })
  const e1 = makeEntry(d.trackers[0], { id: 'e1', start: '2026-12-01', payload: cyclePayload })
  const e2 = makeEntry(d.trackers[1], { id: 'e2', start: '2026-12-02', payload: cyclePayload })
  assert.ok(e1 && e2)
  return { ...d, entries: [e1, e2] }
}

test('trackers: only the cycle kind can be created for now', () => {
  assert.deepEqual([...ENABLED_KINDS], ['cycle'])
  const d = createTracker(empty, { kind: 'cycle', name: EXPLICIT, id: 't1a2b' })
  assert.equal(d.trackers.length, 1)
  assert.throws(() => createTracker(empty, { kind: 'medication', name: 'x', id: 't9' }))
  assert.throws(() => createTracker(empty, { kind: 'fitness', name: 'x', id: 't9' }))
  assert.throws(() => createTracker(empty, { kind: 'bogus' as never, name: 'x', id: 't9' }))
})

test('trackers: new trackers start discreet, on the calendar, not archived, no re-auth', () => {
  const t = createTracker(empty, { kind: 'cycle', name: EXPLICIT, id: 't1a2b' }).trackers[0]
  assert.equal(t.archived, false)
  assert.equal(t.privacy.discreetLabel, '')
  assert.equal(t.privacy.showOnCalendar, true)
  assert.equal(t.privacy.reauthOnOpen, false)
})

test('trackers: rename changes only the name', () => {
  const d = renameTracker(seeded(), 't1a2b', 'renamed')
  assert.equal(d.trackers[0].name, 'renamed')
  assert.equal(d.trackers[1].name, 'second')
  assert.equal(renameTracker(seeded(), 't1a2b', '   ').trackers[0].name, EXPLICIT, 'blank names are ignored')
})

test('trackers: archive hides from the active list, unarchive brings it back', () => {
  let d = setArchived(seeded(), 't1a2b', true)
  assert.deepEqual(activeTrackers(d).map((t) => t.id), ['t3c4d'])
  assert.deepEqual(archivedTrackers(d).map((t) => t.id), ['t1a2b'])
  assert.equal(d.entries.length, 2, 'archiving keeps entries')
  d = setArchived(d, 't1a2b', false)
  assert.deepEqual(activeTrackers(d).map((t) => t.id), ['t1a2b', 't3c4d'])
  assert.equal(archivedTrackers(d).length, 0)
})

test('trackers: delete removes the tracker and only its entries', () => {
  const d = deleteTracker(seeded(), 't1a2b')
  assert.deepEqual(d.trackers.map((t) => t.id), ['t3c4d'])
  assert.deepEqual(d.entries.map((e: TrackerEntry) => e.id), ['e2'])
})

test('trackers: an entry payload must match the tracker kind', () => {
  const t: Tracker = seeded().trackers[0]
  assert.equal(makeEntry(t, { id: 'x', start: '2026-12-03', payload: { kind: 'medication' } }), null)
  assert.equal(makeEntry(t, { id: 'x', start: '2026-12-03', payload: { kind: 'fitness' } }), null)
  const ok = makeEntry(t, { id: 'x', start: '2026-12-03', end: '2026-12-05', payload: { kind: 'cycle', level: 'light', signs: ['a'] } })
  assert.equal(ok?.trackerId, t.id)
  assert.equal(makeEntry(t, { id: 'x', start: '2026-12-05', end: '2026-12-03', payload: cyclePayload }), null, 'end before start')
})

test('trackers: ids and routes are neutral and never contain the kind', () => {
  const ids = new Set<string>()
  for (let i = 0; i < 200; i++) ids.add(newTrackerId(i))
  assert.equal(ids.size, 200, 'ids are unique')
  for (const id of ids) {
    assert.match(id, /^t[0-9a-z]{4,6}$/)
    assert.doesNotMatch(id, sensitive)
    assert.doesNotMatch(trackerRoute(id), sensitive)
  }
  assert.equal(trackerRoute('t1a2b'), '#/personal/t1a2b')
})

test('trackers: labels for others never name the kind, even with discreet mode off', () => {
  const base = seeded().trackers[0]
  const variants: Tracker[] = [
    base,
    { ...base, privacy: { ...base.privacy, discreetLabel: null } },
    { ...base, privacy: { ...base.privacy, discreetLabel: '小葉子' } },
    { ...base, name: EXPLICIT, privacy: { ...base.privacy, discreetLabel: '   ' } },
  ]
  for (const t of variants) {
    assert.doesNotMatch(previewName(t, NEUTRAL), sensitive)
    assert.doesNotMatch(tabTitle(t, NEUTRAL), sensitive)
  }
  assert.equal(previewName(variants[2], NEUTRAL), '小葉子')
  assert.equal(previewName(variants[1], NEUTRAL), NEUTRAL)
  assert.equal(previewName(variants[3], NEUTRAL), NEUTRAL)
})

test('trackers: the page name shows the real name only when discreet mode is off', () => {
  const base = seeded().trackers[0]
  assert.equal(pageName({ ...base, privacy: { ...base.privacy, discreetLabel: null } }, NEUTRAL), EXPLICIT)
  assert.equal(pageName(base, NEUTRAL), NEUTRAL)
  assert.equal(pageName({ ...base, privacy: { ...base.privacy, discreetLabel: '小葉子' } }, NEUTRAL), '小葉子')
})
