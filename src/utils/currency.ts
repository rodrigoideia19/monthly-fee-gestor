import type { Subscription } from '../types/subscription';
import { isPaidForCurrentPeriod } from './dates';

/**
 * Formata um valor numérico em euros segundo a convenção PT-PT (ex: "12,99 €", "1 240,50 €").
 */
export function formatEuro(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const fixed = safe.toFixed(2);
  const [intPart, decPart] = fixed.split('.');
  const formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${formattedInt},${decPart} €`;
}

/**
 * Converte input de utilizador ("12,99" ou "12.99" ou "12,99 €") para número.
 */
export function parseEuroInput(raw: string): number {
  const cleaned = raw
    .replace(/€/g, '')
    .replace(/\s+/g, '')
    .replace(',', '.');
  const parsed = Number.parseFloat(cleaned);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return NaN;
  }
  return Math.round(parsed * 100) / 100;
}

/**
 * Peso mensal equivalente de uma subscrição (anuais divididas por 12).
 */
export function getMonthlyEquivalent(
  subscription: Pick<Subscription, 'amount' | 'billingCycle'>,
): number {
  return subscription.billingCycle === 'annual'
    ? subscription.amount / 12
    : subscription.amount;
}

/**
 * Peso anual estimado de uma subscrição.
 */
export function getAnnualEquivalent(
  subscription: Pick<Subscription, 'amount' | 'billingCycle'>,
): number {
  return subscription.billingCycle === 'annual'
    ? subscription.amount
    : subscription.amount * 12;
}

export interface SubscriptionTotals {
  monthlyTotal: number;
  annualTotal: number;
  monthlyCount: number;
  annualCount: number;
  paidThisMonthCount: number;
  paidThisMonthAmount: number;
  remainingMonthlyAmount: number;
  toCancelMonthlySavings: number;
}

/**
 * Calcula totais mensais e anuais estimados, incluindo peso proporcional das subscrições anuais (/12).
 */
export function calculateTotals(
  subscriptions: Subscription[],
  referenceDate: Date = new Date(),
): SubscriptionTotals {
  let monthlyTotal = 0;
  let annualTotal = 0;
  let monthlyCount = 0;
  let annualCount = 0;
  let paidThisMonthCount = 0;
  let paidThisMonthAmount = 0;
  let remainingMonthlyAmount = 0;
  let toCancelMonthlySavings = 0;
  const currentMonth = referenceDate.getMonth() + 1;

  for (const sub of subscriptions) {
    const monthlyEq = getMonthlyEquivalent(sub);
    const annualEq = getAnnualEquivalent(sub);

    monthlyTotal += monthlyEq;
    annualTotal += annualEq;

    if (sub.billingCycle === 'annual') {
      annualCount += 1;
    } else {
      monthlyCount += 1;
    }

    const paid = isPaidForCurrentPeriod(sub, referenceDate);
    const fallsInCurrentMonth =
      sub.billingCycle === 'monthly' ||
      (sub.billingMonth ?? currentMonth) === currentMonth;

    if (paid) {
      paidThisMonthCount += 1;
      if (fallsInCurrentMonth) {
        paidThisMonthAmount += sub.amount;
      }
    } else if (fallsInCurrentMonth) {
      remainingMonthlyAmount += sub.amount;
    }

    if (sub.status === 'A cancelar') {
      toCancelMonthlySavings += monthlyEq;
    }
  }

  return {
    monthlyTotal: Math.round(monthlyTotal * 100) / 100,
    annualTotal: Math.round(annualTotal * 100) / 100,
    monthlyCount,
    annualCount,
    paidThisMonthCount,
    paidThisMonthAmount: Math.round(paidThisMonthAmount * 100) / 100,
    remainingMonthlyAmount: Math.round(remainingMonthlyAmount * 100) / 100,
    toCancelMonthlySavings: Math.round(toCancelMonthlySavings * 100) / 100,
  };
}
