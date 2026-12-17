import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { AppSettings, Subscription } from '../types/subscription';
import { formatEuro } from '../utils/currency';
import {
  formatShortDatePT,
  getReminderSchedule,
  sortByNextPaymentDate,
} from '../utils/dates';

const ANDROID_CHANNEL_ID = 'mensalidades-lembretes';
/** O iOS limita notificações locais agendadas a 64 por aplicação */
const MAX_PENDING_NOTIFICATIONS = 60;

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

function buildReminderTitle(serviceName: string, daysBeforeDue: number): string {
  if (daysBeforeDue <= 0) {
    return `Pagamento hoje: ${serviceName}`;
  }
  if (daysBeforeDue === 1) {
    return `Pagamento amanhã: ${serviceName}`;
  }
  return `Pagamento em ${daysBeforeDue} dias: ${serviceName}`;
}

/**
 * Reagenda todas as notificações locais de acordo com a antecedência e número de avisos escolhidos.
 * Dá prioridade aos pagamentos mais próximos e respeita o limite de 64 notificações do iOS.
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
  const ordered = sortByNextPaymentDate(subscriptions, now);

  interface PendingJob {
    sub: Subscription;
    triggerDate: Date;
    dueDate: Date;
    daysBeforeDue: number;
    index: number;
    total: number;
  }

  const jobs: PendingJob[] = [];
  for (const sub of ordered) {
    const slots = getReminderSchedule(
      sub,
      settings.reminderDaysBefore,
      settings.reminderRepeatCount,
      settings.reminderHour,
      now,
    );
    for (const slot of slots) {
      jobs.push({
        sub,
        triggerDate: slot.triggerDate,
        dueDate: slot.dueDate,
        daysBeforeDue: slot.daysBeforeDue,
        index: slot.index,
        total: slot.total,
      });
    }
  }

  // Agendar primeiro os avisos cronologicamente mais próximos (limite seguro iOS)
  jobs.sort((a, b) => a.triggerDate.getTime() - b.triggerDate.getTime());
  const cappedJobs = jobs.slice(0, MAX_PENDING_NOTIFICATIONS);

  let scheduledCount = 0;
  for (const job of cappedJobs) {
    const formattedAmount = formatEuro(job.sub.amount);
    const formattedDate = formatShortDatePT(job.dueDate, now);
    const repeatSuffix =
      job.total > 1 ? ` · aviso ${job.index}/${job.total}` : '';
    const cancelHint =
      job.sub.status === 'A cancelar' ? ' (Marcada "A cancelar")' : '';

    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: buildReminderTitle(job.sub.name, job.daysBeforeDue),
          body: `${formattedAmount} previsto para ${formattedDate} via ${job.sub.paymentMethod}${repeatSuffix}.${cancelHint}`,
          sound: true,
          data: {
            subscriptionId: job.sub.id,
            dueDate: job.dueDate.toISOString(),
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: job.triggerDate,
          ...(Platform.OS === 'android'
            ? { channelId: ANDROID_CHANNEL_ID }
            : {}),
        },
      });
      scheduledCount += 1;
    } catch (error) {
      console.warn(
        `[notifications] Falha ao agendar lembrete para ${job.sub.name}:`,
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

export async function sendTestNotification(
  settings: AppSettings,
): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }

  configureNotificationHandler();
  const granted = await requestNotificationPermissions();
  if (!granted) {
    return false;
  }

  const daysText =
    settings.reminderDaysBefore === 0
      ? 'no próprio dia'
      : settings.reminderDaysBefore === 1
        ? '1 dia antes'
        : `${settings.reminderDaysBefore} dias antes`;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Lembrete de teste — Mensalidades',
      body: `Avisos ativos! Configurado para ${settings.reminderRepeatCount}x a começar ${daysText}.`,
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
