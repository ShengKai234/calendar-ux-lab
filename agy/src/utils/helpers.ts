import type {
  CycleRecord,
  ExpenseCategory,
  ExpenseItem,
  RoutePath,
} from '../types/models';

const VALID_ROUTES: ReadonlySet<RoutePath> = new Set<RoutePath>([
  '/login',
  '/calendar/month',
  '/calendar/week',
  '/calendar/day',
  '/subscriptions',
  '/expenses',
  '/cycle',
  '/devices',
  '/settings',
]);

export function parseHashRoute(hash: string): RoutePath {
  const cleaned = hash.replace(/^#/, '').split('?')[0] || '/calendar/month';
  if (VALID_ROUTES.has(cleaned as RoutePath)) {
    return cleaned as RoutePath;
  }
  return '/calendar/month';
}

export type IcalUrlValidationResult =
  | { ok: true; maskedUrl: string }
  | { ok: false; reason: 'invalidUrl' | 'httpsOnly' | 'port443Only' | 'privateHostBlocked' };

function isPrivateOrLocalHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    lower === 'localhost' ||
    lower.endsWith('.localhost') ||
    lower.endsWith('.local') ||
    lower === '::1' ||
    lower.startsWith('fc') ||
    lower.startsWith('fd') ||
    lower.startsWith('fe80:')
  ) {
    return true;
  }
  const ipv4Match = lower.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!ipv4Match) {
    return false;
  }
  const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
  if (a === 127 || a === 10 || a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true;
  return false;
}

export function validateAndMaskIcalUrl(rawUrl: string): IcalUrlValidationResult {
  const trimmed = rawUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, reason: 'invalidUrl' };
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, reason: 'httpsOnly' };
  }

  if (parsed.port !== '' && parsed.port !== '443') {
    return { ok: false, reason: 'port443Only' };
  }

  if (isPrivateOrLocalHostname(parsed.hostname)) {
    return { ok: false, reason: 'privateHostBlocked' };
  }

  const segments = parsed.pathname.split('/').filter(Boolean);
  const lastSegment = segments.length > 0 ? segments[segments.length - 1] : 'feed.ics';
  const suffix = lastSegment.length > 8 ? lastSegment.slice(-8) : lastSegment;
  const prefixSegment = segments.length > 1 ? `${segments[0]}/` : '';
  const maskedUrl = `https://${parsed.hostname}/${prefixSegment}••••••••${suffix}`;

  return { ok: true, maskedUrl };
}

export function parseIsoDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatIsoDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(dateStr: string, delta: number): string {
  const d = parseIsoDate(dateStr);
  d.setUTCDate(d.getUTCDate() + delta);
  return formatIsoDate(d);
}

export function diffDays(startStr: string, endStr: string): number {
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((parseIsoDate(endStr).getTime() - parseIsoDate(startStr).getTime()) / msPerDay);
}

export function isDateInRange(dateStr: string, startStr: string, endStr: string): boolean {
  return dateStr >= startStr && dateStr <= endStr;
}

export interface MonthCellDate {
  dateStr: string;
  dayNumber: number;
  inCurrentMonth: boolean;
}

export function getMonthGridDates(year: number, monthIndex: number): MonthCellDate[] {
  const firstOfMonth = new Date(Date.UTC(year, monthIndex, 1));
  const startWeekday = firstOfMonth.getUTCDay(); // 0 = Sun
  const lastOfMonth = new Date(Date.UTC(year, monthIndex + 1, 0));
  const daysInMonth = lastOfMonth.getUTCDate();
  const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;

  const cells: MonthCellDate[] = [];
  for (let i = 0; i < totalCells; i++) {
    const cellDate = new Date(Date.UTC(year, monthIndex, 1 - startWeekday + i));
    cells.push({
      dateStr: formatIsoDate(cellDate),
      dayNumber: cellDate.getUTCDate(),
      inCurrentMonth: cellDate.getUTCMonth() === monthIndex,
    });
  }
  return cells;
}

export function getWeekDates(anchorDateStr: string): string[] {
  const anchor = parseIsoDate(anchorDateStr);
  const weekday = anchor.getUTCDay(); // 0 = Sun
  const sunday = new Date(anchor.getTime());
  sunday.setUTCDate(anchor.getUTCDate() - weekday);
  const days: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(sunday.getTime());
    d.setUTCDate(sunday.getUTCDate() + i);
    days.push(formatIsoDate(d));
  }
  return days;
}

export function parseTimeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

export interface ExpenseSummary {
  total: number;
  count: number;
  dailyTotals: Record<string, number>;
  byCategory: Array<{ category: ExpenseCategory; amount: number; percent: number }>;
}

export function summarizeExpenses(
  expenses: ExpenseItem[],
  yearMonth: string,
): ExpenseSummary {
  const filtered = expenses.filter((item) => item.date.startsWith(yearMonth));
  let total = 0;
  const dailyTotals: Record<string, number> = {};
  const categoryTotals: Partial<Record<ExpenseCategory, number>> = {};

  for (const item of filtered) {
    total += item.amount;
    dailyTotals[item.date] = (dailyTotals[item.date] ?? 0) + item.amount;
    categoryTotals[item.category] = (categoryTotals[item.category] ?? 0) + item.amount;
  }

  const byCategory = (Object.entries(categoryTotals) as Array<[ExpenseCategory, number]>)
    .map(([category, amount]) => ({
      category,
      amount,
      percent: total > 0 ? Math.round((amount / total) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    total,
    count: filtered.length,
    dailyTotals,
    byCategory,
  };
}

export interface CycleStats {
  averageCycleDays: number | null;
  averageDurationDays: number | null;
  daysSinceLastStart: number | null;
  nextEstimateStart: string | null;
  nextEstimateEnd: string | null;
}

export function calculateCycleStats(
  records: CycleRecord[],
  todayStr: string,
): CycleStats {
  if (records.length === 0) {
    return {
      averageCycleDays: null,
      averageDurationDays: null,
      daysSinceLastStart: null,
      nextEstimateStart: null,
      nextEstimateEnd: null,
    };
  }

  const sorted = [...records].sort((a, b) => b.startDate.localeCompare(a.startDate));
  const latest = sorted[0];
  const daysSinceLastStart = diffDays(latest.startDate, todayStr);

  const durations = sorted.map((r) => Math.max(1, diffDays(r.startDate, r.endDate) + 1));
  const averageDurationDays = Math.round(
    durations.reduce((acc, n) => acc + n, 0) / durations.length,
  );

  if (sorted.length < 2) {
    return {
      averageCycleDays: null,
      averageDurationDays,
      daysSinceLastStart,
      nextEstimateStart: null,
      nextEstimateEnd: null,
    };
  }

  const intervals: number[] = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const gap = diffDays(sorted[i + 1].startDate, sorted[i].startDate);
    if (gap > 0) intervals.push(gap);
  }

  const averageCycleDays =
    intervals.length > 0
      ? Math.round(intervals.reduce((acc, n) => acc + n, 0) / intervals.length)
      : null;

  const nextEstimateStart =
    averageCycleDays !== null ? addDays(latest.startDate, averageCycleDays) : null;
  const nextEstimateEnd =
    nextEstimateStart !== null
      ? addDays(nextEstimateStart, Math.max(0, averageDurationDays - 1))
      : null;

  return {
    averageCycleDays,
    averageDurationDays,
    daysSinceLastStart,
    nextEstimateStart,
    nextEstimateEnd,
  };
}
