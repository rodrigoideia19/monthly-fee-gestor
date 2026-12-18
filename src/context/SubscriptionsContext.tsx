import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { getTranslations, type Translations } from '../i18n/translations';
import {
  generateDebtId,
  loadDebts,
  saveDebts,
} from '../services/debtStorage';
import {
  configureNotificationHandler,
  requestNotificationPermissions,
  syncPaymentNotifications,
} from '../services/notifications';
import {
  createSampleSubscriptions,
  DEFAULT_SETTINGS,
  generateId,
  loadSettings,
  loadSubscriptions,
  saveSettings,
  saveSubscriptions,
} from '../services/storage';
import { getThemeColors, type ThemeColors } from '../theme/colors';
import type { DebtInput, DebtItem } from '../types/debt';
import type {
  AppSettings,
  Subscription,
  SubscriptionInput,
} from '../types/subscription';
import { createBackupJson, parseBackupJson } from '../utils/backup';
import { calculateTotals, type SubscriptionTotals } from '../utils/currency';
import {
  getCurrentPeriodKey,
  isDueWithinDays,
  sortByNextPaymentDate,
} from '../utils/dates';
import {
  applyInstallmentPayment,
  applyPartialPayment,
  calculateDebtTotals,
  type DebtTotals,
  sortPendingDebts,
} from '../utils/debts';

interface SubscriptionsContextValue {
  subscriptions: Subscription[];
  sortedSubscriptions: Subscription[];
  /** Subscrições não pagas que vencem nos próximos 7 dias */
  dueSoonSubscriptions: Subscription[];
  totals: SubscriptionTotals;

  /** Dívidas & Prestações (Klarna, pessoas, etc.) */
  debts: DebtItem[];
  pendingDebts: DebtItem[];
  settledDebts: DebtItem[];
  debtTotals: DebtTotals;

  settings: AppSettings;
  colors: ThemeColors;
  isDark: boolean;
  t: Translations;
  scheduledCount: number;
  isLoading: boolean;

  addSubscription: (input: SubscriptionInput) => Promise<void>;
  updateSubscription: (id: string, input: SubscriptionInput) => Promise<void>;
  deleteSubscription: (id: string) => Promise<void>;
  togglePaidCurrentPeriod: (id: string) => Promise<void>;

  addDebt: (input: DebtInput) => Promise<void>;
  updateDebt: (id: string, input: DebtInput) => Promise<void>;
  deleteDebt: (id: string) => Promise<void>;
  payNextInstallment: (id: string) => Promise<void>;
  payPartialDebt: (id: string, amount: number) => Promise<void>;
  toggleSettleDebt: (id: string) => Promise<void>;

  updateSettings: (partial: Partial<AppSettings>) => Promise<boolean>;
  rescheduleNotifications: () => Promise<number>;
  exportBackupString: () => string;
  importBackupString: (rawJson: string) => Promise<number>;
  loadSampleData: () => Promise<void>;
  clearAllData: () => Promise<void>;
}

const SubscriptionsContext = createContext<
  SubscriptionsContextValue | undefined
>(undefined);

