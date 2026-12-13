import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ENABLED_KINDS, EMOJI_POOL, createTracker, renameTracker, setArchived, deleteTracker, activeTrackers, archivedTrackers,
  saveCycleEntry, findOverlap, newTrackerId, trackerRoute, cycleRecords, suggestName, validateName, randomEmoji, validateEmoji, setIcon,
  type CycleEntry, type TrackerData,
} from '../src/lib/trackers.ts'
import { trackers as mockTrackers } from '../src/mock/data.ts'
import { zhTW } from '../src/i18n/zh-TW.ts'

const NEUTRAL = zhTW.cycle.neutralName
const sensitive = /cycle|經期|月經|生理|週期|經血/i

const entry = (id: string, trackerId: string, start: string, end?: string): CycleEntry =>
  ({ id, trackerId, start, end, flow: 'medium', symptoms: [] })
const NAME1 = '個人記錄 1'
const empty: TrackerData = { trackers: [], cycleEntries: [] }

function seeded(): TrackerData {
  let d = createTracker(empty, { kind: 'cycle', name: NAME1, id: 't1a2b' })
  d = createTracker(d, { kind: 'cycle', name: 'second', id: 't3c4d' })
  return { ...d, cycleEntries: [entry('e1', 't1a2b', '2026-12-01', '2026-12-05'), entry('e2', 't3c4d', '2026-12-02', '2026-12-04')] }
}

test('trackers: only the cycle kind can be created', () => {
  assert.deepEqual([...ENABLED_KINDS], ['cycle'])
  assert.equal(createTracker(empty, { kind: 'cycle', name: NAME1, id: 't1a2b' }).trackers.length, 1)
  for (const kind of ['medication', 'fitness', 'bogus']) {
    assert.throws(() => createTracker(empty, { kind: kind as never, name: 'x', id: 't9' }), kind)
  }
})

test('trackers: new trackers default to off for calendar mark and re-auth', () => {
  const t = createTracker(empty, { kind: 'cycle', name: NAME1, id: 't1a2b' }).trackers[0]
  assert.equal(t.privacy.showOnCalendar, false)
  assert.equal(t.privacy.reauthOnOpen, false)
  assert.equal(t.archived, false)
})

test('trackers: several trackers of the same kind are allowed', () => {
  const d = seeded()
  assert.equal(d.trackers.filter((t) => t.kind === 'cycle').length, 2)
  assert.equal(new Set(d.trackers.map((t) => t.id)).size, 2)
})

test('names: the suggestion is the lowest free number, counting archived trackers', () => {
  assert.equal(suggestName(empty.trackers, '個人記錄'), '個人記錄 1')
  const d = seeded()
  assert.equal(suggestName(d.trackers, '個人記錄'), '個人記錄 2', 'second is named "second", so 1 is taken and 2 is free')
  const one = createTracker(empty, { kind: 'cycle', name: '個人記錄 1', id: 'ta' })
  const two = setArchived(createTracker(one, { kind: 'cycle', name: '個人記錄 2', id: 'tb' }), 'tb', true)
  assert.equal(suggestName(two.trackers, '個人記錄'), '個人記錄 3', 'archived names still count')
  const gap = createTracker(createTracker(empty, { kind: 'cycle', name: '個人記錄 2', id: 'ta' }), { kind: 'cycle', name: '個人記錄 3', id: 'tb' })
  assert.equal(suggestName(gap.trackers, '個人記錄'), '個人記錄 1', 'fills the lowest gap')
})

test('names: must be non-empty and unique (trimmed, case and space insensitive, archived included)', () => {
  const d = setArchived(seeded(), 't3c4d', true)
  assert.equal(validateName(d.trackers, ''), 'empty')
  assert.equal(validateName(d.trackers, '   '), 'empty')
  assert.equal(validateName(d.trackers, '個人記錄 1'), 'duplicate')
  assert.equal(validateName(d.trackers, '  個人記錄   1  '), 'duplicate')
  assert.equal(validateName(d.trackers, 'SECOND'), 'duplicate', 'matches the archived tracker')
  assert.equal(validateName(d.trackers, '個人記錄 9'), null)
  assert.equal(validateName(d.trackers, '個人記錄 1', 't1a2b'), null, 'a tracker may keep its own name')
  assert.throws(() => createTracker(d, { kind: 'cycle', name: ' 個人記錄 1 ', id: 'tz' }), 'create enforces it too')
  assert.throws(() => createTracker(d, { kind: 'cycle', name: ' ', id: 'tz' }))
})

