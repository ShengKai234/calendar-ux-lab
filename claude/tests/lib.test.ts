import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { addDays, monthGrid, weekDays, shiftMonth, daysBetween } from '../src/lib/dates.ts'
import { checkIcalUrl, maskIcalUrl } from '../src/lib/ical.ts'
import { cycleLengths, summarizeCycles, isRecordedDay, historyFigure } from '../src/lib/cycle.ts'
import { packColumns } from '../src/lib/layout.ts'
import { previewLabel } from '../src/lib/privacy.ts'
import { zhTW } from '../src/i18n/zh-TW.ts'

test('dates: Sunday-first month grid covers whole weeks', () => {
  const grid = monthGrid('2026-12-13')
  assert.equal(grid.length % 7, 0)
  assert.equal(grid[0], '2026-11-29')
  assert.equal(grid.at(-1), '2027-01-02')
  assert.equal(weekDays('2026-12-16')[0], '2026-12-13')
  assert.equal(addDays('2026-12-31', 1), '2027-01-01')
  assert.equal(daysBetween('2026-11-12', '2026-12-10'), 28)
  assert.equal(shiftMonth('2026-01-31', 1), '2026-02-28')
})

test('ical: mask never leaks path, query or credentials', () => {
  const masked = maskIcalUrl('https://user:pw@calendar.example.com/private-EXAMPLE/basic.ics?k=EXAMPLE')
  assert.ok(masked.startsWith('https://calendar.example.com/'))
  assert.ok(!/EXAMPLE|basic|user|pw|k=/.test(masked))
})

test('ical: only https, port 443, public hosts', () => {
  assert.equal(checkIcalUrl('https://calendar.example.com/a.ics'), 'ok')
  assert.equal(checkIcalUrl('http://calendar.example.com/a.ics'), 'notHttps')
  assert.equal(checkIcalUrl('https://calendar.example.com:8443/a.ics'), 'badPort')
  for (const host of ['localhost', '127.0.0.1', '10.0.0.2', '192.168.1.2', '172.20.0.1', '169.254.169.254', '[::1]', '[fd00::1]'])
    assert.equal(checkIcalUrl(`https://${host}/a.ics`), 'privateHost', host)
  assert.equal(checkIcalUrl('javascript:alert(1)'), 'notHttps')
  assert.equal(checkIcalUrl('abc'), 'invalid')
})

const records = [
  { id: 'a', start: '2026-12-10', end: null },
  { id: 'b', start: '2026-11-12', end: '2026-11-16' },
  { id: 'c', start: '2026-10-14', end: '2026-10-18' },
]

test('cycle: lengths, average and estimate', () => {
  assert.deepEqual(cycleLengths(records).map((c) => c.length), [28, 29])
  const s = summarizeCycles(records, '2026-12-13')
  assert.equal(s.currentDay, 4)
  assert.equal(s.ongoing, true)
  assert.equal(s.average, 29)
  assert.deepEqual(s.estimate, { from: '2027-01-06', to: '2027-01-10' })
  assert.equal(summarizeCycles([], '2026-12-13').estimate, null)
})

test('cycle: an open record marks days up to today only', () => {
  assert.equal(isRecordedDay(records, '2026-12-13', '2026-12-13'), true)
  assert.equal(isRecordedDay(records, '2026-12-14', '2026-12-13'), false)
  assert.equal(isRecordedDay(records, '2026-11-17', '2026-12-13'), false)
})

test('cycle: an ended entry is not ongoing in the header or in the history row', () => {
  const ended = [{ id: 'x', start: '2026-12-02', end: '2026-12-04' }]
  const h = summarizeCycles(ended, '2026-12-13')
  assert.equal(h.status, 'ended')
  assert.equal(h.ongoing, false)
  assert.equal(h.currentDay, null, 'no "day N" for an ended entry')
  assert.equal(historyFigure(ended[0], null, '2026-12-13').kind, 'recorded', 'no "current" label')
  assert.equal(historyFigure(ended[0], null, '2026-12-13').days, 3)
})

test('cycle: an entry with an empty end is still ongoing in both places', () => {
  const open = [{ id: 'x', start: '2026-12-02', end: null }]
  const h = summarizeCycles(open, '2026-12-13')
  assert.equal(h.status, 'ongoing')
  assert.equal(h.ongoing, true)
  assert.equal(h.currentDay, 12)
  assert.deepEqual(historyFigure(open[0], null, '2026-12-13'), { kind: 'current', days: 12 })
  assert.equal(summarizeCycles([], '2026-12-13').status, 'empty')
})

test('cycle: a history row with a next start shows the interval, ended or not', () => {
  assert.deepEqual(historyFigure({ id: 'a', start: '2026-11-12', end: '2026-11-16' }, 28, '2026-12-13'), { kind: 'interval', days: 28 })
})

test('layout: overlapping events get separate columns', () => {
  const out = packColumns([
    { id: 'a', start: 60, end: 120 },
    { id: 'b', start: 90, end: 150 },
    { id: 'c', start: 150, end: 180 },
  ])
  assert.deepEqual(out.map((e) => [e.id, e.col, e.cols]), [['a', 0, 2], ['b', 1, 2], ['c', 0, 1]])
})

test('privacy: preview surfaces are neutral whatever the label setting', () => {
  const sensitive = /經期|月經|生理|週期|經血/
  for (const discreet of [true, false]) {
    assert.doesNotMatch(previewLabel({ discreet, label: '小葉子' }, '個人記錄'), sensitive)
  }
  assert.equal(previewLabel({ discreet: true, label: '小葉子' }, '個人記錄'), '小葉子')
  assert.equal(previewLabel({ discreet: false, label: '小葉子' }, '個人記錄'), '個人記錄')
  assert.equal(previewLabel({ discreet: true, label: '  ' }, '個人記錄'), '個人記錄')
  assert.doesNotMatch(zhTW.cycle.neutralName, sensitive)
})

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)])
}

test('source rules: no CJK text outside i18n/mock, no unsafe HTML, no network APIs', () => {
  for (const f of files('src').filter((f) => /\.tsx?$/.test(f))) {
    const code = readFileSync(f, 'utf8')
    if (!/src\/(i18n|mock)\//.test(f)) assert.doesNotMatch(code, /[　-鿿＀-￯]/, f)
    assert.doesNotMatch(code, /dangerouslySetInnerHTML|\bfetch\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|localStorage/, f)
  }
})

test('icons: expense icon is the receipt, wallet is gone', () => {
  const icon = readFileSync('src/components/Icon.tsx', 'utf8')
  assert.match(icon, /^ {2}receipt: 'M6 3h12v18l-2-1\.5-2 1\.5-2-1\.5-2 1\.5-2-1\.5L6 21zM9 8h6M9 12h6',$/m)
  for (const f of files('src').filter((f) => /\.tsx?$/.test(f))) {
    assert.doesNotMatch(readFileSync(f, 'utf8'), /wallet/, f)
  }
})
