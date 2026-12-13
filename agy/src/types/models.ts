export type RoutePath =
  | '/login'
  | '/calendar/month'
  | '/calendar/week'
  | '/calendar/day'
  | '/subscriptions'
  | '/expenses'
  | '/cycle'
  | '/devices'
  | '/settings';

export type CalendarViewMode = 'month' | 'week' | 'day';

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  role: 'admin' | 'user';
  emailPlaceholder: string;
  createdAt: string;
}

export interface SessionDevice {
  id: string;
  label: string;
  deviceType: 'desktop' | 'mobile' | 'tablet' | 'laptop';
  browserSummary: string;
  isCurrent: boolean;
  lastSeenLabel: string;
  createdAt: string;
  idleExpiresLabel: string;
  absoluteExpiresLabel: string;
}

export interface PasskeyItem {
  id: string;
  label: string;
  createdAt: string;
  lastUsedLabel: string;
  synced: boolean;
}

export type SyncStatus = 'ok' | 'error' | 'syncing';

export interface CalendarSubscription {
  id: string;
  name: string;
  color: string;
  maskedUrl: string;
  status: SyncStatus;
  lastSyncedLabel: string;
  eventCount: number;
  errorCode?: string;
  errorDetailKey?: 'timeout' | 'invalidIcal' | 'blockedPrivate';
}

export interface ImportedEvent {
  id: string;
  subscriptionId: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime?: string; // HH:mm
  endTime?: string; // HH:mm
  allDay: boolean;
  location?: string;
  description?: string;
  recurringLabel?: string;
}

export type ExpenseCategory =
  | 'food'
  | 'transport'
  | 'daily'
  | 'medical'
  | 'leisure'
  | 'other';

export type PaymentMethod = 'cash' | 'card' | 'mobilePay';

export interface ExpenseItem {
  id: string;
  date: string; // YYYY-MM-DD
  amount: number;
  category: ExpenseCategory;
  paymentMethod?: PaymentMethod;
  note: string;
}

export type FlowLevel = 'light' | 'medium' | 'heavy';

export type CycleSymptom = 'fatigue' | 'headache' | 'cramps' | 'mood';

export interface CycleRecord {
  id: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  flow: FlowLevel;
  symptoms: CycleSymptom[];
  note: string;
}

export type InviteStatus = 'unused' | 'used' | 'expired';

export interface AdminInvite {
  id: string;
  codeMasked: string;
  createdAt: string;
  expiresAt: string;
  status: InviteStatus;
  usedByLabel?: string;
}

export interface ToastMessage {
  id: string;
  tone: 'info' | 'success' | 'warning' | 'danger';
  text: string;
}