test('names: rename validates and changes only the name', () => {
  const ok = renameTracker(seeded(), 't1a2b', '  新名稱 ')
  assert.ok('data' in ok)
  assert.deepEqual(ok.data.trackers.map((t) => t.name), ['新名稱', 'second'])
  assert.deepEqual(renameTracker(seeded(), 't1a2b', 'Second'), { error: 'duplicate' })
  assert.deepEqual(renameTracker(seeded(), 't1a2b', ' '), { error: 'empty' })
  assert.ok('data' in renameTracker(seeded(), 't1a2b', NAME1), 'same name is fine')
})

test('names: stored mock names never reveal the kind', () => {
  for (const t of mockTrackers) assert.doesNotMatch(t.name, sensitive, t.id)
  assert.equal(new Set(mockTrackers.map((t) => t.name)).size, mockTrackers.length)
})

test('emoji: the default comes from the curated neutral pool', () => {
  assert.doesNotMatch(EMOJI_POOL.join(''), /💊|💉|🩹|🩺|❤|🩸|💧|🔴|♥/u)
  assert.ok(EMOJI_POOL.length >= 10)
  for (const e of EMOJI_POOL) assert.equal(validateEmoji(e), null, e)
  for (let i = 0; i < 50; i++) assert.ok(EMOJI_POOL.includes(randomEmoji([])))
  const d = createTracker(empty, { kind: 'cycle', name: 'a', id: 'ta' })
  assert.ok(EMOJI_POOL.includes(d.trackers[0].icon))
})

test('emoji: no repeats while the pool still has unused ones, then it may repeat', () => {
  let d = empty
  for (let i = 0; i < EMOJI_POOL.length; i++) d = createTracker(d, { kind: 'cycle', name: `n${i}`, id: `t${i}x` })
  assert.equal(new Set(d.trackers.map((t) => t.icon)).size, EMOJI_POOL.length)
  d = createTracker(d, { kind: 'cycle', name: 'extra', id: 'textra' })
  assert.equal(d.trackers.length, EMOJI_POOL.length + 1)
  // Archived trackers still count as "used by the user's other trackers".
  const one = setIcon(createTracker(empty, { kind: 'cycle', name: 'a', id: 'ta' }), 'ta', EMOJI_POOL[0])
  assert.ok('data' in one)
  for (let i = 0; i < 40; i++) assert.notEqual(randomEmoji(one.data.trackers, () => 0), EMOJI_POOL[0])
})

test('emoji: exactly one grapheme containing an emoji is accepted', () => {
  for (const ok of ['🌿', '👍🏽', '👨‍👩‍👧', '🇹🇼', '1️⃣', '#️⃣', '☁️', '  🪐  ', '❤️', '🩸']) assert.equal(validateEmoji(ok), null, ok)
  assert.equal(validateEmoji(''), 'empty')
  assert.equal(validateEmoji('   '), 'empty')
  for (const bad of ['🌿🍋', 'a', 'abc', '1', '12', '#', '中', '🌿a', '.', '🌿 🍋']) assert.equal(validateEmoji(bad), 'invalid', bad)
})

test('emoji: the user can change the icon to any single emoji, even a revealing one', () => {
  const d = createTracker(empty, { kind: 'cycle', name: 'a', id: 'ta' })
  const r = setIcon(d, 'ta', '🩸')
  assert.ok('data' in r)
  assert.equal(r.data.trackers[0].icon, '🩸')
  assert.deepEqual(setIcon(d, 'ta', 'ab'), { error: 'invalid' })
  assert.deepEqual(setIcon(d, 'ta', ''), { error: 'empty' })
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

test('flow: optional on save, and clearing it on edit works', () => {
  const noFlow: CycleEntry = { id: 'n', trackerId: 't1a2b', start: '2026-12-20', symptoms: [] }
  const r = saveCycleEntry(seeded(), noFlow)
  assert.ok('data' in r)
  assert.equal(r.data.cycleEntries.find((e) => e.id === 'n')?.flow, undefined)
  const cleared = saveCycleEntry(seeded(), { ...entry('e1', 't1a2b', '2026-12-01', '2026-12-05'), flow: undefined })
  assert.ok('data' in cleared)
  assert.equal(cleared.data.cycleEntries.find((e) => e.id === 'e1')?.flow, undefined)
})

test('copy: estimate disclaimer and entry options match the spec', () => {
  assert.equal(zhTW.cycle.estimateNote, '僅供參考，不能用於避孕或醫療判斷')
  assert.deepEqual(Object.values(zhTW.cycle.levels), ['少', '中', '多'])
  assert.deepEqual(Object.values(zhTW.cycle.symptoms), ['疲倦', '頭痛', '腹痛', '情緒'])
})
