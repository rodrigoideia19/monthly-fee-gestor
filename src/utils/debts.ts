import type { DebtItem } from '../types/debt';
import type { AppLanguage } from '../types/subscription';
import {
  createClampedLocalDate,
  type DueUrgency,
  formatShortDate,
  startOfLocalDay,
} from './dates';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function roundEuro(value: number): number {
  return Math.round(value * 100) / 100;
}

export function getRemainingAmount(
  debt: Pick<DebtItem, 'totalAmount' | 'paidAmount' | 'settled'>,
): number {
  if (debt.settled) {
    return 0;
  }
  return Math.max(0, roundEuro(debt.totalAmount - debt.paidAmount));
}

export function getInstallmentAmount(
  debt: Pick<DebtItem, 'totalAmount' | 'totalInstallments'>,
): number {
  const count = debt.totalInstallments ?? 0;
  if (count <= 0) {
    return debt.totalAmount;
  }
  return roundEuro(debt.totalAmount / count);
}

export function getNextInstallmentAmount(debt: DebtItem): number {
  const remaining = getRemainingAmount(debt);
  const totalInst = debt.totalInstallments ?? 1;
  const paidInst = debt.paidInstallments ?? 0;
  const leftCount = Math.max(1, totalInst - paidInst);
  if (leftCount === 1) {
    return remaining;
  }
  return Math.min(remaining, roundEuro(remaining / leftCount));
}

export function getDebtProgressRatio(
  debt: Pick<
    DebtItem,
    'totalAmount' | 'paidAmount' | 'settled' | 'type' | 'totalInstallments' | 'paidInstallments'
  >,
): number {
  if (debt.settled) {
    return 1;
  }
  if (
    debt.type === 'installment' &&
    debt.totalInstallments &&
    debt.totalInstallments > 0
  ) {
    return Math.max(
      0,
      Math.min(1, (debt.paidInstallments ?? 0) / debt.totalInstallments),
    );
  }
  if (debt.totalAmount <= 0) {
    return 0;
  }
  return Math.max(0, Math.min(1, debt.paidAmount / debt.totalAmount));
}

/**
 * Converte "YYYY-MM-DD" numa Date local à meia-noite.
 */
export function parseIsoDateLocal(iso?: string): Date | null {
  if (!iso) {
    return null;
  }
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) {
    return null;
  }
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const dt = new Date(year, month - 1, day, 0, 0, 0, 0);
  if (
    dt.getFullYear() !== year ||
    dt.getMonth() !== month - 1 ||
    dt.getDate() !== day
  ) {
    return null;
  }
  return dt;
}

export function toIsoDateLocal(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Aceita input do utilizador "DD/MM/AAAA", "DD-MM-AAAA" ou "AAAA-MM-DD" e devolve "YYYY-MM-DD".
 */
export function parseUserDateInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return parseIsoDateLocal(trimmed) ? trimmed : null;
  }
  const dm = /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/.exec(trimmed);
  if (!dm) {
    return null;
  }
  const day = Number(dm[1]);
  const month = Number(dm[2]);
  const year = Number(dm[3]);
  const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return parseIsoDateLocal(iso) ? iso : null;
}

export function formatIsoToDisplayInput(iso?: string): string {
  const dt = parseIsoDateLocal(iso);
  if (!dt) {
    return '';
  }
  const d = String(dt.getDate()).padStart(2, '0');
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  return `${d}/${m}/${dt.getFullYear()}`;
}

export function advanceIsoDateByOneMonth(iso?: string): string | undefined {
  const dt = parseIsoDateLocal(iso);
  if (!dt) {
    return undefined;
  }
  const nextMonth = dt.getMonth() === 11 ? 0 : dt.getMonth() + 1;
  const nextYear = dt.getMonth() === 11 ? dt.getFullYear() + 1 : dt.getFullYear();
  return toIsoDateLocal(createClampedLocalDate(nextYear, nextMonth, dt.getDate()));
}

export function getDebtDaysUntilDue(
  debt: Pick<DebtItem, 'nextDueDate'>,
  referenceDate: Date = new Date(),
): number | null {
  const due = parseIsoDateLocal(debt.nextDueDate);
  if (!due) {
    return null;
  }
  const today = startOfLocalDay(referenceDate);
  return Math.round((due.getTime() - today.getTime()) / MS_PER_DAY);
}

/**
 * Urgência visual coerente com a app:
 * - 'urgent' (vermelho): em atraso ou faltam ≤ 3 dias
 * - 'warning' (amarelo): faltam 4 a 7 dias
 * - 'none': > 7 dias, sem data, ou já liquidada
 */
export function getDebtUrgency(
  debt: Pick<DebtItem, 'nextDueDate' | 'settled'>,
  referenceDate: Date = new Date(),
): DueUrgency {
  if (debt.settled) {
    return 'none';
  }
  const diff = getDebtDaysUntilDue(debt, referenceDate);
  if (diff === null) {
    return 'none';
  }
  if (diff <= 3) {
    return 'urgent';
  }
  if (diff <= 7) {
    return 'warning';
  }
  return 'none';
}

