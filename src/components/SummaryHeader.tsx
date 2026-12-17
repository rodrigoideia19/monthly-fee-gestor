import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/colors';
import type { Subscription } from '../types/subscription';
import { formatEuro, type SubscriptionTotals } from '../utils/currency';
import { formatCountdownPT, getDaysUntilNextPayment } from '../utils/dates';

interface SummaryHeaderProps {
  totals: SubscriptionTotals;
  totalCount: number;
  dueSoonSubscriptions: Subscription[];
}

export const SummaryHeader: React.FC<SummaryHeaderProps> = ({
  totals,
  totalCount,
  dueSoonSubscriptions,
}) => {
  const dueSoonTotal = dueSoonSubscriptions.reduce(
    (acc, sub) => acc + sub.amount,
    0,
  );

  return (
    <View style={styles.container}>
      {/* Cartão Principal Minimalista */}
      <View style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <Text style={styles.heroLabel}>Total mensal</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>
              {totalCount} {totalCount === 1 ? 'ativa' : 'ativas'}
            </Text>
          </View>
        </View>

        <Text style={styles.heroAmount}>{formatEuro(totals.monthlyTotal)}</Text>

        {totals.annualCount > 0 && (
          <Text style={styles.heroSubtext}>
            Inclui {totals.annualCount}{' '}
            {totals.annualCount === 1
              ? 'anual (÷12)'
              : 'anuais (÷12)'}
          </Text>
        )}

        <View style={styles.metricsRow}>
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>Anual estimado</Text>
            <Text style={styles.metricValue}>
              {formatEuro(totals.annualTotal)}
            </Text>
          </View>

          <View style={styles.metricDivider} />

          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>Por pagar este mês</Text>
            <Text style={styles.metricValue}>
              {formatEuro(totals.remainingMonthlyAmount)}
            </Text>
          </View>
        </View>

        {totals.toCancelMonthlySavings > 0 && (
          <View style={styles.savingsRow}>
            <Ionicons name="cut-outline" size={13} color={COLORS.danger} />
            <Text style={styles.savingsText}>
              A cancelar: poupança de{' '}
              <Text style={styles.savingsBold}>
                {formatEuro(totals.toCancelMonthlySavings)}/mês
              </Text>
            </Text>
          </View>
        )}
      </View>

      {/* Aviso compacto para próximos 3 dias */}
      {dueSoonSubscriptions.length > 0 && (
        <View style={styles.alertBanner}>
          <View style={styles.alertTopRow}>
            <View style={styles.alertTitleRow}>
              <Ionicons name="alarm-outline" size={16} color={COLORS.warning} />
              <Text style={styles.alertTitle}>
                {dueSoonSubscriptions.length === 1
                  ? '1 pagamento nos próximos 3 dias'
                  : `${dueSoonSubscriptions.length} pagamentos nos próximos 3 dias`}
              </Text>
            </View>
            <Text style={styles.alertTotal}>{formatEuro(dueSoonTotal)}</Text>
          </View>

          <View style={styles.alertItems}>
            {dueSoonSubscriptions.slice(0, 3).map((sub) => (
              <View key={sub.id} style={styles.alertItemRow}>
                <Text style={styles.alertItemName} numberOfLines={1}>
                  {sub.name}
                </Text>
                <Text style={styles.alertItemMeta}>
                  {formatEuro(sub.amount)} ·{' '}
                  {formatCountdownPT(getDaysUntilNextPayment(sub))}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 12,
    marginBottom: 16,
  },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  heroLabel: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  countBadge: {
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  countBadgeText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  heroAmount: {
    color: COLORS.textPrimary,
    fontSize: 38,
    fontWeight: '800',
    letterSpacing: -1,
  },
  heroSubtext: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 18,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  metricBox: {
    flex: 1,
  },
  metricDivider: {
    width: 1,
    height: 32,
    backgroundColor: COLORS.borderSubtle,
    marginHorizontal: 16,
  },
  metricLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginBottom: 3,
  },
  metricValue: {
    color: COLORS.textPrimary,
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
    borderTopColor: COLORS.borderSubtle,
  },
  savingsText: {
    color: '#FCA5A5',
    fontSize: 12,
  },
  savingsBold: {
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  alertBanner: {
    backgroundColor: COLORS.warningCardBg,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.warningBorder,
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
    color: '#FDE68A',
    fontSize: 13,
    fontWeight: '700',
  },
  alertTotal: {
    color: COLORS.warning,
    fontSize: 13,
    fontWeight: '800',
  },
  alertItems: {
    gap: 4,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(245, 158, 11, 0.18)',
  },
  alertItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  alertItemName: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  alertItemMeta: {
    color: '#FCD34D',
    fontSize: 12,
    fontWeight: '600',
  },
});
