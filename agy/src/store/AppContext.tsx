import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  createInitialCycleRecords,
  createInitialDevices,
  createInitialEvents,
  createInitialExpenses,
  createInitialInvites,
  createInitialPasskeys,
  createInitialSubscriptions,
  createInitialUser,
  DEMO_TODAY,
} from '../data/mockData';
import { formatMessage, strings } from '../i18n';
import type {
  AdminInvite,
  CalendarSubscription,
  CycleRecord,
  ExpenseItem,
  ImportedEvent,
  PasskeyItem,
  RoutePath,
  SessionDevice,
  ToastMessage,
  UserProfile,
} from '../types/models';
import { parseHashRoute } from '../utils/helpers';

interface AppContextValue {
  route: RoutePath;
  navigate: (to: RoutePath) => void;
  user: UserProfile;
  isAuthenticated: boolean;
  loginNotice: 'none' | 'loggedOut' | 'accountDeleted';
  selectedDate: string;
  setSelectedDate: (dateStr: string) => void;
  devices: SessionDevice[];
  passkeys: PasskeyItem[];
  subscriptions: CalendarSubscription[];
  events: ImportedEvent[];
  expenses: ExpenseItem[];
  cycleRecords: CycleRecord[];
  invites: AdminInvite[];
  discreetMode: boolean;
  privacyCurtain: boolean;
  cycleReauthGuard: boolean;
  showExpenseLayer: boolean;
  showCycleLayer: boolean;
  hiddenSubscriptionIds: string[];
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  pushToast: (tone: ToastMessage['tone'], text: string) => void;
  loginSuccess: () => void;
  logoutCurrent: () => void;
  resetDemoData: () => void;
  renameDevice: (id: string, nextLabel: string) => void;
  revokeDevice: (id: string) => void;
  revokeOtherDevices: () => void;
  revokeAllDevices: () => void;
  addPasskey: () => void;
  removePasskey: (id: string) => void;
  addSubscription: (name: string, maskedUrl: string, color: string) => void;
  syncSubscription: (id: string) => void;
  deleteSubscription: (id: string) => void;
  addExpense: (item: Omit<ExpenseItem, 'id'>) => void;
  updateExpense: (item: ExpenseItem) => void;
  deleteExpense: (id: string) => void;
  addCycleRecord: (item: Omit<CycleRecord, 'id'>) => void;
  updateCycleRecord: (item: CycleRecord) => void;
  deleteCycleRecord: (id: string) => void;
  setDiscreetMode: (val: boolean) => void;
  setPrivacyCurtain: (val: boolean) => void;
  setCycleReauthGuard: (val: boolean) => void;
  setShowExpenseLayer: (val: boolean) => void;
  setShowCycleLayer: (val: boolean) => void;
  toggleSubscriptionVisibility: (id: string) => void;
  createInvite: (expiryHours: number) => { invite: AdminInvite; oneTimeUrl: string };
  revokeInvite: (id: string) => void;
  exportUserData: (format: 'json' | 'csv', includeUrls: boolean) => void;
  changePasswordMock: () => void;
  deleteAccountMock: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

let idCounter = 100;
function nextId(prefix: string): string {
  idCounter += 1;
  return `${prefix}_${idCounter}`;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<RoutePath>(() =>
    parseHashRoute(window.location.hash),
  );
  const [user, setUser] = useState<UserProfile>(createInitialUser);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(true);
  const [loginNotice, setLoginNotice] = useState<'none' | 'loggedOut' | 'accountDeleted'>('none');
  const [selectedDate, setSelectedDate] = useState<string>(DEMO_TODAY);
  const [devices, setDevices] = useState<SessionDevice[]>(createInitialDevices);
  const [passkeys, setPasskeys] = useState<PasskeyItem[]>(createInitialPasskeys);
  const [subscriptions, setSubscriptions] = useState<CalendarSubscription[]>(
    createInitialSubscriptions,
  );
  const [events, setEvents] = useState<ImportedEvent[]>(createInitialEvents);
  const [expenses, setExpenses] = useState<ExpenseItem[]>(createInitialExpenses);
  const [cycleRecords, setCycleRecords] = useState<CycleRecord[]>(createInitialCycleRecords);
  const [invites, setInvites] = useState<AdminInvite[]>(createInitialInvites);
  const [discreetMode, setDiscreetMode] = useState<boolean>(false);
  const [privacyCurtain, setPrivacyCurtain] = useState<boolean>(false);
  const [cycleReauthGuard, setCycleReauthGuard] = useState<boolean>(false);
  const [showExpenseLayer, setShowExpenseLayer] = useState<boolean>(true);
  const [showCycleLayer, setShowCycleLayer] = useState<boolean>(true);
  const [hiddenSubscriptionIds, setHiddenSubscriptionIds] = useState<string[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    if (!window.location.hash) {
      window.location.hash = '#/calendar/month';
    }
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((to: RoutePath) => {
    const targetHash = `#${to}`;
    if (window.location.hash !== targetHash) {
      window.location.hash = targetHash;
    }
    setRoute(to);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((tone: ToastMessage['tone'], text: string) => {
    const id = nextId('toast');
    setToasts((prev) => [...prev.slice(-2), { id, tone, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const loginSuccess = useCallback(() => {
    setIsAuthenticated(true);
    setLoginNotice('none');
    navigate('/calendar/month');
  }, [navigate]);

  const logoutCurrent = useCallback(() => {
    setIsAuthenticated(false);
    setLoginNotice('loggedOut');
    navigate('/login');
  }, [navigate]);

  const resetDemoData = useCallback(() => {
    setUser(createInitialUser());
    setDevices(createInitialDevices());
    setPasskeys(createInitialPasskeys());
    setSubscriptions(createInitialSubscriptions());
    setEvents(createInitialEvents());
    setExpenses(createInitialExpenses());
    setCycleRecords(createInitialCycleRecords());
    setInvites(createInitialInvites());
    setHiddenSubscriptionIds([]);
    setDiscreetMode(false);
    setPrivacyCurtain(false);
    setCycleReauthGuard(false);
    setSelectedDate(DEMO_TODAY);
    setIsAuthenticated(true);
    setLoginNotice('none');
    navigate('/calendar/month');
  }, [navigate]);

  const renameDevice = useCallback(
    (id: string, nextLabel: string) => {
      const trimmed = nextLabel.trim();
      if (!trimmed) return;
      setDevices((prev) => prev.map((d) => (d.id === id ? { ...d, label: trimmed } : d)));
      pushToast('success', strings.devices.toastRenamed);
    },
    [pushToast],
  );

  const revokeDevice = useCallback(
    (id: string) => {
      const target = devices.find((d) => d.id === id);
      setDevices((prev) => prev.filter((d) => d.id !== id));
      if (target) {
        pushToast(
          'info',
          formatMessage(strings.devices.toastRevokedOne, { name: target.label }),
        );
      }
    },
    [devices, pushToast],
  );

  const revokeOtherDevices = useCallback(() => {
    const othersCount = devices.filter((d) => !d.isCurrent).length;
    setDevices((prev) => prev.filter((d) => d.isCurrent));
    pushToast(
      'info',
      formatMessage(strings.devices.toastRevokedOthers, { count: othersCount }),
    );
  }, [devices, pushToast]);

  const revokeAllDevices = useCallback(() => {
    setDevices([]);
    setIsAuthenticated(false);
    setLoginNotice('loggedOut');
    navigate('/login');
  }, [navigate]);

  const addPasskey = useCallback(() => {
    const num = passkeys.length + 1;
    const item: PasskeyItem = {
      id: nextId('pk'),
      label: formatMessage(strings.mock.passkeys.newPasskeyLabel, { num }),
      createdAt: DEMO_TODAY,
      lastUsedLabel: strings.mock.passkeys.justNow,
      synced: true,
    };
    setPasskeys((prev) => [item, ...prev]);
    pushToast('success', strings.devices.toastPasskeyAdded);
  }, [passkeys.length, pushToast]);

  const removePasskey = useCallback(
    (id: string) => {
      const target = passkeys.find((p) => p.id === id);
      setPasskeys((prev) => prev.filter((p) => p.id !== id));
      if (target) {
        pushToast(
          'info',
          formatMessage(strings.devices.toastPasskeyRemoved, { name: target.label }),
        );
      }
    },
    [passkeys, pushToast],
  );

  const addSubscription = useCallback(
    (name: string, maskedUrl: string, color: string) => {
      const subId = nextId('sub');
      const newSub: CalendarSubscription = {
        id: subId,
        name,
        color,
        maskedUrl,
        status: 'ok',
        lastSyncedLabel: strings.mock.subscriptions.justSynced,
        eventCount: 1,
      };
      setSubscriptions((prev) => [newSub, ...prev]);
      setEvents((prev) => [
        ...prev,
        {
          id: nextId('evt'),
          subscriptionId: subId,
          title: `${name} — ${strings.mock.events.e7Title}`,
          date: '2026-12-16',
          startTime: '11:00',
          endTime: '12:00',
          allDay: false,
          description: strings.mock.events.e7Desc,
        },
      ]);
      pushToast('success', formatMessage(strings.subscriptions.toastAdded, { name }));
    },
    [pushToast],
  );

  const syncSubscription = useCallback(
    (id: string) => {
      const target = subscriptions.find((s) => s.id === id);
      setSubscriptions((prev) =>
        prev.map((s) => (s.id === id ? { ...s, status: 'syncing' } : s)),
      );
      window.setTimeout(() => {
        setSubscriptions((prev) =>
          prev.map((s) =>
            s.id === id
              ? {
                  ...s,
                  status: 'ok',
                  errorCode: undefined,
                  errorDetailKey: undefined,
                  lastSyncedLabel: strings.mock.subscriptions.justSynced,
                }
              : s,
          ),
        );
        if (target) {
          pushToast(
            'success',
            formatMessage(strings.subscriptions.toastSynced, { name: target.name }),
          );
        }
      }, 450);
    },
    [subscriptions, pushToast],
  );

  const deleteSubscription = useCallback(
    (id: string) => {
      const target = subscriptions.find((s) => s.id === id);
      setSubscriptions((prev) => prev.filter((s) => s.id !== id));
      setEvents((prev) => prev.filter((e) => e.subscriptionId !== id));
      setHiddenSubscriptionIds((prev) => prev.filter((hid) => hid !== id));
      if (target) {
        pushToast(
          'info',
          formatMessage(strings.subscriptions.toastDeleted, { name: target.name }),
        );
      }
    },
    [subscriptions, pushToast],
  );

  const addExpense = useCallback(
    (item: Omit<ExpenseItem, 'id'>) => {
      setExpenses((prev) => [{ ...item, id: nextId('exp') }, ...prev]);
      pushToast('success', strings.expenses.toastAdded);
    },
    [pushToast],
  );

  const updateExpense = useCallback(
    (item: ExpenseItem) => {
      setExpenses((prev) => prev.map((e) => (e.id === item.id ? item : e)));
      pushToast('success', strings.expenses.toastUpdated);
    },
    [pushToast],
  );

  const deleteExpense = useCallback(
    (id: string) => {
      setExpenses((prev) => prev.filter((e) => e.id !== id));
      pushToast('info', strings.expenses.toastDeleted);
    },
    [pushToast],
  );

  const addCycleRecord = useCallback(
    (item: Omit<CycleRecord, 'id'>) => {
      setCycleRecords((prev) => [{ ...item, id: nextId('cyc') }, ...prev]);
      pushToast('success', strings.cycle.toastAdded);
    },
    [pushToast],
  );

  const updateCycleRecord = useCallback(
    (item: CycleRecord) => {
      setCycleRecords((prev) => prev.map((c) => (c.id === item.id ? item : c)));
      pushToast('success', strings.cycle.toastUpdated);
    },
    [pushToast],
  );

  const deleteCycleRecord = useCallback(
    (id: string) => {
      setCycleRecords((prev) => prev.filter((c) => c.id !== id));
      pushToast('info', strings.cycle.toastDeleted);
    },
    [pushToast],
  );

  const toggleSubscriptionVisibility = useCallback((id: string) => {
    setHiddenSubscriptionIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }, []);

  const createInvite = useCallback(
    (expiryHours: number) => {
      const suffix = Math.random().toString(16).slice(2, 6);
      const expiresDate = expiryHours <= 24 ? '2026-12-14' : expiryHours <= 72 ? '2026-12-16' : '2026-12-20';
      const invite: AdminInvite = {
        id: nextId('inv'),
        codeMasked: `inv_••••••••${suffix}`,
        createdAt: DEMO_TODAY,
        expiresAt: expiresDate,
        status: 'unused',
      };
      setInvites((prev) => [invite, ...prev]);
      pushToast('success', strings.settings.toastInviteCreated);
      return {
        invite,
        oneTimeUrl: 'https://calendar.example.com/#/invite/EXAMPLE-NOT-A-REAL-TOKEN',
      };
    },
    [pushToast],
  );

  const revokeInvite = useCallback(
    (id: string) => {
      setInvites((prev) => prev.filter((i) => i.id !== id));
      pushToast('info', strings.settings.toastInviteRevoked);
    },
    [pushToast],
  );

  const exportUserData = useCallback(
    (format: 'json' | 'csv', includeUrls: boolean) => {
      const payload = {
        exportedAt: `${DEMO_TODAY}T06:12:00+08:00`,
        note: strings.app.prototypeNotice,
        user: {
          username: user.username,
          displayName: user.displayName,
          role: user.role,
        },
        subscriptions: subscriptions.map((s) => ({
          id: s.id,
          name: s.name,
          status: s.status,
          url: includeUrls ? s.maskedUrl : undefined,
        })),
        events,
        expenses,
        cycleRecords,
      };

      const content =
        format === 'json'
          ? JSON.stringify(payload, null, 2)
          : [
              'type,date,title_or_category,amount_or_duration,note',
              ...expenses.map(
                (e) => `expense,${e.date},${e.category},${e.amount},"${e.note.replace(/"/g, '""')}"`,
              ),
              ...cycleRecords.map(
                (c) => `cycle,${c.startDate}..${c.endDate},${c.flow},,"${c.note.replace(/"/g, '""')}"`,
              ),
            ].join('\n');

      const blob = new Blob([content], {
        type: format === 'json' ? 'application/json;charset=utf-8' : 'text/csv;charset=utf-8',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `calendar-demo-export.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);

      pushToast(
        'success',
        formatMessage(strings.settings.toastExportDone, {
          format: format.toUpperCase(),
        }),
      );
    },
    [cycleRecords, events, expenses, pushToast, subscriptions, user],
  );

  const changePasswordMock = useCallback(() => {
    setDevices((prev) => prev.filter((d) => d.isCurrent));
    pushToast('success', strings.settings.toastPasswordChanged);
  }, [pushToast]);

  const deleteAccountMock = useCallback(() => {
    setDevices([]);
    setSubscriptions([]);
    setEvents([]);
    setExpenses([]);
    setCycleRecords([]);
    setPasskeys([]);
    setIsAuthenticated(false);
    setLoginNotice('accountDeleted');
    navigate('/login');
  }, [navigate]);

  return (
    <AppContext.Provider
      value={{
        route,
        navigate,
        user,
        isAuthenticated,
        loginNotice,
        selectedDate,
        setSelectedDate,
        devices,
        passkeys,
        subscriptions,
        events,
        expenses,
        cycleRecords,
        invites,
        discreetMode,
        privacyCurtain,
        cycleReauthGuard,
        showExpenseLayer,
        showCycleLayer,
        hiddenSubscriptionIds,
        toasts,
        dismissToast,
        pushToast,
        loginSuccess,
        logoutCurrent,
        resetDemoData,
        renameDevice,
        revokeDevice,
        revokeOtherDevices,
        revokeAllDevices,
        addPasskey,
        removePasskey,
        addSubscription,
        syncSubscription,
        deleteSubscription,
        addExpense,
        updateExpense,
        deleteExpense,
        addCycleRecord,
        updateCycleRecord,
        deleteCycleRecord,
        setDiscreetMode,
        setPrivacyCurtain,
        setCycleReauthGuard,
        setShowExpenseLayer,
        setShowCycleLayer,
        toggleSubscriptionVisibility,
        createInvite,
        revokeInvite,
        exportUserData,
        changePasswordMock,
        deleteAccountMock,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
