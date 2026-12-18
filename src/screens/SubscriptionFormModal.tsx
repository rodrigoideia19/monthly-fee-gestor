import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useEffect, useState } from 'react';
import {
  Alert,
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
import { PresetPickerModal } from '../components/PresetPickerModal';
import { ServiceAvatar } from '../components/ServiceAvatar';
import { useSubscriptions } from '../context/SubscriptionsContext';
import {
  FEATURED_PRESET_IDS,
  getPresetById,
  getPresetDisplayName,
  SUBSCRIPTION_PRESETS,
  type SubscriptionPreset,
} from '../data/presets';
import { translatePaymentMethod } from '../i18n/translations';
import { pickCustomSubscriptionImage } from '../services/imagePicker';
import { CATEGORY_META, STATUS_META } from '../theme/colors';
import {
  type BillingCycle,
  CATEGORIES,
  MONTH_SHORT_EN,
  MONTH_SHORT_PT,
  PAYMENT_METHOD_PRESETS,
  STATUSES,
  type Subscription,
  type SubscriptionCategory,
  type SubscriptionInput,
  type SubscriptionStatus,
} from '../types/subscription';
import { formatEuro, parseEuroInput } from '../utils/currency';

interface SubscriptionFormModalProps {
  visible: boolean;
  editingSubscription: Subscription | null;
  onClose: () => void;
  onSave: (input: SubscriptionInput, editingId?: string) => Promise<void>;
  onDelete?: (subscription: Subscription) => Promise<void>;
}

const FEATURED_PRESETS: SubscriptionPreset[] = FEATURED_PRESET_IDS.map((id) =>
  getPresetById(id),
).filter((p): p is SubscriptionPreset => Boolean(p));

export const SubscriptionFormModal: React.FC<SubscriptionFormModalProps> = ({
  visible,
  editingSubscription,
  onClose,
  onSave,
  onDelete,
}) => {
  const { colors, settings, t } = useSubscriptions();

  const [name, setName] = useState('');
  const [amountText, setAmountText] = useState('');
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [billingDayText, setBillingDayText] = useState('1');
  const [billingMonth, setBillingMonth] = useState<number>(
    new Date().getMonth() + 1,
  );
  const [category, setCategory] = useState<SubscriptionCategory>(
    'Subscrições Digitais',
  );
  const [paymentMethod, setPaymentMethod] = useState<string>('Cartão principal');
  const [status, setStatus] = useState<SubscriptionStatus>('Essencial');
  const [notes, setNotes] = useState('');
  const [presetId, setPresetId] = useState<string | undefined>(undefined);
  const [customImage, setCustomImage] = useState<string | undefined>(undefined);

  const [presetModalVisible, setPresetModalVisible] = useState(false);
  const [pickingImage, setPickingImage] = useState(false);
  const [saving, setSaving] = useState(false);

  const monthShorts =
    settings.language === 'en' ? MONTH_SHORT_EN : MONTH_SHORT_PT;

  useEffect(() => {
    if (!visible) {
      return;
    }

    if (editingSubscription) {
      setName(editingSubscription.name);
      setAmountText(editingSubscription.amount.toFixed(2).replace('.', ','));
      setBillingCycle(editingSubscription.billingCycle);
      setBillingDayText(String(editingSubscription.billingDay));
      setBillingMonth(
        editingSubscription.billingMonth ?? new Date().getMonth() + 1,
      );
      setCategory(editingSubscription.category);
      setPaymentMethod(editingSubscription.paymentMethod);
      setStatus(editingSubscription.status);
      setNotes(editingSubscription.notes ?? '');
      setPresetId(editingSubscription.presetId);
      setCustomImage(editingSubscription.customImage);
    } else {
      const today = new Date();
      setName('');
      setAmountText('');
      setBillingCycle('monthly');
      setBillingDayText(String(today.getDate()));
      setBillingMonth(today.getMonth() + 1);
      setCategory('Subscrições Digitais');
      setPaymentMethod('Cartão principal');
      setStatus('Essencial');
      setNotes('');
      setPresetId(undefined);
      setCustomImage(undefined);
    }
  }, [visible, editingSubscription]);

  const handleApplyPreset = (preset: SubscriptionPreset) => {
    if (Platform.OS !== 'web') {
      void Haptics.selectionAsync();
    }
    setPresetId(preset.id);
    setCustomImage(undefined);
    setName(getPresetDisplayName(preset, settings.language));
    setAmountText(preset.defaultAmount.toFixed(2).replace('.', ','));
    setBillingCycle(preset.defaultCycle);
    setCategory(preset.category);
  };

  const handleSwitchToCustom = () => {
    setPresetId(undefined);
    if (!editingSubscription) {
      setName('');
      setAmountText('');
    }
  };

  const handlePickPhoto = async () => {
    setPickingImage(true);
    try {
      const res = await pickCustomSubscriptionImage();
      if (res.status === 'permission_denied') {
        Alert.alert(t.photoPermTitle, t.photoPermBody);
      } else if (res.status === 'error') {
        Alert.alert(t.photoErrTitle, t.photoErrBody);
      } else if (res.status === 'ok' && res.dataUri) {
        setCustomImage(res.dataUri);
      }
    } finally {
      setPickingImage(false);
    }
  };

  const parsedAmount = parseEuroInput(amountText);
  const hasValidAmount = Number.isFinite(parsedAmount) && parsedAmount > 0;
  const parsedDayPreview = Number.parseInt(billingDayText.trim(), 10);
  const showShortMonthHint =
    Number.isFinite(parsedDayPreview) &&
    parsedDayPreview >= 29 &&
    parsedDayPreview <= 31;

  const handleSubmit = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      Alert.alert(t.validationRequiredTitle, t.validationNameRequired);
      return;
    }

    const amount = parseEuroInput(amountText);
    if (!Number.isFinite(amount) || amount <= 0) {
      Alert.alert(t.validationAmountTitle, t.validationAmountInvalid);
      return;
    }

    const parsedDay = Number.parseInt(billingDayText.trim(), 10);
    if (!Number.isFinite(parsedDay) || parsedDay < 1 || parsedDay > 31) {
      Alert.alert(t.validationDayTitle, t.validationDayInvalid);
      return;
    }

    const trimmedMethod = paymentMethod.trim() || 'Cartão principal';

    const input: SubscriptionInput = {
      name: trimmedName,
      amount,
      billingCycle,
      billingDay: parsedDay,
      billingMonth: billingCycle === 'annual' ? billingMonth : undefined,
      category,
      paymentMethod: trimmedMethod,
      status,
      notes: notes.trim() ? notes.trim() : undefined,
      presetId,
      customImage,
    };

    try {
      setSaving(true);
      await onSave(input, editingSubscription?.id);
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
    if (!editingSubscription || !onDelete) {
      return;
    }
    Alert.alert(
      t.deleteAlertTitle,
      t.deleteAlertBody(editingSubscription.name),
      [
        { text: t.cancel, style: 'cancel' },
        {
          text: t.delete,
          style: 'destructive',
          onPress: async () => {
            await onDelete(editingSubscription);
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
              {editingSubscription ? t.editSubscription : t.newSubscription}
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
            {/* Seletor rápido de serviços populares */}
            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>
                  {t.popularServices}
                </Text>
                <Pressable
                  onPress={() => setPresetModalVisible(true)}
                  hitSlop={6}
                  style={[
                    styles.seeAllBtn,
                    {
                      backgroundColor: colors.primarySoft,
                      borderColor: colors.primaryBorder,
                    },
                  ]}
                >
                  <Ionicons
                    name="search-outline"
                    size={13}
                    color={colors.primary}
                  />
                  <Text style={[styles.seeAllText, { color: colors.primary }]}>
                    {t.seeAllCount(SUBSCRIPTION_PRESETS.length)}
                  </Text>
                </Pressable>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.presetsScrollContent}
                style={styles.presetsScroll}
              >
                <Pressable
                  onPress={handleSwitchToCustom}
                  style={[
                    styles.presetPill,
                    {
                      backgroundColor: !presetId
                        ? colors.primarySoft
                        : colors.surface,
                      borderColor: !presetId ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.customDotIcon,
                      { backgroundColor: colors.surfaceElevated },
                    ]}
                  >
                    <Ionicons
                      name="create-outline"
                      size={14}
                      color={!presetId ? colors.primary : colors.textSecondary}
                    />
                  </View>
                  <Text
                    style={[
                      styles.presetPillText,
                      {
                        color: !presetId
                          ? colors.textPrimary
                          : colors.textSecondary,
                      },
                      !presetId && { fontWeight: '700' },
                    ]}
                  >
                    {t.customOption}
                  </Text>
                </Pressable>

                {FEATURED_PRESETS.map((preset) => {
                  const selected = presetId === preset.id;
                  return (
                    <Pressable
                      key={preset.id}
                      onPress={() => handleApplyPreset(preset)}
                      style={[
                        styles.presetPill,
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
                      <ServiceAvatar
                        category={preset.category}
                        presetId={preset.id}
                        size={24}
                        colors={colors}
                      />
                      <Text
                        style={[
                          styles.presetPillText,
                          {
                            color: selected
                              ? colors.textPrimary
                              : colors.textSecondary,
                          },
                          selected && { fontWeight: '700' },
                        ]}
                      >
                        {getPresetDisplayName(preset, settings.language)}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            {/* Identidade visual: Foto personalizada ou logótipo oficial */}
            <View
              style={[
                styles.avatarCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <ServiceAvatar
                category={category}
                presetId={presetId}
                customImage={customImage}
                size={56}
                colors={colors}
              />

              <View style={styles.avatarInfo}>
                <Text
                  style={[styles.avatarTitle, { color: colors.textPrimary }]}
                >
                  {customImage
                    ? t.customPhotoActive
                    : presetId
                      ? t.brandLogoSelected
                      : t.customPhotoPromptTitle}
                </Text>
                <Text
                  style={[
                    styles.avatarSubtitle,
                    { color: colors.textSecondary },
                  ]}
                >
                  {customImage
                    ? t.customPhotoBackupHint
                    : t.customPhotoPickHint}
                </Text>

                <View style={styles.avatarActions}>
                  <Pressable
                    onPress={handlePickPhoto}
                    disabled={pickingImage}
                    style={({ pressed }) => [
                      styles.photoBtn,
                      {
                        backgroundColor: colors.surfaceElevated,
                        borderColor: colors.border,
                      },
                      (pressed || pickingImage) && { opacity: 0.8 },
                    ]}
                  >
                    <Ionicons
                      name="image-outline"
                      size={14}
                      color={colors.textPrimary}
                    />
                    <Text
                      style={[
                        styles.photoBtnText,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {pickingImage
                        ? t.loadingPhoto
                        : customImage
                          ? t.changePhoto
                          : t.addPhoto}
                    </Text>
                  </Pressable>

                  {Boolean(customImage) && (
                    <Pressable
                      onPress={() => setCustomImage(undefined)}
                      style={({ pressed }) => [
                        styles.removePhotoBtn,
                        {
                          backgroundColor: colors.dangerSoft,
                          borderColor: colors.dangerBorder,
                        },
                        pressed && { opacity: 0.8 },
                      ]}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={14}
                        color={colors.danger}
                      />
                      <Text
                        style={[
                          styles.removePhotoText,
                          { color: colors.danger },
                        ]}
                      >
                        {t.removePhoto}
                      </Text>
                    </Pressable>
                  )}
                </View>
              </View>
            </View>

            {/* Nome do serviço */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t.serviceNameLabel}
              </Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder={t.serviceNamePlaceholder}
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    color: colors.textPrimary,
                  },
                ]}
                returnKeyType="next"
              />
            </View>

            {/* Valor e Dia */}
            <View style={styles.rowTwoCols}>
              <View style={[styles.fieldGroup, styles.flex]}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>
                  {t.amountLabel}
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
                    value={amountText}
                    onChangeText={setAmountText}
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

              <View style={[styles.fieldGroup, styles.dayCol]}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>
                  {t.billingDayLabel}
                </Text>
                <TextInput
                  value={billingDayText}
                  onChangeText={(val) =>
                    setBillingDayText(val.replace(/[^0-9]/g, '').slice(0, 2))
                  }
                  placeholder="1-31"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="number-pad"
                  style={[
                    styles.input,
                    styles.centeredInput,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      color: colors.textPrimary,
                    },
                  ]}
                  maxLength={2}
                />
              </View>
            </View>

            {hasValidAmount && (
              <Text style={[styles.livePreview, { color: colors.info }]}>
                {billingCycle === 'annual'
                  ? t.equivPerMonth(formatEuro(parsedAmount / 12))
                  : t.equivPerYear(formatEuro(parsedAmount * 12))}
              </Text>
            )}

            {showShortMonthHint && (
              <View
                style={[
                  styles.dayHintBox,
                  { backgroundColor: colors.infoSoft },
                ]}
              >
                <Ionicons
                  name="information-circle-outline"
                  size={16}
                  color={colors.info}
                />
                <Text style={[styles.dayHintText, { color: colors.infoText }]}>
                  {t.shortMonthDayHint(parsedDayPreview)}
                </Text>
              </View>
            )}

            {/* Ciclo de faturação */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t.billingCycleLabel}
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
                    { value: 'monthly', label: t.cycleMonthly },
                    { value: 'annual', label: t.cycleAnnual },
                  ] as const
                ).map((option) => {
                  const selected = billingCycle === option.value;
                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => setBillingCycle(option.value)}
                      style={[
                        styles.segmentBtn,
                        selected && { backgroundColor: colors.primary },
                      ]}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          {
                            color: selected ? '#FFFFFF' : colors.textSecondary,
                          },
                          selected && { fontWeight: '700' },
                        ]}
                      >
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Mês de débito (apenas quando Anual) */}
            {billingCycle === 'annual' && (
              <View style={styles.fieldGroup}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>
                  {t.annualMonthLabel}
                </Text>
                <View style={styles.monthGrid}>
                  {monthShorts.map((shortName, idx) => {
                    const monthNum = idx + 1;
                    const selected = billingMonth === monthNum;
                    return (
                      <Pressable
                        key={shortName}
                        onPress={() => setBillingMonth(monthNum)}
                        style={[
                          styles.monthChip,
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
                            styles.monthChipText,
                            {
                              color: selected
                                ? colors.textPrimary
                                : colors.textSecondary,
                            },
                          ]}
                        >
                          {shortName.toUpperCase()}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Categoria */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t.categoryLabel}
              </Text>
              <View style={styles.chipsWrap}>
                {CATEGORIES.map((cat) => {
                  const selected = category === cat;
                  const meta = CATEGORY_META[cat];
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => setCategory(cat)}
                      style={[
                        styles.choiceChip,
                        {
                          backgroundColor: selected ? meta.bg : colors.surface,
                          borderColor: selected ? meta.color : colors.border,
                        },
                      ]}
                    >
                      <Ionicons
                        name={meta.icon}
                        size={15}
                        color={selected ? meta.color : colors.textSecondary}
                      />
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
                        {t.categories[cat]}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Método de pagamento */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t.paymentMethodLabel}
              </Text>
              <View style={styles.chipsWrap}>
                {PAYMENT_METHOD_PRESETS.map((method) => {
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
                        {translatePaymentMethod(method, t)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <TextInput
                value={paymentMethod}
                onChangeText={setPaymentMethod}
                placeholder={t.paymentMethodPlaceholder}
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  styles.methodInput,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    color: colors.textPrimary,
                  },
                ]}
              />
            </View>

            {/* Estado */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                {t.statusLabel}
              </Text>
              <View style={styles.chipsWrap}>
                {STATUSES.map((st) => {
                  const selected = status === st;
                  const meta = STATUS_META[st];
                  return (
                    <Pressable
                      key={st}
                      onPress={() => setStatus(st)}
                      style={[
                        styles.choiceChip,
                        {
                          backgroundColor: selected ? meta.bg : colors.surface,
                          borderColor: selected ? meta.color : colors.border,
                        },
                      ]}
                    >
                      <Ionicons
                        name={meta.icon}
                        size={15}
                        color={selected ? meta.color : colors.textSecondary}
                      />
                      <Text
                        style={[
                          styles.choiceChipText,
                          {
                            color: selected ? meta.color : colors.textSecondary,
                          },
                        ]}
                      >
                        {t.statuses[st]}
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
                numberOfLines={3}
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

            {/* Botão principal */}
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
                  : editingSubscription
                    ? t.saveChangesBtn
                    : t.addSubscriptionBtn}
              </Text>
            </Pressable>

            {editingSubscription && onDelete && (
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
                  {t.deleteThisSubscriptionBtn}
                </Text>
              </Pressable>
            )}
          </ScrollView>
        </KeyboardAvoidingView>

        <PresetPickerModal
          visible={presetModalVisible}
          selectedPresetId={presetId}
          onClose={() => setPresetModalVisible(false)}
          onSelectPreset={handleApplyPreset}
          onSelectCustom={handleSwitchToCustom}
        />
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
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  seeAllText: {
    fontSize: 12,
    fontWeight: '700',
  },
  presetsScroll: {
    marginHorizontal: -18,
  },
  presetsScrollContent: {
    paddingHorizontal: 18,
    gap: 8,
  },
  presetPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 13,
    borderWidth: 1,
  },
  customDotIcon: {
    width: 24,
    height: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetPillText: {
    fontSize: 13,
    fontWeight: '600',
  },
  avatarCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  avatarInfo: {
    flex: 1,
    gap: 3,
  },
  avatarTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  avatarSubtitle: {
    fontSize: 12,
  },
  avatarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  photoBtnText: {
    fontSize: 12,
    fontWeight: '600',
  },
  removePhotoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  removePhotoText: {
    fontSize: 12,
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
  dayCol: {
    width: 116,
  },
  centeredInput: {
    textAlign: 'center',
    fontWeight: '700',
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
  livePreview: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: -10,
  },
  dayHintBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 11,
    borderRadius: 12,
    marginTop: -6,
  },
  dayHintText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  segmented: {
    flexDirection: 'row',
    borderRadius: 13,
    padding: 4,
    borderWidth: 1,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '600',
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  monthChip: {
    width: '22.5%',
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
  },
  monthChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  choiceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  choiceChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  methodInput: {
    marginTop: 2,
  },
  notesInput: {
    minHeight: 84,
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
