// Invented sample data only. Nothing here describes a real person, event or expense.
import type { CycleEntry, Flow, Symptom, Tracker } from '../lib/trackers.ts'

export const TODAY = '2026-12-13'
export const NOW = '2026-12-13T15:20'

export type Color = 'blue' | 'amber' | 'plum' | 'teal'
export interface Subscription {
  id: string; name: string; maskedUrl: string; color: Color; visible: boolean
  status: 'ok' | 'syncing' | 'error'; lastSynced: string | null
}
/** All-day events use inclusive dates; timed events use 'YYYY-MM-DDTHH:mm'. */
export interface CalEvent {
  id: string; sourceId: string; title: string; start: string; end: string
  allDay?: boolean; repeats?: boolean; location?: string; description?: string
}
export interface Expense { id: string; date: string; amount: number; category: string; note: string }
export interface Session {
  id: string; name: string; kind: 'desktop' | 'phone'; via: 'password' | 'passkey'
  signedIn: string; lastSeen: string; current?: boolean
}
export interface Invite { id: string; note: string; status: 'pending' | 'used' | 'expired'; date: string }

export const subscriptions: Subscription[] = [
  { id: 'club', name: '範例社團', maskedUrl: 'https://calendar.example.com/••••••••••••', color: 'blue', visible: true, status: 'ok', lastSynced: '2026-12-13T15:05' },
  { id: 'work', name: '示範工作', maskedUrl: 'https://work.example.org/••••••••••••', color: 'amber', visible: true, status: 'ok', lastSynced: '2026-12-13T14:50' },
  { id: 'town', name: '範例社區', maskedUrl: 'https://town.example.net/••••••••••••', color: 'plum', visible: true, status: 'error', lastSynced: '2026-12-11T09:30' },
]

const standup = ['2026-11-30', '2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28'].map((d, i) => ({
  id: `standup-${i}`, sourceId: 'work', title: '範例：週會', start: `${d}T09:30`, end: `${d}T10:30`,
  repeats: true, location: '示範會議室 1',
}))

export const events: CalEvent[] = [
  ...standup,
  { id: 'e1', sourceId: 'club', title: '範例：讀書會', start: '2026-12-13T10:00', end: '2026-12-13T12:00', location: '示範咖啡館', description: '這是示範說明。純文字顯示，<b>標籤</b>不會被當成 HTML。' },
  { id: 'e2', sourceId: 'town', title: '範例：二手市集', start: '2026-12-13T11:00', end: '2026-12-13T15:00', location: '範例廣場' },
  { id: 'e3', sourceId: 'club', title: '範例：桌遊之夜', start: '2026-12-13T19:00', end: '2026-12-13T21:30', location: '示範教室 B' },
  { id: 'e4', sourceId: 'work', title: '示範專案討論', start: '2026-12-15T14:00', end: '2026-12-15T15:30' },
  { id: 'e5', sourceId: 'club', title: '範例：攝影練習', start: '2026-12-16T18:30', end: '2026-12-16T20:30', location: '範例公園' },
  { id: 'e6', sourceId: 'work', title: '範例：外地課程', start: '2026-12-17', end: '2026-12-19', allDay: true, location: '示範訓練中心' },
  { id: 'e7', sourceId: 'work', title: '範例：一對一面談', start: '2026-12-16T10:00', end: '2026-12-16T10:30' },
  { id: 'e8', sourceId: 'work', title: '範例：設計檢查', start: '2026-12-16T10:00', end: '2026-12-16T11:30' },
  { id: 'e9', sourceId: 'town', title: '範例：社區清掃', start: '2026-12-19T08:00', end: '2026-12-19T10:00' },
  { id: 'e10', sourceId: 'club', title: '範例：讀書會', start: '2026-12-06T10:00', end: '2026-12-06T12:00', location: '示範咖啡館' },
  { id: 'e11', sourceId: 'town', title: '範例：停水通知', start: '2026-12-03', end: '2026-12-03', allDay: true },
  { id: 'e12', sourceId: 'work', title: '範例：簡報演練', start: '2026-12-10T13:30', end: '2026-12-10T14:30' },
  { id: 'e13', sourceId: 'club', title: '範例：交換禮物', start: '2026-12-24T19:00', end: '2026-12-24T22:00' },
  { id: 'e14', sourceId: 'town', title: '範例：社區晚會', start: '2026-12-24T18:00', end: '2026-12-24T20:00' },
  { id: 'e15', sourceId: 'work', title: '範例：年度盤點', start: '2026-12-24T09:00', end: '2026-12-24T12:00' },
  { id: 'e16', sourceId: 'work', title: '範例：交接會議', start: '2026-12-24T14:00', end: '2026-12-24T15:00' },
  { id: 'e17', sourceId: 'club', title: '範例：健行', start: '2026-12-26T07:00', end: '2026-12-26T12:00', location: '範例步道' },
]

