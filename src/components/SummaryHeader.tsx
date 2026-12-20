import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSubscriptions } from '../context/SubscriptionsContext';
import type { Subscription } from '../types/subscription';
import { formatEuro, type SubscriptionTotals } from '../utils/currency';
import {
  formatCountdown,
  getDaysUntilNextPayment,
  getDueUrgency,
} from '../utils/dates';

interface SummaryHeaderProps {
  totals: SubscriptionTotals;
  unpaidCount: number;
  dueSoonSubscriptions: Subscription[];
}

export const SummaryHeader: React.FC<SummaryHeaderProps> = ({
  totals,
  unpaidCount,
  dueSoonSubscriptions,
}) => {
  const { colors, settings, t } = useSubscriptions();

  const dueSoonTotal = dueSoonSubscriptions.reduce(
    (acc, sub) => acc + sub.amount,
    0,
  );
  const hasUrgent = dueSoonSubscriptions.some(
    (sub) => getDueUrgency(sub) === 'urgent',
  );
  const currentMonthTotal =
    totals.paidThisMonthAmount + totals.remainingMonthlyAmount;
  const paidRatio =
    currentMonthTotal > 0
      ? Math.min(1, totals.paidThisMonthAmount / currentMonthTotal)
      : 0;
  const isMonthSettled =
    currentMonthTotal > 0 && totals.remainingMonthlyAmount <= 0;

  return (
    <View style={styles.container}>
      {/* Cartão Principal */}
      <View
        style={[
          styles.heroCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.heroTopRow}>
          <Text style={[styles.heroLabel, { color: colors.textSecondary }]}>
            {t.monthlyTotal}
          </Text>
          <View
            style={[
              styles.countBadge,
              {
                backgroundColor:
                  unpaidCount > 0 ? colors.primarySoft : colors.successSoft,
              },
            ]}
          >
            <Text
              style={[
                styles.countBadgeText,
                {
                  color:
                    unpaidCount > 0 ? colors.primary : colors.successText,
                },
              ]}
            >
              {t.unpaidCountBadge(unpaidCount)}
            </Text>
          </View>
        </View>

        <Text style={[styles.heroAmount, { color: colors.textPrimary }]}>
          {formatEuro(totals.monthlyTotal)}
        </Text>

        {totals.annualCount > 0 && (
          <Text style={[styles.heroSubtext, { color: colors.textMuted }]}>
            {t.includesAnnual(totals.annualCount)}
          </Text>
        )}

        {/* Destaque: Falta pagar este mês */}
        <View
          style={[
            styles.remainingBox,
            {
              backgroundColor: isMonthSettled
                ? colors.successSoft
                : colors.surfaceElevated,
              borderColor: isMonthSettled
                ? colors.successBorder
                : colors.borderSubtle,
            },
          ]}
        >
          <View style={styles.remainingTopRow}>
            <View style={styles.remainingLabelWrap}>
              <Ionicons
                name={
                  isMonthSettled
                    ? 'checkmark-circle'
                    : 'hourglass-outline'
                }
                size={15}
                color={isMonthSettled ? colors.success : colors.primary}
              />
              <Text
                style={[
                  styles.remainingLabel,
                  {
                    color: isMonthSettled
                      ? colors.successText
                      : colors.textSecondary,
                  },
                ]}
              >
                {t.remainingThisMonth}
              </Text>
            </View>

            <Text
              style={[
                styles.remainingValue,
                {
                  color: isMonthSettled
                    ? colors.successText
                    : colors.textPrimary,
                },
              ]}
            >
              {formatEuro(totals.remainingMonthlyAmount)}
            </Text>
          </View>

          {currentMonthTotal > 0 && (
            <View
              style={[
                styles.progressTrack,
                { backgroundColor: colors.borderSubtle },
              ]}
            >
              <View
                style={[
                  styles.progressFill,
                  {
                    backgroundColor: colors.success,
                    width: `${Math.round(paidRatio * 100)}%`,
                  },
                ]}
              />
            </View>
          )}
        </View>

        <View
          style={[styles.metricsRow, { borderTopColor: colors.borderSubtle }]}
        >
          <View style={styles.metricBox}>
            <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
              {t.annualEstimated}
            </Text>
            <Text style={[styles.metricValue, { color: colors.textPrimary }]}>
              {formatEuro(totals.annualTotal)}
            </Text>
          </View>

          <View
            style={[
              styles.metricDivider,
              { backgroundColor: colors.borderSubtle },
            ]}
          />

          <View style={styles.metricBox}>
            <Text style={[styles.metricLabel, { color: colors.textMuted }]}>
              {t.paidThisMonth}
            </Text>
            <Text
              style={[
                styles.metricValue,
                {
                  color:
                    totals.paidThisMonthAmount > 0
                      ? colors.successText
                      : colors.textPrimary,
                },
              ]}
            >
              {formatEuro(totals.paidThisMonthAmount)}
            </Text>
          </View>
        </View>

        {totals.toCancelMonthlySavings > 0 && (
          <View
            style={[styles.savingsRow, { borderTopColor: colors.borderSubtle }]}
          >
            <Ionicons name="cut-outline" size={13} color={colors.danger} />
            <Text style={[styles.savingsText, { color: colors.dangerText }]}>
              {t.toCancelSavingsPrefix}{' '}
              <Text
                style={[styles.savingsBold, { color: colors.textPrimary }]}
              >
                {formatEuro(totals.toCancelMonthlySavings)}
                {t.perMonth}
              </Text>
            </Text>
          </View>
        )}
      </View>

      {/* Banner de aviso para próximos 7 dias (vermelho se algum ≤3 dias, amarelo se 4-7 dias) */}
      {dueSoonSubscriptions.length > 0 && (
        <View
          style={[
            styles.alertBanner,
            {
              backgroundColor: hasUrgent
                ? colors.dangerCardBg
                : colors.warningCardBg,
              borderColor: hasUrgent
                ? colors.dangerBorder
                : colors.warningBorder,
            },
          ]}
        >
          <View style={styles.alertTopRow}>
            <View style={styles.alertTitleRow}>
              <Ionicons
                name="alarm-outline"
                size={16}
                color={hasUrgent ? colors.danger : colors.warning}
              />
              <Text
                style={[
                  styles.alertTitle,
                  { color: hasUrgent ? colors.dangerText : colors.warningText },
                ]}
              >
                {t.upcoming7DaysBanner(dueSoonSubscriptions.length)}
              </Text>
            </View>
            <Text
              style={[
                styles.alertTotal,
                { color: hasUrgent ? colors.danger : colors.warning },
              ]}
            >
              {formatEuro(dueSoonTotal)}
            </Text>
          </View>

          <View
            style={[
              styles.alertItems,
              {
                borderTopColor: hasUrgent
                  ? 'rgba(239, 68, 68, 0.22)'
                  : 'rgba(245, 158, 11, 0.22)',
              },
            ]}
          >
            {dueSoonSubscriptions.slice(0, 4).map((sub) => {
              const days = getDaysUntilNextPayment(sub);
              const isItemUrgent = days <= 3;
              return (
                <View key={sub.id} style={styles.alertItemRow}>
                  <View style={styles.alertNameWrap}>
                    <View
                      style={[
                        styles.urgencyDot,
                        {
                          backgroundColor: isItemUrgent
                            ? colors.danger
                            : colors.warning,
                        },
                      ]}
                    />
                    <Text
                      style={[
                        styles.alertItemName,
                        { color: colors.textPrimary },
                      ]}
                      numberOfLines={1}
                    >
                      {sub.name}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.alertItemMeta,
                      {
                        color: isItemUrgent
                          ? colors.dangerText
                          : colors.warningText,
                      },
                    ]}
                  >
                    {formatEuro(sub.amount)} ·{' '}
                    {formatCountdown(days, settings.language)}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 12,
    marginBottom: 12,
  },
  heroCard: {
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  heroLabel: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  countBadge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  countBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  heroAmount: {
    fontSize: 38,
    fontWeight: '800',
    letterSpacing: -1,
  },
  heroSubtext: {
    fontSize: 12,
    marginTop: 2,
  },
  remainingBox: {
    marginTop: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 15,
    borderWidth: 1,
    gap: 8,
  },
  remainingTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  remainingLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  remainingLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  remainingValue: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  progressTrack: {
    height: 5,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  metricBox: {
    flex: 1,
  },
  metricDivider: {
    width: 1,
    height: 32,
    marginHorizontal: 16,
  },
  metricLabel: {
    fontSize: 12,
    marginBottom: 3,
  },
  metricValue: {
    fontSize: 17,
    fontWeight: '700',
  },
  savingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  savingsText: {
    fontSize: 12,
  },
  savingsBold: {
    fontWeight: '700',
  },
  alertBanner: {
    borderRadius: 18,
    padding: 14,
    borderWidth: 1.5,
    gap: 8,
  },
  alertTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  alertTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    flex: 1,
  },
  alertTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  alertTotal: {
    fontSize: 13,
    fontWeight: '800',
  },
  alertItems: {
    gap: 5,
    paddingTop: 7,
    borderTopWidth: 1,
  },
  alertItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  alertNameWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  urgencyDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  alertItemName: {
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  alertItemMeta: {
    fontSize: 12,
    fontWeight: '600',
  },
});
