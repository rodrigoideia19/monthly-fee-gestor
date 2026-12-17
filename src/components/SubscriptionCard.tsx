import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { COLORS, STATUS_META } from '../theme/colors';
import type { Subscription } from '../types/subscription';
import { formatEuro, getMonthlyEquivalent } from '../utils/currency';
import {
  formatCountdownPT,
  formatShortDatePT,
  getDaysUntilNextPayment,
  getNextPaymentDate,
  isBillingDayClamped,
  isDueWithinDays,
  isPaidForCurrentPeriod,
} from '../utils/dates';
import { ServiceAvatar } from './ServiceAvatar';

interface SubscriptionCardProps {
  subscription: Subscription;
  onTogglePaid: (subscription: Subscription) => void;
  onEdit: (subscription: Subscription) => void;
  onDelete: (subscription: Subscription) => void;
}

export const SubscriptionCard: React.FC<SubscriptionCardProps> = ({
  subscription,
  onTogglePaid,
  onEdit,
  onDelete,
}) => {
  const paid = isPaidForCurrentPeriod(subscription);
  const dueSoon = isDueWithinDays(subscription, 3);
  const nextDate = getNextPaymentDate(subscription);
  const daysUntil = getDaysUntilNextPayment(subscription);
  const clamped = isBillingDayClamped(subscription.billingDay, nextDate);

  const statusMeta = STATUS_META[subscription.status];
  const monthlyEq = getMonthlyEquivalent(subscription);

  const handleTogglePaid = () => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onTogglePaid(subscription);
  };

  const paidLabel =
    subscription.billingCycle === 'annual'
      ? 'Pago este ano'
      : 'Pago este mês';

  return (
    <Pressable
      onPress={() => onEdit(subscription)}
      style={({ pressed }) => [
        styles.card,
        dueSoon && styles.cardDueSoon,
        paid && styles.cardPaid,
        pressed && styles.cardPressed,
      ]}
    >
      {/* Topo do cartão */}
      <View style={styles.topRow}>
        <ServiceAvatar
          category={subscription.category}
          presetId={subscription.presetId}
          customImage={subscription.customImage}
          size={44}
        />

        <View style={styles.infoColumn}>
          <View style={styles.titleRow}>
            <Text style={styles.name} numberOfLines={1}>
              {subscription.name}
            </Text>
          </View>
          <Text style={styles.subtitle} numberOfLines={1}>
            {subscription.category} · {subscription.paymentMethod}
          </Text>
        </View>

        <View style={styles.priceColumn}>
          <Text style={styles.amount}>{formatEuro(subscription.amount)}</Text>
          <Text style={styles.cycleText}>
            {subscription.billingCycle === 'annual'
              ? `/ano (${formatEuro(monthlyEq)}/mês)`
              : '/mês'}
          </Text>
        </View>
      </View>

      {/* Linha de Badges: Data / Urgência / Estado */}
      <View style={styles.badgesRow}>
        <View
          style={[
            styles.dateBadge,
            dueSoon && styles.dateBadgeUrgent,
            paid && styles.dateBadgePaid,
          ]}
        >
          <Ionicons
            name={
              paid
                ? 'checkmark-circle'
                : dueSoon
                  ? 'alarm-outline'
                  : 'calendar-outline'
            }
            size={13}
            color={
              paid
                ? COLORS.success
                : dueSoon
                  ? COLORS.warning
                  : COLORS.textSecondary
            }
          />
          <Text
            style={[
              styles.dateBadgeText,
              dueSoon && styles.dateBadgeTextUrgent,
              paid && styles.dateBadgeTextPaid,
            ]}
          >
            {dueSoon
              ? `${formatCountdownPT(daysUntil)} · ${formatShortDatePT(nextDate)}${clamped ? ` (ajust. dia ${subscription.billingDay})` : ''}`
              : paid
                ? `Próx. ${formatShortDatePT(nextDate)}${clamped ? ` (ajust. dia ${subscription.billingDay})` : ''}`
                : `Dia ${formatShortDatePT(nextDate)} (${daysUntil}d)${clamped ? ` · ajust. dia ${subscription.billingDay}` : ''}`}
          </Text>
        </View>

        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: statusMeta.bg,
              borderColor: statusMeta.border,
            },
          ]}
        >
          <Ionicons name={statusMeta.icon} size={12} color={statusMeta.color} />
          <Text style={[styles.statusBadgeText, { color: statusMeta.color }]}>
            {subscription.status}
          </Text>
        </View>
      </View>

      {/* Notas opcionais */}
      {Boolean(subscription.notes) && (
        <Text style={styles.notes} numberOfLines={2}>
          {subscription.notes}
        </Text>
      )}

      {/* Ações rápidas */}
      <View style={styles.actionsRow}>
        <Pressable
          onPress={handleTogglePaid}
          style={({ pressed }) => [
            styles.paidButton,
            paid ? styles.paidButtonActive : styles.paidButtonIdle,
            pressed && { opacity: 0.8 },
          ]}
          accessibilityRole="button"
          accessibilityLabel={
            paid ? 'Desmarcar como pago' : 'Marcar como pago este mês'
          }
        >
          <Ionicons
            name={paid ? 'checkmark-circle' : 'ellipse-outline'}
            size={16}
            color={paid ? COLORS.success : COLORS.textSecondary}
          />
          <Text
            style={[
              styles.paidButtonText,
              paid && styles.paidButtonTextActive,
            ]}
          >
            {paid ? paidLabel : 'Marcar pago este mês'}
          </Text>
        </Pressable>

        <View style={styles.iconActions}>
          <Pressable
            onPress={() => onEdit(subscription)}
            style={({ pressed }) => [
              styles.iconActionBtn,
              pressed && styles.iconActionBtnPressed,
            ]}
            hitSlop={6}
            accessibilityLabel={`Editar ${subscription.name}`}
          >
            <Ionicons
              name="create-outline"
              size={18}
              color={COLORS.textSecondary}
            />
          </Pressable>

          <Pressable
            onPress={() => onDelete(subscription)}
            style={({ pressed }) => [
              styles.iconActionBtn,
              styles.deleteBtn,
              pressed && styles.iconActionBtnPressed,
            ]}
            hitSlop={6}
            accessibilityLabel={`Apagar ${subscription.name}`}
          >
            <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  cardDueSoon: {
    backgroundColor: COLORS.warningCardBg,
    borderColor: COLORS.warningBorder,
    borderWidth: 1.5,
  },
  cardPaid: {
    borderColor: COLORS.successBorder,
    opacity: 0.92,
  },
  cardPressed: {
    backgroundColor: COLORS.surfacePressed,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoColumn: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  name: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '700',
    flexShrink: 1,
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  priceColumn: {
    alignItems: 'flex-end',
  },
  amount: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '800',
  },
  cycleText: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 1,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  dateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  dateBadgeUrgent: {
    backgroundColor: COLORS.warningSoft,
    borderColor: COLORS.warningBorder,
  },
  dateBadgePaid: {
    backgroundColor: COLORS.successSoft,
    borderColor: COLORS.successBorder,
  },
  dateBadgeText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  dateBadgeTextUrgent: {
    color: '#FDE68A',
  },
  dateBadgeTextPaid: {
    color: '#6EE7B7',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  notes: {
    color: COLORS.textSecondary,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
    gap: 10,
  },
  paidButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 11,
    borderWidth: 1,
  },
  paidButtonIdle: {
    backgroundColor: COLORS.surfaceElevated,
    borderColor: COLORS.border,
  },
  paidButtonActive: {
    backgroundColor: COLORS.successSoft,
    borderColor: COLORS.successBorder,
  },
  paidButtonText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  paidButtonTextActive: {
    color: '#6EE7B7',
  },
  iconActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconActionBtn: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: {
    borderColor: COLORS.dangerBorder,
    backgroundColor: COLORS.dangerSoft,
  },
  iconActionBtnPressed: {
    opacity: 0.7,
  },
});
