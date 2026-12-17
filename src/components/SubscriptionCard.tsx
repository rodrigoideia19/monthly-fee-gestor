import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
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
      {/* Linha principal: Avatar + Nome + Valor */}
      <View style={styles.topRow}>
        <ServiceAvatar
          category={subscription.category}
          presetId={subscription.presetId}
          customImage={subscription.customImage}
          size={46}
        />

        <View style={styles.infoColumn}>
          <Text style={styles.name} numberOfLines={1}>
            {subscription.name}
          </Text>

          <View style={styles.metaRow}>
            <View
              style={[styles.statusDot, { backgroundColor: statusMeta.color }]}
            />
            <Text style={styles.subtitle} numberOfLines={1}>
              {subscription.paymentMethod} · {subscription.status}
            </Text>
          </View>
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

      {/* Notas opcionais (se existirem) */}
      {Boolean(subscription.notes) && (
        <Text style={styles.notes} numberOfLines={1}>
          {subscription.notes}
        </Text>
      )}

      {/* Rodapé limpo: Data + Botão de estado pago */}
      <View style={styles.footerRow}>
        <View
          style={[
            styles.datePill,
            dueSoon && styles.datePillUrgent,
            paid && styles.datePillPaid,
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
              styles.dateText,
              dueSoon && styles.dateTextUrgent,
              paid && styles.dateTextPaid,
            ]}
            numberOfLines={1}
          >
            {dueSoon
              ? `${formatCountdownPT(daysUntil)} · ${formatShortDatePT(nextDate)}${clamped ? ` (dia ${subscription.billingDay})` : ''}`
              : paid
                ? `Pago · próx. ${formatShortDatePT(nextDate)}`
                : `${formatShortDatePT(nextDate)} (${daysUntil}d)${clamped ? ` · ajust. dia ${subscription.billingDay}` : ''}`}
          </Text>
        </View>

        <View style={styles.rightActions}>
          <Pressable
            onPress={handleTogglePaid}
            style={({ pressed }) => [
              styles.paidBtn,
              paid ? styles.paidBtnDone : styles.paidBtnPending,
              pressed && { opacity: 0.78 },
            ]}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={
              paid ? 'Mover para por vir' : 'Marcar como pago'
            }
          >
            <Ionicons
              name={paid ? 'arrow-undo-outline' : 'checkmark'}
              size={14}
              color={paid ? COLORS.textSecondary : COLORS.success}
            />
            <Text
              style={[
                styles.paidBtnText,
                paid ? styles.paidBtnTextDone : styles.paidBtnTextPending,
              ]}
            >
              {paid ? 'Desfazer' : 'Marcar pago'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => onDelete(subscription)}
            style={({ pressed }) => [
              styles.trashBtn,
              pressed && { opacity: 0.6 },
            ]}
            hitSlop={6}
            accessibilityLabel={`Apagar ${subscription.name}`}
          >
            <Ionicons name="trash-outline" size={16} color={COLORS.textMuted} />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 15,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 10,
  },
  cardDueSoon: {
    backgroundColor: COLORS.warningCardBg,
    borderColor: COLORS.warningBorder,
    borderWidth: 1.5,
  },
  cardPaid: {
    borderColor: COLORS.borderSubtle,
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
    gap: 4,
  },
  name: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    flexShrink: 1,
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
  notes: {
    color: COLORS.textMuted,
    fontSize: 12,
    marginTop: 10,
    paddingLeft: 58,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 13,
    paddingTop: 11,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderSubtle,
    gap: 8,
  },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: COLORS.surfaceElevated,
    flexShrink: 1,
  },
  datePillUrgent: {
    backgroundColor: COLORS.warningSoft,
  },
  datePillPaid: {
    backgroundColor: COLORS.successSoft,
  },
  dateText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
  },
  dateTextUrgent: {
    color: '#FDE68A',
  },
  dateTextPaid: {
    color: '#6EE7B7',
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  paidBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
  paidBtnPending: {
    backgroundColor: COLORS.successSoft,
    borderColor: COLORS.successBorder,
  },
  paidBtnDone: {
    backgroundColor: COLORS.surfaceElevated,
    borderColor: COLORS.border,
  },
  paidBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  paidBtnTextPending: {
    color: '#6EE7B7',
  },
  paidBtnTextDone: {
    color: COLORS.textSecondary,
  },
  trashBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
