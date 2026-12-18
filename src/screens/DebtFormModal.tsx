import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSubscriptions } from '../context/SubscriptionsContext';
import {
  DEBT_PROVIDER_PRESETS,
  type DebtProviderPreset,
} from '../data/debtProviders';
import { translatePaymentMethod } from '../i18n/translations';
import {
  DEBT_PAYMENT_METHODS,
  type DebtInput,
  type DebtItem,
  type DebtProviderId,
  type DebtType,
} from '../types/debt';
import { formatEuro, parseEuroInput } from '../utils/currency';
import {
  formatIsoToDisplayInput,
  parseUserDateInput,
  roundEuro,
  toIsoDateLocal,
} from '../utils/debts';

interface DebtFormModalProps {
  visible: boolean;
  editingDebt: DebtItem | null;
  onClose: () => void;
  onSave: (input: DebtInput, editingId?: string) => Promise<void>;
  onDelete?: (debt: DebtItem) => Promise<void>;
}

const INSTALLMENT_PRESETS = [2, 3, 4, 6, 12];

export const DebtFormModal: React.FC<DebtFormModalProps> = ({
  visible,
  editingDebt,
  onClose,
  onSave,
  onDelete,
}) => {
  const { colors, t } = useSubscriptions();

  const [type, setType] = useState<DebtType>('person');
  const [providerId, setProviderId] = useState<DebtProviderId | undefined>(
    undefined,
  );
  const [creditor, setCreditor] = useState('');
  const [description, setDescription] = useState('');
  const [totalAmountText, setTotalAmountText] = useState('');
  const [paidAmountText, setPaidAmountText] = useState('');
  const [installmentsCountText, setInstallmentsCountText] = useState('3');
  const [paidInstallments, setPaidInstallments] = useState(0);
  const [dueDateText, setDueDateText] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('MB WAY');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!visible) return;

    if (editingDebt) {
      setType(editingDebt.type);
      setProviderId(editingDebt.providerId);
      setCreditor(editingDebt.creditor);
      setDescription(editingDebt.description ?? '');
      setTotalAmountText(editingDebt.totalAmount.toFixed(2).replace('.', ','));
      setPaidAmountText(
        editingDebt.paidAmount > 0
          ? editingDebt.paidAmount.toFixed(2).replace('.', ',')
          : '',
      );
      setInstallmentsCountText(String(editingDebt.totalInstallments ?? 3));
      setPaidInstallments(editingDebt.paidInstallments ?? 0);
      setDueDateText(formatIsoToDisplayInput(editingDebt.nextDueDate));
      setPaymentMethod(editingDebt.paymentMethod ?? 'MB WAY');
      setNotes(editingDebt.notes ?? '');
    } else {
      setType('person');
      setProviderId(undefined);
      setCreditor('');
      setDescription('');
      setTotalAmountText('');
      setPaidAmountText('');
      setInstallmentsCountText('3');
      setPaidInstallments(0);
      setDueDateText('');
      setPaymentMethod('MB WAY');
      setNotes('');
    }
  }, [visible, editingDebt]);

  const handleSelectType = (nextType: DebtType) => {
    setType(nextType);
    if (nextType === 'person') {
      setProviderId(undefined);
      if (!editingDebt && !paymentMethod) {
        setPaymentMethod('MB WAY');
      }
    } else if (!editingDebt && !creditor) {
      // Pré-seleciona Klarna se ainda não escreveu nada
      const klarna = DEBT_PROVIDER_PRESETS[0];
      if (klarna) {
        handleSelectProvider(klarna);
      }
    }
  };

  const handleSelectProvider = (preset: DebtProviderPreset) => {
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync();
    }
    setProviderId(preset.id);
    setCreditor(preset.name);
    setInstallmentsCountText(String(preset.defaultInstallments));
    setPaymentMethod(preset.defaultMethod);
    setPaidInstallments((prev) =>
      Math.min(prev, Math.max(0, preset.defaultInstallments - 1)),
    );
  };

  const handleQuickDate = (mode: 'none' | 'today' | '7d' | 'eom') => {
    const today = new Date();
    if (mode === 'none') {
      setDueDateText('');
      return;
    }
    if (mode === 'today') {
      setDueDateText(formatIsoToDisplayInput(toIsoDateLocal(today)));
      return;
    }
    if (mode === '7d') {
      const target = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate() + 7,
      );
      setDueDateText(formatIsoToDisplayInput(toIsoDateLocal(target)));
      return;
    }
    const eom = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    setDueDateText(formatIsoToDisplayInput(toIsoDateLocal(eom)));
  };

  const parsedTotal = parseEuroInput(totalAmountText);
  const parsedInstCount = Number.parseInt(installmentsCountText.trim(), 10);
  const hasInstallmentPreview =
    type === 'installment' &&
    Number.isFinite(parsedTotal) &&
    parsedTotal > 0 &&
    Number.isFinite(parsedInstCount) &&
    parsedInstCount >= 2;

  const perInstPreview = hasInstallmentPreview
    ? roundEuro(parsedTotal / parsedInstCount)
    : 0;
  const clampedPaidInst = Number.isFinite(parsedInstCount)
    ? Math.max(0, Math.min(parsedInstCount, paidInstallments))
    : 0;
  const remainingPreview = hasInstallmentPreview
    ? Math.max(0, roundEuro(parsedTotal - perInstPreview * clampedPaidInst))
    : 0;

  const handleSubmit = async () => {
    const trimmedCreditor = creditor.trim();
    if (!trimmedCreditor) {
      Alert.alert(t.validationRequiredTitle, t.debtValidationCreditor);
      return;
    }

    const totalAmount = parseEuroInput(totalAmountText);
    if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
      Alert.alert(t.validationAmountTitle, t.debtValidationAmount);
      return;
    }

    let nextDueDate: string | undefined;
    if (dueDateText.trim()) {
      const parsedIso = parseUserDateInput(dueDateText);
      if (!parsedIso) {
        Alert.alert(t.validationDayTitle, t.debtValidationDate);
        return;
      }
      nextDueDate = parsedIso;
    }

    let totalInstallments: number | undefined;
    let finalPaidInstallments: number | undefined;
    let paidAmount = 0;

    if (type === 'installment') {
      const inst = Number.parseInt(installmentsCountText.trim(), 10);
      if (!Number.isFinite(inst) || inst < 2 || inst > 60) {
        Alert.alert(t.validationDayTitle, t.debtValidationInstallments);
        return;
      }
      totalInstallments = inst;
      finalPaidInstallments = Math.max(0, Math.min(inst, paidInstallments));
      paidAmount =
        finalPaidInstallments >= inst
          ? totalAmount
          : roundEuro((totalAmount / inst) * finalPaidInstallments);
    } else if (paidAmountText.trim()) {
      const parsedPaid = parseEuroInput(paidAmountText);
      if (Number.isFinite(parsedPaid) && parsedPaid >= 0) {
        paidAmount = Math.min(totalAmount, parsedPaid);
      }
    }

    const input: DebtInput = {
      creditor: trimmedCreditor,
      description: description.trim() || undefined,
      type,
      totalAmount,
      paidAmount,
      totalInstallments,
      paidInstallments: finalPaidInstallments,
      nextDueDate,
      paymentMethod: paymentMethod.trim() || undefined,
      providerId: type === 'installment' ? providerId : undefined,
      notes: notes.trim() || undefined,
    };

    try {
      setSaving(true);
      await onSave(input, editingDebt?.id);
      if (Platform.OS !== 'web') {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
      }
      onClose();
    } catch {
      Alert.alert(t.saveErrorTitle, t.saveErrorBody);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = () => {
    if (!editingDebt || !onDelete) return;
    Alert.alert(
      t.debtsDeleteAlertTitle,
      t.debtsDeleteAlertBody(editingDebt.creditor),
      [
        { text: t.cancel, style: 'cancel' },
        {
          text: t.delete,
          style: 'destructive',
          onPress: async () => {
            await onDelete(editingDebt);
            onClose();
          },
        },
      ],
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: colors.background }]}
        edges={['top', 'bottom']}
      >
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {/* Cabeçalho */}
          <View
            style={[styles.header, { borderBottomColor: colors.borderSubtle }]}
          >
            <Pressable onPress={onClose} hitSlop={8}>
              <Text style={[styles.cancelText, { color: colors.textSecondary }]}>
                {t.cancel}
              </Text>
            </Pressable>

            <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
              {editingDebt ? t.debtFormEditTitle : t.debtFormNewTitle}
            </Text>

            <Pressable
              onPress={handleSubmit}
              disabled={saving}
              hitSlop={8}
              style={({ pressed }) => [pressed && { opacity: 0.7 }]}
            >
              <Text style={[styles.saveHeaderText, { color: colors.primary }]}>
                {saving ? '...' : t.save}
              </Text>
            </Pressable>
          </View>

          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.formContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Tipo: Pessoa vs Prestações (Klarna...) */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t.debtTypeLabel}
              </Text>
              <View
                style={[
                  styles.segmented,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                {(
                  [
                    {
                      value: 'person',
                      label: t.debtTypePerson,
                      icon: 'person-outline' as const,
                    },
                    {
                      value: 'installment',
                      label: t.debtTypeInstallment,
                      icon: 'layers-outline' as const,
                    },
                  ] as const
                ).map((opt) => {
                  const selected = type === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => handleSelectType(opt.value)}
                      style={[
                        styles.segmentBtn,
                        selected && { backgroundColor: colors.primary },
                      ]}
                    >
                      <Ionicons
                        name={opt.icon}
                        size={15}
                        color={selected ? '#FFFFFF' : colors.textSecondary}
                      />
                      <Text
                        style={[
                          styles.segmentText,
                          {
                            color: selected ? '#FFFFFF' : colors.textSecondary,
                          },
                          selected && { fontWeight: '700' },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Atalhos rápidos para Prestações (Klarna, PayPal 3x, Scalapay...) */}
            {type === 'installment' && (
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>
                  {t.debtQuickProvidersLabel}
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.providersRow}
                  style={styles.providersScroll}
                >
                  {DEBT_PROVIDER_PRESETS.map((preset) => {
                    const selected = providerId === preset.id;
                    return (
                      <Pressable
                        key={preset.id}
                        onPress={() => handleSelectProvider(preset)}
                        style={[
                          styles.providerChip,
                          {
                            backgroundColor: selected
                              ? colors.primarySoft
                              : colors.surface,
                            borderColor: selected
                              ? colors.primary
                              : colors.border,
                          },
                        ]}
                      >
                        <Image
                          source={preset.logo}
                          style={styles.providerLogo}
                        />
                        <Text
                          style={[
                            styles.providerText,
                            {
                              color: selected
                                ? colors.textPrimary
                                : colors.textSecondary,
                            },
                            selected && { fontWeight: '700' },
                          ]}
                        >
                          {preset.name}
                        </Text>
                      </Pressable>
                    );
                  })}

                  <Pressable
                    onPress={() => {
                      setProviderId(undefined);
                      if (
                        DEBT_PROVIDER_PRESETS.some((p) => p.name === creditor)
                      ) {
                        setCreditor('');
                      }
                    }}
                    style={[
                      styles.providerChip,
                      {
                        backgroundColor: !providerId
                          ? colors.primarySoft
                          : colors.surface,
                        borderColor: !providerId
                          ? colors.primary
                          : colors.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name="storefront-outline"
                      size={16}
                      color={!providerId ? colors.primary : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.providerText,
                        {
                          color: !providerId
                            ? colors.textPrimary
                            : colors.textSecondary,
                        },
                      ]}
                    >
                      {t.debtOtherStoreOption}
                    </Text>
                  </Pressable>
                </ScrollView>
              </View>
            )}

            {/* Credor / Pessoa ou Loja */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {type === 'installment'
                  ? t.debtCreditorStoreLabel
                  : t.debtCreditorPersonLabel}
              </Text>
              <TextInput
                value={creditor}
                onChangeText={setCreditor}
                placeholder={
                  type === 'installment'
                    ? t.debtCreditorStorePlaceholder
                    : t.debtCreditorPersonPlaceholder
                }
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    color: colors.textPrimary,
                  },
                ]}
              />
            </View>

            {/* Motivo / Artigo */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t.debtDescriptionLabel}
              </Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder={t.debtDescriptionPlaceholder}
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    color: colors.textPrimary,
                  },
                ]}
              />
            </View>

            {/* Valor total (+ Já pago se for Pessoa) */}
            <View style={styles.rowTwoCols}>
              <View style={[styles.fieldGroup, styles.flex]}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>
                  {t.debtTotalAmountLabel}
                </Text>
                <View
                  style={[
                    styles.euroInputWrap,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <TextInput
                    value={totalAmountText}
                    onChangeText={setTotalAmountText}
                    placeholder="0,00"
                    placeholderTextColor={colors.textMuted}
                    keyboardType="decimal-pad"
                    style={[styles.euroInput, { color: colors.textPrimary }]}
                  />
                  <Text
                    style={[styles.euroSuffix, { color: colors.textSecondary }]}
                  >
                    €
                  </Text>
                </View>
              </View>

              {type === 'person' && (
                <View style={[styles.fieldGroup, styles.paidCol]}>
                  <Text style={[styles.label, { color: colors.textSecondary }]}>
                    {t.debtAlreadyPaidLabel}
                  </Text>
                  <View
                    style={[
                      styles.euroInputWrap,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <TextInput
                      value={paidAmountText}
                      onChangeText={setPaidAmountText}
                      placeholder="0,00"
                      placeholderTextColor={colors.textMuted}
                      keyboardType="decimal-pad"
                      style={[styles.euroInput, { color: colors.textPrimary }]}
                    />
                    <Text
                      style={[
                        styles.euroSuffix,
                        { color: colors.textSecondary },
                      ]}
                    >
                      €
                    </Text>
                  </View>
                </View>
              )}
            </View>

            {/* Número de prestações + Já pagas (apenas se Prestações) */}
            {type === 'installment' && (
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>
                  {t.debtInstallmentsCountLabel}
                </Text>
                <View style={styles.chipsWrap}>
                  {INSTALLMENT_PRESETS.map((n) => {
                    const selected = parsedInstCount === n;
                    return (
                      <Pressable
                        key={n}
                        onPress={() => {
                          setInstallmentsCountText(String(n));
                          setPaidInstallments((prev) =>
                            Math.min(prev, Math.max(0, n - 1)),
                          );
                        }}
                        style={[
                          styles.choiceChip,
                          {
                            backgroundColor: selected
                              ? colors.primarySoft
                              : colors.surface,
                            borderColor: selected
                              ? colors.primary
                              : colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.choiceChipText,
                            {
                              color: selected
                                ? colors.textPrimary
                                : colors.textSecondary,
                            },
                          ]}
                        >
                          {n}x
                        </Text>
                      </Pressable>
                    );
                  })}

                  <TextInput
                    value={installmentsCountText}
                    onChangeText={(val) =>
                      setInstallmentsCountText(
                        val.replace(/[^0-9]/g, '').slice(0, 2),
                      )
                    }
                    keyboardType="number-pad"
                    style={[
                      styles.miniNumberInput,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        color: colors.textPrimary,
                      },
                    ]}
                  />
                </View>

                {/* Stepper de prestações já pagas */}
                <View
                  style={[
                    styles.stepperRow,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.stepperLabel,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {t.debtPaidInstallmentsLabel}
                  </Text>
                  <View style={styles.stepperControls}>
                    <Pressable
                      onPress={() =>
                        setPaidInstallments((prev) => Math.max(0, prev - 1))
                      }
                      style={[
                        styles.stepBtn,
                        { backgroundColor: colors.surfaceElevated },
                      ]}
                    >
                      <Ionicons
                        name="remove"
                        size={16}
                        color={colors.textPrimary}
                      />
                    </Pressable>
                    <Text
                      style={[
                        styles.stepperValue,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {clampedPaidInst} /{' '}
                      {Number.isFinite(parsedInstCount) ? parsedInstCount : 3}
                    </Text>
                    <Pressable
                      onPress={() =>
                        setPaidInstallments((prev) =>
                          Math.min(
                            Number.isFinite(parsedInstCount)
                              ? parsedInstCount
                              : 3,
                            prev + 1,
                          ),
                        )
                      }
                      style={[
                        styles.stepBtn,
                        { backgroundColor: colors.surfaceElevated },
                      ]}
                    >
                      <Ionicons
                        name="add"
                        size={16}
                        color={colors.textPrimary}
                      />
                    </Pressable>
                  </View>
                </View>

                {hasInstallmentPreview && (
                  <Text style={[styles.livePreview, { color: colors.info }]}>
                    {t.debtInstallmentPreview(
                      parsedInstCount,
                      formatEuro(perInstPreview),
                      formatEuro(remainingPreview),
                    )}
                  </Text>
                )}
              </View>
            )}

            {/* Próxima data de pagamento (opcional) */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t.debtNextDueDateLabel}
              </Text>
              <View style={styles.chipsWrap}>
                {(
                  [
                    { key: 'none', label: t.debtNoDate },
                    { key: 'today', label: t.debtDateToday },
                    { key: '7d', label: t.debtDateIn7Days },
                    { key: 'eom', label: t.debtDateEndOfMonth },
                  ] as const
                ).map((item) => (
                  <Pressable
                    key={item.key}
                    onPress={() => handleQuickDate(item.key)}
                    style={[
                      styles.choiceChip,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.choiceChipText,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <TextInput
                value={dueDateText}
                onChangeText={setDueDateText}
                placeholder={t.debtDatePlaceholder}
                placeholderTextColor={colors.textMuted}
                keyboardType="numbers-and-punctuation"
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    color: colors.textPrimary,
                  },
                ]}
              />
            </View>

            {/* Método de pagamento */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t.paymentMethodLabel}
              </Text>
              <View style={styles.chipsWrap}>
                {DEBT_PAYMENT_METHODS.map((method) => {
                  const selected = paymentMethod === method;
                  return (
                    <Pressable
                      key={method}
                      onPress={() => setPaymentMethod(method)}
                      style={[
                        styles.choiceChip,
                        {
                          backgroundColor: selected
                            ? colors.primarySoft
                            : colors.surface,
                          borderColor: selected ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.choiceChipText,
                          {
                            color: selected
                              ? colors.textPrimary
                              : colors.textSecondary,
                          },
                        ]}
                      >
                        {translatePaymentMethod(method, t)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Notas opcionais */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t.notesLabel}
              </Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder={t.notesPlaceholder}
                placeholderTextColor={colors.textMuted}
                multiline
                numberOfLines={2}
                textAlignVertical="top"
                style={[
                  styles.input,
                  styles.notesInput,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    color: colors.textPrimary,
                  },
                ]}
              />
            </View>

            <Pressable
              onPress={handleSubmit}
              disabled={saving}
              style={({ pressed }) => [
                styles.submitBtn,
                { backgroundColor: colors.primary },
                (pressed || saving) && { opacity: 0.85 },
              ]}
            >
              <Ionicons
                name="checkmark-circle-outline"
                size={20}
                color="#FFFFFF"
              />
              <Text style={styles.submitBtnText}>
                {saving
                  ? t.saving
                  : editingDebt
                    ? t.debtSaveChangesBtn
                    : t.debtSaveBtn}
              </Text>
            </Pressable>

            {editingDebt && onDelete && (
              <Pressable
                onPress={handleConfirmDelete}
                style={({ pressed }) => [
                  styles.deleteFullBtn,
                  {
                    backgroundColor: colors.dangerSoft,
                    borderColor: colors.dangerBorder,
                  },
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Ionicons
                  name="trash-outline"
                  size={18}
                  color={colors.danger}
                />
                <Text
                  style={[styles.deleteFullBtnText, { color: colors.danger }]}
                >
                  {t.debtDeleteThisBtn}
                </Text>
              </Pressable>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 15,
    borderBottomWidth: 1,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  saveHeaderText: {
    fontSize: 15,
    fontWeight: '700',
  },
  formContent: {
    padding: 18,
    paddingBottom: 36,
    gap: 18,
  },
  fieldGroup: {
    gap: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  segmented: {
    flexDirection: 'row',
    borderRadius: 13,
    padding: 4,
    borderWidth: 1,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
  },
  providersScroll: {
    marginHorizontal: -18,
  },
  providersRow: {
    paddingHorizontal: 18,
    gap: 8,
  },
  providerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 13,
    borderWidth: 1,
  },
  providerLogo: {
    width: 24,
    height: 24,
    borderRadius: 7,
  },
  providerText: {
    fontSize: 13,
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
  },
  rowTwoCols: {
    flexDirection: 'row',
    gap: 12,
  },
  paidCol: {
    width: 135,
  },
  euroInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 13,
    paddingHorizontal: 14,
  },
  euroInput: {
    flex: 1,
    paddingVertical: 13,
    fontSize: 16,
    fontWeight: '700',
  },
  euroSuffix: {
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 6,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  choiceChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 11,
    borderWidth: 1,
  },
  choiceChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  miniNumberInput: {
    width: 56,
    paddingVertical: 8,
    borderRadius: 11,
    borderWidth: 1,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 13,
    borderWidth: 1,
    marginTop: 4,
  },
  stepperLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  stepperControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: {
    fontSize: 14,
    fontWeight: '700',
    minWidth: 44,
    textAlign: 'center',
  },
  livePreview: {
    fontSize: 12,
    fontWeight: '600',
  },
  notesInput: {
    minHeight: 72,
    paddingTop: 12,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 15,
    marginTop: 4,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  deleteFullBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    paddingVertical: 13,
    borderRadius: 15,
  },
  deleteFullBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
