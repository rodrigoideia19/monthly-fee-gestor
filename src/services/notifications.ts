import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { AppSettings, Subscription } from '../types/subscription';
import { formatEuro } from '../utils/currency';
import {
  formatShortDatePT,
  getNextPaymentDate,
  getNextReminderDate,
} from '../utils/dates';

const ANDROID_CHANNEL_ID = 'mensalidades-lembretes';
const DAYS_BEFORE_REMINDER = 2;

let handlerConfigured = false;

export function configureNotificationHandler(): void {
  if (handlerConfigured || Platform.OS === 'web') {
    return;
  }
  handlerConfigured = true;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') {
    return;
  }
  await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
    name: 'Lembretes de Mensalidades',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#6366F1',
  });
}

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }

  try {
    await ensureAndroidChannel();
    const current = await Notifications.getPermissionsAsync();
    if (current.status === 'granted') {
      return true;
    }

    const requested = await Notifications.requestPermissionsAsync({
      ios: {
        allowAlert: true,
        allowBadge: true,
        allowSound: true,
      },
    });
    return requested.status === 'granted';
  } catch (error) {
    console.warn('[notifications] Erro ao pedir permissões:', error);
    return false;
  }
}

export async function cancelAllPaymentReminders(): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (error) {
    console.warn('[notifications] Erro ao cancelar notificações:', error);
  }
}

/**
 * Reagenda todas as notificações locais para avisar 2 dias antes de cada data de pagamento.
 * Devolve o número de notificações agendadas.
 */
export async function syncPaymentNotifications(
  subscriptions: Subscription[],
  settings: AppSettings,
): Promise<number> {
  if (Platform.OS === 'web') {
    return 0;
  }

  configureNotificationHandler();

  if (!settings.notificationsEnabled) {
    await cancelAllPaymentReminders();
    return 0;
  }

  const granted = await requestNotificationPermissions();
  if (!granted) {
    return 0;
  }

  await cancelAllPaymentReminders();

  const now = new Date();
  let scheduledCount = 0;

  for (const sub of subscriptions) {
    const reminderDate = getNextReminderDate(
      sub,
      DAYS_BEFORE_REMINDER,
      settings.reminderHour,
      now,
    );

    // Determinar a data do pagamento correspondente a este lembrete
    const dueDate = new Date(
      reminderDate.getFullYear(),
      reminderDate.getMonth(),
      reminderDate.getDate() + DAYS_BEFORE_REMINDER,
    );

    const formattedAmount = formatEuro(sub.amount);
    const formattedDate = formatShortDatePT(dueDate, now);
    const extraHint =
      sub.status === 'A cancelar'
        ? ' (Marcada como "A cancelar")'
        : '';

    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: `Pagamento em 2 dias: ${sub.name}`,
          body: `${formattedAmount} previsto para ${formattedDate} via ${sub.paymentMethod}.${extraHint}`,
          sound: true,
          data: {
            subscriptionId: sub.id,
            dueDate: getNextPaymentDate(sub, now).toISOString(),
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: reminderDate,
          ...(Platform.OS === 'android'
            ? { channelId: ANDROID_CHANNEL_ID }
            : {}),
        },
      });
      scheduledCount += 1;
    } catch (error) {
      console.warn(
        `[notifications] Falha ao agendar lembrete para ${sub.name}:`,
        error,
      );
    }
  }

  return scheduledCount;
}

export async function getScheduledNotificationsCount(): Promise<number> {
  if (Platform.OS === 'web') {
    return 0;
  }
  try {
    const list = await Notifications.getAllScheduledNotificationsAsync();
    return list.length;
  } catch {
    return 0;
  }
}

export async function sendTestNotification(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }

  configureNotificationHandler();
  const granted = await requestNotificationPermissions();
  if (!granted) {
    return false;
  }

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Lembrete de teste — Mensalidades',
      body: 'As notificações locais estão ativas! Receberás avisos 2 dias antes de cada débito.',
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 3,
      ...(Platform.OS === 'android' ? { channelId: ANDROID_CHANNEL_ID } : {}),
    },
  });

  return true;
}
