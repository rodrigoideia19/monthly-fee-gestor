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

interface SubscriptionsContextValue {
  subscriptions: Subscription[];
  sortedSubscriptions: Subscription[];
  /** Subscrições não pagas que vencem nos próximos 7 dias */
  dueSoonSubscriptions: Subscription[];
  totals: SubscriptionTotals;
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
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [scheduledCount, setScheduledCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    configureNotificationHandler();

    let mounted = true;
    (async () => {
      const [loadedSubs, loadedSettings] = await Promise.all([
        loadSubscriptions(),
        loadSettings(),
      ]);

      if (!mounted) {
        return;
      }

      setSubscriptions(loadedSubs);
      setSettings(loadedSettings);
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
    return createBackupJson(subscriptions, settings);
  }, [subscriptions, settings]);

  const importBackupString = useCallback(
    async (rawJson: string): Promise<number> => {
      const parsed = parseBackupJson(rawJson);
      const nextSettings: AppSettings = {
        ...settings,
        ...(parsed.settings ?? {}),
      };
      await persistAndSync(parsed.subscriptions, nextSettings, true);
      return parsed.subscriptions.length;
    },
    [settings, persistAndSync],
  );

  const loadSampleData = useCallback(async () => {
    const samples = createSampleSubscriptions();
    await persistAndSync(samples, settings, true);
  }, [settings, persistAndSync]);

  const clearAllData = useCallback(async () => {
    await persistAndSync([], settings, true);
  }, [settings, persistAndSync]);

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
