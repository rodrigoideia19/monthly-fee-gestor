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
      {/* Cartão Principal: Total Mensal */}
      <View style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <View style={styles.heroLabelRow}>
            <View style={styles.heroIconWrap}>
              <Ionicons name="wallet-outline" size={18} color={COLORS.primary} />
            </View>
            <Text style={styles.heroLabel}>Total mensal estimado</Text>
          </View>
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>
              {totalCount} {totalCount === 1 ? 'ativa' : 'ativas'}
            </Text>
          </View>
        </View>

        <Text style={styles.heroAmount}>{formatEuro(totals.monthlyTotal)}</Text>

        {totals.annualCount > 0 ? (
          <Text style={styles.heroSubtext}>
            Inclui {totals.annualCount}{' '}
            {totals.annualCount === 1
              ? 'subscrição anual (÷12)'
              : 'subscrições anuais (÷12)'}
          </Text>
        ) : (
          <Text style={styles.heroSubtext}>
            Todas as tuas despesas fixas num só lugar
          </Text>
        )}

        <View style={styles.metricsRow}>
          <View style={styles.metricBox}>
            <Text style={styles.metricLabel}>Total anual estimado</Text>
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
            <Text style={styles.metricHint}>
              {totals.paidThisMonthCount}/{totalCount} pagas
            </Text>
          </View>
        </View>

        {totals.toCancelMonthlySavings > 0 && (
          <View style={styles.savingsStrip}>
            <Ionicons
              name="cut-outline"
              size={14}
              color={COLORS.danger}
            />
            <Text style={styles.savingsText}>
              Marcadas &quot;A cancelar&quot;: poupança de{' '}
              <Text style={styles.savingsBold}>
                {formatEuro(totals.toCancelMonthlySavings)}/mês
              </Text>
            </Text>
          </View>
        )}
      </View>

      {/* Banner de Alerta: Pagamentos nos próximos 3 dias */}
      {dueSoonSubscriptions.length > 0 && (
        <View style={styles.alertBanner}>
          <View style={styles.alertHeader}>
            <View style={styles.alertIconWrap}>
              <Ionicons
                name="notifications-outline"
                size={18}
                color={COLORS.warning}
              />
            </View>
            <View style={styles.alertHeaderText}>
              <Text style={styles.alertTitle}>
                {dueSoonSubscriptions.length === 1
                  ? '1 pagamento nos próximos 3 dias'
                  : `${dueSoonSubscriptions.length} pagamentos nos próximos 3 dias`}
              </Text>
              <Text style={styles.alertSubtitle}>
                Total imediato: {formatEuro(dueSoonTotal)}
              </Text>
            </View>
          </View>

          <View style={styles.alertList}>
            {dueSoonSubscriptions.slice(0, 3).map((sub) => {
              const days = getDaysUntilNextPayment(sub);
              return (
                <View key={sub.id} style={styles.alertItemRow}>
                  <Text style={styles.alertItemName} numberOfLines={1}>
                    • {sub.name}
                  </Text>
                  <Text style={styles.alertItemRight}>
                    {formatEuro(sub.amount)} · {formatCountdownPT(days)}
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
    marginBottom: 16,
  },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  heroLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroLabel: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  countBadge: {
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  countBadgeText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  heroAmount: {
    color: COLORS.textPrimary,
    fontSize: 36,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  heroSubtext: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 4,
  },
  metricsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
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
    alignSelf: 'stretch',
    backgroundColor: COLORS.borderSubtle,
    marginHorizontal: 14,
  },
  metricLabel: {
    color: COLORS.textMuted,
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 4,
  },
  metricValue: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  metricHint: {
    color: COLORS.success,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  savingsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
  },
  savingsText: {
    color: '#FCA5A5',
    fontSize: 12,
    flex: 1,
  },
  savingsBold: {
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  alertBanner: {
    backgroundColor: COLORS.warningCardBg,
    borderRadius: 18,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.warningBorder,
  },
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  alertIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: COLORS.warningSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertHeaderText: {
    flex: 1,
  },
  alertTitle: {
    color: '#FDE68A',
    fontSize: 14,
    fontWeight: '700',
  },
  alertSubtitle: {
    color: '#F59E0B',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 1,
  },
  alertList: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(245, 158, 11, 0.2)',
    gap: 5,
  },
  alertItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  alertItemName: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  alertItemRight: {
    color: '#FCD34D',
    fontSize: 12,
    fontWeight: '600',
  },
});
