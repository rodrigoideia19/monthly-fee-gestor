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
import {
  FEATURED_PRESET_IDS,
  getPresetById,
  SUBSCRIPTION_PRESETS,
  type SubscriptionPreset,
} from '../data/presets';
import { pickCustomSubscriptionImage } from '../services/imagePicker';
import { CATEGORY_META, COLORS, STATUS_META } from '../theme/colors';
import {
  type BillingCycle,
  CATEGORIES,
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
    setName(preset.name);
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
        Alert.alert(
          'Permissão necessária',
          'Ativa o acesso às Fotos nas Definições do iPhone para adicionares uma imagem personalizada.',
        );
      } else if (res.status === 'error') {
        Alert.alert(
          'Erro ao carregar imagem',
          'Não foi possível processar a imagem selecionada. Tenta escolher outra foto.',
        );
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
      Alert.alert('Campo obrigatório', 'Indica o nome do serviço.');
      return;
    }

    const amount = parseEuroInput(amountText);
    if (!Number.isFinite(amount) || amount <= 0) {
      Alert.alert(
        'Valor inválido',
        'Introduz um valor em euros superior a 0 (ex: 9,99).',
      );
      return;
    }

    const parsedDay = Number.parseInt(billingDayText.trim(), 10);
    if (!Number.isFinite(parsedDay) || parsedDay < 1 || parsedDay > 31) {
      Alert.alert(
        'Dia de débito inválido',
        'Escolhe um dia do mês entre 1 e 31.',
      );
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
      Alert.alert(
        'Erro ao guardar',
        'Não foi possível guardar a mensalidade. Tenta novamente.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = () => {
    if (!editingSubscription || !onDelete) {
      return;
    }
    Alert.alert(
      'Apagar mensalidade',
      `Tens a certeza de que queres apagar "${editingSubscription.name}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Apagar',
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
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {/* Cabeçalho */}
          <View style={styles.header}>
            <Pressable onPress={onClose} hitSlop={8}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </Pressable>

            <Text style={styles.headerTitle}>
              {editingSubscription ? 'Editar mensalidade' : 'Nova mensalidade'}
            </Text>

            <Pressable
              onPress={handleSubmit}
              disabled={saving}
              hitSlop={8}
              style={({ pressed }) => [pressed && { opacity: 0.7 }]}
            >
              <Text style={styles.saveHeaderText}>
                {saving ? '...' : 'Guardar'}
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
                <Text style={styles.label}>Serviços populares</Text>
                <Pressable
                  onPress={() => setPresetModalVisible(true)}
                  hitSlop={6}
                  style={styles.seeAllBtn}
                >
                  <Ionicons
                    name="search-outline"
                    size={13}
                    color={COLORS.primary}
                  />
                  <Text style={styles.seeAllText}>
                    Ver todos ({SUBSCRIPTION_PRESETS.length})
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
                    !presetId && styles.presetPillSelected,
                  ]}
                >
                  <View style={styles.customDotIcon}>
                    <Ionicons
                      name="create-outline"
                      size={14}
                      color={!presetId ? '#FFFFFF' : COLORS.textSecondary}
                    />
                  </View>
                  <Text
                    style={[
                      styles.presetPillText,
                      !presetId && styles.presetPillTextSelected,
                    ]}
                  >
                    Personalizada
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
                        selected && styles.presetPillSelected,
                      ]}
                    >
                      <ServiceAvatar
                        category={preset.category}
                        presetId={preset.id}
                        size={24}
                      />
                      <Text
                        style={[
                          styles.presetPillText,
                          selected && styles.presetPillTextSelected,
                        ]}
                      >
                        {preset.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            {/* Identidade visual: Foto personalizada ou ícone da marca */}
            <View style={styles.avatarCard}>
              <ServiceAvatar
                category={category}
                presetId={presetId}
                customImage={customImage}
                size={56}
              />

              <View style={styles.avatarInfo}>
                <Text style={styles.avatarTitle}>
                  {customImage
                    ? 'Foto personalizada ativa'
                    : presetId
                      ? 'Ícone da marca selecionado'
                      : 'Foto ou ícone personalizado'}
                </Text>
                <Text style={styles.avatarSubtitle}>
                  {customImage
                    ? 'Incluída automaticamente nos backups JSON'
                    : 'Podes escolher uma foto da tua galeria'}
                </Text>

                <View style={styles.avatarActions}>
                  <Pressable
                    onPress={handlePickPhoto}
                    disabled={pickingImage}
                    style={({ pressed }) => [
                      styles.photoBtn,
                      (pressed || pickingImage) && { opacity: 0.8 },
                    ]}
                  >
                    <Ionicons
                      name="image-outline"
                      size={14}
                      color={COLORS.textPrimary}
                    />
                    <Text style={styles.photoBtnText}>
                      {pickingImage
                        ? 'A carregar...'
                        : customImage
                          ? 'Trocar foto'
                          : 'Adicionar foto'}
                    </Text>
                  </Pressable>

                  {Boolean(customImage) && (
                    <Pressable
                      onPress={() => setCustomImage(undefined)}
                      style={({ pressed }) => [
                        styles.removePhotoBtn,
                        pressed && { opacity: 0.8 },
                      ]}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={14}
                        color={COLORS.danger}
                      />
                      <Text style={styles.removePhotoText}>Remover</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            </View>

            {/* Nome do serviço */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Nome do serviço *</Text>
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Ex: Netflix, MEO, Ginásio local..."
                placeholderTextColor={COLORS.textMuted}
                style={styles.input}
                returnKeyType="next"
              />
            </View>

            {/* Valor e Dia */}
            <View style={styles.rowTwoCols}>
              <View style={[styles.fieldGroup, styles.flex]}>
                <Text style={styles.label}>Valor (€) *</Text>
                <View style={styles.euroInputWrap}>
                  <TextInput
                    value={amountText}
                    onChangeText={setAmountText}
                    placeholder="0,00"
                    placeholderTextColor={COLORS.textMuted}
                    keyboardType="decimal-pad"
                    style={styles.euroInput}
                  />
                  <Text style={styles.euroSuffix}>€</Text>
                </View>
              </View>

              <View style={[styles.fieldGroup, styles.dayCol]}>
                <Text style={styles.label}>Dia débito *</Text>
                <TextInput
                  value={billingDayText}
                  onChangeText={(val) =>
                    setBillingDayText(val.replace(/[^0-9]/g, '').slice(0, 2))
                  }
                  placeholder="1-31"
                  placeholderTextColor={COLORS.textMuted}
                  keyboardType="number-pad"
                  style={[styles.input, styles.centeredInput]}
                  maxLength={2}
                />
              </View>
            </View>

            {hasValidAmount && (
              <Text style={styles.livePreview}>
                {billingCycle === 'annual'
                  ? `Equivale a ${formatEuro(parsedAmount / 12)} por mês`
                  : `Equivale a ${formatEuro(parsedAmount * 12)} por ano`}
              </Text>
            )}

            {showShortMonthHint && (
              <View style={styles.dayHintBox}>
                <Ionicons
                  name="information-circle-outline"
                  size={16}
                  color={COLORS.info}
                />
                <Text style={styles.dayHintText}>
                  Em meses com menos de {parsedDayPreview} dias (ex.: fevereiro
                  ou abril), o pagamento ajusta automaticamente para o último
                  dia do mês (28/29 ou 30), mantendo o dia {parsedDayPreview}{' '}
                  nos restantes meses.
                </Text>
              </View>
            )}

            {/* Ciclo de faturação */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Ciclo de faturação</Text>
              <View style={styles.segmented}>
                {(
                  [
                    { value: 'monthly', label: 'Mensal' },
                    { value: 'annual', label: 'Anual' },
                  ] as const
                ).map((option) => {
                  const selected = billingCycle === option.value;
                  return (
                    <Pressable
                      key={option.value}
                      onPress={() => setBillingCycle(option.value)}
                      style={[
                        styles.segmentBtn,
                        selected && styles.segmentBtnSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          selected && styles.segmentTextSelected,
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
                <Text style={styles.label}>Mês da renovação anual</Text>
                <View style={styles.monthGrid}>
                  {MONTH_SHORT_PT.map((shortName, idx) => {
                    const monthNum = idx + 1;
                    const selected = billingMonth === monthNum;
                    return (
                      <Pressable
                        key={shortName}
                        onPress={() => setBillingMonth(monthNum)}
                        style={[
                          styles.monthChip,
                          selected && styles.monthChipSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.monthChipText,
                            selected && styles.monthChipTextSelected,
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
              <Text style={styles.label}>Categoria</Text>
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
                        selected && {
                          backgroundColor: meta.bg,
                          borderColor: meta.color,
                        },
                      ]}
                    >
                      <Ionicons
                        name={meta.icon}
                        size={15}
                        color={selected ? meta.color : COLORS.textSecondary}
                      />
                      <Text
                        style={[
                          styles.choiceChipText,
                          selected && { color: COLORS.textPrimary },
                        ]}
                      >
                        {cat}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Método de pagamento */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Método de pagamento</Text>
              <View style={styles.chipsWrap}>
                {PAYMENT_METHOD_PRESETS.map((method) => {
                  const selected = paymentMethod === method;
                  return (
                    <Pressable
                      key={method}
                      onPress={() => setPaymentMethod(method)}
                      style={[
                        styles.choiceChip,
                        selected && styles.choiceChipPrimary,
                      ]}
                    >
                      <Text
                        style={[
                          styles.choiceChipText,
                          selected && styles.choiceChipTextActive,
                        ]}
                      >
                        {method}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <TextInput
                value={paymentMethod}
                onChangeText={setPaymentMethod}
                placeholder="Ou escreve outro método (ex: Cartão Revolut)"
                placeholderTextColor={COLORS.textMuted}
                style={[styles.input, styles.methodInput]}
              />
            </View>

            {/* Estado */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Estado</Text>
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
                        selected && {
                          backgroundColor: meta.bg,
                          borderColor: meta.color,
                        },
                      ]}
                    >
                      <Ionicons
                        name={meta.icon}
                        size={15}
                        color={selected ? meta.color : COLORS.textSecondary}
                      />
                      <Text
                        style={[
                          styles.choiceChipText,
                          selected && { color: meta.color },
                        ]}
                      >
                        {st}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Notas opcionais */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Notas opcionais</Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                placeholder="Ex: Fim da fidelização, conta partilhada, plano atual..."
                placeholderTextColor={COLORS.textMuted}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                style={[styles.input, styles.notesInput]}
              />
            </View>

            {/* Botão principal */}
            <Pressable
              onPress={handleSubmit}
              disabled={saving}
              style={({ pressed }) => [
                styles.submitBtn,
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
                  ? 'A guardar...'
                  : editingSubscription
                    ? 'Guardar alterações'
                    : 'Adicionar mensalidade'}
              </Text>
            </Pressable>

            {editingSubscription && onDelete && (
              <Pressable
                onPress={handleConfirmDelete}
                style={({ pressed }) => [
                  styles.deleteFullBtn,
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Ionicons
                  name="trash-outline"
                  size={18}
                  color={COLORS.danger}
                />
                <Text style={styles.deleteFullBtnText}>
                  Apagar esta mensalidade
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
    backgroundColor: COLORS.background,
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
    borderBottomColor: COLORS.borderSubtle,
  },
  cancelText: {
    color: COLORS.textSecondary,
    fontSize: 15,
    fontWeight: '600',
  },
  headerTitle: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '700',
  },
  saveHeaderText: {
    color: COLORS.primary,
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
    color: COLORS.textSecondary,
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
    backgroundColor: COLORS.primarySoft,
    borderWidth: 1,
    borderColor: COLORS.primaryBorder,
  },
  seeAllText: {
    color: COLORS.primary,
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
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  presetPillSelected: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  customDotIcon: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetPillText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  presetPillTextSelected: {
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  avatarCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  avatarInfo: {
    flex: 1,
    gap: 3,
  },
  avatarTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  avatarSubtitle: {
    color: COLORS.textSecondary,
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
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  photoBtnText: {
    color: COLORS.textPrimary,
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
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
  },
  removePhotoText: {
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: '600',
  },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
    paddingHorizontal: 14,
    paddingVertical: 13,
    color: COLORS.textPrimary,
    fontSize: 15,
  },
  rowTwoCols: {
    flexDirection: 'row',
    gap: 12,
  },
  dayCol: {
    width: 110,
  },
  centeredInput: {
    textAlign: 'center',
    fontWeight: '700',
  },
  euroInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
    paddingHorizontal: 14,
  },
  euroInput: {
    flex: 1,
    paddingVertical: 13,
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  euroSuffix: {
    color: COLORS.textSecondary,
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 6,
  },
  livePreview: {
    color: COLORS.info,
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
    backgroundColor: COLORS.infoSoft,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
    marginTop: -6,
  },
  dayHintText: {
    flex: 1,
    color: '#BAE6FD',
    fontSize: 12,
    lineHeight: 17,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: 13,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  segmentBtnSelected: {
    backgroundColor: COLORS.primary,
  },
  segmentText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  segmentTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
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
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  monthChipSelected: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  monthChipText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  monthChipTextSelected: {
    color: COLORS.textPrimary,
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
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  choiceChipPrimary: {
    backgroundColor: COLORS.primarySoft,
    borderColor: COLORS.primary,
  },
  choiceChipText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  choiceChipTextActive: {
    color: COLORS.textPrimary,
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
    backgroundColor: COLORS.primary,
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
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    paddingVertical: 13,
    borderRadius: 15,
  },
  deleteFullBtnText: {
    color: COLORS.danger,
    fontSize: 14,
    fontWeight: '700',
  },
});
