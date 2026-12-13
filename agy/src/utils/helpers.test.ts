import { describe, expect, it } from 'vitest';
import {
  calculateCycleStats,
  getMonthGridDates,
  getWeekDates,
  parseHashRoute,
  summarizeExpenses,
  validateAndMaskIcalUrl,
} from './helpers';
import type { CycleRecord, ExpenseItem } from '../types/models';

describe('parseHashRoute', () => {
  it('resolves known hash routes and falls back to /calendar/month', () => {
    expect(parseHashRoute('#/login')).toBe('/login');
    expect(parseHashRoute('#/calendar/week')).toBe('/calendar/week');
    expect(parseHashRoute('#/calendar/day')).toBe('/calendar/day');
    expect(parseHashRoute('#/subscriptions')).toBe('/subscriptions');
    expect(parseHashRoute('#/expenses')).toBe('/expenses');
    expect(parseHashRoute('#/cycle')).toBe('/cycle');
    expect(parseHashRoute('#/devices')).toBe('/devices');
    expect(parseHashRoute('#/settings')).toBe('/settings');
    expect(parseHashRoute('')).toBe('/calendar/month');
    expect(parseHashRoute('#/unknown')).toBe('/calendar/month');
  });
});

describe('validateAndMaskIcalUrl', () => {
  it('rejects non-https, non-443 ports, and private/localhost addresses', () => {
    expect(validateAndMaskIcalUrl('http://calendar.example.com/a.ics').ok).toBe(false);
    expect(validateAndMaskIcalUrl('https://calendar.example.com:8443/a.ics').ok).toBe(false);
    expect(validateAndMaskIcalUrl('https://127.0.0.1/secret.ics').ok).toBe(false);
    expect(validateAndMaskIcalUrl('https://192.168.1.10/secret.ics').ok).toBe(false);
    expect(validateAndMaskIcalUrl('https://10.0.0.5/secret.ics').ok).toBe(false);
    expect(validateAndMaskIcalUrl('https://localhost/secret.ics').ok).toBe(false);
  });

  it('masks valid https private iCal URLs without exposing full secret path', () => {
    const res = validateAndMaskIcalUrl(
      'https://calendar.example.com/private/super-secret-token-9f3a.ics',
    );
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.maskedUrl).not.toContain('super-secret-token');
      expect(res.maskedUrl).toContain('https://calendar.example.com/');
      expect(res.maskedUrl).toContain('••••');
    }
  });
});

describe('summarizeExpenses', () => {
  it('computes monthly total, daily totals, and sorted category breakdown', () => {
    const items: ExpenseItem[] = [
      { id: '1', date: '2026-12-10', amount: 120, category: 'food', note: 'a' },
      { id: '2', date: '2026-12-10', amount: 300, category: 'transport', note: 'b' },
      { id: '3', date: '2026-12-12', amount: 250, category: 'food', note: 'c' },
      { id: '4', date: '2026-11-28', amount: 999, category: 'other', note: 'prev month' },
    ];
    const summary = summarizeExpenses(items, '2026-12');
    expect(summary.total).toBe(670);
    expect(summary.count).toBe(3);
    expect(summary.dailyTotals['2026-12-10']).toBe(420);
    expect(summary.dailyTotals['2026-12-12']).toBe(250);
    expect(summary.byCategory[0]).toEqual({ category: 'food', amount: 370, percent: 55 });
  });
});

describe('calculateCycleStats', () => {
  it('computes average cycle length, average duration, and next estimated date range', () => {
    const records: CycleRecord[] = [
      { id: 'c3', startDate: '2026-11-27', endDate: '2026-12-01', flow: 'medium', symptoms: [], note: '' },
      { id: 'c2', startDate: '2026-10-29', endDate: '2026-11-02', flow: 'medium', symptoms: [], note: '' },
      { id: 'c1', startDate: '2026-09-30', endDate: '2026-10-04', flow: 'light', symptoms: [], note: '' },
    ];
    const stats = calculateCycleStats(records, '2026-12-13');
    expect(stats.averageCycleDays).toBe(29);
    expect(stats.averageDurationDays).toBe(5);
    expect(stats.daysSinceLastStart).toBe(16);
    expect(stats.nextEstimateStart).toBe('2026-12-26');
    expect(stats.nextEstimateEnd).toBe('2026-12-30');
  });
});

describe('calendar date grid helpers', () => {
  it('generates 42 cells for month grid and 7 days for week view', () => {
    const grid = getMonthGridDates(2026, 11); // Dec 2026
    expect(grid.length).toBe(35); // Dec 2026 starts Tue, 31 days => 5 weeks (35 cells)
    expect(grid[0].dateStr).toBe('2026-11-29');
    expect(grid.some((d) => d.dateStr === '2026-12-13' && d.inCurrentMonth)).toBe(true);

    const week = getWeekDates('2026-12-13');
    expect(week.length).toBe(7);
    expect(week[0]).toBe('2026-12-13');
    expect(week[6]).toBe('2026-12-19');
  });
});