export function formatDebtDueLabel(
  debt: Pick<DebtItem, 'nextDueDate'>,
  language: AppLanguage = 'pt',
  referenceDate: Date = new Date(),
): string | null {
  const due = parseIsoDateLocal(debt.nextDueDate);
  if (!due) {
    return null;
  }
  const diff = getDebtDaysUntilDue(debt, referenceDate);
  const shortDate = formatShortDate(due, language, referenceDate);

  if (diff === null) {
    return shortDate;
  }
  if (language === 'en') {
    if (diff < 0) return `Overdue ${Math.abs(diff)}d · ${shortDate}`;
    if (diff === 0) return `Due today · ${shortDate}`;
    if (diff === 1) return `Due tomorrow · ${shortDate}`;
    if (diff <= 7) return `Due in ${diff}d · ${shortDate}`;
    return `${shortDate} (${diff}d)`;
  }

  if (diff < 0) return `Atraso ${Math.abs(diff)}d · ${shortDate}`;
  if (diff === 0) return `Vence hoje · ${shortDate}`;
  if (diff === 1) return `Vence amanhã · ${shortDate}`;
  if (diff <= 7) return `Em ${diff} dias · ${shortDate}`;
  return `${shortDate} (${diff}d)`;
}

/**
 * Aplica o pagamento da próxima prestação (para Klarna / PayPal 3x / etc.).
 * Avança a data prevista +1 mês e liquida automaticamente na última prestação.
 */
export function applyInstallmentPayment(
  debt: DebtItem,
  nowIso: string = new Date().toISOString(),
): DebtItem {
  const totalInst = Math.max(1, debt.totalInstallments ?? 1);
  const currentPaidInst = debt.paidInstallments ?? 0;
  const nextPaidInst = Math.min(totalInst, currentPaidInst + 1);
  const stepAmount = getNextInstallmentAmount(debt);
  const isNowSettled = nextPaidInst >= totalInst;
  const nextPaidAmount = isNowSettled
    ? debt.totalAmount
    : Math.min(debt.totalAmount, roundEuro(debt.paidAmount + stepAmount));

  return {
    ...debt,
    paidInstallments: nextPaidInst,
    paidAmount: nextPaidAmount,
    nextDueDate: isNowSettled
      ? debt.nextDueDate
      : advanceIsoDateByOneMonth(debt.nextDueDate),
    settled: isNowSettled,
    settledAt: isNowSettled ? nowIso : undefined,
    updatedAt: nowIso,
  };
}

/**
 * Aplica um pagamento parcial (abate) a uma dívida. Liquida automaticamente se atingir o total.
 */
export function applyPartialPayment(
  debt: DebtItem,
  paymentAmount: number,
  nowIso: string = new Date().toISOString(),
): DebtItem {
  const safePay = Math.max(0, roundEuro(paymentAmount));
  const nextPaidAmount = Math.min(
    debt.totalAmount,
    roundEuro(debt.paidAmount + safePay),
  );
  const isNowSettled = nextPaidAmount >= debt.totalAmount - 0.005;

  let nextPaidInst = debt.paidInstallments;
  if (debt.type === 'installment' && debt.totalInstallments) {
    if (isNowSettled) {
      nextPaidInst = debt.totalInstallments;
    } else {
      const perInst = getInstallmentAmount(debt);
      if (perInst > 0) {
        nextPaidInst = Math.min(
          debt.totalInstallments - 1,
          Math.floor(nextPaidAmount / perInst),
        );
      }
    }
  }

  return {
    ...debt,
    paidAmount: isNowSettled ? debt.totalAmount : nextPaidAmount,
    paidInstallments: nextPaidInst,
    settled: isNowSettled,
    settledAt: isNowSettled ? nowIso : undefined,
    updatedAt: nowIso,
  };
}

export interface DebtTotals {
  totalRemaining: number;
  peopleRemaining: number;
  installmentsRemaining: number;
  pendingCount: number;
  settledCount: number;
}

export function calculateDebtTotals(debts: DebtItem[]): DebtTotals {
  let totalRemaining = 0;
  let peopleRemaining = 0;
  let installmentsRemaining = 0;
  let pendingCount = 0;
  let settledCount = 0;

  for (const debt of debts) {
    if (debt.settled) {
      settledCount += 1;
      continue;
    }
    const rem = getRemainingAmount(debt);
    pendingCount += 1;
    totalRemaining += rem;
    if (debt.type === 'installment') {
      installmentsRemaining += rem;
    } else {
      peopleRemaining += rem;
    }
  }

  return {
    totalRemaining: roundEuro(totalRemaining),
    peopleRemaining: roundEuro(peopleRemaining),
    installmentsRemaining: roundEuro(installmentsRemaining),
    pendingCount,
    settledCount,
  };
}

export function sortPendingDebts(
  debts: DebtItem[],
  referenceDate: Date = new Date(),
): DebtItem[] {
  return [...debts].sort((a, b) => {
    const daysA = getDebtDaysUntilDue(a, referenceDate);
    const daysB = getDebtDaysUntilDue(b, referenceDate);

    if (daysA !== null && daysB !== null && daysA !== daysB) {
      return daysA - daysB;
    }
    if (daysA !== null && daysB === null) {
      return -1;
    }
    if (daysA === null && daysB !== null) {
      return 1;
    }
    return getRemainingAmount(b) - getRemainingAmount(a);
  });
}

export function getCreditorInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
