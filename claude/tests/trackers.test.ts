import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ENABLED_KINDS, createTracker, renameTracker, setArchived, deleteTracker, activeTrackers, archivedTrackers,
  saveCycleEntry, findOverlap, newTrackerId, trackerRoute, previewName, pageName, tabTitle, cycleRecords,
  type Tracker, type CycleEntry, type TrackerData,
} from '../src/lib/trackers.ts'
import { zhTW } from '../src/i18n/zh-TW.ts'

const NEUTRAL = zhTW.cycle.neutralName
const EXPLICIT = zhTW.cycle.explicitName
const sensitive = /cycle|經期|月經|生理|週期|經血/i

const entry = (id: string, trackerId: string, start: string, end?: string): CycleEntry =>
  ({ id, trackerId, start, end, flow: 'medium', symptoms: [] })
const empty: TrackerData = { trackers: [], cycleEntries: [] }

function seeded(): TrackerData {
  let d = createTracker(empty, { kind: 'cycle', name: EXPLICIT, id: 't1a2b' })
  d = createTracker(d, { kind: 'cycle', name: 'second', id: 't3c4d' })
  return { ...d, cycleEntries: [entry('e1', 't1a2b', '2026-12-01', '2026-12-05'), entry('e2', 't3c4d', '2026-12-02', '2026-12-04')] }
}

test('trackers: only the cycle kind can be created', () => {
  assert.deepEqual([...ENABLED_KINDS], ['cycle'])
  assert.equal(createTracker(empty, { kind: 'cycle', name: EXPLICIT, id: 't1a2b' }).trackers.length, 1)
  for (const kind of ['medication', 'fitness', 'bogus']) {
    assert.throws(() => createTracker(empty, { kind: kind as never, name: 'x', id: 't9' }), kind)
  }
})

test('trackers: new trackers default to off for calendar mark and re-auth', () => {
  const t = createTracker(empty, { kind: 'cycle', name: EXPLICIT, id: 't1a2b' }).trackers[0]
  assert.equal(t.privacy.showOnCalendar, false)
  assert.equal(t.privacy.reauthOnOpen, false)
  assert.equal(t.privacy.discreetLabel, '')
  assert.equal(t.archived, false)
})

test('trackers: several trackers of the same kind are allowed', () => {
  const d = seeded()
  assert.equal(d.trackers.filter((t) => t.kind === 'cycle').length, 2)
  assert.equal(new Set(d.trackers.map((t) => t.id)).size, 2)
})

test('trackers: rename changes only the name; blank is ignored', () => {
  const d = renameTracker(seeded(), 't1a2b', 'renamed')
  assert.deepEqual(d.trackers.map((t) => t.name), ['renamed', 'second'])
  assert.equal(renameTracker(seeded(), 't1a2b', '  ').trackers[0].name, EXPLICIT)
})

test('trackers: archive hides from the active list, unarchive brings it back, entries stay', () => {
  let d = setArchived(seeded(), 't1a2b', true)
  assert.deepEqual(activeTrackers(d).map((t) => t.id), ['t3c4d'])
  assert.deepEqual(archivedTrackers(d).map((t) => t.id), ['t1a2b'])
  assert.equal(d.cycleEntries.length, 2)
  d = setArchived(d, 't1a2b', false)
  assert.deepEqual(activeTrackers(d).map((t) => t.id), ['t1a2b', 't3c4d'])
})

test('trackers: delete removes the tracker and only its entries', () => {
  const d = deleteTracker(seeded(), 't1a2b')
  assert.deepEqual(d.trackers.map((t) => t.id), ['t3c4d'])
  assert.deepEqual(d.cycleEntries.map((e) => e.id), ['e2'])
})

test('entries: overlap is rejected inside one tracker', () => {
  const d = seeded()
  assert.deepEqual(saveCycleEntry(d, entry('n', 't1a2b', '2026-12-05', '2026-12-08')), { error: 'overlap' })
  assert.deepEqual(saveCycleEntry(d, entry('n', 't1a2b', '2026-11-28', '2026-12-01')), { error: 'overlap' })
  assert.deepEqual(saveCycleEntry(d, entry('n', 't1a2b', '2026-12-02', '2026-12-03')), { error: 'overlap' })
  const ok = saveCycleEntry(d, entry('n', 't1a2b', '2026-12-06', '2026-12-08'))
  assert.ok('data' in ok)
  assert.equal(ok.data.cycleEntries.length, 3)
})

