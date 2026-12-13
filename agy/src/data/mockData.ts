import { strings } from '../i18n';
import type {
  AdminInvite,
  CalendarSubscription,
  CycleRecord,
  ExpenseItem,
  ImportedEvent,
  PasskeyItem,
  SessionDevice,
  UserProfile,
} from '../types/models';

export const DEMO_TODAY = '2026-12-13';

export const SUBSCRIPTION_COLORS = [
  '#256D68', // serene teal
  '#4A6FA5', // slate blue
  '#9A6B4C', // warm ochre
  '#6E5E8A', // muted plum
  '#4E7A51', // sage green
  '#A6565B', // dusty terracotta
] as const;

export function createInitialUser(): UserProfile {
  return {
    id: 'usr_demo_001',
    username: strings.mock.userUsername,
    displayName: strings.mock.userDisplayName,
    role: 'admin',
    emailPlaceholder: strings.mock.userEmailPlaceholder,
    createdAt: '2026-09-01',
  };
}

export function createInitialDevices(): SessionDevice[] {
  return [
    {
      id: 'sess_01',
      label: strings.mock.devices.d1Label,
      deviceType: 'desktop',
      browserSummary: strings.mock.devices.d1Browser,
      isCurrent: true,
      lastSeenLabel: strings.mock.devices.d1LastSeen,
      createdAt: '2026-12-01',
      idleExpiresLabel: strings.mock.devices.d1Expiry,
      absoluteExpiresLabel: '2027-03-01',
    },
    {
      id: 'sess_02',
      label: strings.mock.devices.d2Label,
      deviceType: 'mobile',
      browserSummary: strings.mock.devices.d2Browser,
      isCurrent: false,
      lastSeenLabel: strings.mock.devices.d2LastSeen,
      createdAt: '2026-11-28',
      idleExpiresLabel: strings.mock.devices.d2Expiry,
      absoluteExpiresLabel: '2027-02-26',
    },
    {
      id: 'sess_03',
      label: strings.mock.devices.d3Label,
      deviceType: 'tablet',
      browserSummary: strings.mock.devices.d3Browser,
      isCurrent: false,
      lastSeenLabel: strings.mock.devices.d3LastSeen,
      createdAt: '2026-11-19',
      idleExpiresLabel: strings.mock.devices.d3Expiry,
      absoluteExpiresLabel: '2027-02-17',
    },
    {
      id: 'sess_04',
      label: strings.mock.devices.d4Label,
      deviceType: 'laptop',
      browserSummary: strings.mock.devices.d4Browser,
      isCurrent: false,
      lastSeenLabel: strings.mock.devices.d4LastSeen,
      createdAt: '2026-11-05',
      idleExpiresLabel: strings.mock.devices.d4Expiry,
      absoluteExpiresLabel: '2027-02-03',
    },
  ];
}

export function createInitialPasskeys(): PasskeyItem[] {
  return [
    {
      id: 'pk_01',
      label: strings.mock.passkeys.p1Label,
      createdAt: '2026-09-10',
      lastUsedLabel: strings.mock.passkeys.p1LastUsed,
      synced: false,
    },
    {
      id: 'pk_02',
      label: strings.mock.passkeys.p2Label,
      createdAt: '2026-10-18',
      lastUsedLabel: strings.mock.passkeys.p2LastUsed,
      synced: true,
    },
  ];
}

export function createInitialSubscriptions(): CalendarSubscription[] {
  return [
    {
      id: 'sub_personal',
      name: strings.mock.subscriptions.s1Name,
      color: SUBSCRIPTION_COLORS[0],
      maskedUrl: strings.mock.subscriptions.s1Url,
      status: 'ok',
      lastSyncedLabel: strings.mock.subscriptions.s1LastSynced,
      eventCount: 7,
    },
    {
      id: 'sub_work',
      name: strings.mock.subscriptions.s2Name,
      color: SUBSCRIPTION_COLORS[1],
      maskedUrl: strings.mock.subscriptions.s2Url,
      status: 'ok',
      lastSyncedLabel: strings.mock.subscriptions.s2LastSynced,
      eventCount: 4,
    },
    {
      id: 'sub_club',
      name: strings.mock.subscriptions.s3Name,
      color: SUBSCRIPTION_COLORS[2],
      maskedUrl: strings.mock.subscriptions.s3Url,
      status: 'error',
      lastSyncedLabel: strings.mock.subscriptions.s3LastSynced,
      eventCount: 2,
      errorCode: 'SYNC_TIMEOUT',
      errorDetailKey: 'timeout',
    },
  ];
}