export const SubscriptionsProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [debts, setDebts] = useState<DebtItem[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [scheduledCount, setScheduledCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    configureNotificationHandler();

    let mounted = true;
    (async () => {
      const [loadedSubs, loadedSettings, loadedDebts] = await Promise.all([
        loadSubscriptions(),
        loadSettings(),
        loadDebts(),
      ]);

      if (!mounted) {
        return;
      }

      setSubscriptions(loadedSubs);
      setSettings(loadedSettings);
      setDebts(loadedDebts);
      setIsLoading(false);

      if (loadedSettings.notificationsEnabled && loadedSubs.length > 0) {
        const count = await syncPaymentNotifications(loadedSubs, loadedSettings);
        if (mounted) {
          setScheduledCount(count);
        }
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const persistAndSync = useCallback(
    async (
      nextSubs: Subscription[],
      nextSettings: AppSettings,
      syncNotifications: boolean = true,
    ) => {
      setSubscriptions(nextSubs);
      setSettings(nextSettings);
      await Promise.all([
        saveSubscriptions(nextSubs),
        saveSettings(nextSettings),
      ]);
      if (syncNotifications) {
        const count = await syncPaymentNotifications(nextSubs, nextSettings);
        setScheduledCount(count);
      }
    },
    [],
  );

  const persistDebts = useCallback(async (nextDebts: DebtItem[]) => {
    setDebts(nextDebts);
    await saveDebts(nextDebts);
  }, []);

  const addSubscription = useCallback(
    async (input: SubscriptionInput) => {
      const nowIso = new Date().toISOString();
      const created: Subscription = {
        ...input,
        id: generateId(),
        paidPeriods: [],
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      const nextSubs = [...subscriptions, created];
      await persistAndSync(nextSubs, settings, true);
    },
    [subscriptions, settings, persistAndSync],
  );

  const updateSubscription = useCallback(
    async (id: string, input: SubscriptionInput) => {
      const nowIso = new Date().toISOString();
      const nextSubs = subscriptions.map((sub) =>
        sub.id === id
          ? {
              ...sub,
              ...input,
              updatedAt: nowIso,
            }
          : sub,
      );
      await persistAndSync(nextSubs, settings, true);
    },
    [subscriptions, settings, persistAndSync],
  );

  const deleteSubscription = useCallback(
    async (id: string) => {
      const nextSubs = subscriptions.filter((sub) => sub.id !== id);
      await persistAndSync(nextSubs, settings, true);
    },
    [subscriptions, settings, persistAndSync],
  );

  const togglePaidCurrentPeriod = useCallback(
    async (id: string) => {
      const now = new Date();
      const nowIso = now.toISOString();
      const nextSubs = subscriptions.map((sub) => {
        if (sub.id !== id) {
          return sub;
        }
        const periodKey = getCurrentPeriodKey(sub.billingCycle, now);
        const alreadyPaid = sub.paidPeriods.includes(periodKey);
        const paidPeriods = alreadyPaid
          ? sub.paidPeriods.filter((key) => key !== periodKey)
          : [...sub.paidPeriods, periodKey];

        return {
          ...sub,
          paidPeriods,
          updatedAt: nowIso,
        };
      });
      await persistAndSync(nextSubs, settings, true);
    },
    [subscriptions, settings, persistAndSync],
  );

  // ==========================================
  // Ações de Dívidas & Prestações
  // ==========================================
  const addDebt = useCallback(
    async (input: DebtInput) => {
      const nowIso = new Date().toISOString();
      const isSettled = input.paidAmount >= input.totalAmount - 0.005;
      const created: DebtItem = {
        ...input,
        id: generateDebtId(),
        settled: isSettled,
        settledAt: isSettled ? nowIso : undefined,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      await persistDebts([created, ...debts]);
    },
    [debts, persistDebts],
  );

  const updateDebt = useCallback(
    async (id: string, input: DebtInput) => {
      const nowIso = new Date().toISOString();
      const isSettled = input.paidAmount >= input.totalAmount - 0.005;
      const nextDebts = debts.map((item) =>
        item.id === id
          ? {
              ...item,
              ...input,
              settled: isSettled,
              settledAt: isSettled ? item.settledAt ?? nowIso : undefined,
              updatedAt: nowIso,
            }
          : item,
      );
      await persistDebts(nextDebts);
    },
    [debts, persistDebts],
  );

  const deleteDebt = useCallback(
    async (id: string) => {
      await persistDebts(debts.filter((item) => item.id !== id));
    },
    [debts, persistDebts],
  );

  const payNextInstallment = useCallback(
    async (id: string) => {
      const nowIso = new Date().toISOString();
      const nextDebts = debts.map((item) =>
        item.id === id ? applyInstallmentPayment(item, nowIso) : item,
      );
      await persistDebts(nextDebts);
    },
    [debts, persistDebts],
  );

  const payPartialDebt = useCallback(
    async (id: string, amount: number) => {
      const nowIso = new Date().toISOString();
      const nextDebts = debts.map((item) =>
        item.id === id ? applyPartialPayment(item, amount, nowIso) : item,
      );
      await persistDebts(nextDebts);
    },
    [debts, persistDebts],
  );

  const toggleSettleDebt = useCallback(
    async (id: string) => {
      const nowIso = new Date().toISOString();
      const nextDebts = debts.map((item) => {
        if (item.id !== id) {
          return item;
        }
        if (item.settled) {
          // Desfazer liquidação -> regressa 1 prestação ou volta para por pagar
          if (item.type === 'installment' && item.totalInstallments) {
            const revertedPaidInst = Math.max(0, item.totalInstallments - 1);
            const perInst = item.totalAmount / item.totalInstallments;
            return {
              ...item,
              settled: false,
              settledAt: undefined,
              paidInstallments: revertedPaidInst,
              paidAmount: Math.round(perInst * revertedPaidInst * 100) / 100,
              updatedAt: nowIso,
            };
          }
          return {
            ...item,
            settled: false,
            settledAt: undefined,
            paidAmount: 0,
            updatedAt: nowIso,
          };
        }

        return {
          ...item,
          settled: true,
          settledAt: nowIso,
          paidAmount: item.totalAmount,
          paidInstallments:
            item.type === 'installment' && item.totalInstallments
              ? item.totalInstallments
              : item.paidInstallments,
          updatedAt: nowIso,
        };
      });
      await persistDebts(nextDebts);
    },
    [debts, persistDebts],
  );

  const updateSettings = useCallback(
    async (partial: Partial<AppSettings>): Promise<boolean> => {
      const nextSettings: AppSettings = {
        ...settings,
        ...partial,
      };

      const onlyThemeChanged =
        Object.keys(partial).length === 1 && partial.themeMode !== undefined;

      if (partial.notificationsEnabled === true) {
        const granted = await requestNotificationPermissions();
        if (!granted) {
          const fallback: AppSettings = {
            ...nextSettings,
            notificationsEnabled: false,
          };
          await persistAndSync(subscriptions, fallback, true);
          return false;
        }
      }

      await persistAndSync(subscriptions, nextSettings, !onlyThemeChanged);
      return true;
    },
    [settings, subscriptions, persistAndSync],
  );

  const rescheduleNotifications = useCallback(async (): Promise<number> => {
    const count = await syncPaymentNotifications(subscriptions, settings);
    setScheduledCount(count);
    return count;
  }, [subscriptions, settings]);

  const exportBackupString = useCallback((): string => {
    return createBackupJson(subscriptions, settings, debts);
  }, [subscriptions, settings, debts]);

  const importBackupString = useCallback(
    async (rawJson: string): Promise<number> => {
      const parsed = parseBackupJson(rawJson);
      const nextSettings: AppSettings = {
        ...settings,
        ...(parsed.settings ?? {}),
      };
      await persistAndSync(parsed.subscriptions, nextSettings, true);
      if (parsed.debts) {
        await persistDebts(parsed.debts);
      }
      return parsed.subscriptions.length;
    },
    [settings, persistAndSync, persistDebts],
  );

  const loadSampleData = useCallback(async () => {
    const samples = createSampleSubscriptions();
    await persistAndSync(samples, settings, true);
  }, [settings, persistAndSync]);

  const clearAllData = useCallback(async () => {
    await persistAndSync([], settings, true);
    await persistDebts([]);
  }, [settings, persistAndSync, persistDebts]);

  const sortedSubscriptions = useMemo(
    () => sortByNextPaymentDate(subscriptions),
    [subscriptions],
  );

  const dueSoonSubscriptions = useMemo(
    () => sortedSubscriptions.filter((sub) => isDueWithinDays(sub, 7)),
    [sortedSubscriptions],
  );

  const totals = useMemo(
    () => calculateTotals(subscriptions),
    [subscriptions],
  );

  const { pendingDebts, settledDebts } = useMemo(() => {
    const pending: DebtItem[] = [];
    const settled: DebtItem[] = [];
    for (const d of debts) {
      if (d.settled) {
        settled.push(d);
      } else {
        pending.push(d);
      }
    }
    settled.sort((a, b) =>
      (b.settledAt ?? b.updatedAt).localeCompare(a.settledAt ?? a.updatedAt),
    );
    return {
      pendingDebts: sortPendingDebts(pending),
      settledDebts: settled,
    };
  }, [debts]);

  const debtTotals = useMemo(() => calculateDebtTotals(debts), [debts]);

  const colors = useMemo(
    () => getThemeColors(settings.themeMode),
    [settings.themeMode],
  );
  const isDark = settings.themeMode === 'dark';
  const t = useMemo(() => getTranslations(settings.language), [settings.language]);

  const value = useMemo<SubscriptionsContextValue>(
    () => ({
      subscriptions,
      sortedSubscriptions,
      dueSoonSubscriptions,
      totals,
      debts,
      pendingDebts,
      settledDebts,
      debtTotals,
      settings,
      colors,
      isDark,
      t,
      scheduledCount,
      isLoading,
      addSubscription,
      updateSubscription,
      deleteSubscription,
      togglePaidCurrentPeriod,
      addDebt,
      updateDebt,
      deleteDebt,
      payNextInstallment,
      payPartialDebt,
      toggleSettleDebt,
      updateSettings,
      rescheduleNotifications,
      exportBackupString,
      importBackupString,
      loadSampleData,
      clearAllData,
    }),
    [
      subscriptions,
      sortedSubscriptions,
      dueSoonSubscriptions,
      totals,
      debts,
      pendingDebts,
      settledDebts,
      debtTotals,
      settings,
      colors,
      isDark,
      t,
      scheduledCount,
      isLoading,
      addSubscription,
      updateSubscription,
      deleteSubscription,
      togglePaidCurrentPeriod,
      addDebt,
      updateDebt,
      deleteDebt,
      payNextInstallment,
      payPartialDebt,
      toggleSettleDebt,
      updateSettings,
      rescheduleNotifications,
      exportBackupString,
      importBackupString,
      loadSampleData,
      clearAllData,
    ],
  );

  return (
    <SubscriptionsContext.Provider value={value}>
      {children}
    </SubscriptionsContext.Provider>
  );
};

export function useSubscriptions(): SubscriptionsContextValue {
  const ctx = useContext(SubscriptionsContext);
  if (!ctx) {
    throw new Error(
      'useSubscriptions tem de ser utilizado dentro de SubscriptionsProvider.',
    );
  }
  return ctx;
}
