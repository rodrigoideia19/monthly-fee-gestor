import type {
  AppLanguage,
  BillingCycle,
  Subscription,
} from '../types/subscription';
import { MONTH_SHORT_EN, MONTH_SHORT_PT } from '../types/subscription';

export type DueUrgency = 'none' | 'warning' | 'urgent';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Devolve o número de dias de um dado mês (monthIndex 0..11).
 */
export function getDaysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

/**
 * Cria uma data local à meia-noite ajustando o dia caso o mês tenha menos dias (ex: 31 em fevereiro -> 28/29).
 */
export function createClampedLocalDate(
  year: number,
  monthIndex: number,
  billingDay: number,
): Date {
  const safeDay = Math.max(
    1,
    Math.min(Math.floor(billingDay), getDaysInMonth(year, monthIndex)),
  );
  return new Date(year, monthIndex, safeDay, 0, 0, 0, 0);
}

/**
 * Normaliza qualquer Date para meia-noite no fuso horário local.
 */
export function startOfLocalDay(date: Date): Date {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    0,
    0,
    0,
    0,
  );
}

/**
 * Chave de período usada para marcar "Pago este mês" / "Pago este ciclo".
 * - Mensal: "YYYY-MM"
 * - Anual: "YYYY"
 */
export function getCurrentPeriodKey(
  billingCycle: BillingCycle,
  referenceDate: Date = new Date(),
): string {
  const year = referenceDate.getFullYear();
  if (billingCycle === 'annual') {
    return String(year);
  }
  const month = String(referenceDate.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function isPaidForCurrentPeriod(
  subscription: Pick<Subscription, 'billingCycle' | 'paidPeriods'>,
  referenceDate: Date = new Date(),
): boolean {
  const key = getCurrentPeriodKey(subscription.billingCycle, referenceDate);
  return subscription.paidPeriods.includes(key);
}

/**
 * Calcula a próxima data de pagamento de uma subscrição.
 * Se já estiver marcada como paga no período atual, avança automaticamente para o próximo ciclo.
 */
export function getNextPaymentDate(
  subscription: Pick<
    Subscription,
    'billingCycle' | 'billingDay' | 'billingMonth' | 'paidPeriods'
  >,
  referenceDate: Date = new Date(),
): Date {
  const today = startOfLocalDay(referenceDate);
  const year = today.getFullYear();
  const monthIndex = today.getMonth();
  const paidThisCycle = isPaidForCurrentPeriod(subscription, today);

  if (subscription.billingCycle === 'monthly') {
    const thisMonthDue = createClampedLocalDate(
      year,
      monthIndex,
      subscription.billingDay,
    );

    if (paidThisCycle || thisMonthDue.getTime() < today.getTime()) {
      const nextMonth = monthIndex === 11 ? 0 : monthIndex + 1;
      const nextYear = monthIndex === 11 ? year + 1 : year;
      return createClampedLocalDate(nextYear, nextMonth, subscription.billingDay);
    }

    return thisMonthDue;
  }

  // Subscrição anual
  const targetMonthIndex =
    subscription.billingMonth &&
    subscription.billingMonth >= 1 &&
    subscription.billingMonth <= 12
      ? subscription.billingMonth - 1
      : monthIndex;

  const thisYearDue = createClampedLocalDate(
    year,
    targetMonthIndex,
    subscription.billingDay,
  );

  if (paidThisCycle || thisYearDue.getTime() < today.getTime()) {
    return createClampedLocalDate(
      year + 1,
      targetMonthIndex,
      subscription.billingDay,
    );
  }

  return thisYearDue;
}

/**
 * Número inteiro de dias entre hoje e a próxima data de pagamento (>= 0).
 */
export function getDaysUntilNextPayment(
  subscription: Pick<
    Subscription,
    'billingCycle' | 'billingDay' | 'billingMonth' | 'paidPeriods'
  >,
  referenceDate: Date = new Date(),
): number {
  const today = startOfLocalDay(referenceDate);
  const nextDate = getNextPaymentDate(subscription, today);
  return Math.round((nextDate.getTime() - today.getTime()) / MS_PER_DAY);
}

/**
 * Devolve verdadeiro se o pagamento vence nos próximos `days` dias (por defeito 7)
 * e ainda não foi pago no período atual.
 */
export function isDueWithinDays(
  subscription: Pick<
    Subscription,
    'billingCycle' | 'billingDay' | 'billingMonth' | 'paidPeriods'
  >,
  days: number = 7,
  referenceDate: Date = new Date(),
): boolean {
  if (isPaidForCurrentPeriod(subscription, referenceDate)) {
    return false;
  }
  const diff = getDaysUntilNextPayment(subscription, referenceDate);
  return diff >= 0 && diff <= days;
}

/**
 * Classifica a urgência visual do pagamento:
 * - 'urgent' (vermelho): faltam 3 dias ou menos
 * - 'warning' (amarelo): faltam entre 4 e 7 dias
 * - 'none': mais de 7 dias ou já pago no período atual
 */
export function getDueUrgency(
  subscription: Pick<
    Subscription,
    'billingCycle' | 'billingDay' | 'billingMonth' | 'paidPeriods'
  >,
  referenceDate: Date = new Date(),
): DueUrgency {
  if (isPaidForCurrentPeriod(subscription, referenceDate)) {
    return 'none';
  }
  const diff = getDaysUntilNextPayment(subscription, referenceDate);
  if (diff >= 0 && diff <= 3) {
    return 'urgent';
  }
  if (diff > 3 && diff <= 7) {
    return 'warning';
  }
  return 'none';
}

export interface ScheduledReminderSlot {
  triggerDate: Date;
  dueDate: Date;
  daysBeforeDue: number;
  index: number;
  total: number;
}

function getFollowingDueDate(
  subscription: Pick<Subscription, 'billingCycle' | 'billingDay'>,
  currentDue: Date,
): Date {
  if (subscription.billingCycle === 'monthly') {
    const nextMonth = currentDue.getMonth() === 11 ? 0 : currentDue.getMonth() + 1;
    const nextYear =
      currentDue.getMonth() === 11
        ? currentDue.getFullYear() + 1
        : currentDue.getFullYear();
    return createClampedLocalDate(nextYear, nextMonth, subscription.billingDay);
  }

  return createClampedLocalDate(
    currentDue.getFullYear() + 1,
    currentDue.getMonth(),
    subscription.billingDay,
  );
}

function buildSlotsForDueDate(
  dueDate: Date,
  daysBefore: number,
  repeatCount: number,
  reminderHour: number,
): { triggerDate: Date; daysBeforeDue: number }[] {
  const safeDays = Math.max(0, Math.min(14, Math.floor(daysBefore)));
  const safeRepeat = Math.max(1, Math.min(3, Math.floor(repeatCount)));
  const safeHour = Math.max(0, Math.min(23, Math.floor(reminderHour)));

  const rawOffsets: { dayOffset: number; hour: number }[] = [];

  if (safeRepeat === 1) {
    rawOffsets.push({ dayOffset: safeDays, hour: safeHour });
  } else if (safeRepeat === 2) {
    if (safeDays >= 1) {
      rawOffsets.push({ dayOffset: safeDays, hour: safeHour });
      rawOffsets.push({ dayOffset: 0, hour: safeHour });
    } else {
      const secondHour = safeHour <= 17 ? safeHour + 4 : Math.max(8, safeHour - 4);
      rawOffsets.push({ dayOffset: 0, hour: Math.min(safeHour, secondHour) });
      rawOffsets.push({ dayOffset: 0, hour: Math.max(safeHour, secondHour) });
    }
  } else {
    // 3 avisos
    if (safeDays >= 2) {
      const midDay = Math.floor(safeDays / 2);
      rawOffsets.push({ dayOffset: safeDays, hour: safeHour });
      rawOffsets.push({ dayOffset: midDay, hour: safeHour });
      rawOffsets.push({ dayOffset: 0, hour: safeHour });
    } else if (safeDays === 1) {
      const secondSameDay = safeHour <= 17 ? safeHour + 4 : Math.min(22, safeHour + 2);
      rawOffsets.push({ dayOffset: 1, hour: safeHour });
      rawOffsets.push({ dayOffset: 0, hour: safeHour });
      rawOffsets.push({ dayOffset: 0, hour: secondSameDay });
    } else {
      const base = Math.min(safeHour, 14);
      rawOffsets.push({ dayOffset: 0, hour: base });
      rawOffsets.push({ dayOffset: 0, hour: base + 3 });
      rawOffsets.push({ dayOffset: 0, hour: base + 6 });
    }
  }

  const seenTimestamps = new Set<number>();
  const result: { triggerDate: Date; daysBeforeDue: number }[] = [];

  for (const item of rawOffsets) {
    const dt = new Date(
      dueDate.getFullYear(),
      dueDate.getMonth(),
      dueDate.getDate() - item.dayOffset,
      item.hour,
      0,
      0,
      0,
    );
    const ts = dt.getTime();
    if (!seenTimestamps.has(ts)) {
      seenTimestamps.add(ts);
      result.push({ triggerDate: dt, daysBeforeDue: item.dayOffset });
    }
  }

  return result.sort(
    (a, b) => a.triggerDate.getTime() - b.triggerDate.getTime(),
  );
}

/**
 * Calcula todos os lembretes (1 a 3) para o próximo ciclo elegível de uma subscrição,
 * começando `daysBefore` dias antes do vencimento.
 */
export function getReminderSchedule(
  subscription: Pick<
    Subscription,
    'billingCycle' | 'billingDay' | 'billingMonth' | 'paidPeriods'
  >,
  daysBefore: number = 2,
  repeatCount: number = 1,
  reminderHour: number = 9,
  now: Date = new Date(),
): ScheduledReminderSlot[] {
  const nextDue = getNextPaymentDate(subscription, now);
  const currentCycleSlots = buildSlotsForDueDate(
    nextDue,
    daysBefore,
    repeatCount,
    reminderHour,
  ).filter((slot) => slot.triggerDate.getTime() > now.getTime());

  if (currentCycleSlots.length > 0) {
    const total = currentCycleSlots.length;
    return currentCycleSlots.map((slot, idx) => ({
      triggerDate: slot.triggerDate,
      dueDate: nextDue,
      daysBeforeDue: slot.daysBeforeDue,
      index: idx + 1,
      total,
    }));
  }

  const followingDue = getFollowingDueDate(subscription, nextDue);
  const followingSlots = buildSlotsForDueDate(
    followingDue,
    daysBefore,
    repeatCount,
    reminderHour,
  );
  const total = followingSlots.length;
  return followingSlots.map((slot, idx) => ({
    triggerDate: slot.triggerDate,
    dueDate: followingDue,
    daysBeforeDue: slot.daysBeforeDue,
    index: idx + 1,
    total,
  }));
}

/**
 * Compatibilidade direta: devolve a data/hora do primeiro lembrete seguinte.
 */
export function getNextReminderDate(
  subscription: Pick<
    Subscription,
    'billingCycle' | 'billingDay' | 'billingMonth' | 'paidPeriods'
  >,
  daysBefore: number = 2,
  reminderHour: number = 9,
  now: Date = new Date(),
): Date {
  const slots = getReminderSchedule(
    subscription,
    daysBefore,
    1,
    reminderHour,
    now,
  );
  return slots[0].triggerDate;
}

/**
 * Descrição legível da regra de lembretes configurada (PT-PT ou EN).
 */
export function describeReminderSchedule(
  daysBefore: number,
  repeatCount: number,
  reminderHour: number,
  language: AppLanguage = 'pt',
): string {
  const hourStr = `${String(reminderHour).padStart(2, '0')}:00`;

  if (language === 'en') {
    const dayLabel = (d: number): string => {
      if (d <= 0) return 'on the due day';
      if (d === 1) return '1 day before';
      return `${d} days before`;
    };

    if (repeatCount <= 1) {
      return `1 reminder ${dayLabel(daysBefore)} at ${hourStr}.`;
    }
    if (repeatCount === 2) {
      if (daysBefore >= 1) {
        return `2 reminders: ${dayLabel(daysBefore)} and on the due day at ${hourStr}.`;
      }
      return '2 reminders on the due day (4 hours apart).';
    }
    if (daysBefore >= 2) {
      const mid = Math.floor(daysBefore / 2);
      return `3 reminders: ${dayLabel(daysBefore)}, ${dayLabel(mid)}, and on the due day at ${hourStr}.`;
    }
    if (daysBefore === 1) {
      return `3 reminders: 1 day before at ${hourStr} and 2 reminders on the due day.`;
    }
    return '3 reminders spread across the due day.';
  }

  const dayLabel = (d: number): string => {
    if (d <= 0) return 'no próprio dia';
    if (d === 1) return '1 dia antes';
    return `${d} dias antes`;
  };

  if (repeatCount <= 1) {
    return `1 aviso ${dayLabel(daysBefore)}, às ${hourStr}.`;
  }
  if (repeatCount === 2) {
    if (daysBefore >= 1) {
      return `2 avisos: ${dayLabel(daysBefore)} e no próprio dia, às ${hourStr}.`;
    }
    return '2 avisos no próprio dia do pagamento (com 4h de intervalo).';
  }
  if (daysBefore >= 2) {
    const mid = Math.floor(daysBefore / 2);
    return `3 avisos: ${dayLabel(daysBefore)}, ${dayLabel(mid)} e no próprio dia, às ${hourStr}.`;
  }
  if (daysBefore === 1) {
    return `3 avisos: 1 dia antes às ${hourStr} e 2 avisos no próprio dia.`;
  }
  return '3 avisos distribuídos ao longo do próprio dia do pagamento.';
}

export function describeReminderSchedulePT(
  daysBefore: number,
  repeatCount: number,
  reminderHour: number,
): string {
  return describeReminderSchedule(daysBefore, repeatCount, reminderHour, 'pt');
}

/**
 * Ordena subscrições pelo próximo dia de pagamento (mais próximas primeiro).
 */
export function sortByNextPaymentDate<T extends Subscription>(
  subscriptions: T[],
  referenceDate: Date = new Date(),
): T[] {
  return [...subscriptions].sort((a, b) => {
    const daysA = getDaysUntilNextPayment(a, referenceDate);
    const daysB = getDaysUntilNextPayment(b, referenceDate);
    if (daysA !== daysB) {
      return daysA - daysB;
    }
    return a.name.localeCompare(b.name, 'pt-PT');
  });
}

/**
 * Indica se o dia de débito configurado foi ajustado para o último dia de um mês mais curto
 * (ex: dia 31 ajustado para 28/29 em fevereiro ou 30 em abril).
 */
export function isBillingDayClamped(
  billingDay: number,
  paymentDate: Date,
): boolean {
  const maxDayInMonth = getDaysInMonth(
    paymentDate.getFullYear(),
    paymentDate.getMonth(),
  );
  return billingDay > maxDayInMonth;
}

/**
 * Formata uma data curta (PT-PT ou EN): ex. "19 dez" / "19 Dec".
 */
export function formatShortDate(
  date: Date,
  language: AppLanguage = 'pt',
  referenceDate: Date = new Date(),
): string {
  const day = date.getDate();
  const months = language === 'en' ? MONTH_SHORT_EN : MONTH_SHORT_PT;
  const month = months[date.getMonth()];
  if (date.getFullYear() !== referenceDate.getFullYear()) {
    return `${day} ${month} ${date.getFullYear()}`;
  }
  return `${day} ${month}`;
}

export function formatShortDatePT(
  date: Date,
  referenceDate: Date = new Date(),
): string {
  return formatShortDate(date, 'pt', referenceDate);
}

/**
 * Texto amigável para contagem decrescente (PT-PT ou EN).
 */
export function formatCountdown(
  days: number,
  language: AppLanguage = 'pt',
): string {
  if (language === 'en') {
    if (days <= 0) return 'Due today';
    if (days === 1) return 'Due tomorrow';
    return `Due in ${days} days`;
  }
  if (days <= 0) return 'Vence hoje';
  if (days === 1) return 'Vence amanhã';
  return `Vence em ${days} dias`;
}

export function formatCountdownPT(days: number): string {
  return formatCountdown(days, 'pt');
}
