import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { Image, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSubscriptions } from '../context/SubscriptionsContext';
import { getDebtProviderById } from '../data/debtProviders';
import { translatePaymentMethod } from '../i18n/translations';
import type { DebtItem } from '../types/debt';
import { formatEuro } from '../utils/currency';
import {
  formatDebtDueLabel,
  getCreditorInitials,
  getDebtProgressRatio,
  getDebtUrgency,
  getNextInstallmentAmount,
  getRemainingAmount,
} from '../utils/debts';

interface DebtCardProps {
  debt: DebtItem;
  onEdit: (debt: DebtItem) => void;
  onDelete: (debt: DebtItem) => void;
  onPayNextInstallment: (debt: DebtItem) => void;
  onOpenPartialPay: (debt: DebtItem) => void;
  onToggleSettle: (debt: DebtItem) => void;
}

export const DebtCard: React.FC<DebtCardProps> = ({
  debt,
  onEdit,
  onDelete,
  onPayNextInstallment,
  onOpenPartialPay,
  onToggleSettle,
}) => {
  const { colors, settings, t } = useSubscriptions();

  const provider = getDebtProviderById(debt.providerId);
  const remaining = getRemainingAmount(debt);
  const urgency = getDebtUrgency(debt);
  const dueLabel = formatDebtDueLabel(debt, settings.language);
  const progress = getDebtProgressRatio(debt);

  const isInstallment =
    debt.type === 'installment' &&
    Boolean(debt.totalInstallments) &&
    (debt.totalInstallments ?? 0) > 1;
  const totalInst = debt.totalInstallments ?? 1;
  const paidInst = debt.paidInstallments ?? 0;
  const nextInstAmount = getNextInstallmentAmount(debt);

  const cardBg =
    urgency === 'urgent'
      ? colors.dangerCardBg
      : urgency === 'warning'
        ? colors.warningCardBg
        : colors.surface;

  const cardBorder =
    urgency === 'urgent'
      ? colors.dangerBorder
      : urgency === 'warning'
        ? colors.warningBorder
        : debt.settled
          ? colors.borderSubtle
          : colors.border;

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  return (
    <Pressable
      onPress={() => onEdit(debt)}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: pressed ? colors.surfacePressed : cardBg,
          borderColor: cardBorder,
          borderWidth: urgency !== 'none' ? 1.5 : 1,
        },
      ]}
    >
      {/* Linha principal */}
      <View style={styles.topRow}>
        {provider ? (
          <Image
            source={provider.logo}
            style={[
              styles.avatarImg,
              {
                borderColor: colors.borderSubtle,
                backgroundColor: colors.surfaceElevated,
              },
            ]}
            resizeMode="cover"
          />
        ) : debt.type === 'installment' ? (
          <View
            style={[
              styles.avatarBox,
              { backgroundColor: colors.primarySoft },
            ]}
          >
            <Ionicons name="card-outline" size={21} color={colors.primary} />
          </View>
        ) : (
          <View
            style={[styles.avatarBox, { backgroundColor: colors.infoSoft }]}
          >
            <Text style={[styles.initialsText, { color: colors.info }]}>
              {getCreditorInitials(debt.creditor)}
            </Text>
          </View>
        )}

        <View style={styles.infoCol}>
          <Text
            style={[styles.creditor, { color: colors.textPrimary }]}
            numberOfLines={1}
          >
            {debt.creditor}
          </Text>
          <Text
            style={[styles.subline, { color: colors.textSecondary }]}
            numberOfLines={1}
          >
            {[
              debt.description,
              debt.paymentMethod
                ? translatePaymentMethod(debt.paymentMethod, t)
                : undefined,
            ]
              .filter(Boolean)
              .join(' · ') ||
              (debt.type === 'installment'
                ? t.debtTypeInstallment
                : t.debtTypePerson)}
          </Text>
        </View>

        <View style={styles.amountCol}>
          <Text
            style={[
              styles.amountMain,
              {
                color: debt.settled ? colors.successText : colors.textPrimary,
              },
            ]}
          >
            {debt.settled ? formatEuro(debt.totalAmount) : formatEuro(remaining)}
          </Text>
          {!debt.settled && (debt.paidAmount > 0 || isInstallment) && (
            <Text style={[styles.amountSub, { color: colors.textMuted }]}>
              / {formatEuro(debt.totalAmount)}
            </Text>
          )}
        </View>
      </View>

      {/* Progresso visual (prestações segmentadas ou barra contínua se pagamento parcial) */}
      {isInstallment ? (
        <View style={styles.progressSection}>
          {totalInst <= 12 ? (
            <View style={styles.segmentsRow}>
              {Array.from({ length: totalInst }).map((_, idx) => {
                const filled = debt.settled || idx < paidInst;
                return (
                  <View
                    key={idx}
                    style={[
                      styles.segmentBar,
                      {
                        backgroundColor: filled
                          ? colors.success
                          : colors.surfaceElevated,
                      },
                    ]}
                  />
                );
              })}
            </View>
          ) : (
            <View
              style={[
                styles.trackBar,
                { backgroundColor: colors.surfaceElevated },
              ]}
            >
              <View
                style={[
                  styles.fillBar,
                  {
                    backgroundColor: colors.success,
                    width: `${Math.round(progress * 100)}%`,
                  },
                ]}
              />
            </View>
          )}
          <Text style={[styles.progressLabel, { color: colors.textMuted }]}>
            {t.debtsInstallmentsProgress(
              debt.settled ? totalInst : paidInst,
              totalInst,
            )}
          </Text>
        </View>
      ) : (
        !debt.settled &&
        debt.paidAmount > 0 && (
          <View style={styles.progressSection}>
            <View
              style={[
                styles.trackBar,
                { backgroundColor: colors.surfaceElevated },
              ]}
            >
              <View
                style={[
                  styles.fillBar,
                  {
                    backgroundColor: colors.success,
                    width: `${Math.max(5, Math.round(progress * 100))}%`,
                  },
                ]}
              />
            </View>
            <Text style={[styles.progressLabel, { color: colors.textMuted }]}>
              {t.debtsPaidOfTotal(
                formatEuro(debt.paidAmount),
                formatEuro(debt.totalAmount),
              )}
            </Text>
          </View>
        )
      )}

      {/* Rodapé: Data / Estado + Ações rápidas */}
      <View
        style={[styles.footerRow, { borderTopColor: colors.borderSubtle }]}
      >
        {debt.settled ? (
          <View
            style={[styles.pill, { backgroundColor: colors.successSoft }]}
          >
            <Ionicons
              name="checkmark-circle"
              size={13}
              color={colors.success}
            />
            <Text style={[styles.pillText, { color: colors.successText }]}>
              {t.debtsSettledBadge}
            </Text>
          </View>
        ) : dueLabel ? (
          <View
            style={[
              styles.pill,
              {
                backgroundColor:
                  urgency === 'urgent'
                    ? colors.dangerSoft
                    : urgency === 'warning'
                      ? colors.warningSoft
                      : colors.surfaceElevated,
              },
            ]}
          >
            <Ionicons
              name={urgency !== 'none' ? 'alarm-outline' : 'calendar-outline'}
              size={13}
              color={
                urgency === 'urgent'
                  ? colors.danger
                  : urgency === 'warning'
                    ? colors.warning
                    : colors.textSecondary
              }
            />
            <Text
              style={[
                styles.pillText,
                {
                  color:
                    urgency === 'urgent'
                      ? colors.dangerText
                      : urgency === 'warning'
                        ? colors.warningText
                        : colors.textSecondary,
                },
              ]}
              numberOfLines={1}
            >
              {dueLabel}
            </Text>
          </View>
        ) : (
          <View
            style={[styles.pill, { backgroundColor: colors.surfaceElevated }]}
          >
            <Ionicons
              name={
                debt.type === 'installment' ? 'layers-outline' : 'person-outline'
              }
              size={12}
              color={colors.textSecondary}
            />
            <Text style={[styles.pillText, { color: colors.textSecondary }]}>
              {debt.type === 'installment'
                ? t.debtTypeInstallment
                : t.debtTypePerson}
            </Text>
          </View>
        )}

        <View style={styles.actionsRow}>
          {debt.settled ? (
            <Pressable
              onPress={() => {
                triggerHaptic();
                onToggleSettle(debt);
              }}
              style={({ pressed }) => [
                styles.actionBtn,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              <Ionicons
                name="arrow-undo-outline"
                size={14}
                color={colors.textSecondary}
              />
              <Text
                style={[styles.actionBtnText, { color: colors.textSecondary }]}
              >
                {t.undoPaid}
              </Text>
            </Pressable>
          ) : isInstallment ? (
            <Pressable
              onPress={() => {
                triggerHaptic();
                onPayNextInstallment(debt);
              }}
              style={({ pressed }) => [
                styles.actionBtn,
                {
                  backgroundColor: colors.successSoft,
                  borderColor: colors.successBorder,
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              <Ionicons name="checkmark" size={14} color={colors.success} />
              <Text
                style={[styles.actionBtnText, { color: colors.successText }]}
              >
                {t.debtsPayInstallmentBtn(
                  paidInst + 1,
                  totalInst,
                  formatEuro(nextInstAmount),
                )}
              </Text>
            </Pressable>
          ) : (
            <>
              <Pressable
                onPress={() => onOpenPartialPay(debt)}
                style={({ pressed }) => [
                  styles.actionBtn,
                  {
                    backgroundColor: colors.primarySoft,
                    borderColor: colors.primaryBorder,
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
              >
                <Text style={[styles.actionBtnText, { color: colors.primary }]}>
                  {t.debtsPayPartialBtn}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  triggerHaptic();
                  onToggleSettle(debt);
                }}
                style={({ pressed }) => [
                  styles.actionBtn,
                  {
                    backgroundColor: colors.successSoft,
                    borderColor: colors.successBorder,
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
              >
                <Ionicons name="checkmark" size={14} color={colors.success} />
                <Text
                  style={[styles.actionBtnText, { color: colors.successText }]}
                >
                  {t.debtsSettleBtn}
                </Text>
              </Pressable>
            </>
          )}

          <Pressable
            onPress={() => onDelete(debt)}
            style={({ pressed }) => [
              styles.trashBtn,
              pressed && { opacity: 0.6 },
            ]}
            hitSlop={6}
            accessibilityLabel={`${t.delete} ${debt.creditor}`}
          >
            <Ionicons
              name="trash-outline"
              size={16}
              color={colors.textMuted}
            />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    padding: 15,
    marginBottom: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarImg: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
  },
  avatarBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialsText: {
    fontSize: 15,
    fontWeight: '800',
  },
  infoCol: {
    flex: 1,
    gap: 3,
  },
  creditor: {
    fontSize: 16,
    fontWeight: '700',
  },
  subline: {
    fontSize: 12,
  },
  amountCol: {
    alignItems: 'flex-end',
  },
  amountMain: {
    fontSize: 17,
    fontWeight: '800',
  },
  amountSub: {
    fontSize: 11,
    marginTop: 1,
  },
  progressSection: {
    marginTop: 12,
    gap: 5,
  },
  segmentsRow: {
    flexDirection: 'row',
    gap: 5,
  },
  segmentBar: {
    flex: 1,
    height: 6,
    borderRadius: 999,
  },
  trackBar: {
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  fillBar: {
    height: '100%',
    borderRadius: 999,
  },
  progressLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 11,
    borderTopWidth: 1,
    gap: 8,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    flexShrink: 1,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  trashBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