export const categories = ['餐飲', '交通', '日用品', '娛樂', '學習', '其他']

const expense = (date: string, amount: number, category: string, note: string, i: number): Expense =>
  ({ id: `x${i}`, date, amount, category, note })
export const expenses: Expense[] = ([
  ['2026-12-13', 120, '餐飲', '範例午餐'], ['2026-12-13', 60, '餐飲', '範例飲料'],
  ['2026-12-12', 350, '娛樂', '範例展覽'], ['2026-12-11', 30, '交通', ''],
  ['2026-12-10', 240, '日用品', '範例用品'], ['2026-12-10', 100, '餐飲', '範例晚餐'],
  ['2026-12-08', 500, '學習', '範例書籍'], ['2026-12-07', 30, '交通', ''],
  ['2026-12-05', 180, '餐飲', '範例早午餐'], ['2026-12-02', 200, '日用品', ''],
  ['2026-11-28', 600, '餐飲', '範例聚餐'], ['2026-11-20', 450, '娛樂', ''],
  ['2026-11-15', 800, '學習', '範例課程'], ['2026-11-06', 300, '日用品', ''], ['2026-11-03', 90, '交通', ''],
] as const).map(([d, a, c, n], i) => expense(d, a, c, n, i))

const cyclePrivacy = { discreetLabel: '', showOnCalendar: true, reauthOnOpen: false }
export const trackers: Tracker[] = [
  { id: 't1a2b', kind: 'cycle', name: '經期', icon: 'leaf', privacy: cyclePrivacy, archived: false, showEstimate: true },
  { id: 't7k9m', kind: 'cycle', name: '經期（舊）', icon: 'ring', privacy: { ...cyclePrivacy, showOnCalendar: false }, archived: true, showEstimate: true },
]
const cycleEntry = (id: string, trackerId: string, start: string, end?: string, extra: { flow?: Flow; symptoms?: Symptom[] } = {}): CycleEntry =>
  ({ id, trackerId, start, end, flow: extra.flow ?? 'medium', symptoms: extra.symptoms ?? [] })
export const cycleEntries: CycleEntry[] = [
  cycleEntry('c1', 't1a2b', '2026-12-10', undefined, { flow: 'light' }),
  cycleEntry('c2', 't1a2b', '2026-11-12', '2026-11-16'),
  cycleEntry('c3', 't1a2b', '2026-10-14', '2026-10-18', { flow: 'heavy' }),
  cycleEntry('c4', 't1a2b', '2026-09-17', '2026-09-20', { symptoms: ['tired'] }),
  cycleEntry('c5', 't1a2b', '2026-08-20', '2026-08-24', { flow: 'light', symptoms: ['cramps', 'mood'] }),
  cycleEntry('o1', 't7k9m', '2026-06-03', '2026-06-07'),
  cycleEntry('o2', 't7k9m', '2026-05-05', '2026-05-09'),
]

export const sessions: Session[] = [
  { id: 's1', name: 'Chrome，macOS', kind: 'desktop', via: 'passkey', signedIn: '2026-12-01T09:12', lastSeen: NOW, current: true },
  { id: 's2', name: '示範手機', kind: 'phone', via: 'passkey', signedIn: '2026-11-20T20:41', lastSeen: '2026-12-13T08:15' },
  { id: 's3', name: 'Firefox，Windows', kind: 'desktop', via: 'password', signedIn: '2026-11-08T13:05', lastSeen: '2026-12-10T21:30' },
  { id: 's4', name: 'Safari，iPad', kind: 'phone', via: 'password', signedIn: '2026-10-30T18:22', lastSeen: '2026-11-17T22:04' },
]

export const invites: Invite[] = [
  { id: 'i1', note: '示範用戶 B', status: 'pending', date: '2026-12-18' },
  { id: 'i2', note: '示範用戶 C', status: 'used', date: '2026-12-05' },
  { id: 'i3', note: '示範用戶 D', status: 'expired', date: '2026-11-30' },
]
export const INVITE_LINK = 'https://calendar.example.com/#/invite/EXAMPLE-NOT-A-REAL-TOKEN'
