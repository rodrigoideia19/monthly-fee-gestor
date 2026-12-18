import type {
  AppSettings,
  BackupPayload,
  BillingCycle,
  Subscription,
  SubscriptionCategory,
  SubscriptionStatus,
} from '../types/subscription';
import { CATEGORIES, STATUSES } from '../types/subscription';

const VALID_CYCLES: BillingCycle[] = ['monthly', 'annual'];

export function createBackupJson(
  subscriptions: Subscription[],
  settings: AppSettings,
): string {
  const payload: BackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    appName: 'Mensalidades',
    settings,
    subscriptions,
  };
  return JSON.stringify(payload, null, 2);
}

export interface ParsedBackupResult {
  subscriptions: Subscription[];
  settings?: Partial<AppSettings>;
}

/**
 * Valida e sanitiza um ficheiro/texto JSON de backup.
 * Aceita o formato oficial BackupPayload ou um array direto de subscrições.
 */
export function parseBackupJson(rawJson: string): ParsedBackupResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('O texto fornecido não é um JSON válido.');
  }

  let rawSubscriptions: unknown;
  let rawSettings: unknown;

  if (Array.isArray(parsed)) {
    rawSubscriptions = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    rawSubscriptions = obj.subscriptions;
    rawSettings = obj.settings;
  }

  if (!Array.isArray(rawSubscriptions)) {
    throw new Error(
      'Formato de backup inválido: falta a lista de mensalidades ("subscriptions").',
    );
  }

  const nowIso = new Date().toISOString();
  const seenIds = new Set<string>();
  const sanitized: Subscription[] = [];

  for (let i = 0; i < rawSubscriptions.length; i++) {
    const item = rawSubscriptions[i];
    if (!item || typeof item !== 'object') {
      throw new Error(`Registo inválido na posição ${i + 1}.`);
    }

    const rec = item as Record<string, unknown>;
    const name = typeof rec.name === 'string' ? rec.name.trim() : '';
    const amount = typeof rec.amount === 'number' ? rec.amount : Number(rec.amount);
    const billingDay =
      typeof rec.billingDay === 'number'
        ? Math.floor(rec.billingDay)
        : Number.parseInt(String(rec.billingDay), 10);

    if (!name) {
      throw new Error(`A mensalidade #${i + 1} não tem nome válido.`);
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error(`A mensalidade "${name}" tem um valor inválido.`);
    }
    if (!Number.isFinite(billingDay) || billingDay < 1 || billingDay > 31) {
      throw new Error(`A mensalidade "${name}" tem um dia de débito inválido.`);
    }

    const billingCycle: BillingCycle = VALID_CYCLES.includes(
      rec.billingCycle as BillingCycle,
    )
      ? (rec.billingCycle as BillingCycle)
      : 'monthly';

    let billingMonth: number | undefined;
    if (billingCycle === 'annual') {
      const parsedMonth = Number.parseInt(String(rec.billingMonth ?? ''), 10);
      billingMonth =
        Number.isFinite(parsedMonth) && parsedMonth >= 1 && parsedMonth <= 12
          ? parsedMonth
          : new Date().getMonth() + 1;
    }

    const category: SubscriptionCategory = CATEGORIES.includes(
      rec.category as SubscriptionCategory,
    )
      ? (rec.category as SubscriptionCategory)
      : 'Outros';

    const status: SubscriptionStatus = STATUSES.includes(
      rec.status as SubscriptionStatus,
    )
      ? (rec.status as SubscriptionStatus)
      : 'Usado frequentemente';

    const paymentMethod =
      typeof rec.paymentMethod === 'string' && rec.paymentMethod.trim()
        ? rec.paymentMethod.trim()
        : 'Cartão principal';

    const notes =
      typeof rec.notes === 'string' && rec.notes.trim()
        ? rec.notes.trim()
        : undefined;

    const presetId =
      typeof rec.presetId === 'string' && rec.presetId.trim()
        ? rec.presetId.trim()
        : undefined;

    const customImage =
      typeof rec.customImage === 'string' && rec.customImage.trim()
        ? rec.customImage.trim()
        : undefined;

    const paidPeriods = Array.isArray(rec.paidPeriods)
      ? rec.paidPeriods.filter((p): p is string => typeof p === 'string')
      : [];

    let id =
      typeof rec.id === 'string' && rec.id.trim()
        ? rec.id.trim()
        : `sub_${Date.now()}_${i}`;
    while (seenIds.has(id)) {
      id = `${id}_${i}`;
    }
    seenIds.add(id);

    sanitized.push({
      id,
      name,
      amount: Math.round(amount * 100) / 100,
      billingCycle,
      billingDay,
      billingMonth,
      category,
      paymentMethod,
      status,
      notes,
      presetId,
      customImage,
      paidPeriods,
      createdAt: typeof rec.createdAt === 'string' ? rec.createdAt : nowIso,
      updatedAt: typeof rec.updatedAt === 'string' ? rec.updatedAt : nowIso,
    });
  }

  let parsedSettings: Partial<AppSettings> | undefined;
  if (rawSettings && typeof rawSettings === 'object') {
    const s = rawSettings as Record<string, unknown>;
    parsedSettings = {};
    if (typeof s.notificationsEnabled === 'boolean') {
      parsedSettings.notificationsEnabled = s.notificationsEnabled;
    }
    if (
      typeof s.reminderHour === 'number' &&
      s.reminderHour >= 0 &&
      s.reminderHour <= 23
    ) {
      parsedSettings.reminderHour = Math.floor(s.reminderHour);
    }
    if (
      typeof s.reminderDaysBefore === 'number' &&
      s.reminderDaysBefore >= 0 &&
      s.reminderDaysBefore <= 14
    ) {
      parsedSettings.reminderDaysBefore = Math.floor(s.reminderDaysBefore);
    }
    if (
      typeof s.reminderRepeatCount === 'number' &&
      s.reminderRepeatCount >= 1 &&
      s.reminderRepeatCount <= 3
    ) {
      parsedSettings.reminderRepeatCount = Math.floor(s.reminderRepeatCount);
    }
    if (s.language === 'pt' || s.language === 'en') {
      parsedSettings.language = s.language;
    }
    if (s.themeMode === 'dark' || s.themeMode === 'light') {
      parsedSettings.themeMode = s.themeMode;
    }
  }

  return {
    subscriptions: sanitized,
    settings: parsedSettings,
  };
}
