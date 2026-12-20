/// <reference types="node" />
import assert from 'node:assert/strict';
import test from 'node:test';
import type { DebtItem } from '../../types/debt';
import type { AppSettings, Subscription } from '../../types/subscription';
import { createBackupJson, parseBackupJson } from '../backup';
import {
  calculateTotals,
  formatEuro,
  parseEuroInput,
} from '../currency';
import {
  getDaysUntilNextPayment,
  getDueUrgency,
  getNextPaymentDate,
  getNextReminderDate,
  getReminderSchedule,
  isBillingDayClamped,
  isDueWithinDays,
  sortByNextPaymentDate,
} from '../dates';
import {
  applyInstallmentPayment,
  applyPartialPayment,
  calculateDebtTotals,
  getDebtUrgency,
  getRemainingAmount,
} from '../debts';

const baseSub = (overrides: Partial<Subscription>): Subscription => ({
  id: 'sub_1',
  name: 'Serviço Teste',
  amount: 10,
  billingCycle: 'monthly',
  billingDay: 20,
  category: 'Subscrições Digitais',
  paymentMethod: 'Cartão principal',
  status: 'Essencial',
  paidPeriods: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

test('calculateTotals soma mensais e inclui anuais divididas por 12', () => {
  const ref = new Date(2026, 11, 17); // 17 dez 2026
  const subs: Subscription[] = [
    baseSub({ id: '1', name: 'MEO', amount: 40, billingCycle: 'monthly', billingDay: 20 }),
    baseSub({
      id: '2',
      name: 'Amazon Prime',
      amount: 60,
      billingCycle: 'annual',
      billingDay: 25,
      billingMonth: 12,
      status: 'A cancelar',
    }),
  ];

  const totals = calculateTotals(subs, ref);
  // Mensal = 40 + (60/12 = 5) = 45 €
  assert.equal(totals.monthlyTotal, 45);
  // Anual = (40*12 = 480) + 60 = 540 €
  assert.equal(totals.annualTotal, 540);
  assert.equal(totals.monthlyCount, 1);
  assert.equal(totals.annualCount, 1);
  assert.equal(totals.toCancelMonthlySavings, 5);
  // Ambas vencem em dezembro e nenhuma foi paga: 40 + 60 = 100 €
  assert.equal(totals.remainingMonthlyAmount, 100);
  assert.equal(totals.paidThisMonthAmount, 0);

  // Ao marcar MEO (40 €) como paga em dezembro, falta pagar desce para 60 € e pago sobe para 40 €
  const subsAfterPaid: Subscription[] = [
    { ...subs[0], paidPeriods: ['2026-12'] },
    subs[1],
  ];
  const totalsAfterPaid = calculateTotals(subsAfterPaid, ref);
  assert.equal(totalsAfterPaid.remainingMonthlyAmount, 60);
  assert.equal(totalsAfterPaid.paidThisMonthAmount, 40);
  assert.equal(totalsAfterPaid.monthlyTotal, 45);
});

test('formatEuro e parseEuroInput funcionam no formato PT-PT', () => {
  assert.equal(formatEuro(12.99), '12,99 €');
  assert.equal(formatEuro(1240.5), '1 240,50 €');
  assert.equal(parseEuroInput('12,99'), 12.99);
  assert.equal(parseEuroInput('12.99 €'), 12.99);
  assert.ok(Number.isNaN(parseEuroInput('abc')));
});

test('getNextPaymentDate e isDueWithinDays destacam próximos 3 dias e avançam quando pago', () => {
  const ref = new Date(2026, 11, 17); // 17 dez 2026

  const dueIn2Days = baseSub({ id: 'a', billingDay: 19 });
  assert.equal(getDaysUntilNextPayment(dueIn2Days, ref), 2);
  assert.equal(isDueWithinDays(dueIn2Days, 3, ref), true);

  // Marcado como pago este mês -> deixa de ser urgente e passa para janeiro
  const paidThisMonth = baseSub({
    id: 'b',
    billingDay: 19,
    paidPeriods: ['2026-12'],
  });
  assert.equal(isDueWithinDays(paidThisMonth, 3, ref), false);
  const nextDate = getNextPaymentDate(paidThisMonth, ref);
  assert.equal(nextDate.getFullYear(), 2027);
  assert.equal(nextDate.getMonth(), 0); // Janeiro
  assert.equal(nextDate.getDate(), 19);
});

test('sortByNextPaymentDate ordena pela data mais próxima e ajusta dia 31 em fevereiro', () => {
  const ref = new Date(2026, 1, 25); // 25 fev 2026 (não bissexto -> 28 dias)
  const day31 = baseSub({ id: '1', name: 'Fim do mês', billingDay: 31 });
  const day5 = baseSub({ id: '2', name: 'Dia 5', billingDay: 5 });
  const day26 = baseSub({ id: '3', name: 'Amanhã', billingDay: 26 });

  const sorted = sortByNextPaymentDate([day5, day31, day26], ref);
  assert.deepEqual(
    sorted.map((s) => s.id),
    ['3', '1', '2'],
  );

  // Dia 31 em fev 2026 deve ser ajustado para 28 fev 2026 (3 dias depois de 25 fev)
  assert.equal(getDaysUntilNextPayment(day31, ref), 3);
});

test('getNextReminderDate agenda 2 dias antes à hora configurada', () => {
  const now = new Date(2026, 11, 17, 10, 0, 0); // 17 dez 2026 10:00
  const sub = baseSub({ billingDay: 22 }); // vence 22 dez -> lembrete 20 dez às 09:00
  const reminder = getNextReminderDate(sub, 2, 9, now);

  assert.equal(reminder.getFullYear(), 2026);
  assert.equal(reminder.getMonth(), 11);
  assert.equal(reminder.getDate(), 20);
  assert.equal(reminder.getHours(), 9);
});

test('createBackupJson e parseBackupJson preservam dados, presetId e foto personalizada', () => {
  const subs = [
    baseSub({
      id: 'x1',
      name: 'Spotify',
      amount: 8.99,
      presetId: 'spotify',
      customImage: 'data:image/jpeg;base64,AAAA',
    }),
  ];
  const settings: AppSettings = {
    notificationsEnabled: true,
    reminderHour: 10,
    reminderDaysBefore: 5,
    reminderRepeatCount: 3,
    language: 'en',
    themeMode: 'light',
  };

  const json = createBackupJson(subs, settings);
  const restored = parseBackupJson(json);

  assert.equal(restored.subscriptions.length, 1);
  assert.equal(restored.subscriptions[0].name, 'Spotify');
  assert.equal(restored.subscriptions[0].amount, 8.99);
  assert.equal(restored.subscriptions[0].presetId, 'spotify');
  assert.equal(
    restored.subscriptions[0].customImage,
    'data:image/jpeg;base64,AAAA',
  );
  assert.equal(restored.settings?.reminderHour, 10);
  assert.equal(restored.settings?.reminderDaysBefore, 5);
  assert.equal(restored.settings?.reminderRepeatCount, 3);
  assert.equal(restored.settings?.language, 'en');
  assert.equal(restored.settings?.themeMode, 'light');

  assert.throws(() => parseBackupJson('not json'));
  assert.throws(() => parseBackupJson('{"hello":"world"}'));
});

test('dia 31 ajusta em fevereiro (28/29) e abril (30), recuperando dia 31 nos meses seguintes', () => {
  const sub31 = baseSub({ id: 'd31', billingDay: 31 });

  // Fevereiro 2026 (não bissexto) -> 28 fev
  const feb2026 = getNextPaymentDate(sub31, new Date(2026, 1, 10));
  assert.equal(feb2026.getMonth(), 1);
  assert.equal(feb2026.getDate(), 28);
  assert.equal(isBillingDayClamped(31, feb2026), true);

  // Depois de pago em fev 2026 -> recupera 31 mar 2026
  const afterFebPaid = getNextPaymentDate(
    { ...sub31, paidPeriods: ['2026-02'] },
    new Date(2026, 1, 28),
  );
  assert.equal(afterFebPaid.getMonth(), 2);
  assert.equal(afterFebPaid.getDate(), 31);
  assert.equal(isBillingDayClamped(31, afterFebPaid), false);

  // Abril 2026 (30 dias) -> 30 abr
  const apr2026 = getNextPaymentDate(sub31, new Date(2026, 3, 5));
  assert.equal(apr2026.getMonth(), 3);
  assert.equal(apr2026.getDate(), 30);
  assert.equal(isBillingDayClamped(31, apr2026), true);

  // Fevereiro 2028 (ano bissexto) -> 29 fev
  const feb2028 = getNextPaymentDate(sub31, new Date(2028, 1, 10));
  assert.equal(feb2028.getMonth(), 1);
  assert.equal(feb2028.getDate(), 29);
  assert.equal(isBillingDayClamped(31, feb2028), true);
});

test('getReminderSchedule agenda múltiplos avisos com antecedência configurável', () => {
  const now = new Date(2026, 11, 10, 8, 0, 0); // 10 dez 2026 08:00
  const sub = baseSub({ billingDay: 20 }); // vence 20 dez

  // 5 dias antes, 3 vezes -> 15 dez (5d), 18 dez (2d), 20 dez (0d) às 09:00
  const slots3 = getReminderSchedule(sub, 5, 3, 9, now);
  assert.equal(slots3.length, 3);
  assert.deepEqual(
    slots3.map((s) => s.triggerDate.getDate()),
    [15, 18, 20],
  );
  assert.deepEqual(
    slots3.map((s) => s.daysBeforeDue),
    [5, 2, 0],
  );

  // 0 dias (no próprio dia), 2 vezes -> 20 dez às 09:00 e às 13:00
  const slotsSameDay = getReminderSchedule(sub, 0, 2, 9, now);
  assert.equal(slotsSameDay.length, 2);
  assert.deepEqual(
    slotsSameDay.map((s) => s.triggerDate.getHours()),
    [9, 13],
  );
});

test('getDueUrgency classifica <=3 dias como urgent (vermelho) e 4..7 dias como warning (amarelo)', () => {
  const ref = new Date(2026, 11, 10); // 10 dez 2026

  assert.equal(getDueUrgency(baseSub({ billingDay: 10 }), ref), 'urgent'); // 0 dias
  assert.equal(getDueUrgency(baseSub({ billingDay: 13 }), ref), 'urgent'); // 3 dias
  assert.equal(getDueUrgency(baseSub({ billingDay: 14 }), ref), 'warning'); // 4 dias
  assert.equal(getDueUrgency(baseSub({ billingDay: 17 }), ref), 'warning'); // 7 dias
  assert.equal(getDueUrgency(baseSub({ billingDay: 18 }), ref), 'none'); // 8 dias
  assert.equal(
    getDueUrgency(baseSub({ billingDay: 12, paidPeriods: ['2026-12'] }), ref),
    'none',
  );
});

test('dívidas: Klarna 3x avança prestações, data +1 mês e liquida automaticamente na 3ª', () => {
  const klarna: DebtItem = {
    id: 'd1',
    creditor: 'Klarna',
    description: 'Ténis Nike',
    type: 'installment',
    totalAmount: 120,
    paidAmount: 40,
    totalInstallments: 3,
    paidInstallments: 1,
    nextDueDate: '2026-01-31',
    providerId: 'klarna',
    settled: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  assert.equal(getRemainingAmount(klarna), 80);

  // Paga 2ª prestação -> data ajusta 31 jan para 28 fev, faltam 40 €
  const after2 = applyInstallmentPayment(klarna);
  assert.equal(after2.paidInstallments, 2);
  assert.equal(after2.paidAmount, 80);
  assert.equal(after2.nextDueDate, '2026-02-28');
  assert.equal(after2.settled, false);

  // Paga 3ª prestação -> liquidada automaticamente
  const after3 = applyInstallmentPayment(after2);
  assert.equal(after3.paidInstallments, 3);
  assert.equal(after3.paidAmount, 120);
  assert.equal(after3.settled, true);
  assert.equal(getRemainingAmount(after3), 0);
});

test('dívidas a pessoas: pagamento parcial, totais, urgência e backup JSON', () => {
  const personDebt: DebtItem = {
    id: 'd2',
    creditor: 'João',
    description: 'Jantar sexta',
    type: 'person',
    totalAmount: 50,
    paidAmount: 0,
    nextDueDate: '2026-12-20',
    settled: false,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  };

  const ref = new Date(2026, 11, 18); // 2 dias antes -> urgent (vermelho)
  assert.equal(getDebtUrgency(personDebt, ref), 'urgent');

  const partial = applyPartialPayment(personDebt, 20);
  assert.equal(partial.paidAmount, 20);
  assert.equal(getRemainingAmount(partial), 30);
  assert.equal(partial.settled, false);

  const totals = calculateDebtTotals([partial]);
  assert.equal(totals.totalRemaining, 30);
  assert.equal(totals.peopleRemaining, 30);
  assert.equal(totals.installmentsRemaining, 0);

  const settings: AppSettings = {
    notificationsEnabled: true,
    reminderHour: 9,
    reminderDaysBefore: 2,
    reminderRepeatCount: 1,
    language: 'pt',
    themeMode: 'dark',
  };
  const json = createBackupJson([], settings, [partial]);
  const restored = parseBackupJson(json);
  assert.equal(restored.debts?.length, 1);
  assert.equal(restored.debts?.[0].creditor, 'João');
  assert.equal(restored.debts?.[0].paidAmount, 20);
});
