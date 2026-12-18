import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSubscriptions } from '../context/SubscriptionsContext';
import type { DebtItem } from '../types/debt';
import { formatEuro, parseEuroInput } from '../utils/currency';
import { getRemainingAmount, roundEuro } from '../utils/debts';

interface PartialPaymentModalProps {
  debt: DebtItem | null;
  onClose: () => void;
  onConfirm: (debtId: string, amount: number) => Promise<void>;
}

export const PartialPaymentModal: React.FC<PartialPaymentModalProps> = ({
  debt,
  onClose,
  onConfirm,
}) => {
  const { colors, t } = useSubscriptions();
  const [amountText, setAmountText] = useState('');
  const [saving, setSaving] = useState(false);

  const remaining = debt ? getRemainingAmount(debt) : 0;

  useEffect(() => {
    if (debt) {
      setAmountText('');
    }
  }, [debt]);

  const handleQuickFill = (ratio: number) => {
    const val = roundEuro(remaining * ratio);
    setAmountText(val.toFixed(2).replace('.', ','));
  };

  const handleConfirm = async (overrideAmount?: number) => {
    if (!debt) return;
    const val =
      overrideAmount !== undefined ? overrideAmount : parseEuroInput(amountText);
    if (!Number.isFinite(val) || val <= 0) {
      Alert.alert(t.validationAmountTitle, t.validationAmountInvalid);
      return;
    }

    try {
      setSaving(true);
      await onConfirm(debt.id, val);
      if (Platform.OS !== 'web') {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={Boolean(debt)}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />

        <View
          style={[
            styles.dialog,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.header}>
            <View style={styles.flex}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>
                {t.debtPartialModalTitle} · {debt?.creditor}
              </Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                {t.debtPartialRemainingHint(formatEuro(remaining))}
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={20} color={colors.textMuted} />
            </Pressable>
          </View>

          <Text style={[styles.label, { color: colors.textSecondary }]}>
            {t.debtPartialAmountLabel}
          </Text>

          <View
            style={[
              styles.inputWrap,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
              },
            ]}
          >
            <TextInput
              value={amountText}
              onChangeText={setAmountText}
              placeholder="0,00"
              placeholderTextColor={colors.textMuted}
              keyboardType="decimal-pad"
              autoFocus
              style={[styles.input, { color: colors.textPrimary }]}
            />
            <Text style={[styles.euro, { color: colors.textSecondary }]}>€</Text>
          </View>

          <View style={styles.quickRow}>
            {[
              { label: '25%', ratio: 0.25 },
              { label: '50%', ratio: 0.5 },
              { label: t.debtPartialFullBtn, ratio: 1 },
            ].map((chip) => (
              <Pressable
                key={chip.label}
                onPress={() => handleQuickFill(chip.ratio)}
                style={[
                  styles.quickChip,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text
                  style={[styles.quickChipText, { color: colors.textPrimary }]}
                >
                  {chip.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Pressable
            onPress={() => {
              void handleConfirm();
            }}
            disabled={saving}
            style={({ pressed }) => [
              styles.confirmBtn,
              { backgroundColor: colors.primary },
              (pressed || saving) && { opacity: 0.85 },
            ]}
          >
            <Text style={styles.confirmBtnText}>
              {saving ? t.saving : t.debtPartialConfirmBtn}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.58)',
    justifyContent: 'center',
    padding: 20,
  },
  flex: {
    flex: 1,
  },
  dialog: {
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 18,
    fontWeight: '700',
  },
  euro: {
    fontSize: 17,
    fontWeight: '700',
    marginLeft: 6,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 8,
  },
  quickChip: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  quickChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  confirmBtn: {
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  confirmBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