export function createInitialEvents(): ImportedEvent[] {
  return [
    {
      id: 'evt_01',
      subscriptionId: 'sub_club',
      title: strings.mock.events.e1Title,
      date: '2026-12-13',
      startTime: '14:00',
      endTime: '16:00',
      allDay: false,
      location: strings.mock.events.e1Location,
      description: strings.mock.events.e1Desc,
      recurringLabel: strings.mock.events.e1Recurring,
    },
    {
      id: 'evt_11',
      subscriptionId: 'sub_personal',
      title: strings.mock.events.e11Title,
      date: '2026-12-13',
      startTime: '10:00',
      endTime: '11:30',
      allDay: false,
      location: strings.mock.events.e11Location,
      description: strings.mock.events.e11Desc,
    },
    {
      id: 'evt_10',
      subscriptionId: 'sub_personal',
      title: strings.mock.events.e10Title,
      date: '2026-12-13',
      allDay: true,
      description: strings.mock.events.e10Desc,
    },
    {
      id: 'evt_03',
      subscriptionId: 'sub_work',
      title: strings.mock.events.e3Title,
      date: '2026-12-14',
      startTime: '10:00',
      endTime: '11:00',
      allDay: false,
      location: strings.mock.events.e3Location,
      description: strings.mock.events.e3Desc,
      recurringLabel: strings.mock.events.e3Recurring,
    },
    {
      id: 'evt_04',
      subscriptionId: 'sub_work',
      title: strings.mock.events.e4Title,
      date: '2026-12-15',
      startTime: '15:00',
      endTime: '16:30',
      allDay: false,
      location: strings.mock.events.e4Location,
      description: strings.mock.events.e4Desc,
    },
    {
      id: 'evt_02',
      subscriptionId: 'sub_personal',
      title: strings.mock.events.e2Title,
      date: '2026-12-16',
      startTime: '18:30',
      endTime: '19:30',
      allDay: false,
      location: strings.mock.events.e2Location,
      description: strings.mock.events.e2Desc,
    },
    {
      id: 'evt_05',
      subscriptionId: 'sub_personal',
      title: strings.mock.events.e5Title,
      date: '2026-12-17',
      startTime: '19:00',
      endTime: '20:00',
      allDay: false,
      location: strings.mock.events.e5Location,
      description: strings.mock.events.e5Desc,
    },
    {
      id: 'evt_08',
      subscriptionId: 'sub_work',
      title: strings.mock.events.e8Title,
      date: '2026-12-18',
      startTime: '11:00',
      endTime: '12:00',
      allDay: false,
      location: strings.mock.events.e8Location,
      description: strings.mock.events.e8Desc,
    },
    {
      id: 'evt_09',
      subscriptionId: 'sub_personal',
      title: strings.mock.events.e9Title,
      date: '2026-12-19',
      startTime: '08:30',
      endTime: '12:00',
      allDay: false,
      location: strings.mock.events.e9Location,
      description: strings.mock.events.e9Desc,
    },
    {
      id: 'evt_06',
      subscriptionId: 'sub_personal',
      title: strings.mock.events.e6Title,
      date: '2026-12-08',
      allDay: true,
      description: strings.mock.events.e6Desc,
    },
    {
      id: 'evt_07',
      subscriptionId: 'sub_personal',
      title: strings.mock.events.e7Title,
      date: '2026-12-10',
      startTime: '14:30',
      endTime: '16:30',
      allDay: false,
      location: strings.mock.events.e7Location,
      description: strings.mock.events.e7Desc,
    },
    {
      id: 'evt_12',
      subscriptionId: 'sub_club',
      title: strings.mock.events.e1Title,
      date: '2026-12-20',
      startTime: '14:00',
      endTime: '16:00',
      allDay: false,
      location: strings.mock.events.e1Location,
      description: strings.mock.events.e1Desc,
      recurringLabel: strings.mock.events.e1Recurring,
    },
    {
      id: 'evt_13',
      subscriptionId: 'sub_work',
      title: strings.mock.events.e3Title,
      date: '2026-12-21',
      startTime: '10:00',
      endTime: '11:00',
      allDay: false,
      location: strings.mock.events.e3Location,
      description: strings.mock.events.e3Desc,
      recurringLabel: strings.mock.events.e3Recurring,
    },
    {
      id: 'evt_14',
      subscriptionId: 'sub_personal',
      title: strings.mock.events.e12Title,
      date: '2026-12-22',
      startTime: '18:30',
      endTime: '20:30',
      allDay: false,
      location: strings.mock.events.e12Location,
      description: strings.mock.events.e12Desc,
    },
  ];
}

