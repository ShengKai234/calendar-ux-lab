import { zhTW } from './zhTW';

export const strings = zhTW;

export function formatMessage(
  template: string,
  params: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in params ? String(params[key]) : `{${key}}`,
  );
}

export function formatCurrencyTwd(amount: number): string {
  const formatted = amount.toLocaleString('zh-TW');
  return `${strings.common.currencyPrefix} ${formatted}`;
}

export function formatFullDateTw(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const weekday = strings.common.weekdaysFull[dt.getUTCDay()];
  return formatMessage(strings.common.fullDateLabel, {
    year: y,
    month: m,
    day: d,
    weekday,
  });
}

export function formatShortDateTw(dateStr: string): string {
  const [, m, d] = dateStr.split('-').map(Number);
  return formatMessage(strings.common.dateLabel, { month: m, day: d });
}
