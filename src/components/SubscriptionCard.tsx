import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSubscriptions } from '../context/SubscriptionsContext';
import { translatePaymentMethod } from '../i18n/translations';
import { STATUS_META } from '../theme/colors';
import type { Subscription } from '../types/subscription';
import { formatEuro, getMonthlyEquivalent } from '../utils/currency';
import {
  formatCountdown,
  formatShortDate,
  getDaysUntilNextPayment,
  getDueUrgency,
  getNextPaymentDate,
  isBillingDayClamped,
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
  const { colors, settings, t } = useSubscriptions();

  const paid = isPaidForCurrentPeriod(subscription);
  const urgency = getDueUrgency(subscription); // 'urgent' (<=3d), 'warning' (4-7d), 'none'
  const nextDate = getNextPaymentDate(subscription);
  const daysUntil = getDaysUntilNextPayment(subscription);
  const clamped = isBillingDayClamped(subscription.billingDay, nextDate);

  const statusMeta = STATUS_META[subscription.status];
  const monthlyEq = getMonthlyEquivalent(subscription);
  const formattedShortDate = formatShortDate(nextDate, settings.language);

  const handleTogglePaid = () => {
    if (Platform.OS !== 'web') {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    onTogglePaid(subscription);
  };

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
        : paid
          ? colors.borderSubtle
          : colors.border;

  const datePillBg = paid
    ? colors.successSoft
    : urgency === 'urgent'
      ? colors.dangerSoft
      : urgency === 'warning'
        ? colors.warningSoft
        : colors.surfaceElevated;

  const dateIconColor = paid
    ? colors.success
    : urgency === 'urgent'
      ? colors.danger
      : urgency === 'warning'
        ? colors.warning
        : colors.textSecondary;

  const dateTextColor = paid
    ? colors.successText
    : urgency === 'urgent'
      ? colors.dangerText
      : urgency === 'warning'
        ? colors.warningText
        : colors.textSecondary;

  const clampedSuffix = clamped
    ? ` (${t.adjustedFromDay(subscription.billingDay)})`
    : '';

  const dateLabel =
    urgency !== 'none'
      ? `${formatCountdown(daysUntil, settings.language)} · ${formattedShortDate}${clampedSuffix}`
      : paid
        ? `${t.paidNextPrefix} ${formattedShortDate}`
        : `${formattedShortDate} (${daysUntil}d)${clampedSuffix}`;

  return (
    <Pressable
      onPress={() => onEdit(subscription)}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: pressed ? colors.surfacePressed : cardBg,
          borderColor: cardBorder,
          borderWidth: urgency !== 'none' ? 1.5 : 1,
        },
      ]}
    >
      {/* Linha principal: Logótipo / Foto + Nome + Valor */}
      <View style={styles.topRow}>
        <ServiceAvatar
          category={subscription.category}
          presetId={subscription.presetId}
          customImage={subscription.customImage}
          size={46}
          colors={colors}
        />

        <View style={styles.infoColumn}>
          <Text
            style={[styles.name, { color: colors.textPrimary }]}
            numberOfLines={1}
          >
            {subscription.name}
          </Text>

          <View style={styles.metaRow}>
            <View
              style={[styles.statusDot, { backgroundColor: statusMeta.color }]}
            />
            <Text
              style={[styles.subtitle, { color: colors.textSecondary }]}
              numberOfLines={1}
            >
              {translatePaymentMethod(subscription.paymentMethod, t)} ·{' '}
              {t.statuses[subscription.status]}
            </Text>
          </View>
        </View>

        <View style={styles.priceColumn}>
          <Text style={[styles.amount, { color: colors.textPrimary }]}>
            {formatEuro(subscription.amount)}
          </Text>
          <Text style={[styles.cycleText, { color: colors.textMuted }]}>
            {subscription.billingCycle === 'annual'
              ? `${t.perYear} (${formatEuro(monthlyEq)}${t.perMonth})`
              : t.perMonth}
          </Text>
        </View>
      </View>

      {/* Notas opcionais */}
      {Boolean(subscription.notes) && (
        <Text
          style={[styles.notes, { color: colors.textMuted }]}
          numberOfLines={1}
        >
          {subscription.notes}
        </Text>
      )}

      {/* Rodapé limpo: Data + Botão de estado pago */}
      <View
        style={[styles.footerRow, { borderTopColor: colors.borderSubtle }]}
      >
        <View style={[styles.datePill, { backgroundColor: datePillBg }]}>
          <Ionicons
            name={
              paid
                ? 'checkmark-circle'
                : urgency !== 'none'
                  ? 'alarm-outline'
                  : 'calendar-outline'
            }
            size={13}
            color={dateIconColor}
          />
          <Text
            style={[styles.dateText, { color: dateTextColor }]}
            numberOfLines={1}
          >
            {dateLabel}
          </Text>
        </View>

        <View style={styles.rightActions}>
          <Pressable
            onPress={handleTogglePaid}
            style={({ pressed }) => [
              styles.paidBtn,
              {
                backgroundColor: paid
                  ? colors.surfaceElevated
                  : colors.successSoft,
                borderColor: paid ? colors.border : colors.successBorder,
                opacity: pressed ? 0.78 : 1,
              },
            ]}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={paid ? t.undoPaid : t.markPaid}
          >
            <Ionicons
              name={paid ? 'arrow-undo-outline' : 'checkmark'}
              size={14}
              color={paid ? colors.textSecondary : colors.success}
            />
            <Text
              style={[
                styles.paidBtnText,
                { color: paid ? colors.textSecondary : colors.successText },
              ]}
            >
              {paid ? t.undoPaid : t.markPaid}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => onDelete(subscription)}
            style={({ pressed }) => [
              styles.trashBtn,
              pressed && { opacity: 0.6 },
            ]}
            hitSlop={6}
            accessibilityLabel={`${t.delete} ${subscription.name}`}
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
  infoColumn: {
    flex: 1,
    gap: 4,
  },
  name: {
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
    fontSize: 12,
    flexShrink: 1,
  },
  priceColumn: {
    alignItems: 'flex-end',
  },
  amount: {
    fontSize: 17,
    fontWeight: '800',
  },
  cycleText: {
    fontSize: 11,
    marginTop: 1,
  },
  notes: {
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
    gap: 8,
  },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    flexShrink: 1,
  },
  dateText: {
    fontSize: 12,
    fontWeight: '600',
    flexShrink: 1,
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
  paidBtnText: {
    fontSize: 12,
    fontWeight: '700',
  },
  trashBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
