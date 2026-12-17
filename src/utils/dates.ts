import type { BillingCycle, Subscription } from '../types/subscription';
import { MONTH_SHORT_PT } from '../types/subscription';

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
 * Devolve verdadeiro se o pagamento vence nos próximos 3 dias (hoje, 1, 2 ou 3 dias)
 * e ainda não foi pago no período atual.
 */
export function isDueWithinDays(
  subscription: Pick<
    Subscription,
    'billingCycle' | 'billingDay' | 'billingMonth' | 'paidPeriods'
  >,
  days: number = 3,
  referenceDate: Date = new Date(),
): boolean {
  if (isPaidForCurrentPeriod(subscription, referenceDate)) {
    return false;
  }
  const diff = getDaysUntilNextPayment(subscription, referenceDate);
  return diff >= 0 && diff <= days;
}

/**
 * Calcula a data/hora do lembrete (2 dias antes do pagamento, à hora indicada).
 * Se a data do lembrete já passou (ex: pagamento é amanhã), avança para o ciclo seguinte.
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
  const nextDue = getNextPaymentDate(subscription, now);
  const candidate = new Date(
    nextDue.getFullYear(),
    nextDue.getMonth(),
    nextDue.getDate() - daysBefore,
    reminderHour,
    0,
    0,
    0,
  );

  if (candidate.getTime() > now.getTime()) {
    return candidate;
  }

  // Já passou a janela de 2 dias antes para este ciclo -> agenda para o ciclo seguinte
  const followingDue =
    subscription.billingCycle === 'monthly'
      ? createClampedLocalDate(
          nextDue.getMonth() === 11
            ? nextDue.getFullYear() + 1
            : nextDue.getFullYear(),
          nextDue.getMonth() === 11 ? 0 : nextDue.getMonth() + 1,
          subscription.billingDay,
        )
      : createClampedLocalDate(
          nextDue.getFullYear() + 1,
          nextDue.getMonth(),
          subscription.billingDay,
        );

  return new Date(
    followingDue.getFullYear(),
    followingDue.getMonth(),
    followingDue.getDate() - daysBefore,
    reminderHour,
    0,
    0,
    0,
  );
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
 * Formata uma data curta em PT-PT: ex. "19 dez" ou "19 dez 2027".
 */
export function formatShortDatePT(
  date: Date,
  referenceDate: Date = new Date(),
): string {
  const day = date.getDate();
  const month = MONTH_SHORT_PT[date.getMonth()];
  if (date.getFullYear() !== referenceDate.getFullYear()) {
    return `${day} ${month} ${date.getFullYear()}`;
  }
  return `${day} ${month}`;
}

/**
 * Texto amigável para contagem decrescente em PT-PT.
 */
export function formatCountdownPT(days: number): string {
  if (days <= 0) {
    return 'Vence hoje';
  }
  if (days === 1) {
    return 'Vence amanhã';
  }
  return `Vence em ${days} dias`;
}