test('entries: the same dates are allowed in a different tracker', () => {
  // e1 (t1a2b) runs 12-01..12-05; this one is in t3c4d, whose only entry ends 12-04.
  const c = entry('n', 't3c4d', '2026-12-05', '2026-12-08')
  assert.ok('data' in saveCycleEntry(seeded(), c))
  assert.equal(findOverlap(seeded().cycleEntries, c), undefined)
  assert.equal(findOverlap(seeded().cycleEntries, { ...c, trackerId: 't1a2b' })?.id, 'e1', 'same dates clash inside t1a2b')
})

test('entries: an ongoing entry (no end) overlaps anything after its start', () => {
  const d: TrackerData = { ...seeded(), cycleEntries: [entry('o', 't1a2b', '2026-12-10')] }
  assert.deepEqual(saveCycleEntry(d, entry('n', 't1a2b', '2027-03-01', '2027-03-04')), { error: 'overlap' })
  assert.deepEqual(saveCycleEntry(d, entry('n', 't1a2b', '2026-12-09')), { error: 'overlap' }, 'two ongoing ones clash')
  assert.ok('data' in saveCycleEntry(d, entry('n', 't1a2b', '2026-12-01', '2026-12-09')), 'ends before it starts')
})

test('entries: editing an entry does not clash with itself; end before start is rejected', () => {
  const d = seeded()
  const edited = { ...entry('e1', 't1a2b', '2026-12-01', '2026-12-06'), flow: 'heavy' as const }
  const r = saveCycleEntry(d, edited)
  assert.ok('data' in r)
  assert.equal(r.data.cycleEntries.find((e) => e.id === 'e1')?.flow, 'heavy')
  assert.equal(r.data.cycleEntries.length, 2)
  assert.deepEqual(saveCycleEntry(d, entry('n', 't1a2b', '2026-12-09', '2026-12-08')), { error: 'order' })
  assert.deepEqual(saveCycleEntry(d, entry('n', 'missing', '2026-12-09')), { error: 'tracker' })
})

test('entries: cycle records for one tracker only', () => {
  assert.deepEqual(cycleRecords(seeded(), 't1a2b').map((r) => [r.id, r.end]), [['e1', '2026-12-05']])
  assert.equal(cycleRecords({ ...seeded(), cycleEntries: [entry('o', 't1a2b', '2026-12-10')] }, 't1a2b')[0].end, null)
})

test('trackers: ids and routes are neutral and never contain the kind', () => {
  const ids = new Set<string>()
  for (let i = 0; i < 200; i++) ids.add(newTrackerId(i))
  assert.equal(ids.size, 200)
  for (const id of ids) {
    assert.match(id, /^t[0-9a-z]{4,6}$/)
    assert.doesNotMatch(id, sensitive)
    assert.doesNotMatch(trackerRoute(id), sensitive)
  }
  assert.equal(trackerRoute('t1a2b'), '#/personal/t1a2b')
})

test('trackers: labels for others never name the kind, even with discreet mode off', () => {
  const base: Tracker = seeded().trackers[0]
  const variants: Tracker[] = [
    base,
    { ...base, privacy: { ...base.privacy, discreetLabel: null } },
    { ...base, privacy: { ...base.privacy, discreetLabel: '小葉子' } },
    { ...base, privacy: { ...base.privacy, discreetLabel: '   ' } },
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
})

test('copy: estimate disclaimer and entry options match the spec', () => {
  assert.equal(zhTW.cycle.estimateNote, '僅供參考，不能用於避孕或醫療判斷')
  assert.deepEqual(Object.values(zhTW.cycle.levels), ['輕', '中', '重'])
  assert.deepEqual(Object.values(zhTW.cycle.symptoms), ['疲倦', '頭痛', '腹痛', '情緒'])
})