export function createInitialExpenses(): ExpenseItem[] {
  return [
    {
      id: 'exp_01',
      date: '2026-12-13',
      amount: 145,
      category: 'food',
      paymentMethod: 'mobilePay',
      note: strings.mock.expenses.x1Note,
    },
    {
      id: 'exp_11',
      date: '2026-12-13',
      amount: 280,
      category: 'food',
      paymentMethod: 'card',
      note: strings.mock.expenses.x11Note,
    },
    {
      id: 'exp_02',
      date: '2026-12-12',
      amount: 300,
      category: 'transport',
      paymentMethod: 'mobilePay',
      note: strings.mock.expenses.x2Note,
    },
    {
      id: 'exp_03',
      date: '2026-12-11',
      amount: 120,
      category: 'food',
      paymentMethod: 'cash',
      note: strings.mock.expenses.x3Note,
    },
    {
      id: 'exp_04',
      date: '2026-12-10',
      amount: 540,
      category: 'daily',
      paymentMethod: 'card',
      note: strings.mock.expenses.x4Note,
    },
    {
      id: 'exp_05',
      date: '2026-12-09',
      amount: 200,
      category: 'medical',
      paymentMethod: 'cash',
      note: strings.mock.expenses.x5Note,
    },
    {
      id: 'exp_06',
      date: '2026-12-08',
      amount: 420,
      category: 'leisure',
      paymentMethod: 'card',
      note: strings.mock.expenses.x6Note,
    },
    {
      id: 'exp_07',
      date: '2026-12-06',
      amount: 165,
      category: 'food',
      paymentMethod: 'cash',
      note: strings.mock.expenses.x7Note,
    },
    {
      id: 'exp_08',
      date: '2026-12-05',
      amount: 700,
      category: 'transport',
      paymentMethod: 'card',
      note: strings.mock.expenses.x8Note,
    },
    {
      id: 'exp_09',
      date: '2026-12-03',
      amount: 450,
      category: 'food',
      paymentMethod: 'mobilePay',
      note: strings.mock.expenses.x9Note,
    },
    {
      id: 'exp_10',
      date: '2026-12-01',
      amount: 230,
      category: 'other',
      paymentMethod: 'mobilePay',
      note: strings.mock.expenses.x10Note,
    },
  ];
}

export function createInitialCycleRecords(): CycleRecord[] {
  return [
    {
      id: 'cyc_03',
      startDate: '2026-11-27',
      endDate: '2026-12-01',
      flow: 'medium',
      symptoms: ['fatigue'],
      note: strings.mock.cycles.c1Note,
    },
    {
      id: 'cyc_02',
      startDate: '2026-10-29',
      endDate: '2026-11-02',
      flow: 'heavy',
      symptoms: ['fatigue', 'cramps'],
      note: strings.mock.cycles.c2Note,
    },
    {
      id: 'cyc_01',
      startDate: '2026-09-30',
      endDate: '2026-10-04',
      flow: 'light',
      symptoms: ['mood'],
      note: strings.mock.cycles.c3Note,
    },
  ];
}

export function createInitialInvites(): AdminInvite[] {
  return [
    {
      id: 'inv_01',
      codeMasked: strings.mock.invites.i1Code,
      createdAt: '2026-12-12',
      expiresAt: '2026-12-15',
      status: 'unused',
    },
    {
      id: 'inv_02',
      codeMasked: strings.mock.invites.i2Code,
      createdAt: '2026-11-20',
      expiresAt: '2026-11-23',
      status: 'used',
      usedByLabel: strings.mock.invites.i2UsedBy,
    },
    {
      id: 'inv_03',
      codeMasked: strings.mock.invites.i3Code,
      createdAt: '2026-10-01',
      expiresAt: '2026-10-04',
      status: 'expired',
    },
  ];
}
